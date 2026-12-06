import { describe, expect, it } from "vitest";
import { montajeMusico } from "../../app/stage-plot-equipo.ts";
import {
  aparienciaInicial, aparienciasRapidas, coloresCabello, elementoNuevo, leerPlano, planoNuevo, tonosPiel, type Apariencia, type Elemento, type Tipo,
} from "../../app/stage-plot-modelo.ts";
import { limitesPiezas } from "../../app/stage-plot-poses.ts";

const cargar = (e: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [e] })).elementos[0];
const conApariencia = (tipo: Tipo, apariencia: Apariencia, postura?: "pie" | "sentado") =>
  ({ ...elementoNuevo(tipo, 4, 3), musico: { visible: true, ...(postura ? { postura } : {}), apariencia } });
const cuerpo = (e: Elemento) => montajeMusico(e)!.cuerpo;
const colores = (e: Elemento) => new Set(cuerpo(e).map(p => p.color));

describe("Apariencia del músico", () => {
  it("sin apariencia, la figura es la de siempre", () => {
    for (const tipo of ["guitarra", "bateria", "saxofonista"] as Tipo[]) {
      const base = { ...elementoNuevo(tipo, 4, 3), musico: { visible: true } };
      expect(cuerpo({ ...base, musico: { visible: true, apariencia: { ...aparienciaInicial } } })).toEqual(cuerpo(base));
    }
  });

  it("guarda y vuelve a abrir cada combinación rápida", () => {
    for (const a of aparienciasRapidas) {
      const e = conApariencia("bajo", a);
      expect(cargar(e)).toEqual(e);
    }
  });

  it("rechaza valores desconocidos", () => {
    const leer = (apariencia: unknown) => cargar({ ...elementoNuevo("guitarra", 4, 3), musico: { apariencia } as never });
    expect(() => leer({ gorro: "casco" })).toThrow(/gorro/);
    expect(() => leer({ piel: "verde" })).toThrow(/piel/);
    expect(() => leer({ camisa: "rojo" })).toThrow(/camisa/);
    expect(() => leer("corto")).toThrow(/apariencia/);
  });

  it("pinta piel, cabello y ropa con los colores elegidos", () => {
    const e = conApariencia("guitarra", { piel: "oscura", colorCabello: "rubio", camisa: "#c0392b", pantalon: "#112233" });
    const usados = colores(e);
    for (const c of [tonosPiel.oscura, coloresCabello.rubio, "#c0392b", "#112233"]) expect(usados.has(c)).toBe(true);
    expect(usados.has(tonosPiel.media)).toBe(false);
  });

  it("sin cabello no hay pieza de cabello; largo y recogido añaden volumen", () => {
    const piezasCabello = (cabello: Apariencia["cabello"]) =>
      cuerpo(conApariencia("teclado", { cabello, colorCabello: "rojizo" })).filter(p => p.color === coloresCabello.rojizo).length;
    expect(piezasCabello("sin cabello")).toBe(0);
    expect(piezasCabello("corto")).toBe(1);
    expect(piezasCabello("largo")).toBe(2);
    expect(piezasCabello("recogido")).toBe(2);
  });

  it("los sombreros quedan sobre la cabeza, de pie y sentado", () => {
    for (const [tipo, postura] of [["guitarra", undefined], ["congas", "sentado"], ["bateria", undefined]] as const) {
      const sin = cuerpo(conApariencia(tipo, {}, postura)).map(p => JSON.stringify(p));
      const coronilla = montajeMusico(conApariencia(tipo, {}, postura))!.coronilla[2];
      for (const gorro of ["gorra", "sombrero vueltiao", "sombrero de ala", "boina"] as const) {
        const nuevas = cuerpo(conApariencia(tipo, { gorro }, postura)).filter(p => !sin.includes(JSON.stringify(p)));
        expect(nuevas.length).toBeGreaterThan(0);
        const alto = limitesPiezas(nuevas).max[2];
        expect(alto).toBeGreaterThan(coronilla);
        expect(alto - coronilla).toBeLessThan(.12);
      }
    }
  });
});
