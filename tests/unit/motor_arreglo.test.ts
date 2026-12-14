// Día 20: elemento sintético de línea y motor del arreglo.
import { describe, expect, it } from "vitest";
import type { ConfiguracionArreglo } from "../../compartido/core/arreglo.ts";
import { bandaTercio, promedioEnBanda } from "../../compartido/core/bandas.ts";
import { directividadDesdePolar, directividadLinea, sinc } from "../../compartido/core/elemento.ts";
import { cuadraticaTotal, contribuciones, nivelEnBanda, type FuenteCoherente } from "../../compartido/core/interferencia.ts";
import { mapaUnaCaja, type Malla } from "../../compartido/core/mapa.ts";
import {
  cuadraticaArreglo, fuentesDeArreglo, mapaArreglo, nivelesEnPuntos, trayectos, type FuenteArreglo,
} from "../../compartido/core/motor_arreglo.ts";
import { polarGaussiana, polarOmnidireccional } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const C = 343;
const g = (grados: number) => (grados * Math.PI) / 180;
const polar = polarGaussiana(1000, g(100), g(40));
const omni = polarOmnidireccional(1000);
const dB = (p2: number) => 10 * Math.log10(p2);

function columna(n: number, extra: Partial<ConfiguracionArreglo> = {}): ConfiguracionArreglo {
  return {
    nombre: "L", colgado: { x: 0, y: 0, z: 0 }, azimut: 0, inclinacionSuperior: 0,
    angulos: Array(n - 1).fill(0), altura: 0.35, retrocesoCentro: 0, ...extra,
  };
}
const basicas = { nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };

describe("elemento sintético de línea continua", () => {
  it("sinc: vale 1 en 0 y se anula en ±π", () => {
    expect(sinc(0)).toBe(1);
    expect(sinc(Math.PI)).toBeCloseTo(0, 15);
    expect(sinc(Math.PI / 2)).toBeCloseTo(2 / Math.PI, 15);
  });

  it("D = 1 en el eje, cero donde sen(el) = c/(H·f) y negativo en el primer lóbulo lateral", () => {
    const d = directividadLinea(0.35, omni);
    const f = 4000;
    expect(d.preparar(0, 0, C)(f).re).toBe(1);
    const ceroEl = Math.asin(C / (0.35 * f));
    expect(d.preparar(0, ceroEl, C)(f).re).toBeCloseTo(0, 12);
    const lobulo = Math.asin(1.43 * C / (0.35 * f)); // x ≈ 1,43π: centro del primer lóbulo lateral
    expect(d.preparar(0, lobulo, C)(f).re).toBeLessThan(0);
    // −3,92 dB en x = π/2
    const mitad = Math.asin(C / (2 * 0.35 * f));
    expect(20 * Math.log10(d.preparar(0, mitad, C)(f).re)).toBeCloseTo(20 * Math.log10(2 / Math.PI), 10);
  });

  it("en horizontal usa la polar dada, sin depender de la frecuencia", () => {
    const d = directividadLinea(0.35, polar);
    const a = d.preparar(g(50), 0, C);
    expect(20 * Math.log10(a(200).re)).toBeCloseTo(-6.02, 2);
    expect(a(200).re).toBeCloseTo(a(10_000).re, 15);
  });
});

