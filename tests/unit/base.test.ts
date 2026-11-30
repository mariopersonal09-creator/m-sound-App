// Test mínimo del día 1: comprueba que Vitest y TypeScript funcionan.
import { describe, expect, it } from "vitest";

describe("base del proyecto", () => {
  it("ejecuta pruebas en TypeScript", () => {
    const velocidadSonido: number = 343; // m/s
    // 1 ms de recorrido a 343 m/s son 0,343 m.
    expect(velocidadSonido * 0.001).toBeCloseTo(0.343, 12);
  });
});
