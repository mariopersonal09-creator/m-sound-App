import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { acusticaDePie, aparienciaInicial, disenosMusico, elementoNuevo, leerPlano, planoNuevo, posturasDe, type Apariencia, type Elemento } from "../../frontend/stage-plot-modelo.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { leerGuitarrista, ponerGuitarrista, sirveGuitarrista } from "../../frontend/stage-plot-guitarrista.ts";

const acustico = disenosMusico.find(d => d.nombre === "Acústico")!.apariencia;
const puesto = (cambios: Partial<Elemento> = {}, apariencia: Apariencia = acustico): Elemento =>
  ({ ...elementoNuevo("guitarraClasica", 2, 2), etiqueta: "Guitarra electroacústica", musico: { visible: true, estatura: 1.75, apariencia }, ...cambios });
const juntas = (e: Elemento) => piezasLocales(e, true, true).find(p => p.figura)!.figura!.juntas;
const datos = gunzipSync(readFileSync("frontend/personas/guitarrista.bin"));
const modelo = leerGuitarrista(JSON.parse(readFileSync("frontend/personas/guitarrista.json", "utf8")), datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer);
afterAll(() => ponerGuitarrista(undefined));

describe("guitarrista acústico de pie", () => {
  it("la acústica de metal va de pie; la clásica y quien lo pida, sentados", () => {
    expect(acusticaDePie(puesto())).toBe(true);
    expect(acusticaDePie(puesto({ etiqueta: "Guitarra", modeloComercial: "Taylor 814ce" }))).toBe(true);
    expect(acusticaDePie(puesto({ etiqueta: "Guitarra clásica" }))).toBe(false);
    expect(posturasDe(puesto({ etiqueta: "Guitarra clásica" }))).toBe("sentado");
    expect(acusticaDePie(puesto({ musico: { visible: true, postura: "sentado" } }))).toBe(false);
    expect(juntas(puesto()).sentado).toBe(false);
  });
  it("guarda y vuelve a abrir las dos posturas", () => {
    for (const postura of ["pie", "sentado"] as const) {
      const plano = { ...planoNuevo(), elementos: [puesto({ musico: { visible: true, postura } })] };
      expect(leerPlano(JSON.stringify(plano)).elementos[0].musico?.postura).toBe(postura);
    }
  });
  it("el modelo cabe en el presupuesto, pisa el suelo y mide 1,75 m", () => {
    for (const [nivel, tope] of [["cerca", 90000], ["orquesta", 30000]] as const) {
      const partes = Object.values(modelo.niveles[nivel]), z = partes.flatMap(p => p.v.map(v => v[2]));
      expect(partes.reduce((n, p) => n + p.tri.length / 3, 0)).toBeLessThanOrEqual(tope);
      const [bajo, alto] = z.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [9, 0]);
      expect(Math.abs(bajo)).toBeLessThan(.005);
      expect(Math.abs(alto - 1.75)).toBeLessThan(.02);
      for (const p of partes) for (const i of p.tri) if (i >= p.v.length) throw new Error("índice fuera de la malla");
    }
  });
  it("solo reemplaza al hombre que se parece al modelo", () => {
    expect(sirveGuitarrista(juntas(puesto()))).toBe(false);
    ponerGuitarrista(modelo);
    expect(sirveGuitarrista(juntas(puesto()))).toBe(true);
    for (const cambio of [{ silueta: "mujer" }, { gorro: "sombrero vueltiao" }, { barba: "barba corta" }, { cabello: "rizado" }, { gafas: true }] as Apariencia[])
      expect(sirveGuitarrista(juntas(puesto({}, { ...aparienciaInicial, ...acustico, ...cambio }))), JSON.stringify(cambio)).toBe(false);
  });
});
