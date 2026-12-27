# Medición de tomas (Etapa 6)

La página `frontend/medicion.html` graba el barrido con el micrófono, recupera el impulso y compara
las llegadas con un escenario. **Todavía no se ha probado con equipo real**: el núcleo está
probado con capturas simuladas y la página en modo simulado. La prueba piloto está en
[caso_aceptacion_p6.md](caso_aceptacion_p6.md).

## Cómo funciona la referencia (lazo)

Se graban **dos canales a la vez**:

| Canal | Qué lleva |
|---|---|
| Micrófono | El sonido de la caja en el punto de medición |
| Lazo | Un cable de retorno con la **misma señal eléctrica** que va a la caja |

Los dos pasan por la misma interfaz y el mismo navegador, así que su latencia es la misma.
El cero se toma en el pico del lazo y esa latencia, desconocida y cambiante, se cancela. Lo que
queda en el micrófono es el **recorrido acústico más el procesado (DSP) de la caja**.

- Fórmulas en [`compartido/core/captura.ts`](../compartido/core/captura.ts): impulso h[n] = h_mic[n + k_lazo] y
  llegada t = (cruce del umbral en el micrófono − cruce del umbral en el lazo) / fs. El mismo
  detector en los dos canales cancela el adelanto que tiene el umbral sobre un impulso limitado
  en banda.
- **Sin lazo:** la app procesa igual, pero los tiempos incluyen la latencia de la cadena (y un
  adelanto de unas 2 muestras). No sirven para comparar llegadas entre tomas, y la comparación
  las omite diciendo por qué.
- **Resolución:** ±2 muestras (±0,04 ms a 48 kHz) cuando una reflexión es más fuerte que el directo.

## Primera llegada

Es la primera muestra que alcanza el **umbral** (fracción del pico más fuerte). El valor 0,2 es
**provisional, sin validar**. La página dibuja el impulso con la llegada marcada para revisarla a
ojo; el umbral se fija después de la prueba piloto.

## La grabación

- Web Audio (`frontend/medicion_audio.ts` y `frontend/captura_worklet.ts`): la entrada se pide **sin**
  cancelación de eco, supresión de ruido ni control automático de ganancia. El barrido sale por
  la salida predeterminada del sistema.
- **Barrido:** exponencial de 80 Hz a mín(16 kHz, 0,4·fs), con fundidos de 25 ms (el del
  prototipo). Arranca en **−30 dBFS**. La app nunca sube el nivel sola.
- **Si el navegador entrega un solo canal**, la página lo dice: sin lazo no hay referencia común.
  La grabación de varios canales depende del navegador y de la interfaz; se recomienda Edge o Chrome.
- **Si la frecuencia real del navegador no es la pedida**, la toma se rechaza y la página dice qué
  frecuencia usar.

## Archivos

- **WAV por toma:** dos canales (micrófono y lazo) en flotante de 32 bits,
  [`compartido/core/wav_multicanal.ts`](../compartido/core/wav_multicanal.ts). Los descarga el navegador.
- **Sesión** `.msound-medicion.json` (versión 1, [`compartido/core/medicion.ts`](../compartido/core/medicion.ts)): fecha,
  escenario asociado, condiciones (temperatura, preset, ganancia, notas), parámetros de captura y
  una entrada por toma (punto, cajas que sonaban, archivo WAV, lazo, llegada y avisos).

- **Borrador automático:** cada toma, con su audio, queda guardada en este navegador
  ([`frontend/medicion_borrador.ts`](../frontend/medicion_borrador.ts)). Al recargar, cerrar o volver, la página
  la recupera con el escenario y los datos de la sesión. Si algo aún no se ha guardado, el navegador
  pregunta antes de salir. Solo una pestaña a la vez usa el borrador. Borrar los datos del navegador
  lo elimina: descarga la sesión y los WAV al terminar.
- **Abrir sesión…** vuelve a cargar un `.msound-medicion.json`. El audio sigue en sus WAV.
- **Nueva sesión** borra las tomas de la página y su borrador, después de preguntar.

## Comparación con el escenario

| Dato | Cómo se obtiene |
|---|---|
| Llegada predicha de una caja | r/c + τ del motor de retardos, en el receptor unido al punto |
| Latencia aparente | Medida − predicha: procesado de la caja más errores. Es informativa |
| Δt medido (B − A) | En un mismo punto, con una toma de cada caja sola. Si las cajas tienen la misma latencia propia, se cancela |
| Error | Δt medido − Δt predicho. Se marca si pasa de **0,5 ms** (umbral inicial del briefing) |
| Por bandas (P2) | `compararTomaPorBandas`, para tomas con varias cajas sonando, contra un escenario de interferencias |

## Latencia propia de cada caja (Etapa 7)

- **Estimar latencias:** promedia la latencia aparente de cada caja (tomas con lazo, una sola caja
  sonando y punto unido a un receptor). Da la dispersión y avisa con una sola toma, con una
  dispersión de más de 0,1 ms (umbral provisional) o con un valor negativo.
- **Llevar al escenario:** descarga el escenario con `latenciaPropia` en cada caja, marcada como
  medida. Rechaza latencias negativas, porque casi siempre son posiciones mal medidas.
- **En la comparación,** la latencia aparente sigue siendo geométrica, para poder volver a
  estimarla, y el error B − A usa la latencia del escenario cuando la hay.

## Modo simulado

Inventa las tomas con la geometría del escenario, con 2 ms de latencia propia por caja y una
latencia de interfaz distinta en cada toma. Sirve para aprender el flujo y comprobar que el lazo
cancela la latencia. **No es una medición:** cada toma y la comparación lo dicen.

## Límites

- Sin calibración SPL: los niveles son relativos.
- Campo directo: para comparar por bandas, el impulso debería cortarse antes de las reflexiones.
- La grabación real y el umbral de llegada quedan sin validar hasta la prueba piloto.
