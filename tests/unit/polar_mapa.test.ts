// Día 11: polar sintética y mapa de una caja.
import { describe, expect, it } from "vitest";
import { gradosARadianes as rad } from "../../compartido/core/fase.ts";
import { mapaUnaCaja, porcentajeEnRango, type CajaEnMapa, type Malla } from "../../compartido/core/mapa.ts";
import { crearPolar, gananciaPolar, MENOS_6_DB, polarGaussiana, polarOmnidireccional } from "../../compartido/core/polar.ts";
import { procedencia } from "../../compartido/core/resultado.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const sintetica = procedencia("modelo_ideal", "relativa", ["prueba"]);
const caja: CajaEnMapa = {
  posicion: { x: 0, y: 0, z: 1.2 }, orientacion: { azimut: 0, elevacion: 0 },
  nivelEje: 0, distanciaReferencia: 1, escala: "relativa",
};
const malla: Malla = { xMin: -15, xMax: 15, yMin: -15, yMax: 15, paso: 0.5, alturaOido: 1.2 };

describe("polar", () => {
  it("interpola linealmente en dB entre ángulos", () => {
    const p = crearPolar({
      nombre: "p", frecuencia: 1000,
      horizontal: { angulos: [rad(-180), rad(0), rad(2), rad(180)], ganancias: [-20, 0, -2, -20] },
      vertical: { angulos: [rad(-90), rad(90)], ganancias: [0, 0] },
    }, sintetica);
    expect(gananciaPolar(p, rad(1), 0)).toBeCloseTo(-1, 12);
  });

  it("la horizontal es circular: une −170° con 170° pasando por 180°", () => {
    const p = crearPolar({
      nombre: "p", frecuencia: 1000,
      horizontal: { angulos: [rad(-170), rad(0), rad(170)], ganancias: [-10, 0, -20] },
      vertical: { angulos: [rad(-90), rad(90)], ganancias: [0, 0] },
    }, sintetica);
    expect(gananciaPolar(p, rad(180), 0)).toBeCloseTo(-15, 12);
    expect(gananciaPolar(p, rad(-180), 0)).toBeCloseTo(-15, 12);
  });

  it("la gaussiana da −6,02 dB exactos en ±apertura/2 y es simétrica", () => {
    const p = polarGaussiana(1000, rad(90), rad(40));
    expect(gananciaPolar(p, rad(45), 0)).toBeCloseTo(MENOS_6_DB, 12);
    expect(gananciaPolar(p, rad(-45), 0)).toBeCloseTo(MENOS_6_DB, 12);
    expect(gananciaPolar(p, 0, rad(-20))).toBeCloseTo(MENOS_6_DB, 12);
    expect(gananciaPolar(p, 0, 0)).toBe(0);
    expect(p.procedencia.supuestos.join(" ")).toMatch(/sintética/);
  });

  it("rechaza polares inválidas o no normalizadas", () => {
    const v = { angulos: [rad(-90), rad(90)], ganancias: [0, 0] };
    expect(() => crearPolar({ nombre: "p", frecuencia: 1000, horizontal: { angulos: [0], ganancias: [0] }, vertical: v }, sintetica))
      .toThrow(/al menos 2/);
    expect(() => crearPolar({ nombre: "p", frecuencia: 1000, horizontal: { angulos: [1, 0], ganancias: [0, 0] }, vertical: v }, sintetica))
      .toThrow(/creciente/);
    expect(() => crearPolar({ nombre: "p", frecuencia: 1000, horizontal: { angulos: [-4, 4], ganancias: [0, 0] }, vertical: v }, sintetica))
      .toThrow(/fuera de rango/);
    expect(() => crearPolar({
      nombre: "p", frecuencia: 1000, horizontal: { angulos: [-Math.PI, Math.PI], ganancias: [-3, -3] }, vertical: v,
    }, sintetica)).toThrow(/normalizada/);
  });
});

