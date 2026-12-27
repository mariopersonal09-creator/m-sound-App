# Etapa 5 (P4) · Asistente que consulta, simula y explica variantes de retardo

**Estado:** plan para aprobación de Mario · **Fecha:** 30 de noviembre de 2026 · No se ha escrito código.

> **Nota sobre el nombre del archivo.** Cuando empecé este trabajo ya existía `docs/plan_etapa5.md`
> (escrito por otra sesión a las 17:56). No lo modifiqué. Este documento es una segunda propuesta
> para la misma etapa. Al final hay una tabla con las diferencias para que escojas una o combines
> las dos.

## 1. De dónde sale este plan

| Fuente | Qué pide o qué ya existe |
|---|---|
| [Briefing](../../Documentos%20del%20proyecto/MSound_para_Claude/MSound_Proyecto_para_Claude.md), «Función del asistente de IA» | Preguntar «¿qué pasa al frente y al fondo si alineo las cajas en el centro?». El asistente lee el escenario A, calcula las llegadas, simula el ajuste en B y devuelve una tabla por receptor con el antes y el después. Identifica la caja que recibe el retardo, muestra los supuestos y señala qué medición resolvería una incertidumbre. Sin fase común puede dar llegadas geométricas, pero deja pendiente la predicción medida del nulo. Mario decide si conserva la variante. |
| Briefing, fila P4 | Depende del motor probado y de escenarios versionados. **Se cierra cuando las cifras de una comparación A/B se reproducen sin IA.** |
| Briefing, «Arquitectura» | El asistente entrega «propuestas con los parámetros y resultados que permiten reproducirlas». El proyecto debe abrirse y calcular sin conexión ni asistente. |
| [README](../README.md) | Etapas 0 a 4 hechas. Comandos `npm test`, `npx tsc --noEmit` y `npm run app`. Sin dependencias en ejecución. |
| [`compartido/core/retardo.ts`](../compartido/core/retardo.ts) | Ya hace el cálculo de fondo: `llegadas`, `alinearEnReceptor` (con `recibenRetardo` y `procedencia`), `aplicarAjustes`, `compararAntesDespues` y `evaluarReceptores`. |
| [`compartido/core/resultado.ts`](../compartido/core/resultado.ts) | `Procedencia` con origen, escala y supuestos en lenguaje claro. |
| [Caso P3](caso_aceptacion_p3.md) | Modelo de documento de cierre: comando, tabla de cifras, pasos en la interfaz y límites. |
| [Propuesta de escenario](propuesta_escenario.md) | Formato `msound-escenario` versión 1, con IDs, `ambiente`, `receptores`, `analisis.receptorAlineacionId`, `variantes` A/B y `procedencia`. **Está propuesto, no implementado ni aprobado.** |
| [Protocolo DBR12](ensayo_dbr12_p2.md) y [preguntas abiertas](ensayo_dbr12/preguntas_abiertas.md) | Qué datos faltan (latencia del DSP, polaridad, polar, temperatura) y cómo se medirían. Sirven de base para la parte «qué medición resolvería la incertidumbre». |

## 2. Idea central: la IA no toca ninguna cifra

El asistente se divide en cuatro piezas. Solo la primera puede usar IA, y es opcional.

| Pieza | Qué hace | ¿Determinista? | ¿Sin conexión? |
|---|---|---|---|
| **1. Intérprete** | Convierte la pregunta escrita en una **orden** con forma fija, por ejemplo `{ accion: "alinear_en", receptorId: "centro" }`. | En la versión base, sí: reglas sobre los nombres de los receptores del escenario. Un intérprete con IA sería un complemento opcional (decisión D1). | Sí, en la versión base. |
| **2. Ejecutor** | Valida la orden contra el escenario y llama al motor (`compararAntesDespues`). Construye B. | Sí. Funciones puras con pruebas. | Sí. |
| **3. Analizador** | Dice qué caja recibe el retardo, junta los supuestos, calcula cuánto movería el ajuste cada supuesto y escoge qué medición lo resolvería. Calcula el primer nulo **geométrico** y lo marca como pendiente de medición. | Sí. Reglas y tablas fijas en código, con pruebas. | Sí. |
| **4. Redactor** | Arma la tabla y el texto de explicación con **plantillas** que solo insertan cifras del resultado del motor. | Sí. La misma entrada da el mismo texto. | Sí. |

