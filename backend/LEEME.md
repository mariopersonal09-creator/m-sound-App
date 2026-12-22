# Servidor Node de compatibilidad

Para FastAPI, PostgreSQL y la edición portátil consulta la [guía de integración](../docs/integracion.md). Este documento describe el modo Node con archivos JSON.

Servidor de M Sound. No tiene dependencias en ejecución: solo usa módulos de Node, y Node
22.18 o posterior ejecuta este TypeScript directamente (no se compila).

```
npm start            # http://127.0.0.1:5173
npm run dev          # recompila la interfaz y reinicia el servidor al guardar
```

## Qué hace

- Sirve la interfaz (`frontend/`) en `/`.
- Ofrece una API JSON en `/api`: usuarios y sesiones, planos y escenarios por usuario, y
  todos los cálculos de la interfaz con el núcleo `compartido/core/`.
- Guarda los datos en archivos JSON dentro de `datos/` (no se sube a Git).

## Archivos

| Archivo | Contenido |
|---|---|
| `servidor.ts` | Punto de entrada: lee la configuración y escucha. |
| `app.ts` | Arma el servidor: enruta `/api/*` y sirve el resto como archivos. |
| `config.ts` | Puerto, carpeta de datos y otros ajustes (variables de entorno). |
| `http.ts` | Respuestas JSON, lectura del cuerpo con límite, cookies, protección CSRF y enrutador. |
| `auth.ts` | Contraseñas con scrypt, tokens de sesión y límite de intentos. |
| `almacen.ts` | Almacén en archivos JSON con escrituras atómicas y en cola. |
| `estaticos.ts` | Archivos de `frontend/` (sin salir de la carpeta ni publicar los `.ts`). |
| `contexto.ts` | Lo que recibe cada ruta (petición, usuario, almacén…). |
| `rutas/` | `salud`, `auth`, `documentos` (planos y escenarios), `calculos` y `servicios`. |
| `../compartido/servicios/` | Lo que pide cada página: `calculadoras`, `interferencias`, `arreglo`, `escenario`, `asistente` y `visor`. `registro.ts` lista los que se pueden pedir. |
| `../compartido/core/` | Núcleo de cálculo acústico, con sus pruebas en `tests/unit/` y `tests/aceptacion/`. |

Las pruebas están en `tests/backend/` y se ejecutan con `npm run test:backend`.

## Configuración

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `5173` | Puerto. |
| `HOST` | `127.0.0.1` | Solo este equipo. Usa `0.0.0.0` para abrirlo a la red local. |
| `MSOUND_DATOS` | `datos/` | Carpeta de usuarios, sesiones y documentos. |
| `MSOUND_FRONTEND` | `frontend/` | Carpeta de la interfaz. |
| `MSOUND_COOKIE_SEGURA` | (vacío) | `1` si el servidor está detrás de HTTPS. |

En PowerShell: `$env:PORT=8080; npm start`.

## API

Todas las respuestas son JSON. Los errores tienen la forma `{ "error": "mensaje", "campo"?: "…", "detalles"?: ["…"] }`.
Las peticiones que cambian algo deben enviar `Content-Type: application/json`.

### Salud

| Método y ruta | Respuesta |
|---|---|
| `GET /api/salud` | `{ estado: "ok", versionApi: 1, … }` |

### Usuarios y sesión

La sesión es una cookie `HttpOnly` y `SameSite=Strict` que dura 30 días.

| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `POST /api/auth/registro` | `{ usuario, contrasena }` | `201 { usuario }` y abre sesión. `409` si ya existe. |
| `POST /api/auth/entrar` | `{ usuario, contrasena }` | `200 { usuario }`. `401` si no coincide; `429` tras 7 fallos seguidos (15 min). |
| `POST /api/auth/salir` | `{}` | `204` |
| `GET /api/auth/yo` | — | `200 { usuario }` o `401` |

