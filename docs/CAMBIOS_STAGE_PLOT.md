# Cambios pendientes: Stage Plot Designer (M-Sound)

Origen: crítica de diseño (`stage-plot.html` y `stage-plot.css`, medido a 1440 px) y revisión de 5 repos de Stage Plot. Estado: Prioridad 1 y parte de la 2 aplicadas (marcadas con [x]); [~] = parcial. Compila y las 360 pruebas pasan.

## A. Crítica de diseño

### Prioridad 1: devolverle el protagonismo al escenario
- [x] Colapsar el Asistente de montaje en una barra de una línea (la ayuda aparece al enfocar).
- [x] Mover «Giro del objeto» al inspector.
- [x] Mover «Quitar selección» al inspector, junto a «Duplicar» (ahora «Quitar del escenario»). Supr sigue como atajo.
- [x] Pasar las Capas a un menú desplegable con resumen («· todas», «· 3 de 5»).
- [~] Meta: el lienzo 3D ahora empieza a ~440 px (antes ~640 px) con 900 px de alto. Se ve la mitad superior sin scroll; falta bajar más.

### Prioridad 2: legibilidad en Planta 2D
- [ ] Resolver el choque de etiquetas (Torre, Pantalla LED, Truss superior, Beam).
- [x] Etiqueta corta (máx. 18 caracteres) y sin miniatura cuando hay más de 14 elementos; el seleccionado conserva nombre completo y foto. La impresión no cambia.
- [x] El rótulo FONDO queda reservado y ninguna etiqueta lo tapa.
- [x] Etiquetas que se superponen: ya existía (evita cruces entre etiquetas y miniaturas). Lo que faltaba era densidad: ahora las miniaturas se achican en pantalla hasta 70 % cuando hay más de 14 elementos (la impresión no cambia).
- [ ] Revisar que la vista impresa también quede legible.

### Prioridad 3: áreas táctiles y sistema visual
- [x] Controles de al menos 32 px (44 px en pantallas táctiles o de menos de 630 px). Las casillas miden 18 px pero su etiqueta completa es el área de toque.
- [x] Texto mínimo de 12 px en el CSS del Stage Plot.
- [x] Escala tipográfica reducida a 12/14/16/34 (medido en pantalla).
- [x] 29 usos de grises azulados reemplazados por 7 variables `--pl-*` (en `stage-plot.css`, no en `estilos.css`).
- [x] Espaciados de gap, margin y padding ajustados a 4/8/12/16 (valores como 21 px o los de clamp() no se tocaron).
- [ ] Unificar el estado activo de vistas, capas y acciones.

### Otros hallazgos de la crítica
- [x] «Nuevo plano» y «Cargar ejemplo» van separados con una línea divisoria. La confirmación ya existía (pregunta solo si hay cambios sin guardar): mi crítica estaba equivocada en eso.
- [x] Los avisos son una notificación flotante que se retira sola a los 6 s; los errores se quedan hasta el siguiente aviso.
- [x] Biblioteca: buscador primero y desplegable «Filtros» con conteo de activos.
- [x] Un solo botón azul primario («Agregar al plano»); «Imprimir / PDF» pasó a estilo normal.
- [x] Revisado: en esta página los h2 ya son blancos de 16 px (el cian de 19 px es de `estilos.css` y no aplica aquí). Sin cambios.
- [ ] Fotos con fondo claro sobre lienzo oscuro: unificar tratamiento (recorte o marco).
- [x] El foco de los canvas ahora se dibuja en el marco del escenario y ya no se recorta en las esquinas.
- [ ] Probar en un móvil real y revisar los rótulos dentro del canvas (no se midieron).

## B. Ideas tomadas de los 5 repos

Ya existe `deshacer` en `stage-plot.ts` y el plano se guarda en `localStorage`. El resto no existe (verificado por búsqueda en los `.ts`).

