# 3D realista del Stage Plot

## Inspeccionar un músico o equipo

En la vista 3D, haz doble clic sobre el equipo o selecciónalo y pulsa **Enter**.
Puedes girar el modelo arrastrando o con las flechas. La rueda acerca el punto
que estás señalando. Los botones **−** y **+** acercan o alejan el centro de la
vista. **Encuadrar** recupera el ángulo y el tamaño del encuadre seleccionado.

Con un músico visible puedes ir al rostro, a cada mano o al instrumento.
Para ver los botones, las cuerdas o las teclas que quedan detrás de los dedos,
activa **Solo instrumento**. Vuelve a pulsarlo para recuperar al músico desde
ese mismo ángulo. El instrumento conserva la posición que tiene al tocar.
**Cerrar** o **Esc** regresa al plano. Ninguno de estos controles edita el montaje.

## Dibujo del modelo

El visor del Stage Plot dibuja la escena con WebGL 2, sin bibliotecas. Usa las mismas piezas y medidas
que el dibujo por caras: los modelos se definen una sola vez, en `stage-plot-equipo.ts` y sus módulos.

| Archivo | Qué hace |
| --- | --- |
| `stage-plot-malla.ts` | Detalle de curvas y tonos que comparten los dos dibujos. |
| `stage-plot-gl-malla.ts` | Convierte las piezas en triángulos: bordes biselados, normales suaves y acabado físico. Se prueba en Node. |
| `stage-plot-cabeza.ts` | Deforma la cabeza esculpida según rasgos y gestos, y forma el pelo. Se prueba en Node. |
| `stage-plot-cabeza-datos.ts` | Las dos cabezas esculpidas, como distancia a la piel desde el centro del cráneo. La genera `scripts/rostro/`; no se edita a mano. |
| `stage-plot-cabello.ts` | Teje los mechones sueltos sobre el volumen del pelo, según el peinado. Se prueba en Node. |
| `stage-plot-cabeza-pintura.ts` | Pinta ojos, cejas, labios y poros con las mismas curvas del relieve. |
| `stage-plot-gl-texturas.ts` | Hornea en texturas los detalles pintados (madera, tapas, botones, piel, pantallas). |
| `stage-plot-gl-shaders.ts` | Luz, materiales, sombras, oclusión, haces y revelado. |
| `stage-plot-gl.ts` | Memoria de la tarjeta, orden de dibujo, tarima con faldón, cables y selección por rayo. |
| `stage-plot-3d.ts` | `dibujar3d` y `dibujarDetalle` eligen el dibujo y ponen fondo, zonas y rótulos en 2D. |

## Qué se calcula en cada cuadro

Girar la cámara solo cambia datos de la cámara. Los cables se recalculan cuando cambia el plano; el mapa
de sombras, cuando cambia el montaje; la malla de un equipo, cuando cambia ese modelo. La primera carga se
reparte entre cuadros (`porPartes`); la exportación no, porque necesita la escena completa.

Durante un giro se dibuja al 70 % de la resolución y al soltar se repite completa.

## Cuándo se usa el dibujo por caras

- En las pruebas de Node.
- Si el navegador no ofrece WebGL 2 con aceleración real.
- Si se desmarca **Más opciones → Realista**. La preferencia se guarda en el navegador.
- Si el motor falla al dibujar: el aviso queda en la consola y el visor sigue.

## Rostros

`prepararFigura` sigue creando el rostro por anillos, que usan el dibujo por caras y las revisiones de
contacto. En la pieza del rostro viaja `cabeza`: apariencia, gesto y vértices en reposo. Con eso el motor
esculpe la cabeza, deduce la postura (`marcoDeCabeza`) y reemplaza rostro, nariz, ojos, boca y pelo pegado
al cráneo. `tenderMelena` prolonga ese pelo desde la coronilla hasta las puntas de la melena larga. La oreja también se esculpe
(`modelarOreja`). La cola, los gorros y las gafas son las mismas piezas de siempre.

El estilo es amable a propósito: iris grande, sonrisa leve, relieve suave, dientes en una sola franja y sombras a
media tinta sobre la piel. Marcar más arrugas, dientes o cuencas vuelve los rostros sombríos.

