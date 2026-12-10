import { describe, expect, it } from "vitest";
import { apoyoEnPiso, fotoEnRotulo, iluminarCara, rotuloVisible, ubicarRotulo } from "../../frontend/stage-plot-acabado-3d.ts";
import { caja } from "../../frontend/stage-plot-equipo.ts";

describe("acabado del escenario 3D", () => {
  it("ilumina de forma distinta una tapa y un frente oscuro y conserva colores RGB válidos", () => {
    const frente = iluminarCara([30, 33, 37], [0, -1, 0]);
    const tapa = iluminarCara([30, 33, 37], [0, 0, 1]);
    expect(tapa[0]).toBeGreaterThan(frente[0]);
    expect(frente).not.toEqual(iluminarCara([30, 33, 37], [0, 1, 0]));
    expect(iluminarCara([255, 255, 255], [0, 0, 1], 1)).toEqual([255, 255, 255]);
  });

  it("proyecta el apoyo de la base e ignora la anchura de un gabinete elevado", () => {
    const base = caja(2, 3, 0, .5, .25, .09, "#404040");
    const gabinete = caja(2, 3, 1.4, .8, .6, .61, "#303030");
    expect(apoyoEnPiso([base, gabinete])).toEqual({ x: 2, y: 3, radioX: .25, radioY: .125 });
    expect(apoyoEnPiso([gabinete])).toBeUndefined();
  });
});

describe("rótulos del escenario 3D", () => {
  it("busca una posición lateral cuando la columna del ancla está ocupada", () => {
    const lienzo = { ancho: 400, alto: 220, arriba: 10 };
    const medida = { ancho: 80, alto: 20 };
    const caja = ubicarRotulo([200, 110], medida, lienzo, [{ x: 184, y: 0, ancho: 32, alto: 220 }]);
    expect(caja).toBeDefined();
    if (!caja) return;
    expect(caja.x + caja.ancho <= 181 || caja.x >= 219).toBe(true);
    expect(caja.y).toBeGreaterThanOrEqual(lienzo.arriba);
    expect(caja.y + caja.alto).toBeLessThan(lienzo.alto);
  });

  it("respeta los márgenes de la hoja, incluso con el ancla pegada a un borde", () => {
    const lienzo = { ancho: 240, alto: 150, arriba: 67 };
    const caja = ubicarRotulo([3, 87], { ancho: 64, alto: 18 }, lienzo, []);
    expect(caja).toBeDefined();
    if (!caja) return;
    expect(caja.x).toBeGreaterThanOrEqual(5);
    expect(caja.y).toBeGreaterThanOrEqual(lienzo.arriba);
    expect(caja.x + caja.ancho).toBeLessThanOrEqual(lienzo.ancho - 5);
    expect(caja.y + caja.alto).toBeLessThanOrEqual(lienzo.alto - 19);
    expect(ubicarRotulo([3, 87], { ancho: 235, alto: 18 }, lienzo, [])).toBeUndefined();
  });

  it("mantiene independientes las opciones de rótulos y fotos y respeta músico y documento", () => {
    expect(rotuloVisible(false, false)).toBe(false);
    expect(rotuloVisible(false, true)).toBe(true);
    expect(rotuloVisible(true, false)).toBe(true);
    expect(fotoEnRotulo(false, true, false, false)).toBe(false);
    expect(fotoEnRotulo(true, true, false, false)).toBe(true);
    expect(fotoEnRotulo(true, false, false, false)).toBe(false);
    expect(fotoEnRotulo(true, true, true, false)).toBe(false);
    expect(fotoEnRotulo(true, true, false, true)).toBe(false);
  });
});