La orden es lo único que viaja del intérprete al resto. La selección manual en un menú produce la
misma orden. Así se puede comprobar que **con IA o sin ella, la tabla es idéntica**.

## 3. Cómo funciona una consulta

Ejemplo de trabajo (sintético, propuesto para las pruebas; no es una medición): caja principal
`caja-a` en (0, 0, 2) m y caja de refuerzo `caja-b` en (0, 10, 2) m. Receptores a 1,2 m de altura
de oído: `frente` en (0, 5), `centro` en (0, 15) y `fondo` en (0, 25). c = 343 m/s, retardos
iniciales 0 s. Pregunta: «¿qué pasa al frente y al fondo si alineo las cajas en el centro?».

### 3.1 Leer el escenario A

1. La app abre el `.msound.json` con el lector de la tarea del escenario y lo valida (formato,
   versión, `modeloCalculo`, IDs).
2. Un **adaptador** pasa de IDs a los nombres que usa `backend/core/retardo.ts` y guarda la tabla de
   correspondencia ID ↔ nombre. Toma una copia congelada de A: si A cambia mientras se revisa la
   propuesta, la propuesta se descarta.
3. Si el escenario trae una fuente que no es `puntual` (por ejemplo un arreglo), el asistente lo
   dice y no la incluye en la versión 1 (decisión D3).

### 3.2 Entender la pregunta (versión base, sin IA)

- Busca los receptores mencionados por ID o por nombre, sin tildes ni mayúsculas: «centro» →
  `centro`; «al frente y al fondo» → `frente` y `fondo` como receptores **a destacar** en la tabla.
- Reconoce un conjunto cerrado de acciones: «alinear en / alinear las cajas en» → `alinear_en`;
  «comparar A y B» → `evaluar_ab`; «qué caja recibe el retardo» → `alinear_en` con énfasis en el ajuste.
- Si no encuentra el receptor, si hay dos posibles o si la frase no encaja en ninguna acción,
  **no adivina**: muestra el menú «Alinear en» con la lista de receptores. «Centro» como punto
  geométrico que no es un receptor tampoco se adivina (decisión D4).

### 3.3 Simular B con el motor

1. El ejecutor llama `compararAntesDespues(fuentesA, receptores, "centro", c)`.
2. El motor devuelve los ajustes que hay que **añadir**, las fuentes ajustadas y la evaluación de
   todos los receptores antes y después.
3. B se construye con las fuentes ajustadas: mismos IDs y posiciones, y en cada fuente el retardo
   **total** = retardo que traía A + ajuste. Los receptores, c y la audiencia son los de A.

### 3.4 Devolver la tabla antes/después por receptor

Cifras calculadas con las fórmulas del motor para el ejemplo (redondeadas; la prueba compararía
en segundos con tolerancia de 10⁻¹² s):

| Receptor | Llegadas A (caja-a / caja-b) | Llegadas B (caja-a / caja-b) | Separación A → B | Llega primero en B |
|---|---|---|---|---|
| frente | 14,763 / 14,763 ms | 14,763 / 43,794 ms | 0,000 → **29,031 ms** | caja-a |
| **centro (objetivo)** | 43,794 / 14,763 ms | 43,794 / 43,794 ms | 29,031 → **0,000 ms** | empate |
| fondo | 72,924 / 43,794 ms | 72,924 / 72,825 ms | 29,130 → **0,098 ms** | caja-b |

Columnas propuestas:

