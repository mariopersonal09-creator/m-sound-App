# Revisión de fuentes de las fórmulas de M-Sound

**30 de noviembre de 2026 · Alcance:** secciones 1 a 17 de [formulas.md](formulas.md).

**Cómo leer los veredictos.** «Coincide» incluye equivalencias algebraicas y deducciones explícitas de la fuente bajo los supuestos indicados. «Difiere» señala una afirmación que cambia con respecto a la fuente, al cálculo o al comportamiento documentado. «Sin fuente encontrada» identifica una elección específica para la cual no se localizó respaldo primario directo. La revisión contrasta las fórmulas y sus condiciones de uso con las fuentes. Los ejemplos numéricos que se recalcularon y las observaciones de lectura del código se identifican en las tablas.

## 1. Longitud de onda

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| λ = c/f y fracciones λ/2, λ/4 | **Coincide** | La ecuación de onda da c = fλ. Las otras dos salidas son fracciones de esa longitud. [Ling, Sanny y Moebs, §17.2, ec. 17.3][onda] |
| c ≈ 331,3 + 0,606·T | **Coincide** | Witew usa esos mismos coeficientes. Es una aproximación lineal. La expresión de raíz cuadrada del libro explica su carácter aproximado. Los resultados 331,3 y 343,42 m/s a 0 y 20 °C son correctos para la fórmula lineal. [Witew, §6.3.2, p. 84, ec. 6.3.1 y expresiones asociadas][witew] · [Ling, Sanny y Moebs, §17.2, ec. 17.7][onda] |
| Rango de temperatura con tolerancia cuantificada | **Sin fuente encontrada** | No se encontró un intervalo validado para esta calculadora con un error máximo especificado. El valor por defecto de 343 m/s es coherente con la cifra aproximada del libro a 20 °C. [Ling, Sanny y Moebs, §17.2, ec. 17.7 y comentario posterior][onda] |

## 2. Retardo

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| rᵢ = distancia 3D y tᵢ = rᵢ/c + τᵢ | **Coincide** | Witew usa la norma euclidiana y suma la latencia al tiempo de propagación. A 343 m/s, una diferencia de 3,43 m son 10 ms. [Witew, §6.3.2, p. 84, ec. 6.3.1][witew] |
| ajusteᵢ = máxⱼ(tⱼ) − tᵢ y separación = máx(t) − mín(t) | **Coincide por deducción** | Al sustituir el ajuste, todas las vías llegan en máx(t). Es la llegada común más temprana que se logra con ajustes no negativos. Se retrasa la vía que llega antes. La caja más cercana puede llegar después si ya tiene más retardo electrónico. La alineación queda referida al receptor elegido. [Witew, §6.3.2, ec. 6.3.1][witew] |

## 3. Fase

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Δφ = φ₂ − φ₁ − 2πfΔt, con +π por inversión de una vía | **Coincide** | Trasladar una señal en el tiempo agrega un factor exp(−j2πfΔt) con la convención indicada. Multiplicar una vía por −1 suma π módulo 2π. Los ejemplos de −36°, −360° y 144° son consistentes. [Vetterli, Kovačević y Goyal, §§3.4.3 y 4.4.3][vetterli] · [NIST DLMF, ec. 4.2.19][euler] |
| Fase envuelta en (−π, π], grados y vueltas | **Coincide por deducción** | La fase se repite cada 2π y el intervalo es una convención de la app. La conversión multiplica por 180/π. A una frecuencia fija, retardos que difieren en múltiplos de 1/f producen la misma fase envuelta, con los demás términos fijos. [NIST DLMF, §4.2(ii), ec. 4.2.19][euler] |

## 4. Nivel de presión sonora

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Lp = 20 log₁₀(p/20 µPa), con p eficaz | **Coincide** | La norma usa 10 log₁₀ del cociente de cuadrados de presiones. Para 1 Pa da 93,98 dB re 20 µPa. Una lectura de amplitud digital requiere calibración para expresarse con esa referencia física. [ISO 80000-8:2020, tabla 1, ítem 8-14, p. 5][iso80000] |
| L(r) = L₀ − 20 log₁₀(r/r₀) | **Coincide** | Al restar la divergencia geométrica a las dos distancias se cancela la constante de referencia. Es el resultado de p ∝ 1/r. La diferencia al duplicar r es −6,02 dB. Para una caja real el uso de 1/r se justifica en campo lejano y libre. [ISO 9613-2:2024, §7.1, ec. 8][iso9613] · [IEC 60268-21:2018, §10.2.1, p. 20][iec21ff] |

