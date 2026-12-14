// Día 21: corte vertical y perfil del frente al fondo.
import { describe, expect, it } from "vitest";
import type { ConfiguracionArreglo } from "../../compartido/core/arreglo.ts";
import { bandaTercio } from "../../compartido/core/bandas.ts";
import { corteVertical, perfilFrenteFondo, puntoDelPlano, type MallaCorte } from "../../compartido/core/corte.ts";
import { directividadDesdePolar, directividadLinea } from "../../compartido/core/elemento.ts";
import { fuentesDeArreglo, nivelesEnPuntos } from "../../compartido/core/motor_arreglo.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const g = (grados: number) => (grados * Math.PI) / 180;
const omni = polarOmnidireccional(1000);
const basicas = { nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };
const f1k = { tipo: "frecuencia" as const, frecuencia: 1000 };

function cfg(n: number, extra: Partial<ConfiguracionArreglo> = {}): ConfiguracionArreglo {
  return {
    nombre: "L", colgado: { x: 0, y: 0, z: 8 }, azimut: 0, inclinacionSuperior: 0,
    angulos: Array(n - 1).fill(0), altura: 0.35, retrocesoCentro: 0, ...extra,
  };
}
const corte = (extra: Partial<MallaCorte> = {}): MallaCorte => ({
  origen: { x: 0, y: 0 }, azimut: 0, uMin: 0.5, uMax: 20, zMin: 0, zMax: 12, paso: 0.5, ...extra,
});

describe("corte vertical", () => {
  it("un elemento omnidireccional: L = −20·log₁₀(r) en cada punto del corte", () => {
    const fuentes = fuentesDeArreglo(cfg(1), { ...basicas, directividad: directividadDesdePolar(omni) });
    const c = corteVertical(fuentes, corte(), f1k, "coherente");
    const centro = fuentes[0].posicion;
    c.zs.forEach((z, j) => c.us.forEach((u, i) => {
      const r = Math.hypot(u - centro.y, z - centro.z);
      expect(c.niveles[j * c.us.length + i]).toBeCloseTo(-20 * Math.log10(r), 10);
    }));
  });

  it("columna recta horizontal: el corte es simétrico arriba y abajo del centro", () => {
    const fuentes = fuentesDeArreglo(cfg(8), { ...basicas, directividad: directividadLinea(0.35, omni) });
    const centroZ = 8 - 1.4;
    const c = corteVertical(fuentes, corte({ zMin: centroZ - 6, zMax: centroZ + 6, paso: 0.25 }), { tipo: "frecuencia", frecuencia: 2000 }, "coherente");
    const nu = c.us.length, nz = c.zs.length;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) {
      expect(c.niveles[j * nu + i]).toBeCloseTo(c.niveles[(nz - 1 - j) * nu + i], 8);
    }
  });

  it("girar el arreglo y el plano juntos no cambia el corte", () => {
    const op = { ...basicas, directividad: directividadLinea(0.35, omni) };
    const angulos = [1, 2, 4, 6].map(g);
    const a = corteVertical(fuentesDeArreglo(cfg(5, { angulos }), op), corte(), f1k, "coherente");
    const b = corteVertical(fuentesDeArreglo(cfg(5, { angulos, azimut: g(35), colgado: { x: 3, y: -2, z: 8 } }), op),
      corte({ azimut: g(35), origen: { x: 3, y: -2 } }), f1k, "coherente");
    a.niveles.forEach((n, k) => expect(b.niveles[k]).toBeCloseTo(n, 9));
  });

  it("el punto del plano usa la dirección del azimut", () => {
    const p = puntoDelPlano({ origen: { x: 1, y: 2 }, azimut: g(90) }, 10, 1.2);
    expect(p.x).toBeCloseTo(11, 12);
    expect(p.y).toBeCloseTo(2, 12);
    expect(p.z).toBe(1.2);
  });

  it("rechaza mallas inválidas", () => {
    const fuentes = fuentesDeArreglo(cfg(1), { ...basicas, directividad: directividadDesdePolar(omni) });
    expect(() => corteVertical(fuentes, corte({ paso: 0 }), f1k, "coherente")).toThrow(ErrorDeEntrada);
    expect(() => corteVertical(fuentes, corte({ uMax: 0 }), f1k, "coherente")).toThrow(/el final debe ser mayor que el inicio/);
    expect(() => corteVertical(fuentes, corte({ uMax: 2000, zMax: 2000, paso: 1 }), f1k, "coherente")).toThrow(/supera el máximo/);
  });
});

describe("perfil del frente al fondo", () => {
  it("coincide con el nivel calculado punto a punto, por banda", () => {
    const fuentes = fuentesDeArreglo(cfg(6, { angulos: [1, 2, 3, 5, 8].map(g) }), { ...basicas, directividad: directividadLinea(0.35, omni) });
    const espectro = { tipo: "banda" as const, banda: bandaTercio(3), excitacion: "rosa" as const };
    const linea = { origen: { x: 0, y: 0 }, azimut: 0, desde: 3, hasta: 30, paso: 1, alturaOido: 1.2 };
    const p = perfilFrenteFondo(fuentes, linea, espectro, "coherente");
    expect(p.distancias).toHaveLength(28);
    const puntos = Array.from(p.distancias, u => ({ x: 0, y: u, z: 1.2 }));
    const directo = nivelesEnPuntos(fuentes, puntos, espectro, "coherente").niveles;
    p.niveles.forEach((n, k) => expect(n).toBeCloseTo(directo[k], 12));
    expect(p.caidaFrenteFondo).toBeCloseTo(p.niveles[0] - p.niveles[27], 12);
  });

  it("un elemento omnidireccional: el nivel baja con la distancia y cae 20·log₁₀(r_fondo/r_frente)", () => {
    const fuentes = fuentesDeArreglo(cfg(1, { colgado: { x: 0, y: 0, z: 1.375 } }), { ...basicas, directividad: directividadDesdePolar(omni) });
    // centro a 1,2 m de altura: r = u exacto
    const p = perfilFrenteFondo(fuentes, { origen: { x: 0, y: 0 }, azimut: 0, desde: 2, hasta: 32, paso: 2, alturaOido: 1.2 }, f1k, "coherente");
    for (let k = 1; k < p.niveles.length; k++) expect(p.niveles[k]).toBeLessThan(p.niveles[k - 1]);
    expect(p.caidaFrenteFondo).toBeCloseTo(20 * Math.log10(32 / 2), 10);
  });
});
