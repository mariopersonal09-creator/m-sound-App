# M-Sound · Stage Plot Designer — Levantamiento funcional

> **Documento interno. Borrador.** No forma parte de la app ni del documento que recibe el técnico.
> Sirve para entender qué hace el Stage Plot, en qué orden y con qué reglas, antes de decidir cambios.

**Fecha:** 17 de diciembre de 2026
**Versión revisada:** rama `motor-python-independiente`, commit `21fe9d6`, más los cambios de esta fecha.
**Fuentes:** código de `frontend/stage-plot*.ts` y `stage-plot.html`, ejecución en el navegador en `localhost:5180` y `docs/CAMBIOS_STAGE_PLOT.md`.
**Estado general:** en levantamiento. Ninguna ficha se da por cerrada hasta que Mario la confirme.

Convenciones del documento:

- **AF-xxx**: funcionalidad (lo que la persona puede hacer).
- **RN-xxx**: regla de negocio (una condición que el sistema hace cumplir).
- **Observado**: lo vi funcionar en el navegador. **En código**: lo leí en el código, sin ejecutarlo. **Pendiente**: falta comprobarlo.

---

## 0. Diagrama de secuencia general

Actores: el **Técnico** (quien arma el montaje), el **Plano** (el editor y su borrador), la **Revisión** (los controles automáticos) y el **Rider** (el documento que se entrega).

```
Técnico                    Plano                     Revisión                  Rider
   │                         │                          │                        │
   │── Define el montaje ───▶│  (nombre, ancho, fondo,  │                        │
   │                         │   altura de tarima)      │                        │
   │── Ubica equipos ───────▶│  (biblioteca, asistente, │                        │
   │                         │   conjuntos, ficha)      │                        │
   │── Asigna canales ──────▶│                          │                        │
   │                         │── cada cambio ──────────▶│ recalcula hallazgos    │
   │◀──────────── hallazgos (alta / media / baja) ──────│                        │
   │── Ajusta en escenario ─▶│  («Ir al equipo»)        │                        │
   │                         │── borrador local en cada cambio                   │
   │── Prepara el documento ──────────────────────────────────────────────────▶│
   │                         │                          │   imprimir / PDF / PNG │
   │◀──────────────────────────────────────────── documento para el montaje ─────│
```

El borrador se guarda en el navegador en **cada** cambio (RN-001). Guardar en archivo o en la cuenta es una acción aparte.

---

## 1. Inicio y origen del plano

### AF-001 — Abrir el Stage Plot

| Situación al abrir | Resultado | Estado |
|---|---|---|
| Hay borrador en este navegador | Se recupera: «Borrador recuperado de este navegador.» | Observado |
| No hay borrador | Carga el montaje de ejemplo y lo avisa | Observado |
| El borrador está dañado | Plano vacío y aviso de error; propone abrir o guardar archivos | En código |
| Dirección con `?nube=<id>` | Abre ese plano de la cuenta y luego borra el `id` de la dirección | En código |

### AF-002 — Cambiar de plano

```
Cabecera / Montaje
    ├── Nuevo plano ──────────┐
    ├── Cargar ejemplo ───────┤── ¿hay cambios sin guardar en archivo?
    ├── Abrir plano (archivo) ┤       ├── No → reemplaza sin preguntar
    └── Abrir de mi cuenta ───┘       └── Sí → confirmar
                                            ├── Aceptar → reemplaza y suelta el vínculo con la cuenta
                                            └── Cancelar → todo sigue igual, vínculo incluido
```

| Regla | Descripción | Estado |
|---|---|---|
| RN-002 | Solo se pide confirmación si hay cambios que no se guardaron en un archivo. | Observado |
| RN-003 | Un archivo de más de 5 MB se rechaza antes de leerlo. | En código |
| RN-004 | Solo se aceptan planos `msound-stage-plot` de versión 1 o 2; la 1 se migra. | En código |
| RN-005 | Cada campo del archivo se valida (tipos, rangos, IDs únicos, máximo 100 elementos). Un error impide abrirlo y el plano actual no cambia. | En código |

### AF-003 — Guardar

| Acción | Dónde queda | Estado |
|---|---|---|
| Automático en cada cambio | Borrador en este navegador | Observado |
| Guardar plano | Archivo `.msound-stage.json` descargado | En código |
| Guardar en mi cuenta | Servidor (requiere sesión). Si el plano vino de la cuenta, lo actualiza con su revisión. | Observado con servidor simulado |
| Guardar versión | Hasta 20 versiones con nombre y estado, solo en este navegador | En código |

