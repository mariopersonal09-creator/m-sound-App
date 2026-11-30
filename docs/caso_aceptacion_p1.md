# Caso de aceptación P1: medición reproducible y mapa de una caja

Según el briefing, el P1 se cierra con dos evidencias: **recuperar un retardo conocido** y
**reproducir un contorno con una polar conocida**. Las dos están cubiertas por pruebas
automáticas con datos **simulados**. La prueba con hardware real sigue pendiente.

## 1. Recuperar un retardo conocido

**Montaje simulado (tests/unit/ayudas_captura.ts):** se usa el mismo barrido que el
prototipo (−36 dBFS, 2 s, 350 ms de espera). Se le añade una latencia de cadena de 211
muestras, que es un valor de prueba, y un ruido de 1e-5.

| Comprobación | Resultado esperado |
|---|---|
| Un eco a 1 ms | Pico en la muestra 211 + 48 (t = 0 = inicio del barrido) |
| Dos tomas a 1 ms y 3 ms | Diferencia entre picos = 96 muestras = **2 ms**. Con `recoverImpulse` (prototipo), ambas quedan con el pico en t = 0: **la diferencia se pierde** |
| Directo a 1 ms (0,4) y reflexión a 6 ms (0,7) | `indicePico` señala la reflexión, pero la referencia no se mueve y `primeraLlegada(…, 0,5)` encuentra el directo. El prototipo deja el directo 5 ms antes de su cero |

```powershell
npx vitest run tests/unit/barrido.test.ts
```

## 2. Reproducir un contorno con una polar conocida

| Comprobación | Resultado esperado |
|---|---|
| Caja omnidireccional, 0 dB a 1 m | En cada punto, L = −20·log₁₀(r). Los puntos ≥ −20 dB son exactamente los que están a 10 m o menos |
| Polar gaussiana de 90° | A la misma distancia, ±45° está **−6,02 dB** respecto al eje |
| Polar simétrica, caja en x = 0 | El mapa es simétrico en x |
| Caja girada 30° | Un punto en su eje no tiene pérdida por polar |

```powershell
npx vitest run tests/unit/polar_mapa.test.ts tests/unit/cobertura.test.ts
```

**En la interfaz** (`npm run app`, sección «Mapa de una caja»):
- Elige «Omnidireccional»: los contornos se vuelven círculos alrededor de la caja.
- Con la gaussiana, cambia el giro horizontal y el mapa gira con la caja.
- Al pasar el cursor sobre el mapa aparece el nivel de cada punto.

## Pendiente con hardware real

1. Hacer dos capturas con la misma cadena (interfaz, cables, ajustes), moviendo el
   micrófono una distancia conocida, por ejemplo 0,343 m, que equivale a 1 ms. Comprobar
   que la diferencia entre llegadas recuperadas coincide.
2. Medir la latencia de la cadena con un lazo (salida conectada a la entrada) si hacen
   falta tiempos absolutos.
3. Polar de la DBR12: sin datos que se puedan rastrear hasta su origen, no hay mapa de
   esa caja. Alternativa: medirla por ángulos con la referencia común.
4. Integrar `impulsoConReferenciaComun` en la captura del prototipo o de la nueva app.
   Hoy solo existe en el núcleo; la interfaz aún no captura audio.