### Rápidas
- [x] Estado vacío con guía sobre el escenario (no sale en el PDF).
- [x] «IZQ.» y «DER.» rotulados en Planta 2D y en el PDF. También en la vista 3D (si el escenario se ve lo bastante ancho).
- [ ] Soltar una imagen para crear un equipo propio.
- [x] Unidades m / ft-in para las cotas (plano, 3D, encabezados y PDF). Los campos numéricos del inspector siguen en metros. La preferencia se guarda en este navegador.
- [x] Agrupar objetos: campo «Grupo» en el inspector (sin selección múltiple). Los miembros se mueven juntos al arrastrar, con flechas, en 3D y por X/Y; el grupo se guarda en el archivo. El grupo completo también gira (botones ±15°, deslizador, campo, tecla R y manija en planta) alrededor de su centro, y si no cabe en el escenario no gira. En Planta 2D (y en el PDF) cada grupo se dibuja con un marco punteado de color y su nombre, y el selector de elementos muestra el grupo. En 3D la etiqueta lleva el nombre del grupo y una franja del color del grupo.
- [x] Altavoces en serie: panel con anillo circular, anillo rectangular y línea recta (front fills o delays) de 2 a 16 cajas PA, sub o monitor. Quedan numeradas (G1, G2…), orientadas hacia el centro, agrupadas y se rechaza lo que no cabe. Falta calcular retardos en milisegundos.

### Medianas
- [x] Salidas y mezclas de monitor: tabla editable (nombre, tipo cuña/in-ear/sidefill/otro, destino, notas), hasta 24, guardada en el archivo e incluida en la impresión y el PDF. Cada mezcla se puede vincular a un equipo del escenario (columna «Equipo», también en la impresión y la hoja PNG); si ese equipo se quita, el vínculo se suelta.
- [ ] Asistente de formación típica («banda de 5», «cuarteto vallenato», «DJ»), apoyado en el asistente de texto actual.
- [x] Versiones del plano: guardar con nombre y estado (Borrador/Enviada/Aprobada), restaurar, eliminar y «Qué cambió» contra el plano actual. Quedan en el navegador (hasta 20), no en el archivo del plano.
- [x] Hoja de exportación completa: selector «Exportar» (Vista actual / Hoja completa). El PNG sale en una imagen de 2400 px con planta, frente, inventario, canales, salidas y notas; la impresión incluye planta y frente.
- [x] Tarimas con alturas distintas: ya se podían poner varias «Tarima auxiliar», cada una con su alto. Agregué el apoyo automático: al mover un equipo sobre una tarima sube a su cima (Z) y al sacarlo vuelve al piso; una Z puesta a mano no se pisa. Falta: bordes curvos y que los equipos sigan a su tarima cuando esta se mueve (hoy se logra agrupándolos).
- [x] Herramienta Medir en Planta 2D: dos clics dan la distancia, Δx y Δy en la unidad elegida (Esc para salir). Los clics no seleccionan equipos mientras se mide.
- [x] Área de impresión: botón «Área de impresión» en Planta 2D, se arrastra un rectángulo (mínimo 1 m por lado, se ajusta a la rejilla). La impresión, el PNG y la hoja completa muestran en planta solo esa zona, con coordenadas desde su esquina y una nota «Área recortada desde (x; y)». Se guarda en el archivo y se descarta sola si el escenario se achica y ya no cabe. No recorta la vista 3D ni de frente.
- [x] Documento en español e inglés: selector «Idioma del documento». Traduce títulos, encabezados de tablas, categorías, los 71 nombres de tipo por defecto, tipos de salida y rótulos de los planos exportados (FRONT · AUDIENCE, AUDIENCE LEFT/RIGHT). No traduce nombres escritos a mano, marcas ni modelos, ni la tabla del rider ni los textos de los créditos fotográficos. La pantalla de trabajo sigue en español.

### Grandes
- [ ] Enlace compartible de solo lectura (requiere dónde alojar el plano).
- [ ] Formulario para que los músicos llenen su propia ficha.
- [ ] Cálculo de energía: vatios por equipo, circuitos y diagrama eléctrico.
- [ ] Registro de fricciones de usabilidad (método de `castelsim`).

## C. Cuidados
- Solo `pjf1822/stage-plots` es MIT. `castelsim/stageplot` dice que no es open source: copiar ideas, no código ni iconos.
- No importar los símbolos de `StagePlotPirate` (vienen de StagePlotPro).
- No verifiqué la licencia de `jasonkuehl` ni de `gauravnijjer`.

## Orden sugerido
1. Estado vacío, izquierda/derecha y agrupar.
2. Prioridades 1 y 2 de la crítica.
3. Salidas de monitor y cálculo de energía.

## D. Fallos corregidos (revisión del 2026-12-02)
- [x] Arrastre en 3D sobre tarimas: el equipo ya queda encima durante todo el arrastre.
- [x] Cancelar un arrastre (planta o 3D) o un giro con la manija restaura posición, altura y giro de todo el grupo.
- [x] Área de impresión: solo el dedo que empezó el rectángulo puede cambiarlo o confirmarlo.
- [x] Versiones: si el navegador rechaza el guardado, la lista no cambia y el nombre escrito se conserva.
- [x] «Qué cambió» menciona el equipo vinculado a cada mezcla.