## 5. Respuesta al impulso desde un barrido

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Barrido exponencial, H = Y·conj(X)/(abs(X)² + ε) y h = IFFT(H) | **Coincide** | La ISO describe la división espectral y el regreso al dominio temporal por IFFT. El inverso regularizado de Farina tiene el mismo denominador y numerador conjugado. Multiplicarlo por Y aplica ese inverso a la captura. [ISO 18233:2006, anexo B, §§B.3.2 y B.5, figs. B.2–B.3][iso18233] · [Farina, 2007, §3.1, p. 7, ecs. 3–5][farina] |
| ε = 10⁻⁷·máx abs(X)², bordes coseno, 80 Hz–mín(16 kHz, 0,4·fs), 2 s y recorte 40/650 ms | **Sin fuente encontrada** | Las fuentes respaldan el método general. No se encontró respaldo específico para esos parámetros en combinación. Farina muestra otra estrategia de control en los bordes, con ε dependiente de la frecuencia. [Farina, 2007, §3.1, p. 7, fig. 11][farina] |
| t = 0 en el inicio del barrido o en el pico y detección por umbral | **Coincide para la relación de tiempos. Sin fuente encontrada para el protocolo exacto** | Una referencia común conserva diferencias de llegada si la latencia de la cadena es común y estable. Centrar cada toma en su propio pico elimina el desplazamiento entre picos. Un máximo o un cruce de umbral puede representar eventos diferentes de la llegada directa. El umbral específico y el procedimiento de captura de M-Sound siguen sin validación con hardware en la documentación revisada. [Witew, §6.3.2, pp. 84–85, ec. 6.3.1 y discusión de detección][witew] |

## 6. Cobertura geométrica y ángulos

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| W = 2d·tan(θ/2) | **Coincide** | Por triángulos rectángulos, la semianchura es d·tan(θ/2) cuando d es distancia **sobre el eje** hasta un plano perpendicular y los rayos abren simétricamente. Los 20 m del ejemplo se obtienen con d = 10 m y θ = 90°. La cobertura acústica se mide con las dos direcciones a −6 dB en un plano dado y no exige simetría. [Abramson, *Precalculus 2e*, §5.4][triangulo] · [IEC 60268-21:2018, §20.8.1, p. 45][iec21cov] |
| Ejes adelante, derecha y arriba. az = atan2(x′, y′), el = atan2(z′, √(x′² + y′²)) | **Coincide por cambio de convención** | Azimut medido desde +y hacia +x, elevación desde el plano horizontal y roll nulo. Los tres ejes son unitarios y ortogonales. El producto derecha × adelante da arriba. Los valores con prima son proyecciones del desplazamiento sobre dichos ejes. En el polo vertical exacto el azimut queda indeterminado. [Strang y Herman, *Calculus Volume 3*, §§2.3, 2.4 y 2.7, teoremas 2.15–2.16][esfericas] |

## 7. Polar

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Omnidireccional, G = 0 dB | **Coincide** | Un factor direccional constante e igual al del eje se convierte en 0 dB en todas las direcciones. [IEC 60268-21:2018, §§20.3.1–20.3.2, pp. 39–41][iec21dir] |
| G(az, el) = Gh(az) + Gv(el), interpolación y extensión angular | **Sin fuente encontrada** | Sumar dB equivale a multiplicar los dos factores lineales. Eso es válido si se postula separabilidad. La IEC define la ganancia para cada dirección de la esfera y admite medir magnitud y fase. No se encontró sustento para reconstruir en general esa esfera con solo dos cortes, ni para la interpolación circular horizontal y la extensión vertical por extremo elegidas. [IEC 60268-21:2018, §§20.3.1–20.3.2][iec21dir] |
| G(θ) cuadrática con coeficiente −6,02 dB y piso de −40 dB | **Sin fuente encontrada. Difiere en la afirmación de exactitud** | Cada corte usa −20 log₁₀(2) ≈ −6,0206 dB como coeficiente. La función continua alcanza ese valor en la media apertura. La interpolación de una tabla muestreada puede cambiarlo entre nodos. El piso se aplica a cada corte, así que la suma puede llegar a −80 dB. La IEC define la apertura a −6 dB. No se encontró una fuente que prescriba esa forma cuadrática ni ese piso para una caja. [IEC 60268-21:2018, §20.8.1][iec21cov] |

## 8. Mapa de una caja

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| L = L_eje − 20 log₁₀(r/r₀) + G(az, el) | **Coincide** | La presión se obtiene multiplicando el valor de referencia en eje por r₀/r y por el factor de directividad de la dirección. En dB eso da la expresión indicada. Para una caja real aplican las condiciones de campo lejano y el valor direccional a la frecuencia usada. [Kinsler, Frey, Coppens y Sanders, §7.3, p. 177][kinsler] · [IEC 60268-21:2018, §§10.2.1 y 20.3.2][iec21ff] |
| Contorno circular de radio 10 m a −20 dB | **Coincide con condición** | Para L_eje = 0 dB, r₀ = 1 m y G = 0 dB, −20 dB implica una distancia 3D de 10 m. En planta el radio es √(10² − Δz²) m, con Δz en metros, y vale 10 m cuando fuente y malla tienen igual altura. [IEC 60268-21:2018, §10.2.1][iec21ff] · [Strang y Herman, §2.2, distancia y esfera][vectores] |
| Porcentaje del público a partir de puntos de igual peso | **Difiere si se interpreta como porcentaje de área o de personas** | El cálculo es 100·N_dentro/N_finito. Una planta rectangular puede tener nodos de borde con distinta área representada y la malla no contiene densidad de público. AFMG documenta un porcentaje de puntos mapeados como métrica de cobertura. [AFMG, guía EASE Focus 3, §4.5, pp. 54–55][ease-distrib] |

