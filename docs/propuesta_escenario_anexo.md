# Anexo a la propuesta de escenario · Migración y comandos

**Estado:** para aprobación de Mario · **Fecha:** 30 de noviembre de 2026.

Este anexo completa la [propuesta de escenario](propuesta_escenario.md) sin modificarla. Agrega dos partes que faltaban: cómo migrar entre versiones y qué comandos se usarían. Todavía no hay código escrito.

## Hechos verificados

- La propuesta define el formato `msound-escenario` con la versión entera **1**. También dice que un archivo de una versión posterior se rechaza sin modificarlo y que una migración futura guardaría una copia nueva ([punto 5](propuesta_escenario.md)).
- `modeloCalculo` (`campo_directo_v1`) es independiente de la versión del archivo. Una cosa es cómo se escriben los datos y otra cómo se calculan.
- Los scripts actuales de [package.json](../package.json) son `test` (vitest run), `typecheck` (tsc --noEmit), `build:app` y `app`. `app` compila la interfaz y abre el [servidor local](../backend/servidor.ts) en `http://127.0.0.1:5173`. Ese servidor solo entrega la carpeta `app/`.
- Las pruebas están en `tests/unit/` y `tests/aceptacion/`. El caso de 10 m frente a 13,43 m ya tiene su prueba en [caso_10_13.test.ts](../tests/aceptacion/caso_10_13.test.ts).

## Propuesta 1 · Migración entre versiones

### Cuándo sube la versión

| Cambio | ¿Sube `version`? | Ejemplo |
|---|---|---|
| Se renombra, se mueve o se elimina un campo, o cambia su unidad o su significado | **Sí** | Pasar `paso` a `pasoX` y `pasoY` |
| Un campo opcional pasa a ser obligatorio | **Sí** | Exigir `temperaturaC` siempre |
| Se agrega un campo **opcional** que los lectores anteriores pueden ignorar | No | Una nota libre por receptor |
| Cambia una regla del cálculo pero no el archivo | No. Cambia `modeloCalculo`. | Agregar absorción del aire |

Regla práctica: si un archivo nuevo, leído con las reglas anteriores, podría dar cifras distintas sin avisar, hay que subir la versión.

### Cómo se migra

1. **Leer sin confiar.** Se lee el JSON y primero se comprueban solo `formato` y `version`.
2. **Decidir:**
   - Si es la versión actual, se valida y se abre.
   - Si es anterior, se aplica la cadena de migraciones, siempre de un paso: de 1 a 2, después de 2 a 3, etc. No hay atajos de 1 a 3. Así cada paso se escribe y se prueba una sola vez.
   - Si es posterior o desconocida, se muestra el mensaje «Este escenario es de la versión N; esta app lee hasta la M» y no se cambia nada.
3. **Cada paso es una función pura.** Recibe los datos de la versión _n_ y devuelve los de _n_ + 1. No toca el archivo ni la interfaz. Convierte unidades cuando haga falta (por ejemplo, de grados a rad). Si un dato nuevo es obligatorio y no se puede deducir, lo deja marcado como supuesto en `procedencia.supuestos` en vez de inventarlo.
4. **Validar al final.** El resultado de la cadena pasa por la misma validación que un archivo nuevo. Si falla, se informa el campo y se conserva lo que estaba abierto.
5. **No sobrescribir.** El original queda intacto. La app informa qué migró: «abierto desde la versión 1, se convirtió a la 2». Al guardar se descarga una copia con la versión nueva y un nombre sugerido distinto, por ejemplo con el sufijo `-v2`.
6. **Recalcular y avisar.** Si además cambió `modeloCalculo`, se recalcula con el modelo actual y se indica con cuál se obtuvieron las cifras nuevas.

### Qué guarda la app para poder migrar

- Una tabla en `backend/core/escenario_migracion.ts` con un paso por versión. En la versión 1 está vacía, porque no hay nada que migrar.
- Por cada versión que se publique, un archivo de ejemplo en `tests/fixtures/escenarios/` (por ejemplo `v1_caso_10_13.msound.json`) que **no se edita nunca**. Sirve para demostrar que los archivos viejos se siguen abriendo.

### Pruebas de migración (además de las del punto 7 de la propuesta)

| Prueba | Resultado esperado |
|---|---|
| Versión actual | Se abre sin pasar por ningún paso de migración. |
| Versión futura (por ejemplo 99) | Se rechaza con el mensaje de versión, sin cambiar nada. |
| `version` ausente, decimal, negativa o en texto | Error en el campo `version`. |
| Cadena completa | Cuando exista la versión 2, cada ejemplo de `tests/fixtures/escenarios/` se migra, se valida y da las mismas cifras que antes. Para el caso 10–13: +0,010 s en la caja A y las separaciones de R1 y R2. |
| Paso puro | La migración no modifica el objeto de entrada. |
| Ida y vuelta | Migrar, guardar y reabrir da el mismo escenario sin migrar de nuevo. |

## Propuesta 2 · Archivos nuevos (complemento)

Se suman a la tabla del punto 8 de la propuesta:

| Archivo nuevo | Responsabilidad |
|---|---|
| `backend/core/escenario_migracion.ts` | Tabla de pasos de versión y función que aplica la cadena. |
| `tests/unit/escenario_migracion.test.ts` | Las pruebas de la tabla anterior. |
| `tests/fixtures/escenarios/v1_caso_10_13.msound.json` | Ejemplo congelado de la versión 1. Puede ser el mismo contenido de `escenarios/10m-frente-a-13-43m.msound.json`. |

No se instala nada: TypeScript y Vitest ya están en el proyecto. No se cambia ningún archivo existente hasta que Mario apruebe la integración en las tres páginas.

## Propuesta 3 · Comandos

Todos se ejecutan en PowerShell, dentro de la carpeta `msound-app`. No hace falta internet.

| Para qué | Comando |
|---|---|
| Revisar tipos sin compilar | `npm run typecheck` |
| Correr solo las pruebas del escenario | `npx vitest run tests/unit/escenario.test.ts tests/unit/escenario_migracion.test.ts tests/aceptacion/escenario_ab.test.ts` |
| Correr todas las pruebas (verificar que no se dañó nada) | `npm test` |
| Abrir la app y probar guardar y abrir a mano | `npm run app` y entrar a `http://127.0.0.1:5173` |
| Detener el servidor | `Ctrl + C` en la misma ventana |

**Prueba manual sin conexión** (tras `npm run app`):

1. Desconectar internet.
2. En la calculadora de retardos, cargar el caso 10–13 y pulsar **Guardar escenario**. El navegador descarga el `.msound.json`.
3. Cerrar la pestaña, volver a entrar a `http://127.0.0.1:5173` y pulsar **Abrir escenario**. Elegir el archivo descargado.
4. Comprobar que aparecen +10 ms en la caja A y la separación de 10 ms en R2.
5. Abrir el ejemplo congelado de `tests/fixtures/escenarios/` cambiándole la versión a 99 en una copia. Comprobar que la app lo rechaza y no altera el escenario abierto.

## Orden sugerido

1. `backend/core/escenario.ts` y `backend/core/escenario_migracion.ts` (con la tabla vacía) con sus pruebas unitarias.
2. El ejemplo 10–13 y su prueba de aceptación de ida y vuelta.
3. Los controles **Guardar** y **Abrir** en `frontend/index.html`.
4. Polares, interferencias y arreglos, como indica la propuesta.

Cada paso termina con `npm run typecheck` y `npm test` sin fallos antes de seguir.
