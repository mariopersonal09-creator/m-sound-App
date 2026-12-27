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

## S. Pórticos por medidas y equipos colgados (2026-12-22)
Pasos 01 y 02 de la guía de avance. Código en `stage-plot-portico.ts` y `stage-plot-colgado.ts`.

- [x] «Pórtico por medidas»: ancho exterior (de borde a borde), altura libre (hasta la cara inferior del travesaño), profundidad y alto del truss, torres, centro y giro. La vista previa se arrastra y no toca ni el plano ni el historial.
- [x] Se mueve, gira, copia, copia al lado opuesto y borra completo. Se edita con las mismas medidas y se puede separar en tres truss.
- [x] No se crea con medidas inválidas, sin espacio o con las torres en pisos distintos. Al moverlo sí puede quedar así: avisa en el momento y en la revisión.
- [x] Line arrays volados, beam, wash, PAR, blinder, luz, barra LED y pantalla LED se cuelgan de un truss tendido. Lo acompañan al mover, girar o cambiar la altura, y se sueltan al alejarlos. Las cabezas móviles y los PAR colgados quedan con la base arriba.
- [x] Con una estructura elegida, el equipo del catálogo va al sitio libre más cercano; si los demás dejaron huecos angostos pero todos caben, se reparten.
- [x] Al borrar o acortar la estructura, los equipos se conservan y la revisión lo avisa.
- [x] Formato: campos opcionales `estructura` y `colgadoDe`; la versión sigue en 3. Los planos anteriores no adquieren uniones al abrir.
- [x] Corregido: el dibujo del truss se salía hasta 14 mm de sus medidas y se metía en la pieza vecina. El marco de un line array tampoco contaba al colgarlo.
- [x] Corregido: `npm run dev` se cerraba al editar, por un fallo de TypeScript 7.0.2 con una línea de `stage-plot-humano.ts`.
- El imán (0,60 m) y el paso mínimo entre torres (0,50 m) son valores de uso, no normas. Nada de esto comprueba cargas, anclajes ni estabilidad.
- [ ] Los accesorios sin tipo propio (motores, eslingas, garras) no existen todavía en la biblioteca.
- [ ] En 3D hay que acertarle a un tubo para arrastrar el truss; entre los tubos se gira la cámara.
- Pruebas en `stage-plot-portico.test.ts` y `stage-plot-colgado.test.ts`.

## T. Sonido a los dos lados (2026-12-22)
Paso 03 de la guía de avance. Código en `stage-plot-pareja.ts`.

- [x] Dos line arrays pueden recordarse como los dos lados del PA. La unión nace con «Duplicar al lado opuesto», con los sistemas de PA de la biblioteca o al elegirla en «Line array del otro lado».
- [x] «Los cambios se aplican a»: los dos lados o solo este. Vale para montaje, cajas, altura, inclinación, medidas, ángulos y modelo. Es un solo paso al deshacer.
- [x] Cada lado conserva la altura de su borde superior y sigue enganchado a su estructura. Si las cajas o los ángulos no sirven en un lado, no cambia ninguno.
- [x] Si los lados tienen cajas distintas, el panel lo dice.
- [x] El inventario cuenta cajas y no arreglos, en pantalla, hoja e impresión, en español e inglés: «RCF HDL 6-A ×10 · 2 arreglos (6 + 4 cajas) · 2 marcos de colgar». Antes 6 + 4 salía en dos renglones sin el total.
- [x] Formato: campo opcional `parejaDe`, válido solo si es mutuo; la versión sigue en 3. Los planos anteriores no adquieren uniones al abrir.
- Los marcos se cuentan uno por arreglo volado; no se nombra una referencia de fabricante. Los herrajes y la base de un arreglo apilado no se cuentan.
- La posición, el giro, el nombre y la mezcla son de cada lado. Los subgraves y las cajas sueltas no se unen por lados.
- Pruebas en `stage-plot-pareja.test.ts`.

## U. Pantalla por módulos y luces (2026-12-22)
Paso 04 de la guía de avance. Código en `stage-plot-modulos.ts` y `stage-plot-sitio.ts`.

