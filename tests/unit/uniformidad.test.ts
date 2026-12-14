// Día 22: percentiles ponderados por área, resumen de uniformidad y comparación A/B.
import { describe, expect, it } from "vitest";
import { bandaTercio } from "../../compartido/core/bandas.ts";
import { directividadDesdePolar } from "../../compartido/core/elemento.ts";
import type { Malla } from "../../compartido/core/mapa.ts";
import { fuentesDeArreglo, mapaArreglo } from "../../compartido/core/motor_arreglo.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";
import { compararMapas, percentilPonderado, pesosDeArea, resumenUniformidad } from "../../compartido/core/uniformidad.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

describe("percentil ponderado", () => {
  it("con pesos iguales toma el primer valor que alcanza p %", () => {
    const v = [5, 1, 4, 2, 3, 10, 9, 8, 7, 6], w = Array(10).fill(1);
    expect(percentilPonderado(v, w, 10)).toBe(1);
    expect(percentilPonderado(v, w, 50)).toBe(5);
    expect(percentilPonderado(v, w, 90)).toBe(9);
    expect(percentilPonderado(v, w, 100)).toBe(10);
    expect(percentilPonderado(v, w, 0)).toBe(1);
  });

  it("los pesos cambian el resultado; los NaN no cuentan y −∞ es el más bajo", () => {
    expect(percentilPonderado([0, 10], [9, 1], 50)).toBe(0);
    expect(percentilPonderado([0, 10], [1, 9], 50)).toBe(10);
    expect(percentilPonderado([Number.NaN, -Infinity, 3], [5, 1, 1], 10)).toBe(-Infinity);
    expect(percentilPonderado([Number.NaN, -Infinity, 3], [5, 1, 1], 60)).toBe(3);
  });

  it("rechaza entradas inválidas", () => {
    expect(() => percentilPonderado([1], [1], 101)).toThrow(ErrorDeEntrada);
    expect(() => percentilPonderado([1, 2], [1], 50)).toThrow(/uno por valor/);
    expect(() => percentilPonderado([1], [-1], 50)).toThrow(/≥ 0/);
    expect(() => percentilPonderado([Number.NaN], [1], 50)).toThrow(/ningún punto/);
  });
});

describe("pesos por área", () => {
  it("regla del trapecio: media celda en los bordes y la suma da el área del rectángulo", () => {
    const xs = Float64Array.of(0, 1, 2, 3), ys = Float64Array.of(0, 1, 2);
    const w = pesosDeArea({ xs, ys });
    expect(Array.from(w.slice(0, 4))).toEqual([0.25, 0.5, 0.5, 0.25]);
    expect(Array.from(w.slice(4, 8))).toEqual([0.5, 1, 1, 0.5]);
    expect(w.reduce((s, x) => s + x, 0)).toBeCloseTo(3 * 2, 12);
  });
});

describe("resumen de uniformidad", () => {
  const malla: Malla = { xMin: -10, xMax: 10, yMin: 3, yMax: 30, paso: 0.5, alturaOido: 1.2 };
  const fuentes = fuentesDeArreglo(
    { nombre: "U", colgado: { x: 0, y: 0, z: 6 }, azimut: 0, inclinacionSuperior: 0, angulos: [], altura: 0.35, retrocesoCentro: 0 },
    { nivelEje: 0, distanciaReferencia: 1, escala: "relativa", directividad: directividadDesdePolar(polarOmnidireccional(1000)) });
  const mapa = mapaArreglo(fuentes, malla, { tipo: "frecuencia", frecuencia: 1000 }, "coherente");

  it("da el área total, P10 ≤ P50 ≤ P90 y la dispersión P90 − P10", () => {
    // La esquina más lejana está a √(10² + 30² + 4,625²) = 31,96 m: −30,09 dB. Con −31 dB entra todo.
    const r = resumenUniformidad(mapa, { minimo: -31, maximo: 0 });
    expect(r.area).toBeCloseTo(20 * 27, 9);
    expect(r.p10).toBeLessThanOrEqual(r.p50);
    expect(r.p50).toBeLessThanOrEqual(r.p90);
    expect(r.dispersion).toBeCloseTo(r.p90 - r.p10, 12);
    expect(r.minimo).toBeCloseTo(mapa.minimo, 12);
    expect(r.porcentajeEnRango).toBe(100);
    expect(r.porcentajeNulos).toBe(0);
  });

  it("A contra A: todas las diferencias son 0", () => {
    const c = compararMapas(mapa, mapa, { minimo: -25, maximo: -15 });
    Object.values(c.diferencia).forEach(d => expect(d).toBe(0));
    expect(c.condiciones.join(" ")).toMatch(/Audiencia: x de -10 a 10 m/);
  });

  it("exige la misma audiencia, el mismo espectro y la misma excitación", () => {
    const rango = { minimo: -30, maximo: 0 };
    const otraAudiencia = mapaArreglo(fuentes, { ...malla, alturaOido: 1.7 }, { tipo: "frecuencia", frecuencia: 1000 }, "coherente");
    expect(() => compararMapas(mapa, otraAudiencia, rango)).toThrow(/misma zona, paso y altura de oído/);
    const banda = bandaTercio(0);
    const rosa = mapaArreglo(fuentes, malla, { tipo: "banda", banda, excitacion: "rosa" }, "coherente");
    const blanca = mapaArreglo(fuentes, malla, { tipo: "banda", banda, excitacion: "blanca" }, "coherente");
    expect(() => compararMapas(mapa, rosa, rango)).toThrow(/misma frecuencia, o la misma banda/);
    expect(() => compararMapas(rosa, blanca, rango)).toThrow(/misma excitación/);
    const incoherente = mapaArreglo(fuentes, malla, { tipo: "frecuencia", frecuencia: 1000 }, "incoherente");
    expect(() => compararMapas(mapa, incoherente, rango)).toThrow(/mismo tipo de suma/);
    expect(() => resumenUniformidad(mapa, { minimo: 0, maximo: -1 })).toThrow(/Rango/);
  });
});
