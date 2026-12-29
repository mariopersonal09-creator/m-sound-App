import { describe, expect, it } from "vitest";
import { aparienciaInicial, cortes, elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo";
import { piezasLocales } from "../../frontend/stage-plot-equipo";
import { vestirMusico } from "../../frontend/stage-plot-ropa";
import type { Elemento } from "../../frontend/stage-plot-modelo";

type Tipo = Elemento["tipo"];

const vestir = (tipo: Tipo, cambios: object, detalle = 90) => {
  const e = { ...elementoNuevo(tipo, 0, 0), musico: { visible: true, apariencia: { ...aparienciaInicial, ...cambios } } } as Elemento;
  return vestirMusico(piezasLocales(e, true, true), detalle).prendas;
};

describe("ropa dibujada de los músicos", { timeout: 30_000 }, () => {
  for (const tipo of ["voz", "guitarra", "saxofonista", "teclado", "bateria", "cajon", "cajaVallenata"] as Tipo[])
    for (const prenda of ["pantalon", "falda", "vestido"]) it(`${tipo} con ${prenda}: mallas sanas en todos los cortes`, () => {
      for (const corte of cortes) {
        const prendas = vestir(tipo, { corte, prenda, silueta: "mujer" });
        expect(prendas.length).toBeGreaterThan(3);
        for (const p of prendas) {
          expect(p.n.length).toBe(p.v.length);
          expect(p.color.length).toBe(p.v.length);
          expect(p.v.flat().every(Number.isFinite)).toBe(true);
          expect(p.n.every(n => Math.abs(Math.hypot(...n) - 1) < 1e-3)).toBe(true);
          expect(p.indices.every(i => i >= 0 && i < p.v.length)).toBe(true);
        }
      }
    });

  it("guarda el corte elegido y rechaza uno que no existe", () => {
    const plano = (corte: string) => JSON.stringify({ ...planoNuevo(), elementos: [{ ...elementoNuevo("voz", 2, 2), musico: { visible: true, apariencia: { corte } } }] });
    for (const corte of cortes) expect(leerPlano(plano(corte)).elementos[0].musico!.apariencia!.corte).toBe(corte);
    expect(() => leerPlano(plano("otro"))).toThrow();
  });
});
