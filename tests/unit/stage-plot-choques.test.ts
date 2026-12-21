import { describe, expect, it } from "vitest";
import { ubicarRotulo } from "../../frontend/stage-plot-acabado-3d.ts";
import { haySimbolosSeparados, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { paresEncimados, revisarPlano } from "../../frontend/stage-plot-revision.ts";

describe("equipos en la misma posición", () => {
  const plano = (x: number) => {
    const p = { ...planoNuevo(), ancho: 10, fondo: 6 };
    p.elementos = [elementoNuevo("guitarra", 2, 3), elementoNuevo("guitarra", x, 3)];
    return p;
  };

  it("la revisión entrega el par para marcarlo en la planta", () => {
    const p = plano(2);
    expect(paresEncimados(revisarPlano(p))).toEqual([[p.elementos[0].id, p.elementos[1].id]]);
    expect(paresEncimados(revisarPlano(plano(7)))).toEqual([]);
  });

  it("reconoce cuándo la planta separa los símbolos de su posición real", () => {
    for (const impreso of [true, false]) {
      expect(haySimbolosSeparados(plano(2), vistaPlano(plano(2), 1000, 700), impreso)).toBe(true);
      expect(haySimbolosSeparados(plano(7), vistaPlano(plano(7), 1000, 700), impreso)).toBe(false);
    }
  });
});

it("un rótulo 3D sin hueco cerca se omite si la guía tiene un máximo", () => {
  const lienzo = { ancho: 500, alto: 400, arriba: 5 }, medida = { ancho: 100, alto: 21 };
  const ocupadas = [{ x: 120, y: 120, ancho: 260, alto: 160 }];
  const libre = ubicarRotulo([250, 200], medida, lienzo, ocupadas);
  expect(libre).toBeDefined();
  expect(ubicarRotulo([250, 200], medida, lienzo, ocupadas, 30)).toBeUndefined();
  expect(ubicarRotulo([250, 200], medida, lienzo, [], 30)).toBeDefined();
});
