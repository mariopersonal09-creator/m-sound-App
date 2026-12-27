# Propuesta de escenario versionado para M-Sound

**Estado:** para aprobación de Mario · **Fecha:** 30 de noviembre de 2026.

## Hechos verificados

- El [briefing](../../Documentos%20del%20proyecto/MSound_para_Claude/MSound_Proyecto_para_Claude.md) pide un proyecto JSON versionado con fuentes, receptores, zonas de audiencia, ambiente y variantes A/B. P4 depende de que las cifras de la comparación se puedan reproducir con el motor local, sin IA.
- Las páginas de [calculadoras](../frontend/main.ts), [interferencias](../frontend/interferencias.ts) y [arreglo](../frontend/arreglo.ts) leen sus propios formularios. La página de arreglo ya calcula A/B, pero los parámetros de cada página no se guardan en un archivo común. La app se sirve al navegador desde un [servidor local](../backend/servidor.ts).
- El núcleo ya separa los contratos de cálculo. [FuenteCoherente](../compartido/core/interferencia.ts) incluye posición, orientación, nivel, polar, fase y retardo. [ConfiguracionArreglo](../compartido/core/arreglo.ts) ubica los elementos a partir del colgado, las dimensiones y los ángulos. [Malla](../compartido/core/mapa.ts) representa un rectángulo a una altura fija. [Espectro](../compartido/core/mapa_multi.ts) representa una frecuencia o una banda con excitación. [Procedencia](../compartido/core/resultado.ts) registra origen, escala y supuestos.
- La [comparación de arreglos](../compartido/core/uniformidad.ts) usa la misma malla, el mismo espectro y el mismo modo de suma. La directividad de un arreglo se evalúa mediante una función creada en memoria. El [perfil comercial](../compartido/core/perfil_arreglo.ts) tiene su propio formato y guarda ángulos y fase en grados. [Directividad de un elemento](../compartido/core/elemento.ts) · [Conversión de arreglos a fuentes](../compartido/core/motor_arreglo.ts)

## Propuesta para aprobación

### 1. Identidad y campos principales

Un archivo UTF-8 con extensión sugerida `.msound.json` representa un escenario. El identificador fijo de formato es `msound-escenario` y su primera versión es el entero **1**. Cada archivo indica una operación principal. Un escenario de cajas puntuales puede abrirse en retardos e interferencias si la vista elegida tiene los datos que requiere. Un escenario de arreglos usa el flujo de arreglos en esta primera versión. La operación principal define la vista inicial y qué campos son obligatorios.

