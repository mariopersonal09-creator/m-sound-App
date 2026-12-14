// Prueba (a): un impulso unitario en la muestra 48 a 48 kHz llega a 1 ms.
// Con t = 0 en la muestra 0, la fase en cada bin debe ser −360·f·0,001 grados
// (convención de exponente negativo: el retardo hace bajar la fase) y la magnitud constante.
import { describe, expect, it } from "vitest";
import { spectrum, magnitudeAt, phaseAt } from "../../compartido/core/spectrum.ts";
import { wrappedDiffDeg } from "./ayudas_wav.ts";

const RATE = 48000;
const DELAY_S = 48 / RATE; // = 0,001 s

describe("impulso en la muestra 48 con t = 0 en la muestra 0", () => {
  const samples = new Float64Array(4800);
  samples[48] = 1;
  // Ventana completa: el impulso queda lejos del fundido del último 10 %.
  const result = spectrum(samples, RATE, 0, 0, samples.length);

  it("usa la FFT y el paso esperados", () => {
    expect(result.size).toBe(8192);
    expect(result.step).toBe(RATE / 8192);
  });

  it("tiene fase −360·f·0,001° en cada bin (error < 1e-9°)", () => {
    let worst = 0;
    for (let bin = 0; bin <= result.size / 2; bin++) {
      const f = bin * result.step;
      const expected = -360 * f * 0.001;
      worst = Math.max(worst, Math.abs(wrappedDiffDeg(phaseAt(result, bin), expected)));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it("tiene magnitud constante de 0 dB (amplitud 1) en todos los bins", () => {
    for (let bin = 0; bin <= result.size / 2; bin++) {
      expect(Math.abs(magnitudeAt(result, bin))).toBeLessThan(1e-9);
    }
  });

  it("a 100 Hz equivale a −36° (ejemplo de docs/convenciones.md)", () => {
    // 100 Hz no cae en un bin exacto; se comprueba la fórmula con el retardo del impulso.
    expect(-360 * 100 * DELAY_S).toBeCloseTo(-36, 12);
  });

  it("si t = 0 se pone en la muestra 48, la fase es 0 en todos los bins", () => {
    const aligned = spectrum(samples, RATE, 48, 0, samples.length);
    for (let bin = 0; bin <= aligned.size / 2; bin++) {
      expect(Math.abs(wrappedDiffDeg(phaseAt(aligned, bin), 0))).toBeLessThan(1e-9);
    }
  });
});