## 9. Suma de cajas en un punto

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Pᵢ = 10^((L_eje+G)/20)·(r₀/rᵢ)·exp[j(φᵢ − 2πf tᵢ)]·sᵢ, con sᵢ = ±1 | **Coincide** | Se obtiene al combinar amplitud de presión normalizada, propagación esférica, fase propia y retardo. Pᵢ es un fasor expresado como cociente de presiones para los dB usados por la app. Una fase de referencia medida a r₀ debe incluir ya −2πf r₀/c si se usa después el trayecto (rᵢ − r₀)/c. La igualdad requiere usar la misma referencia temporal por vía. [Kinsler et al., §§7.2–7.3, pp. 174–177][kinsler] · [Vetterli et al., §4.4.3][vetterli] · [ISO 80000-8:2020, tabla 1, ítem 8-14][iso80000] |
| Coherente: abs(ΣPᵢ)². Incoherente: Σ abs(Pᵢ)². Nivel: 10 log₁₀ de la cuadrática | **Coincide** | La superposición coherente conserva los términos cruzados. La suma incoherente corresponde a términos cruzados medios nulos. Dos contribuciones iguales dan +6,02 dB en fase o +3,01 dB sin correlación, respecto a una sola. [Crocker, cap. 1, §6.4, ecs. 35–35b y ejemplos 1, 3 y 4][crocker] |
| Nulos, peine y caso de 10 m frente a 13,43 m | **Coincide con condiciones** | Para igual amplitud, el nulo exige φ₂ − φ₁ − 2πfΔt ≡ π módulo 2π, contando la polaridad en la fase. Sin desfase inicial, con Δt ≠ 0, f = (2k+1)/(2 abs(Δt)), k = 0, 1, …, y la amplitud relativa es 2 abs(cos(πfΔt)). En el caso a 10 y 13,43 m con c = 343 m/s, 50 Hz es un mínimo y 100 Hz un máximo. Con igual nivel en eje a igual r₀, las contribuciones llegan con distinta amplitud debido a 1/r y el mínimo es finito. Añadir 10 ms iguala la fase asociada al retardo, con fase propia y polaridad iguales. [Ling, Sanny y Moebs, §16.5][ondas] · [§17.4][nulos] · [McCarthy, *Meyer Sound Design Reference*, §2.1, fig. 2.1c][meyer] |

## 10. Curva por frecuencia y bandas

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Curva fₖ = fMin·2^(k/n) | **Coincide por definición de la rejilla** | La razón es 2^(1/n) y cada n pasos se duplica la frecuencia. Es la rejilla de la curva en base 2. La IEC distingue G = 2 del cociente normalizado en base 10. [IEC 61260-1:2014, §5.2.2, nota 2][iec-centro] |
| Tercio de octava: f_c = 1000·10^(k/10), f_inf/sup = f_c·10^(±1/20) | **Coincide** | Con G = 10^(3/10), f_r = 1 000 Hz, b = 3 y k entero, las ecuaciones (2), (4) y (5) dan exactamente esos exponentes. Los centros nominales de rotulado se distinguen de los exactos. [IEC 61260-1:2014, §§5.2–5.5, p. 13][iec-centro] · [IEC 61260-1:2014, §5.6.1, p. 14, y anexo E][iec-bordes] |
| Promedio cuadrático con pesos 1 para rosa y f para blanca | **Coincide como cuadratura. Difiere de una lectura normativa de filtro** | Para Q(f) = abs(P(f))², el cálculo aproxima ∫Q(f)S(f)df / ∫S(f)df dentro de los límites de banda. En u = ln f, df = f·du: S ∝ 1/f da pesos iguales y S constante da pesos proporcionales a f. El denominador normaliza por la excitación de la banda. La IEC también especifica la respuesta y las tolerancias del filtro. [SMPTE ST 2095-1:2023, §§4.9–4.10, p. 5][smpte] · [IEC 61260-1:2014, §§5.7–5.10][iec-bordes] |
| N = limitar(techo(16·ancho·Δt), 16, 8192) | **Sin fuente encontrada** | El máximo intervalo de llegadas da el periodo de interferencia más corto entre pares, 1/Δt, cuando las fases propias son constantes. De ahí sale ancho·Δt como conteo aproximado de ciclos. El factor 16 y los topes son decisiones numéricas. Con frecuencia logarítmica la separación en Hz crece hacia el borde superior y el tope puede reducir la densidad. El error observado de 0,3 dB en un caso es evidencia para ese caso. [McCarthy, *Meyer Sound Design Reference*, §2.1, fig. 2.1c][meyer] |