| Campo | Contenido y regla |
|---|---|
| `formato`, `version` | Identificador y versión del archivo. Se comprueban antes de interpretar los demás campos. |
| `id`, `nombre`, `descripcion` | ID estable del escenario, título visible y descripción opcional. Renombrar el archivo o su título conserva el ID. Una copia que se usará como escenario distinto recibe otro ID. |
| `modeloCalculo` | Identificador de las convenciones de cálculo usadas. Se propone `campo_directo_v1` para la primera revisión. Es independiente de la versión del archivo. Si cambia una regla que afecta a las cifras, se identifica la revisión nueva y se informa al recalcular un escenario anterior. |
| `ambiente` | Medio `aire_homogeneo`, propagación `campo_directo`, `velocidadSonido` efectiva y `origenVelocidad` (`fijada` o `estimada_por_temperatura`). `temperaturaC` es obligatoria si se estima c por temperatura y opcional si c se fija. Se guarda el valor de c que se pasó al motor. Si se edita la temperatura en el modo estimado, c se recalcula antes de guardar. El cálculo al reabrir usa la c guardada. Si c y la temperatura están en modo estimado pero discrepan para el mismo modelo de cálculo, se pide corregir esa inconsistencia antes de recalcular. |
| `receptores` | Lista de `id`, `nombre` y `posicion` con x, y, z. La posición es la del punto de escucha. El campo puede ser una lista vacía para un escenario que solo calcula mapas. Retardos y los análisis por receptor requieren al menos uno. |
| `audiencia` | Lista de zonas con `id`, `nombre` y `malla`. Cada malla guarda `xMin`, `xMax`, `yMin`, `yMax`, `paso` y `alturaOido`. El análisis de mapas selecciona una zona a la vez. Puede quedar vacía en un escenario de solo receptores. |
| `analisis` | `tipo` principal (`retardo`, `interferencia` o `arreglo`). Para retardo, `receptorAlineacionId`. Para la vista por receptor de interferencias, `receptorPrincipalId`. Para mapas, `zonaAudienciaId` y, si se calcula cobertura en rango, `rangoNivel` con `minimo` y `maximo` en dB. Para interferencias o arreglo, `espectro` y `modoSuma`. Un proyecto cuyo tipo principal sea retardo también puede incluirlos si se va a usar en la vista de interferencias. |
| `analisis.espectro` | Tipo `frecuencia` con `frecuencia`, o tipo `banda` con `banda.centro`, `banda.inferior`, `banda.superior` y `excitacion` (`rosa` o `blanca`). `modoSuma` admite `coherente` e `incoherente`. Se guardan los límites numéricos de la banda, con precisión completa y sin redondearlos a la etiqueta del selector. |
| `analisis.corte`, `analisis.perfil` | Opcionales si se quiere reproducir un corte o un perfil de arreglo. El corte usa origen en planta, azimut, `uMin`, `uMax`, `zMin`, `zMax` y paso. El perfil usa origen en planta, azimut, `desde`, `hasta`, paso y altura de oído. Si se guardan, son comunes para A y B. La vista puede generar una selección inicial a partir de la malla y el arreglo. |
| `variantes` | A es obligatoria. B es opcional. Cada una tiene un nombre visible y su lista completa y ordenada de `fuentes`. |
| `recursos` | Polares y perfiles que intervienen en el cálculo, incluidos en el archivo y referenciados por ID. Puede estar vacío para retardo geométrico. |
| `procedencia` | `origen` (`modelo_ideal`, `medicion` o `perfil_fabricante`), `escala` (`relativa` o `calibrada`) y lista de `supuestos`. Se registra también en los recursos con su fuente, fecha y referencia física o temporal cuando aplica. El motor vuelve a determinar la procedencia de cada resultado a partir de sus entradas. Una posición medida puede alimentar una predicción de modelo ideal. |

### 2. Fuentes y directividad

| Fuente | Campos propuestos |
|---|---|
| Caja puntual de retardo | `id`, `nombre`, `tipo` = `puntual`, `posicion` y `retardo` electrónico efectivo. Los nombres son únicos dentro de la variante para mantener la correspondencia con la calculadora actual. Si se usa un valor supuesto, se registra en `procedencia.supuestos`. |
| Caja puntual de interferencia | Los campos anteriores y un bloque `acustica` obligatorio para esta operación. Incluye `orientacion.azimut`, `orientacion.elevacion`, `polarId`, `nivelEje`, `distanciaReferencia`, `escala`, `fasePropia` y `polaridadInvertida`. Cuando importa el nivel, `referenciaNivel` identifica el cero común o, si es calibrado, la referencia y condición de calibración. La fase y la polaridad desconocidas pueden tener un valor de modelo solo si se declara el supuesto. |
| Arreglo vertical | `id`, `nombre`, `tipo` = `arreglo` y `configuracion` con `colgado`, `azimut`, `inclinacionSuperior` y `angulos` ordenados de arriba hacia abajo. En un arreglo genérico se guardan `altura`, `retrocesoCentro` y `angulosPermitidos` si están definidos. El número de elementos se deduce de la lista de ángulos. Para un perfil comercial, esos parámetros fijos vienen del `perfilId` incluido en el archivo y solo se admite la geometría delantera que entiende el núcleo. |
| Ajustes del arreglo | Para el genérico, nivel en eje por elemento a una distancia de referencia, escala, referencia de nivel y descripción de la directividad (`polar_fija` o `linea_continua`, asociada a una `polarId`). En línea continua se usa la altura de la configuración. Con perfil comercial, el nivel base y la directividad se toman del recurso. `ganancias`, `retardos` y `polaridades` son opcionales. Cuando se incluyen, llevan un valor por elemento, de arriba hacia abajo. Las ganancias se suman al nivel base. Los retardos son añadidos a la latencia base del perfil, si aplica. El motor actual de arreglos fija la fase propia por elemento en 0 rad. |