- [x] Una pantalla LED se arma con columnas, filas y la medida del módulo. El ancho y el alto salen de ahí; el fondo se escribe aparte. Las del catálogo nacen de 8 × 3 módulos genéricos de 0,50 × 0,50 m o, en una estructura, con las columnas que quepan.
- [x] Las pantallas de planos anteriores abren iguales. «Armar por módulos» propone la cantidad más parecida y «Usar medidas libres» lo revierte.
- [x] El inventario cuenta módulos, también en la hoja y la impresión, en español e inglés.
- [x] Colgada, si no cabe no cambia y dice cuánto falta y dónde. Suelta, cambia y avisa con qué equipo se cruza, por qué lado y cuánto, o por dónde se sale.
- [x] «Luces como esta en la estructura» agrega o quita copias y las reparte. Las copias no llevan canales.
- [x] «Repartir solo las luces» usa los tramos que dejan libres la pantalla y el PA, sin moverlos.
- [x] La revisión avisa si dos luces de la misma estructura se tocan y ofrece repartirlas. Solo mira las que están unidas a una estructura.
- [x] Formato: campo opcional `pantalla`; la versión sigue en 3.
- El límite de 400 módulos por pantalla es de dibujo. El espacio mínimo de 5 cm entre luces es un valor de uso, no una norma.
- No calcula peso, resolución ni consumo, ni el giro de las cabezas móviles.
- Pruebas en `stage-plot-modulos.test.ts`.

## V. Presentación al cliente (2026-12-22)
Paso 05 de la guía de avance. Código en `stage-plot-camaras.ts` y `stage-plot-presentacion.ts`.

- [x] Botones Público, Lateral y Detalle sobre el escenario. Mientras no se guarde otra, muestran una vista sugerida. «Guardar vista en…» conserva la actual y «Volver a la sugerida» la quita.
- [x] Las cámaras van dentro del plano: viajan con cada versión, archivo y copia en la cuenta, y admiten Deshacer.
- [x] «Acercar a la selección» encuadra un equipo o su grupo. Orbitar y acercar siguen funcionando desde ahí.
- [x] «Presentación para el cliente», en la sección del documento: una o dos opciones, una página por cámara, PDF y PNG, en español e inglés.
- [x] Con dos opciones, las dos usan una sola cámara que las abarca. El ángulo sale de la primera opción que lo tenga guardado.
- [x] Sin rejilla, rótulos, zonas de trabajo, cables, retardos, canales, consumos ni notas. Las capas ocultas siguen ocultas.
- [x] Cada imagen lleva opción, nombre de la versión, número de revisión, estado y fecha en que se guardó. El plano sin guardar lo dice.
- [x] Las versiones guardadas antes reciben su número de revisión según la fecha.
- [x] Formato: campo opcional `camaras`; la versión sigue en 3.
- Si se elimina la versión con el número más alto, la siguiente que se guarde repite ese número. La fecha las distingue.
- Las imágenes salen en el papel elegido en «Hoja en planta» (A4 o carta).
- Una cámara puede quedar tapada por un equipo cercano: hay que girarla antes de guardarla.
- Pruebas en `stage-plot-camaras.test.ts`.

## W. Guía técnica y cargue (2026-12-22)
Paso 06 de la guía de avance. Código en `stage-plot-guia.ts` y `stage-plot-elevacion.ts`.

- [x] Botón «Guía técnica y cargue» en la sección del documento. Abre con el plano actual y permite elegir una versión guardada.
- [x] Planta con cotas automáticas: tarima, distancia del centro a cada PA y largo de los truss. Conserva las cotas propias y no modifica el plano.
- [x] Elevación de frente y lateral a escala normalizada (1:50, 1:75, 1:100…), con alturas desde el piso del lugar.
- [x] Tabla de ubicación: X desde el centro, Y desde el frente, base, altura, giro y huella.
- [x] Lista de cargue con casillas de salida y regreso. Cuenta cajas de line array, módulos LED, micrófonos de los canales, cables del patch y respaldos del rider. También sale en CSV.
- [x] Pendientes por confirmar: avisos altos y medios del plano, modelos, consumos, canales, patch, rigging y datos de la hoja.
- [x] Cada página lleva revisión, estado y fecha. Un plano sin guardar lo dice e incluye la hora. Indica qué cantidades cambian frente a la revisión anterior.
- La guía incluye todos los equipos aunque haya capas ocultas o un área de impresión.
- La planta sale a escala ajustada; para medir con escalímetro están las elevaciones, impresas al 100 %.
- La lista solo incluye lo que hay en el plano. El truss se cuenta por piezas dibujadas, no por tramos comerciales.
- En inglés, los avisos del plano se resumen en un número: sus frases solo existen en español.
- Pruebas en `stage-plot-guia.test.ts`.

