# Indicaciones para ChatGPT: desarrollar la Planta 2D

Uso: pega primero el bloque 0 y luego **un solo bloque** por conversación. Trabaja sobre una copia nueva de `msound-app`
(las copias anteriores, como `.revision-403`, están desactualizadas).

## 0. Contexto y reglas (siempre primero)

```text
Vas a desarrollar la Planta 2D de "Stage Plot Designer" (M-Sound). TypeScript sin framework, canvas 2D, HTML y CSS propios, pruebas con Vitest (hoy pasan 441). Interfaz en español de Colombia.

Archivos clave en app/: stage-plot-lienzo.ts (vista, rejilla, etiquetas, selección), stage-plot-planta.ts (símbolos vistos desde arriba), stage-plot.ts (interfaz y eventos), stage-plot-modelo.ts (Plano, validación estricta en leerPlano), stage-plot-movimiento.ts (arrastre, grupos, tarimas), stage-plot-idioma.ts (documento es/en), stage-plot.html y stage-plot.css.

Reglas:
1. Trabaja en una copia; antes de editar lee los archivos completos y dime tu plan.
2. La lógica nueva va en funciones puras con pruebas. No agregues dependencias sin preguntarme.
3. Los planos guardados antes deben seguir abriéndose: todo campo nuevo es opcional y se valida en leerPlano.
4. No rompas la impresión, el PNG, la "Hoja completa", deshacer/rehacer ni el documento en inglés.
5. No repitas ids en el HTML. No escribas caracteres de control dentro del código.
6. En cada entrega: corre npm run typecheck, npm run build:app y npm test; pruébalo en el navegador con el ejemplo a 1440 px y a 390 px; muéstrame capturas.
7. Al final lista archivos cambiados, qué probaste, qué NO probaste y qué podría fallar. No des por hecho lo que no verificaste.
```

## 1. Zoom y desplazamiento
```text
Agrega zoom y desplazamiento a la Planta 2D: rueda del mouse, pellizco, botones + − y "encuadrar", y arrastre del fondo para mover la vista. Los símbolos, etiquetas, medición, área de impresión y selección deben seguir cuadrando. El zoom no cambia el plano ni la exportación.
```

## 2. Selección múltiple y alineación
```text
Permite seleccionar varios equipos en la Planta 2D (Mayús + clic y rectángulo de selección; en táctil, un modo "Seleccionar varios"). Con la selección: mover juntos, agrupar, duplicar, eliminar, alinear (izquierda, centro, derecha, frente, fondo) y distribuir en partes iguales. Respeta bordes del escenario, grupos y tarimas con su carga.
```

## 3. Guías inteligentes y cotas
```text
Al arrastrar un equipo muestra guías cuando se alinea con otro o con la línea central, y la distancia a los bordes. Agrega cotas permanentes opcionales entre dos puntos, que se guarden en el plano y salgan al imprimir. Debe poder desactivarse.
```

## 4. Símbolos
```text
Mejora stage-plot-planta.ts. Dibuja símbolos propios y distinguibles para vientos, percusión menor, soportes, atril, DI, caja de escenario, in-ear y cada tipo de micrófono. Dibújalos tú con canvas: no copies iconos ni librerías de otros productos. Entrega una página de muestra con todos los tipos en pantalla y en tinta.
```

## 5. Cableado y stage box
```text
Agrega una capa "Cableado": cada entrada puede asignarse a una caja de escenario y se dibujan líneas ordenadas desde el equipo, con el número de canal. Incluye una tabla de patch por caja y longitud estimada de cable con un margen editable. La capa se puede ocultar. Primero propón el modelo de datos y espera mi aprobación.
```

## 6. Documento de impresión profesional
```text
Rediseña la hoja en planta: cajetín con nombre del montaje, fecha, versión y contacto escrito por el usuario; escala (1:50, 1:100 o ajustada), tamaño carta o A4 vertical y horizontal, leyenda de símbolos y numeración de equipos. Sin datos inventados.
```

## 7. Revisión crítica (sin programar)
```text
Revisa la Planta 2D como un técnico de sonido que la usa en tarima y en celular. Dame hallazgos priorizados (qué pasa, pasos para reproducir, gravedad, arreglo propuesto). Solo lo que hayas comprobado.
```

## Al devolver el trabajo
Trae a Claude Code la ruta de la copia y el informe final. Allí se revisa línea por línea, se integra sin pisar lo existente y se corren las pruebas.
