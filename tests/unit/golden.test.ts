// Prueba (b): el espectro del WAV patrón calculado por core/ coincide con el CSV patrón
// que exportaría el prototipo (tolerancia 1e-9). Origen de los archivos: tests/golden/LEEME.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readWav } from "../../compartido/core/wav.ts";
import { spectrum, magnitudeAt, phaseAt } from "../../compartido/core/spectrum.ts";
import { toArrayBuffer, wrappedDiffDeg } from "./ayudas_wav.ts";

const HEADER =
  "frequency_hz,real,imag,magnitude_db_uncalibrated,phase_deg,sample_rate_hz,time_zero_sample,window_start_sample,window_end_exclusive,horizontal_deg,vertical_deg,distance_m,source";
const TOL = 1e-9;

const wav = readWav(toArrayBuffer(readFileSync(new URL("../golden/impulso_sintetico_48k.wav", import.meta.url))));
const csvText = readFileSync(new URL("../golden/impulso_sintetico_48k_respuesta.csv", import.meta.url), "utf8");
const lines = csvText.split("\n");

describe("archivos patrón", () => {
  it("el WAV contiene el ejemplo sintético del prototipo (en float32)", () => {
    expect(wav.rate).toBe(48000);
    expect(wav.samples.length).toBe(4800);
    expect(wav.samples[144]).toBe(Math.fround(0.64));
    expect(wav.samples[168]).toBe(Math.fround(0.32));
    expect(wav.samples[840]).toBe(Math.fround(-0.14));
    const nonZero = [...wav.samples.keys()].filter(i => wav.samples[i] !== 0);
    expect(nonZero).toEqual([144, 168, 840]);
  });

  it("el CSV tiene la cabecera exacta, 4097 filas y termina en salto de línea", () => {
    expect(lines[0]).toBe(HEADER);
    expect(lines.at(-1)).toBe("");
    expect(lines.length - 2).toBe(4097);
  });

  it("core/spectrum reproduce cada fila del CSV (tolerancia 1e-9)", () => {
    // Referencia 0 y ventana completa, como en el LEEME.
    const result = spectrum(wav.samples, wav.rate, 0, 0, wav.samples.length);
    const rows = lines.slice(1, -1).map(line => line.split(","));
    expect(rows.length).toBe(result.size / 2 + 1);
    rows.forEach((cols, bin) => {
      expect(cols.length).toBe(13);
      const [f, re, im, mag, ph] = cols.slice(0, 5).map(Number);
      expect(Math.abs(f - bin * result.step)).toBeLessThan(TOL);
      expect(Math.abs(re - result.real[bin])).toBeLessThan(TOL);
      expect(Math.abs(im - result.imag[bin])).toBeLessThan(TOL);
      expect(Math.abs(mag - magnitudeAt(result, bin))).toBeLessThan(TOL);
      expect(Math.abs(wrappedDiffDeg(ph, phaseAt(result, bin)))).toBeLessThan(TOL);
      expect(cols.slice(5)).toEqual(["48000", "0", "0", "4800", "", "", "", "wav"]);
    });
  });
});
