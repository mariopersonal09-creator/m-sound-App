// Día 36: escribir y leer WAV de varios canales.
import { describe, expect, it } from "vitest";
import { readWav } from "../../compartido/core/wav.ts";
import { escribirWav, leerWavMulticanal } from "../../compartido/core/wav_multicanal.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const senal = (n: number, f: (i: number) => number) => Float32Array.from({ length: n }, (_, i) => f(i));

describe("WAV de varios canales", () => {
  it("flotante de 32 bits: escribir y leer devuelve exactamente las mismas muestras", () => {
    const mic = senal(1000, i => Math.sin(i / 7) * 0.3), lazo = senal(1000, i => (i === 10 ? 0.5 : 0));
    const w = leerWavMulticanal(escribirWav([mic, lazo], 48000));
    expect(w.rate).toBe(48000);
    expect(w.formato).toBe("float32");
    expect(Array.from(w.canales[0])).toEqual(Array.from(mic));
    expect(Array.from(w.canales[1])).toEqual(Array.from(lazo));
  });

  it("PCM de 24 bits: error de cuantificación menor que 1/2²³ y recorte a [−1, 1)", () => {
    const x = senal(500, i => Math.cos(i / 3) * 0.9);
    const w = leerWavMulticanal(escribirWav([x, x], 44100, "pcm24"));
    w.canales[0].forEach((v, i) => expect(Math.abs(v - x[i])).toBeLessThanOrEqual(0.5 / 8388608 + 1e-12));
    const recortado = leerWavMulticanal(escribirWav([Float32Array.of(1.5, -1.5)], 48000, "pcm24")).canales[0];
    expect(Array.from(recortado)).toEqual([8388607 / 8388608, -1]);
  });

  it("un WAV mono escrito aquí lo lee readWav (el lector del prototipo)", () => {
    const x = senal(100, i => (i % 10) / 20);
    const leido = readWav(escribirWav([x], 48000));
    expect(Array.from(leido.samples)).toEqual(Array.from(x));
  });

  it("rechaza datos inválidos", () => {
    expect(() => escribirWav([], 48000)).toThrow(ErrorDeEntrada);
    expect(() => escribirWav([Float32Array.of(0, 1), Float32Array.of(0)], 48000)).toThrow(/mismo número de muestras/);
    expect(() => escribirWav([Float64Array.of(Number.NaN)], 48000)).toThrow(/no es un número finito/);
    expect(() => escribirWav([Float32Array.of(0)], 44100.5)).toThrow(/entero/);
    expect(() => leerWavMulticanal(new ArrayBuffer(8))).toThrow(/no es un WAV RIFF/);
  });
});
