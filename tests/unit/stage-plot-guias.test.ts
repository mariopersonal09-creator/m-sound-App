import { describe, expect, it } from "vitest";
import { situarEtiqueta } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { arrastrarEn3d } from "../../frontend/stage-plot-movimiento.ts";

const zona = { arriba: 8, abajo: 300 };
const distancia = (c: { x: number; y: number; ancho: number; alto: number }, x: number, y: number) =>
  Math.hypot(Math.max(c.x - x, 0, x - c.x - c.ancho), Math.max(c.y - y, 0, y - c.y - c.alto));

describe("largo de la guía de las etiquetas", () => {
  const tapado = [{ x: 0, y: 40, ancho: 400, alto: 220 }];

  it("sin límite usa un hueco lejano; con límite prefiere no rotular", () => {
    const lejos = situarEtiqueta(200, 150, 60, 18, 400, zona, tapado);
    expect(lejos).toBeDefined();
    expect(distancia(lejos!, 200, 150)).toBeGreaterThan(60);
    expect(situarEtiqueta(200, 150, 60, 18, 400, zona, tapado, 60)).toBeUndefined();
  });

  it("si hay un hueco cercano lo usa y respeta el límite", () => {
    const cerca = situarEtiqueta(200, 150, 60, 18, 400, zona, [{ x: 190, y: 140, ancho: 20, alto: 20 }], 60);
    expect(cerca).toBeDefined();
    expect(distancia(cerca!, 200, 150)).toBeLessThanOrEqual(60);
  });
});

describe("imán de la tarima en la vista de frente", () => {
  function montaje() {
    const plano = planoNuevo();
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 2, fondo: 2, alto: 0.6 };
    const caja = elementoNuevo("pa", 1, 3);
    plano.elementos.push(tarima, caja);
    return { plano, caja };
  }

  it("un arrastre en diagonal que termina dentro o apenas encima de la tarima se apoya en la cima", () => {
    const { plano, caja } = montaje();
    for (const z of [0.25, 0.75]) {
      arrastrarEn3d(plano, caja, [5, 3, z], 0);
      expect(caja.z).toBe(0.6);
    }
  });

  it("bien por encima conserva la altura del puntero, y fuera de la tarima también", () => {
    const { plano, caja } = montaje();
    arrastrarEn3d(plano, caja, [5, 3, 1.5], 0);
    expect(caja.z).toBe(1.5);
    arrastrarEn3d(plano, caja, [1, 3, 0.25], 0);
    expect(caja.z).toBe(0.25);
  });
});

describe("imán con la rejilla activada", () => {
  it("pega aunque el redondeo a la rejilla deje la altura en el límite del imán", () => {
    const plano = planoNuevo();
    plano.rejilla = true;
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 2, fondo: 2, alto: 0.3 };
    const caja = elementoNuevo("congas", 1, 3);
    plano.elementos.push(tarima, caja);
    arrastrarEn3d(plano, caja, [5, 3, 0.4], 0);
    expect(caja.z).toBe(0.3);
    arrastrarEn3d(plano, caja, [5, 3, 0.9], 0);
    expect(caja.z).toBe(1);
  });
});
