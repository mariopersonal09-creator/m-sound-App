# M-Sound · Stage Plot Designer — Levantamiento funcional

> **Documento interno. Borrador.** No forma parte de la app ni del documento que recibe el técnico.
> Sirve para entender qué hace el Stage Plot, en qué orden y con qué reglas, antes de decidir cambios.

**Actualizado el 29 de diciembre de 2026.** Rama `motor-python-independiente`, base `18426c7` y archivos locales en desarrollo, incluidos Simple y estructuras. Las observaciones de navegador corresponden a la revisión del 17 de diciembre (`21fe9d6`). Los cambios del 29 se contrastaron con el código y las pruebas. El alcance funcional sigue abierto a revisión.

Convenciones del documento:

- **AF-xxx**: funcionalidad (lo que la persona puede hacer).
- **RN-xxx**: regla de negocio (una condición que el sistema hace cumplir).
- **Observado**: lo vi funcionar en el navegador. **En código**: lo leí en el código, sin ejecutarlo. **Pendiente**: falta comprobarlo.

---

## 0. Diagrama de secuencia general

**Flujo actual del editor.** Se lee de arriba abajo. El ejemplo usa FastAPI para el guardado opcional. La descarga y la presentación local funcionan también sin cuenta. Ver [plan técnico y secuencias objetivo](plan-msound.md) y [versión visual](MSound-secuencias.pdf).

```mermaid
sequenceDiagram
    participant T as Técnico
    participant E as Editor
    participant L as Navegador
    participant A as FastAPI
    participant D as PostgreSQL
    E->>L: Leer modo, borrador y vínculo
    L-->>E: Plano recuperado o inicio con ejemplo
    opt Abrir desde la cuenta
        E->>A: GET /api/planos/{id} con sesión
        A->>D: Consultar por titular e ID
        D-->>A: Plano y revisión
        A-->>E: Contenido para leerPlano
    end
    T->>E: Elegir Simple o Avanzado
    loop Cada edición confirmada
        T->>E: Ajustar sitio, equipos, canales y mezclas
        E->>E: Recalcular inventario y hallazgos
        E->>L: Guardar borrador y vínculo local
        E-->>T: Actualizar vistas y avisar si falla el guardado
    end
    opt Guardar en mi cuenta
        E->>A: POST con UUID o PUT con revisión
        A->>D: Verificar acceso y escribir sin duplicar
        D-->>A: Resultado de la operación
        alt Guardado confirmado
            A-->>E: ID y revisión del servidor
            E->>L: Actualizar vínculo
        else Conflicto o plano ausente
            A-->>E: 409 o 404
            E-->>T: Conservar borrador y ofrecer opciones
        end
    end
    T->>E: Guardar versión o preparar entrega
    E->>L: Versiones locales, archivo, PDF, PNG o CSV
    L-->>T: Vista previa o descarga según la salida
```

El guardado en cuenta es manual. Si se pierde la respuesta, el editor reconcilia el envío pendiente antes de reintentar. Ante 409 se debe distinguir conflicto de revisión, ID existente y cupo. Ante 404 al actualizar, pregunta antes de crear otra copia. Una sesión vencida o falta de red no debe borrar el borrador. Ver [reglas y casos de reintento](../integracion.md).

**Hay tres números diferentes.** El formato del archivo es v3. La revisión de PostgreSQL controla cambios concurrentes. El número visible de una versión identifica una copia local y se puede repetir si se elimina la última. «Aprobada» es una etiqueta manual hasta implementar el portal.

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
| RN-004 | El importador acepta `msound-stage-plot` v1, v2 y v3 y devuelve v3. FastAPI aún verifica solo la envoltura del plano y el nombre. | En código |
| RN-005 | Cada campo del archivo se valida (tipos, rangos, IDs únicos, máximo 250 elementos). Un error impide abrirlo y el plano actual no cambia. | En código |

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

### AF-009 — Simple y Avanzado

En código local. Simple se abre por defecto sin preferencia previa. Es una sola página sin pasos ni pestañas, en orden de secuencia: datos del montaje, plano, canales, mezclas, notas y PDF. Los accesos rápidos buscan espacio, insertan conjuntos y crean mezclas para las cuñas nuevas. El lienzo simplificado prioriza el nombre y los canales del músico o instrumento principal. La fecha y el contacto pertenecen a la hoja. Avanzado ofrece el resto de herramientas. El modo se recuerda en el navegador y ambos editan el mismo plano.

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
| RN-015 | Máximo 250 elementos por plano. | En código |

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
| 3D / Frente / Planta 2D | Cambia la vista | — | Observado |
| ↶ ↷ | Deshacer y rehacer, hasta 60 pasos (no sobrevive a la recarga) | Todas | En código |
| − + Encuadrar | Zoom y encuadre | Todas | Observado |
| Seleccionar varios | Marcar equipos en ambas vistas, buscar sin perder marcas y agrupar. Alinear y distribuir desde la planta | Planta 2D y 3D | En código |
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