- llegada de cada caja antes y después (ms en pantalla, s en el archivo);
- separación antes y después, y su cambio (B − A);
- quién llega primero, o «empate» si la separación es menor que la tolerancia (decisión D5);
- una marca cuando la separación pasa de **0,5 ms**, el umbral inicial de investigación del briefing;
- primer nulo **ideal** antes y después, f = 1/(2·Δt), con el rótulo «modelo ideal · sin fase
  común medida · pendiente de medición». Ejemplo: en `fondo` después, Δt = 0,098 ms → nulo ideal
  cerca de 5,1 kHz. En `frente`, 29 ms ya no es una interferencia sino un eco audible; la
  explicación lo dice en vez de dar un nulo (umbral a decidir, D6).

Debajo de la tabla:

- **Resumen de ajuste por caja:** retardo inicial, añadido y total. En el ejemplo, `caja-b`:
  0 + 29,031 = 29,031 ms; `caja-a`: 0 ms.
- **Procedencia:** modelo ideal, tiempos calculados desde geometría.
- **Supuestos** y **mediciones que los resolverían** (sección 4).
- Texto de explicación generado por plantilla, por ejemplo: «Para igualar en *centro* hay que
  retardar *caja-b* 29,03 ms. En *fondo* las llegadas quedan a 0,10 ms. En *frente*, que antes
  estaba alineado, *caja-b* llega 29,03 ms tarde».

### 3.5 Decidir

La propuesta se muestra como vista previa. Mario puede **descartarla** o **aceptarla**. Al aceptar,
B entra al escenario (con `analisis.receptorAlineacionId`) y se descarga el archivo. El asistente
nunca guarda B por su cuenta.

## 4. Caja que recibe el retardo, supuestos e incertidumbres

### 4.1 Qué caja recibe el retardo

- Se usa `alineacion.recibenRetardo` del motor y se traduce de nombre a ID.
- `backend/core/retardo.ts` marca como «recibe retardo» todo ajuste **> 0**, sin tolerancia. Un residuo
  numérico de 10⁻¹⁸ s contaría. Propongo filtrar en el código nuevo con la misma tolerancia del
  caso existente (10⁻¹² s) **sin cambiar `retardo.ts`** (decisión D5).
- Casos que la explicación cubre de forma explícita: ninguna caja recibe retardo (ya estaba
  alineado); varias cajas reciben retardo (tres o más fuentes); una caja ya traía retardo y el
  total es mayor que el añadido; todas las cajas tienen un retardo común que se podría quitar sin
  cambiar las separaciones (se informa, no se cambia).

### 4.2 Supuestos que se muestran

Se juntan tres orígenes, sin repetir:

1. Los supuestos que ya devuelve el motor (campo directo, c usada, posiciones como centro acústico,
   latencia del DSP = 0 cuando ninguna vía trae retardo).
2. `procedencia.supuestos` del escenario (por ejemplo «geometría de demostración»).
3. Los que añade el asistente: «la orden se interpretó como *alinear en centro*», si vino de texto,
   y «las dos cajas tienen la misma latencia propia», si no está medida.

Cada supuesto se etiqueta como **medido**, **declarado** o **supuesto por defecto**.

### 4.3 Cuánto pesa cada supuesto (sensibilidad determinista)

Para cada supuesto con una cota razonable, el analizador vuelve a correr el motor con la entrada
perturbada y reporta cuánto cambia el ajuste y la separación en cada receptor. Son cálculos, no
opiniones. Con el ejemplo:

| Supuesto | Perturbación propuesta (D7) | Efecto en el ajuste de caja-b | ¿Supera 0,5 ms? |
|---|---|---|---|
| c = 343 m/s | ±1,2 m/s (≈ ±2 °C) | ±0,10 ms | No |
| Posición de cada caja y receptor | ±0,05 m sobre la línea caja–receptor | hasta ±0,15 ms por punto | No por sí solo |
| Latencia propia igual en las dos cajas | Sin cota conocida | **No se puede acotar** | Desconocido |
| Fase y polaridad propias | Sin dato | No afecta las llegadas; sí el nulo | Nulo pendiente |

