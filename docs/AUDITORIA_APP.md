# Auditoría de M-Sound

**Copia revisada:** `msound-app-diseno`, rama `main`, commit `0504ff7`.  
**Alcance:** revisión general de la aplicación web local, con énfasis en Stage Plot Designer, sus documentos y el banco 3D.

## Hallazgos comprobados

### Alta · La entrada de audio queda abierta si falla AudioContext

En Medición real, `grabar()` abre la entrada con `getUserMedia()` y crea el contexto antes de entrar al bloque de limpieza. Simulé una entrada que entrega una pista y un constructor de `AudioContext` que rechaza el inicio. La función devolvió el error y llamó **cero veces** a `stop()`. La prueba usó un objeto simulado, sin activar el micrófono físico.

**Impacto.** Cuando falla el inicio de una toma, la entrada puede quedar activa hasta cerrar la página o liberar la pista por otro medio.  
**Corrección propuesta.** Incluir la creación del contexto en el bloque protegido y cerrar por separado la entrada y el contexto si llegaron a crearse. Verificar el fallo de inicialización con una pista simulada. Código en [medicion_audio.ts](../frontend/medicion_audio.ts#L56).

### Alta · El comparador de versiones da un falso «Sin cambios»

En Stage Plot guardé una versión del ejemplo, cambié solo el interruptor general de músicos y pulsé **Qué cambió**. El mensaje fue «Sin cambios respecto a esta versión». También reproduje directamente el resultado vacío al cambiar solo el ancho del bajo o el micrófono de su entrada CH 3.

**Impacto.** Una comparación antes de enviar o aprobar el plano puede omitir cambios de huella, microfonía y elementos visibles.  
**Corrección propuesta.** Comparar explícitamente dimensiones, montaje, estado de músicos y asignación de microfonía y patch. Cubrir cada cambio aislado con su prueba. Código en [stage-plot-versiones.ts](../frontend/stage-plot-versiones.ts#L47) y [stage-plot.ts](../frontend/stage-plot.ts#L728).

### Media · La lista de canales del PNG y la del PDF discrepan

Abrí el ejemplo y exporté **Hoja completa** a PNG. La tabla del PNG mostró `CH 3 · Bajo DI · Yamaha TRBX304`. En la hoja impresa, la misma entrada tuvo la referencia **B** y el nombre **Bajo · Yamaha TRBX304**. En el PNG, la planta usa letras, pero su tabla carece de una columna de referencia.

**Impacto.** Quien recibe el PNG pierde el enlace directo entre la entrada y la letra del equipo en la planta.  
**Corrección propuesta.** Preparar las filas de canales una sola vez y usarlas en ambos formatos. Código en [stage-plot.ts](../frontend/stage-plot.ts#L2525) y [stage-plot.ts](../frontend/stage-plot.ts#L2721).

### Media · El banco 3D arranca con músicos aunque el plano los tenga ocultos

Abrí el banco en un perfil nuevo y cargué por su API un plano con dos saxofonistas y `mostrarMusicos: false`. La casilla **Músicos** quedó activa y el informe contó **dos figuras**. Al analizar el mismo plano con `analizarPlano(plano)`, ambas figuras quedaron ocultas, según la preferencia guardada.

**Impacto.** El banco puede usar una geometría distinta de la que está viendo el técnico en Stage Plot, con posibles diferencias en contactos, envolventes o cruces.  
**Corrección propuesta.** Usar la preferencia del archivo como estado inicial y dejar que la casilla o un enlace que declare la capa la anulen explícitamente. Código en [banco3d.ts](../frontend/banco3d.ts#L119) y [banco3d.ts](../frontend/banco3d.ts#L150).

### Baja · Dos páginas exceden el ancho móvil

Con un dispositivo de **390 px** emulado en Edge, el ancho del documento llegó a **474 px** en la portada de calculadoras y a **458 px** en el banco 3D. Stage Plot mantuvo los **390 px** en el flujo probado.

**Impacto.** En un teléfono estrecho, las páginas afectadas pueden encogerse para mostrar la interfaz o exigir desplazamiento lateral.  
**Corrección propuesta.** Mantener el desplazamiento de tablas dentro de su sección y revisar anchos mínimos en ambas páginas. Evidencia en [navegador.json](revisiones/auditoria/navegador.json).

## Riesgo sin prueba de carga

**Una hoja PNG completa muy grande puede superar la capacidad del lienzo.** El modelo admite hasta 100 equipos y 32 entradas por equipo. Solo 3.200 filas de canales ocuparían 121.600 px de alto con el espaciado actual, antes de sumar diagramas y otros anexos. El exportador combina todo en un solo canvas. No intenté asignar un lienzo de ese tamaño. El alcance depende de los límites del navegador y de la memoria. La corrección propuesta es paginar el PNG o detectar el tamaño antes de asignar memoria y ofrecer una salida paginada. Código en [stage-plot-modelo.ts](../frontend/stage-plot-modelo.ts#L276) y [stage-plot.ts](../frontend/stage-plot.ts#L2590).

## Comprobaciones y alcance pendiente

- Pasaron `npm run typecheck`, `npm run build:app` y `npx vitest run --testTimeout 60000` con **804 pruebas en 69 archivos**.
- En Edge recorrí las **11 páginas HTML** y comprobé un flujo por módulo. Incluye cálculos de muestra, reproducción A/B desde un archivo, asistente de retardos, toma simulada, visor acústico, editor, banco, galería y ficha de músico. Revisé IDs duplicados y el ancho en emulación móvil. Cerré los perfiles de prueba.
- Con `npm ls --omit=dev --depth=0` comprobé que no hay dependencias de ejecución instaladas. No hice una auditoría de seguridad de dependencias de desarrollo ni un escaneo de red.
- Quedaron por probar la interfaz de audio y el lazo físicos, la impresión en papel, un teléfono real, otros navegadores y los montajes en los límites de carga del editor. La pasada de navegador cubrió flujos de muestra, no todas las combinaciones de entradas.
