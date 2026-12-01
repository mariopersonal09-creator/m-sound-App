# Caso de aceptación de la Etapa 5A: escenario guardado

La etapa se cierra cuando un escenario guardado se abre y reproduce sus cifras A/B con el motor,
sin IA, y las mismas cifras salen después de guardar y volver a abrir.

## 1. Pruebas automáticas

```powershell
npx vitest run tests/unit/escenario.test.ts tests/unit/escenario_migracion.test.ts tests/aceptacion/escenario_ab.test.ts tests/aceptacion/escenario_espectral.test.ts
```

| Caso | Resultado esperado |
|---|---|
| Ejemplo congelado de la versión 1 | Se abre sin errores y sin migración; escribirlo y leerlo da lo mismo |
| Versión 99 | Se rechaza sin cambiar nada |
| IDs repetidos, referencias que no existen, retardos negativos, c que no coincide con la temperatura | Un error por campo, con su ruta |
| 10 m frente a 13,43 m desde el archivo | La caja A tiene +10 ms en B; R1 pasa de 10 ms a 0 (empate); R2 pasa de 0 a 10 ms y llega primero la caja B |
| Alinear A en R1 con el motor | Se regenera la B guardada con una diferencia menor de 10⁻¹² s |
| Frente, centro y fondo alineando en el centro | La caja de refuerzo recibe 29,031 ms; en el fondo quedan 0,098 ms |
| P2 desde el archivo | En fase: +6,02 dB (coherente) y +3,01 dB (incoherente). Con 1 ms: mínimo en 500 Hz |
| P3 desde el archivo | P90−P10 de 11,9 dB (recta) frente a 6,1 dB (J), con un mínimo mayor en la J |
| Arreglo con perfil comercial incluido (inventado) | Toma del perfil la geometría, el nivel, la escala y la latencia, y suma los retardos del archivo |

## 2. Prueba en la interfaz, sin conexión

1. En `msound-app`, ejecuta:

   ```powershell
   npm run app
   ```

2. Desconecta internet. Deja la ventana del servidor abierta.
3. Abre <http://127.0.0.1:5173/escenario.html>. Todavía no hay enlace desde la página principal.
4. Pulsa **Abrir escenario…** y elige `msound-app/escenarios/10m-frente-a-13-43m.msound.json`.
   - En «Reproducir A/B» debe decir: «En B, Caja A tiene 10,000 ms más de retardo que en A».
   - R1: separación de 10,000 ms → 0,000 ms, «Empate».
   - R2: 0,000 ms → 10,000 ms, primero la caja B.
5. En «Proponer B», elige R1 y pulsa **Proponer B**: la propuesta coincide con la B guardada.
   Si eliges R2, dice que no hace falta retardo, porque R2 está a la misma distancia de las dos cajas.
6. Pulsa **Aceptar esta B** y luego **Guardar escenario**: el navegador descarga `caso-10-13.msound.json`.
7. Cierra la pestaña, vuelve a abrir la página y abre el archivo descargado: las cifras son las mismas.
8. Abre una copia del archivo con `"version": 99`. La página dice que es de la versión 99, que lee
   hasta la 1, y conserva el escenario que tenías abierto.
9. Abre `p2-dos-cajas.msound.json` y `p3-recta-frente-a-j.msound.json`. Comprueba las cifras de la
   tabla de arriba: en P3, P90−P10 de 11,9 dB y 6,1 dB.

Revisado en el navegador del panel con los tres ejemplos, un archivo con errores y la versión 99.
No hay desplazamiento horizontal en un ancho de móvil (375 px).

## Límites

- Todo con geometrías y elementos **inventados**. Faltan los datos reales de las DBR12 y del
  arreglo comercial.
- Las páginas anteriores aún no guardan ni abren escenarios: necesitan tu aprobación para cambiarlas.
