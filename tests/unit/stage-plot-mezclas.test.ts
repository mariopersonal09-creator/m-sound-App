import { describe, expect, it } from "vitest";
import { elementoNuevo, planoNuevo, salidaNueva, type Plano, type Tipo, type TipoSalida } from "../../frontend/stage-plot-modelo.ts";
import { encajeDeMezcla, revisarPlano } from "../../frontend/stage-plot-revision.ts";

const poner = (plano: Plano, tipo: Tipo, x: number, y: number) => {
  const e = elementoNuevo(tipo, x, y);
  plano.elementos.push(e);
  return e;
};
const mezcla = (plano: Plano, tipo: TipoSalida, elementoId: string) => {
  const s = { ...salidaNueva(1), tipo, destino: "Voz", elementoId };
  (plano.salidas ??= []).push(s);
  return s;
};
const controles = (plano: Plano) => revisarPlano(plano).map(h => h.control);

describe("equipo de una mezcla de monitor (informe de fallas, punto 15)", () => {
  it("cada tipo de mezcla acepta su altavoz y el instrumento del músico", () => {
    const e = (tipo: Tipo) => elementoNuevo(tipo, 5, 3);
    expect(encajeDeMezcla("cuna", e("monitor"))).toBe("altavoz");
    expect(encajeDeMezcla("cuna", e("inEar"))).toBeUndefined();
    expect(encajeDeMezcla("inear", e("inEar"))).toBe("altavoz");
    expect(encajeDeMezcla("inear", e("monitor"))).toBeUndefined();
    expect(encajeDeMezcla("sidefill", e("pa"))).toBe("altavoz");
    expect(encajeDeMezcla("cuna", e("acordeon"))).toBe("musico");
    expect(encajeDeMezcla("cuna", e("voz"))).toBe("musico");
    expect(encajeDeMezcla("cuna", e("luz"))).toBeUndefined();
    expect(encajeDeMezcla("otro", e("di"))).toBe("altavoz");
  });

  it("avisa cuando la mezcla va a un equipo que no encaja, y la corrección quita el vínculo", () => {
    const plano = planoNuevo();
    const luz = poner(plano, "luz", 2, 5);
    const s = mezcla(plano, "cuna", luz.id);
    const hallazgo = revisarPlano(plano).find(h => h.control === "mezcla-equipo-incompatible");
    expect(hallazgo).toMatchObject({ gravedad: "media", elementos: [luz.id] });
    expect(hallazgo!.mensaje).toContain("Mon 1");
    hallazgo!.correccion!.aplicar(plano);
    expect(s.elementoId).toBeUndefined();
    expect(controles(plano)).not.toContain("mezcla-equipo-incompatible");
  });

  it("una cuña vinculada al acordeón no cuenta como monitor si no hay cuña en el escenario", () => {
    const plano = planoNuevo();
    const acordeon = poner(plano, "acordeon", 5, 3);
    poner(plano, "inEar", 9, 0.5);
    const s = mezcla(plano, "cuna", acordeon.id);
    expect(controles(plano)).not.toContain("mezcla-equipo-incompatible");
    expect(controles(plano)).toContain("musico-sin-monitor");
    // Un in-ear vinculado al músico sí lo cubre: la petaca no siempre se dibuja.
    s.tipo = "inear";
    expect(controles(plano)).not.toContain("musico-sin-monitor");
  });
});
