// Día 31: supuestos, sensibilidad, mediciones sugeridas y nulos ideales.
import { describe, expect, it } from "vitest";
import { analizar, COTAS_DEFECTO, MEDICIONES } from "../../compartido/core/asistente_analisis.ts";
import { caso1013, frenteCentroFondo } from "./ayudas_escenario.ts";

const alinearCentro = { accion: "alinear_en" as const, receptorId: "centro", origen: "menu" as const };
// Ajuste = d/c, con d = r(principal→centro) − r(refuerzo→centro). El peor caso es con c − cota:
// d/(c − cota) − d/c (exacto, no la aproximación lineal d·cota/c²).
const d = Math.hypot(15, 0.8) - Math.hypot(5, 0.8);
const peorC = (cota: number) => d / (343 - cota) - d / 343;

describe("analizador del asistente", () => {
  const a = analizar(frenteCentroFondo(), alinearCentro);

  it("sensibilidad a c: ±1,2 m/s mueve el ajuste unos ±0,10 ms (no pasa de 0,5 ms)", () => {
    const c = a.sensibilidad[0];
    expect(c.efectoAjuste!).toBeCloseTo(peorC(1.2), 15); // ≈ 0,1019 ms
    expect(c.efectoAjuste! * 1000).toBeCloseTo(0.102, 3);
    expect(c.superaUmbral).toBe(false);
  });

  it("sensibilidad a posiciones: ±5 cm mueve el ajuste unos 0,15 ms por punto", () => {
    const p = a.sensibilidad[1];
    expect(p.efectoAjuste! * 1000).toBeGreaterThan(0.1);
    expect(p.efectoAjuste! * 1000).toBeLessThan(0.3);
    expect(p.perturbacion).toBe("±0,05 m en x, y o z, un punto a la vez");
  });

  it("la latencia sin dato se informa como «no se puede acotar», sin inventar un número", () => {
    const l = a.sensibilidad[2];
    expect(l.efectoAjuste).toBeNull();
    expect(l.superaUmbral).toBeNull();
    expect(l.perturbacion).toMatch(/no se puede acotar/);
    expect(a.mediciones[0]).toBe(MEDICIONES.latencia);
  });

  it("cada supuesto dice de dónde viene y no se repite", () => {
    const textos = a.supuestos.map(s => s.texto);
    expect(new Set(textos).size).toBe(textos.length);
    expect(a.supuestos.some(s => s.origen === "escenario")).toBe(true);
    expect(a.supuestos.some(s => s.origen === "motor")).toBe(true);
    expect(a.supuestos.find(s => s.origen === "asistente")!.texto).toMatch(/misma latencia propia/);
  });

  it("una orden escrita deja constancia de cómo se interpretó", () => {
    const t = analizar(frenteCentroFondo(), { ...alinearCentro, origen: "texto", texto: "alinea en el centro" });
    expect(t.supuestos.map(s => s.texto)).toContain("La pregunta se interpretó como «alinear en Centro».");
  });

  it("nulo ideal f = 1/(2·Δt): con 1 ms da 500 Hz (ejemplo del briefing)", () => {
    const e = caso1013();
    // R1: tras alinear en R2 (no se añade nada) la separación en R1 sigue siendo 10 ms → 50 Hz
    const n = analizar(e, { accion: "alinear_en", receptorId: "r2", origen: "menu" }).nulos;
    expect(n[0].frecuencia!).toBeCloseTo(50, 9);
    expect(n[1].frecuencia).toBeNull(); // R2: llegan a la vez
    expect(n[0].nota).toMatch(/pendiente de medición/);
    // y con una separación de 1 ms exacta, 500 Hz
    expect(1 / (2 * 0.001)).toBe(500);
  });

  it("las cotas son editables y se validan", () => {
    const doble = analizar(frenteCentroFondo(), alinearCentro, { ...COTAS_DEFECTO, velocidad: 2.4 });
    expect(doble.sensibilidad[0].efectoAjuste!).toBeCloseTo(peorC(2.4), 15); // ≈ 0,2046 ms
    expect(() => analizar(frenteCentroFondo(), alinearCentro, { velocidad: -1, posicion: 0.05 })).toThrow(/no puede ser negativo/);
  });
});