Una **polar de magnitud** incluida en `recursos` guarda su ID, nombre, frecuencia de referencia, ángulos y ganancias horizontal y vertical, y procedencia. Los ángulos de cada curva son crecientes y las ganancias son relativas al eje. Una **directividad comercial** guarda también identificación del fabricante, fuente y versión de origen, referencia de fase, datos del nivel en eje, latencia, geometría y bandas con las dos curvas de ganancia y fase. Sus curvas se normalizan a 0 dB y 0 rad en el eje. Las tablas quedan incluidas para poder reabrir el archivo con independencia del catálogo de la máquina. El adaptador conserva el perfil comercial existente como formato de importación separado y convierte grados a radianes al incorporarlo al escenario.

Las funciones de directividad, los centros de los elementos, los mapas y las tablas de llegadas se reconstruyen al abrir. El modelo aplica cada tramo de latencia y propagación una sola vez. Una referencia externa sirve de evidencia, pero las entradas necesarias para recalcular deben estar dentro del archivo. Los WAV originales y sus metadatos completos pertenecen al flujo de medición. Si se cita una toma para justificar una entrada, se puede registrar su identificación en la procedencia. La versión 1 de escenario cubre los cálculos de predicción y comparación de variantes del motor actual.

### 3. Unidades y convenciones

| Magnitud | Unidad guardada |
|---|---|
| Posición, colgado, altura, retroceso, paso y distancia de referencia | m |
| Retardo, latencia y _t_ de resultados | s |
| Frecuencia y límites de banda | Hz |
| Azimut, elevación, ángulos entre elementos y fase | rad |
| Velocidad del sonido y temperatura | m/s y °C |
| Niveles, ganancias y límites de nivel | dB con su escala. Para nivel calibrado de presión sonora, dB SPL con referencia física identificada. |

Se conservan los [ejes del proyecto](convenciones.md): +x hacia la derecha mirando al público, +y hacia el público, +z hacia arriba. Azimut 0 apunta a +y, el giro positivo va hacia +x y la elevación positiva apunta arriba. El origen es común a receptores, audiencia y variantes. Un retardo positivo desplaza la llegada hacia más tarde. En el archivo los valores son números JSON con punto decimal. La interfaz puede mostrar coma decimal, ms y grados y hace la conversión al leer o escribir sus campos. Una ausencia se indica como dato opcional omitido, o con un supuesto explícito donde el cálculo lo admita.

### 4. Variantes A/B y relación con P4

- **A** es la configuración base. **B** puede crearse como copia independiente de A. Al abrir, cada variante contiene sus fuentes completas, incluidos los ajustes vigentes. El mismo `id` en ambas variantes identifica la misma fuente física o lógica aunque cambien su posición y ajustes. Se pueden añadir o retirar fuentes en B. Si B se modifica para usar una polar distinta, referencia otro recurso con su propio ID.
- Los dos estados comparten receptores, audiencia, velocidad del sonido y condiciones del análisis. Si el archivo solo trae A, queda disponible como escenario base. Cuando existe B, la comparación informa **B − A** sobre puntos e indicadores equivalentes. Los niveles se comparan cuando comparten escala y referencia de nivel. Si cambia el ambiente, la audiencia o el espectro, se guarda como otro escenario para distinguir ese cambio del efecto de la variante.
- P4 recibe los datos del escenario y usa el mismo cálculo que la interfaz local. Para una alineación, propone en B el retardo **total** resultante en la fuente identificada por ID, junto con el cambio añadido, el receptor objetivo y el resultado en los demás receptores. Mario decide si incorpora la variante. La propuesta muestra la procedencia y los supuestos. Una llegada geométrica puede calcularse aunque falte referencia común de fase en una medición. En ese caso, la confirmación medida de un nulo queda pendiente.

