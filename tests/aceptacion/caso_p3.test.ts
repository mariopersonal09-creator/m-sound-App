// Aceptación P3 (briefing): «Un elemento reproduce su mapa. Dos configuraciones se comparan con
// idéntica audiencia, banda y excitación.» Todo con elementos SINTÉTICOS: no es ninguna caja real.
import { describe, expect, it } from "vitest";
import type { ConfiguracionArreglo } from "../../compartido/core/arreglo.ts";
import { bandaTercio } from "../../compartido/core/bandas.ts";
import { directividadDesdePolar, directividadLinea } from "../../compartido/core/elemento.ts";
import { mapaUnaCaja, type Malla } from "../../compartido/core/mapa.ts";
import { mapaVariasCajas } from "../../compartido/core/mapa_multi.ts";
import { fuentesDeArreglo, mapaArreglo } from "../../compartido/core/motor_arreglo.ts";
import { polarGaussiana } from "../../compartido/core/polar.ts";
import { compararArreglos, compararMapas } from "../../compartido/core/uniformidad.ts";

const g = (x: number) => (x * Math.PI) / 180;
const polar = polarGaussiana(1000, g(100), g(40));
const basicas = { nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };
const malla: Malla = { xMin: -10, xMax: 10, yMin: 3, yMax: 30, paso: 0.5, alturaOido: 1.2 };
const base = { colgado: { x: 0, y: 0, z: 7 }, azimut: 0, altura: 0.35, retrocesoCentro: 0 };

describe("Aceptación P3", () => {
  it("1. un arreglo de un elemento reproduce el mapa de esa caja, a una frecuencia y por banda", () => {
    const cfg: ConfiguracionArreglo = { ...base, nombre: "Uno", inclinacionSuperior: g(-10), angulos: [] };
    const fuentes = fuentesDeArreglo(cfg, { ...basicas, directividad: directividadDesdePolar(polar) });
    const caja = { posicion: fuentes[0].posicion, orientacion: fuentes[0].orientacion, ...basicas };

    const unaFrecuencia = mapaArreglo(fuentes, malla, { tipo: "frecuencia", frecuencia: 1000 }, "coherente");
    const etapa2 = mapaUnaCaja(caja, polar, malla);
    unaFrecuencia.niveles.forEach((n, k) => expect(n).toBeCloseTo(etapa2.niveles[k], 9));

    const espectro = { tipo: "banda" as const, banda: bandaTercio(3), excitacion: "rosa" as const };
    const porBanda = mapaArreglo(fuentes, malla, espectro, "coherente");
    const etapa3 = mapaVariasCajas([{ ...caja, nombre: "Uno 1", polar, retardo: 0, fasePropia: 0, polaridadInvertida: false }], malla, espectro, "coherente");
    porBanda.niveles.forEach((n, k) => expect(n).toBeCloseTo(etapa3.niveles[k], 9));
  });

  it("2. columna recta frente a curva en J: misma audiencia, banda de 2 kHz y excitación rosa", () => {
    const op = { ...basicas, directividad: directividadLinea(0.35, polar) };
    const recta = fuentesDeArreglo({ ...base, nombre: "A recta", inclinacionSuperior: g(-6), angulos: Array(7).fill(0) }, op);
    const jota = fuentesDeArreglo({ ...base, nombre: "B en J", inclinacionSuperior: g(-2), angulos: [1, 1, 2, 3, 4, 6, 8].map(g) }, op);
    const espectro = { tipo: "banda" as const, banda: bandaTercio(3), excitacion: "rosa" as const };
    const r = compararArreglos(recta, jota, malla, espectro, "coherente", { minimo: -30, maximo: 0 });

    // La comparación informa uniformidad Y nivel mínimo, con las condiciones compartidas.
    expect(r.diferencia.dispersion).toBeCloseTo(r.b.dispersion - r.a.dispersion, 12);
    expect(r.diferencia.minimo).toBeCloseTo(r.b.minimo - r.a.minimo, 12);
    expect(r.condiciones).toContain("Suma: Coherente (misma señal).");
    // Resultado de este caso sintético (valores en docs/caso_aceptacion_p3.md):
    expect(r.a.dispersion).toBeCloseTo(11.89, 1);
    expect(r.b.dispersion).toBeCloseTo(6.08, 1);
    expect(r.b.minimo).toBeGreaterThan(r.a.minimo);

    // Con otra excitación ya no se pueden comparar.
    const blanca = mapaArreglo(jota, malla, { ...espectro, excitacion: "blanca" }, "coherente");
    expect(() => compararMapas(r.mapaA, blanca, { minimo: -30, maximo: 0 })).toThrow(/misma excitación/);
  });
});
