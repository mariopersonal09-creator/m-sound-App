# Caso de aceptación P3: arreglo vertical genérico

Según el briefing, el P3 se cierra con dos evidencias:
1. **Un elemento reproduce su mapa.**
2. **Dos configuraciones se comparan con idéntica audiencia, banda y excitación.**

Las dos están cubiertas por pruebas automáticas con elementos **sintéticos**. La parte
«perfil comercial» queda pendiente porque faltan los datos del fabricante
([perfil_comercial_faltantes.md](perfil_comercial_faltantes.md)).

```powershell
npx vitest run tests/aceptacion/caso_p3.test.ts
```

## 1. Un elemento reproduce su mapa

Un arreglo de un solo elemento, colgado a 7 m e inclinado −10°, con la polar gaussiana sintética
de 100° × 40°:
- **A 1 kHz** da el mismo mapa que el de una caja de la Etapa 2 (`mapaUnaCaja`), con una
  diferencia menor de 10⁻⁹ dB en todos los puntos.
- **En la banda de 2 kHz** da el mismo mapa que el de la Etapa 3 (`mapaVariasCajas`).

## 2. Columna recta frente a curva en J

Ocho elementos sintéticos de línea continua de 0,35 m, colgados a 7 m. Condiciones iguales para los dos:
- **Audiencia:** de −10 a 10 m en x y de 3 a 30 m en y, con paso de 0,5 m y oído a 1,2 m.
- **Banda:** tercio de 2 kHz (1778–2239 Hz), excitación rosa y suma coherente.
- **Rango aceptable:** de −30 a 0 dB.

| Arreglo | Inclinación del 1.er elemento | Ángulos entre elementos |
|---|---|---|
| A, recta | −6° | 0 0 0 0 0 0 0 |
| B, en J | −2° | 1 1 2 3 4 6 8 |

| Dato (ponderado por área) | A | B | B − A |
|---|---|---|---|
| P10 | −32,6 dB | −22,4 dB | +10,2 dB |
| P90 | −20,7 dB | −16,3 dB | +4,4 dB |
| **Dispersión P90 − P10** | **11,9 dB** | **6,1 dB** | **−5,8 dB** |
| **Nivel mínimo** | **−41,1 dB** | **−34,3 dB** | **+6,9 dB** |
| Área dentro de −30 a 0 dB | 80,5 % | 99,1 % | +18,5 puntos |

En este caso sintético, B es más uniforme **y** tiene un nivel mínimo más alto. Al comparar A con
B calculado con ruido blanco, el programa se niega con este mensaje: «Espectro: A y B deben usar
la misma frecuencia, o la misma banda y la misma excitación.»

Revisé también otras bandas con las mismas condiciones. La dispersión de A fue de 11 a 15 dB y
la de B, de 5 a 6 dB, en 500 Hz, 1 kHz, 2 kHz y 4 kHz.

## En la interfaz

Con `npm run app`, abre <http://127.0.0.1:5173/arreglo.html>. Todavía no hay enlace desde la
página principal: añadirlo cambia `index.html` y necesita tu aprobación.

- **Valores de partida:** la página ya trae este caso y muestra la misma tabla A/B.
- **Perfil del frente al fondo:** A sube +11,6 dB del frente al fondo; B queda casi igual (−0,9 dB).
- **Corte vertical:** elige B para ver la curva en J y cómo cubre la audiencia (línea discontinua).
- **Ángulo no válido:** escribe una letra en los ángulos y aparece «Arreglo B: ángulos: «x»
  (ángulo 2) no es un número.».
- **Elementos doblados:** escribe `50 50` en A y aparece «la suma de ángulos lleva el último
  elemento más allá de −90°».

## Límites

- **Elementos sintéticos.** Ninguna cifra describe a un modelo real.
- **Campo directo.** Sin suelo, reflexiones ni absorción del aire; público plano.
- **Geometría simplificada.** Bisagra delantera, sin separación entre elementos.
- **Sin comprobación externa.** Nada se ha comparado todavía con una medición de un arreglo real
  ni con el software de un fabricante.