### 5. Guardar y abrir sin conexión

1. Abrir la app local como hoy, en `127.0.0.1`. La conexión es con el servidor del mismo computador.
2. Con **Guardar escenario**, tomar una copia de los parámetros vigentes, validarla y descargar el JSON mediante el navegador. Usar el nombre del escenario como nombre sugerido. Mostrar los errores por campo antes de la descarga si faltan datos obligatorios. El archivo local es la copia que se puede mover, compartir y volver a abrir.
3. Con **Abrir escenario**, elegir el archivo desde el navegador. Leer y verificar formato, versión, campos, referencias por ID y condiciones de cálculo localmente, antes de reemplazar el formulario actual. Si hay cambios sin guardar, ofrecer guardar, descartar o cancelar. Si el archivo tiene errores, conservar lo que ya está abierto y mostrar qué campo revisar.
4. Restaurar A, B y el análisis en la vista compatible. Recalcular con el motor del equipo y mostrar la procedencia. Al pasar a otra página que use la misma escena, el mismo archivo se puede abrir allí si contiene los datos de esa vista. Guardar y abrir deben funcionar con internet desconectado y el servidor local encendido.
5. Un archivo de versión posterior muestra un mensaje con la versión que se necesita y se conserva intacto. Para futuras versiones, una migración explícita lee la versión anterior y guarda una copia nueva tras validar los datos. Si la revisión del cálculo cambió, la app identifica con cuál se generaron las nuevas cifras.

La validación reutilizaría las reglas del núcleo para geometría, curvas, niveles y límites de trabajo. También comprobaría tipos que el núcleo recibe ya convertidos: IDs sin duplicados dentro de cada lista, recursos existentes, números finitos, c y frecuencias positivas, intervalos de banda ordenados, polaridad booleana, retardos no negativos, tamaño coherente de las listas por elemento y condiciones comunes para A/B. Se aceptaría un JSON válido solo cuando represente una escena que el motor de esa versión pueda interpretar.

### 6. Ejemplo de contenido · 10 m frente a 13,43 m

Geometría sintética tomada del [caso de aceptación](caso_aceptacion.md). Los identificadores del archivo y las variantes son parte de esta propuesta.

| Campo | Valor del ejemplo |
|---|---|
| Identidad | Formato `msound-escenario`, versión **1**, ID `caso-10-13`, nombre «10 m frente a 13,43 m», modelo `campo_directo_v1`. |
| Ambiente | Aire homogéneo, campo directo, c fijada en **343 m/s**. |
| Análisis | Tipo `retardo`, receptor de alineación `r1`. Audiencia y recursos vacíos en este caso por receptores. |
| Receptor `r1` | R1 en **(0, 0, 0) m**. Está a 10 m de la caja A y 13,43 m de la caja B. |
| Receptor `r2` | R2 en x = **1,715 m**, y = z = **0 m**. Está a **11,715 m** de cada caja. |
| Variante A | «Base». Caja A, ID `caja-a`, posición **(−10, 0, 0) m**, retardo **0 s**. Caja B, ID `caja-b`, posición x = **13,43 m**, y = z = **0 m**, retardo **0 s**. Ambas de tipo `puntual`. |
| Variante B | «Alineada en R1». Conserva ambas cajas con sus IDs y posiciones. Caja A pasa a **0,010 s** de retardo y caja B sigue en **0 s**. |
| Procedencia | `modelo_ideal`, `relativa`. Supuestos: geometría de demostración, c fija y latencia propia de las cajas supuesta en cero. El único retardo añadido es el de la caja A en la variante B. |

| Receptor | Llegadas en variante A (caja A / caja B) | Llegadas en variante B (caja A / caja B) | Separación A → B |
|---|---|---|---|
| R1 | 0,029155 s / 0,039155 s | 0,039155 s / 0,039155 s | **0,010 s → 0 s** |
| R2 | 0,034155 s / 0,034155 s | 0,044155 s / 0,034155 s | **0 s → 0,010 s**, llega primero la caja B |