Cuando un supuesto no tiene cota, el asistente lo dice así y no inventa un número.

### 4.4 Qué medición resolvería cada incertidumbre

Una tabla fija en código (con pruebas) relaciona supuesto → medición. Se ordena por efecto: primero
lo que no se puede acotar, luego lo que supera 0,5 ms, luego el resto.

| Incertidumbre | Medición propuesta | Referencia en el proyecto |
|---|---|---|
| Latencia propia de cada caja o diferencia entre ellas | Medir cada caja sola en el mismo punto con referencia temporal común y restar las primeras llegadas | `impulsoConReferenciaComun` (P1) y protocolo DBR12, «Tomas» 1 y 2 |
| Posiciones | Cinta o medidor láser, x, y, z en los ejes del proyecto, al centro acústico | Protocolo DBR12, «Datos que faltan» |
| Velocidad del sonido | Termómetro en el lugar; c ≈ 331,3 + 0,606·T | Briefing, módulo Longitud de onda |
| Nulo predicho | Tomas A, B y A+B con referencia común, cortadas antes de la primera reflexión, y `compararPorBandas` | Protocolo DBR12, «Comparación» |
| Polaridad y fase propia | Signo del primer pico de cada caja sola con la misma referencia | Preguntas abiertas DBR12 |

Si el escenario dice que falta fase común, el asistente entrega las llegadas geométricas y deja el
nulo **pendiente de medición**, como pide el briefing.

## 5. Reproducir las cifras sin IA (criterio de cierre)

La IA, si se usa, solo produce la orden. Todo lo demás sale del motor. Para demostrarlo:

1. **Propuesta reproducible.** Cada propuesta guarda: ID y versión del escenario, `modeloCalculo`,
   la orden (acción + receptorId), de dónde vino la orden (`menu` o `texto`), los ajustes por ID y
   los resultados por receptor. Es lo que el briefing llama «propuestas con los parámetros y
   resultados que permiten reproducirlas». El lugar donde se guarda depende del formato de
   escenario (decisión D2).
2. **`verificarPropuesta(escenario, propuesta)`**: vuelve a correr el motor desde A y la orden, y
   compara cada llegada, separación y ajuste con tolerancia de 10⁻¹² s. Devuelve «coincide» o la
   lista de diferencias.
3. **Pruebas automáticas** en `tests/aceptacion/caso_p4.test.ts`:
   - caso 10 m frente a 13,43 m con R1 de objetivo: `caja-a` recibe +10 ms; R1 pasa de 10 ms a 0;
     R2 pasa de 0 a 10 ms y llega primero `caja-b` (cifras ya publicadas en el
     [caso de aceptación](caso_aceptacion.md));
   - caso frente/centro/fondo de la sección 3, con las cifras de la tabla;
   - la orden del menú y la orden del intérprete dan **la misma tabla, byte por byte**;
   - con el intérprete desactivado (o con uno simulado que falla) la tabla se obtiene igual;
   - reabrir A+B guardado y evaluarlo con `evaluarReceptores` no vuelve a sumar el ajuste;
   - una prueba que revisa que `backend/core/` no hace llamadas de red (`fetch`, `XMLHttpRequest`).
4. **En la interfaz**, con internet desconectado y el servidor local encendido: abrir el
   escenario, alinear desde el menú, aceptar y guardar; cerrar la pestaña, reabrir el archivo y
   pulsar **Reproducir A/B**. La tabla debe ser la misma.
5. **Opcional sin navegador:** el equipo tiene Node v26.13.0, que ejecuta TypeScript sin
   compilar. Un `scripts/reproducir_ab.mjs` podría imprimir la tabla desde el archivo con
   `node scripts/reproducir_ab.mjs escenario.msound.json`. No instala nada, pero hay que comprobarlo el
   día 1 (decisión D8).

**Cierre:** todas las pruebas en verde con `npm test`, la reproducción manual del punto 4
registrada en `docs/caso_aceptacion_p4.md` y ninguna cifra que dependa del intérprete.

