// Uniformidad de la cobertura y comparación A/B de dos configuraciones. Etapa 4 (P3).
//
// Ponderación por área: cada punto de la malla representa la celda que lo rodea. En los bordes
// la celda es la mitad (regla del trapecio):  wᵢ = (xᵢ₊₁ − xᵢ₋₁)/2, con media celda en los
// extremos;  peso del punto = wx·wy (m²).
// Nota: porcentajeEnRango de la Etapa 2 cuenta cada punto igual. Aquí se pondera por área.
//
// Percentil ponderado Pp: se ordenan los niveles de menor a mayor y se toma el PRIMER nivel cuyo
// peso acumulado alcanza p % del área total (sin interpolar).
// Los nulos totales (−∞ dB) SÍ cuentan en los percentiles (ese público existe y no oye nada),
// pero no en el mínimo, que es el menor nivel finito. Los puntos sin nivel (NaN) no cuentan.
//
// Dispersión = P90 − P10 (dB): cuanto menor, más uniforme. Se compara junto con el nivel
// mínimo, porque un sistema puede ser uniforme y a la vez débil.
// Casos límite: si más del 10 % del área está en nulo total, P10 = −∞ y la dispersión es +∞.
// Si todo está en nulo, no hay mínimo ni máximo finitos (NaN) y la dispersión es NaN.

import { NOMBRE_EXCITACION } from "./bandas.ts";
import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import { NOMBRE_MODO, type ModoSuma } from "./interferencia.ts";
import type { Malla, Mapa } from "./mapa.ts";
import type { Espectro } from "./mapa_multi.ts";
import { describirEspectro, mapaArreglo, type FuenteArreglo, type MapaArreglo } from "./motor_arreglo.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito } from "./validacion.ts";

/** Número con coma decimal, como se escribe en Colombia. */
const es = (x: number) => String(x).replace(".", ",");

export interface Rango {
  /** dB */
  minimo: number;
  /** dB */
  maximo: number;
}

/** Percentil p (0 a 100) ponderado. Ignora los NaN; −∞ cuenta como el nivel más bajo. */
export function percentilPonderado(valores: ArrayLike<number>, pesos: ArrayLike<number>, p: number): number {
  return percentilesPonderados(valores, pesos, [p])[0];
}

/** Varios percentiles a la vez: ordena los datos una sola vez. */
export function percentilesPonderados(valores: ArrayLike<number>, pesos: ArrayLike<number>, ps: number[]): number[] {
  for (const p of ps) {
    exigirFinito(p, "Percentil");
    if (p < 0 || p > 100) throw new ErrorDeEntrada("Percentil", "Percentil: debe estar entre 0 y 100.");
  }
  if (valores.length !== pesos.length) throw new ErrorDeEntrada("Pesos", "Pesos: hace falta uno por valor.");
  const pares: [number, number][] = [];
  let total = 0;
  for (let k = 0; k < valores.length; k++) {
    const w = pesos[k];
    if (!Number.isFinite(w) || w < 0) throw new ErrorDeEntrada("Pesos", `Pesos: el peso ${k + 1} debe ser un número ≥ 0.`);
    if (Number.isNaN(valores[k]) || valores[k] === Infinity || w === 0) continue;
    pares.push([valores[k], w]);
    total += w;
  }
  if (total === 0) throw new ErrorDeEntrada("Valores", "Valores: no hay ningún punto con nivel.");
  pares.sort((a, b) => a[0] - b[0]);
  return ps.map(p => {
    const objetivo = (p / 100) * total;
    let acumulado = 0;
    for (const [v, w] of pares) {
      acumulado += w;
      if (acumulado >= objetivo * (1 - 1e-12)) return v;
    }
    return pares[pares.length - 1][0];
  });
}

/** Ancho de la celda de cada coordenada (regla del trapecio). */
function anchos(eje: Float64Array): Float64Array {
  const n = eje.length;
  if (n === 1) return Float64Array.of(1);
  return Float64Array.from(eje, (_, i) => ((i < n - 1 ? eje[i + 1] : eje[i]) - (i > 0 ? eje[i - 1] : eje[i])) / 2);
}

/** Área (m²) que representa cada punto de un mapa; mismo orden que `niveles`. */
export function pesosDeArea(mapa: Pick<Mapa, "xs" | "ys">): Float64Array {
  const wx = anchos(mapa.xs), wy = anchos(mapa.ys);
  const w = new Float64Array(wx.length * wy.length);
  for (let j = 0; j < wy.length; j++) for (let i = 0; i < wx.length; i++) w[j * wx.length + i] = wx[i] * wy[j];
  return w;
}

export interface ResumenUniformidad {
  p10: number;
  p50: number;
  p90: number;
  /** P90 − P10, dB */
  dispersion: number;
  /** menor nivel finito, dB; NaN si todo está en nulo */
  minimo: number;
  /** mayor nivel finito, dB; NaN si todo está en nulo */
  maximo: number;
  /** % del área con nivel dentro del rango */
  porcentajeEnRango: number;
  /** % del área en nulo total (−∞) */
  porcentajeNulos: number;
  /** m² con nivel definido */
  area: number;
  rango: Rango;
}