describe("motor del arreglo", () => {
  it("con una polar fija da exactamente lo mismo que el motor de la Etapa 3", () => {
    const cajas: FuenteCoherente[] = [
      { nombre: "A", posicion: { x: -2, y: 0, z: 3 }, orientacion: { azimut: g(10), elevacion: g(-5) }, polar, nivelEje: 0, distanciaReferencia: 1, escala: "relativa", retardo: 0, fasePropia: 0.3, polaridadInvertida: false },
      { nombre: "B", posicion: { x: 2, y: 0, z: 3 }, orientacion: { azimut: g(-10), elevacion: g(-5) }, polar, nivelEje: -2, distanciaReferencia: 1, escala: "relativa", retardo: 0.0007, fasePropia: 0, polaridadInvertida: true },
    ];
    const comoArreglo: FuenteArreglo[] = cajas.map(({ polar: p, ...resto }) => ({ ...resto, directividad: directividadDesdePolar(p) }));
    for (const punto of [{ x: 1, y: 9, z: 1.2 }, { x: -6, y: 4, z: 1.2 }]) {
      const ks = contribuciones(cajas, punto, C), ts = trayectos(comoArreglo, punto, C);
      for (const f of [63, 500, 1234.5, 8000]) {
        for (const modo of ["coherente", "incoherente"] as const) {
          expect(cuadraticaArreglo(ts, f, modo) / cuadraticaTotal(ks, f, modo)).toBeCloseTo(1, 12);
        }
      }
      const banda = bandaTercio(3); // 2 kHz
      const n = nivelesEnPuntos(comoArreglo, [punto], { tipo: "banda", banda, excitacion: "rosa" }, "coherente", C).niveles[0];
      expect(n).toBeCloseTo(nivelEnBanda(cajas, punto, banda, "coherente", "rosa", C).nivel, 10);
    }
  });

  it("un arreglo de UN elemento reproduce el mapa de esa caja (aceptación del briefing)", () => {
    const cfg = columna(1, { colgado: { x: 0, y: 0, z: 6 }, inclinacionSuperior: g(-12) });
    const fuentes = fuentesDeArreglo(cfg, { ...basicas, directividad: directividadDesdePolar(polar) });
    const malla: Malla = { xMin: -10, xMax: 10, yMin: 2, yMax: 24, paso: 0.5, alturaOido: 1.2 };
    const arreglo = mapaArreglo(fuentes, malla, { tipo: "frecuencia", frecuencia: 1000 }, "coherente", C);
    const caja = mapaUnaCaja({ posicion: fuentes[0].posicion, orientacion: fuentes[0].orientacion, ...basicas }, polar, malla);
    arreglo.niveles.forEach((nivel, k) => expect(nivel).toBeCloseTo(caja.niveles[k], 9));
    expect(arreglo.maximo).toBeCloseTo(caja.maximo, 9);
  });

  it("N elementos en fase, lejos y de frente: +20·log₁₀(N) respecto a uno", () => {
    const n = 8;
    const d = directividadLinea(0.35, omni);
    const lejos = { x: 0, y: 3000, z: -1.4 }; // a la altura del centro de la columna
    const una = nivelesEnPuntos(fuentesDeArreglo(columna(1, { colgado: { x: 0, y: 0, z: -1.225 } }), { ...basicas, directividad: d }), [lejos], { tipo: "frecuencia", frecuencia: 1000 }, "coherente", C).niveles[0];
    const todas = nivelesEnPuntos(fuentesDeArreglo(columna(n), { ...basicas, directividad: d }), [lejos], { tipo: "frecuencia", frecuencia: 1000 }, "coherente", C).niveles[0];
    expect(todas - una).toBeCloseTo(20 * Math.log10(n), 3);
  });

  it("columna recta de N líneas = una línea continua de largo N·H en campo lejano (primer nulo en sen θ = λ/L)", () => {
    const n = 8, H = 0.35, L = n * H, f = 2000, r = 20_000;
    const fuentes = fuentesDeArreglo(columna(n), { ...basicas, directividad: directividadLinea(H, omni) });
    const centroZ = -L / 2;
    const nivel = (theta: number) => nivelesEnPuntos(fuentes, [{ x: 0, y: r * Math.cos(theta), z: centroZ + r * Math.sin(theta) }], { tipo: "frecuencia", frecuencia: f }, "coherente", C).niveles[0];
    const eje = nivel(0);
    for (const grados of [1, 2, 3, 5, 8, -4]) {
      const theta = g(grados);
      const esperado = 20 * Math.log10(Math.abs(sinc((Math.PI * L * f * Math.sin(theta)) / C)));
      expect(nivel(theta) - eje).toBeCloseTo(esperado, 1);
    }
    const nulo = Math.asin(C / (f * L));
    expect(nivel(nulo) - eje).toBeLessThan(-40);
  });

  it("ganancia, retardo y polaridad por elemento", () => {
    const cfg = columna(2);
    const d = directividadDesdePolar(omni);
    const fuentes = fuentesDeArreglo(cfg, { ...basicas, directividad: d, ganancias: [0, -6], retardos: [0, 0.001], polaridades: [false, true] });
    expect(fuentes[1].nivelEje).toBe(-6);
    expect(fuentes[1].retardo).toBe(0.001);
    expect(fuentes[1].polaridadInvertida).toBe(true);
    expect(() => fuentesDeArreglo(cfg, { ...basicas, directividad: d, ganancias: [0] })).toThrow(/un valor por elemento \(2\)/);
  });

  it("incoherente por banda: promedia |D(f)|², que cambia con la frecuencia", () => {
    const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadLinea(0.35, omni) });
    const punto = { x: 0, y: 5, z: -3 };
    const banda = bandaTercio(6); // 4 kHz
    const [t] = trayectos(fuentes, punto, C);
    const esperado = promedioEnBanda(banda, "rosa", 16, f => t.amplitud ** 2 * t.directividad(f).re ** 2);
    const obtenido = nivelesEnPuntos(fuentes, [punto], { tipo: "banda", banda, excitacion: "rosa" }, "incoherente", C).niveles[0];
    expect(obtenido).toBeCloseTo(dB(esperado), 10);
    // y no es el valor de una sola frecuencia
    expect(Math.abs(obtenido - dB(t.amplitud ** 2 * t.directividad(banda.centro).re ** 2))).toBeGreaterThan(0.1);
  });

  it("un punto sobre un elemento queda sin nivel (NaN) y se respeta el límite de trabajo", () => {
    const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadDesdePolar(omni) });
    expect(nivelesEnPuntos(fuentes, [fuentes[0].posicion], { tipo: "frecuencia", frecuencia: 100 }, "coherente").niveles[0]).toBeNaN();
    const muchas = fuentesDeArreglo(columna(64), { ...basicas, directividad: directividadLinea(0.35, omni) });
    const malla: Malla = { xMin: -20, xMax: 20, yMin: 1, yMax: 60, paso: 0.1, alturaOido: -30 };
    expect(() => mapaArreglo(muchas, malla, { tipo: "banda", banda: bandaTercio(10), excitacion: "rosa" }, "coherente"))
      .toThrow(/evaluaciones y el máximo/);
  });

  it("rechaza fuentes sin directividad", () => {
    const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadDesdePolar(omni) });
    expect(() => trayectos([{ ...fuentes[0], directividad: undefined as never }], { x: 0, y: 5, z: 0 })).toThrow(ErrorDeEntrada);
  });
});