## 11. Mapa de varias cajas

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Aplicar la suma de la sección 9 o el promedio de la 10 en cada punto | **Coincide por aplicación punto a punto** | La superposición se evalúa en cada receptor. Con una sola contribución a la frecuencia de la polar, la magnitud reproduce la sección 8. Para dos cajas a 500 Hz y 1 ms de diferencia el nulo es exacto en el modelo si las amplitudes coinciden y la fase propia y polaridad son iguales. El cálculo numérico puede dejar un residuo de redondeo. [Crocker, cap. 1, §6.4][crocker] · [AFMG, guía EASE Focus 3, §4.1, p. 50, referencia de contexto para mapas][ease-mapa] |
| Excluir −∞ del mínimo y del porcentaje. Tope de 20 millones de evaluaciones | **Sin fuente encontrada** | Son decisiones de implementación. La fracción que devuelve el porcentaje se refiere a los puntos de nivel finito. Un nulo ideal excluido cambia el denominador. Es distinto de la convención de las métricas por área de la sección 16. El promedio en banda conserva mínimos y máximos según ancho, excitación y retardo. |

## 12. Predicción frente a medición

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| H(f) = Σ h[n]·exp(−j2πfn/fs) en las frecuencias solicitadas | **Coincide** | Es la DTFT de la secuencia finita evaluada en ω = 2πf/fs. Una FFT fija suele entregar solo sus frecuencias de rejilla. Un impulso unitario en n = 48 a fs = 48 kHz tiene módulo 1 y fase −2πf·1 ms, módulo 2π. La evaluación directa sigue sujeta a precisión numérica. [Vetterli et al., §§3.4.1 y 3.6.1, pp. 216–217 y 252–254][vetterli] |
| Mismos nodos y pesos. Diferencia centrada, máximo absoluto y RMS | **Coincide por deducción para la aritmética. Sin fuente encontrada para el protocolo completo** | Para bandas finitas en ambos resultados, la media de las diferencias en dB es el desplazamiento constante que minimiza la suma de errores cuadrados. Con residuos e_b, las salidas son máx abs(e_b) y √(Σe_b²/N), en dB. Las parejas no finitas quedan fuera de esos agregados. No se encontró una norma o criterio validado que fije ese protocolo para aceptar mediciones reales. [Vetterli et al., apéndice 2.B, p. 144, ecs. 2.225a–b][vetterli-mc] |
| Ventana temporal antes de las reflexiones | **Coincide** | La separación del sonido directo mediante una ventana de impulso está descrita para campo libre simulado. Al acortar la ventana se pierde resolución en frecuencia. El resultado simulado de 0,5 dB que cita el proyecto corresponde al ejemplo documentado. [IEC 60268-21:2018, §9.4, p. 17][iec21gate] |

## 13. Geometría del arreglo

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| eₖ₊₁ = eₖ − αₖ. Vectores a y b. Iₖ, Cₖ y Sₖ₊₁ | **Coincide como geometría del modelo. Sin fuente encontrada para herrajes reales** | a y b son unitarios, su producto escalar es 0 y para e = 0 se obtiene a = h y b = −u. Sumar H·b llega al borde inferior. Restar d·a desde la mitad de la cara coloca el centro detrás. Igualar Sₖ₊₁ a Iₖ aplica la bisagra frontal sin separación. El uso de ángulos mecánicos entre cajas está documentado, pero la posición de la bisagra y del centro requiere datos del modelo comercial. [Strang y Herman, §§2.2–2.3][vectores] · [AFMG, guía EASE Focus 3, §2.13, p. 35][ease-splay] |
| R = H/(2 sen(α/2)) y ejemplo a 10° | **Coincide con condiciones** | Con α constante y positivo, H es la cuerda que subtiende α. Para α = 0 la columna es recta. Si e₀ = 0 y el segundo elemento apunta a −10°, el desplazamiento longitudinal de su centro frente al borde superior es −(H/2)·sen 10° − d·cos 10°. El ejemplo de la sección corresponde a d = 0 para esa componente. [Abramson, §5.4][triangulo] |
| 64 elementos y límites de ángulo | **Sin fuente encontrada** | Son límites del modelo. Los valores permitidos por un herraje comercial son específicos del fabricante. |

