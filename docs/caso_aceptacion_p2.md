# Caso de aceptación P2: interferencias y ensayo con las DBR12

Según el briefing, el P2 se cierra con dos evidencias:
1. **Reproducir los casos de suma.** Está cubierta por pruebas automáticas.
2. **Comparar la predicción con la medición en cada receptor.** Está cubierta con una
   medición **simulada**. La medición real con las DBR12 sigue pendiente.

## 1. Casos de suma

| Caso | Resultado esperado | Prueba |
|---|---|---|
| Dos contribuciones iguales en fase | +6,02 dB respecto a una | `tests/aceptacion/casos_suma_p2.test.ts` |
| Dos contribuciones independientes | +3,01 dB | ídem |
| 1 ms, igual amplitud e igual fase | Primer nulo ideal a 500 Hz | ídem |
| Polaridad invertida a igual distancia | Nulo en todas las frecuencias | `tests/unit/interferencia.test.ts` |
| 10 m frente a 13,43 m, con el retardo de la Etapa 1 | Suman en fase a toda frecuencia | ídem |

```powershell
npx vitest run tests/aceptacion/casos_suma_p2.test.ts tests/unit/interferencia.test.ts
```

## 2. Predicción frente a medición (simulada)

Se simulan dos cajas a 3,43 m y 3,773 m del micrófono, con 1 ms de diferencia. La captura
pasa por el mismo barrido y la misma deconvolución que una toma real (`impulsoConReferenciaComun`).

| Comprobación | Resultado esperado |
|---|---|
| Mínimo de la medición entre 400 y 600 Hz | 500 Hz, igual que la predicción |
| Diferencia por tercios, de 125 Hz a 8 kHz | Menos de 0,5 dB tras restar el desplazamiento |
| Modelo con una polaridad equivocada | Diferencia mayor de 6 dB: la comparación lo detecta |
| Modelo con 0,5 ms de retardo de más | Diferencia mayor de 3 dB |

```powershell
npx vitest run tests/unit/comparacion.test.ts
```

## En la interfaz

Con `npm run app`, abre <http://127.0.0.1:5173/interferencias.html>. Todavía no hay enlace
desde la página principal: añadirlo cambia `index.html` y necesita tu aprobación.

- **Prueba la escena de ejemplo**, con las cajas en x = ±3 m y el receptor en (1; 10; 1,2):
  - Δt = −1,664 ms.
  - El primer mínimo cae en unos 301 Hz.
  - Al pasar el cursor por la curva, el dato emergente da el nivel de las dos sumas.
- **Marca «Polaridad invertida» en la caja B y pon el receptor en x = 0:** la tabla dice «En contrafase
  en todas las frecuencias».
- **Cambia «Tipo de suma» a incoherente:** el peine del mapa desaparece.
- **Comprobación a mano** en x = 0 m, y = 16,75 m, a 500 Hz:
  - Cada caja está a 17,03 m y da −24,63 dB.
  - La polar resta 0,31 dB en horizontal y 0,05 dB en vertical: −24,98 dB por caja.
  - La suma en fase añade 6,02 dB, así que el resultado es −18,96 dB.
  - El mapa muestra −19,0 dB.

## Pendiente con hardware real

Sigue el protocolo de [ensayo_dbr12_p2.md](ensayo_dbr12_p2.md). Faltan:
- posiciones medidas;
- latencia del DSP, polaridad y fase propia;
- polar de la DBR12;
- un paso de captura en la app con referencia común.
