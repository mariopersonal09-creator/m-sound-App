import { describe, expect, it } from "vitest";
import { cruz, escalar, producto, restar, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { contornoProyectado, juntarCaras, limiteDiminuto, normalDeCara, ordenarPorProfundidad, pintarDiminuta, profundidadMedia, textoRgb } from "../../frontend/stage-plot-orden.ts";

// Pseudoaleatorio con semilla: la prueba da siempre lo mismo.
function azar(semilla: number) {
  return () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
}

describe("ayudantes del dibujo 3D: mismo resultado que el código original", () => {
  it("ordena igual que el orden estable por profundidad, con empates", () => {
    const r = azar(7);
    const caras = Array.from({ length: 5000 }, (_, id) => ({ id, profundidad: Math.round(r() * 300) / 10 }));
    const esperado = [...caras].sort((a, b) => b.profundidad - a.profundidad).map(c => c.id);
    const mismo = [...caras];
    expect(ordenarPorProfundidad(mismo)).toBe(mismo);
    expect(mismo.map(c => c.id)).toEqual(esperado);
  });

  it("la normal coincide bit a bit con escalar(cruz(restar…)) y descarta triángulos degenerados", () => {
    const r = azar(3);
    for (let i = 0; i < 2000; i++) {
      const p = (): Vector => [r() * 20 - 10, r() * 20 - 10, r() * 5];
      const a = p(), b = p(), c = p();
      const perpendicular = cruz(restar(b, a), restar(c, a));
      const original = escalar(perpendicular, 1 / Math.sqrt(producto(perpendicular, perpendicular)));
      expect(normalDeCara(a, b, c)).toEqual(original);
    }
    expect(normalDeCara([1, 2, 3], [1, 2, 3], [4, 5, 6])).toBeUndefined();
  });

  it("contorno, profundidad y color dan lo mismo que map, reduce y join", () => {
    const puntos: (Vector | null)[] = [[1, 2, 0.1], [3, 4, 0.2], null, [5, 6, 0.3]];
    expect(contornoProyectado([0, 1, 3], puntos)).toEqual([puntos[0], puntos[1], puntos[3]]);
    expect(contornoProyectado([0, 2, 3], puntos)).toBeUndefined();
    const contorno = contornoProyectado([3, 0, 1], puntos)!;
    expect(profundidadMedia(contorno)).toBe(contorno.reduce((t, p) => t + p[2], 0) / contorno.length);
    for (const color of [[0, 0, 0], [255, 128, 7], [12, 34, 56], [12, 34, 56], [1.5, 2, 3], [-0, 300, 4]])
      expect(textoRgb(color)).toBe(`rgb(${color.join(",")})`);
  });

  it("junta las caras de los objetos visibles o tapados en orden", () => {
    const porObjeto = [["a", "b"], ["c"], [], ["d", "e"]];
    const tapados = [false, true, false, true];
    expect(juntarCaras(porObjeto, tapados, false)).toEqual(porObjeto.filter((_, i) => !tapados[i]).flat());
    expect(juntarCaras(porObjeto, tapados, true)).toEqual(porObjeto.filter((_, i) => tapados[i]).flat());
  });
});

describe("caras que no llegan a un píxel", () => {
  function lienzo(escala = 1) {
    const rectangulos: number[][] = [];
    const ctx = { fillStyle: "", getTransform: () => ({ a: escala }), fillRect: (...r: number[]) => rectangulos.push(r) };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, rectangulos };
  }

  it("pinta un rectángulo que cubre la cara y el grosor de su borde", () => {
    const { ctx, rectangulos } = lienzo();
    expect(pintarDiminuta(ctx, [[10, 20, 1], [10.5, 20.25, 1], [10.25, 20.5, 1]], "rgb(1,2,3)", 1, 0.6)).toBe(true);
    expect(rectangulos).toEqual([[9.5, 19.5, 1.5, 1.5]]);
    expect(ctx.fillStyle).toBe("rgb(1,2,3)");
  });

  it("deja el trazado completo a las caras visibles, también a las largas y delgadas", () => {
    const { ctx, rectangulos } = lienzo();
    expect(pintarDiminuta(ctx, [[0, 0, 1], [8, 0, 1], [8, 0.1, 1], [0, 0.1, 1]], "red", 1, 0.6)).toBe(false);
    expect(pintarDiminuta(ctx, [[5, 5, 1], [4, 5, 1], [4, 4, 1]], "red", 1, 0.6)).toBe(false);
    expect(rectangulos).toEqual([]);
  });

  it("en una exportación ampliada solo cuentan las que caben en un píxel de la imagen", () => {
    expect(limiteDiminuto(lienzo(1).ctx)).toBe(0.6);
    expect(limiteDiminuto(lienzo(2).ctx)).toBe(0.5);
    expect(limiteDiminuto(lienzo(4).ctx)).toBe(0.25);
  });
});