### AF-014 a AF-018 — Ampliaciones del montaje

| ID | Recorrido actual en código | Control que debe conservarse |
|---|---|---|
| AF-014 | Definir espacios alrededor, zona de público, forma, lado, densidad, pasillo, preferencial, pista y escucha. | Distinguir altura sobre piso de altura sobre tarima. El aforo es estimado. |
| AF-015 | Previsualizar pórticos y otras estructuras. Configurar torres, techos, rampas, barandas, escaleras o vallas. Colgar equipos compatibles. | La previsualización no modifica el historial. Revisar apoyos y elementos que pierden soporte al editar. |
| AF-016 | Agregar PA, emparejar los dos lados, ajustar cajas de line array, pantalla LED por módulos y reparto de luces. | Distinguir cajas de marcos y módulos de pantallas. Poder deshacer el cambio. |
| AF-017 | Agregar la parte reconocida de un pedido, revisar lo pendiente y aceptar genéricos o corregir. Editar canales en tabla. | Conservar los fragmentos pendientes y no duplicar al corregir. |
| AF-018 | Explorar músicos, posturas, vestuario, detalle y cámaras. Usar atajos, arrastre, pellizco y selección compartida. | El segundo dedo cancela el arrastre accidental. Comprobar en teléfono físico. |

Las estructuras se dibujan para planear el montaje. La app no verifica cargas ni anclajes. Las reglas de revisión de diciembre son una referencia parcial. Consultar también `stage-plot-revision.ts`, `stage-plot-colgado.ts` y `stage-plot-apoyos.ts`.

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

Notas libres y rider de backline incluidos en la impresión. Se puede crear un rider en blanco o desde el plano, organizarlo por secciones, reservar canales vacíos y revisar el inventario asociado.

---

### AF-042 — Presentación para el cliente

En Guardar e imprimir, elegir una o dos opciones y vistas Público, Lateral o Detalle. Comparar A y B con encuadre común. Las cámaras viajan con el plano. La presentación en PDF o PNG omite la información técnica interna. Compartir por enlace y recibir una decisión siguen pendientes.

### AF-043 — Guía técnica y cargue

Elegir plano o versión. La guía reúne planta acotada, frente, lateral, posiciones, pendientes, diferencias de cantidades y cargue de salida y regreso. Incluye también equipos ocultos. Permite exportar la lista a CSV. Las cantidades dibujadas no implican existencias ni reservas por fecha.

---

## 6. Estados del plano

| Estado | Descripción |
|---|---|
| Ejemplo intacto | Recién cargado. Reemplazarlo no pide confirmación. |
| Borrador local | Con cambios, guardado solo en este navegador. |
| Guardado en archivo | Coincide con el último «Guardar plano» (no pide confirmación al reemplazar). |
| Vinculado a la cuenta | Tiene ID y, en FastAPI, revisión del servidor. «Guardar en mi cuenta» lo actualiza. |
| Versión | Copia con nombre y estado (Borrador / Enviada / Aprobada) en este navegador. |

Son estados funcionales para el análisis; en el código no existen como una sola variable.

---

## 7. Pendientes de contraste

- **RN-021**: ¿la impresión debe seguir los interruptores Rótulos y Rejilla de la pantalla, o mantenerse siempre completa? Hoy se mantiene completa.
- **RN-040**: ¿la revisión debería impedir imprimir con hallazgos de gravedad alta?
- Completar el recorrido desde navegador contra FastAPI en HTTPS y comprobar que otro dispositivo recupera cada cambio.
- Probar con mouse real, en papel y en un teléfono real (pendientes de `CAMBIOS_STAGE_PLOT.md`).
- Confirmar con equipos reales los símbolos de percusión menor, vientos y soportes.

## 8. Control de continuidad

| Identificador | Funcionalidad | Estado |
|---|---|---|
| AF-001 a AF-003 | Inicio, cambiar de plano y guardar | Observado en parte; en código el resto |
| AF-009 a AF-018 | Armar | Interruptores de vista observados; el resto en código |
| AF-020 a AF-024 | Conectar | En código |
| AF-030 | Revisar | En código |
| AF-040 a AF-043 | Entregar | En código |

Este levantamiento no cambia el comportamiento de la app. Las fichas siguen abiertas hasta que Mario las confirme o corrija.
