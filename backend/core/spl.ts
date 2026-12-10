// Niveles: dB SPL desde presión y variación con la distancia.
//
// Lp = 20·log₁₀(p / 20 µPa)             p = presión eficaz en Pa  → escala calibrada
// L(r) = L₀ − 20·log₁₀(r / r₀)           fuente puntual en campo libre
// Si solo hay amplitud digital, el resultado es un nivel RELATIVO (dB, no dB SPL).

import { PRESION_REFERENCIA } from "./constantes.ts";
import { procedencia, type Escala, type Origen, type Procedencia } from "./resultado.ts";
import { exigirFinito, exigirPositivo } from "./validacion.ts";

export interface Nivel {
  /** dB (dB SPL si la escala es calibrada; dB relativos si es relativa). */
  nivel: number;
  procedencia: Procedencia;
}

const CAMPO_LIBRE = "Fuente puntual en campo libre (sin reflexiones ni absorción del aire).";

/**
 * Nivel de presión sonora en dB SPL desde una presión eficaz en Pa.
 * `origen` dice de dónde viene esa presión (por defecto, una medición calibrada).
 */
export function splDesdePresion(presionEficaz: number, origen: Origen = "medicion"): Nivel {
  exigirPositivo(presionEficaz, "Presión eficaz (Pa)");
  return {
    nivel: 20 * Math.log10(presionEficaz / PRESION_REFERENCIA),
    procedencia: procedencia(origen, "calibrada", ["Presión eficaz (RMS) referida a 20 µPa."]),
  };
}

/** Cambio de nivel al pasar de r₀ a r (dB). Negativo si r > r₀. De 2 a 4 m: −6,02 dB. */
export function cambioPorDistancia(distanciaReferencia: number, distancia: number): number {
  exigirPositivo(distanciaReferencia, "Distancia de referencia r₀ (m)");
  exigirPositivo(distancia, "Distancia r (m)");
  return -20 * Math.log10(distancia / distanciaReferencia);
}

/**
 * Nivel a la distancia r conocido L₀ a r₀, con la misma excitación.
 * `escala` dice si L₀ está en dB SPL (calibrada) o es un nivel digital (relativa).
 */
export function nivelADistancia(
  nivelReferencia: number, distanciaReferencia: number, distancia: number, escala: Escala,
): Nivel {
  exigirFinito(nivelReferencia, "Nivel de referencia L₀ (dB)");
  return {
    nivel: nivelReferencia + cambioPorDistancia(distanciaReferencia, distancia),
    procedencia: procedencia("modelo_ideal", escala, [
      CAMPO_LIBRE,
      "Misma excitación en r₀ y en r.",
      ...(escala === "relativa" ? ["L₀ es un nivel digital sin calibrar: el resultado no son dB SPL."] : []),
    ]),
  };
}

/** Nivel relativo entre dos amplitudes digitales: 20·log₁₀(a / aRef). Escala relativa. */
export function nivelRelativo(amplitud: number, amplitudReferencia: number): Nivel {
  exigirPositivo(amplitud, "Amplitud");
  exigirPositivo(amplitudReferencia, "Amplitud de referencia");
  return {
    nivel: 20 * Math.log10(amplitud / amplitudReferencia),
    procedencia: procedencia("medicion", "relativa", ["Amplitudes digitales sin calibración SPL."]),
  };
}