La estructura sigue proporciones reales: el pómulo es lo más ancho, la mejilla es un solo volumen que se recoge
hacia la quijada y la nariz tiene dorso, aletas y tabique separados. Varias esferas pegadas en la mejilla la inflan
o le dejan hoyuelos. El modo clásico usa el mismo contorno en `perfilCara` (`stage-plot-humano.ts`).

Medidas de referencia sobre la figura de 1,75 m, hombre y mujer: de la raíz a la base de la nariz, 54 y 52 mm; de ahí al
mentón, 70 y 68 mm; ojos de 33 y 34 mm, con lagrimales a 32 mm. La relación entre los dos primeros tramos (0,77 y 0,76)
sigue la de jóvenes de Cali (0,74 y 0,75, PMC7440945). La cabeza se escala con la estatura: al comparar con medidas
publicadas se usan proporciones, no milímetros. La mujer tiene su propia cabeza en `rasgosDe`: pómulos más angostos,
boca más alta, mentón más corto y cejas casi a nivel. Orejas de la ceja a la base de la nariz. La raíz de la nariz, el surco del mentón, la mejilla, la
sien y el borde de la mandíbula son desplazamientos suaves (`campana`) sobre la piel. Más de 2 mm en la mejilla la
deja demacrada, y todo relieve cercano a y = .03 debe desvanecerse antes: ahí termina la zona de la cara.

De perfil, la raíz de la nariz queda unos 2 a 2,5 mm detrás del entrecejo (con más, su sombra une las cejas) y el rabillo del ojo, el pómulo y el final de
la ceja retroceden hacia la sien: si quedan en el mismo plano, la cara parece una máscara pegada al cráneo. La cabeza
mide unos 200 mm de fondo. Los dos lados de la quijada se unen con `xq`, que evita una costura en el centro del mentón,
y un relleno bajo la boca abre el ángulo con el cuello. En la mujer, el reborde de las cejas y el mentón son más suaves.
El borde delantero de la oreja se hunde en la sien.

Las referencias de Mario (2026-12-24) piden planos anatómicos con acabado de ilustración: cuenca honda junto a la nariz,
puente fino, quijada que se afina hacia el mentón, iris grande tocado por el párpado, ceja casi recta y luz suave. La sombra
va en la esquina entre la nariz y la ceja, nunca en el entrecejo. En la mujer, unos mechones sueltos enmarcan la cara (`colgante`).

La nariz sigue el canon: el ancho de las aletas es la separación de los ojos (28 a 30 mm), la punta sobresale
la mitad del largo del dorso y el ángulo con el labio queda entre 95 y 100 grados.

El pelo va por capas (`mechonesDe`): un volumen pegado a la piel que se hunde en la raya (`rayaDe`), mechones grandes con cuerpo (`grande`), hebras que recorren cada mechón y pelitos finos en el nacimiento. El rizado usa aros abiertos de dos tamaños.
El afro es una esfera propia cubierta de rizos cerrados; las trenzas son tres cabos que se cruzan sobre un eje (`trenza`) y los rizos definidos, cintas en espiral (`tirabuzon`).
El volumen no puede subir la figura más de 2 cm sobre el modelo clásico: lo vigila la prueba «conserva las medidas de su modelo».
Las cintas deben mirar hacia afuera: el motor descarta las caras de espaldas. En el sombreador, el pelo brilla
en una banda que cruza el peinado (`cabello`), no como una superficie lisa. Bajo gorros y sombreros solo queda lo que cuelga: puntas de trenzas y tirabuzones (`visible`).

La boca conserva su altura para el micrófono y las boquillas. Para cambiar rasgos se editan `rasgosDe`
(medidas), `esculpir` (volúmenes) y `espesor` (peinados). El relieve y la pintura comparten `parpados` y
`labios`: si se mueve una curva, se mueven los dos.

## Cuerpo y brazos

