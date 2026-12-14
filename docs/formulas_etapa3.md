# Fórmulas de la Etapa 3 (P2): interferencias

Continúa [formulas.md](formulas.md), que tiene las secciones 1 a 8. Las unidades y los signos
están en [convenciones.md](convenciones.md). **La revisión contra una fuente primaria sigue
pendiente**, igual que en las etapas anteriores.

> Este archivo es nuevo para no modificar `formulas.md` sin tu aprobación. Si lo apruebas,
> estas secciones pueden pasar a `formulas.md` como 9 a 12.

---

## 9. Suma de cajas en un punto — `backend/core/interferencia.ts`, `backend/core/complejo.ts`

| | |
|---|---|
| Entradas | Por caja: posición, orientación, polar de magnitud, L_eje a r₀, retardo τ ≥ 0 (s), fase propia φ (rad) y polaridad. Además, el punto, la frecuencia f, c y el modo (coherente o incoherente) |
| Fórmula | Pᵢ = 10^((L_eje+G)/20)·(r₀/rᵢ)·exp[j(φᵢ − 2π·f·tᵢ)]·(−1 si está invertida), con tᵢ = rᵢ/c + τᵢ |
| Suma | Coherente: abs(ΣPᵢ)². Incoherente: Σ abs(Pᵢ)². Nivel = 10·log₁₀ |
| Relación con el briefing | El briefing escribe exp[−j2πf((rᵢ−r₀)/c + τᵢ)] con Aᵢ complejo. Aquí Aᵢ es real y se aplica el recorrido completo rᵢ/c. Es la misma fórmula si Aᵢ ya contiene exp(−j2πf·r₀/c), y así el recorrido no se cuenta dos veces |
| Nulos ideales | Para dos señales de igual amplitud, donde desfase − 2π·f·Δt = π + 2πk. Con desfase 0: f = (2k+1)/(2·abs(Δt)) |
| Ejemplos probados | En fase: +6,02 dB. Independientes: +3,01 dB. Con 1 ms: nulos en 500, 1500 y 2500 Hz, y el peine sigue 2·abs(cos(π·f·Δt)). Polaridad invertida a igual distancia: nulo en todas las frecuencias. Caso de 10 m frente a 13,43 m: mínimo en 50 Hz y máximo en 100 Hz; con +10 ms en la caja de 10 m, suman en fase a toda frecuencia. La fase entre cajas coincide con `backend/core/fase.ts` |
| Límites | Campo directo, cajas puntuales, sin reflexiones ni absorción del aire. Polar solo de magnitud: se supone que la directividad no aporta fase. La misma polar sirve para todas las frecuencias. Fase propia: 0 si no se conoce (supuesto) |
| Pruebas | `tests/unit/interferencia.test.ts`, `tests/aceptacion/casos_suma_p2.test.ts` |

## 10. Curva por frecuencia y bandas — `backend/core/interferencia.ts`, `backend/core/bandas.ts`

| | |
|---|---|
| Curva | Nivel en un punto para frecuencias logarítmicas fMin·2^(k/n) |
| Bandas | Tercios de octava en base 10: fc = 1000·10^(k/10), límites fc·10^(±1/20). Son valores exactos; los nombres comerciales los redondean |
| Promedio por banda | Se resuelve cada frecuencia y después se promedia la energía, como pide el briefing. **Excitación:** rosa (cada punto, repartido en escala logarítmica, pesa igual) o blanca (cada punto pesa según su frecuencia). **La eliges tú**; el briefing no la fija |
| Puntos por banda | 16 por cada «diente» del peine (16·ancho·Δt), entre 16 y 8192 |
| Ejemplos probados | Una caja: el nivel por banda es igual a cualquier frecuencia. Peine denso (50 ms) en la banda de 4 kHz: queda a menos de 0,3 dB de +3,01 dB. En fase: conserva +6,02 dB |
| Límites | Revisión contra la IEC 61260-1 pendiente |
| Pruebas | `tests/unit/bandas_curva.test.ts` |

## 11. Mapa de varias cajas — `backend/core/mapa_multi.ts`

| | |
|---|---|
| Fórmula | En cada punto de la malla se aplica la sección 9 (una frecuencia) o la 10 (banda) |
| Salida | El mismo `Mapa` que en la sección 8; `porcentajeEnRango` funciona igual |
| Ejemplos probados | Con una caja reproduce el mapa de la Etapa 2. En incoherente, la suma de energías punto a punto. Dos cajas simétricas en fase: +6,02 dB en la línea central y mapa simétrico. Con 1 ms en B: nulo total en la línea central a 500 Hz. Por banda, el peine se suaviza |
| Límites | Máximo 20 millones de evaluaciones (puntos × frecuencias). Los nulos totales (−∞) no cuentan en el % del público ni en el mínimo |
| Pruebas | `tests/unit/mapa_multi.test.ts` |

## 12. Predicción frente a medición — `backend/core/comparacion.ts`

| | |
|---|---|
| Respuesta medida | H(f) = Σ h[n]·e^(−j2π·f·n/fs), calculada exactamente en las frecuencias pedidas (sin depender de los bins de la FFT) |
| Comparación | Por banda, con las **mismas** frecuencias y pesos en la predicción y la medición. Se resta la diferencia media porque la medición no está calibrada: se compara la **forma**. Se informan la mayor diferencia en valor absoluto y el rms |
| Ejemplos probados | Un impulso unitario en la muestra 48 a 48 kHz da magnitud 1 y fase −2π·f·1 ms. Con la captura simulada de dos cajas (1 ms de diferencia, latencia de prueba de 211 muestras), el mínimo medido cae en 500 Hz y la diferencia por tercios de 125 Hz a 8 kHz es menor de 0,5 dB. Detecta una polaridad mal declarada (más de 6 dB) y un retardo mal declarado en 0,5 ms (más de 3 dB) |
| Límites | **Solo se probó con datos simulados.** No hay un criterio de aceptación validado para datos reales. El impulso debe cortarse antes de las reflexiones para compararlo con un modelo de campo directo. Ver [ensayo_dbr12_p2.md](ensayo_dbr12_p2.md) |
| Pruebas | `tests/unit/comparacion.test.ts` |