## 6. Qué funciona sin conexión y qué no

| Función | Sin internet | Nota |
|---|---|---|
| Abrir y validar el escenario, elegir receptor en el menú | Sí | |
| Intérprete por reglas (versión base) | Sí | Entiende un conjunto cerrado de frases |
| Simular B, tabla, caja que recibe retardo, supuestos, sensibilidad, mediciones sugeridas, nulo ideal | Sí | Todo es código local |
| Texto de explicación por plantillas | Sí | |
| Aceptar B, guardar A+B, reabrir y reproducir | Sí | Depende de la tarea del escenario |
| Todas las pruebas | Sí | Node, TypeScript y Vitest locales |
| Intérprete con un modelo de lenguaje (opcional) | **No** | Necesita conexión, proveedor, clave y autorización (D1). Si falla, queda el menú |
| Explicación libre redactada por un modelo (no propuesta) | **No** | La dejo fuera: rompería «misma entrada, mismo texto» |

## 7. Qué depende del formato de escenario JSON

El formato está en [`propuesta_escenario.md`](propuesta_escenario.md), pendiente de aprobación y
sin implementar. Esto es lo que P4 necesita de él:

| Necesidad de P4 | Campo de la propuesta | ¿Bloquea? |
|---|---|---|
| Comprobar formato, versión y reglas de cálculo | `formato`, `version`, `modeloCalculo` | Sí, para la etapa con archivos |
| Leer c y si es fija o estimada | `ambiente.velocidadSonido`, `origenVelocidad`, `temperaturaC` | Sí |
| Receptores con ID estable | `receptores[].id`, `nombre`, `posicion` | Sí |
| Cajas de A con ID, posición y retardo | `variantes.A.fuentes[]` tipo `puntual` | Sí |
| Guardar B junto a A | `variantes.B` | Sí |
| Guardar el receptor objetivo | `analisis.receptorAlineacionId` | Sí |
| Supuestos y procedencia | `procedencia` | Sí |
| Saber si hay fase o referencia común medida | No hay un campo explícito. Se podría deducir de `procedencia.origen` y de los recursos, pero sería frágil | **Falta** (D2) |
| Guardar la orden y su origen (`menu`/`texto`) para reproducir | No existe | **Falta** (D2) |
| Leer y escribir el archivo en la app | `backend/core/escenario.ts` y `frontend/escenario_archivo.ts` de esa propuesta | Sí |

**Se puede hacer antes de tener el formato** (días 1 a 4): orden, ejecutor, analizador, redactor e
intérprete por reglas, trabajando con los tipos que ya existen (`Fuente`, `Receptor`) y escenarios
armados en memoria dentro de las pruebas.

**Necesita el formato implementado** (días 5 a 7): adaptador, propuesta guardada,
`verificarPropuesta` sobre archivo, interfaz con abrir/aceptar/guardar y la prueba de reapertura.

## 8. Plan por días

Comandos en PowerShell dentro de `msound-app`. Si PowerShell bloquea `npm`, usar `npm.cmd`.
Todos los archivos son **nuevos**; no se modifica ninguno existente sin pedir permiso.

