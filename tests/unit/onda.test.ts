// Día 4: longitud de onda, velocidad del sonido y validación de entradas.
import { describe, expect, it } from "vitest";
import { longitudDeOnda, velocidadSonidoPorTemperatura } from "../../compartido/core/onda.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

describe("longitudDeOnda", () => {
  it("a 100 Hz con 343 m/s: λ = 3,43 m, λ/2 = 1,715 m, λ/4 = 0,8575 m", () => {
    const r = longitudDeOnda(100);
    expect(r.lambda).toBeCloseTo(3.43, 12);
    expect(r.mediaLambda).toBeCloseTo(1.715, 12);
    expect(r.cuartoLambda).toBeCloseTo(0.8575, 12);
    expect(r.procedencia.origen).toBe("modelo_ideal");
  });

  it("acepta otra velocidad: 1 kHz con 340 m/s → 0,34 m", () => {
    expect(longitudDeOnda(1000, 340).lambda).toBeCloseTo(0.34, 12);
  });

  it.each([0, -100, Number.NaN, Number.POSITIVE_INFINITY])("rechaza la frecuencia %s", f => {
    expect(() => longitudDeOnda(f)).toThrow(ErrorDeEntrada);
  });

  it("rechaza velocidad 0 o negativa con un mensaje que nombra el campo", () => {
    expect(() => longitudDeOnda(100, 0)).toThrow("Velocidad del sonido (m/s): debe ser mayor que 0.");
    expect(() => longitudDeOnda(100, -343)).toThrow(ErrorDeEntrada);
  });
});

describe("velocidadSonidoPorTemperatura", () => {
  it("a 20 °C da 343,42 m/s y a 0 °C, 331,3 m/s", () => {
    expect(velocidadSonidoPorTemperatura(20).velocidad).toBeCloseTo(343.42, 12);
    expect(velocidadSonidoPorTemperatura(0).velocidad).toBeCloseTo(331.3, 12);
  });

  it("declara sus supuestos (aire seco, aproximación lineal)", () => {
    expect(velocidadSonidoPorTemperatura(25).procedencia.supuestos.join(" ")).toMatch(/aire seco/i);
  });

  it("rechaza temperaturas no finitas o que darían c ≤ 0", () => {
    expect(() => velocidadSonidoPorTemperatura(Number.NaN)).toThrow(ErrorDeEntrada);
    expect(() => velocidadSonidoPorTemperatura(-600)).toThrow(ErrorDeEntrada);
  });
});