describe("mapa de una caja", () => {
  it("omnidireccional: L = −20·log₁₀(r) y el contorno de −20 dB es un círculo de 10 m", () => {
    const mapa = mapaUnaCaja(caja, polarOmnidireccional(1000), malla);
    const nx = mapa.xs.length;
    let dentroEsperado = 0, validos = 0;
    mapa.ys.forEach((y, j) => mapa.xs.forEach((x, i) => {
      const r = Math.hypot(x, y);
      const nivel = mapa.niveles[j * nx + i];
      if (r === 0) { expect(nivel).toBeNaN(); return; }
      validos++;
      expect(nivel).toBeCloseTo(-20 * Math.log10(r), 10);
      if (r <= 10 + 1e-9) dentroEsperado++;
    }));
    const c = porcentajeEnRango(mapa, -20 - 1e-9, 1e9);
    expect(c.validos).toBe(validos);
    expect(c.dentro).toBe(dentroEsperado);
  });

  it("una polar simétrica con la caja en x = 0 apuntando al frente da un mapa simétrico en x", () => {
    const mapa = mapaUnaCaja({ ...caja, posicion: { x: 0, y: 0, z: 3 }, orientacion: { azimut: 0, elevacion: rad(-6) } },
      polarGaussiana(1000, rad(90), rad(40)), { ...malla, yMin: 1, yMax: 25 });
    const nx = mapa.xs.length;
    for (let j = 0; j < mapa.ys.length; j++) {
      for (let i = 0; i < nx; i++) {
        expect(mapa.niveles[j * nx + i]).toBeCloseTo(mapa.niveles[j * nx + (nx - 1 - i)], 10);
      }
    }
  });

  it("contorno conocido: a la misma distancia, ±45° está 6,02 dB por debajo del eje (apertura 90°)", () => {
    const polar = polarGaussiana(1000, rad(90), rad(40));
    const R = 10, c = R * Math.SQRT1_2;
    // Malla de 2 puntos a ±45°: (−R/√2, R/√2) y (+R/√2, R/√2), ambos a distancia R.
    const diagonal = mapaUnaCaja(caja, polar, { xMin: -c, xMax: c, yMin: c, yMax: c + 1, paso: 2 * c, alturaOido: 1.2 });
    // Malla de 1 punto en el eje: (0, R).
    const eje = mapaUnaCaja(caja, polar, { xMin: 0, xMax: 1, yMin: R, yMax: R + 1, paso: 2, alturaOido: 1.2 });
    expect([diagonal.xs.length, diagonal.ys.length, eje.niveles.length]).toEqual([2, 1, 1]);
    const nivelEje = eje.niveles[0];
    expect(nivelEje).toBeCloseTo(-20, 10);
    expect(diagonal.niveles[0] - nivelEje).toBeCloseTo(MENOS_6_DB, 10);
    expect(diagonal.niveles[1] - nivelEje).toBeCloseTo(MENOS_6_DB, 10);
  });

  it("al girar la caja 30°, un punto en su eje no tiene pérdida por polar", () => {
    const giro = rad(30);
    const mapa = mapaUnaCaja({ ...caja, orientacion: { azimut: giro, elevacion: 0 } },
      polarGaussiana(1000, rad(60), rad(40)),
      { xMin: 5, xMax: 6, yMin: 5 / Math.tan(giro), yMax: 5 / Math.tan(giro) + 1, paso: 1, alturaOido: 1.2 });
    expect(mapa.niveles[0]).toBeCloseTo(-20 * Math.log10(10), 10); // punto (5, 8,66): r = 10 m, en el eje
  });

  it("la procedencia dice que es relativa, sintética y de frecuencia única", () => {
    const mapa = mapaUnaCaja(caja, polarOmnidireccional(500), malla);
    expect(mapa.procedencia.escala).toBe("relativa");
    expect(mapa.procedencia.supuestos.join(" ")).toMatch(/Frecuencia única: 500 Hz/);
    expect(mapa.procedencia.supuestos.join(" ")).toMatch(/sintética/);
  });

  it("rechaza mallas inválidas y rangos invertidos", () => {
    const p = polarOmnidireccional(1000);
    expect(() => mapaUnaCaja(caja, p, { ...malla, paso: 0 })).toThrow(ErrorDeEntrada);
    expect(() => mapaUnaCaja(caja, p, { ...malla, xMax: -20 })).toThrow(/máximo debe ser mayor/);
    expect(() => mapaUnaCaja(caja, p, { ...malla, paso: 0.01 })).toThrow(/supera el máximo/);
    expect(() => porcentajeEnRango(mapaUnaCaja(caja, p, malla), 0, -10)).toThrow(/mayor o igual/);
  });
});
