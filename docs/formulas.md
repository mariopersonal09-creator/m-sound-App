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

## 9. Suma de cajas en un punto (Etapa 3) — `core/interferencia.ts`, `core/complejo.ts`

| | |
|---|---|
| Entradas | Por caja: posición, orientación, polar de magnitud, L_eje a r₀, retardo τ ≥ 0 (s), fase propia φ (rad) y polaridad. Además, el punto, la frecuencia f, c y el modo (coherente o incoherente) |
| Fórmula | Pᵢ = 10^((L_eje+G)/20)·(r₀/rᵢ)·exp[j(φᵢ − 2π·f·tᵢ)]·(−1 si está invertida), con tᵢ = rᵢ/c + τᵢ |
| Suma | Coherente: abs(ΣPᵢ)². Incoherente: Σ abs(Pᵢ)². Nivel = 10·log₁₀ |
| Relación con el briefing | El briefing escribe exp[−j2πf((rᵢ−r₀)/c + τᵢ)] con Aᵢ complejo. Aquí Aᵢ es real y se aplica el recorrido completo rᵢ/c. Es la misma fórmula si Aᵢ ya contiene exp(−j2πf·r₀/c), y así el recorrido no se cuenta dos veces |
| Nulos ideales | Para dos señales de igual amplitud, donde desfase − 2π·f·Δt = π + 2πk. Con desfase 0: f = (2k+1)/(2·abs(Δt)) |
| Ejemplos probados | En fase: +6,02 dB. Independientes: +3,01 dB. Con 1 ms: nulos en 500, 1500 y 2500 Hz, y el peine sigue 2·abs(cos(π·f·Δt)). Polaridad invertida a igual distancia: nulo en todas las frecuencias. Caso de 10 m frente a 13,43 m: mínimo en 50 Hz y máximo en 100 Hz; con +10 ms en la caja de 10 m, suman en fase a toda frecuencia. La fase entre cajas coincide con `core/fase.ts` |
| Límites | Campo directo, cajas puntuales, sin reflexiones ni absorción del aire. Polar solo de magnitud: se supone que la directividad no aporta fase. La misma polar sirve para todas las frecuencias. Fase propia: 0 si no se conoce (supuesto) |
| Pruebas | `tests/unit/interferencia.test.ts`, `tests/aceptacion/casos_suma_p2.test.ts` |

## 10. Curva por frecuencia y bandas — `core/interferencia.ts`, `core/bandas.ts`

| | |
|---|---|
| Curva | Nivel en un punto para frecuencias logarítmicas fMin·2^(k/n) |
| Bandas | Tercios de octava en base 10: fc = 1000·10^(k/10), límites fc·10^(±1/20). Son valores exactos; los nombres comerciales los redondean |
| Promedio por banda | Se resuelve cada frecuencia y después se promedia la energía, como pide el briefing. **Excitación:** rosa (cada punto, repartido en escala logarítmica, pesa igual) o blanca (cada punto pesa según su frecuencia). **La eliges tú**; el briefing no la fija |
| Puntos por banda | 16 por cada «diente» del peine (16·ancho·Δt), entre 16 y 8192 |
| Ejemplos probados | Una caja: el nivel por banda es igual a cualquier frecuencia. Peine denso (50 ms) en la banda de 4 kHz: queda a menos de 0,3 dB de +3,01 dB. En fase: conserva +6,02 dB |
| Límites | Revisión contra la IEC 61260-1 pendiente |
| Pruebas | `tests/unit/bandas_curva.test.ts` |

## 11. Mapa de varias cajas — `core/mapa_multi.ts`

| | |
|---|---|
| Fórmula | En cada punto de la malla se aplica la sección 9 (una frecuencia) o la 10 (banda) |
| Salida | El mismo `Mapa` que en la sección 8; `porcentajeEnRango` funciona igual |
| Ejemplos probados | Con una caja reproduce el mapa de la Etapa 2. En incoherente, la suma de energías punto a punto. Dos cajas simétricas en fase: +6,02 dB en la línea central y mapa simétrico. Con 1 ms en B: nulo total en la línea central a 500 Hz. Por banda, el peine se suaviza |
| Límites | Máximo 20 millones de evaluaciones (puntos × frecuencias). Los nulos totales (−∞) no cuentan en el % del público ni en el mínimo |
| Pruebas | `tests/unit/mapa_multi.test.ts` |

## 12. Predicción frente a medición — `core/comparacion.ts`

| | |
|---|---|
| Respuesta medida | H(f) = Σ h[n]·e^(−j2π·f·n/fs), calculada exactamente en las frecuencias pedidas (sin depender de los bins de la FFT) |
| Comparación | Por banda, con las **mismas** frecuencias y pesos en la predicción y la medición. Se resta la diferencia media porque la medición no está calibrada: se compara la **forma**. Se informan la mayor diferencia en valor absoluto y el rms |
| Ejemplos probados | Un impulso unitario en la muestra 48 a 48 kHz da magnitud 1 y fase −2π·f·1 ms. Con la captura simulada de dos cajas (1 ms de diferencia, latencia de prueba de 211 muestras), el mínimo medido cae en 500 Hz y la diferencia por tercios de 125 Hz a 8 kHz es menor de 0,5 dB. Detecta una polaridad mal declarada (más de 6 dB) y un retardo mal declarado en 0,5 ms (más de 3 dB) |
| Límites | **Solo se probó con datos simulados.** No hay un criterio de aceptación validado para datos reales. El impulso debe cortarse antes de las reflexiones para compararlo con un modelo de campo directo. Ver [ensayo_dbr12_p2.md](ensayo_dbr12_p2.md) |
| Pruebas | `tests/unit/comparacion.test.ts` |

---

## Procedencia

Cada resultado incluye `procedencia = { origen, escala, supuestos }`
(`core/resultado.ts`), y la interfaz la muestra debajo de cada cálculo:
- **origen:** `modelo_ideal`, `medicion` o `perfil_fabricante`;
- **escala:** `relativa` o `calibrada`.
