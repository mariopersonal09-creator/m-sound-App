# Caso de aceptación: 10 m frente a 13,43 m

## Pregunta

¿Qué retardo hay que añadir a cada caja para que sus llegadas coincidan en un receptor, y
cómo afecta ese ajuste a otro punto del público?

## Geometría

> ⚠️ **Geometría de prueba inventada, no medida.** Sirve para comprobar el cálculo. No
> describe una instalación real de las Yamaha DBR12. Faltan las posiciones reales de las
> cajas y de los receptores, la altura de oído y la latencia del DSP de cada caja.

| Elemento | Posición (x; y; z) en m |
|---|---|
| Caja A | (−10; 0; 0) |
| Caja B | (13,43; 0; 0) |
| Receptor R1 | (0; 0; 0): a 10 m de A y a 13,43 m de B |
| Receptor R2 | (1,715; 0; 0): a 11,715 m de cada caja |

c = 343 m/s y τ = 0 en ambas cajas.

## Resultado esperado

| | Caja A | Caja B |
|---|---|---|
| Llegada a R1 | 10 / 343 = **29,155 ms** | 13,43 / 343 = **39,155 ms** |
| Ajuste para alinear en R1 | **+10,000 ms** | 0 ms |

- **La caja de 10 m (A) es la que recibe los 10 ms**, porque es la que llega antes.
- Con ese ajuste, en **R1** la separación entre llegadas pasa de 10 ms a 0 ms.
- En **R2**, que es equidistante, la separación pasa de **0 ms a 10 ms** y B llega primero.
  Alinear en un punto desalinea otro: por eso conviene revisar frente, centro y fondo.

## Cómo comprobarlo en Windows (PowerShell, dentro de `msound-app`)

**1. Con las pruebas automáticas:**

```powershell
npx vitest run tests/aceptacion
```

Las pruebas comprueban los valores de arriba con una tolerancia de 1e-12 s.

**2. En la interfaz:**

```powershell
npm run app
```

Abre <http://127.0.0.1:5173>. La geometría de prueba viene cargada.
- Con «Alinear en el receptor» = R1, la página dice: *Para alinear en R1, añade: Caja A +10,000 ms*.
- En la tabla «Efecto de ese ajuste en cada receptor», R2 pasa de 0,000 a 10,000 ms.
- Cambia a R2: no hace falta añadir retardo.
- Detén el servidor con Ctrl+C.

**3. A mano:** 3,43 m / 343 m/s = 0,01 s = 10 ms.

## Cómo usarlo con medidas reales

Sustituye las coordenadas por las tuyas. Usa x a lo ancho del escenario, y hacia el público
y z hacia arriba, todo en metros desde un origen que elijas. Si conoces la latencia de un
procesador, escríbela en «Retardo actual (ms)». Añade receptores en el frente, el centro y
el fondo. El resultado sigue siendo un **modelo ideal**. Compruébalo en sitio con una
medición antes de fijarlo en el evento.