| Día | Trabajo y archivos nuevos | Comandos | Evidencia para cerrar el día |
|---|---|---|---|
| **1 · Contrato y caso** | `backend/core/asistente_orden.ts`: tipos de la orden y de la respuesta (tabla, ajustes, supuestos, incertidumbres, procedencia). `tests/aceptacion/caso_p4.test.ts` con los dos casos de la sección 5 y sus cifras esperadas escritas a mano (fallan hasta el día 2). Revisar `node --version` y si Node ejecuta `backend/core/*.ts` directamente. | `npx vitest run tests/aceptacion/caso_10_13.test.ts` · `npx tsc --noEmit` | La prueba existente sigue en verde. Los casos nuevos tienen entradas y resultados explícitos. |
| **2 · Ejecutor** | `backend/core/asistente_ejecutor.ts`: valida la orden y llama a `compararAntesDespues`; construye B con retardos totales; arma las filas de la tabla; decide «empate» con tolerancia; identifica la caja que recibe el retardo. `tests/unit/asistente_ejecutor.test.ts`: receptor inexistente, ya alineado, tres fuentes, retardo inicial, retardo común, A intacta. | `npx vitest run tests/unit/asistente_ejecutor.test.ts tests/aceptacion/caso_p4.test.ts` · `npx tsc --noEmit` | Los dos casos de aceptación pasan. A no cambia tras simular. |
| **3 · Analizador** | `backend/core/asistente_analisis.ts`: unión de supuestos, sensibilidad (c y posiciones), tabla supuesto → medición, nulo ideal con rótulo de pendiente, marca de 0,5 ms. `tests/unit/asistente_analisis.test.ts`: 1 ms → nulo ideal de 500 Hz (ejemplo del briefing), sensibilidad a c del ejemplo (≈ ±0,10 ms), latencia sin cota reportada como tal. | `npx vitest run tests/unit/asistente_analisis.test.ts` · `npx tsc --noEmit` | Cada incertidumbre trae su medición sugerida y su efecto o «sin cota». |
| **4 · Intérprete y redactor** | `backend/core/asistente_interprete.ts` (reglas, sin IA) y `backend/core/asistente_redactor.ts` (plantillas). `tests/unit/asistente_interprete.test.ts`: la pregunta del briefing, sin tildes, receptor ambiguo, receptor inexistente, frase fuera del conjunto. `tests/unit/asistente_redactor.test.ts`: misma entrada, mismo texto. | `npx vitest run tests/unit/asistente_interprete.test.ts tests/unit/asistente_redactor.test.ts` · `npm test` | La pregunta del briefing da la orden `alinear_en centro` con frente y fondo destacados. Las 183 pruebas anteriores siguen en verde. |
| **5 · Adaptador y propuesta** *(requiere el formato implementado)* | `backend/core/asistente_escenario.ts`: escenario ↔ tipos del motor (IDs ↔ nombres), propuesta reproducible y `verificarPropuesta`. `escenarios/asistente-frente-centro-fondo.msound.json` con el caso de la sección 3. `tests/unit/asistente_escenario.test.ts`. | `npx vitest run tests/unit/asistente_escenario.test.ts tests/aceptacion/caso_p4.test.ts` | Abrir el archivo, simular, guardar A+B y verificar da «coincide». Reabrir no suma el ajuste dos veces. |
| **6 · Interfaz local** | `frontend/asistente.html`, `frontend/asistente.ts`, `frontend/asistente.css`: abrir escenario, campo de pregunta y menú «Alinear en», tabla, ajuste por caja, supuestos, mediciones sugeridas, aceptar/descartar, guardar, **Reproducir A/B**. Enlazarla desde `index.html` cambia un archivo existente: pedir permiso antes (D9). | `npm run app` → <http://127.0.0.1:5173/asistente.html> · `npx tsc --noEmit` | Con internet desconectado: abrir, alinear, aceptar, guardar, cerrar, reabrir y obtener la misma tabla. |
| **7 · Aceptación y entrega** | `docs/caso_aceptacion_p4.md` al estilo del caso P3: comando, tablas, pasos en la interfaz, límites. Si se aprueba D8, `scripts/reproducir_ab.mjs`. Proponer el texto para el README (cambio que necesita permiso). | `npm test` · `npx tsc --noEmit` · `npm run app` | Pruebas en verde y reproducción manual sin conexión anotada. |
| *8 · Opcional* | Solo si apruebas D1 con un modelo de lenguaje: adaptador en el servidor local que pide al modelo **únicamente** la orden en el formato fijo, la valida y, si falla, deja el menú. Pruebas con un intérprete simulado, sin red. | `npx vitest run tests/unit/asistente_interprete_ia.test.ts` | La orden del modelo y la del menú dan la misma tabla. Sin conexión, todo sigue funcionando. |

