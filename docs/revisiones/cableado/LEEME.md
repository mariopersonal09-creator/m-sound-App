# Prueba de cableado de Marconi Sound Machine

El archivo [msm-32.msound-stage.json](msm-32.msound-stage.json) se abre en Stage Plot. El [rider publicado por la banda](https://www.msmband.nl/rider/) identifica las entradas, las dos cajas y sus zonas. La prueba conserva la numeración de la consola y usa numeración local en cada caja.

| Caja | Canales de consola | Puertos locales | Señales |
| --- | --- | --- | --- |
| AB168 junto a la batería | 1–12 | 1–12 | Batería |
| AB168 | 13–16 | 13–16 | Acústica y Helix estéreo |
| AR2412 a la izquierda del público | 17–24 | 1–8 | Procesadores, efectos y teclas |
| AR2412 | 25–30 | 9–14 | Bajo, voces y saxo |
| AR2412 | 31–32 | 15–16 | Pad estéreo |
| AR2412 | 33–40 | 17–24 | Libres, sin cables |

La escena de 10 × 6,5 m usa posiciones estimadas, equipos genéricos y 1 m de margen. Las cajas representan las entradas activas, sin reproducir el panel físico. Las DI representan salidas de línea. Se excluyeron retornos, PA, red y energía.

## Qué se comprobó

En la primera ejecución se dibujaron 32 cables, pero solo hubo 23 posiciones distintas de contacto con el piso junto a las cajas. Tras separar las llegadas hubo 32. El archivo de prueba conserva sus entradas, coordenadas y longitudes de patch al preparar la vista 3D.

Ejecutar desde msound-app con `node node_modules/vitest/vitest.mjs run tests/unit/stage-plot-msm.test.ts tests/unit/stage-plot-organizacion.test.ts`. Se verifica cada toma, la distancia entre llegadas, la superficie donde termina la caída de las pinzas y tres giros de las cajas. La comprobación geométrica se limita al visor y no certifica la instalación en un escenario físico.

## Cruces y mazos en las dos cajas

Se midieron los segmentos 3D entre cada conector y su primer apoyo en la superficie. Para dos cables de la misma caja, una distancia entre ejes menor de 8 mm indica solapamiento de las cubiertas del visor. Un cruce en planta cuenta una intersección transversal de las proyecciones XY, aunque los cables estén a alturas distintas.

| Giro de las cajas | Cruces en planta antes → después | Pares con solapamiento antes → después | Separación mínima final entre ejes |
| --- | --- | --- | --- |
| 0° | 106 → 14 | 49 → 0 | 13,87 mm |
| 90° | 70 → 7 | 28 → 0 | 12,86 mm |
| −35° | 124 → 43 | 20 → 0 | 9,99 mm |

La comparación parte del montaje con 32 apoyos independientes. Cada mazo de hasta cuatro líneas tiene una marca de color en ambos conectores y en la sujeción. Los amarres se dibujan solo en tramos paralelos al mismo nivel. Los resultados de la tabla no incluyen el resto del recorrido por el piso.
