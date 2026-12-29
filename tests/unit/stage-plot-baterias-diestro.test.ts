import { describe, expect, it } from "vitest";
import { elementoBackline, listasBackline } from "../../frontend/stage-plot-backline.ts";
import { equipo, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, type Elemento } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import type { Pieza } from "../../frontend/stage-plot-equipo.ts";

// El baterista mira al público (−y): su izquierda es +x y su derecha, −x.
const centro = (p: Pieza) => { const { min, max } = limitesPiezas([p]); return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, max[0] - min[0]]; };
const rider = (id: "pipe" | "country"): Elemento => elementoBackline(id, listasBackline[id].equipos.find(e => e.tipo === "bateria")!, 0, 0);

describe("las baterías están montadas para diestro", () => {
  it.each(["pipe", "country"] as const)("rider %s: redoblante a la izquierda del baterista, tom de piso a su derecha y tom agudo a la izquierda", id => {
    const [tom1, tom2, piso, redoblante] = equipo(rider(id), false, true).filter(p => p.golpe).map(centro);
    expect(redoblante[0]).toBeGreaterThan(.3);
    expect(piso[0]).toBeLessThan(-.3); expect(piso[2]).toBeGreaterThan(redoblante[2]);
    expect(tom1[0]).toBeGreaterThan(tom2[0]); expect(tom1[2]).toBeLessThan(tom2[2]);
  });

  it.each([["bateriaMalla", "Roland TD-17KVX2"], ["bateriaMalla", undefined], ["bateriaCompacta", undefined]] as const)("%s %s: caja, hi-hat y módulo a la izquierda del baterista", (tipo, modeloComercial) => {
    const piezas = equipo({ ...elementoNuevo(tipo, 0, 0), modeloComercial }, false, true);
    const golpes = piezas.filter(p => p.golpe), [caja] = golpes.map(centro), hiHat = centro(golpes.find(p => p.superficie === "plato")!);
    expect(caja[0]).toBeGreaterThan(.2); expect(hiHat[0]).toBeGreaterThan(caja[0]);
    expect(centro(piezas.find(p => p.salidasModulo)!)[0]).toBeGreaterThan(.3);
    expect(centro(golpes[3])[0], "tom de piso").toBeLessThan(-.2);
  });

  it.each(["pipe", "country"] as const)("rider %s: el baterista toca a los dos lados sin cruzar los brazos", id => {
    const m = montajeMusico({ ...rider(id), musico: {} }, true, true)!;
    expect(m.manosCentro[0][0]).toBeGreaterThan(.08); expect(m.manosCentro[1][0]).toBeLessThan(-.08);
  });
});
