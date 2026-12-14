import { describe, expect, it } from "vitest";
import { equipo, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, leerPlano, planoNuevo, posturaDeMusico, type Elemento } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

const kits = ["bateriaCompacta", "bateriaMalla"] as const;
const conMusico = (tipo: typeof kits[number], visible = true): Elemento =>
  ({ ...elementoNuevo(tipo, 0, 0), musico: { visible } });
/** Piezas cuyo centro queda donde estaba el banco propio del kit. */
const bancosPropios = (e: Elemento) => equipo(e).filter(p => {
  const { min, max } = limitesPiezas([p]);
  const centro = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  return Math.abs(centro[0]) < .05 && Math.abs(centro[1] - .42 * e.fondo) < .05 && centro[2] > .3 * e.alto;
});

describe("Batería electrónica con músico", () => {
  it.each(kits)("%s admite baterista sentado y se guarda", tipo => {
    expect(posturaDeMusico(tipo)).toBe("sentado");
    const e = { ...conMusico(tipo), musico: { visible: true, postura: "sentado" as const, estatura: 1.68 } };
    const plano = { ...planoNuevo(), elementos: [e] };
    expect(leerPlano(JSON.stringify(plano)).elementos[0]).toEqual(e);
    expect(() => leerPlano(JSON.stringify({ ...plano, elementos: [{ ...e, musico: { postura: "pie" } }] }))).toThrow(/postura/);
  });

  it.each(kits)("%s: el baterista toca con dos baquetas sobre los pads", tipo => {
    const m = montajeMusico(conMusico(tipo))!;
    expect(m.baquetas).toHaveLength(2);
    expect(m.puntas).toHaveLength(2);
    for (const [x, , z] of m.puntas!) {
      expect(Math.abs(x)).toBeGreaterThan(.05);
      expect(z).toBeGreaterThan(.6);
    }
  });

  it.each(kits)("%s: con músico, oculto o no, hay un solo banco", tipo => {
    expect(bancosPropios(elementoNuevo(tipo, 0, 0))).toHaveLength(1);
    for (const visible of [true, false]) {
      const e = conMusico(tipo, visible);
      expect(bancosPropios(e)).toHaveLength(0);
      expect(equipo(e).filter(p => p.color === "#26282b")).toHaveLength(1);
    }
  });

  it.each(kits)("%s: el pedal del bombo queda del lado del baterista", tipo => {
    const e = elementoNuevo(tipo, 0, 0), piezas = equipo(e);
    const pedal = piezas.find(p => {
      const { min, max } = limitesPiezas([p]);
      return max[2] < .045 * e.alto && Math.abs(min[0] + max[0]) < .01 && max[0] - min[0] < .07 * e.ancho;
    })!;
    const torre = piezas.find(p => {
      const { min, max } = limitesPiezas([p]);
      return Math.abs(min[0] + max[0]) < .01 && max[2] - min[2] > .25 * e.alto && Math.abs(max[0] - min[0] - .16 * e.ancho) < .01;
    })!;
    expect(limitesPiezas([pedal]).min[1]).toBeGreaterThanOrEqual(limitesPiezas([torre]).max[1] - .001);
  });
});
