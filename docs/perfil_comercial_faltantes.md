# Perfil comercial de un arreglo: datos que faltan

El briefing pide, para el Elite210 u otro arreglo comercial, «obtener geometría, ángulos
permitidos y directividad con referencia de fase antes de identificar la simulación con ese
modelo». **Hoy no tenemos ninguno de esos datos.** El programa ya sabe leerlos y comprobarlos
(`backend/core/perfil_arreglo.ts`), pero la plantilla [perfiles/plantilla_perfil.json](../perfiles/plantilla_perfil.json)
está vacía a propósito: ningún dato se inventa.

Mientras falte algún dato, el programa lo dice y **no deja usar el perfil**. Las simulaciones
siguen siendo de un arreglo **genérico sintético** y no se pueden presentar como de un modelo real.

## Qué hace falta y para qué

| Dato | Para qué sirve | Dónde suele estar (por confirmar) |
|---|---|---|
| Modelo, fabricante y fuente con fecha | Trazabilidad: saber de dónde sale cada número | Ficha técnica, manual o archivo de datos del fabricante |
| Alto de la cara frontal de un elemento | Ubicar cada elemento al acumular ángulos | Ficha técnica o planos |
| Retroceso del centro acústico | Ubicar el punto desde donde «sale» el sonido | Archivo de datos acústicos; a veces no se publica |
| Tipo de bisagra | Este programa solo modela la bisagra **delantera**. Si es otra, hay que ampliar la geometría | Manual de montaje |
| Ángulos permitidos entre elementos | Rechazar configuraciones que el herraje no permite | Manual de montaje o software del fabricante |
| Nivel en el eje, distancia y condición | Pasar de nivel relativo a dB SPL | Ficha técnica (con la condición de medida) |
| Latencia del DSP | Alinear el arreglo con otras cajas | Manual del procesador o medición |
| Directividad por banda, horizontal y vertical, **con fase** | El cálculo de un arreglo depende de la fase de cada elemento | Archivo de datos de directividad. Si solo hay magnitud, la fase queda como supuesto y hay que decirlo |
| Referencia de fase | Saber respecto a qué punto y tiempo está dada la fase, para no contar el recorrido dos veces | Documentación del archivo de datos |

## Cómo se usa cuando haya datos

1. Copia `perfiles/plantilla_perfil.json` con el nombre del modelo y reemplaza cada «FALTA».
2. Normaliza cada curva al eje: 0 dB y 0° en 0°.
3. El programa informa en una lista lo que falta o está mal; corrige hasta que no quede nada.
4. Desde ahí, la procedencia de los resultados dice «Perfil de fabricante» y cita la fuente.

**Pendiente:** convertir el formato de archivo que entregue el fabricante a esta plantilla. Hay
que ver primero qué formato es y si se puede leer sin programas privativos.