## X. Ensayo con un evento (2026-12-22)

Recorrido completo en la portátil, sin red y con los controles de la interfaz: abrir A, construir B, guardar, comparar, aprobar y sacar presentación, guía y CSV. No hubo pedidos a la red y el plano se recuperó igual al reabrir.

- [x] «Duplicar al lado opuesto» en un equipo colgado sin estructura enfrente copia su estructura con todo lo que cuelga. Antes solo daba un error.
- [x] El PA completo en un solo lado es ahora un aviso medio (antes bajo) y aparece en los pendientes. También cubre una sola caja corrida hacia un costado. Conserva el control `pa-asimetrico`.
- [x] La ubicación de equipos añade el grupo cuando dos estructuras repiten nombres, como «Torre izq. (Pórtico)».
- [x] Los pendientes preguntan qué sostiene las pantallas y luces que no cuelgan de nada en el plano.
- [x] La planta aclara que Z se mide desde la tarima; la tabla de ubicación mide desde el piso.
- El conjunto copiado se llama «Pórtico · copia 1»; se puede renombrar.
- La cámara Detalle encuadra a los músicos y casi no muestra la diferencia de PA entre A y B.
- Pendiente: impresión en papel y lectura de otra persona, con la hoja 4 de `Entregables/Ensayo con un evento/`.

## Y. Estructura del rostro (2026-12-24)
Código en `stage-plot-cabeza.ts` y `stage-plot-gl-malla.ts`. Solo cambia el dibujo realista.

- [x] El rabillo del ojo, el pómulo y el final de la ceja retroceden de 3 a 4,5 mm: la cara ya no parece una máscara plana.
- [x] El borde de la mandíbula llega al mentón en una sola curva y sin costura en el centro.
- [x] El ángulo entre el mentón y el cuello es más abierto.
- [x] El cráneo mide unos 3 mm menos de fondo y la sien perdió el hoyuelo.
- [x] El borde delantero de la oreja se hunde en la sien.
- [x] En la mujer, el reborde de las cejas y el mentón son más suaves.
- La raíz de la nariz se probó con 4,7 mm de hondo y se descartó: su sombra unía las cejas.
- El modo clásico conserva su propia geometría.
- Pruebas en `stage-plot-cabello.test.ts` («Profundidad del rostro»).

## Z. Rostros según las referencias de Mario (2026-12-24)
Código en `stage-plot-cabeza.ts`, `stage-plot-cabeza-pintura.ts`, `stage-plot-cabello.ts`, `stage-plot-gl-malla.ts` y `stage-plot-gl-shaders.ts`.

- [x] Ojos más grandes, con iris tocado por el párpado, pestañas más marcadas y cuenca con profundidad.
- [x] Nariz más fina, entrecejo sin sombra y cejas casi rectas.
- [x] Quijada y mentón más angostos, con mejilla recogida bajo el pómulo.
- [x] Oreja esculpida con hélix, concha, trago y lóbulo.
- [x] Mujer: nacimiento del pelo redondeado y mechones sueltos en el pelo largo, recogido y cola alta.
- [x] Luz más suave en la piel, con menos rojo en la penumbra y rebote bajo la nariz y el mentón.
- El modo clásico conserva su propia geometría.

## AA. Proporciones del rostro (2026-12-24)
Código en `stage-plot-cabeza.ts` y `stage-plot-cabeza-pintura.ts`. Solo cambia el dibujo realista.