## 14. Elemento sintético y motor del arreglo

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| Dv = sen(x)/x, x = πHf·sen(el)/c | **Coincide** | La integración de una línea recta y uniforme, excitada en fase, da sen(v)/v con v = (kH/2)·sen(el), k = 2πf/c. En x = 0 su límite es 1. Cuando x está entre π y 2π el factor es negativo y aporta π de fase. Es una directividad de campo lejano. [Kinsler et al., §7.3, pp. 176–178, figs. 7.3.1–7.3.3][kinsler] |
| D = Dh·Dv y Pᵢ = AᵢDᵢ(r₀/rᵢ)·exp[j(φᵢ − 2πftᵢ)]·sᵢ | **Coincide para el fasor. Sin fuente encontrada para la separabilidad general** | El campo lejano factoriza propagación y directividad. En este modelo una polar horizontal de magnitud multiplica a la directividad vertical. La suma coherente y la incoherente siguen la sección 9. En ambos modos corresponde evaluar la banda si el módulo de D depende de f. Con ocho contribuciones iguales en fase hay +18,06 dB. La regla de muestreo y el tope de 60 millones son propios de la app. [Kinsler et al., §§7.2–7.3][kinsler] · [Crocker, cap. 1, §6.4][crocker] |
| Equivalencia de N segmentos y línea de longitud L = N·H. Primer nulo en sen θ = λ/L | **Coincide en el límite de campo lejano del arreglo** | Los segmentos deben ser rectos, contiguos, de igual excitación y fase, con la misma normalización. El primer nulo de la línea uniforme es visible cuando λ/L ≤ 1. El motor trata cada elemento desde su centro con distancia exacta y patrón de campo lejano. La equivalencia con la integral de la línea completa resulta al aproximar 1/r común y linealizar las diferencias de recorrido en campo lejano del conjunto. [Kinsler et al., §7.3, pp. 176–178][kinsler] · [Urban, Heil y Bauman, *Wavefront Sculpture Technology*, AES 111, 2001, §3, fig. 6][wst] |

## 15. Corte vertical y perfil frente–fondo

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| P = origen + u·(sen az, cos az, 0) + z·arriba | **Coincide con el origen en planta** | Es la parametrización de un plano por dos direcciones ortogonales. Con z como altura absoluta, el origen en la fórmula debe ser (x₀,y₀,0), como hace el cálculo. Si se representa un origen 3D con altura z₀, el desplazamiento vertical es z − z₀. [Strang y Herman, §§2.5 y 2.7][plano] |
| Perfil con z fijo. Caída = 20 log₁₀(r_fondo/r_frente) para una fuente omnidireccional | **Coincide por deducción** | El perfil es una recta horizontal dentro del plano. Restar los dos niveles de la sección 4 da la caída positiva cuando r_fondo > r_frente. Las distancias de la ecuación van en 3D desde la fuente a cada receptor. El código toma como fondo el último punto muestreado, que puede quedar antes de `hasta` si el intervalo no es múltiplo del paso. [Strang y Herman, §2.5][plano] · [IEC 60268-21:2018, §10.2.1][iec21ff] |

## 16. Uniformidad y comparación A/B

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| wᵢ = (xᵢ₊₁ − xᵢ₋₁)/2, media celda al borde, peso 2D = wx·wy | **Coincide por deducción para ejes con al menos dos nodos** | Al sumar las contribuciones trapezoidales de los intervalos adyacentes se obtiene el peso interior. Aplicar la regla en x y en y da el producto de pesos. El código asigna un ancho de 1 m cuando un eje tiene un único nodo. Además, el área integrada termina en los últimos nodos, que pueden quedar antes del borde solicitado. Esas dos condiciones merecen quedar explícitas. [NIST DLMF, §3.5(i), ecs. 3.5.1–3.5.2][trapecio] |
| Primer nivel con peso acumulado ≥ p % y política de nulos | **Coincide como extensión ponderada. Sin fuente encontrada para la política acústica** | Se invierte la distribución empírica formada con los pesos de área, sin interpolar, por analogía con el cuantil muestral tipo 1. El código admite −∞ y excluye NaN, +∞ y pesos nulos del percentil. Cuando P10 = P90 = −∞ su diferencia es indeterminada y el cálculo produce NaN. [Hyndman y Fan, 1996, §1, pp. 361–362, definición 1][hyndman] |
| P90 − P10, mínimo finito, porcentajes por área y B − A | **Sin fuente encontrada** | Las cantidades son métricas definidas por el proyecto. AFMG presenta una métrica de distribución de SPL sobre puntos del mapa, sin establecer esos indicadores como norma. Usar la misma audiencia, excitación, espectro y modo controla las condiciones de la comparación. La compatibilidad de referencias de nivel también importa para interpretar diferencias de dB. [AFMG, guía EASE Focus 3, §4.5, pp. 54–55][ease-distrib] |

## 17. Perfil comercial