## E. Integrado desde la copia de ChatGPT (2026-12-02)
- [x] Retardos de altavoces: referencia, grupo, temperatura y margen; tabla en pantalla e impresión (estimación geométrica).
- [x] Ficha de músico: formulario sin conexión (`ficha-musico.html`) e importación con propuesta antes de agregar.
- [x] Rider y créditos respetan el idioma del documento.
- [x] En pantalla, planta con etiquetas cortas y foto solo en el seleccionado. La impresión conserva fotos y nombres completos (corregido al integrar).
- [x] Asistente plegable, controles de 32/44 px y variables de tipografía y espaciado.
- [x] Corregido: los botones «Área de impresión» y «Quitar área» estaban duplicados.
- [x] Resuelto el 2026-12-02: guías cortas en pantalla.
- [x] Celular: el escenario va primero, sin ayuda de teclado, avisos compactos y etiquetas 3D sin miniatura salvo la seleccionada.
- [x] Versión web publicada (privada) en https://claude.ai/artifact/NK87groMLkz6Xe81DuACY6 (versión 2, con la mejora de celular y la cabecera compacta).
- [x] Cabecera compacta en pantallas de más de 630 px: el escenario subió de 674 a unos 400 px (800), de 582 a 404 (1024) y de 486 a 326 (1440).
- [x] Cabecera compacta también por debajo de 630 px: en celulares emulados el escenario pasó de 560 a 363 px.

## F. Avance del 2026-12-02 (noche)
- [x] La tarima lleva consigo los equipos que sostiene (arrastre, flechas, X/Y, 3D y cancelación). También al girarla.
- [x] Energía por circuito: consumo y circuito por equipo, voltaje y breaker, aviso sobre 80 % y por encima del breaker, impresión y «Qué cambió». Sin vatios inventados. También en la hoja PNG.
- [x] «Qué cambió» menciona cambios en los ajustes de retardos y energía.

## Pendiente del proyecto (distribución y celular quedan para después)
- [x] Girar la tarima con su carga (botones, deslizador, tecla R y manija); si algo saldría del escenario, no gira.
- [x] Energía y retardos en la hoja PNG completa.
- [x] Guías cortas en la planta en pantalla (máx. 60 px): si no hay hueco cercano, el equipo queda sin rótulo hasta seleccionarlo. La impresión rotula todo.
- [x] Imán en la vista de frente: dentro de la tarima o hasta 20 cm por encima, el equipo se pega a la cima.
- [x] Lo que se agrega (biblioteca, asistente, ficha, series) queda apoyado si cae sobre una tarima. Comprobado en el navegador.
- [x] Agrupar varios a la vez: lista con casillas en el panel «Elemento» (agrupar o quitar del grupo). No hay selección múltiple sobre el escenario.
- [x] Deshacer y rehacer (botones ↶ ↷, Ctrl+Z, Ctrl+Y, Ctrl+Mayús+Z), hasta 60 pasos; lo escrito seguido cuenta como un paso. El historial no sobrevive al recargar la página.
- [ ] Probar con mouse real y con un montaje real (huellas y medidas).
- [x] Hacer commit de todo el trabajo (2026-12-17).

## G. Control de calidad (2026-12-02)
- [x] Secuencias al azar en Edge (arrastres, deshacer, versiones, asistente, series, medir, área): ningún borrador quedó sin poder abrirse.
- [x] Corregido: con la rejilla activada el imán de la tarima no pegaba en el límite de su rango.
- [x] La medida de «Altavoces en serie» acepta cualquier decimal.

## H. Rediseño de la Planta 2D (2026-12-03)
- [x] Símbolos técnicos vistos desde arriba por familia de equipo, a color y en tinta al imprimir.
- [x] Número de canal sobre cada equipo, línea central y borde frontal marcado.
- [x] Al tocar sobre una tarima gana el equipo de encima.
- [x] La planta impresa o exportada usa símbolos en lugar de fotos del catálogo (las fotos propias desde arriba se respetan).
- [ ] Revisar con equipos reales qué símbolos conviene afinar (percusión menor, vientos, soportes).