Los huesos del brazo tienen largo fijo: `HUMERO` (32 cm) y `ANTEBRAZO` (25 cm) para 1,75 m, en `stage-plot-humano.ts`.
El codo cae en la cintura y la muñeca cerca del trocánter. No alargar los huesos para llegar a un instrumento:
si la mano no alcanza, `montarMusico` inclina el torso y adelanta los hombros. Con baquetas, la mano retrocede y la baqueta cubre lo que falta.
Solo en tallas muy bajas ante equipo de medida fija queda un último recurso que sí cambia el largo.
La prueba «no estira los brazos para alcanzar el instrumento» lo vigila entre 1,50 y 1,95 m, con un margen de 4,5 %.
La guacharaca va a 58° de la vertical (ver «Rediseño de los músicos»).

## Cuello y hombros

El cuello se ve largo cuando el hombro queda bajo o la camisa termina muy abajo, aunque la piel mida lo correcto.
El hombro va a 143 cm para 1,75 m. `alzarTrapecio`, en `stage-plot-humano.ts`, sube la camisa hacia el cuello por los lados y la nuca;
el borde queda más alto atrás que bajo el mentón. Si cambia esa altura, hay que mover también los puntos de `hombro` en `stage-plot-correas.ts`.

## Límites

- La luz es de presentación, no una simulación fotométrica. Los haces indican dirección y apertura aproximada.
- Se dibujan hasta 16 luminarias con haz; las demás se ven apagadas.
- Los haces no proyectan sombra.

## Agregar un modelo

Basta con definir sus piezas. El acabado sale de `material`, `pulido`, `superficie` y `acabado`
(función `fisicoDe` en `stage-plot-gl-malla.ts`). La prueba
`tests/unit/stage-plot-gl.test.ts` recorre todos los tipos y comprueba que la malla conserve sus medidas.

La nariz es una sola superficie (`lomo`, `frente` y `base` en `esculpir`): recta de la ceja a la punta, con la frente que continúa en el dorso. No volver a armarla con esferas: dejan bultos y grietas. `giba` arquea el dorso completo.
Las opciones de nariz, labios y ojos son las tablas `NARICES`, `LABIOS` y `OJOS`. Las sombras se difuminan al medir la normal en un tramo mayor (`enNariz`) y al aclarar la base (`bajoNariz`).
Para juzgar volúmenes conviene ver la malla en Blender como arcilla, sin pintura, de frente, a 40° y de perfil.

## Contraste, brillo y silueta (24 de diciembre)

- La ropa inicial es clara (`#8ea3b0` y `#8d8577`) para separarse del fondo oscuro. Cada conjunto lleva su propia `ropa` y en los escenarios listos nadie repite camisa.
- El contraste se mide contra la misma escena sin ese músico: mínimo 2 a 1 en camisa y pantalón desde la vista del público.
- Manos y cuello usan la rugosidad del rostro (0,74); los zapatos (`cuero`) usan 0,70.
- Con cantante visible, el pie del micrófono va 34 cm a un costado y el brazo cruza hasta la boca. Sin cantante, el pie queda en el centro del elemento.
- La guacharaca sale por el costado izquierdo del músico. Mover su centro o el asa puede estirar el brazo: revisar de 1,20 a 2,20 m.

## Ropa dibujada (24 de diciembre)

- `stage-plot-ropa.ts` viste al músico solo al dibujar en WebGL: camisa, mangas, cuello, pantalón, falda, cinturón y zapatos. Las piezas simples siguen dando las medidas, contactos y choques.
- `stage-plot-ropa-estampado.ts` pinta costuras, botones, bolsillo y escote, sin luces ni sombras.
- Tres cortes (`corte` en la apariencia): `camisa` (por fuera, manga recogida), `camiseta` y `elegante` (por dentro, con cinturón). Un plano viejo sin `corte` usa `camisa`.
- Sentado, la falda es una sola tela sobre los dos muslos (`faldaSentada`).
- La cabeza se dibuja 4 % más grande (`TALLA_CABEZA`), agrandada desde la boca para no perder el contacto con el micrófono o la boquilla.
- El respaldo 2D (sin WebGL) conserva la ropa anterior.
- Al mover músicos en un escenario listo, correr `stage-plot-revision.test.ts`: detecta equipos encimados.

## Manos, escote y nariz (25 de diciembre)