Usuario: de 3 a 32 caracteres (`a-z`, `0-9`, `.`, `_`, `-`), sin distinguir mayúsculas.
El registro pide nombre completo, correo electrónico, usuario y contraseña. Para entrar solo se necesitan usuario y contraseña. Una contraseña nueva lleva de 8 a 200 caracteres; las cuentas anteriores con una más corta siguen entrando. Se recomienda una frase larga y única.

### Planos y escenarios (necesitan sesión)

`<tipo>` es `planos` (archivos `.msound-stage.json`) o `escenarios` (`.msound.json`).
Cada usuario solo ve los suyos.

| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `GET /api/<tipo>` | — | `{ documentos: [{ id, nombre, creado, actualizado, bytes }] }` |
| `POST /api/<tipo>` | `{ contenido, nombre?, id? }` | `201 { documento }`. `422` si el contenido no es válido. En planos, `id` es un UUID elegido por el cliente: repetir el alta con el mismo nombre y contenido responde `200` con el mismo documento; con otros datos, `409`. |
| `GET /api/<tipo>/:id` | — | `{ documento, contenido }` |
| `PUT /api/<tipo>/:id` | `{ nombre?, contenido? }` | `{ documento }`. `404` si el documento no está en tu cuenta: borrado o de otra cuenta dan la misma respuesta, igual que en FastAPI. Nunca lo crea. |
| `DELETE /api/<tipo>/:id` | — | `204` |
| `GET /api/escenarios/:id/ab` | — | Cifras A/B del escenario guardado (retardos o arreglos). |

Los escenarios se validan con `core/escenario.ts`. De los planos solo se comprueban el formato
y la versión; la interfaz hace la validación completa al abrirlos.

### Servicios de la interfaz (no necesitan sesión)

`POST /api/servicios/<grupo>/<nombre>` con el cuerpo `{ "args": [...] }`. Es lo que usa el
frontend: cada página envía los campos tal como los escribe la persona (ms, grados) y recibe
el resultado listo para dibujar. Cuerpo y respuesta usan `compartido/codec.ts`, que conserva
`NaN`, `Infinity` y los arreglos tipados (`Float64Array`…). Solo se pueden pedir los servicios
de `servicios/registro.ts`; sus tipos forman el contrato que lee el frontend (`npm run contrato`).

Un dato inválido responde `400` con el `campo` a corregir; un archivo inválido, `422`.

### Cálculos sueltos (no necesitan sesión)

Todos son `POST` y devuelven el resultado del núcleo con su `procedencia`. Un dato fuera de
rango responde `400` con el `campo` a corregir.

| Ruta | Cuerpo |
|---|---|
| `/api/calculos/velocidad-sonido` | `{ temperatura }` (°C) |
| `/api/calculos/longitud-onda` | `{ frecuencia, velocidad? }` (Hz, m/s) |
| `/api/calculos/retardo` | `{ fuentes: [{ nombre, posicion: { x, y, z }, retardo? }], receptor: { nombre, posicion }, velocidad? }` |
| `/api/calculos/fase` | `{ frecuencia, diferenciaTiempo, fase1?, fase2?, polaridadInvertida? }` |
| `/api/calculos/spl` | `{ nivelReferencia, distanciaReferencia, distancia, escala: "calibrada" \| "relativa" }` |
| `/api/calculos/escenario` | `{ escenario }` (contenido de un `.msound.json` de retardos o arreglos) |

## Seguridad

- Por defecto solo escucha en `127.0.0.1`. Si lo abres a la red, ponlo detrás de HTTPS y usa
  `MSOUND_COOKIE_SEGURA=1`.
- Contraseñas con scrypt y sal por usuario; en disco solo queda el SHA-256 de cada token de sesión.
- Contra peticiones de otros sitios: cookie `SameSite=Strict`, cuerpo JSON obligatorio y
  comprobación del encabezado `Origin`.
- Cuerpos de 6 MB como máximo, 500 documentos por usuario y tipo, y tiempo límite por petición.
- El almacén en archivos JSON sirve para uso local o pocos usuarios. Para muchos usuarios a la
  vez conviene pasar `almacen.ts` a una base de datos; el resto del backend no cambia.
