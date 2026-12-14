import { describe, expect, it } from "vitest";
import { elementoNuevo, girarGrupo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

function conGrupo() {
  const plano = planoNuevo();
  const a = { ...elementoNuevo("bajo", 4, 3), grupo: "Kit", giro: 0 };
  const b = { ...elementoNuevo("guitarra", 6, 3), grupo: "Kit", giro: 10 };
  const aparte = { ...elementoNuevo("teclado", 9, 5), giro: 0 };
  plano.elementos.push(a, b, aparte);
  return { plano, a, b, aparte };
}

describe("girar un grupo", () => {
  it("un elemento sin grupo solo cambia su propio giro", () => {
    const { plano, aparte } = conGrupo();
    expect(girarGrupo(plano, aparte, 45)).toBe(true);
    expect(aparte.giro).toBe(45);
    expect([aparte.x, aparte.y]).toEqual([9, 5]);
  });

  it("gira a todos los miembros alrededor del centro del grupo", () => {
    const { plano, a, b, aparte } = conGrupo();
    expect(girarGrupo(plano, a, 90)).toBe(true);
    expect(a.giro).toBe(90);
    expect(b.giro).toBe(100);
    // El centro es (5, 3): a estaba 1 m a la izquierda y pasa a quedar 1 m abajo; b pasa de 1 m a la derecha a 1 m arriba.
    expect([a.x, a.y]).toEqual([5, 2]);
    expect([b.x, b.y]).toEqual([5, 4]);
    expect([aparte.x, aparte.y, aparte.giro]).toEqual([9, 5, 0]);
  });

  it("girar y volver deja todo donde estaba", () => {
    const { plano, a, b } = conGrupo();
    girarGrupo(plano, a, 37);
    girarGrupo(plano, a, 0);
    expect([a.x, a.y, a.giro]).toEqual([4, 3, 0]);
    expect([b.x, b.y, b.giro]).toEqual([6, 3, 10]);
  });

  it("si algún miembro quedaría fuera del escenario no cambia nada", () => {
    const { plano, a, b } = conGrupo();
    a.x = 0.2;
    a.y = 0.2;
    b.x = 9.8;
    b.y = 0.2;
    expect(girarGrupo(plano, a, 90)).toBe(false);
    expect([a.x, a.y, a.giro]).toEqual([0.2, 0.2, 0]);
    expect([b.x, b.y, b.giro]).toEqual([9.8, 0.2, 10]);
  });
});
