import { describe, expect, it } from "vitest";
import { distribuirHoja, leerHoja, referenciasHoja } from "../../app/stage-plot-hoja.ts";
import { elementoNuevo, leerPlano, planoEjemplo, planoNuevo, recortarPlano } from "../../app/stage-plot-modelo.ts";

describe("Hoja técnica en planta", () => {
  it("abre el plano anterior sin inventar datos y conserva el cajetín escrito", () => {
    const plano = planoNuevo();
    expect(leerPlano(JSON.stringify(plano))).not.toHaveProperty("hoja");
    plano.hoja = { revision: "Ensayo", contacto: "Producción", fecha: "2028-02-29", escala: "50", orientacion: "horizontal", papel: "carta" };
    expect(leerPlano(JSON.stringify(plano)).hoja).toEqual(plano.hoja);
    expect(leerHoja({ contacto: "", fecha: "", revision: "" })).toEqual({});
  });
  it.each([{ fecha: "2026-02-29" }, { fecha: "hoy" }, { papel: "oficio" }, { escala: 50 }, { orientacion: "apaisado" }, { contacto: 42 }, { revision: "x".repeat(61) }, { contacto: "a\nb" }, null])("rechaza datos inválidos %j", hoja => {
    expect(() => leerPlano(JSON.stringify({ ...planoNuevo(), hoja }))).toThrow();
  });
  it.each([["50", 200], ["100", 100]] as const)("mantiene la distancia física para diez metros a 1:%s", (escala, mm) => {
    const d = distribuirHoja({ ...planoEjemplo(), hoja: { escala, orientacion: "horizontal" } });
    expect(d.cabe).toBe(true);
    expect(10 * d.mmPorMetro).toBe(mm);
  });
  it("rechaza la escala fija que desborda y encaja el recorte", () => {
    const plano = planoNuevo();
    plano.hoja = { escala: "50" };
    expect(distribuirHoja(plano).cabe).toBe(false);
    plano.areaImpresion = { x: 1, y: 0, ancho: 8, fondo: 4 };
    expect(distribuirHoja(recortarPlano(plano)).cabe).toBe(true);
  });
  it.each(["vertical", "horizontal"] as const)("respeta las dimensiones de carta y pagina toda la leyenda en %s", orientacion => {
    const plano = { ...planoNuevo(), hoja: { orientacion, papel: "carta" as const }, elementos: Array.from({ length: 100 }, () => elementoNuevo("voz", 2, 2)) };
    const d = distribuirHoja(plano);
    expect(d.ancho + 20).toBeCloseTo(orientacion === "vertical" ? 215.9 : 279.4);
    expect(d.alto + 20).toBeCloseTo(orientacion === "vertical" ? 279.4 : 215.9);
    expect(d.cabe).toBe(true);
    expect(d.primera + (d.paginas - 1) * d.porAnexo).toBeGreaterThanOrEqual(100);
    expect(d.primera + (d.paginas - 2) * d.porAnexo).toBeLessThan(100);
  });
  it("conserva los números de los equipos dentro de un recorte", () => {
    const plano = planoEjemplo();
    plano.areaImpresion = { x: 1, y: 3, ancho: 3, fondo: 2.5 };
    expect(referenciasHoja(plano, recortarPlano(plano)).map(r => r.numero)).toEqual([3, 6]);
  });
});
