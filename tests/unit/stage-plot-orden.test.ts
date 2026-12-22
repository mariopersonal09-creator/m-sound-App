import { describe, expect, it } from "vitest";
import { cruz, escalar, producto, restar, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { contornoProyectado, juntarCaras, normalDeCara, ordenarPorProfundidad, profundidadMedia, textoRgb } from "../../frontend/stage-plot-orden.ts";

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
