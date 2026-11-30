// Bandas de tercio de octava y promedio de energía dentro de una banda (Etapa 3).
//
// Centros en base 10: fc = 1000 · 10^(k/10) Hz; límites fc · 10^(±1/20).
// Son los valores EXACTOS; los nombres comerciales (1,25 kHz, 2 kHz…) son redondeos.
// Revisión contra la norma (IEC 61260-1): pendiente.
//
// El briefing pide «resolver primero cada frecuencia y sumar energía por banda después,
// usando el espectro de excitación elegido». El espectro lo eliges tú:
//   rosa   → igual energía por octava: cada punto (repartidos en escala logarítmica) pesa igual.
//   blanca → igual energía por hercio: cada punto pesa proporcional a su frecuencia.

import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

export interface BandaFrecuencia {
  /** Hz */
  centro: number;
  /** Hz */
  inferior: number;
  /** Hz */
  superior: number;
}

export type Excitacion = "rosa" | "blanca";

export const NOMBRE_EXCITACION: Record<Excitacion, string> = {
  rosa: "ruido rosa (igual energía por octava)",
  blanca: "ruido blanco (igual energía por hercio)",
};

export function bandaTercio(k: number): BandaFrecuencia {
  const centro = 1000 * 10 ** (k / 10);
  return { centro, inferior: centro * 10 ** (-1 / 20), superior: centro * 10 ** (1 / 20) };
}

/** Bandas de tercio de octava cuyo CENTRO está entre fMin y fMax (incluidos). */
export function bandasTercioOctava(fMin: number, fMax: number): BandaFrecuencia[] {
  exigirPositivo(fMin, "Frecuencia mínima (Hz)");
  exigirPositivo(fMax, "Frecuencia máxima (Hz)");
  if (fMax < fMin) throw new ErrorDeEntrada("Frecuencia máxima (Hz)", "Frecuencia máxima (Hz): debe ser mayor o igual que la mínima.");
  const desde = Math.ceil(10 * Math.log10(fMin / 1000) - 1e-9);
  const hasta = Math.floor(10 * Math.log10(fMax / 1000) + 1e-9);
  const bandas: BandaFrecuencia[] = [];
  for (let k = desde; k <= hasta; k++) bandas.push(bandaTercio(k));
  return bandas;
}

export function exigirBanda(b: BandaFrecuencia, campo = "Banda"): BandaFrecuencia {
  exigirPositivo(b?.inferior, `${campo}: límite inferior (Hz)`);
  exigirPositivo(b?.superior, `${campo}: límite superior (Hz)`);
  if (b.superior <= b.inferior) throw new ErrorDeEntrada(campo, `${campo}: el límite superior debe ser mayor que el inferior.`);
  return b;
}

export function exigirExcitacion(e: Excitacion): Excitacion {
  if (e !== "rosa" && e !== "blanca") throw new ErrorDeEntrada("Excitación", "Excitación: debe ser «rosa» o «blanca».");
  return e;
}

/** Frecuencias de muestreo dentro de la banda: puntos medios en escala logarítmica. */
export function frecuenciasDeBanda(b: BandaFrecuencia, puntos: number): Float64Array {
  exigirBanda(b);
  if (!Number.isInteger(puntos) || puntos < 1) throw new ErrorDeEntrada("Puntos", "Puntos: debe ser un entero mayor o igual que 1.");
  const razon = b.superior / b.inferior;
  return Float64Array.from({ length: puntos }, (_, i) => b.inferior * razon ** ((i + 0.5) / puntos));
}

/**
 * Promedio ponderado de una magnitud cuadrática (|P|²) dentro de la banda, según la excitación.
 * Devuelve el promedio (no dB). `valor(f)` debe dar |P(f)|².
 */
export function promedioEnBanda(
  b: BandaFrecuencia, excitacion: Excitacion, puntos: number, valor: (f: number) => number,
): number {
  exigirExcitacion(excitacion);
  let suma = 0, pesos = 0;
  for (const f of frecuenciasDeBanda(b, puntos)) {
    const peso = excitacion === "rosa" ? 1 : f;
    suma += peso * valor(f);
    pesos += peso;
  }
  return suma / pesos;
}
