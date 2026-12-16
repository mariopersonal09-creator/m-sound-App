// ARCHIVO GENERADO por scripts/extraer_prototipo.mjs. Tipos de la copia de trabajo.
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
export interface ProtoBand { low: number; high: number }
export function sweepBand(rate: number): ProtoBand;
export function makeSweep(rate: number, seconds: number, levelDb: number, band: ProtoBand): Float32Array;
export function recoverImpulse(recorded: ArrayLike<number>, sweep: ArrayLike<number>, rate: number, lead: number, band: ProtoBand):
  { samples: Float64Array; rate: number; reference: number; band: ProtoBand; live: true };
export const PROTOTYPE_SHA256: string;
