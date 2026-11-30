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

## Procedencia

Cada resultado incluye `procedencia = { origen, escala, supuestos }`
(`core/resultado.ts`), y la interfaz la muestra debajo de cada cálculo:
- **origen:** `modelo_ideal`, `medicion` o `perfil_fabricante`;
- **escala:** `relativa` o `calibrada`.
