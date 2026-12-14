// Día 6: niveles SPL y variación con la distancia.
import { describe, expect, it } from "vitest";
import { cambioPorDistancia, nivelADistancia, nivelRelativo, splDesdePresion } from "../../compartido/core/spl.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

describe("splDesdePresion", () => {
  it("1 Pa eficaz → 93,98 dB SPL", () => {
    const r = splDesdePresion(1);
    expect(r.nivel).toBeCloseTo(93.9794, 4);
    expect(r.procedencia.escala).toBe("calibrada");
  });
  it("20 µPa → 0 dB SPL", () => {
    expect(splDesdePresion(20e-6).nivel).toBeCloseTo(0, 12);
  });
  it.each([0, -1, Number.NaN])("rechaza la presión %s", p => {
    expect(() => splDesdePresion(p)).toThrow(ErrorDeEntrada);
  });
});

describe("variación con la distancia", () => {
  it("de 2 a 4 m: −6,02 dB", () => {
    expect(cambioPorDistancia(2, 4)).toBeCloseTo(-6.0206, 4);
  });
  it("100 dB SPL a 1 m → 80 dB SPL a 10 m, escala calibrada", () => {
    const r = nivelADistancia(100, 1, 10, "calibrada");
    expect(r.nivel).toBeCloseTo(80, 12);
    expect(r.procedencia.escala).toBe("calibrada");
    expect(r.procedencia.supuestos.join(" ")).toMatch(/campo libre/);
  });
  it("con un nivel digital, el resultado se marca como relativo", () => {
    const r = nivelADistancia(-12, 1, 2, "relativa");
    expect(r.nivel).toBeCloseTo(-18.0206, 4);
    expect(r.procedencia.escala).toBe("relativa");
    expect(r.procedencia.supuestos.join(" ")).toMatch(/no son dB SPL/);
  });
  it("rechaza distancias 0 o negativas", () => {
    expect(() => cambioPorDistancia(0, 4)).toThrow(ErrorDeEntrada);
    expect(() => cambioPorDistancia(2, -4)).toThrow(ErrorDeEntrada);
    expect(() => nivelADistancia(Number.NaN, 1, 2, "relativa")).toThrow(ErrorDeEntrada);
  });
});

describe("nivelRelativo", () => {
  it("el doble de amplitud son +6,02 dB relativos", () => {
    const r = nivelRelativo(0.5, 0.25);
    expect(r.nivel).toBeCloseTo(6.0206, 4);
    expect(r.procedencia.escala).toBe("relativa");
  });
});