export function resumenUniformidad(mapa: Mapa, rango: Rango): ResumenUniformidad {
  exigirFinito(rango?.minimo, "Rango mínimo (dB)");
  exigirFinito(rango.maximo, "Rango máximo (dB)");
  if (rango.maximo < rango.minimo) throw new ErrorDeEntrada("Rango", "Rango: el máximo debe ser mayor o igual que el mínimo.");
  const pesos = pesosDeArea(mapa);
  let area = 0, dentro = 0, nulos = 0, minimo = Infinity, maximo = -Infinity;
  mapa.niveles.forEach((n, k) => {
    if (Number.isNaN(n)) return;
    area += pesos[k];
    if (n === -Infinity) { nulos += pesos[k]; return; }
    minimo = Math.min(minimo, n); maximo = Math.max(maximo, n);
    if (n >= rango.minimo && n <= rango.maximo) dentro += pesos[k];
  });
  const [p10, p50, p90] = percentilesPonderados(mapa.niveles, pesos, [10, 50, 90]);
  const hayFinitos = minimo !== Infinity;
  return {
    p10, p50, p90, dispersion: p90 - p10, // −∞ − (−∞) = NaN; finito − (−∞) = +∞
    minimo: hayFinitos ? minimo : Number.NaN, maximo: hayFinitos ? maximo : Number.NaN,
    area, rango: { ...rango },
    porcentajeEnRango: (100 * dentro) / area,
    porcentajeNulos: (100 * nulos) / area,
  };
}

export interface ComparacionAB {
  a: ResumenUniformidad;
  b: ResumenUniformidad;
  /** B − A, dB (o puntos porcentuales para los porcentajes) */
  diferencia: { p10: number; p90: number; dispersion: number; minimo: number; porcentajeEnRango: number };
  /** descripción de lo que comparten: audiencia, espectro y modo */
  condiciones: string[];
  procedencia: { a: Procedencia; b: Procedencia; comparacion: Procedencia };
}

function mismaMalla(a: Malla, b: Malla): boolean {
  return (["xMin", "xMax", "yMin", "yMax", "paso", "alturaOido"] as const).every(k => a[k] === b[k]);
}

function mismoEspectro(a: Espectro, b: Espectro): boolean {
  if (a.tipo !== b.tipo) return false;
  if (a.tipo === "frecuencia" && b.tipo === "frecuencia") return a.frecuencia === b.frecuencia;
  if (a.tipo === "banda" && b.tipo === "banda") {
    return a.excitacion === b.excitacion && a.banda.inferior === b.banda.inferior && a.banda.superior === b.banda.superior;
  }
  return false;
}

/** Compara dos mapas. Exige la MISMA audiencia, la misma banda o frecuencia, la misma excitación y el mismo modo. */
export function compararMapas(a: MapaArreglo, b: MapaArreglo, rango: Rango): ComparacionAB {
  if (!mismaMalla(a.malla, b.malla)) {
    throw new ErrorDeEntrada("Audiencia", "Audiencia: A y B deben calcularse sobre la misma zona, paso y altura de oído.");
  }
  if (!mismoEspectro(a.espectro, b.espectro)) {
    throw new ErrorDeEntrada("Espectro", "Espectro: A y B deben usar la misma frecuencia, o la misma banda y la misma excitación.");
  }
  if (a.modo !== b.modo) throw new ErrorDeEntrada("Modo", "Modo: A y B deben usar el mismo tipo de suma.");
  const ra = resumenUniformidad(a, rango), rb = resumenUniformidad(b, rango);
  const m = a.malla;
  const condiciones = [
    `Audiencia: x de ${es(m.xMin)} a ${es(m.xMax)} m, y de ${es(m.yMin)} a ${es(m.yMax)} m, paso ${es(m.paso)} m, oído a ${es(m.alturaOido)} m.`,
    describirEspectro(a.espectro),
    `Suma: ${NOMBRE_MODO[a.modo]}.`,
    `Rango de nivel: de ${es(rango.minimo)} a ${es(rango.maximo)} dB.`,
  ];
  return {
    a: ra, b: rb, condiciones,
    diferencia: {
      p10: rb.p10 - ra.p10, p90: rb.p90 - ra.p90, dispersion: rb.dispersion - ra.dispersion,
      minimo: rb.minimo - ra.minimo, porcentajeEnRango: rb.porcentajeEnRango - ra.porcentajeEnRango,
    },
    procedencia: {
      a: a.procedencia, b: b.procedencia,
      comparacion: procedencia(
        a.procedencia.origen === b.procedencia.origen ? a.procedencia.origen : "modelo_ideal",
        a.procedencia.escala === "calibrada" && b.procedencia.escala === "calibrada" ? "calibrada" : "relativa",
        [
          ...condiciones,
          "Percentiles ponderados por área (regla del trapecio), sin interpolar. Los nulos totales cuentan en P10.",
          "Dispersión = P90 − P10. Compárala junto con el nivel mínimo.",
          ...(a.espectro.tipo === "banda" ? [`Misma excitación en A y B: ${NOMBRE_EXCITACION[a.espectro.excitacion]}.`] : []),
        ]),
    },
  };
}

/** Calcula A y B con exactamente las mismas condiciones y los compara. */
export function compararArreglos(
  fuentesA: FuenteArreglo[], fuentesB: FuenteArreglo[], malla: Malla, espectro: Espectro, modo: ModoSuma, rango: Rango,
  c = VELOCIDAD_SONIDO_DEFECTO,
): ComparacionAB & { mapaA: MapaArreglo; mapaB: MapaArreglo } {
  const mapaA = mapaArreglo(fuentesA, malla, espectro, modo, c);
  const mapaB = mapaArreglo(fuentesB, malla, espectro, modo, c);
  return { ...compararMapas(mapaA, mapaB, rango), mapaA, mapaB };
}
