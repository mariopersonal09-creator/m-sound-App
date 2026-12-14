// Día 6: diferencia de fase.
import { describe, expect, it } from "vitest";
import { diferenciaDeFase, envolver, gradosARadianes } from "../../compartido/core/fase.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

describe("envolver", () => {
  it("deja los ángulos en (−π, π]", () => {
    expect(envolver(Math.PI)).toBe(Math.PI);
    expect(envolver(-Math.PI)).toBe(Math.PI);
    expect(envolver(3 * Math.PI / 2)).toBeCloseTo(-Math.PI / 2, 15);
    expect(envolver(-7 * Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(envolver(0)).toBe(0);
  });
});

describe("diferenciaDeFase", () => {
  it("a 100 Hz, 1 ms de retardo equivale a −36°", () => {
    const d = diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: 0.001 });
    expect(d.modeloGrados).toBeCloseTo(-36, 12);
    expect(d.envueltaGrados).toBeCloseTo(-36, 12);
    expect(d.vueltas).toBe(0);
  });

  it("a 100 Hz, 10 ms dan −360° en el modelo pero 0° envueltos: la lectura no ve la vuelta", () => {
    const d = diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: 0.01 });
    expect(d.modeloGrados).toBeCloseTo(-360, 10);
    expect(Math.abs(d.envueltaGrados)).toBeLessThan(1e-9);
    expect(d.vueltas).toBe(-1);
    // 0 ms y 10 ms dan la misma lectura envuelta a 100 Hz.
    const cero = diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: 0 });
    expect(Math.abs(d.envuelta - cero.envuelta)).toBeLessThan(1e-12);
  });

  it("la inversión de polaridad suma 180°", () => {
    const d = diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: 0.001, polaridadInvertida: true });
    expect(d.modeloGrados).toBeCloseTo(144, 12);
  });

  it("incluye las fases propias: φ₂ − φ₁", () => {
    const d = diferenciaDeFase({ frecuencia: 1000, diferenciaTiempo: 0, fase1: gradosARadianes(30), fase2: gradosARadianes(90) });
    expect(d.modeloGrados).toBeCloseTo(60, 12);
  });

  it("si la señal 2 llega antes (Δt < 0), la fase sube", () => {
    expect(diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: -0.001 }).modeloGrados).toBeCloseTo(36, 12);
  });

  it("rechaza entradas inválidas", () => {
    expect(() => diferenciaDeFase({ frecuencia: 0, diferenciaTiempo: 0 })).toThrow(ErrorDeEntrada);
    expect(() => diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: Number.NaN })).toThrow(ErrorDeEntrada);
    expect(() => diferenciaDeFase({ frecuencia: 100, diferenciaTiempo: 0, fase1: Number.POSITIVE_INFINITY })).toThrow(ErrorDeEntrada);
  });
});
