import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { puntoDelSaxo } from "../../frontend/stage-plot-saxofonista.ts";

describe("Saxofonista", () => {
  it("conserva el saxo solo y reconoce al músico y sus variantes en el asistente", () => {
    const pedir = (texto: string) => prepararAdiciones(texto, planoNuevo()).elementos[0];
    expect(pedir("un saxo").tipo).toBe("saxofon");
    expect(pedir("un músico").tipo).toBe("saxofonista");
    expect(pedir("un saxofonista con saxo tenor")).toMatchObject({ tipo: "saxofonista", saxo: "tenor", alto: 1.75 });
  });
  it("admite planos sin variante y valida el instrumento opcional al reabrir", () => {
    const e = elementoNuevo("saxofonista", 2, 2);
    const cargar = (datos: object) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [{ ...e, ...datos }] })).elementos[0];
    expect(cargar({})).toEqual(e);
    expect(cargar({ saxo: "tenor", alto: 1.83, giro: 90 })).toMatchObject({ saxo: "tenor", alto: 1.83, giro: 90 });
    expect(() => cargar({ saxo: "barítono" })).toThrow();
    expect(() => cargar({ tipo: "saxofon", saxo: "tenor" })).toThrow();
  });
  it("la boquilla permanece en la boca y el tenor baja las llaves sin separar las manos", () => {
    expect(puntoDelSaxo([-.35,-.11,.95],"alto")).toEqual(puntoDelSaxo([-.35,-.11,.95],"tenor"));
    const inferior = (s: "alto" | "tenor") => puntoDelSaxo([-.128,-.062,.44],s);
    expect(inferior("tenor")[2]).toBeLessThan(inferior("alto")[2]);
    expect(puntoDelSaxo([-.128,-.062,.70],"tenor")[2]).toBeGreaterThan(inferior("tenor")[2]);
  });
  it("escala la figura de pies a cabeza y gira cuerpo e instrumento alrededor del mismo eje", () => {
    const e = elementoNuevo("saxofonista", 0, 0);
    e.alto = 1.83;
    const todos = () => equipo(e).flatMap(p => p.vertices);
    const antes = todos();
    expect(Math.min(...antes.map(v=>v[2]))).toBe(0);
    expect(Math.max(...antes.map(v=>v[2]))).toBeCloseTo(1.83);
    e.giro = 90;
    todos().forEach(([x,y,z],i) => {
      expect(x).toBeCloseTo(-antes[i][1]); expect(y).toBeCloseTo(antes[i][0]); expect(z).toBe(antes[i][2]);
    });
    e.saxo = "tenor";
    expect(todos().at(-1)?.[2]).toBeLessThan(antes.at(-1)![2]);
  });
});
