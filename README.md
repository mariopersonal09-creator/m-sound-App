# M Sound · núcleo y herramientas

Software gratuito de simulación acústica en 3D M Sound. Es una app web local para Windows,
sin conexión, construida por etapas que se pueden comprobar con pruebas.

**[Revisión de la integración](docs/integracion.md)** · [Instalación](docs/arquitectura.md) · [Motor Python](docs/motor_acustico.md) · [Respaldos y equipos](docs/operacion.md)

## Requisitos

Node 22.18 o posterior (ejecuta el backend en TypeScript sin compilarlo). La primera vez,
instala las herramientas de desarrollo con `npm install`.

## Comandos (PowerShell, dentro de esta carpeta)

| Comando | Qué hace |
|---|---|
| `.venv\Scripts\python.exe backend\main.py` | Menú de terminal con las opciones de la web, para probar el backend a mano sin navegador |
| `npm run app:api` | Windows con Python 3.13 preparado. Compila e inicia FastAPI con PostgreSQL si está configurado |
| `npm run build:offline` | Genera la carpeta portátil. Abre `portatil/index.html` con todos sus archivos |
| `npm run app` | Compila la interfaz y abre la app en <http://127.0.0.1:5173> (Ctrl+C para detener) |
| `npm run dev` | Modo desarrollo: recompila la interfaz y reinicia el backend cada vez que guardas |
| `npm run build` | Compila la interfaz (`frontend/`) a `frontend/dist/` |
| `npm start` | Inicia el backend (sirve la interfaz ya compilada y la API) |
| `npm test` | Ejecuta todas las pruebas (núcleo, interfaz y backend) |
| `npm run test:backend` | Solo las pruebas del backend |
| `npm run typecheck` | Comprueba los tipos de TypeScript del frontend y del backend |
| `npm run contrato` | Regenera los tipos de la API que usa el frontend (lo hacen solos `build`, `dev` y `typecheck`) |
| `npm run check` | `typecheck` y `test` seguidos, antes de subir cambios |
| `npm run clean` | Borra `frontend/dist/` |
| `npm run ab -- <archivo>` | Cifras A/B de un escenario desde la terminal |
| `npm run extraer` · `npm run golden` | Regeneran la copia del prototipo y los archivos patrón (ver `tests/golden/LEEME.md`) |

Si PowerShell bloquea `npm`, usa `npm.cmd` en su lugar.

## Estructura

El navegador ejecuta los servicios TypeScript de campo sin red. FastAPI permite sincronizar y calcular con Python. Node ofrece una alternativa para desarrollo y compatibilidad.

| Carpeta | Contenido |
|---|---|
| `frontend/` | Interfaz web. Consume servicios locales y conecta con la cuenta cuando corresponde. Ver `frontend/LEEME.md` |
| `motor_acustico/` | Motor de cálculo en Python, sin dependencias de la API, la base ni la interfaz. Ver `docs/motor_acustico.md` |
| `backend/` | FastAPI con PostgreSQL y servidor alternativo Node con JSON. Ver `backend/LEEME.md` |
| `compartido/servicios/` | Un servicio por página (calculadoras, interferencias, arreglo, escenario, asistente, visor 3D) |
| `compartido/core/` | Núcleo de cálculo: WAV, FFT, espectro, barrido, longitud de onda, retardo, fase, SPL, cobertura, polar, mapa, números complejos, interferencia, bandas, mapa de varias cajas, comparación, arreglo vertical, corte, uniformidad, perfil comercial, escenario versionado, asistente de retardos, WAV multicanal, captura con lazo y sesión de medición |
| `compartido/` | Además de los cálculos, el formato de intercambio (`codec.ts`) y los textos de las etiquetas |
| `.contrato/` | Tipos de la API generados desde el registro compartido (`npm run contrato`). El frontend solo importa tipos de aquí, nunca código. No se sube a Git |
| `scripts/` | Modo desarrollo, limpieza, extracción del prototipo, generación de patrones y `reproducir_ab.mjs` |
| `tests/unit/`, `tests/aceptacion/`, `tests/backend/` | Pruebas (Vitest). `tests/unit/arquitectura.test.ts` impide que el frontend importe código del backend |
| `tests/golden/` | WAV y CSV patrón del prototipo |
| `escenarios/` | Escenarios de ejemplo (`.msound.json`) con geometría inventada |
| `perfiles/` | Plantilla del perfil comercial de un arreglo (vacía: faltan los datos del fabricante) |
| `docs/` | Convenciones, fórmulas, casos de aceptación y, en `docs/revisiones/`, las capturas de las revisiones |
| `datos/` | Lo que guarda el backend (usuarios, sesiones, planos y escenarios). Se crea solo y no se sube a Git |

## Publicar la interfaz en Vercel

A Vercel va solo la interfaz (sitio estático, sin backend). Las herramientas calculan en el navegador y
guardan en el equipo; **Mi cuenta** y el guardado en el servidor no están disponibles allí.
`vercel.json` corre `npm run build:vercel`, que deja en `publico/` solo lo que se publica.

Desde esta carpeta, la primera vez (la sesión se inicia en el navegador; no pegues claves en ningún chat):

```powershell
npx vercel@latest login
```

```powershell
npx vercel@latest link
```

Cada actualización: `npm run check`, luego una vista previa y, si se ve bien, producción:

```powershell
npx vercel@latest
```

```powershell
npx vercel@latest --prod
```

