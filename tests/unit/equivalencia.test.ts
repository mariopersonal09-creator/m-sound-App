// Prueba extra: el núcleo TypeScript da resultados IDÉNTICOS (bit a bit) a la copia de
// trabajo extraída del HTML (scripts/prototipo_extraido.mjs) y lanza los mismos mensajes.
import { describe, expect, it } from "vitest";
import * as proto from "../../scripts/prototipo_extraido.mjs";
import { readWav } from "../../compartido/core/wav.ts";
import { fft } from "../../compartido/core/fft.ts";
import { spectrum, magnitudeAt, phaseAt } from "../../compartido/core/spectrum.ts";
import { buildWav, seededRandom } from "./ayudas_wav.ts";

const random = seededRandom(20261129);

function sameBits(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

function errorOf(action: () => unknown): string {
  try { action(); return "(sin error)"; } catch (error) { return (error as Error).message; }
}

describe("equivalencia con el prototipo HTML", () => {
  it("fft: mismos bits para tamaños de 1 a 4096", () => {
    for (let n = 1; n <= 4096; n *= 2) {
      const re = Float64Array.from({ length: n }, () => random() * 2 - 1);
      const im = Float64Array.from({ length: n }, () => random() * 2 - 1);
      const [r1, i1, r2, i2] = [re.slice(), im.slice(), re.slice(), im.slice()];
      fft(r1, i1);
      proto.fft(r2, i2);
      expect(sameBits(r1, r2) && sameBits(i1, i2)).toBe(true);
    }
  });

  it("readWav: mismas muestras en los cuatro formatos", () => {
    const specs = [
      { encoding: 1, bits: 16, values: Array.from({ length: 300 }, () => Math.floor(random() * 65536) - 32768) },
      { encoding: 1, bits: 24, values: Array.from({ length: 301 }, () => Math.floor(random() * 16777216) - 8388608) },
      { encoding: 1, bits: 32, values: Array.from({ length: 302 }, () => Math.floor(random() * 4294967296) - 2147483648) },
      { encoding: 3, bits: 32, values: Array.from({ length: 303 }, () => random() * 2 - 1) },
    ];
    for (const spec of specs) {
      const buffer = buildWav(spec);
      const a = readWav(buffer), b = proto.readWav(buffer);
      expect(a.rate).toBe(b.rate);
      expect(sameBits(a.samples, b.samples)).toBe(true);
    }
  });

  it("readWav: mismos mensajes de error", () => {
    const bad = [
      new ArrayBuffer(0),
      buildWav({ encoding: 1, bits: 16, channels: 2, values: new Array(64).fill(0) }),
      buildWav({ encoding: 3, bits: 32, values: new Array(10).fill(0) }),
      buildWav({ encoding: 1, bits: 8, values: new Array(64).fill(0) }),
      buildWav({ encoding: 3, bits: 32, values: new Array(64).fill(0) }).slice(0, 100),
      buildWav({ encoding: 3, bits: 32, values: [Number.POSITIVE_INFINITY, ...new Array(40).fill(0)] }),
    ];
    for (const buffer of bad) {
      const message = errorOf(() => readWav(buffer));
      expect(message).not.toBe("(sin error)");
      expect(message).toBe(errorOf(() => proto.readWav(buffer)));
    }
  });

  it("spectrum, magnitudeAt y phaseAt: mismos bits con ventanas y referencias variadas", () => {
    const samples = Float64Array.from({ length: 6000 }, () => (random() - 0.5) * random());
    const cases = [[0, 0, 6000], [100, 37, 1500], [3000, 2000, 2032], [0, 512, 4096], [5999, 10, 5000], [250, 250, 777]];
    for (const [reference, first, end] of cases) {
      const a = spectrum(samples, 48000, reference, first, end);
      const b = proto.spectrum(samples, 48000, reference, first, end);
      expect([a.step, a.size, a.first, a.end, a.reference]).toEqual([b.step, b.size, b.first, b.end, b.reference]);
      expect(sameBits(a.real, b.real) && sameBits(a.imag, b.imag)).toBe(true);
      const magA = [], magB = [], phA = [], phB = [];
      for (let i = 0; i <= a.size / 2; i++) {
        magA.push(magnitudeAt(a, i)); magB.push(proto.magnitudeAt(b, i));
        phA.push(phaseAt(a, i)); phB.push(proto.phaseAt(b, i));
      }
      expect(sameBits(magA, magB) && sameBits(phA, phB)).toBe(true);
    }
  });

  it("spectrum: mismo mensaje con una ventana en silencio", () => {
    const silence = new Float64Array(100);
    const message = errorOf(() => spectrum(silence, 48000, 0, 0, 100));
    expect(message).toBe("La ventana elegida contiene silencio.");
    expect(message).toBe(errorOf(() => proto.spectrum(silence, 48000, 0, 0, 100)));
  });
});
