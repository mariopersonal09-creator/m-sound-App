# Ensayo con las dos Yamaha DBR12 (P2): protocolo propuesto

**Estado: propuesta, no ejecutada.** El briefing cierra el P2 con «comparar la predicción con
la medición por receptor». Las pruebas automáticas lo hacen con una captura **simulada**
(`tests/unit/comparacion.test.ts`). Este documento describe cómo hacerlo con las cajas
reales. Ningún dato de esta página se ha medido todavía.

## Datos que faltan (no se inventan)

| Dato | Para qué sirve | Cómo conseguirlo |
|---|---|---|
| Posiciones 3D de las dos cajas y de cada receptor | Distancias y llegadas | Cinta métrica o medidor láser. Anota x, y, z en metros con los ejes de `docs/convenciones.md` |
| Latencia del DSP de cada DBR12 | Retardo τ de cada caja | Si las dos son iguales y tienen los mismos ajustes, se cancela al comparar. Si no, medir cada caja sola con la referencia común |
| Polaridad y fase propia | φ y polaridad en el modelo | Medir cada caja sola en el mismo punto y comparar el signo del primer pico. Por defecto: 0 rad y polaridad normal (supuesto) |
| Polar de la DBR12 | Ganancia fuera del eje | No hay datos que se puedan rastrear hasta su origen. Para el ensayo, coloca los receptores **cerca del eje** de ambas cajas, donde la polar pesa poco |
| Temperatura | Velocidad del sonido | Termómetro; c ≈ 331,3 + 0,606·T |

## Montaje

1. Exterior o sala grande, lejos de paredes. El modelo es de **campo directo**: la primera
   reflexión (normalmente la del suelo) debe llegar varios ms después del sonido directo.
2. Las dos cajas a la misma altura, misma señal mono, mismos ajustes de DSP y mismo volumen.
3. Micrófono de medición a la altura de oído. Usa la misma cadena (interfaz, cables y
   ajustes) en todas las tomas.

## Tomas

Para cada receptor (por ejemplo frente, centro y fondo):

1. **Solo caja A** → impulso con `impulsoConReferenciaComun`.
2. **Solo caja B** → igual.
3. **A + B juntas** → igual.

Con 1 y 2 se comprueba la diferencia de llegada (resta de `primeraLlegada`) frente a la
calculada con `backend/core/retardo.ts`. La latencia de la cadena se cancela.

## Comparación

1. Corta cada impulso **antes de la primera reflexión**, eligiendo su duración. Si no se
   corta, la comparación incluye la sala y el modelo no la contempla.
2. Ejecuta `compararPorBandas(fuentes, receptor, impulsoAB, fs, tercios de 125 Hz a 8 kHz,
   "coherente", "rosa")`.
3. Mira `maximaAbsoluta` y `rms`. Con datos simulados quedan por debajo de 0,5 dB. **Con
   datos reales no hay todavía un criterio de aceptación validado**: propón uno después de
   ver las primeras tomas (por ejemplo, ±3 dB por tercio en el eje), no antes.
4. Repite con la caja B retardada (por ejemplo +1 ms en su DSP): el primer mínimo debería
   moverse a 500 Hz en el receptor equidistante.

## Lo que este ensayo no valida

- La polar de la DBR12 fuera del eje.
- Los niveles en dB SPL, porque la medición no está calibrada.
- El comportamiento en sala, con reflexiones.

**Pendiente de integrar:** la interfaz todavía no graba audio. Hasta entonces, las tomas se
hacen con el prototipo (`MSound_Analizador_de_Impulso.html`), que no tiene referencia común.
Falta un paso de captura en la nueva app.