## I. Integrada la Planta 2D desarrollada en ChatGPT (2026-12-03)
- [x] Zoom y desplazamiento, selección múltiple con alinear y distribuir, guías, cotas, cableado con patch, símbolos nuevos con página de muestra y hoja en planta con cajetín y escalas 1:50 / 1:100.
- [x] Corregido: agregar una cota ya no vuelve a mostrar las ocultas.
- [x] Corregido: botón «Cancelar cota» sin teclado.
- [x] Corregido: en pantallas angostas, botones «Editar <equipo>» y «Volver al escenario».
- [x] Corregido: con capas ocultas la planta lo dice y los anexos se titulan «del montaje completo».
- [x] Corregido: agrupar o quitar equipos no pierde de vista las fotos propias; la hoja respeta las fotos «desde arriba».
- Comprobado: 490 pruebas, PDF de 200 × 130 mm (carta 1:50) y 100 × 65 mm (A4 1:100), acciones al azar sin errores.
- [ ] Imprimir en papel y probar en un teléfono real.
- [x] ZIP y página en línea actualizados (el archivo único no incluye la muestra de símbolos; la página en línea no ofrece imprimir).
- [x] Barra compacta en celular: cabecera y herramientas en filas deslizables; el escenario pasó de 463 a 323 px (390 y 412 px de ancho) y de 567 a 375 px a 320. Escritorio sin cambios. Incluido en el ZIP y en la página en línea.

## J. Músico en los instrumentos que no lo tenían (2026-12-08)
- [x] De pie o sentado: percusión, juego de tres congas y bongó. Solo de pie: timbales y multipad (a 1,1 m quedaban a la altura de la cara sentado), con baquetas en los parches o pads.
- [x] Sentado detrás del tambor: caja vallenata y tambor alegre. El cajonero se sienta en el cajón, sin banco: la cadera baja hasta la tapa, las rodillas quedan por encima, los pies al frente y las manos en el borde alto de la tapa.
- [x] En las manos: trombón (boquilla en la boca, vara cerrada al público, izquierda en la campana y derecha en el travesaño), guacharaca cruzada frente al vientre con trinche, campana con baqueta y percusión menor (bloque y guache). El saxofón suelto usa la figura del saxofonista.
- [x] El asistente entiende percusionista, timbalero, bongosero, cajero, tamborero, cajonero, trombonista y guacharaquero (y sus femeninos).
- [x] Pruebas: cada instrumento nuevo en el catálogo 3D (sin cruces, manos ≤ 3 cm, boquilla en la boca) y en estaturas de 1,20 a 2,20 m. La holgura cuerpo–instrumento de la prueba de músicos usa el detector exacto del banco 3D: con un tubo en diagonal, las cajas alineadas marcaban choques que no existen.
- Siguen sin músico, a propósito: piezas sueltas de batería, platillos, soportes, micrófonos de instrumento y amplificación.
- [ ] Revisar con Mario cómo se ven guacharaca, cajón y percusión menor; son las poses más simplificadas.
- [x] Conjunto «Saxofonista»: el micrófono de pinza queda agarrado al borde de la campana del saxo alto, con el cuello de ganso sobre la boca (antes flotaba frente al abdomen). Prueba en tres giros: sobre la campana y sin cruces.

## K. Apariencia del músico, segunda parte (2026-12-08)
- [x] Silueta «mujer» con proporciones propias: hombros más estrechos, cintura marcada, cadera más ancha y piernas más finas. Los hombros quedan en el mismo punto, así que todas las poses de brazos sirven igual.
- [x] Prenda: pantalón, falda (toma el color del pantalón) o vestido (toma el de la camisa). De pie la falda va en campana hasta la rodilla y debajo se ve la pierna; sentada, la tela cubre los muslos. La pierna y el torso no entran en la falda, para que ninguna tapa interior se asome al dibujar.
- [x] Gafas (sí o no) y zapatos de una paleta fija de 8 colores (negro, grafito, café, miel, blanco, crema, dorado, rojo). Al abrir un plano se rechazan colores de zapatos fuera de la paleta.
- [x] 12 diseños listos: Vallenato, Jazz, Rock, Salsa, Gala y Casual, en hombre y en mujer. Elegir uno llena todos los campos; luego se cambia cualquiera y el selector pasa a «Personalizado». «Inicial» devuelve la figura de siempre. La tecla U recorre la inicial y los 12 diseños.
- [x] Botón «Aplicar a todos los músicos»: copia la apariencia del seleccionado a los demás instrumentos que admiten músico; Deshacer lo revierte.
- [x] Prueba física: cada diseño en los 24 instrumentos con músico y en cada postura posible da cero cruces con el instrumento, manos ≤ 3 cm y nada bajo el piso. Sin apariencia o con la inicial, la figura sigue idéntica.
- Capturas en `docs/revisiones/apariencia/` (público y 3/4 de los 12 diseños; inspector a 1440 y 390 px).

