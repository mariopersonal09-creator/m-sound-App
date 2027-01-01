import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { guitarrasElectricas } from "../../frontend/stage-plot-guitarras.ts";
import { tieneSilueta } from "../../frontend/stage-plot-ilustraciones.ts";
import { acusticas } from "../../frontend/stage-plot-orquesta.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { catalogoComercial, nombreComercial } from "../../frontend/stage-plot-marcas.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

const modelos = Object.keys(guitarrasElectricas);
const conMusico = (modeloComercial: string, silueta: "hombre" | "mujer" = "hombre") =>
  ({ ...elementoNuevo("guitarra", 5, 5), modeloComercial, musico: { postura: "pie" as const, apariencia: { silueta } } });

describe("banco de guitarras", () => {
  it("cada guitarra del catálogo tiene su dibujo", () => {
    for (const f of catalogoComercial.filter(f => f.tipo === "guitarra" || f.tipo === "guitarraClasica"))
      expect(tieneSilueta({ tipo: f.tipo, modeloComercial: nombreComercial(f) }), nombreComercial(f)).toBe(true);
    expect(tieneSilueta({ tipo: "guitarra" })).toBe(false);
  });
  it("ninguna se ve igual a otra", () => {
    const firma = (m: string) => { const g = guitarrasElectricas[m]; return JSON.stringify([g.contorno, g.color, g.golpeador?.color]); };
    expect(new Set(modelos.map(firma)).size).toBe(modelos.length);
    // Las dos Les Paul comparten caja; las demás no.
    expect(new Set(modelos.map(m => JSON.stringify(guitarrasElectricas[m].contorno))).size).toBe(modelos.length - 1);
  });
  it.each(modelos)("%s conserva los 27 puntos de los que cuelga la correa y se toca sin atravesar el cuerpo", m => {
    expect(guitarrasElectricas[m].contorno).toHaveLength(27);
    for (const silueta of ["hombre", "mujer"] as const) {
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [conMusico(m, silueta)] });
      expect(informe.internos.map(c => c.piezas)).toEqual([]);
      expect(informe.avisos).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, c.que).toBeLessThanOrEqual(.03);
    }
  });

  it("cada acústica del catálogo tiene su propia caja en 3D, con la medida real", () => {
    const fichas = catalogoComercial.filter(f => f.tipo === "guitarraClasica").map(nombreComercial);
    expect(Object.keys(acusticas).sort()).toEqual(fichas.sort());
    const ancho = (m?: string) => {
      const xs = piezasLocales({ ...elementoNuevo("guitarraClasica", 0, 0), modeloComercial: m, musico: { visible: false } }).filter(p => p.planta !== "soporte").flatMap(p => p.vertices.map(v => v[0]));
      return Math.max(...xs) - Math.min(...xs);
    };
    for (const m of fichas) expect(ancho(m), m).toBeCloseTo(acusticas[m].anchos[0], 1);
    expect(ancho("Martin D-28")).toBeGreaterThan(ancho() + .01);
    // Solo las Taylor llevan recorte y previo.
    expect(fichas.filter(m => acusticas[m].acustica?.recorte).sort()).toEqual(["Taylor 214ce", "Taylor 814ce"]);
  });
  it.each(Object.keys(acusticas))("%s se toca sin meterse en el cuerpo, en toda estatura y con falda", m => {
    for (const silueta of ["hombre", "mujer"] as const) for (const estatura of [1.5, 1.65, 1.75, 1.95]) for (const prenda of silueta === "mujer" ? ["pantalón", "falda"] as const : ["pantalón"] as const) {
      const e = { ...elementoNuevo("guitarraClasica", 5, 5), modeloComercial: m, musico: { estatura, apariencia: { silueta, prenda } } };
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
      expect(informe.internos.map(c => c.piezas), `${silueta} ${estatura} ${prenda}`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, c.que).toBeLessThanOrEqual(.03);
    }
  });
});