Las llegadas de la tabla se muestran redondeadas. La prueba compara valores del motor con la tolerancia en segundos del caso existente.

### 7. Pruebas por escribir después de la aprobación

| Prueba | Resultado esperado |
|---|---|
| Guardar y abrir escenas | Conservar los valores y el orden de las fuentes, los receptores, las mallas, los recursos, la procedencia y los IDs. Cubrir escenas de solo retardos, polares de magnitud y arreglos con directividad sintética. Verificar además la conversión de un perfil comercial de prueba, desde grados a radianes. |
| Versiones y fallas de importación | Identificar JSON mal formado, formato desconocido, versión futura, claves requeridas ausentes, IDs repetidos o inexistentes, banda inválida, incoherencia de unidades o valores fuera de dominio. Informar el campo y preservar el escenario que estaba abierto. |
| A/B y referencias | Copiar A a B y editar retardo, posición o ganancia en B sin alterar A. Reabrir ambas variantes con los mismos receptores y condiciones. Detectar referencias incompatibles para comparar niveles y datos insuficientes para la vista elegida. |
| Aceptación 10 m frente a 13,43 m | Abrir el ejemplo, reproducir los 0,010 s añadidos a la caja A, las dos separaciones de R1 y R2, y el orden de llegada en R2. Guardar, cerrar y volver a abrir para obtener las mismas cifras. |
| Aceptación espectral y de arreglo | Verificar una frecuencia y una banda con excitación rosa o blanca. Reabrir el [caso de arreglo P3](caso_aceptacion_p3.md), comprobar los centros derivados, el resultado A/B y la procedencia. Confirmar que se respetan los límites de malla y trabajo del motor. |
| Uso local en Windows | Con internet desconectado, abrir la app local, descargar el JSON, cerrar la pestaña, abrir la app y recuperar el escenario desde el archivo. Probar cancelación y archivo inválido sobre una escena editada. |
| Contrato para P4 | Con las entradas serializadas y las mismas condiciones, calcular localmente el cambio que propondría el asistente, mostrar el ajuste añadido y total por ID y reproducir todas las llegadas. Dejar explícita cualquier incertidumbre de fase. |

### 8. Archivos propuestos para la implementación

| Archivo nuevo | Responsabilidad |
|---|---|
| `backend/core/escenario.ts` | Contrato de la versión 1, lectura, validación y escritura, con reutilización de las reglas del núcleo. |
| `backend/core/escenario_motor.ts` | Adaptar los datos del archivo a retardos, interferencias y arreglos. Reconstruir directividades, resolver referencias y producir resultados con el motor existente. |
| `frontend/escenario_archivo.ts` | Compartir los controles de abrir y guardar, la descarga y los avisos en la interfaz local. |
| `escenarios/10m-frente-a-13-43m.msound.json` | Ejemplo sintético para abrir y reutilizar en la prueba de aceptación. |
| `tests/unit/escenario.test.ts` | Versiones, validación, conservación de datos y conversión de unidades y perfiles. |
| `tests/aceptacion/escenario_ab.test.ts` | Reproducción del ejemplo y comparaciones antes y después de guardar y abrir. |
| `docs/escenarios.md` | Guía de uso sin conexión y referencia del formato aprobado. |

Tras la aprobación se integrarían los controles en `frontend/index.html`, `frontend/interferencias.html` y `frontend/arreglo.html`, con sus controladores actuales. Primero se cerraría el ciclo de retardos con el ejemplo de aceptación. Luego se incorporaría la persistencia de polares y arreglos. P4 usaría el contrato cuando los dos flujos de comparación se puedan reproducir con el archivo local.

**Decisión para aprobar:** versión 1 en un solo JSON, A y B completas, condiciones compartidas y recursos acústicos incluidos. Se propone habilitar primero el guardado y la reapertura del caso de retardos y usar su resultado de ida y vuelta como criterio para continuar con las otras vistas.
