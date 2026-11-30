# Fórmulas de las calculadoras (Etapa 1)

Unidades y signos: ver [convenciones.md](convenciones.md). Todas las calculadoras
rechazan entradas no finitas, divisiones por cero y valores fuera de dominio con un
mensaje que nombra el campo (`ErrorDeEntrada`).

**Fuente de las fórmulas:** briefing del proyecto (`MSound_para_Claude/MSound_Proyecto_para_Claude.md`)
y `fases/fase_1_fundamentos_tools/MVP.md`. **Revisión contra fuente primaria (norma o libro de
acústica): pendiente.** No se ha registrado ninguna revisión técnica externa.

---

## 1. Longitud de onda — `core/onda.ts`

| | |
|---|---|
| Entradas | f (Hz) > 0; c (m/s) > 0, por defecto 343; o T (°C) para estimar c |
| Fórmulas | λ = c / f · c ≈ 331,3 + 0,606·T |
| Salida | λ, λ/2, λ/4 (m) |
| Ejemplos probados | 100 Hz, 343 m/s → λ = 3,43 m · 20 °C → 343,42 m/s · 0 °C → 331,3 m/s |
| Límites | Aire seco y homogéneo. La fórmula con T es lineal y aproximada, válida cerca de temperatura ambiente. No se fija un rango de corte porque el briefing no lo da; solo se rechaza c ≤ 0 |
| Pruebas | `tests/unit/onda.test.ts` |

## 2. Retardo — `core/retardo.ts`, `core/geometria.ts`

| | |
|---|---|
| Entradas | Fuentes (nombre, posición 3D en m, retardo electrónico τ ≥ 0 en s), receptores (nombre, posición 3D), c |
| Fórmulas | rᵢ = distancia 3D · tᵢ = rᵢ / c + τᵢ · ajusteᵢ = máx(tⱼ) − tᵢ |
| Salida | Llegadas, ajuste por vía, **qué caja recibe retardo**, y separación (máx t − mín t) en cada receptor antes y después del ajuste |
| Ejemplos probados | 10 m y 13,43 m → la caja de 10 m recibe +10 ms. Con ese ajuste, un receptor equidistante pasa de 0 a 10 ms de separación. Cajas simétricas → 0 ms en el eje |
| Límites | Campo directo, sin reflexiones; cada caja es un punto (centro acústico); τ = 0 si no se conoce la latencia del DSP (se declara como supuesto). No incluye fase propia de las cajas |
| Pruebas | `tests/unit/retardo.test.ts`, `tests/aceptacion/caso_10_13.test.ts` |

## 3. Fase — `core/fase.ts`

| | |
|---|---|
| Entradas | f (Hz) > 0; Δt = t₂ − t₁ (s); fases propias φ₁, φ₂ (rad); polaridad invertida (sí/no) |
| Fórmula | Δφ = φ₂ − φ₁ − 2π·f·Δt (+π si hay inversión) |
| Salida | Fase del modelo, fase envuelta a (−π, π], ambas también en grados, y vueltas ocultas |
| Ejemplos probados | 100 Hz y 1 ms → −36° · 100 Hz y 10 ms → −360° en el modelo, 0° envuelta · inversión: −36° → 144° |
| Límites | Una sola lectura envuelta no determina un retardo único |
| Pruebas | `tests/unit/fase.test.ts` |

## 4. SPL — `core/spl.ts`

| | |
|---|---|
| Entradas | Presión eficaz p (Pa) > 0; o L₀ (dB), r₀ y r (m) > 0 y si L₀ es calibrado o digital |
| Fórmulas | Lp = 20·log₁₀(p / 20 µPa) · L(r) = L₀ − 20·log₁₀(r / r₀) |
| Salida | Nivel en dB SPL (escala calibrada) o dB relativos (escala relativa) |
| Ejemplos probados | 1 Pa → 93,98 dB SPL · de 2 a 4 m → −6,02 dB · 100 dB SPL a 1 m → 80 dB SPL a 10 m |
| Límites | Fuente puntual en campo libre, misma excitación; sin absorción del aire. Una amplitud digital solo da nivel relativo |
| Pruebas | `tests/unit/spl.test.ts` |

---

