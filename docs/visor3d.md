# Visor 3D acústico

Muestra en 3D lo que guarda un escenario `.msound.json`: las cajas puntuales con su orientación,
los elementos de cada arreglo vertical, los receptores, la zona de audiencia pintada con el mapa de
nivel del motor y, si el escenario lo guarda, el corte vertical. Se puede girar, acercar, cambiar
entre A y B y leer el nivel de cada punto de la audiencia.

- **Página:** `frontend/visor3d.html` (con `visor3d.css` y `visor3d.ts`). Solo dibuja en un canvas 2D,
  con una proyección propia. No usa three.js ni ninguna biblioteca, y **no calcula nada**.
- **Geometría:** [`compartido/core/visor3d_geometria.ts`](../compartido/core/visor3d_geometria.ts): cámara orbital,
  proyección en perspectiva, rayo del cursor contra el plano de oído, prismas de cajas y elementos,
  orden de pintado y color por escalón.
- **Escena:** [`compartido/core/visor3d_escena.ts`](../compartido/core/visor3d_escena.ts): del escenario a la escena. Los
  niveles salen de `mapaArreglo`, `mapaVariasCajas` y `corteVertical`, a través de
  `fuentesArreglo`, `fuentesInterferencia` y `condicionesMapa` de
  [`compartido/core/escenario_motor.ts`](../compartido/core/escenario_motor.ts). La geometría de los arreglos sale de
  `ubicarElementos`.
- **Pruebas:** `tests/unit/visor3d_geometria.test.ts` y `tests/unit/visor3d_escena.test.ts`.
  Comprueban, entre otras cosas, que el mapa del visor es el mismo que usa la comparación A/B del
  motor (`reproducirArregloAB`) y que proyectar un punto del suelo y lanzar el rayo del cursor
  devuelve el mismo punto.

## Cómo usarlo

1. Desde `msound-app`: `npm run app` (compila y abre el servidor local en `http://127.0.0.1:5173`).
2. Abre `http://127.0.0.1:5173/visor3d.html`. Todavía no hay enlace desde la portada (se pedirá aparte).
3. Pulsa **Abrir escenario…** y elige un archivo de `msound-app/escenarios/`. El servidor solo
   sirve la carpeta `app/`, por eso los ejemplos se abren con el selector de archivos.
4. Controles:

| Acción | Ratón | Táctil | Teclado (con el lienzo enfocado) |
|---|---|---|---|
| Girar | Arrastrar | Arrastrar con un dedo | Flechas |
| Acercar y alejar | Rueda | Pellizcar | `+` y `−` |
| Leer el nivel | Pasar el cursor por la audiencia | Tocar un punto | — |
| Ver caja o receptor | Pasar el cursor sobre él | Tocarlo | — |
| Volver al encuadre | Botón **Vista inicial** | | |

- **A / B** cambia de variante sin mover la cámara, para comparar el mismo punto de vista.
- **Mapa**, **Corte** y **Nombres** muestran u ocultan cada capa.
- El dato emergente da la posición de la celda, su nivel y cuántos dB está por debajo de la referencia.
  Sobre una caja da su retardo y su posición; sobre un receptor, su posición.

## Qué se ve

| Elemento | Cómo se dibuja |
|---|---|
| Suelo | Rejilla en z = 0 cada 1 m (línea más fuerte cada 5 m) y ejes +x, +y (público) y +z en el origen |
| Caja puntual | Prisma **simbólico** de 0,4 × 0,4 × 0,6 m centrado en su posición. La cara azul es el frente y la flecha cian (1,5 m) marca su eje (azimut y elevación) |
| Elemento de arreglo | Prisma cuya cara frontal va de la arista superior a la inferior de `ubicarElementos`. Su altura es la del escenario o la del perfil. Ancho (1,0 m) y fondo (0,4 m) **simbólicos** |
| Receptor | Punto blanco con una línea hasta el suelo |
| Audiencia | Celdas de la malla a la altura de oído, del color de su nivel, con un borde punteado |
| Corte vertical | Celdas semitransparentes en el plano guardado en `analisis.corte` |

**Colores:** la rampa validada de los mapas (`#d6ebff` → `#0b3263`), en escalones de 3 dB, con
fondo `#1a222d` por debajo de 24 dB o en un nulo total. La referencia es el **nivel más alto en la
audiencia entre A y B**, la misma para A, para B y para el corte, para que la comparación sea justa.
Cerca de un arreglo el corte supera esa referencia y se ve en el tono más claro.

## Ejemplos

| Archivo | Qué muestra |
|---|---|
| `10m-frente-a-13-43m` (caso 10–13) | Dos cajas y dos receptores. **Sin mapa:** es un análisis de retardos y no guarda zona de audiencia, espectro ni tipo de suma. Las cajas no traen orientación y se dibujan sin flecha. El dato emergente de cada caja muestra el retardo de A y de B |
| `p2-dos-cajas` (P2) | Dos cajas omnidireccionales a 1 kHz con suma coherente, A en fase y B con 1 ms. El archivo no guarda `rangoNivel`: el visor lee la zona, el espectro y el modo directamente (el rango no hace falta para pintar) |
| `p3-recta-frente-a-j` (P3) | Arreglo de 8 elementos sintéticos, columna recta (A) frente a J (B), banda de 2 kHz con ruido rosa |

Ningún ejemplo guarda un corte vertical. Para verlo hay que añadir `analisis.corte` al archivo
(lo probé con una copia de P3 que no se guardó en el repositorio).

## Límites

- **Medidas simbólicas.** El escenario no trae el tamaño físico de las cajas ni el ancho y el fondo de
  los elementos. Faltan los datos reales de las Yamaha DBR12 y del arreglo comercial. Todas las
  geometrías de los ejemplos son inventadas.
- **Mismo modelo que el motor:** campo directo en aire homogéneo, sin suelo, paredes ni reflexiones.
  El suelo que se dibuja es solo una referencia visual.
- **El mapa es una malla.** Cada celda tiene el nivel de su punto central. Con un paso grande frente a
  la longitud de onda (P2: 0,5 m a 1 kHz, λ ≈ 0,34 m) el patrón de interferencia sale como un
  damero submuestreado. Es el dato real de esa malla, no un error del dibujo. Para verlo fino hay
  que reducir el paso en el escenario.
- **Corte** solo si el escenario lo guarda y solo para arreglos: el motor no calcula cortes de cajas
  puntuales. El visor no inventa un plano.
- **Mezclas:** si una variante combina arreglos y cajas puntuales, o tiene cajas sin datos acústicos,
  no hay mapa y se avisa.
- **Dato emergente** solo en la audiencia (plano de oído), las cajas y los receptores. No en el corte.
- **Pintado por profundidad** (de lo más lejano a lo más cercano, por el centro de cada cara). Con
  piezas que se cruzan, como el corte atravesando el arreglo, puede haber pequeños errores de orden
  en algunas caras. La cámara no baja del plano del suelo.
- El cálculo se hace una vez al abrir el archivo (A y B). Si una malla supera el límite de trabajo
  del motor, el visor lo dice y muestra solo la geometría.