## L. Tres pasos: Armar, Conectar y Entregar (2026-12-14)
- [x] Cada bloque de `stage-plot.html` lleva `data-pasos`; `mostrarPaso()` cambia `body[data-paso]` y el CSS muestra lo de ese paso. El escenario se ve siempre. La dirección (`#conectar`, `#entregar`) recuerda el paso al recargar.
- [x] Armar: medidas, asistente, biblioteca, elemento, altavoces en serie, ficha de músico e inventario. Conectar: canales, consumo y circuito del elemento, y las listas técnicas. Entregar: revisión, notas, documento y versiones.
- [x] Medir, cotas, unidades, rótulos, fotos, capas y atajos pasan a «Más opciones». La apariencia del músico y las fotos propias quedan plegadas.
- [x] «Ir al equipo» de la revisión abre Conectar si el aviso es de canales, cables o circuitos, y Armar en los demás.

## M. Diagrama de secuencia (2026-12-14)
- [x] Sustituye la navegación del apartado L. Las flechas del diagrama enlazan a las herramientas en una sola página. «Ir al equipo» selecciona el elemento en el plano.
- [x] La revisión se actualiza al editar. Los enlaces anteriores a Conectar y Entregar llevan a canales y revisión.

## N. Guardado confiable (2026-12-17)
- [x] El vínculo con el plano de la cuenta (id y revisión) se guarda junto al borrador (`msound:stage-plot:nube`). Al recargar, «Guardar en mi cuenta» actualiza ese plano en vez de crear una copia.
- [x] «Nuevo plano», «Cargar ejemplo» y «Abrir plano» sueltan el vínculo solo si el plano se reemplazó; cancelar la confirmación lo conserva.
- [x] Si otra pestaña cambia el borrador, esta avisa antes de pisarlo y, al guardar, dice que reemplazó los cambios de la otra. El vínculo con la cuenta se sincroniza entre pestañas.
- [x] Rótulos, Rejilla y Fotos salen de «Más opciones» a la barra de la vista y funcionan en 3D, Frente y Planta 2D. En planta, sin rótulos solo el seleccionado lleva nombre y sin rejilla quedan contorno, frente y medidas totales. Se recuerdan en el navegador. La impresión de la planta sigue completa.
- [x] Levantamiento funcional interno en `docs/interno/levantamiento-stage-plot.md` (borrador, no va en la app).
- [x] Se quitó de la página el «Diagrama de secuencia» y el enlace «↑ Secuencia» (apartado M): el diagrama es documentación interna y vive en el levantamiento. Los enlaces viejos `#conectar` y `#entregar` siguen llevando a canales y revisión.
- Comprobado en el navegador: recarga → PUT al mismo plano con su revisión; cancelar/aceptar «Nuevo plano»; aviso entre dos pestañas. Pruebas en `stage-plot-nube.test.ts`.

## O. La página sigue el orden del trabajo (2026-12-19)
- [x] «Agregar equipos» reúne biblioteca, conjuntos, escenarios, pedido escrito, ficha de músico y altavoces en serie.
- [x] Después de los retardos van notas, revisión, guardado con versiones y documento (idioma, área, hoja, contenido y salida). No hay fases ni pasos numerados.
- [x] Los avisos de canales llevan a «Ir a los canales»; los demás conservan «Ir al equipo». «Continuar» lleva a guardar y no bloquea si quedan avisos.
- [x] En celular las medidas del montaje van antes del escenario, igual que en el computador.

## P. Zona de público y punto de escucha (2026-12-20)
Decisión de formato. Responsable: Mario (director). Motivo: el caso A (dúo en auditorio) no cabía en el Stage Plot porque solo admitía equipos sobre la tarima y medía el retardo entre cajas, sin un punto de escucha.

