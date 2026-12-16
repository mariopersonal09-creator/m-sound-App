// Espectro complejo de una ventana del impulso. Port literal de spectrum, magnitudeAt y
// phaseAt del prototipo (HTML, líneas 160-189).

import { fft } from "./fft.ts";

export interface Spectrum {
  /** Parte real; los bins válidos van de 0 a size/2. */
  real: Float64Array;
  /** Parte imaginaria; los bins válidos van de 0 a size/2. */
  imag: Float64Array;
  /** Separación entre bins en Hz (rate / size). */
  step: number;
  /** Tamaño de la FFT: potencia de 2 ≥ longitud de la ventana. */
  size: number;
  /** Primera muestra de la ventana (incluida). */
  first: number;
  /** Última muestra de la ventana (excluida). */
  end: number;
  /** Muestra que se toma como t = 0 para la fase. */
  reference: number;
}

/**
 * Calcula el espectro de samples[first, end) con fase referida a la muestra `reference`.
 * - Ventana plana con fundido coseno en el último 10 % (ceil(0,1·longitud) muestras).
 * - Relleno con ceros hasta la siguiente potencia de 2.
 * - La fase se desplaza para que t = 0 sea `reference` (retardo positivo → fase que baja).
 * Lanza "La ventana elegida contiene silencio." si la ventana es toda cero.
 * Igual que en el HTML, no valida los índices: eso lo hace quien llama.
 */
export function spectrum(
  samples: ArrayLike<number>, rate: number, reference: number, first: number, end: number,
): Spectrum {
  const length = end - first;
  const size = 2 ** Math.ceil(Math.log2(length));
  const real = new Float64Array(size), imag = new Float64Array(size);
  const fade = Math.ceil(length * 0.1);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const remaining = length - 1 - i;
    const weight = remaining >= fade ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * remaining / fade);
    real[i] = samples[i + first] * weight;
    peak = Math.max(peak, Math.abs(real[i]));
  }
  if (peak === 0) throw Error("La ventana elegida contiene silencio.");
  fft(real, imag);
  for (let bin = 0; bin <= size / 2; bin++) {
    const angle = -2 * Math.PI * bin * (first - reference) / size;
    const re = real[bin], im = imag[bin];
    real[bin] = re * Math.cos(angle) - im * Math.sin(angle);
    imag[bin] = re * Math.sin(angle) + im * Math.cos(angle);
  }
  return { real, imag, step: rate / size, size, first, end, reference };
}

type Complex = Pick<Spectrum, "real" | "imag">;

/** Magnitud en dB digitales sin calibración SPL (20·log10|X|, con suelo en 1e-15). */
export function magnitudeAt({ real, imag }: Complex, i: number): number {
  return 20 * Math.log10(Math.max(Math.hypot(real[i], imag[i]), 1e-15));
}

/** Fase envuelta en grados, en (−180, 180]. */
export function phaseAt({ real, imag }: Complex, i: number): number {
  return Math.atan2(imag[i], real[i]) * 180 / Math.PI;
}
