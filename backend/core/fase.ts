// Diferencia de fase entre dos señales por diferencia de tiempo, fases propias y polaridad.
//
// Δφ = φ₂ − φ₁ − 2π·f·Δt  (+π si una de las dos tiene la polaridad invertida)
//   Δt = t₂ − t₁ en s: positivo si la señal 2 llega DESPUÉS que la 1.
// Con la convención de Fourier de exponente negativo, un retardo hace bajar la fase.
// Internamente todo va en radianes; las versiones en grados son para mostrar.

import { procedencia, type Procedencia } from "./resultado.ts";
import { exigirFinito, exigirPositivo } from "./validacion.ts";

export const gradosARadianes = (grados: number) => grados * Math.PI / 180;
export const radianesAGrados = (radianes: number) => radianes * 180 / Math.PI;

/** Envuelve un ángulo en radianes al intervalo (−π, π]. */
export function envolver(radianes: number): number {
  exigirFinito(radianes, "Ángulo (rad)");
  const dosPi = 2 * Math.PI;
  let r = radianes % dosPi; // (−2π, 2π)
  if (r > Math.PI) r -= dosPi;
  else if (r <= -Math.PI) r += dosPi;
  return r;
}

export interface EntradaFase {
  /** Hz */
  frecuencia: number;
  /** Δt = t₂ − t₁ en s */
  diferenciaTiempo: number;
  /** Fase propia de la señal 1 en rad (por defecto 0). */
  fase1?: number;
  /** Fase propia de la señal 2 en rad (por defecto 0). */
  fase2?: number;
  /** true si exactamente una de las dos señales tiene la polaridad invertida. */
  polaridadInvertida?: boolean;
}

export interface DiferenciaDeFase {
  /** Fase del modelo, sin envolver (rad). */
  modelo: number;
  /** Fase envuelta a (−π, π] (rad): lo que mostraría una medición. */
  envuelta: number;
  modeloGrados: number;
  envueltaGrados: number;
  /** Vueltas completas que la lectura envuelta no puede ver. */
  vueltas: number;
  procedencia: Procedencia;
}

export function diferenciaDeFase(e: EntradaFase): DiferenciaDeFase {
  exigirPositivo(e.frecuencia, "Frecuencia (Hz)");
  exigirFinito(e.diferenciaTiempo, "Diferencia de tiempo (s)");
  const fase1 = exigirFinito(e.fase1 ?? 0, "Fase propia 1 (rad)");
  const fase2 = exigirFinito(e.fase2 ?? 0, "Fase propia 2 (rad)");
  const modelo = fase2 - fase1 - 2 * Math.PI * e.frecuencia * e.diferenciaTiempo + (e.polaridadInvertida ? Math.PI : 0);
  const envuelta = envolver(modelo);
  return {
    modelo,
    envuelta,
    modeloGrados: radianesAGrados(modelo),
    envueltaGrados: radianesAGrados(envuelta),
    vueltas: Math.round((modelo - envuelta) / (2 * Math.PI)),
    procedencia: procedencia("modelo_ideal", "calibrada", [
      "Convención de Fourier con exponente negativo: el retardo hace bajar la fase.",
      "Una sola lectura envuelta no determina un retardo único.",
    ]),
  };
}