## 9. Decisiones que necesitan a Mario

| # | Decisión | Mi propuesta |
|---|---|---|
| **D1** | ¿El «asistente de IA» usa un modelo de lenguaje para entender la pregunta? Opciones: (a) solo reglas y menú, sin IA en la app; (b) reglas + modelo opcional que solo produce la orden; (c) sin IA en la app, y la IA es Claude Code usando las mismas funciones desde la terminal. | Empezar con **(a)**, que ya cumple el criterio de cierre, y decidir (b) o (c) después. (b) requiere escoger proveedor, clave y costo, y enviar la pregunta y los nombres de receptores fuera del equipo. |
| **D2** | Dónde se guardan la orden, su origen y si hay referencia común medida. El formato propuesto no tiene esos campos. | Pedir a la tarea del escenario un bloque opcional `analisis.consulta` (orden y origen) y un indicador de referencia temporal común en `procedencia` o en las fuentes. Si no, un archivo aparte `.msound-propuesta.json`. |
| **D3** | ¿P4 versión 1 cubre solo cajas puntuales de retardo? | Sí. Arreglos e interferencias después. |
| **D4** | Si la pregunta nombra un punto que no es un receptor («en el centro del público»), ¿se crea un receptor? | No en la versión 1: se pide escoger uno de la lista. |
| **D5** | Tolerancia para «empate» y para «recibe retardo». | 10⁻¹² s, la del caso existente, aplicada en el código nuevo sin tocar `retardo.ts`. |
| **D6** | A partir de qué separación se deja de hablar de nulo y se habla de eco. | Propongo discutirlo con datos; mientras tanto, mostrar el nulo ideal solo por debajo de un valor que tú fijes. |
| **D7** | Cotas para la sensibilidad: ±1,2 m/s en c (≈ ±2 °C) y ±0,05 m en posiciones. | Usarlas como valores por defecto editables y mostrar siempre cuáles se usaron. |
| **D8** | ¿Se agrega `scripts/reproducir_ab.mjs` para reproducir sin navegador? | Sí, si el día 1 confirma que Node ejecuta los `.ts` sin instalar nada. |
| **D9** | Cambios a archivos existentes al final: enlace en `index.html` y sección en `README.md`. | Pedirlos aparte cuando la página funcione. |
| **D10** | Cuál de los dos planes se adopta (`plan_etapa5.md` o este). | Ver la tabla siguiente. |

## 10. Diferencias con `docs/plan_etapa5.md`

| Tema | `plan_etapa5.md` | Este plan |
|---|---|---|
| Interpretación de la pregunta | La IA interpreta; menú manual de respaldo | Reglas deterministas por defecto; IA opcional (D1) |
| Supuestos e incertidumbres | Muestra supuestos y la falta de referencia común | Además calcula cuánto pesa cada supuesto y relaciona cada uno con una medición concreta del protocolo DBR12 |
| Nulo | Lo deja pendiente sin fase común | Da el nulo **ideal** rotulado como pendiente de medición |
| Caso de aceptación | 10 m frente a 13,43 m (+ uno de tres receptores sin geometría fija) | El mismo, más un caso frente/centro/fondo con cifras calculadas |
| Días | 5, todos después de la tarea del escenario | 7 (+1 opcional); los días 1 a 4 no esperan el formato |
| Campos que faltan en el formato | No los señala | Señala la orden y la referencia común (D2) |
| Comando de tipos | `npm run typecheck` (existe en `package.json`) | `npx tsc --noEmit` (el del README); son equivalentes |

## 11. Límites

- **Campo directo**, sin reflexiones; posiciones como puntos. Lo mismo que el motor actual.
- Las cifras de la sección 3 son de una geometría **sintética** propuesta aquí; deben confirmarse
  con la prueba del día 1.
- Nada de este plan valida el modelo contra las DBR12 reales: eso sigue en el ensayo P2.
