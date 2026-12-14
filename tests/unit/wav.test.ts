// Prueba (c): readWav acepta PCM de 16, 24 y 32 bits y float32, y rechaza estéreo,
// archivos cortos y otros casos inválidos con los mismos mensajes que el prototipo.
import { describe, expect, it } from "vitest";
import { readWav } from "../../compartido/core/wav.ts";
import { buildWav } from "./ayudas_wav.ts";

/** 32 muestras (el mínimo aceptado) con algunos valores conocidos al principio. */
function values(known: number[]): number[] {
  return [...known, ...new Array(32 - known.length).fill(0)];
}

describe("readWav acepta", () => {
  it("PCM de 16 bits (escala 1/32768)", () => {
    const { samples, rate } = readWav(buildWav({ encoding: 1, bits: 16, values: values([16384, -32768, 32767, 1]) }));
    expect(rate).toBe(48000);
    expect(samples.length).toBe(32);
    expect([...samples.slice(0, 4)]).toEqual([0.5, -1, 32767 / 32768, 1 / 32768]);
  });

  it("PCM de 24 bits (escala 1/8388608)", () => {
    const { samples } = readWav(buildWav({ encoding: 1, bits: 24, values: values([4194304, -8388608, 8388607, -1]) }));
    expect([...samples.slice(0, 4)]).toEqual([0.5, -1, 8388607 / 8388608, -1 / 8388608]);
  });

  it("PCM de 32 bits (escala 1/2147483648)", () => {
    const { samples } = readWav(buildWav({ encoding: 1, bits: 32, values: values([1073741824, -2147483648, 2147483647]) }));
    expect([...samples.slice(0, 3)]).toEqual([0.5, -1, 2147483647 / 2147483648]);
  });

  it("float32", () => {
    const { samples } = readWav(buildWav({ encoding: 3, bits: 32, rate: 44100, values: values([0.25, -0.64, 1.5]) }));
    expect([...samples.slice(0, 3)]).toEqual([0.25, Math.fround(-0.64), 1.5]);
  });

  it("WAVE_FORMAT_EXTENSIBLE con subformato float", () => {
    const { samples } = readWav(buildWav({ encoding: 65534, subFormat: 3, bits: 32, values: values([0.125]) }));
    expect(samples[0]).toBe(0.125);
  });

  it("una cantidad impar de bytes de datos (byte de relleno RIFF)", () => {
    // 33 muestras de 24 bits = 99 bytes: el bloque lleva un byte de relleno al final.
    const { samples } = readWav(buildWav({ encoding: 1, bits: 24, values: [...values([4194304]), 0] }));
    expect(samples.length).toBe(33);
  });
});

describe("readWav rechaza", () => {
  it("estéreo", () => {
    expect(() => readWav(buildWav({ encoding: 1, bits: 16, channels: 2, values: new Array(64).fill(0) })))
      .toThrow("Exporta el impulso en WAV mono.");
  });

  it("un archivo corto (31 muestras)", () => {
    expect(() => readWav(buildWav({ encoding: 3, bits: 32, values: new Array(31).fill(0) })))
      .toThrow("El WAV tiene un impulso demasiado corto o incompleto.");
  });

  it("un archivo que no es RIFF/WAVE", () => {
    expect(() => readWav(new TextEncoder().encode("no es un wav, solo texto").buffer as ArrayBuffer))
      .toThrow("Selecciona un WAV RIFF compatible.");
    expect(() => readWav(new ArrayBuffer(4))).toThrow("Selecciona un WAV RIFF compatible.");
  });

  it("un archivo truncado", () => {
    const full = buildWav({ encoding: 3, bits: 32, values: new Array(64).fill(0) });
    expect(() => readWav(full.slice(0, full.byteLength - 10))).toThrow("El WAV está incompleto.");
  });

  it("PCM de 8 bits y float de 64 bits", () => {
    const msg = "Usa PCM de 16, 24 o 32 bits, o WAV flotante de 32 bits.";
    expect(() => readWav(buildWav({ encoding: 1, bits: 8, values: new Array(64).fill(128) }))).toThrow(msg);
    expect(() => readWav(buildWav({ encoding: 3, bits: 64, values: [] }))).toThrow(msg);
  });

  it("muestras float no finitas", () => {
    expect(() => readWav(buildWav({ encoding: 3, bits: 32, values: values([Number.NaN]) })))
      .toThrow("El WAV contiene muestras inválidas.");
  });
});