- [x] Nariz unos 4 mm más corta en el hombre y 7 en la mujer; parte baja del rostro unos 10 y 8 mm más larga.
- [x] La punta baja, el dorso se define y las aletas se abren un poco: de frente ya no se ve tanto la base.
- [x] La mujer tiene cabeza propia: pómulos más angostos, boca más alta, mentón más corto y cejas casi a nivel.
- [x] Ojos un poco más separados en los dos.
- [x] La quijada llega al mentón sin escalón.
- [x] Las pruebas cambian los «tercios iguales» por la proporción medida en jóvenes de Cali.
- La nariz sigue más angosta que el promedio del estudio, por estilo.
- El cabello no cambió y el modo clásico conserva su propia geometría.

## AB. Cabello por mechones grandes (2026-12-24)
Código en `stage-plot-cabello.ts` y `stage-plot-cabeza.ts`. Solo cambia el dibujo realista; los rostros no se tocaron.

- [x] Corto y ondulado: raya sobre la ceja, un lado largo que cruza la frente y otro corto.
- [x] Largo: raya casi al centro, caída detrás de la oreja y melena en mechones.
- [x] Recogido: raya de lado, volumen y moño enrollado. Cola alta: mechones hasta la punta.
- [x] Rizado: rizos grandes sobre los pequeños.
- [x] Mechones de la sien con cuerpo, sin esquinas.
- La figura con pelo corto conserva su altura.
- Rapado, gorros y modo clásico no cambian.

## AC. Afro, trenzas y rizos definidos (2026-12-24)
Tres peinados nuevos en «Apariencia del músico». Los anteriores no cambian.

- [x] Afro: silueta redonda y porosa, con rizos cerrados.
- [x] Trenzas pegadas: once, de la frente a la nuca, con cuero cabelludo a la vista y puntas sueltas.
- [x] Rizos definidos: tirabuzones por capas, cortos adelante.
- [x] Con gorra o sombrero asoman las puntas de las trenzas, los tirabuzones y el afro por detrás.
- El modo clásico los muestra simplificados: las trenzas se ven como pelo corto con vetas.
- Un plano que use estos peinados no abre en una versión anterior de la app.

## AD. Nariz romana, rasgos para elegir y quijada (2026-12-24)
- [x] La nariz es una sola superficie: puente recto desde la frente, punta definida, aletas recogidas y sombras difuminadas.
- [x] Mejilla recta del pómulo al mentón; quijada y mentón más finos, sobre todo en la mujer.
- [x] En «Apariencia del músico»: nariz (romana, fina, ancha, aguileña, respingada), labios (medios, finos, gruesos) y ojos (almendrados, redondos, rasgados, caídos).
- La nariz y la quijada cambian también en los músicos de planos ya guardados. Los labios medios y los ojos almendrados conservan su forma; la boca femenina es un poco más angosta.
- El modo clásico muestra los rasgos simplificados.
- Un plano que use estos rasgos no abre en una versión anterior de la app.

## AE. Rostros esculpidos (2026-12-24)
- [x] La cara ya no sale de fórmulas: son dos cabezas esculpidas en Blender, hombre y mujer, con párpados, aletas, labios y quijada reales.
- [x] Base: «Human Base Meshes» de Blender Studio (Dan Ulrich, CC0), ajustada a las láminas de Mario. Los scripts están en `scripts/rostro/`.
- [x] Las opciones de nariz, labios, ojos y rostro, y los gestos, deforman esa escultura.
- [x] Sin bolsas bajo los ojos ni reflejos en las narinas; sombras de nariz y quijada difuminadas.
- La cara cambia en los músicos de planos ya guardados. Los peinados, los campos del plano y el modo clásico no cambian.
- Las pruebas de proporciones se ajustaron a la cara nueva: nariz más fina que la distancia entre lagrimales y algo más saliente.