El plan Hobby (gratis) es solo para uso personal o no comercial
([Términos, «Hobby Plan»](https://vercel.com/legal/terms#hobby-plan)). Si la app se cobra, pasa a Pro.
La ropa del hombre sale de las prendas de MakeHuman (CC0). Las mallas hechas con Hunyuan3D-2.1 del trompetista,
el violinista y el hombre se retiraron el 30 de diciembre de 2026; las de la mujer vienen de TripoSG (MIT).
El historial de Git todavía conserva las mallas anteriores.

## Etapas

- **Etapa 0:** base, archivos patrón y núcleo portado del prototipo con comportamiento idéntico.
- **Etapa 1:** cuatro calculadoras (longitud de onda, retardo, fase y SPL), el caso de
  10 m frente a 13,43 m y una interfaz local.
- **Etapa 2 (P1):** recuperación del impulso con referencia temporal común, cobertura
  geométrica, polar sintética y mapa en planta de una caja. Ver `docs/caso_aceptacion_p1.md`.
- **Etapa 3 (P2):** suma coherente e incoherente de varias cajas, curva por frecuencia,
  bandas de tercio de octava, mapa de dos cajas y comparación de la predicción con una
  medición. Página `frontend/interferencias.html`. Ver `docs/caso_aceptacion_p2.md` y, para el
  ensayo real pendiente, `docs/ensayo_dbr12_p2.md`.
- **Etapa 4 (P3):** arreglo vertical genérico con elementos sintéticos: geometría con
  ángulos acumulados, directividad que cambia con la frecuencia, corte vertical, perfil del
  frente al fondo, uniformidad P90 − P10 ponderada por área y comparación A/B. Formato de
  perfil comercial con plantilla vacía en `perfiles/`. Página `frontend/arreglo.html`. Ver
  `docs/caso_aceptacion_p3.md` y, para los datos que faltan, `docs/perfil_comercial_faltantes.md`.
- **Etapa 5A:** escenario versionado `.msound.json` (versión 1) para guardar una escena y
  reproducir sin IA sus cifras A/B de retardos, interferencias y arreglos. Página
  `frontend/escenario.html` y ejemplos en `escenarios/`. Ver `docs/escenarios.md` y
  `docs/caso_aceptacion_escenario.md`.
- **Etapa 5B (P4):** asistente de retardos sin IA en la versión base. Entiende preguntas como
  «¿qué pasa al frente y al fondo si alineo las cajas en el centro?» con reglas fijas, calcula con
  el motor, explica supuestos, sensibilidad y mediciones sugeridas, y verifica sin IA que las
  cifras se reproducen. Página `frontend/asistente.html` y `npm run ab -- <archivo>`.
  Ver `docs/asistente.md` y `docs/caso_aceptacion_p4.md`.
- **Etapa 6:** grabar tomas en la app. Barrido y micrófono con un segundo canal de lazo que
  cancela la latencia de la interfaz y del navegador; WAV de dos canales, sesión
  `.msound-medicion.json` y comparación de llegadas con un escenario. Página `frontend/medicion.html`,
  con modo simulado. Ver `docs/medicion.md` y `docs/caso_aceptacion_p6.md` (falta la prueba
  piloto con equipo real).

## Stage Plot Designer

Abre **Stage Plot Designer** desde la página principal. Define el ancho, el fondo y la altura
de la tarima en metros y añade equipos de audio, backline o estructuras desde la biblioteca.
**3D**, **Frente** y **Planta 2D** muestran el mismo montaje. Arrastra un espacio
libre para orbitar en 3D. Arrastra los equipos para moverlos, o edita sus coordenadas,
giro y dimensiones desde el inspector. **Cargar ejemplo** abre el montaje de banda de demostración.
La biblioteca se puede filtrar por categoría o por nombre. Incluye baterías electrónicas,
instrumentos vallenatos, micrófonos y luminarias. En la vista 3D, **Haces** permite revisar
de manera esquemática la dirección de las luces que están en el montaje. El inventario bajo
el escenario agrupa los modelos añadidos y cuenta sus unidades. Puedes asociar varias señales
y números de canal a cada elemento para armar la lista de canales.

El panel **Asistente** trabaja sin IA y tiene dos modos. **Escribir o pegar** agrega equipos
a partir de un pedido en texto. **Revisar el plano** aplica controles con reglas fijas y
lista los avisos por gravedad: canales repetidos o sin señal, micrófonos sin canal, músicos
sin monitor, monitores que no apuntan a su músico, equipos encimados o fuera de la tarima,
PA asimétrico, voces delante del PA, cables largos y circuitos cargados. Cada aviso tiene
**Ir al equipo**, y algunos tienen una corrección que no puede empeorar nada (se deshace
con **Deshacer**). La lista se actualiza sola con cada cambio. Los límites están en
`frontend/stage-plot-revision.ts` y son provisionales hasta que se verifiquen con fuentes.

El navegador conserva el borrador local. **Guardar plano** descarga un archivo editable
`.msound-stage.json` que puedes recuperar con **Abrir plano**. La app abre los planos de la
versión 1 y completa sus medidas 3D al importarlos. **Exportar PNG** descarga la vista activa.
**Imprimir / PDF** prepara la planta 2D, el inventario, la lista de canales y las notas para el rider técnico.

## Cuentas y backend

**Mi cuenta** (`cuenta.html`, enlazada desde la página principal) permite crear una cuenta,
iniciar sesión y guardar en el servidor los planos del Stage Plot y los escenarios. En el Stage
Plot, **Guardar en mi cuenta** y **Abrir de mi cuenta** hacen lo mismo que **Guardar plano** y
**Abrir plano**, pero con el servidor. Los escenarios guardados se pueden calcular (cifras A/B)
en el servidor. Todo lo demás sigue funcionando sin cuenta.

FastAPI almacena en PostgreSQL. El modo Node usa `datos/`. Las cuentas y los datos de ambos modos son independientes. Para trasladar un documento descárgalo y ábrelo en el modo de destino.
