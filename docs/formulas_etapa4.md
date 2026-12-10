# Fórmulas de la Etapa 4 (P3): arreglo vertical genérico

Continúa [formulas.md](formulas.md), que va hasta la sección 12. Las unidades y los signos están
en [convenciones.md](convenciones.md). **La revisión contra una fuente primaria sigue pendiente**,
igual que en las etapas anteriores.

> Este archivo es nuevo para no modificar `formulas.md` sin tu aprobación. Si lo apruebas,
> estas secciones pueden pasar a `formulas.md` como 13 a 17.

---

## 13. Geometría del arreglo — `backend/core/arreglo.ts`

| | |
|---|---|
| Entradas | Punto de colgado (arista delantera superior del primer elemento), azimut, inclinación del primer elemento e₀, ángulos entre elementos αₖ ≥ 0, altura H de un elemento, retroceso d del centro acústico y, si los hay, los ángulos permitidos |
| Fórmula | Se acumulan los ángulos: eₖ₊₁ = eₖ − αₖ. Con h la dirección horizontal del azimut y u hacia arriba: eje a = cos(e)·h + sen(e)·u, cara hacia abajo b = sen(e)·h − cos(e)·u. Arista inferior Iₖ = Sₖ + H·b; centro Cₖ = Sₖ + (H/2)·b − d·a; el siguiente elemento empieza en Sₖ₊₁ = Iₖ |
| Ejemplos probados | Con ángulos en 0, la columna es recta y tiene un centro cada H. Con un ángulo constante α, las aristas quedan en un arco de radio H/(2·sen(α/2)). Al inclinar hacia abajo, la cara se va hacia atrás: el centro del segundo elemento, con 10°, queda en −(H/2)·sen 10° |
| Límites | **Bisagra delantera y sin separación entre elementos** (supuesto). Hasta 64 elementos; ángulos entre 0° y 90°; el último elemento no puede pasar de −90° |
| Pruebas | `tests/unit/arreglo.test.ts` |

## 14. Elemento sintético y motor del arreglo — `backend/core/elemento.ts`, `backend/core/motor_arreglo.ts`

| | |
|---|---|
| Directividad | D(f, az, el) es un factor **complejo** relativo al eje. Elemento sintético de línea continua: Dv = sen(x)/x con x = π·H·f·sen(el)/c; en horizontal, una polar de magnitud. D = Dh·Dv. Entre el primer y el segundo cero Dv es negativo, lo que equivale a una fase de π |
| Suma | Pᵢ(f) = Aᵢ·Dᵢ(f, az, el)·(r₀/rᵢ)·exp[j(φᵢ − 2π·f·tᵢ)]·(−1 si está invertida), con tᵢ = rᵢ/c + τᵢ. Coherente: abs(ΣPᵢ)². Incoherente: Σ abs(Pᵢ)². Por banda se promedia la energía también en modo incoherente, porque abs(D) cambia con f |
| Ejemplos probados | Con una polar fija da **exactamente** lo mismo que la sección 9. Un elemento solo reproduce el mapa de la Etapa 2. Ocho elementos en fase, lejos y de frente: +20·log₁₀(8) = +18,06 dB. Una columna de N líneas da lo mismo que una línea continua de largo N·H (primer nulo en sen θ = λ/L) |
| Límites | Cada elemento es una fuente puntual en su centro acústico; la directividad sale del modelo de campo lejano. Frecuencias por banda: 16 por cada «diente» de lo que cambia en la banda, entre 16 y 8192. En coherente cuentan la dispersión de llegadas entre elementos (regla de la sección 10) **más** el tamaño del elemento / c (su directividad cambia con f); en incoherente, solo el tamaño / c. Máximo 60 millones de evaluaciones (puntos × frecuencias × elementos), que se cuentan **antes** de calcular; una página puede pedir un límite menor (la del arreglo usa 10 millones por etapa) |
| Pruebas | `tests/unit/motor_arreglo.test.ts` |

## 15. Corte vertical y perfil del frente al fondo — `backend/core/corte.ts`

| | |
|---|---|
| Fórmula | Un punto (u, z) del plano vertical que pasa por un origen con azimut az es P = origen + u·(sen az, cos az, 0) + z·(arriba). El perfil son los puntos del plano a la altura de oído, entre `desde` y `hasta` |
| Ejemplos probados | En el corte de un elemento omnidireccional, L = −20·log₁₀(r) en cada punto. Una columna recta horizontal da un corte simétrico arriba y abajo. Girar juntos el arreglo y el plano no cambia el corte. Con un elemento omnidireccional, el perfil baja 20·log₁₀(r_fondo/r_frente) |
| Límites | Sin suelo ni reflexiones; público plano |
| Pruebas | `tests/unit/corte.test.ts` |

## 16. Uniformidad y comparación A/B — `backend/core/uniformidad.ts`

| | |
|---|---|
| Pesos por área | Regla del trapecio: wᵢ = (xᵢ₊₁ − xᵢ₋₁)/2, con media celda en los bordes; el peso de un punto es wx·wy (m²). *Nota: `porcentajeEnRango` de la Etapa 2 cuenta los puntos por igual.* |
| Percentil | Se ordenan los niveles y se toma el **primer** nivel cuyo peso acumulado alcanza p % del área (sin interpolar). Los nulos totales (−∞) cuentan en P10; los NaN no cuentan |
| Resultado | P10, P50, P90, dispersión P90 − P10, nivel mínimo finito y máximo, % del área dentro de un rango y % en nulo total. Casos límite: con más del 10 % del área en nulo total, P10 = −∞ y la dispersión es +∞; si todo está en nulo, el mínimo, el máximo y la dispersión son NaN («—» en la página) |
| Comparación | Da error si A y B no tienen la **misma** audiencia (zona, paso y altura de oído), la misma frecuencia o banda, la misma excitación y el mismo tipo de suma. Informa B − A |
| Ejemplos probados | Ver [caso_aceptacion_p3.md](caso_aceptacion_p3.md): una columna recta frente a una curva en J, a 2 kHz |
| Pruebas | `tests/unit/uniformidad.test.ts`, `tests/aceptacion/caso_p3.test.ts` |

## 17. Perfil comercial — `backend/core/perfil_arreglo.ts`

| | |
|---|---|
| Formato | JSON `msound-perfil-arreglo`, versión 1: geometría, bisagra, ángulos permitidos, nivel en el eje, latencia y directividad por banda con ganancia **y fase**, más la referencia de fase y la fuente |
| Directividad | G = Gh(az) + Gv(el) (dB) y φ = φh(az) + φv(el) (grados); D = 10^(G/20)·exp(jφ). Interpolación lineal en ángulo y en log(f); fuera de los datos se mantiene el extremo. La fase se interpola por el camino más corto (de 170° a −170° pasa por 180°), así que las muestras vecinas deben diferir menos de 180°. Cada banda debe valer 0 dB y 0° en el eje. `opcionesDesdePerfil` aplica además el nivel en el eje, su escala y la latencia |
| Ejemplos probados | Un perfil de prueba **inventado** da la ganancia y la fase esperadas, y a mitad de camino en log(f) da la media. La plantilla vacía informa los 14 datos que faltan |
| Límites | **No hay datos de ningún modelo real** (ver [perfil_comercial_faltantes.md](perfil_comercial_faltantes.md)). Solo se modela la directividad relativa al eje, no la respuesta en el eje |
| Pruebas | `tests/unit/perfil_arreglo.test.ts` |
