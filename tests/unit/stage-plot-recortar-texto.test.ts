import { describe, expect, it } from "vitest";
import { recortarTexto } from "../../frontend/stage-plot-modelo.ts";

describe("recortarTexto", () => {
  it("no deja medio emoji al recortar (fallo 9 del informe del equipo)", () => {
    const nombre = "a".repeat(39) + "🎸 guitarras";
    const recortado = recortarTexto(nombre, 40);
    expect(recortado).toBe("a".repeat(39));
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(recortado)).toBe(false);
  });

  it("conserva el emoji entero cuando cabe y no toca textos cortos", () => {
    expect(recortarTexto("a".repeat(38) + "🎸x", 40)).toBe("a".repeat(38) + "🎸");
    expect(recortarTexto("Batería", 40)).toBe("Batería");
  });
});