## 5. Respuesta al impulso desde un barrido (Etapa 2) — `core/barrido.ts`

| | |
|---|---|
| Entradas | Captura y, barrido x (exponencial, 80 Hz–mín(16 kHz; 0,4·fs), 2 s), fs, espera `lead` (muestras), banda |
| Fórmula | H = Y·conj(X) / (abs(X)² + ε), con ε = 1e-7·máx abs(X)² y bordes coseno en la banda; h = IFFT(H) |
| Dos salidas | `recoverImpulse` (prototipo, idéntica bit a bit): recorta 40 ms antes / 650 ms después del pico y toma el **pico** como t = 0. `impulsoConReferenciaComun` (nueva): t = 0 es el **inicio del barrido**; conserva `indicePico` |
| Ejemplos probados | Un eco a 1 ms se recupera en su muestra (más la latencia simulada). Dos tomas a 1 ms y 3 ms conservan 2 ms de diferencia (el prototipo la pierde). Una reflexión más fuerte que el directo no mueve la referencia; `primeraLlegada` localiza el directo |
| Límites | Los tiempos incluyen la latencia de la cadena: solo se pueden restar tomas hechas con la misma cadena. Amplitud sin calibrar. Válido dentro de la banda. El umbral de `primeraLlegada` lo eliges tú (no hay uno validado). **Probado solo con capturas simuladas, no con hardware real** |
| Pruebas | `tests/unit/barrido.test.ts` |

## 6. Cobertura geométrica y ángulos desde la caja — `core/cobertura.ts`

| | |
|---|---|
| Entradas | d (m) > 0, apertura total θ en (0°, 180°); posición y orientación de la caja (azimut, elevación) |
| Fórmulas | W = 2·d·tan(θ/2). Ejes de la caja: adelante = (sen az·cos el, cos az·cos el, sen el), derecha = (cos az, −sen az, 0), arriba = derecha × adelante. Ángulos locales: az = atan2(x', y'), el = atan2(z', √(x'² + y'²)) |
| Ejemplos probados | 10 m y 90° → 20 m. Caja apuntada a un receptor → (0°, 0°). Punto a 45° → +45°. Simetría en x |
| Límites | Sin giro sobre el propio eje (roll = 0). W es un croquis: no predice la directividad real |
| Pruebas | `tests/unit/cobertura.test.ts` |

## 7. Polar — `core/polar.ts`

| | |
|---|---|
| Modelo | **Separable**: G(az, el) = Gh(az) + Gv(el) en dB, interpolación lineal; la horizontal es circular y la vertical mantiene el extremo fuera de los datos. Debe valer 0 dB en el eje |
| Polares sintéticas | Omnidireccional (0 dB). Gaussiana: G(θ) = −6,02·(θ/(apertura/2))² dB, con suelo en −40 dB (exactamente −6,02 dB en ±apertura/2) |
| Límites | **No hay polar de la DBR12** ni de ninguna caja real. Solo magnitud (sin fase), una frecuencia |
| Pruebas | `tests/unit/polar_mapa.test.ts` |

## 8. Mapa de una caja — `core/mapa.ts`

| | |
|---|---|
| Fórmula | En cada punto de la malla (z = altura de oído): L = L_eje − 20·log₁₀(r/r₀) + G(az, el) |
| Salida | Niveles por punto, máximo y mínimo, y % del público (puntos de igual área) dentro de un rango |
| Ejemplos probados | Omnidireccional: L = −20·log₁₀(r) y el contorno de −20 dB es un círculo de 10 m. Polar simétrica → mapa simétrico. A igual distancia, ±45° está 6,02 dB por debajo del eje (apertura 90°) |
| Límites | Una caja, campo directo, sin reflexiones ni absorción del aire, una frecuencia (sin promedio por banda), escala relativa salvo que L_eje esté calibrado. Máximo 1 000 000 de puntos |
| Pruebas | `tests/unit/polar_mapa.test.ts` |

---

## Procedencia

Cada resultado incluye `procedencia = { origen, escala, supuestos }`
(`core/resultado.ts`), y la interfaz la muestra debajo de cada cálculo:
- **origen:** `modelo_ideal`, `medicion` o `perfil_fabricante`;
- **escala:** `relativa` o `calibrada`.