| Fórmula o afirmación | Veredicto | Hallazgo y fuente |
|---|---|---|
| D = 10^(G/20)·exp(jφ) y respuesta relativa en eje de 0 dB y 0° | **Coincide si se explicita la unidad de fase** | El factor direccional complejo relativo al eje es unitario en el eje. Para φ declarado en grados, la escritura explícita es D = 10^(G/20)·exp(jπφ/180). El código sí hace la conversión. [IEC 60268-21:2018, §§20.3.1–20.3.2][iec21dir] · [NIST DLMF, ec. 4.2.19][euler] |
| G = Gh + Gv y φ = φh + φv | **Sin fuente encontrada** | Es la forma polar del producto de dos factores complejos, válida bajo el supuesto de separabilidad. La IEC define una respuesta direccional compleja para cada dirección, y dos cortes no fijan los valores de toda la esfera. [IEC 60268-21:2018, §§20.2.1 y 20.3.1][iec21dir] |
| Interpolación lineal en ángulo y log(f), valor del extremo fuera de datos, JSON y referencia de fase | **Sin fuente encontrada** | Son decisiones del formato de M-Sound. La interpolación de fase envuelta puede inventar un giro. Por ejemplo, el promedio de +179° y −179° da 0° por aritmética directa, aunque ambas fases están cerca de 180°. El código mantiene también el extremo horizontal fuera de los nodos, lo que puede dejar una discontinuidad al cruzar ±180°. El proyecto documenta que faltan datos del fabricante y respuesta en eje dependiente de frecuencia. [IEC 60268-21:2018, §§20.2.1 y 20.3.1][iec21dir] · [NIST DLMF, §4.2(ii)][euler] |

## Correcciones propuestas

1. **§§2–4.** Indicar que el ajuste se añade a la vía que llega primero después de considerar los retardos existentes. Explicitar que la fase se expresa módulo 2π y que el nivel absoluto usa presión RMS y la referencia de 20 µPa. Limitar el uso de 1/r para cajas reales a condiciones de campo libre y lejano.
2. **§5.** Distinguir la ecuación de inversión regularizada y la ventana espectral de la app. Documentar ε, bordes, recortes y detector como parámetros elegidos. Verificar con capturas reales la estabilidad de la latencia, la repetibilidad de la primera llegada y el efecto del ruido y las reflexiones.
3. **§§6–8.** Definir d sobre el eje y el plano perpendicular del croquis. Describir la condición de igual altura en el contorno de radio 10 m. Llamar al porcentaje de la malla «porcentaje de puntos finitos en rango». En la polar, distinguir la fórmula continua de la tabla interpolada, aclarar el piso por corte y describir el modelo separable como aproximación.
4. **§§9 y 11.** Definir la referencia de amplitud y fase de cada fasor, y las condiciones de igual amplitud y oposición de fase para los nulos. Mantener explícita la diferencia entre nulo ideal, residuo numérico y nivel sin dato. Mostrar cuántos puntos quedan fuera del denominador del porcentaje.
5. **§10.** Registrar la verificación de centros, límites y nombres nominales IEC. Identificar la salida como promedio cuadrático normalizado con banda ideal y especificar la excitación. Comprobar la regla de muestreo contra refinamiento de la malla de frecuencias, en especial cerca del tope. Reservar cualquier afirmación de conformidad del filtro para una prueba de tolerancias.
6. **§12.** Informar cuántas bandas finitas entran al centrado y a las métricas. Indicar la duración efectiva de la ventana y el intervalo de frecuencias utilizable. Mantener el criterio de aceptación como pendiente de validación con capturas reales.
7. **§§13–15.** Añadir las condiciones del ejemplo de 10° y del límite de campo lejano para la línea de N elementos. Documentar el origen en planta y la coordenada del último receptor del perfil. Verificar bisagra, separaciones, centro acústico y ángulos con la documentación del arreglo que se vaya a modelar.
8. **§16.** Precisar el área que representan los nodos cuando el paso queda corto en un borde o hay un único nodo en un eje. Definir salidas para ausencia de niveles finitos, diferencias indeterminadas entre infinitos y comparación de escalas incompatibles. Documentar P90 − P10 como métrica del proyecto.
9. **§17.** Escribir la conversión de grados a radianes en la fórmula. Especificar continuidad y referencia de fase antes de interpolar, además del tratamiento de la unión en ±180°. Solicitar al fabricante datos complejos por dirección y frecuencia, referencia de medición y respuesta en eje para ampliar o verificar el modelo.
10. **§1.** Conservar la fórmula lineal como estimación. Fijar un intervalo solo tras definir el error admisible y contrastarlo con un modelo de referencia para las condiciones de uso.

## Fuentes y ediciones consultadas