- `stage-plot-mano.ts` dibuja una mano humana real (CC0, Blender Studio) de 20,4 cm: 18,6 cm más 10 %. Solo cambia el dibujo en WebGL; contactos, medidas y choques siguen saliendo de las piezas simples.
- `resolverMano` deja las yemas en su apoyo de siempre, sin estirar los dedos (en baquetas y tubos el pulgar se corre a lo largo del mango), y recalcula muñeca y codo. El brazo conserva su largo. Con 1,75 m ninguna muñeca pasa de 50°; en 1,20 y 2,20 m ninguna pasa de 70°.
- `hacerMano` une uñas, mano y antebrazo en una sola piel que entra en la manga.
- `scripts/mano/` genera los datos de la mano desde Blender.
- El cuello de la camisa abraza el cuello real (7 mm de holgura) y la hoja pasa por encima de la correa (`pasarSobre`).
- El escote es un corte verdadero. Debajo hay piel (`hacerPecho`) cosida al cuello de la cabeza, con clavículas.
- La escultura del rostro tiene punta más angosta, surco de la aleta (`surcoAla`) y narinas pintadas. El cuello marca los músculos y, en el hombre, la nuez.
- Costo: unos 40 ms más por músico la primera vez que se arma su malla.

## Rediseño de los músicos (25 de diciembre)

Las reglas están en el `CLAUDE.md` de M sound y en `Revisiones/Rediseño músicos 2026-12-25/`. Lo que hay que saber del código:

- `stage-plot-reparto.ts` da una persona distinta a cada músico agregado. No toca a los que ya estaban; la copia de un músico conserva su apariencia.
- `stage-plot-zapato.ts` hace cuatro zapatos y `calzadoDe` elige cuál según la ropa. `stage-plot-tocado.ts` hace sombreros, boina, gorra y gafas. `stage-plot-rejilla.ts` teje las mallas de ambos.
- `barba` y `tela` son campos nuevos de la apariencia, y `corte` suma `guayabera` y `chaleco`. Un plano viejo sin esos campos se abre igual.
- `tallaDeCabeza` agranda la cabeza 4 % en hombre y 6 % en mujer, para que ambos midan 7,5 a 7,6 cabezas.
- En el material del cabello, el canal `metal` significa «sin hebras largas» (rapado, trenzas y crespo). El shader lo pone en cero antes de iluminar.
- La rodilla dobla como bisagra en `stage-plot-postura.ts`.
- La guacharaca va a 58° de la vertical, no a 40°: el tubo se alejó del cuerpo para no atravesar el antebrazo.
- La boca de la campana mira hacia afuera y arriba; de otro modo, la silueta parece una caja.
- El conjunto «Trompeta y trombón» lleva el trombón a la izquierda. En la orquesta de salsa va girado −50° para mirar al centro sin taparse.
- `stage-plot-rediseno.test.ts` vigila proporción, piezas finas, brillo, variedad, sombreros, calzado y barba.
- La silueta y el contraste en la escena se miden dibujando; no tienen prueba automática.

## Brazos con instrumento (25 de diciembre)

- El brazo mide 28,5 cm (`HUMERO`) y gira 3,5 cm por debajo del punto alto del hombro (`BAJO_ACROMION`). Antes salía desde el punto alto y medía 32 cm: con el brazo colgando daba igual, pero al abrirlo se veía largo. Es una decisión de modelado, no una medida tomada de una fuente.
- El acordeón se cuelga a 1,16 m (centro) y la correa izquierda cruza el pecho en diagonal.
- Guitarra y bajo se centran 5 cm hacia el ombligo. El ángulo del mástil no cambia: el banco de ensayo lo usa como base para el caso de Klugarová.
- El platillo alto se golpea por el canto, desde abajo, para que el codo no suba del hombro.
- Si ningún codo queda libre, la búsqueda se afina alrededor del mejor punto para respetar el largo de los huesos.
- `stage-plot-mano.test.ts` vigila separación y caída del codo en 14 instrumentos, a 1,75 y 1,95 m.
- Límite conocido: el bongosero de pie de 2,20 m todavía estira el antebrazo hasta 13 %, y el sentado de 1,20 m, 8 %.

## Forma del brazo y relación con la mano (25 de diciembre)

Reemplaza las medidas de antebrazo y los límites de codo de la sección anterior.

