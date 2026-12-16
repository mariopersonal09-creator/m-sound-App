import { describe, expect, it } from "vitest";
import { areaValida, elementoNuevo, leerPlano, planoNuevo, recortarPlano } from "../../frontend/stage-plot-modelo.ts";

describe("área de impresión", () => {
  it("solo sirve si mide al menos 1 m por lado y cabe en el escenario", () => {
    const escenario = { ancho: 10, fondo: 6 };
    expect(areaValida({ x: 2, y: 1, ancho: 4, fondo: 3 }, escenario)).toBe(true);
    expect(areaValida({ x: 0, y: 0, ancho: 10, fondo: 6 }, escenario)).toBe(true);
    expect(areaValida({ x: 2, y: 1, ancho: 0.5, fondo: 3 }, escenario)).toBe(false);
    expect(areaValida({ x: 8, y: 1, ancho: 4, fondo: 3 }, escenario)).toBe(false);
    expect(areaValida({ x: -1, y: 1, ancho: 4, fondo: 3 }, escenario)).toBe(false);
    expect(areaValida({ x: Number.NaN, y: 1, ancho: 4, fondo: 3 }, escenario)).toBe(false);
  });

  it("sin área devuelve el mismo plano", () => {
    const plano = planoNuevo();
    expect(recortarPlano(plano)).toBe(plano);
  });

  it("recorta: deja lo que está dentro y cuenta las coordenadas desde la esquina del área", () => {
    const plano = planoNuevo();
    const dentro = elementoNuevo("bajo", 4, 3);
    const fuera = elementoNuevo("guitarra", 9, 5);
    plano.elementos.push(dentro, fuera);
    plano.areaImpresion = { x: 2, y: 1, ancho: 5, fondo: 4 };
    const recortado = recortarPlano(plano);
    expect([recortado.ancho, recortado.fondo]).toEqual([5, 4]);
    expect(recortado.elementos).toHaveLength(1);
    expect([recortado.elementos[0].x, recortado.elementos[0].y]).toEqual([2, 2]);
    // El plano original no se toca.
    expect([dentro.x, dentro.y, plano.elementos.length, plano.ancho]).toEqual([4, 3, 2, 10]);
    expect(recortado.areaImpresion).toEqual(plano.areaImpresion);
  });

  it("se guarda y se vuelve a leer", () => {
    const plano = planoNuevo();
    plano.areaImpresion = { x: 1, y: 1, ancho: 5, fondo: 3 };
    expect(leerPlano(JSON.stringify(plano)).areaImpresion).toEqual({ x: 1, y: 1, ancho: 5, fondo: 3 });
  });

  it("un área que ya no cabe se descarta sin impedir abrir el plano", () => {
    const plano = planoNuevo();
    plano.areaImpresion = { x: 8, y: 1, ancho: 5, fondo: 3 };
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.areaImpresion).toBeUndefined();
    expect(leido.ancho).toBe(10);
  });
});