| Regla | Descripción | Estado |
|---|---|---|
| RN-001 | Todo cambio guarda el borrador local; si el navegador lo rechaza, se avisa y se sugiere «Guardar plano». | Observado |
| RN-006 | El vínculo con el plano de la cuenta sobrevive a la recarga (corregido el 17-12-2026). | Observado |
| RN-007 | Todas las pestañas comparten un borrador. Si otra pestaña lo cambia, esta avisa antes de pisarlo. | Observado |
| RN-008 | Las versiones no viajan dentro del archivo del plano. | En código |

---

## 2. Armar: ubicar equipos

### AF-010 — Medidas del montaje

Nombre, ancho y fondo (1 a 100 m), altura de tarima y «Ajustar a 0,25 m» (imán de rejilla).

| Regla | Descripción | Estado |
|---|---|---|
| RN-010 | Con el imán activo, mover o soltar redondea X e Y a 0,25 m. Las flechas mueven 0,25 m; con Mayús, 1 m. Sin imán, 5 cm. | En código |
| RN-011 | Si el escenario se achica y el área de impresión ya no cabe, el área se descarta sola. | En código |

### AF-011 — Agregar equipos

```
Agregar al plano
    ├── Biblioteca
    │     ├── Equipos ── buscador + filtros por familia
    │     ├── Conjuntos ── (p. ej. «Saxofonista») varios equipos de una vez
    │     └── Escenarios ── montajes completos de muestra
    ├── Asistente de texto ── «Agrega dos Shure SM58 al frente y una batería al fondo»
    ├── Altavoces en serie ── anillo circular, anillo rectangular o línea (2 a 16 cajas)
    └── Ficha de músico ── archivo de ficha → propuesta → «Agregar propuesta»
```

| Regla | Descripción | Estado |
|---|---|---|
| RN-012 | Lo que se agrega sobre una tarima queda apoyado en su cima (Z). | En código |
| RN-013 | Altavoces en serie rechaza lo que no cabe en el escenario. | En código |
| RN-014 | La ficha de músico nunca agrega directo: primero muestra una propuesta. | En código |
| RN-015 | Máximo 100 elementos por plano. | En código |

### AF-012 — Editar un elemento (inspector «Elemento»)

Posición y giro, dimensiones, grupo, con o sin músico, apariencia del músico, fotos propias (normal y desde arriba), canales, consumo y circuito, duplicar y quitar.

| Regla | Descripción | Estado |
|---|---|---|
| RN-016 | Un grupo se mueve y gira entero; si no cabe en el escenario, no gira. | En código |
| RN-017 | Una tarima lleva consigo los equipos que sostiene. | En código |
| RN-018 | Una Z puesta a mano no la pisa el apoyo automático. | En código |
| RN-019 | Solo ciertos instrumentos admiten músico, cada uno con su postura (de pie, sentado o ambas). | En código |

### AF-013 — Mover y ver el escenario

| Control | Qué hace | Vistas | Estado |
|---|---|---|---|
| Perspectiva 3D / Frente / Planta 2D | Cambia la vista | — | Observado |
| ↶ ↷ | Deshacer y rehacer, hasta 60 pasos (no sobrevive a la recarga) | Todas | En código |
| − + Encuadrar | Zoom y encuadre | Todas | Observado |
| Seleccionar varios | Selección múltiple, alinear y distribuir | Planta 2D | En código |
| **Rótulos** | Muestra u oculta los nombres. El seleccionado conserva el suyo. | **Todas** (nuevo en Planta 2D) | Observado |
| **Rejilla** | Muestra u oculta las líneas de medida; el contorno, el frente y las medidas totales quedan. | **Todas** (nuevo en Planta 2D) | Observado |
| **Fotos** | Fotos de catálogo o símbolos. En Planta 2D afecta al seleccionado y a las fotos propias. | Todas | Observado |
| Más opciones | Medir, cota, unidades (m / ft-in), haces de luz (3D), guías al arrastrar y cotas (2D), capas visibles, cableado | Según vista | Observado |

| Regla | Descripción | Estado |
|---|---|---|
| RN-020 | Rótulos, Rejilla y Fotos se recuerdan en este navegador y no van dentro del archivo del plano. | Observado |
| RN-021 | La impresión de la Planta 2D siempre rotula todo y lleva rejilla: el documento de montaje no depende de cómo se ve la pantalla. | En código. **Por confirmar con Mario.** |
| RN-022 | Con capas ocultas, la planta lo dice y los anexos se titulan «del montaje completo». | En código |

---

## 3. Conectar: canales, patch, salidas, energía y retardos

### AF-020 — Lista de canales

Cada equipo tiene una o varias entradas (canal, señal, micrófono o DI, notas). La lista se arma sola a partir de los equipos.

### AF-021 — Patch de cableado

Rutas de cable desde cada equipo hasta su caja; capa «Cableado» en 2D y 3D.

