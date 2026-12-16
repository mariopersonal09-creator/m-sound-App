# Caso de aceptación P4: el asistente reproduce sus cifras sin IA

Según el briefing, P4 se cierra cuando **las cifras de una comparación A/B se reproducen sin IA**.
Está cubierto por pruebas automáticas, por la página y por una herramienta de terminal. Todo con
geometría **inventada**.

## 1. Pruebas automáticas

```powershell
npx vitest run tests/aceptacion/caso_p4.test.ts tests/unit/asistente_ejecutor.test.ts tests/unit/asistente_analisis.test.ts tests/unit/asistente_interprete.test.ts tests/unit/asistente_verificacion.test.ts
```

| Caso | Resultado esperado |
|---|---|
| 10 m frente a 13,43 m, alinear en R1 | La caja A recibe +10 ms. R1 pasa de 10 ms a 0, con las llegadas simultáneas. R2 pasa de 0 a 10 ms y llega primero la caja B |
| Frente, centro y fondo, alinear en el centro | El refuerzo recibe 29,031 ms. Frente: 0 → 29,031 ms (más de 0,5 ms). Fondo: 29,130 → 0,098 ms |
| La pregunta del briefing escrita y la misma orden en el menú | Tabla, ajustes, análisis y texto **idénticos** |
| Aceptar, guardar, reabrir y verificar | «Coincide»; volver a alinear no suma el ajuste dos veces |
| B guardada alterada a mano (10,5 ms) | «No coincide», con la caja y las dos cifras |
| Sensibilidad a c ±1,2 m/s | ±0,102 ms en el retardo añadido (exacto: d/(c − 1,2) − d/c) |
| Latencia propia | «No se puede acotar», sin un número inventado |
| El núcleo no usa la red | Ningún archivo de `backend/core/` llama a `fetch`, `XMLHttpRequest` ni `WebSocket` |

## 2. Herramienta de terminal

```powershell
node scripts/reproducir_ab.mjs escenarios/10m-frente-a-13-43m.msound.json
```

Debe imprimir `R1 | 10,000 ms → 0,000 ms | empate`, `R2 | 0,000 ms → 10,000 ms | Caja B` y
«Verificación sin IA: Coincide».

## 3. En la interfaz, sin conexión

1. En `msound-app`, ejecuta:

   ```powershell
   npm run app
   ```

2. Desconecta internet y abre <http://127.0.0.1:5173/asistente.html>. Todavía no hay enlace
   desde la página principal.
3. **Abrir escenario…** con un escenario de retardos. El de 10 m frente a 13,43 m sirve. Para el
   caso de frente, centro y fondo, guarda primero la propuesta desde la página del escenario.
4. Escribe «¿Qué pasa al frente y al fondo si alineo las cajas en el centro?» y pulsa **Preguntar**.
   - Dice «Entendí: alinear en Centro».
   - La explicación empieza con «Para que las cajas lleguen a la vez a Centro, hay que añadir
     29,031 ms a Refuerzo».
5. Escoge lo mismo en el menú y pulsa **Calcular**: la tabla es la misma.
6. Prueba «alinea en el frente o en el fondo»: pide escoger en el menú porque hay dos receptores.
7. **Aceptar esta B** → **Verificar sin IA** → «Coincide». **Guardar escenario** descarga el archivo.
8. Cierra la pestaña, ábrela de nuevo, abre el archivo descargado y pulsa **Verificar sin IA**:
   sigue diciendo «Coincide».

Revisado en el navegador del panel con el escenario de frente, centro y fondo, la pregunta del
briefing, una pregunta ambigua, una frase fuera del conjunto, una cota negativa y en un ancho de
móvil (375 px) sin desplazamiento horizontal.

## Límites

- **Geometrías inventadas.** Faltan la latencia y las posiciones reales de las DBR12.
- **Solo cajas puntuales de retardo.**
- **No se clasifican ecos** (decisión D6).
