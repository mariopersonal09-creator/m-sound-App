import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { montajeMusico, piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { aplicarListaDeCanales } from "../../frontend/stage-plot-lista.ts";
import { elementoNuevo, planoNuevo, type Apariencia, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

const solo = (tipo: Tipo) => piezasLocales(elementoNuevo(tipo, 0, 0), true, true);

describe("bombardino y banjo tienen figura propia", () => {
  it("el bombardino mide 66 cm con campana de 28 cm", () => {
    const campana = limitesPiezas(solo("bombardino").filter(p => p.bordePabellon)), todo = limitesPiezas(solo("bombardino"));
    expect(campana.max[0] - campana.min[0]).toBeCloseTo(.28, 2);
    expect(campana.max[2]).toBeCloseTo(todo.max[2], 3);
    expect(campana.max[0], "la campana queda a la derecha de quien toca").toBeLessThan(todo.max[0] - .05);
  });
  it("el banjo lleva resonador redondo de 35 cm, cinco cuerdas y la quinta más corta", () => {
        const { instrumento } = montajeMusico({ ...elementoNuevo("banjo", 0, 0), musico: { visible: true } }, true, true)!, borde = instrumento[0].vertices.slice(0, 112);
    const cuerdas = instrumento.filter(p => p.numeroCuerda !== undefined);
    for (let i = 0; i < 56; i++) {
      const d = Math.hypot(...borde[i].map((v, k) => v - borde[i + 56][k]));
      expect(d, "en las manos es redondo").toBeGreaterThan(.33); expect(d).toBeLessThan(.37);
    }
    expect(new Set(cuerdas.map(p => p.numeroCuerda)).size).toBe(5);
    const largo = (i: number) => { const l = limitesPiezas(cuerdas.filter(p => p.numeroCuerda === i)); return Math.hypot(...l.max.map((v, k) => v - l.min[k])); };
    expect(largo(0)).toBeLessThan(largo(1) - .1);
  });
  it("el banjo no atraviesa a quien lo toca, de 1,20 a 2,10 m", () => {
    for (const estatura of [1.2, 1.5, 1.75, 1.95, 2.1]) for (const apariencia of [{}, { silueta: "mujer", prenda: "falda" }] as Apariencia[]) {
      const e = { ...elementoNuevo("banjo", 5, 5), musico: { visible: true, estatura, apariencia } };
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
      expect(informe.internos, `${estatura}`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, `${estatura} ${c.que}`).toBeLessThan(.03);
    }
  });
  it("la campana del bombardino libra el sombrero vueltiao, de 1,20 a 2,20 m", () => {
    for (const estatura of [1.2, 1.5, 1.75, 1.95, 2.2]) for (const silueta of ["hombre", "mujer"] as const) {
      const e = { ...elementoNuevo("bombardino", 5, 5), musico: { visible: true, estatura, apariencia: { silueta, gorro: "sombrero vueltiao" } as Apariencia } };
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
      expect(informe.internos, `${silueta} ${estatura}`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, `${silueta} ${estatura} ${c.que}`).toBeLessThan(.03);
    }
  });
  it("la lista de canales arrima cada micrófono a su instrumento y no a la trompeta ni a la guitarra", () => {
    const p = { ...planoNuevo(), ancho: 12, fondo: 10 };
    p.elementos.push(elementoNuevo("trompeta", 2, 7), elementoNuevo("bombardino", 5, 7), elementoNuevo("guitarra", 8, 7), elementoNuevo("banjo", 10, 7));
    const [bombardino, banjo] = aplicarListaDeCanales("1 Bombardino\n2 Banjo D.I", p).nuevos;
    expect(bombardino.x).toBeCloseTo(5, 1);
    expect(banjo.tipo).toBe("di"); expect(banjo.x).toBeGreaterThan(9.5);
  });
});
