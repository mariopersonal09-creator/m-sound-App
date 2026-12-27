# Etapa 5 · Asistente de IA para comparar retardos (P4)

**Propuesta para aprobación de Mario · 30 de noviembre de 2026**

## Punto de partida

- El briefing define la consulta «¿qué pasa al frente y al fondo si alineo las cajas en el centro?». El asistente debe identificar la fuente que recibe retardo, mostrar el efecto por receptor y señalar qué medición resolvería una incertidumbre. P4 se cierra cuando **las cifras A/B se reproducen sin IA**. [Briefing, fila P4 y «Función del asistente de IA»](../../Documentos%20del%20proyecto/MSound_para_Claude/MSound_Proyecto_para_Claude.md)
- La calculadora local ya usa `compararAntesDespues`. El núcleo calcula llegadas, obtiene los ajustes para el receptor objetivo, aplica esos ajustes y vuelve a evaluar todos los receptores. También existen una prueba y un caso de aceptación con 10 m frente a 13,43 m. [README](../README.md) · [Núcleo de retardo](../compartido/core/retardo.ts) · [Prueba existente](../tests/aceptacion/caso_10_13.test.ts) · [Caso de aceptación](caso_aceptacion.md)
- La [tarea 4](propuesta_escenario.md) dejó propuesta la persistencia en JSON versionado. Para P4 todavía hace falta que ese flujo esté implementado y probado en la app.

## Alcance propuesto

La primera entrega cubre **alinear cajas puntuales en un receptor y mostrar el efecto en todos los demás**. La IA interpreta la pregunta en español. El motor local calcula todos los ajustes, tiempos y diferencias. La interfaz construye la tabla y formatea las cifras directamente desde el resultado del motor. Las funciones de cálculo tienen pruebas automatizadas y son las mismas que se invocan desde el flujo guiado sin IA.

La propuesta de B se muestra como vista previa. Mario decide si la acepta y guarda. La etapa también indica si la alineación se basa en parámetros medidos o supuestos. Si falta una referencia temporal común entre mediciones, entrega el cálculo de llegadas geométricas con sus supuestos y deja pendiente confirmar cualquier nulo con una medición referenciada.

## Dependencia de la tarea 4

El trabajo que vincula P4 con archivos reales empieza cuando la tarea 4 entrega estas capacidades para **retardos**:

| Requisito | Comprobación de entrada a P4 |
|---|---|
| Leer el formato aprobado y comprobar su versión y modelo de cálculo | Un escenario válido abre en la app local. Un archivo inválido o de versión incompatible informa el motivo y conserva la escena abierta. |
| Resolver A, receptores y ambiente por sus datos guardados | Cada fuente y receptor conserva su ID. Se recuperan coordenadas, retardos iniciales, velocidad efectiva del sonido, escala y supuestos. El adaptador mantiene la correspondencia entre los IDs y los nombres que usa el núcleo. |
| Guardar una B completa junto a A | Un archivo puede abrir con A sola. Después de aceptar una propuesta, el archivo guarda ambas variantes, el receptor objetivo y las condiciones compartidas. Cerrar y reabrir conserva sus valores. |
| Repetir la operación localmente | Los datos del archivo permiten tanto regenerar una B de alineación a partir de A y del receptor objetivo como evaluar una B guardada tal cual. La reapertura recupera entradas y el motor genera las cifras. |

Antes de tener ese flujo se pueden revisar el caso sintético, las funciones puras y los resultados esperados. Las jornadas siguientes presuponen que el recorrido de guardar y abrir de la tarea 4 está disponible. Los perfiles comerciales, los mapas y la adquisición de nuevas mediciones pertenecen a sus propios flujos.

## Flujo de la consulta