- Samuel J. Ling, Jeff Sanny y William Moebs. *University Physics Volume 1*, edición de OpenStax (2016). §§16.5, 17.2 y 17.4. [Interferencia de ondas][ondas] · [Velocidad del sonido][onda] · [Interferencia sonora, §17.4](https://openstax.org/books/university-physics-volume-1/pages/17-4-normal-modes-of-a-standing-sound-wave)
- Ingo B. Witew. *Measurements in Room Acoustics — Uncertainties and Influence of the Measurement Position*. Edición de Logos Verlag Berlin, Aachener Beiträge zur Akustik 37 (2022). §6.3.2, pp. 84–85. [Texto de la publicación][witew]
- ISO. *ISO 80000-8:2020, Quantities and units — Part 8: Acoustics*, 2.ª ed. (2020). Tabla 1, ítem 8-14, p. 5. [Vista de la norma][iso80000]
- ISO. *ISO 9613-2:2024, Acoustics — Attenuation of sound during propagation outdoors — Part 2: Engineering method for the prediction of sound pressure levels outdoors*, 2.ª ed. (2024). §7.1, ec. 8. [Cláusula en la edición BS ISO][iso9613]
- ISO. *ISO 18233:2006, Acoustics — Application of new measurement methods in building and room acoustics*, 1.ª ed. (2006). Anexo B, §§B.3.2 y B.5, figs. B.2–B.3. [Anexo en la edición BS EN ISO][iso18233]
- IEC. *IEC 60268-21:2018, Sound system equipment — Part 21: Acoustical (output-based) measurements*, 1.ª ed. (2018). §§9.4, 10.2.1, 20.2.1, 20.3.1, 20.3.2 y 20.8.1. [Ficha IEC](https://webstore.iec.ch/en/publication/28687) · [Campo libre simulado][iec21gate] · [Campo lejano][iec21ff] · [Directividad][iec21dir] · [Apertura][iec21cov]
- IEC. *IEC 61260-1:2014, Electroacoustics — Octave-band and fractional-octave-band filters — Part 1: Specifications*, 1.ª ed. (2014). §§5.2–5.10 y anexo E. [Ficha IEC](https://webstore.iec.ch/en/publication/5063) · [Centros y referencia][iec-centro] · [Límites de banda y características del filtro][iec-bordes]
- Angelo Farina. *Advancements in Impulse Response Measurements by Sine Sweeps*. AES 122.ª Convención, Viena (2007). §3.1, p. 7, ecs. 3–5 y fig. 11. [Copia del autor][farina]
- Lawrence E. Kinsler, Austin R. Frey, Alan B. Coppens y James V. Sanders. *Fundamentals of Acoustics*, 4.ª ed., Wiley (2000). §§7.2–7.3, pp. 174–178. [Ficha editorial](https://www.wiley.com/en-us/Fundamentals%2Bof%2BAcoustics%2C%2B4th%2BEdition-p-9780471847892) · [Texto consultado][kinsler]
- Malcolm J. Crocker. «Fundamentals of Acoustics, Noise, and Vibration». En *Handbook of Noise and Vibration Control*, 1.ª ed., Wiley (2007). Cap. 1, §6.4, ecs. 35–35b y ejemplos 1, 3 y 4. [Capítulo publicado por Wiley][crocker]
- Bob McCarthy. *Meyer Sound Design Reference for Sound Reinforcement*, Meyer Sound Laboratories (copyright 1997 en la portada, 1998 en la introducción). §2.1, fig. 2.1c. [Texto del manual][meyer]
- Marcel Urban, Christian Heil y Paul Bauman. *Wavefront Sculpture Technology*. AES 111.ª Convención, Nueva York (2001). §3, fig. 6. [Publicación de la AES][wst]
- SMPTE. *ST 2095-1:2023, Calibration Reference Wideband Digital Pink Noise Signal*, revisión de la edición 2015 (2023). §§4.9–4.10, p. 5. [Texto de SMPTE][smpte]
- Martin Vetterli, Jelena Kovačević y Vivek K. Goyal. *Foundations of Signal Processing*, Cambridge University Press (2014), versión abierta 1.1. §§3.4.1, 3.4.3, 3.6.1 y 4.4.3 y apéndice 2.B, p. 144. [Edición abierta de los autores][vetterli] · [Mínimos cuadrados][vetterli-mc]
- Jay Abramson y colaboradores. *Precalculus 2e*, 2.ª ed., OpenStax (2021). §5.4, funciones trigonométricas en triángulos rectángulos. [Texto de la editorial][triangulo]
- Gilbert Strang y Edwin «Jed» Herman. *Calculus Volume 3*, edición de OpenStax (2016). §§2.2–2.5 y 2.7. [Vectores][vectores] · [Producto escalar](https://openstax.org/books/calculus-volume-3/pages/2-3-the-dot-product) · [Producto cruz](https://openstax.org/books/calculus-volume-3/pages/2-4-the-cross-product) · [Planos][plano] · [Coordenadas esféricas][esfericas]
- NIST. *Digital Library of Mathematical Functions*, edición en línea. §3.5(i), ecs. 3.5.1–3.5.2 y §4.2(ii), ec. 4.2.19. [Cuadratura][trapecio] · [Fórmula de Euler][euler]
- Rob J. Hyndman y Yanan Fan. «Sample Quantiles in Statistical Packages». *The American Statistician*, 50(4), 361–365 (1996). §1, definición 1. [Copia del autor][hyndman]
- AFMG Technologies. *EASE Focus 3 — User’s Guide*, revisión 3 (febrero de 2019). §§2.13, 4.1 y 4.5. [Ángulos entre cajas][ease-splay] · [Mapas][ease-mapa] · [Distribución de niveles][ease-distrib]

[onda]: https://openstax.org/books/university-physics-volume-1/pages/17-2-speed-of-sound
[ondas]: https://openstax.org/books/university-physics-volume-1/pages/16-5-interference-of-waves
[nulos]: https://openstax.org/books/university-physics-volume-1/pages/17-4-normal-modes-of-a-standing-sound-wave
[witew]: https://www.logos-verlag.de/ebooks/OA/978-3-8325-5529-0.pdf#page=100
[iso80000]: https://cdn.standards.iteh.ai/samples/101006/3849ca3add4846de81162072125a7c8b/ISO-80000-8-2020.pdf#page=9
[iso9613]: https://gat04-live-1517c8a4486c41609369c68f30c8-aa81074.divio-media.org/filer_public/99/e7/99e73316-d797-4ed4-bc7f-60d0114e8c9f/cd843_british_standard_iso_9613-2_2024_acoustics__attenuation_of_sound_during_propagation_outdoors_part_2_engineering_method_for_the_prediction_of_sound_pressure_levels_outdoors_bsi.pdf#page=16
[iso18233]: https://higiene.unex.es/Bibliogr/ISO_BS_USDA/ISO_BS/BS%20EN%20ISO/BS%20EN%20ISO%2018233-2006.pdf#page=32
[iec21gate]: https://iso.ieclist.ink/iec/IEC%2060268-21-2018%20PDF.pdf#page=19
[iec21ff]: https://iso.ieclist.ink/iec/IEC%2060268-21-2018%20PDF.pdf#page=22
[iec21dir]: https://iso.ieclist.ink/iec/IEC%2060268-21-2018%20PDF.pdf#page=42
[iec21cov]: https://iso.ieclist.ink/iec/IEC%2060268-21-2018%20PDF.pdf#page=47
[iec-centro]: https://preview.sist.si/sist-preview/13383/3c4ae3e762b540cc8111744cb8f0ae8e/IEC-61260-1-2014.pdf#page=15
[iec-bordes]: https://previewnorm.com/iec/IEC%2061260-1-2014%20PDF.pdf#page=16
[farina]: https://www.angelofarina.it/Public/papers/226-AES122.pdf#page=7
[kinsler]: https://www.academia.edu/37532940/Fundamentals_of_Acoustics_L_Kinsler
[crocker]: https://catalogimages.wiley.com/images/db/pdf/9780471395997.excerpt.pdf#page=12
[meyer]: https://www.cieri.net/Documenti/Altri%20marchi/Meyer%20-%20Sound%20design%20reference%20for%20sound%20reinforcement.pdf
[wst]: https://aes.org/publications/elibrary-page/9813.pdf#page=4
[smpte]: https://pub.smpte.org/latest/st2095-1/st2095-1-2023.pdf#page=5
[vetterli]: https://www.fourierandwavelets.org/FSP_v1.1_2014.pdf
[vetterli-mc]: https://fourierandwavelets.org/FSP_v1.1_2014.pdf#page=165
[triangulo]: https://openstax.org/books/precalculus-2e/pages/5-4-right-triangle-trigonometry
[vectores]: https://openstax.org/books/calculus-volume-3/pages/2-2-vectors-in-three-dimensions
[plano]: https://openstax.org/books/calculus-volume-3/pages/2-5-equations-of-lines-and-planes-in-space
[esfericas]: https://openstax.org/books/calculus-volume-3/pages/2-7-cylindrical-and-spherical-coordinates
[trapecio]: https://dlmf.nist.gov/3.5.i
[euler]: https://dlmf.nist.gov/4.2.E19
[hyndman]: https://robjhyndman.com/papers/sample_quantiles.pdf
[ease-splay]: https://www.afmg.eu/sites/default/files/2021-09/EASE%20Focus%203%20User%27s%20Guide.pdf#page=35
[ease-mapa]: https://www.afmg.eu/sites/default/files/2021-09/EASE%20Focus%203%20User%27s%20Guide.pdf#page=50
[ease-distrib]: https://www.afmg.eu/sites/default/files/2021-09/EASE%20Focus%203%20User%27s%20Guide.pdf#page=55