- El antebrazo mide 24 cm (`ANTEBRAZO`), antes 25. La mano es 10 % más grande que la real y sumaba largo a la vista. Es una decisión de modelado.
- `stage-plot-brazo.ts` dibuja la piel y las mangas con el perfil de un brazo real, de hombre y de mujer. La tabla `stage-plot-brazo-datos.ts` se genera con `scripts/brazo/` a partir de cuerpos CC0 de Blender Studio.
- Es solo dibujo: poses, contactos y choques siguen usando las piezas simples de `montajeMusico`.
- `asentarCorreas` baja las correas hasta la tela dibujada.
- Con manga larga, `hacerMano` recoge el arranque de la muñeca para que la piel no atraviese el puño.
- El bongó mide 1,0 m de alto. Con músico sentado, `alturaDeUso` lo dibuja a 0,80 m. Los atriles de pie consultados van de 80 a 136 cm: [Headliner](https://www.thomann.co.uk/headliner_thbs_bongo_staender.htm) y [Meinl](https://www.thomann.co.uk/meinl_tmb.htm).
- Los planos guardados conservan la altura con que se guardó el bongó.
- La muñeca izquierda del bajista está ajustada entre dos límites (45° entre tramos y 59° en total). Al moverla, correr `stage-plot-materiales.test.ts` y `stage-plot-contacto-interno.test.ts`.
- `stage-plot-mano.test.ts` vigila forma del brazo, alcance de la mano, cajón, bongó, correas y puños.

## Orquesta y niveles de detalle (25 de diciembre)

- `stage-plot-orquesta.ts` ubica instrumento, manos, asiento y piernas de los siete instrumentos. `stage-plot-luteria.ts` guarda las medidas de la caja y las cuerdas.
- `stage-plot-gl-niveles.ts` crea tres mallas más livianas, con celdas de 6, 13 y 28 mm. El nivel se escoge por el tamaño del píxel en el escenario; la vista de detalle usa siempre la malla completa.
- Lo que queda fuera de cámara no se dibuja, pero sí proyecta sombra.
- `ultimoCuadro()` devuelve triángulos, llamadas y niveles del último cuadro. `usarNiveles(false)` los apaga para comparar.
- Presupuesto: 90.000 triángulos por músico en primer plano, 45.000 a media distancia y 30.000 en orquesta.

## Personas modeladas (25 de diciembre)

Los músicos se dibujan con personas modeladas en Blender. Los datos están en `frontend/personas/` y los guiones que los producen, en `Documentos del proyecto/Modelos 3D/personas-fuentes/`.

| Archivo | Qué hace |
|---|---|
| `stage-plot-personas.ts` | Carga los datos y las láminas, después de abrir la página |
| `stage-plot-figura.ts` | Coloca los 74 huesos según las articulaciones, viste a la persona y pinta el rostro |
| `stage-plot-contacto.ts` | Apoya cada yema en la superficie del instrumento: la que flota baja y la hundida sale por el lado de la uña |
| `stage-plot-equipo.ts` (`marcarFigura`) | Une el montaje con la persona y la correa |
| `stage-plot-correas.ts` | Correas de guitarra, bajo, acordeón y saxofón, apoyadas en la ropa |
| `stage-plot-menor.ts` | Pandereta de media luna y maracas |
| `stage-plot-reparto.ts` | Elige persona y ropa que contrasten con el instrumento |

Mientras cargan los datos se dibuja el músico anterior. Al terminar, `rehacerMallas()` rehace la escena. La versión portátil lleva los datos dentro de `stage-plot.html` (19,7 MB); el banco 3D y la ficha portátiles no los llevan.

**Para agregar un músico:** el montaje debe devolver `juntas`. Las piezas que agarra la mano llevan `contactoMano`: `apoyo` para la izquierda y `vara` para la derecha.

**Rostros:** `FISONOMIA`, en `stage-plot-figura.ts`, dice cuánto varía cada rasgo. La semilla es `identidad`: solo rasgos del rostro, nunca ropa. Los rasgos los agrega `rasgos2.py`.

**Límites:** la postura se calcula en el procesador; no hay instancias ni animación. La propuesta de migración está en `Revisiones/Rediseño músicos 2026-12-25/Informe final - musicos 3D.md`.
