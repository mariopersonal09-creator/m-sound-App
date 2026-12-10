# Convenciones del proyecto

Estas reglas valen para todo el código de `backend/core/` y para las pruebas.

## Unidades internas

| Magnitud | Unidad interna | Nota |
|---|---|---|
| Distancia | metro (m) | |
| Tiempo y retardo | segundo (s) | La interfaz puede mostrar ms, pero el núcleo calcula en s |
| Frecuencia | hercio (Hz) | |
| Ángulos y fase | radián (rad) | La interfaz y los CSV pueden mostrar grados (°) |
| Velocidad del sonido | m/s | Por defecto **c = 343 m/s** |

Las conversiones a ms, grados o dB se hacen solo al mostrar o exportar.

**Excepción heredada:** las funciones portadas del prototipo (`magnitudeAt`, `phaseAt`)
devuelven dB y grados porque así lo hace el HTML original y así se exporta el CSV.
Se conservan iguales para que los resultados coincidan.

## Signo del retardo

- **Retardo positivo = llegada posterior.** Una señal con retardo τ > 0 llega τ segundos más tarde.
- Llegada de una vía: tᵢ = rᵢ / c + τᵢ (recorrido acústico más retardo electrónico).
- Para igualar llegadas en un receptor se añade máx(tⱼ) − tᵢ a cada vía: la caja más
  cercana es la que recibe retardo.

## Ejes de la escena (propuesta de la Etapa 1)

- **x:** a lo ancho del escenario (positivo hacia la derecha mirando al público).
- **y:** hacia el público (profundidad).
- **z:** hacia arriba (altura).
- Origen: el que elijas, siempre que todas las posiciones de un mismo cálculo usen el mismo.

## Convención de Fourier

Se usa el exponente negativo:

X(f) = Σ x[n] · e^(−j 2π f n / fs)

Consecuencia: una señal retardada τ segundos tiene fase φ(f) = −2π f τ rad
(= −360 · f · τ grados). **La fase baja al subir la frecuencia.**
Ejemplo: a 100 Hz, 1 ms de retardo equivale a −36°.

La fase que se muestra o exporta está **envuelta** a (−180°, 180°]. Una sola lectura
envuelta no determina un retardo único.

## Escala y origen de los resultados

Cada resultado debe indicar si viene de una medición, un perfil de fabricante o un
modelo ideal, y si su escala es relativa o calibrada. La magnitud del analizador es
digital y **sin calibración SPL**.
