// ARCHIVO GENERADO por tools/extraer_prototipo.mjs. Tipos de la copia de trabajo.
export interface ProtoSpectrum {
  real: Float64Array; imag: Float64Array; step: number; size: number;
  first: number; end: number; reference: number;
}
export function readWav(buffer: ArrayBuffer): { samples: Float64Array; rate: number };
export function fft(real: Float64Array, imag: Float64Array): void;
export function spectrum(samples: ArrayLike<number>, rate: number, reference: number, first: number, end: number): ProtoSpectrum;
export function magnitudeAt(s: { real: Float64Array; imag: Float64Array }, i: number): number;
export function phaseAt(s: { real: Float64Array; imag: Float64Array }, i: number): number;
export function makeWave(m: { samples: ArrayLike<number>; rate: number }): Blob;
export const PROTOTYPE_SHA256: string;
