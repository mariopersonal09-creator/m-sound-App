<style>
@media print {
  @page { size: letter; margin: 13mm; }
  body { max-width: none; margin: 0; padding: 0; font: 10.5pt/1.27 Arial, sans-serif; color: black; }
  h1 { font-size: 18pt; margin: 0 0 0.45em; }
  h2 { font-size: 14pt; margin: 0.65em 0 0.35em; }
  h3 { font-size: 11pt; margin: 0.6em 0 0.3em; }
  p, ol { margin: 0 0 0.46em; }
  li { margin-bottom: 0.25em; }
  table { width: 100%; margin: 0.5em 0; border-collapse: collapse; }
  th, td { border-bottom: 1px solid #999; padding: 0.23em 0.4em; text-align: left; }
  tr, h2, h3 { break-inside: avoid; }
}
</style>

# M-Sound · Ensayo de campo con dos Yamaha DBR12

**P2 · Hoja de trabajo para diligenciar a mano**

Imprime una copia del montaje y de la prueba piloto. Lleva las dos hojas por receptor para cada punto y un juego adicional para la prueba con retardo.

## 1. Equipo y montaje

**Sesión** __________ **Fecha** __________ **Hora** __________ **Lugar** ______________________

**Operador** __________________ **Bloque de ajustes** __________ **Entorno** ☐ Exterior ☐ Sala grande

### Antes de salir

☐ Dos DBR12 identificadas como A y B, dos soportes y alimentación.  
☐ Micrófono de medición, soporte, cable y alimentación del micrófono si la requiere.  
☐ Interfaz y computador con grabación de dos canales simultáneos, barrido guardado y espacio para WAV.  
☐ Cables de línea y enrutamiento para alimentar ambas cajas con la misma señal mono y silenciar cada vía por separado. Lleva el cable de retorno para la referencia.  
☐ Cinta métrica o láser, termómetro, cinta para marcar el piso y lápiz.  
☐ Para el diagnóstico con retardo, procesador o enrutamiento que permita retardar solo B.

### En el sitio

1. Elige un lugar alejado de paredes y obstáculos. Anota superficies cercanas, viento o ruido. Busca suficiente separación temporal entre el sonido directo y la primera reflexión. Confírmala con la prueba piloto.
2. Marca un origen fácil de recuperar. Define **+x a la derecha mirando al público, +y hacia el público y +z hacia arriba**. Monta las cajas a la misma altura. Apúntalas para que los receptores queden cerca del eje de ambas.
3. Elige y describe el mismo punto físico de referencia en A y B para medir las coordenadas. Si el centro acústico es desconocido, registra el punto físico como aproximación. Mide hasta la cápsula del micrófono, a la altura de oído. Prevé frente, centro y fondo, y marca un receptor equidistante para el diagnóstico.
4. Envía la misma señal mono a A y B. Iguala el canal, el preset y los ajustes de las dos cajas. Anota la posición de cada control o toma una foto. Arranca a nivel bajo y verifica que la captura no recorte y que los indicadores LIMIT y PROTECTION estén apagados durante el barrido.

**Origen y marca física** __________________________________________________________________

**Referencia física en las cajas** _____________________________ **Altura de oído (m)** __________

**Temperatura inicial (°C)** ________ **Temperatura final (°C)** ________ **Ruido, viento o superficies** ___________________

| Posición y orientación | A | B |
|---|---|---|
| Identificador de la caja | ____________ | ____________ |
| x / y / z (m) | ____ / ____ / ____ | ____ / ____ / ____ |
| Azimut / elevación (°), o punto de mira | ____________ | ____________ |
| Salida de la interfaz o ruta de señal | ____________ | ____________ |
| Canal de entrada / MIC o LINE si aplica | ____________ | ____________ |
| D-CONTOUR / HPF | ____ / ____ | ____ / ____ |
| LEVEL / ajuste externo de salida | ____ / ____ | ____ / ____ |
| Retardo programado inicial (ms) | ____________ | ____________ |

**Foto o croquis del montaje** ______________________________________________________________

<div style="break-before: page; page-break-before: always;"></div>

## 2. Cadena de grabación y prueba piloto

**Sesión** __________ **Bloque** __________ **Programa de captura** ___________________________

| Dato | Anotación |
|---|---|
| Micrófono / orientación / alimentación | ________________ / ________________ / __________ |
| Interfaz / frecuencia de muestreo (Hz) / formato WAV | ________________ / __________ / __________ |
| Canal de micrófono / ganancia del previo | ______________________ / ______________________ |
| Canal de referencia / ganancia de línea | ______________________ / ______________________ |
| Archivo de barrido / tipo / nivel de reproducción | __________________ / __________ / __________ |
| Barrido, inicio–fin (Hz) / duración (s) | _____________________ / _____________________ |
| Silencio antes / después de la señal (s) | _____________________ / _____________________ |
| Punto eléctrico del retorno / método para marcar t = 0 | _____________________ / _____________________ |

### Prueba piloto, con el micrófono inmóvil

5. **Graba una referencia en cada toma.** Ruta propuesta: envía una copia de la señal de línea a una entrada de línea de la misma interfaz, en paralelo con la grabación del micrófono. Toma el retorno antes de los silenciamientos y del retardo que se aplique solo a B. Mantén los dos canales en la misma sesión, con el mismo reloj. Evita reenviar la entrada del retorno a las salidas y alimentar ese retorno con phantom.
6. **Haz dos barridos con una sola caja.** Graba desde antes de reproducir y deja silencio después de la respuesta. Guarda el WAV original con ambas pistas y el archivo de barrido. Conserva los niveles originales al exportar. Usa la referencia eléctrica para alinear la emisión entre tomas y fijar el cero. En un analizador de doble canal, usa el retorno como referencia de la función de transferencia. Si luego exportas el impulso, conserva ese cero. Anota el índice de referencia y la llegada directa. Evita centrar cada impulso en su máximo o activar una compensación de retardo distinta para cada toma.
7. **Comprueba la repetibilidad.** En los dos impulsos, marca la primera llegada distinguible sobre el ruido y la primera reflexión. Si usas detector por umbral, anota su ajuste y revísalo visualmente. Si falta retorno, hay recorte, cambia la llegada sin mover nada o el directo se confunde con una reflexión, revisa la cadena o la posición antes de tomar datos para comparar tiempos. Conserva cualquier toma exploratoria y márcala como tal.
8. **Si necesitas tiempos absolutos o si A y B usan salidas diferentes**, mide el desplazamiento eléctrico ruta por ruta a nivel de línea con la misma referencia. Anota qué tramos incluye el lazo. Esa medida caracteriza la cadena eléctrica hasta el punto donde tomaste el retorno. Para estimar la latencia efectiva de cada caja, resta su tiempo de vuelo y la latencia de cadena que corresponda a su referencia. La resta entre A y B por sí sola entrega una diferencia.

**Archivos piloto 1 y 2** __________________________ / __________________________

**Llegada 1 / llegada 2 desde la referencia (ms)** ________ / ________ **Variación (ms)** ________

**Lazo A / lazo B (ms)** ________ / ________ **Tramos incluidos** _________________________________

**Resultado de la prueba piloto** ☐ Referencia estable ☐ Repetir ☐ Solo exploratoria

**Observaciones** __________________________________________________________________________

<div style="break-before: page; page-break-before: always;"></div>

## 3. Hoja por receptor · Captura

**Sesión** __________ **Bloque** __________ **Receptor** __________ **Hora** __________

**R (x / y / z en m)** ______ / ______ / ______ **Temperatura (°C)** ______ **c estimada (m/s)** ______

**Distancia A–R (m)** ______ **Distancia B–R (m)** ______ **¿Equidistante según medición?** ☐ Sí ☐ No ☐ Dudoso

**Condición** ☐ Base ☐ B con retardo **Retardo A (ms)** ______ **Retardo B (ms)** ______

**Equipo usado para el retardo / añadido a B verificado (ms)** __________________ / ______

9. Deja el micrófono inmóvil. Graba **A sola → B sola → A+B** con la misma señal y el mismo cero eléctrico. Silencia únicamente la vía que corresponda. En A+B comprueba que las dos vías siguen recibiendo el mismo barrido y que no hay recorte. Conserva las ganancias, el preset y el enrutamiento. Si debes cambiar algo, abre otro bloque y repite las tres tomas.
10. Guarda cada WAV de dos canales con un nombre único que identifique sesión, bloque, receptor, condición y toma. Anota la referencia de cada archivo y el tiempo del primer directo desde esa referencia. En A+B, si se distinguen dos llegadas, anota la más temprana y la última directa. Compara el signo del primer pico de A y B con el micrófono fijo y la misma banda. Una diferencia de signo es un indicio para investigar, pues la respuesta de la caja y las reflexiones pueden afectar el pico.
11. Para el **diagnóstico con retardo**, conserva el receptor equidistante, el montaje y el retorno previo al retardo. Añade a B **1 ms si el equipo lo permite**, verifica el valor y vuelve a grabar B y A+B. Repite A si cambió la cadena o si no quedó comprobado que su ruta siguió igual. Si la condición no se pudo montar o verificar, déjala pendiente.

| Toma | ID o nombre del WAV | Muestra de la referencia en el WAV | Primera llegada / última directa (ms) | Primera reflexión (ms) |
|---|---|---|---|---|
| A | _____________ | __________ | ______ / ______ | ______ |
| B | _____________ | __________ | ______ / ______ | ______ |
| A+B | _____________ | __________ | ______ / ______ | ______ |
| Repetición: ______ | _____________ | __________ | ______ / ______ | ______ |

**Ganancia de referencia conservada** ☐ Sí ☐ No **Pico de micrófono A / B / A+B (dBFS)** ____ / ____ / ____

**Recorte o LIMIT / PROTECTION por toma** __________________________________________________

**Método y umbral de primera llegada** __________________ **Signo primer pico A / B** ____ / ____

**Diferencia de nivel B − A cerca de 500 Hz (dB)** ______ **Archivo de fase A / B y referencia** _________________________________

**Estado de la toma y motivo si se repite** ___________________________________________________

<div style="break-before: page; page-break-before: always;"></div>

## 4. Hoja por receptor · Comparación

**Sesión** __________ **Bloque** __________ **Receptor** __________ **Condición** __________

12. Estima c en m/s como **331,3 + 0,606 × temperatura en °C**. Calcula **Δt medida = tB − tA**. Predice **Δt = 1 000 × (rB − rA)/c + τB − τA** en ms, con r en metros y τ en ms. Incluye cada retardo electrónico una sola vez. Si falta el dato de A o B, déjalo pendiente. Si para comparar supones latencias iguales, decláralo. Con la geometría y los retardos programados descontados, el residuo estima la diferencia electrónica restante y acumula el error de medición.
13. En la toma A+B conserva ambas llegadas directas dentro de la ventana y termina **antes de la primera reflexión identificable**. Anota los tiempos desde el cero común. Si la reflexión llega entre las dos vías o la ventana es demasiado corta para una banda, marca esa parte de la comparación como no evaluable y revisa el montaje. Un corte corto reduce la resolución real, sobre todo en graves.
14. En **Interferencias**, ingresa la geometría, c, retardos, fase, polaridad y niveles relativos de A y B. Usa valores medidos o declara los supuestos. Cerca del eje, puedes usar la polar omnidireccional sintética como aproximación. Compara el impulso de A+B con la predicción en modo **coherente** y excitación **rosa**. Evalúa ambos en la misma rejilla logarítmica dentro de cada tercio y promedia los valores cuadráticos con pesos iguales antes de pasarlos a dB. Usa solo las bandas comparables en los dos resultados. Por banda, calcula **medido − predicho**. Resta la media de esas diferencias para obtener los residuos. Anota su mayor valor absoluto y el RMS, que es la raíz del promedio de los residuos al cuadrado. Si el equipo de análisis disponible no permite igualar rejilla y método, guarda los originales y deja la comparación de protocolo pendiente.
15. En el diagnóstico mira la curva sin suavizar entre **400 y 600 Hz**. El mínimo ideal está en **500 Hz** si la diferencia total es 1 ms, las amplitudes son iguales y las cajas tienen la misma fase propia y polaridad en esa zona. Anota el mínimo observado y compáralo con la predicción del montaje real. La cifra de 0,5 dB del caso de aceptación viene de una simulación. El ensayo real aún carece de tolerancia de aceptación validada.

| Resultado | Anotación |
|---|---|
| tA / tB / Δt medida (ms) | _____ / _____ / _____ |
| Δt geométrica / Δt predicha / medida − predicha (ms) | _____ / _____ / _____ |
| Latencia efectiva A / B (ms), método y punto de referencia | _____ / _____ · __________________ |
| Fase/polaridad usadas y fuente o supuesto | _________________________________ |
| Ventana A+B, inicio / fin (ms) y tipo | _____ / _____ · __________________ |
| Frecuencias útiles (Hz) / criterio / rejilla | __________ / __________ / __________ |
| Mínimo predicho / medido (Hz) / nivel del mínimo (dB relativos) | _____ / _____ / _____ |
| Bandas usadas / desplazamiento / máximo absoluto / RMS | _____ / _____ / _____ / _____ |
| Archivo de resultados o gráfica / estado del ensayo | ________________ / ________________ |

Centros nominales previstos (Hz) · 125, 160, 200, 250, 315, 400, 500, 630, 800, 1 000, 1 250, 1 600, 2 000, 2 500, 3 150, 4 000, 5 000, 6 300 y 8 000. Guarda los valores por banda en el registro.

**Bandas omitidas y motivo** _________________________________________________________________

**Antes de desmontar** ☐ WAV originales y barrido guardados ☐ IDs legibles ☐ Ajustes y posiciones anotados ☐ Segunda copia de archivos

**Alcance.** El ensayo compara llegadas y forma espectral de campo directo cerca del eje. Los niveles son relativos mientras la cadena carezca de calibración SPL.

[Protocolo P2](../ensayo_dbr12_p2.md) · [Caso de aceptación](../caso_aceptacion_p2.md)
