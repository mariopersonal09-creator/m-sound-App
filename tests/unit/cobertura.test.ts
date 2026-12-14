// Día 10: cobertura geométrica y ángulos desde la caja.
import { describe, expect, it } from "vitest";
import { angulosDesdeCaja, anchoCobertura, ejesDeCaja, orientacionHacia } from "../../compartido/core/cobertura.ts";
import { gradosARadianes as rad } from "../../compartido/core/fase.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const caja = { x: 0, y: 0, z: 3 };

describe("anchoCobertura", () => {
  it("a 10 m con 90° de apertura: W = 20 m", () => {
    expect(anchoCobertura(10, rad(90))).toBeCloseTo(20, 12);
  });
  it("a 10 m con 60°: W = 2·10·tan 30° ≈ 11,547 m", () => {
    expect(anchoCobertura(10, rad(60))).toBeCloseTo(11.5470054, 6);
  });
  it("rechaza aperturas de 0°, de 180° o más, y distancias no positivas", () => {
    expect(() => anchoCobertura(10, 0)).toThrow(ErrorDeEntrada);
    expect(() => anchoCobertura(10, Math.PI)).toThrow(/menor que 180°/);
    expect(() => anchoCobertura(0, rad(90))).toThrow(ErrorDeEntrada);
  });
});

describe("ejes de la caja", () => {
  it("son ortonormales para cualquier orientación", () => {
    for (const [az, el] of [[0, 0], [30, -10], [-75, 25], [180, 5]]) {
      const { adelante: a, derecha: d, arriba: u } = ejesDeCaja({ azimut: rad(az), elevacion: rad(el) });
      for (const v of [a, d, u]) expect(Math.hypot(...v)).toBeCloseTo(1, 14);
      expect(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]).toBeCloseTo(0, 14);
      expect(a[0] * u[0] + a[1] * u[1] + a[2] * u[2]).toBeCloseTo(0, 14);
    }
  });
  it("sin giro ni inclinación: adelante = +y, arriba = +z", () => {
    const { adelante, arriba } = ejesDeCaja({ azimut: 0, elevacion: 0 });
    expect(adelante.map(v => v + 0)).toEqual([0, 1, 0]);
    expect(arriba.map(v => v + 0)).toEqual([0, 0, 1]);
  });
});

describe("angulosDesdeCaja", () => {
  it("si la caja apunta al receptor, los ángulos son 0 (también inclinada)", () => {
    const receptor = { x: 4, y: 15, z: 1.2 };
    const o = orientacionHacia(caja, receptor);
    const a = angulosDesdeCaja(caja, o, receptor);
    expect(Math.abs(a.azimut)).toBeLessThan(1e-12);
    expect(Math.abs(a.elevacion)).toBeLessThan(1e-12);
    expect(a.distancia).toBeCloseTo(Math.hypot(4, 15, 1.8), 12);
  });

  it("un punto a 45° a la derecha da azimut +45°", () => {
    const a = angulosDesdeCaja(caja, { azimut: 0, elevacion: 0 }, { x: 10, y: 10, z: 3 });
    expect(a.azimut).toBeCloseTo(rad(45), 14);
    expect(a.elevacion).toBeCloseTo(0, 14);
  });

  it("al girar la caja 45° a la derecha, ese punto queda en su eje", () => {
    const a = angulosDesdeCaja(caja, { azimut: rad(45), elevacion: 0 }, { x: 10, y: 10, z: 3 });
    expect(a.azimut).toBeCloseTo(0, 14);
  });

  it("simetría: puntos espejados en x dan azimut opuesto y la misma elevación", () => {
    const o = { azimut: 0, elevacion: rad(-8) };
    for (const [x, y] of [[3, 10], [7, 4], [12, 20]]) {
      const d = angulosDesdeCaja(caja, o, { x, y, z: 1.2 });
      const i = angulosDesdeCaja(caja, o, { x: -x, y, z: 1.2 });
      expect(d.azimut).toBeCloseTo(-i.azimut, 14);
      expect(d.elevacion).toBeCloseTo(i.elevacion, 14);
    }
  });

  it("un punto por debajo del eje da elevación negativa", () => {
    const a = angulosDesdeCaja(caja, { azimut: 0, elevacion: 0 }, { x: 0, y: 10, z: 1.2 });
    expect(a.elevacion).toBeCloseTo(-Math.atan2(1.8, 10), 14);
  });

  it("orientacionHacia rechaza un punto igual a la posición de la caja", () => {
    expect(() => orientacionHacia(caja, caja)).toThrow(/coincide/);
  });
});
