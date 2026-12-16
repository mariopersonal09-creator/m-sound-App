# Indicaciones para ChatGPT: siguiente tramo del Stage Plot (3D, músicos y rider)

Uso: pega primero el bloque 0 y luego **un solo bloque** por conversación, en el orden sugerido. Al terminar cada uno, trae a Claude Code la ruta y el informe para revisarlo con el banco 3D antes de seguir.

Orden sugerido: 1 → 2 → 3 → 4 → 5 → 6. El 7 se puede pedir en cualquier momento.

## 0. Contexto y reglas (siempre primero)

```text
Vas a seguir desarrollando "Stage Plot Designer" de M-Sound en la carpeta msound-app-diseno. TypeScript sin framework, canvas 2D y un motor 3D propio (pintor por profundidad en stage-plot-3d.ts), pruebas con Vitest (hoy pasan 555). Interfaz en español de Colombia.

Archivos clave en app/:
- stage-plot-modelo.ts: Plano, Elemento, tipos, validación estricta en leerPlano, planoDemostracion3d.
- stage-plot-equipo.ts: modelos 3D de cada equipo (equipo(), montajeMusico(), truss(), luminaria()).
- stage-plot-humano.ts y stage-plot-poses.ts: figura del músico y sus poses.
- stage-plot-espacio.ts: cámara (crearCamara, dibujar3d, Vista3d).
- stage-plot-planta.ts: símbolos 2D. stage-plot.ts: interfaz.
- banco3d.html / banco3d.ts / banco3d-analisis.ts: banco de pruebas 3D (lee docs/banco3d.md).

Convenciones: y = 0 es el frente (público); x crece hacia la DER. vista desde el público; z hacia arriba. Con giro 0 el equipo mira al público (−y). giroZ gira en sentido antihorario. Medidas en metros.

Banco 3D: abre http://localhost:5199/banco3d.html con "node scripts/servidor.mjs" (PORT=5199). Desde la consola o Playwright:
  window.banco.cargar(plano) · window.banco.vista("tres-cuartos-der" | {az, el, zoom}) · window.banco.capas({cajas:true}) · window.banco.informe()
El informe da cruces entre equipos, cruces cuerpo-instrumento, distancia mano→contacto (bien si ≤ 3 cm) y equipos bajo el piso o fuera de la tarima. document.body.dataset.listo indica que terminó de dibujar.

Reglas:
1. Antes de editar, lee completos los archivos que vas a tocar y dime tu plan en pocas líneas.
2. Lógica nueva en funciones puras con pruebas. No agregues dependencias sin preguntarme.
3. Los planos guardados antes deben seguir abriéndose: todo campo nuevo es opcional y se valida en leerPlano.
4. No rompas la impresión, el PNG, la hoja completa, deshacer/rehacer, el documento en inglés ni el banco 3D.
5. Nunca corras "npm run golden" ni "npm run extraer".
6. En cada entrega: npm run typecheck, npm run build:app y npx vitest run --testTimeout 60000. Revisa el ejemplo 3D en el banco: 0 cruces y 0 avisos, salvo los que expliques. Muéstrame capturas en 3/4 der., público y arriba.
7. Al final lista archivos cambiados, qué probaste, qué NO probaste y qué podría fallar. No des por hecho lo que no verificaste.
```

## 1. Prueba del catálogo completo con el banco

```text
Crea tests/unit/catalogo3d.test.ts que use analizarPlano (frontend/banco3d-analisis.ts) sobre TODOS los tipos de equipo, uno por plano, en giros 0, 90 y −135, con músico y sin músico cuando el tipo lo admita (posturaDeMusico), y con cada postura permitida. Para cada caso comprueba:
- nada baja del piso más de 5 mm;
- las medidas reales (informe.elementos[i].medidas) no se pasan más de 10 % de ancho, fondo y alto del elemento;
- sin cruces cuerpo-instrumento (informe.internos vacío);
- cada mano a ≤ 3 cm de su contacto.
Si un tipo falla, NO relajes la prueba: corrige el modelo o déjalo en una lista "conocidos" con el motivo y la medida, y dímelo. Entrega la tabla de resultados por tipo.
```

## 2. Saxofonista y batería electrónica con contactos

```text
El saxofonista no expone contactos al banco 3D y la batería electrónica (bateriaMalla) no admite músico.
1. Haz que el saxofonista use el mismo montaje que los demás (montajeMusico con cuerpo, manos, instrumento, manosCentro, contactos y boquilla). La boquilla debe quedar en la boca: expón el punto de la boca en la figura y prueba que boquilla↔boca ≤ 2 cm para saxo alto y tenor.
2. Permite músico sentado en bateriaMalla con su banco, baquetas sobre los pads y pie sobre el pedal del bombo.
3. Agrega estos casos a la prueba del catálogo.
Muéstrame en el banco el contacto de manos y boca con la capa Contactos activada.
```

## 3. Personalización de músicos

