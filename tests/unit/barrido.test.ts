// Día 9: barrido, recuperación del impulso y referencia temporal común.
import { describe, expect, it } from "vitest";
import * as proto from "../../scripts/prototipo_extraido.mjs";
import { impulsoConReferenciaComun, makeSweep, primeraLlegada, recoverImpulse, sweepBand } from "../../compartido/core/barrido.ts";
import { BANDA, capturaSimulada, LEAD, RATE, SWEEP } from "./ayudas_captura.ts";

const LATENCIA = 211; // muestras de latencia simulada de la cadena (valor arbitrario de prueba)
const MS = RATE / 1000; // muestras por ms

function sameBits(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

function indiceMaximo(x: ArrayLike<number>): number {
  let m = 0;
  for (let i = 1; i < x.length; i++) if (Math.abs(x[i]) > Math.abs(x[m])) m = i;
  return m;
}

describe("equivalencia con el prototipo", () => {
  it("sweepBand y makeSweep dan los mismos bits", () => {
    for (const rate of [44100, 48000, 96000]) {
      expect(sweepBand(rate)).toEqual(proto.sweepBand(rate));
      expect(sameBits(makeSweep(rate, 2, -42, sweepBand(rate)), proto.makeSweep(rate, 2, -42, proto.sweepBand(rate)))).toBe(true);
    }
  });

  it("recoverImpulse da los mismos bits con una captura simulada", () => {
    const grabado = capturaSimulada([[LATENCIA + 48, 0.6], [LATENCIA + 400, 0.2]]);
    const a = recoverImpulse(grabado, SWEEP, RATE, LEAD, BANDA);
    const b = proto.recoverImpulse(grabado, SWEEP, RATE, LEAD, BANDA);
    expect(a.reference).toBe(b.reference);
    expect(sameBits(a.samples, b.samples)).toBe(true);
  });

  it("mismos mensajes de error: saturación, poca señal y ruido", () => {
    const casos = [
      capturaSimulada([[LATENCIA, 70]], 0),       // pico ≥ 0,98
      capturaSimulada([[LATENCIA, 0.01]], 0),     // pico < 0,001
      capturaSimulada([], 0.01),                  // solo ruido
    ];
    for (const grabado of casos) {
      let mensajeTs = "", mensajeProto = "";
      try { recoverImpulse(grabado, SWEEP, RATE, LEAD, BANDA); } catch (e) { mensajeTs = (e as Error).message; }
      try { proto.recoverImpulse(grabado, SWEEP, RATE, LEAD, BANDA); } catch (e) { mensajeProto = (e as Error).message; }
      expect(mensajeTs).not.toBe("");
      expect(mensajeTs).toBe(mensajeProto);
    }
  });
});

describe("recuperar un retardo conocido (criterio del P1)", () => {
  it("una caja a 1 ms (más la latencia) aparece en la muestra esperada", () => {
    const r = impulsoConReferenciaComun(capturaSimulada([[LATENCIA + 1 * MS, 0.6]]), SWEEP, RATE, LEAD, BANDA);
    expect(r.reference).toBe(0);
    expect(indiceMaximo(r.samples)).toBe(LATENCIA + 48);
    expect(r.indicePico).toBe(LATENCIA + 48);
    expect(r.procedencia.escala).toBe("relativa");
  });

  it("dos tomas (1 ms y 3 ms) conservan su diferencia de 2 ms; el prototipo la pierde", () => {
    const toma1 = capturaSimulada([[LATENCIA + 1 * MS, 0.6]], 1e-5, 1);
    const toma2 = capturaSimulada([[LATENCIA + 3 * MS, 0.6]], 1e-5, 2);
    const a = impulsoConReferenciaComun(toma1, SWEEP, RATE, LEAD, BANDA);
    const b = impulsoConReferenciaComun(toma2, SWEEP, RATE, LEAD, BANDA);
    expect((indiceMaximo(b.samples) - indiceMaximo(a.samples)) / RATE).toBeCloseTo(0.002, 12);
    // El prototipo centra cada toma en su pico: ambas quedan con el pico en `reference`.
    const pa = recoverImpulse(toma1, SWEEP, RATE, LEAD, BANDA);
    const pb = recoverImpulse(toma2, SWEEP, RATE, LEAD, BANDA);
    expect(indiceMaximo(pa.samples) - pa.reference).toBe(0);
    expect(indiceMaximo(pb.samples) - pb.reference).toBe(0);
  });

  it("una reflexión más fuerte que el directo no mueve la referencia común", () => {
    // Directo a 1 ms (0,4) y reflexión a 6 ms más fuerte (0,7).
    const grabado = capturaSimulada([[LATENCIA + 1 * MS, 0.4], [LATENCIA + 6 * MS, 0.7]]);
    const r = impulsoConReferenciaComun(grabado, SWEEP, RATE, LEAD, BANDA);
    expect(r.indicePico).toBe(LATENCIA + 6 * MS);       // el pico es la reflexión…
    expect(primeraLlegada(r.samples, 0.5)).toBe(LATENCIA + 1 * MS); // …pero el directo se localiza
    // El prototipo toma la reflexión como t = 0: el directo queda 5 ms ANTES del cero.
    const p = recoverImpulse(grabado, SWEEP, RATE, LEAD, BANDA);
    expect(primeraLlegada(p.samples, 0.5) - p.reference).toBe(-5 * MS);
  });

  it("primeraLlegada rechaza umbrales fuera de (0, 1] y señales en silencio", () => {
    expect(() => primeraLlegada([0, 1], 0)).toThrow(/mayor que 0/);
    expect(() => primeraLlegada([0, 1], 1.5)).toThrow(/entre 0 y 1/);
    expect(() => primeraLlegada([0, 0], 0.5)).toThrow(/silencio/);
  });
});
