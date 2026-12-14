// Día 16: mapa de dos cajas (coherente e incoherente).
import { describe, expect, it } from "vitest";
import { bandaTercio } from "../../compartido/core/bandas.ts";
import type { FuenteCoherente } from "../../compartido/core/interferencia.ts";
import { mapaUnaCaja, porcentajeEnRango, type Malla } from "../../compartido/core/mapa.ts";
import { mapaVariasCajas } from "../../compartido/core/mapa_multi.ts";
import { polarGaussiana } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const polar = polarGaussiana(1000, Math.PI / 2, Math.PI / 2);
function caja(nombre: string, x: number, extra: Partial<FuenteCoherente> = {}): FuenteCoherente {
  return {
    nombre, posicion: { x, y: 0, z: 2 }, orientacion: { azimut: 0, elevacion: 0 }, polar,
    nivelEje: 0, distanciaReferencia: 1, escala: "relativa", retardo: 0, fasePropia: 0, polaridadInvertida: false, ...extra,
  };
}
const malla: Malla = { xMin: -6, xMax: 6, yMin: 2, yMax: 20, paso: 0.5, alturaOido: 1.2 };
const A = caja("A", -3), B = caja("B", 3);
const f1k = { tipo: "frecuencia" as const, frecuencia: 1000 };
const columnaCentral = (xs: Float64Array) => xs.findIndex(x => x === 0);

describe("mapa de varias cajas", () => {
  it("con una sola caja reproduce exactamente el mapa de una caja (Etapa 2)", () => {
    const multi = mapaVariasCajas([A], malla, f1k, "coherente");
    const una = mapaUnaCaja({ posicion: A.posicion, orientacion: A.orientacion, nivelEje: 0, distanciaReferencia: 1, escala: "relativa" }, polar, malla);
    multi.niveles.forEach((n, k) => expect(n).toBeCloseTo(una.niveles[k], 10));
  });

  it("incoherente: cada punto es la suma de energías de los dos mapas de una caja", () => {
    const m = mapaVariasCajas([A, B], malla, f1k, "incoherente");
    const a = mapaVariasCajas([A], malla, f1k, "incoherente"), b = mapaVariasCajas([B], malla, f1k, "incoherente");
    m.niveles.forEach((n, k) => expect(n).toBeCloseTo(10 * Math.log10(10 ** (a.niveles[k] / 10) + 10 ** (b.niveles[k] / 10)), 10));
  });

  it("coherente y simétrico: en la línea central suma +6,02 dB respecto a una caja", () => {
    const m = mapaVariasCajas([A, B], malla, f1k, "coherente");
    const a = mapaVariasCajas([A], malla, f1k, "coherente");
    const i = columnaCentral(m.xs), nx = m.xs.length;
    for (let j = 0; j < m.ys.length; j++) {
      expect(m.niveles[j * nx + i] - a.niveles[j * nx + i]).toBeCloseTo(20 * Math.log10(2), 9);
    }
  });

  it("el mapa coherente de dos cajas simétricas es simétrico en x", () => {
    const m = mapaVariasCajas([A, B], malla, f1k, "coherente");
    const nx = m.xs.length;
    for (let j = 0; j < m.ys.length; j++) {
      for (let i = 0; i < nx; i++) expect(m.niveles[j * nx + i]).toBeCloseTo(m.niveles[j * nx + (nx - 1 - i)], 9);
    }
  });

  it("con 1 ms en B, la línea central tiene un nulo total a 500 Hz y suma en fase a 1 kHz", () => {
    const conRetardo = [A, { ...B, retardo: 0.001 }];
    const m500 = mapaVariasCajas(conRetardo, malla, { tipo: "frecuencia", frecuencia: 500 }, "coherente");
    const m1k = mapaVariasCajas(conRetardo, malla, f1k, "coherente");
    const a = mapaVariasCajas([A], malla, f1k, "coherente");
    const i = columnaCentral(m500.xs), nx = m500.xs.length;
    for (let j = 0; j < m500.ys.length; j++) {
      expect(m500.niveles[j * nx + i] - a.niveles[j * nx + i]).toBeLessThan(-100);
      expect(m1k.niveles[j * nx + i] - a.niveles[j * nx + i]).toBeCloseTo(20 * Math.log10(2), 9);
    }
  });

  it("la suma coherente varía más en el público que la incoherente (peine)", () => {
    const coh = mapaVariasCajas([A, B], malla, f1k, "coherente");
    const inc = mapaVariasCajas([A, B], malla, f1k, "incoherente");
    expect(coh.maximo - coh.minimo).toBeGreaterThan(inc.maximo - inc.minimo);
    // El % dentro de un rango NO siempre baja: el máximo coherente sube 6 dB en el centro.
    expect(porcentajeEnRango(coh, coh.maximo - 6, coh.maximo).validos).toBe(coh.xs.length * coh.ys.length);
  });

  it("por banda: con una caja coincide con el mapa a una frecuencia", () => {
    const banda = mapaVariasCajas([A], malla, { tipo: "banda", banda: bandaTercio(0), excitacion: "rosa" }, "coherente");
    const f = mapaVariasCajas([A], malla, f1k, "coherente");
    banda.niveles.forEach((n, k) => expect(n).toBeCloseTo(f.niveles[k], 10));
  });

  it("por banda: suaviza el peine (menos variación que a una frecuencia)", () => {
    const enBanda = mapaVariasCajas([A, B], malla, { tipo: "banda", banda: bandaTercio(0), excitacion: "rosa" }, "coherente");
    const unaF = mapaVariasCajas([A, B], malla, f1k, "coherente");
    expect(enBanda.maximo - enBanda.minimo).toBeLessThan(unaF.maximo - unaF.minimo);
    expect(enBanda.procedencia.supuestos.join(" ")).toMatch(/ruido rosa/);
  });

  it("rechaza espectros inválidos y cálculos demasiado grandes", () => {
    expect(() => mapaVariasCajas([A, B], malla, { tipo: "otro" } as never, "coherente")).toThrow(/Espectro/);
    expect(() => mapaVariasCajas([A, B], malla, { tipo: "frecuencia", frecuencia: -1 }, "coherente")).toThrow(ErrorDeEntrada);
    const enorme: Malla = { xMin: -50, xMax: 50, yMin: 1, yMax: 200, paso: 0.5, alturaOido: 1.2 };
    expect(() => mapaVariasCajas([A, { ...B, retardo: 0.2 }], enorme, { tipo: "banda", banda: bandaTercio(10), excitacion: "rosa" }, "coherente"))
      .toThrow(/evaluaciones/);
  });
});