```text
TAREA: personalización de músicos (apariencia y diseños predeterminados).

Hoy la figura (frontend/stage-plot-humano.ts, figuraHumana) usa colores fijos: piel, camisa, pantalón y zapatos. El saxofonista usa su propia figura (frontend/stage-plot-saxofonista.ts). La pose y el montaje están en stage-plot-poses.ts y stage-plot-equipo.ts (montajeMusico). El interruptor Con músico / Sin músico ya funciona: no lo rompas.

1. Modelo de datos. Agrega un campo opcional "apariencia" dentro de elemento.musico (interfaz Musico en stage-plot-modelo.ts), validado en leerPlano con mensajes claros. Sin "apariencia", la figura se ve exactamente como hoy (prueba que equipo() da lo mismo que antes). Propón los campos antes de programar; como guía:
   - diseno: id de un diseño predeterminado (opcional);
   - silueta: "hombre" | "mujer";
   - piel: uno de 8 tonos de una paleta fija, de claro a oscuro;
   - cabello: estilo (corto, largo, recogido, rapado, afro) y color;
   - sombrero: ninguno, vueltiao, fedora, gorra, boina;
   - ropa: color de la parte de arriba, color de la parte de abajo, y pantalón o falda/vestido (solo para silueta mujer o si el usuario lo elige);
   - zapatos: color;
   - gafas: sí o no.
   Colores solo de paletas fijas (nada de texto libre en el archivo).

2. Diseños predeterminados (mínimo 6 de hombre y 6 de mujer), por ejemplo: Vallenato (sombrero vueltiao, camisa blanca), Jazz (fedora, saco oscuro), Rock (camiseta negra, jean), Salsa, Gala (traje o vestido largo), Casual. Las mujeres no son la figura del hombre con otro color: cambia proporciones (hombros, cadera, cintura), cabello y ropa. Elegir un diseño llena los campos; luego el usuario puede cambiar cualquiera.

3. Interfaz. En el inspector, cuando el instrumento está "Con músico", una sección "Apariencia": selector de diseño, muestras de color para piel y ropa (botones con nombre accesible, no solo color), selectores de cabello, sombrero y ropa. Botón "Aplicar a todos los músicos". Todo cambio entra en deshacer/rehacer y en el borrador. Debe verse bien a 390 px.

4. Planta 2D e impresión. Vista desde arriba, el sombrero y el cabello deben verse en la proyección del músico. En la hoja en grises todo sigue legible.

5. Reglas físicas. Ninguna variante (sombrero, cabello largo, falda, vestido, tacones, silueta mujer) puede cruzar el instrumento ni el asiento, ni bajar del piso, y las manos siguen a ≤ 3 cm de sus contactos. Agrega una prueba que, para CADA diseño predeterminado y CADA instrumento que admite músico (posturaDeMusico, con cada postura permitida), use analizarPlano de frontend/banco3d-analisis.ts y exija: informe.internos vacío, cada contacto ≤ 0,03 m y ningún aviso de piso. Si algo falla, corrige el modelo; no relajes la prueba.

6. Rendimiento. El modelo se guarda en caché por elemento (modeloLocal); comprueba que cambiar la apariencia redibuja y que mover un equipo con 10 músicos personalizados sigue fluido (mide el tiempo de un dibujo antes y después).

Entrega: capturas en el banco 3D de los 12 diseños (vista público y 3/4), la planta con músicos personalizados, la hoja en grises y el inspector a 1440 y 390 px. Lista qué probaste y qué NO.
```

## 4. Rótulos 3D sin encimarse

```text
En la vista 3D los rótulos se tapan entre sí cuando hay muchos equipos (pruébalo con el ejemplo 3D desde el fondo y en 3/4). Implementa una colocación de rótulos en pantalla:
- cada rótulo prueba varias posiciones alrededor de su equipo (arriba, derecha, izquierda, abajo) y toma la primera libre;
- si no cabe, se acorta ("Roland TD-17…") y, como último recurso, se oculta y queda un número con una lista al pie;
- una línea fina une el rótulo desplazado con su equipo;
- el equipo seleccionado siempre muestra su rótulo completo.
La función de colocación debe ser pura (recibe cajas en píxeles, devuelve posiciones) y tener pruebas. Muéstrame antes y después en 1600×960 y en 390 px de ancho.
```

## 5. Pórtico de truss y colgado de luces

```text
Agrega una herramienta "Pórtico": el usuario da el ancho, la altura libre y la profundidad, y se crean dos torres y un truss superior apoyado sobre ellas, agrupados. Reglas:
- el truss superior cubre las torres de borde a borde y apoya encima (sin cruzarse);
- las luces (beam, wash, par, barra LED) se pueden "colgar" del truss: al soltarlas cerca, su parte de arriba queda pegada a la cara inferior del truss y se mueven con él;
- la pantalla LED se arma en módulos de 0,50 × 0,50 m (o el tamaño que elija el usuario) y avisa si no cabe entre las torres o si choca con las luces.
Guarda el colgado como campo opcional. Comprueba con el banco: 0 cruces en el pórtico armado.
```

## 6. Rider PDF completo desde la app

```text
Hoy el rider de un evento se arma a mano. Agrega "Exportar rider" que genere, en una sola impresión:
1. Portada: nombre del montaje o del artista, fecha, lugar y contacto que escriba el usuario (nada inventado), con una vista 3D de fondo.
2. Planta a escala con leyenda.
3. Lista de canales y salidas.
4. Vista 3D desde el público y vista 3D en diagonal (3/4), cada una con su leyenda debajo y sin recortar equipos ni rótulos.
Carta o A4, vertical u horizontal. Usa crearCamara/dibujar3d con vistas fijas (las mismas del banco) para que la imagen sea repetible. Muéstrame el PDF con el ejemplo 3D y con un plano de 3 equipos.
```

## 7. Revisión crítica (sin programar)

```text
Revisa el Stage Plot como un técnico de sonido que arma un evento con él, en computador y en celular. Usa el banco 3D para revisar el ejemplo y un plano tuyo con todos los tipos. Dame hallazgos priorizados (qué pasa, pasos para reproducir, gravedad, arreglo propuesto). Solo lo que hayas comprobado.
```
