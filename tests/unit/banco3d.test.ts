import { describe, expect, it } from "vitest";
import { analizarPlano, encoger, seCruzan } from "../../frontend/banco3d-analisis.ts";
import type { Vector } from "../../frontend/stage-plot-espacio.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, planoDemostracion3d, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

const cubo = (cx: number, cy: number, cz: number, lado: number): Vector[] => {
  const m = lado / 2, puntos: Vector[] = [];
  for (const x of [-m, m]) for (const y of [-m, m]) for (const z of [-m, m]) puntos.push([cx + x, cy + y, cz + z]);
  return puntos;
};

describe("Banco 3D · detector de cruces (GJK)", () => {
  it("distingue cubos que se cruzan, se tocan y están separados", () => {
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(0.5, 0.2, 0.1, 1))).toBe(true);
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(3, 0, 0, 1))).toBe(false);
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(1.2, 1.2, 1.2, 1))).toBe(false);
    // Contenido por completo.
    expect(seCruzan(cubo(0, 0, 0, 2), cubo(0.1, 0, 0, 0.2))).toBe(true);
  });

  it("detecta el cruce en diagonal que una caja alineada a los ejes daría por falso", () => {
    const barra = (a: Vector, b: Vector, r: number): Vector[] => [
      [a[0] - r, a[1], a[2]], [a[0] + r, a[1], a[2]], [a[0], a[1] - r, a[2]], [a[0], a[1] + r, a[2]],
      [b[0] - r, b[1], b[2]], [b[0] + r, b[1], b[2]], [b[0], b[1] - r, b[2]], [b[0], b[1] + r, b[2]],
    ];
    // Dos barras diagonales cuyas cajas se solapan pero que no se tocan.
    expect(seCruzan(barra([0, 0, 0], [1, 1, 0], 0.02), barra([0, 0.6, 0], [0.4, 1, 0], 0.02))).toBe(false);
    expect(seCruzan(barra([0, 0, 0], [1, 1, 0], 0.02), barra([0, 1, 0], [1, 0, 0], 0.02))).toBe(true);
  });

  it("ignora los roces menores que la holgura al encoger las piezas", () => {
    const a = cubo(0, 0, 0, 1), b = cubo(0.999, 0, 0, 1);
    expect(seCruzan(a, b)).toBe(true);
    expect(seCruzan(encoger(a, 0.003), encoger(b, 0.003))).toBe(false);
  });
});

describe("Banco 3D · análisis del plano", () => {
  it("informa el cruce entre dos equipos superpuestos y no lo inventa si están separados", () => {
    const plano = planoNuevo();
    const a = elementoNuevo("monitor", 2, 1.5), b = elementoNuevo("monitor", 2.1, 1.5);
    plano.elementos = [a, b];
    const junto = analizarPlano(plano);
    expect(junto.cruces).toHaveLength(1);
    expect(junto.cruces[0]).toMatchObject({ a: a.id, b: b.id });
    b.x = 4;
    expect(analizarPlano(plano).cruces).toHaveLength(0);
  });

  it("el ejemplo 3D no tiene equipos cruzados ni bajo el piso", () => {
    const r = analizarPlano(planoDemostracion3d());
    expect(r.cruces.map(c => `${c.nombreA} × ${c.nombreB}`)).toEqual([]);
    expect(r.avisos.map(a => `${a.nombre}: ${a.texto}`)).toEqual([]);
  });

  it("una torre de truss apoya en el piso y mide exactamente su altura", () => {
    const torre = { ...elementoNuevo("truss", 2, 1.5), ancho: 0.30, alto: 3.05 };
    const z = equipo(torre).flatMap(p => p.vertices.map(v => v[2]));
    expect(Math.min(...z)).toBeCloseTo(0, 6);
    expect(Math.max(...z)).toBeCloseTo(3.05, 6);
  });

  it("mide las piezas reales y avisa cuando algo sale de la tarima", () => {
    const plano = planoNuevo();
    const sub = elementoNuevo("sub", 0.05, 1);
    plano.elementos = [sub];
    const r = analizarPlano(plano);
    expect(r.elementos[0].medidas.every(m => m > 0)).toBe(true);
    expect(r.elementos[0].esquinas).toHaveLength(8);
    expect(r.avisos.some(a => a.texto.startsWith("sale de la tarima"))).toBe(true);
  });
});
