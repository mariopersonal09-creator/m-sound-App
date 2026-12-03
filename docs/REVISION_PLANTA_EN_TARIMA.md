# Planta 2D · revisión para operación en tarima

Revisión del montaje de banda incluido en Stage Plot Designer, en Edge con escritorio de 1440 px y celular emulado de 390 × 920 px. Los pasos de toque se reprodujeron con eventos táctiles del navegador. La impresión se comprobó en archivos PDF.

| Prioridad y gravedad | Qué pasó | Cómo reproducirlo | Arreglo propuesto |
|---|---|---|---|
| 1 · Alta para la entrega del plano | Agregar una cota volvió a activar la visibilidad de todas las anteriores. La preferencia también controla cuáles salen al imprimir. | En Planta 2D, pulsa **Cota** y toca dos puntos. Desmarca **Mostrar e imprimir cotas**. Agrega otra cota. El control aparece marcado otra vez y la lista contiene dos cotas. | Conserva la preferencia al añadir una cota. Al guardarla, indica que las cotas están ocultas y ofrece **Mostrarlas**. |
| 2 · Media para la edición en celular | El teclado quedó seleccionado, pero su inspector empezó a 2301 px del borde superior en una pantalla de 920 px. El toque dejó el desplazamiento en cero. | En el ejemplo, abre **Planta 2D** a 390 × 920 px. Toca el teclado a la izquierda de la batería. Baja hasta el inspector y comprueba que el campo del equipo dice **Teclado**. | Muestra junto al lienzo una acción **Editar Teclado** que abra el inspector y permita regresar a la misma posición de la planta. |
| 3 · Media para el personal de patch | Con las cinco capas de equipos ocultas, la planta quedó en blanco mientras el anexo conservó el inventario y los siete canales. Los títulos de los anexos no indicaron que cubrían todo el montaje. | En el ejemplo, abre **Planta 2D → Capas → Ningún equipo**. Comprueba el contador **0 de 5** y prepara la impresión de **Vista actual**. Revisa la planta y la lista de canales. | Rotula los anexos **Inventario del montaje completo** y **Canales del montaje completo**. Indica en la planta que todas las capas están ocultas. Así se conserva el patch completo. |
| 4 · Baja para la operación táctil | Después del primer punto de una cota, la única instrucción de cancelación fue **Esc para cancelar**. | En la vista móvil, pulsa **Cota** y toca el primer punto. Lee el aviso antes de tocar el segundo. | Ofrece **Cancelar** junto a la herramienta mientras se espera el segundo punto. |

## Verificación de la hoja

Con el escenario de ejemplo de **10 × 6,5 m**, el contorno vectorial del PDF midió **200 × 130 mm** en Carta horizontal a 1:50 y **100 × 65 mm** en A4 vertical a 1:100, redondeado a 0,01 mm. La segunda salida se generó como **Hoja completa** en inglés e incluyó la vista frontal. Elegir A4 vertical a 1:50 para el mismo escenario mostró el aviso de falta de espacio.

No se realizó un montaje en tarima ni una impresión física. Quedan por contrastar estas medidas con la impresora que se usará en producción y probar el flujo táctil en un teléfono real.