## AF. Rostros afinados con referencias de Pinterest (2026-12-24)
- [x] Las cinco narices se distinguen de perfil: romana recta, fina, ancha corta, aguileña con caballete y respingada con la punta arriba.
- [x] Paredes de la nariz definidas y surco suave junto a las aletas.
- [x] Mirada más serena: ojos menos abiertos, iris más pequeño, párpado y pliegue más marcados.
- [x] Cejas más bajas y con más cuerpo; pómulo y mejilla definidos.
- La cara cambia en los músicos de planos ya guardados. Los peinados y los campos del plano no cambian.
- La prueba de la cara base usa la nueva abertura de los ojos. Las demás medidas no se aflojaron.

## AG. Cabeza propia para la mujer (2026-12-24)
- [x] Frente más vertical y redonda; arco de la ceja y entrecejo sin saliente.
- [x] Quijada en óvalo, mentón pequeño y redondo, mejilla sin hueco.
- [x] Cuello más delgado, que sigue llenando la camisa en la base.
- [x] La malla de la cabeza del hombre es idéntica a la anterior en 176 combinaciones de rostro, cabello y gesto.
- La cara cambia en las mujeres de planos ya guardados. Los campos del plano no cambian.
- Prueba nueva: diferencias de frente, quijada, mentón y cuello entre mujer y hombre.
- Prueba ajustada: el borde de la quijada de la mujer puede subir en V desde 30 mm del centro (antes desde 35 mm), porque su mentón es más angosto. El hombre conserva el límite.
- Guiones: `scripts/rostro/esculpe.py` (paso 5) y `scripts/rostro/datos.py` (cuello).

## AH. Labios y gestos (2026-12-24)
- [x] Labios con volumen: centro y dos lados arriba, dos almohadillas abajo y hoyuelo en la comisura.
- [x] Al sonreír sube la mejilla, se entrecierra el párpado de abajo y se marca el surco junto a la boca.
- [x] Al cantar baja la mandíbula, la mejilla se estira y el pómulo queda más marcado.
- [x] Sin la rayita vertical bajo la comisura ni el escalón al lado del mentón; ambos venían de antes.
- Son gestos fijos según el músico y la expresión elegida. No hay animación.
- La cara cambia en los músicos de planos ya guardados. Los campos del plano no cambian.
- Prueba nueva: volumen de la comisura y movimiento de mejilla, párpado y mandíbula, en hombre y mujer.
- Prueba ajustada: la distancia del labio de arriba a la nariz se mide con el borde real del labio, no con una suma aproximada. El límite de 4 mm es el mismo.

## AI. Piel por zonas (2026-12-24)
- [x] Sin manchas oscuras en la mejilla ni tras la quijada: la luz se promedia en un tramo mayor en esa zona. La forma no cambia.
- [x] Frente más dorada, mejilla y centro más rosados, quijada más fría (más en el hombre).
- El color de la piel cambia en los músicos de planos ya guardados.
- Prueba nueva: diferencia de color entre frente, mejilla y quijada, y giro de la luz menor de 3° entre puntos vecinos de la mejilla.

## AJ. Orejas (2026-12-24)
- [x] Concha más pequeña, pliegue interior en Y, trago y lóbulo lleno. Antes era un anillo con un disco oscuro.
- [x] Cerrado el agujerito del centro y suavizado el borde dentado.
- El tamaño y la posición de la oreja no cambian.
- Prueba nueva: centro cerrado y relieve de pliegue, surco y borde, en hombre y mujer.

## AK. Quijada y cuello (2026-12-24)
- Auditoría: el largo era normal (47 mm del mentón a la camisa); el cuello era muy delgado y por eso se veía largo.
- [x] Ancho en la base: mujer de 87 a 97 mm, hombre de 106 a 114 mm.
- [x] Borde de la camisa levantado 1 cm, que rodea el cuello. La piel no asoma por delante de la tela.
- [x] Sin el corte junto al mentón de la mujer ni las manchas bajo la quijada del hombre.
- El rostro del hombre no cambia (menos de 0,1 mm). En la mujer solo cambia el ángulo trasero de la quijada, hasta 2,2 mm.
- Prueba nueva: ancho del cuello, pliegues por detrás y piel por dentro de la camisa, en hombre y mujer.
- Prueba ajustada: el salto entre puntos del cuello bajo la oreja pasa de 1,3 a 1,4 mm, porque el cuello es más ancho.
- Guion: `scripts/rostro/datos.py`. Camisa: `frontend/stage-plot-humano.ts`.