### AF-022 — Salidas y mezclas de monitor

Hasta 24 salidas (cuña, in-ear, sidefill, otro), cada una vinculable a un equipo del escenario.

| Regla | Descripción | Estado |
|---|---|---|
| RN-030 | Si se quita el equipo vinculado a una mezcla, el vínculo se suelta. | En código |
| RN-031 | El patch sin caja se suelta al guardar. | En código |

### AF-023 — Energía por circuito

Consumo por equipo, circuito, voltaje y breaker.

| Regla | Descripción | Estado |
|---|---|---|
| RN-032 | Aviso al pasar el 80 % del breaker y error por encima del 100 %. | En código |
| RN-033 | No se inventan vatios: un equipo sin consumo escrito no suma. | En código |

### AF-024 — Retardos de altavoces

Referencia, grupo, temperatura y margen; tabla en pantalla e impresión. Es una **estimación geométrica**, no una medición.

---

## 4. Revisar el plano

### AF-030 — Revisión automática

Se recalcula con cada cambio. «Ir al equipo» selecciona el elemento en el plano.

| Gravedad | Controles |
|---|---|
| Alta | canal repetido, equipos encimados, apoyo parcial, fuera de tarima, voz delante del PA (riesgo de realimentación), circuito excedido |
| Media | micrófono sin canal, sin monitores, músico sin monitor, monitor que no apunta, revisar apoyo, cruce interno del músico, cable largo, circuito sobre 80 % |
| Baja | canal sin nombre de señal, monitor sin músico, PA asimétrico, consumo sin circuito |

| Regla | Descripción | Estado |
|---|---|---|
| RN-040 | La revisión avisa pero no bloquea: se puede imprimir con hallazgos abiertos. | En código. **Por confirmar si es intencional.** |
| RN-041 | Los límites de la revisión son provisionales hasta verificar `revision.csv`. | En código |

---

## 5. Entregar: el documento

### AF-040 — Sacar el documento

```
Sacar el documento
    ├── Idioma del documento (español / inglés)
    ├── Exportar: Vista actual | Hoja completa
    ├── Imprimir / PDF ── planta + frente + anexos
    ├── Exportar PNG ── hoja de 2400 px
    ├── Hoja en planta ── cajetín y escala 1:50 / 1:100
    └── Área de impresión ── recorta solo la planta
```

| Regla | Descripción | Estado |
|---|---|---|
| RN-050 | El idioma solo traduce textos del sistema; no traduce nombres escritos a mano, marcas ni modelos. | En código |
| RN-051 | La planta impresa usa símbolos, no fotos de catálogo; las fotos propias desde arriba se respetan. | En código |
| RN-052 | El área de impresión mide al menos 1 m por lado y no recorta las vistas 3D ni de frente. | En código |

### AF-041 — Notas de montaje y rider

Notas libres y rider de backline incluidos en la impresión.

---

## 6. Estados del plano

| Estado | Descripción |
|---|---|
| Ejemplo intacto | Recién cargado. Reemplazarlo no pide confirmación. |
| Borrador local | Con cambios, guardado solo en este navegador. |
| Guardado en archivo | Coincide con el último «Guardar plano» (no pide confirmación al reemplazar). |
| Vinculado a la cuenta | Tiene id y revisión del servidor; «Guardar en mi cuenta» lo actualiza. |
| Versión | Copia con nombre y estado (Borrador / Enviada / Aprobada) en este navegador. |

Son estados funcionales para el análisis; en el código no existen como una sola variable.

---

## 7. Pendientes de contraste

- **RN-021**: ¿la impresión debe seguir los interruptores Rótulos y Rejilla de la pantalla, o mantenerse siempre completa? Hoy se mantiene completa.
- **RN-040**: ¿la revisión debería impedir imprimir con hallazgos de gravedad alta?
- Probar el guardado en la cuenta con una sesión real (hoy solo con el servidor simulado).
- Probar con mouse real, en papel y en un teléfono real (pendientes de `CAMBIOS_STAGE_PLOT.md`).
- Confirmar con equipos reales los símbolos de percusión menor, vientos y soportes.

## 8. Control de continuidad

| Identificador | Funcionalidad | Estado |
|---|---|---|
| AF-001 a AF-003 | Inicio, cambiar de plano y guardar | Observado en parte; en código el resto |
| AF-010 a AF-013 | Armar | Interruptores de vista observados; el resto en código |
| AF-020 a AF-024 | Conectar | En código |
| AF-030 | Revisar | En código |
| AF-040 a AF-041 | Entregar | En código |

Este levantamiento no cambia el comportamiento de la app. Las fichas siguen abiertas hasta que Mario las confirme o corrija.