1. **Abrir A.** La app abre y valida el escenario local. Lee las fuentes puntuales de A y los receptores y la velocidad del sonido que comparten las variantes. Al iniciar una consulta toma una copia del estado de A para que una edición posterior no mezcle datos de dos versiones de la escena.
2. **Resolver el receptor.** La persona escribe la consulta o escoge directamente un receptor en **Alinear en**. Para una consulta escrita, la IA propone únicamente una acción admitida y el ID de un receptor de la lista que le entrega la app. Si «centro» es ambiguo o el receptor no existe, la interfaz pide seleccionarlo. La operación manual usa el mismo ID sin pasar por el intérprete.
3. **Simular B con el motor.** El módulo de consulta valida el ID y llama a `compararAntesDespues` con A y todos los receptores del escenario. El núcleo obtiene los ajustes, los suma a los retardos que ya estaban aplicados y devuelve las evaluaciones antes y después. La capa de escenario usa esos retardos totales para construir B, conservando identidades, posiciones y condiciones compartidas. Si ya hay una B guardada, permanece disponible mientras se revisa la propuesta.
4. **Devolver la tabla.** Una fila por receptor muestra llegadas de cada fuente antes y después, separación antes y después, cambio de separación (B menos A) y cuál llega primero o si hay empate numérico. Un resumen indica el receptor objetivo y, por fuente, el retardo inicial, el añadido y el total. Se muestran ms en pantalla y se conservan s para validar y guardar. El motor y el presentador local generan las cifras, los rótulos de procedencia y las notas sobre supuestos. Cuando falte una referencia común, la vista puede indicar que hacen falta capturas separadas con el mismo cero temporal.
5. **Aceptar y reproducir.** Si Mario acepta, la app incorpora B al escenario y permite descargar el archivo. Al abrirlo después, **Reproducir A/B** evalúa las dos listas guardadas con `evaluarReceptores` bajo las mismas condiciones y reconstruye la tabla. **Volver a alinear** es una acción separada que vuelve a proponer una B desde A. Una respuesta asociada a una escena que cambió se descarta y se solicita repetir la operación.

Si se habilita un intérprete conectado, se propone enviar solamente la pregunta y las etiquetas e IDs necesarios para resolver el receptor. El archivo de escenario, sus coordenadas y el cálculo quedan en el equipo. La salida del intérprete se valida como una selección de operación y receptor. La selección manual sigue disponible si el servicio falla. Elegir proveedor y autorizar su uso son decisiones de implementación posteriores. Las credenciales quedarían en el servidor local.

## Plan por días

Las jornadas son una propuesta de orden de trabajo. Los comandos se ejecutarían en PowerShell, dentro de `msound-app`, con Node y las dependencias locales ya disponibles. En caso de bloqueo de `npm` en PowerShell, usar `npm.cmd`, como indica el [README](../README.md).

| Día | Trabajo y archivos que se crearían | Comandos previstos | Evidencia para cerrar la jornada |
|---|---|---|---|
| **1 · Contrato con el escenario** | Confirmar que la tarea 4 permite abrir A, guardar A+B y reabrir con los mismos IDs y condiciones. Escribir en `tests/aceptacion/caso_p4.test.ts` el caso base a partir del escenario de 10 m frente a 13,43 m de la tarea 4. Fijar qué significa empate numérico, qué cifras se comparan y qué supuestos se muestran. | `npm test -- tests/aceptacion/caso_10_13.test.ts` · `npm run typecheck` | Pasa la prueba existente. La prueba nueva tiene entradas y resultados esperados explícitos. El flujo de archivos de la tarea 4 está verificado para retardos. |
| **2 · Operación determinista** | Crear `backend/core/consulta_retardo.ts` para conectar la acción y el ID con el adaptador de escenario y las funciones existentes. Crear `tests/unit/consulta_retardo.test.ts`. Cubrir ajustes con retardo inicial, objetivo inexistente o ambiguo, empate, varias fuentes y conservación de A. | `npm test -- tests/unit/consulta_retardo.test.ts tests/aceptacion/caso_p4.test.ts` · `npm run typecheck` | Las pruebas muestran la fuente ajustada, el añadido y el total. Los datos de B y la evaluación por receptor salen del motor con A intacta. |
| **3 · Interfaz local y reapertura** | Crear `frontend/asistente.html` y `frontend/asistente.ts`. Reutilizar el lector y el guardado de la tarea 4. Construir selector manual, vista previa, tabla, acción de aceptar B y reproducción de A/B guardadas. Completar la prueba de reapertura en `tests/aceptacion/caso_p4.test.ts`. | `npm run app` · `npm test -- tests/aceptacion/caso_p4.test.ts` | Con internet desconectado se abre A, se calcula y guarda A+B, se cierra la pestaña y se recupera la misma tabla al reabrir. |
| **4 · Interpretación en lenguaje natural** | Crear `scripts/interpretar_consulta.mjs` como adaptador opcional y `tests/unit/interpretacion_consulta.test.ts` con un intérprete simulado. Comprobar IDs válidos, petición ambigua, salida inválida, servicio no disponible y respuesta que llega después de editar A. Integrar un proveedor real cuando Mario autorice cuál usar y esté disponible su configuración. | `npm test -- tests/unit/interpretacion_consulta.test.ts tests/unit/consulta_retardo.test.ts` · `npm run app` | Una pregunta válida y la selección manual del mismo receptor producen la misma orden local y la misma tabla. Una salida inválida deja la escena intacta y permite escoger manualmente. Las pruebas corren sin acceso al proveedor. |
| **5 · Aceptación y entrega** | Crear `docs/caso_aceptacion_p4.md` con los pasos en Windows, el resultado esperado, la evidencia del guardado/reapertura y los límites por falta de fase común. Ejecutar la prueba del caso publicado y una revisión manual del modo local con IA desactivada. | `npm run typecheck` · `npm test` · `npm run app` | Las pruebas pasan y la guía permite a Mario repetir el caso desde el archivo. Se registra la evidencia de reproducción sin IA. La integración de lenguaje natural se valida con una consulta real cuando esté autorizado y configurado el proveedor. |

