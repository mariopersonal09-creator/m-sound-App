import { describe, expect, it } from "vitest";
import { elementosEnRectangulo, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

describe("símbolos separados en planta (fallo 3 del informe del equipo)", () => {
  it("el equipo de la izquierda sigue a la izquierda aunque esté más alto", () => {
    const plano = planoNuevo();
    const izquierda = { ...elementoNuevo("monitor", 5, 3), id: "izquierda", z: 1 };
    const derecha = { ...elementoNuevo("monitor", 5.05, 3), id: "derecha", z: 0 };
    plano.elementos = [derecha, izquierda];
    const vista = vistaPlano(plano, 375, 300);
    const x = vista.izquierda + 5.025 * vista.escala;
    const caja = (desde: number, hasta: number) => ({ x: desde, y: 0, ancho: hasta - desde, alto: 1000 });
    expect(elementosEnRectangulo(plano, vista, caja(0, x))).toEqual(["izquierda"]);
    expect(elementosEnRectangulo(plano, vista, caja(x, 2000))).toEqual(["derecha"]);
  });
});
