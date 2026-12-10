// Mapa de nivel de UNA caja sobre una malla de audiencia, a una frecuencia.
//
// En cada punto de la malla (a la altura de oído):
//   L = L_eje − 20·log₁₀(r / r₀) + G(az, el)
//   L_eje = nivel en el eje a la distancia r₀; G = ganancia de la polar (dB, 0 en el eje).
// Campo directo, fuente puntual, sin reflexiones ni absorción del aire.

import { angulosDesdeCaja, type Orientacion } from "./cobertura.ts";
import { exigirPunto, type Punto3D } from "./geometria.ts";
import { gananciaPolar, type Polar } from "./polar.ts";
import { procedencia, type Escala, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

export const MAXIMO_PUNTOS = 1_000_000;

export interface Malla {
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  /** separación entre puntos, m */
  paso: number;
  /** altura de oído (z de todos los puntos), m */
  alturaOido: number;
}

export interface CajaEnMapa {
  posicion: Punto3D;
  orientacion: Orientacion;
  /** Nivel en el eje a `distanciaReferencia` (dB SPL si escala calibrada; dB relativos si no). */
  nivelEje: number;
  /** r₀, m */
  distanciaReferencia: number;
  escala: Escala;
}

export interface Mapa {
  xs: Float64Array;
  ys: Float64Array;
  /** Fila j (y = ys[j]), columna i (x = xs[i]) → niveles[j * xs.length + i]. NaN donde r = 0. */
  niveles: Float64Array;
  frecuencia: number;
  minimo: number;
  maximo: number;
  procedencia: Procedencia;
}

function ejes(min: number, max: number, paso: number): Float64Array {
  const n = Math.floor((max - min) / paso + 1e-9) + 1;
  return Float64Array.from({ length: n }, (_, i) => min + i * paso);
}

export function puntosDeMalla(m: Malla): { xs: Float64Array; ys: Float64Array } {
  for (const k of ["xMin", "xMax", "yMin", "yMax", "alturaOido"] as const) exigirFinito(m?.[k], `Malla ${k} (m)`);
  exigirPositivo(m.paso, "Malla paso (m)");
  if (m.xMax <= m.xMin || m.yMax <= m.yMin) {
    throw new ErrorDeEntrada("Malla", "Malla: el máximo debe ser mayor que el mínimo en x y en y.");
  }
  const nx = Math.floor((m.xMax - m.xMin) / m.paso + 1e-9) + 1;
  const ny = Math.floor((m.yMax - m.yMin) / m.paso + 1e-9) + 1;
  if (nx * ny > MAXIMO_PUNTOS) {
    throw new ErrorDeEntrada("Malla", `Malla: ${nx * ny} puntos supera el máximo de ${MAXIMO_PUNTOS}. Aumenta el paso.`);
  }
  return { xs: ejes(m.xMin, m.xMax, m.paso), ys: ejes(m.yMin, m.yMax, m.paso) };
}

export function mapaUnaCaja(caja: CajaEnMapa, polar: Polar, malla: Malla): Mapa {
  exigirPunto(caja?.posicion, "Posición de la caja");
  exigirFinito(caja.nivelEje, "Nivel en el eje (dB)");
  exigirPositivo(caja.distanciaReferencia, "Distancia de referencia r₀ (m)");
  const { xs, ys } = puntosDeMalla(malla);
  const niveles = new Float64Array(xs.length * ys.length);
  let minimo = Infinity, maximo = -Infinity;
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const a = angulosDesdeCaja(caja.posicion, caja.orientacion, { x: xs[i], y: ys[j], z: malla.alturaOido });
      const nivel = a.distancia === 0
        ? Number.NaN
        : caja.nivelEje - 20 * Math.log10(a.distancia / caja.distanciaReferencia) + gananciaPolar(polar, a.azimut, a.elevacion);
      niveles[j * xs.length + i] = nivel;
      if (Number.isFinite(nivel)) { minimo = Math.min(minimo, nivel); maximo = Math.max(maximo, nivel); }
    }
  }
  return {
    xs, ys, niveles, frecuencia: polar.frecuencia, minimo, maximo,
    procedencia: procedencia(polar.procedencia.origen, caja.escala, [
      "Campo directo de una sola caja, fuente puntual, sin reflexiones ni absorción del aire.",
      `Frecuencia única: ${polar.frecuencia} Hz (sin promediar por banda).`,
      `Polar: ${polar.nombre}.`,
      ...polar.procedencia.supuestos,
      ...(caja.escala === "relativa" ? ["Nivel relativo: no son dB SPL."] : []),
    ]),
  };
}

export interface Cobertura {
  /** % de puntos válidos de la malla con nivel dentro de [min, max] */
  porcentaje: number;
  dentro: number;
  validos: number;
}

/** Porcentaje del público (puntos de la malla, igual área cada uno) dentro de un rango de nivel. */
export function porcentajeEnRango(mapa: Mapa, minimo: number, maximo: number): Cobertura {
  exigirFinito(minimo, "Nivel mínimo (dB)");
  exigirFinito(maximo, "Nivel máximo (dB)");
  if (maximo < minimo) throw new ErrorDeEntrada("Rango", "Rango: el máximo debe ser mayor o igual que el mínimo.");
  let dentro = 0, validos = 0;
  for (const n of mapa.niveles) {
    if (!Number.isFinite(n)) continue;
    validos++;
    if (n >= minimo && n <= maximo) dentro++;
  }
  return { porcentaje: validos ? (100 * dentro) / validos : 0, dentro, validos };
}
