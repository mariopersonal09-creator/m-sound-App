import { describe, expect, it } from "vitest";
import { cotaValida, lineaDeCota, longitudCota } from "../../frontend/stage-plot-cotas.ts";
import { guiasDeArrastre } from "../../frontend/stage-plot-guias.ts";
import { elementoNuevo, leerPlano, planoNuevo, recortarPlano } from "../../frontend/stage-plot-modelo.ts";

describe("guías de la Planta 2D", () => {
  it("encuentra el centro del escenario y el eje de otro equipo, excluyendo lo que se mueve junto", () => {
    const a = elementoNuevo("pa", 5, 2), b = elementoNuevo("pa", 8, 2);
    const plano = { ...planoNuevo(), elementos: [a, b] };
    const guias = guiasDeArrastre(plano, new Set([a.id]), 100)!;
    expect(guias.guias).toEqual([
      { eje: "x", valor: 5, desde: 0, hasta: 6, central: true },
      { eje: "y", valor: 1.75, desde: 4.725, hasta: 8.275, central: false },
    ]);
    expect(guiasDeArrastre(plano, new Set([a.id, b.id]), 100)?.guias).toEqual([]);
  });

  it("mantiene la tolerancia acotada y calcula los cuatro huecos con la huella girada", () => {
    const a = { ...elementoNuevo("otro", 5.1, 2), ancho: 2, fondo: 1, giro: 90 };
    const plano = { ...planoNuevo(), elementos: [a] };
    const ids = new Set([a.id]);
    expect(guiasDeArrastre(plano, ids, 40)?.guias[0]).toMatchObject({ eje: "x", central: true });
    const cerca = guiasDeArrastre(plano, ids, 140)!;
    expect(cerca.guias).toHaveLength(0);
    for (const [i, valor] of [4.6, 4.4, 1, 3].entries()) expect(cerca.distancias[i].metros).toBeCloseTo(valor);
    expect(guiasDeArrastre(plano, new Set(), 140)).toBeUndefined();
  });
});

describe("cotas permanentes", () => {
  it("calcula la longitud diagonal y mantiene la extensión hacia el mismo lado al invertir los extremos", () => {
    expect(longitudCota({ a: [1, 1], b: [4, 5] })).toBe(5);
    expect(lineaDeCota([100, 50], [200, 50], 15)?.desde).toEqual([100, 35]);
    expect(lineaDeCota([200, 50], [100, 50], 15)?.hasta).toEqual([100, 35]);
    expect(lineaDeCota([100, 50], [100, 50], 15)).toBeUndefined();
  });

  it("reabre cotas y visibilidad sin alterar los planos que no tienen esos campos", () => {
    const plano = planoNuevo();
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
    plano.cotas = [{ a: [1, 1], b: [4, 5] }];
    plano.ocultarCotas = true;
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
  });

  it("rechaza puntos fuera del escenario y cotas degeneradas", () => {
    const plano = planoNuevo();
    expect(cotaValida({ a: [0, 0], b: [0.01, 0] }, plano)).toBe(true);
    expect(cotaValida({ a: [0, 0], b: [0.001, 0] }, plano)).toBe(false);
    expect(() => leerPlano(JSON.stringify({ ...plano, cotas: [{ a: [0, 0], b: [12, 0] }] }))).toThrow("Cota 1");
    expect(() => leerPlano(JSON.stringify({ ...plano, cotas: [{ a: [0, 0], b: [0, 0] }] }))).toThrow("1 cm");
    expect(() => leerPlano(JSON.stringify({ ...plano, ocultarCotas: "sí" }))).toThrow("Ocultar cotas");
  });

  it("traslada cotas completas al origen de impresión y conserva las originales", () => {
    const plano = planoNuevo();
    plano.areaImpresion = { x: 2, y: 1, ancho: 5, fondo: 4 };
    plano.cotas = [{ a: [2, 1], b: [7, 5] }, { a: [1, 2], b: [4, 2] }];
    expect(recortarPlano(plano).cotas).toEqual([{ a: [0, 0], b: [5, 4] }]);
    expect(plano.cotas).toHaveLength(2);
  });
});
