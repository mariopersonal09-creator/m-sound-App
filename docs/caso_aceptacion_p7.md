# Caso de aceptación de la Etapa 7: retardos con llegadas medidas

Objetivo: que lo medido con la Etapa 6 entre en la calculadora de retardos. Hay dos caminos:
- llevar al escenario la **latencia propia** de cada caja (lo que tarda su procesado);
- **alinear directamente con las llegadas medidas** en un receptor.

Todo está comprobado con datos **simulados**. Falta la prueba piloto con tus DBR12
([caso_aceptacion_p6.md](caso_aceptacion_p6.md)).

## 1. Pruebas automáticas

```powershell
npx vitest run tests/unit/latencia_medida.test.ts tests/unit/alinear_medido.test.ts
```

| Caso | Resultado |
|---|---|
| Caja A con 2 ms de DSP y caja B con 3 ms, medidas en R1 y R2 | Latencias estimadas de 2,000 y 3,000 ms, con su dispersión y n = 2 |
| Una sola toma, dispersión de más de 0,1 ms o latencia negativa | Aviso; las negativas no se pueden llevar al escenario |
| Escenario con latencias, guardado y abierto | Conserva `latenciaPropia`, `origenLatencia` e `incertidumbreLatencia` |
| Alinear en R1 con esas latencias | El retardo para la caja A es 11 ms (10 de recorrido + 1 de latencia), y en el archivo queda solo lo del DSP |
| Comparación antes y después de llevar las latencias | Error B − A de 1 ms antes y 0 ms después; la latencia aparente sigue en 2 ms |
| El asistente con llegadas medidas en R1, sin latencias en el escenario | Ajuste medido de 11 ms; dice que con la geometría serían 1 ms menos |
| El mismo caso, con las latencias en el escenario | Lo medido y la geometría coinciden |
| Propuesta con llegadas medidas, guardada y abierta | «Coincide» sin IA y sin la sesión; si se cambia la B, «No coincide» |
| Sensibilidad con latencias medidas | La latencia ya no sale como «no se puede acotar» |
| Escenarios sin latencias | Las mismas cifras que antes (pasan todas las pruebas anteriores) |

## 2. En la interfaz (modo simulado)

1. En `medicion.html` abre `escenarios/10m-frente-a-13-43m.msound.json` y graba en modo simulado
   las cuatro tomas: la caja A y la caja B solas, en R1 y en R2.
2. **Estimar latencias:** cada caja da 1,991 ms, que son los 2 ms simulados redondeados a
   muestras, con dispersión 0.
3. **Llevar al escenario:** se descarga el escenario con `latenciaPropia` marcada como medida, y la
   comparación siguiente da error 0.
4. En `asistente.html` abre el escenario y una sesión donde la caja B tarda 1 ms más. «Alinea las
   cajas en r1» responde: «hay que añadir 11,000 ms a Caja A» y «Con la geometría el ajuste de
   Caja A sería 1,000 ms menor». Al alinear en R2, sin tomas, dice que usó la geometría y por qué.
5. **Aceptar esta B** → **Verificar sin IA** → «Coincide».

Revisado en el navegador del panel.

## Límites

- **Datos simulados.** Las latencias reales de las DBR12 salen de la prueba piloto.
- **El umbral de dispersión (0,1 ms) es provisional.**
- **Se mide con la configuración A.** Las llegadas medidas incluyen el retardo que tenía puesto
  cada caja en ese momento; el ajuste se suma a ese retardo.
- **La latencia propia se supone igual en todas las frecuencias** (es un tiempo, no una fase).