## AL. Hombros y mangas (2026-12-24)
- [x] Los hombros caen desde el cuello: quedan 38 mm por debajo del borde de la camisa (antes 16 mm).
- [x] Manga más delgada: radio en el hombro de 75 a 65 mm (hombre) y 60 mm (mujer). El codo ya no se ve más ancho que el brazo.
- [x] Sin el destello blanco de la correa del acordeón: el cuero es más mate (también en guitarra y bajo).
- El rostro, las manos y la posición de los brazos no cambian.
- Prueba nueva: caída del hombro y ancho del codo, en hombre y mujer.
- Prueba ajustada: el espacio registrado de 12 músicos en `catalogo3d.test.ts` baja entre 0,2 y 2,2 cm de ancho. En la guacharaca también baja 0,4 cm de fondo.
- Código: `frontend/stage-plot-humano.ts` y `frontend/stage-plot-gl-malla.ts`.

## AM. Escenario estirado al cambiar el tamaño de la ventana (2026-12-24)

- Causa: el navegador estiraba la imagen anterior hasta que llegaba la del tamaño nuevo.
- [x] La imagen anterior conserva su proporción (`object-fit: contain`) en el escenario y en el detalle del instrumento.
- [x] Prueba nueva: `tests/unit/stage-plot-proporcion-lienzo.test.ts`.
- Cuerpo completo medido en un músico de 1,75 m: 7,6 cabezas de alto, codo a 1,10 m, hombros de 49 cm (hombre) y 45 cm (mujer). No se cambió.

## AN. Orquesta, manos y niveles de detalle (2026-12-25)

- [x] Manos espejadas corregidas en 13 de 24 tipos; las baquetas salen hacia el golpe.
- [x] Siete instrumentos nuevos con músico: violín, viola, violonchelo, contrabajo, guitarra clásica, clarinete y flauta. Conjunto y escenario «Cuarteto de cuerdas».
- [x] Teclado sentado, con banqueta y pedal. Congas, percusión y bongó bajan con el músico sentado.
- [x] Trípodes con patas redondas.
- [x] Niveles de detalle por tamaño en pantalla y descarte de lo que queda fuera de cámara.
- [x] Pantalones de Jazz y Rock y falda de Vallenato más claros. El reparto evita camisas que se confunden con la madera.
- [ ] Primera carga: preparar los modelos en segundo plano.
- [ ] Piernas del tecladista sentado: quedan en sombra.
- Pruebas: 2.299 en verde. Informe en `Revisiones/Auditoría músicos 3D 2026-12-25/INFORME.md`.
- Código: `stage-plot-orquesta.ts`, `stage-plot-luteria.ts`, `stage-plot-gl-niveles.ts`, `stage-plot-gl.ts`, `stage-plot-equipo.ts`, `stage-plot-poses.ts`, `stage-plot-reparto.ts`.

## Músicos 3D: personas modeladas (25 de diciembre de 2026)

- [x] Los 31 tipos con músico usan personas modeladas, en la app y en la versión portátil.
- [x] Pandereta y maracas en lugar de los dos bloques de percusión menor.
- [x] Correa plana del saxofón, chaleco abotonado, visera, hebillas, ojos, gesto y telas corregidos.
- [x] El reparto automático evita camisas que se confunden con el instrumento.
- [x] Codos de viola y flauta a 34 cm o menos del centro del pecho (33,7 y 32,8), sin cruces con 12 vestuarios y nueve estaturas en la viola. Una prueba los vigila en hombre y mujer.
- [x] 2.352 pruebas pasan.
- [x] Las yemas se apoyan en la superficie del instrumento: de 19 en el aire y 104 hundidas a 1 y 0, de 310.
- [x] Fisonomía propia por persona; la ropa ya no cambia la cara. Coronilla del cabello largo sin parche.
- [ ] Gestos más vivos.
- [ ] Postura en la tarjeta gráfica, instancias y animación.
- [ ] Llevar los músicos nuevos al banco 3D y a la ficha portátiles.