- [x] `publico` (opcional, 0 a 100 m; se activa con un interruptor y parte en 20 m): zona delante de la tarima, del mismo ancho, donde Y es negativa. Los ejes y el origen no cambian. Sin ese campo el plano termina en el borde frontal, como antes; por eso los planos existentes abren igual y la versión del formato sigue en 2.
- [x] `retardos.escucha` (opcional, X, Y y Z en metros): con ella el retardo sale de `alinearEnReceptor`, el mismo motor de las calculadoras. La tabla incluye la caja de referencia, que puede ser la que deba esperar. Sin ella se conserva la estimación entre cajas.
- [x] La zona y la escucha se ven en planta, 3D y hoja impresa. Las cotas y la medición llegan a la zona. El área de impresión sigue siendo solo de la tarima.
- [x] Al reducir la zona, los equipos y la escucha que quedan fuera pasan a su borde; se puede deshacer.
- Una versión anterior de la app no abre un plano con equipos en Y negativa o con escucha: lo rechaza con un mensaje.
- [x] Z se mide desde el piso de la tarima. Fuera de ella el piso es Z = −altura de la tarima (ver R).
- [ ] Retardo previo por caja (24,15 ms del caso A) y velocidad del sonido fija: solo en Calculadoras y Escenario guardado. En el Stage Plot la velocidad sale de la temperatura (343 m/s son 19,307 °C).
- [x] Los cables bajan al piso en el borde de la tarima y su longitud suma la diferencia de Z entre los equipos.
- El retardo usa la Z de la base de cada caja, no su centro acústico.
- La revisión automática compara la simetría del PA solo con las cajas que están hasta 3 m delante de la tarima (`adelantoPA`, valor provisional); las más lejanas cuentan como refuerzos. El riesgo de realimentación se busca en todas.
- Pruebas en `stage-plot-publico.test.ts`.

## Q. Diseño nuevo en pantalla (2026-12-20)
- [x] La página y las ventanas usan `tokens.css` y `sistema.css`. El orden y las funciones no cambian.
- [x] El dibujo 3D, de frente y en planta usa en pantalla los tonos y la letra de la app (`TONOS` y `letraDibujo`).
- [x] El documento conserva su paleta y su letra: los tres PDF de prueba salen iguales a los de antes.
- [x] Banco 3D, ficha del músico y muestra de símbolos también usan el diseño nuevo. La ficha lleva dentro sus letras y colores, porque se descarga suelta.
- [x] La muestra de símbolos se imprime sobre blanco, sin márgenes negros.

## R. Zona alrededor de la tarima (2026-12-20)
Decisión de formato. Responsable: Mario (director). Motivo: torres, PA, estructuras y generador suelen ir alrededor de la tarima, y el plano solo admitía la zona del frente.

- [x] `lados` (a cada lado) y `atras`, opcionales, de 0 a 50 m, con un interruptor aparte del de la zona de público. El origen y los ejes no cambian. La versión del formato sigue en 2.
- [x] `adelante` (0 a 50 m), en el mismo interruptor: subs, front fills o vallas sin encender la zona de público. Si están las dos, el plano llega hasta la mayor y la planta marca dónde termina el espacio de adelante. Pedido de Mario (2026-12-20).
- [x] Fuera de la tarima el piso es Z = −altura de la tarima. Al salir, un equipo apoyado baja; al entrar, sube. Una tarima auxiliar lleva su carga. Una Z puesta a mano se respeta si no queda bajo el piso.
- [x] Los planos guardados con cajas en la zona de público a Z 0 abren iguales; esas cajas bajan al piso cuando se mueven.
- [x] Al cambiar medidas, altura o zonas, lo que queda fuera pasa al borde y lo apoyado sigue apoyado (`redimensionar`).
- [x] Revisión: avisa si algo sale de la zona o si un equipo del piso se mete en la tarima. Lo que cuelga a 2 m o más sobre la tarima puede cruzar su borde (`ALTURA_COLGADO`, valor provisional).
- Una versión anterior de la app rechaza los planos con equipos en estas zonas.
- [x] Si una tarima pisa el borde y su carga quedaría bajo el piso del escenario, la tarima se apoya sobre el escenario y la carga sigue con ella (`nivelDeTarima`).
- [x] Revisión independiente: halló planos que no se podían volver a abrir (carga o grupo cruzando el borde, duplicar una tarima de afuera, decimales del borde) y la luz del piso tapada en 3D. Corregido; su prueba aleatoria se repitió sin planos inválidos y, sin zonas, sin diferencias con la versión anterior.
- [x] En pantalla: planta, 3D, frente, hoja, cable que baja al piso y ancho de celular.
- [x] Al cambiar la altura de la tarima, la escucha que está fuera de ella conserva su altura sobre el piso. Decisión de Mario (2026-12-20).
- [ ] Al reducir una zona, una tarima girada que toca el borde puede separarse de su carga. Ya ocurría al reducir la tarima.
- Pruebas en `stage-plot-alrededor.test.ts`.