Tras la aprobación se contemplaría enlazar la vista desde la página principal, actualizar el README y conectar el adaptador al servidor local si se habilita la consulta en línea. Se reutilizaría el escenario de aceptación de la tarea 4 en las pruebas y en la guía.

## Aceptación del briefing · Reproducir sin IA

Usar la geometría sintética del [caso de 10 m frente a 13,43 m](caso_aceptacion.md), con 343 m/s y retardos iniciales de 0 s. Elegir **R1** como objetivo. La caja A de 10 m recibe **+0,010 s**, que también es su retardo total en este ejemplo. La caja B queda en **0 s**.

| Receptor | Llegadas antes, caja A / caja B | Llegadas después, caja A / caja B | Separación antes → después | Primero después |
|---|---|---|---|---|
| R1 | 29,155 ms / 39,155 ms | 39,155 ms / 39,155 ms | **10 ms → 0 ms** | Empate |
| R2 | 34,155 ms / 34,155 ms | 44,155 ms / 34,155 ms | **0 ms → 10 ms** | Caja B |

1. La prueba automatizada fija el escenario inicial, el ID objetivo, los ajustes y los resultados esperados por receptor. Compara los tiempos en segundos con la tolerancia de **10⁻¹² s** que usa el caso existente. Para reportar un empate se aplica esa tolerancia numérica a las llegadas. La tabla muestra tiempos redondeados.
2. Validar también un caso con tres receptores etiquetados frente, centro y fondo para asegurar que la consulta cambia los retardos solo por el objetivo elegido y que devuelve resultados para los tres puntos. Una prueba con retardos iniciales distintos comprueba que B conserva el retardo total y que reabrir el archivo no vuelve a sumar el ajuste.
3. En la interfaz, generar la propuesta y guardar A+B. Cerrar la pestaña, desconectar internet y dejar activo el servidor local. Reabrir el archivo con la IA desactivada, pulsar **Reproducir A/B** y comparar cada fila y el resumen de ajustes con la evidencia anterior.
4. Desde el mismo archivo volver a ejecutar **Alinear en R1** por el flujo manual. Verificar que la B regenerada tiene los mismos retardos que la B guardada. Anotar nombre del archivo, versión de escenario, revisión del cálculo y resultado de las pruebas. Si se habilitó lenguaje natural, comprobar que la orden interpretada para ese receptor coincide con la selección manual.

El criterio de cierre es que **cada cifra y cada decisión de ajuste provengan del motor local y se puedan recuperar desde las entradas guardadas con la IA desactivada**.

## Qué funciona sin conexión

| Función | Sin internet | Requisito |
|---|---|---|
| Abrir y validar el JSON, elegir el receptor, simular B, ver la tabla y los supuestos, aceptar la variante, guardar A+B y reproducir el archivo. | Sí | Servidor local y dependencias disponibles en el equipo. |
| Pruebas de cálculo, persistencia y comportamiento de la consulta con un intérprete simulado. | Sí | Node y herramientas de prueba locales. |
| Interpretación de una pregunta escrita mediante el servicio propuesto. | Usa el selector manual para iniciar la misma operación | La consulta en lenguaje natural requiere conexión, proveedor elegido y autorización para usarlo. |

**Para aprobar:** alcance inicial de retardos, cinco jornadas después de la entrega mínima de escenarios de la tarea 4, y aceptación basada en recuperar A+B y repetir todas las cifras con la IA desactivada. Si se aplaza la elección del proveedor, el flujo local puede quedar verificado y la validación en línea queda pendiente.
