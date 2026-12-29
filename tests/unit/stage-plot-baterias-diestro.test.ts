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
    const [redoblante, tom1, tom2, piso, hiHat] = equipo(rider(id), false, true).filter(p => p.golpe).map(centro);
    expect(redoblante[0]).toBeGreaterThan(.05); expect(hiHat[0]).toBeGreaterThan(redoblante[0] + .2);
    expect(piso[0]).toBeLessThan(-.3); expect(piso[2]).toBeGreaterThan(redoblante[2]);
    expect(tom1[0]).toBeGreaterThan(tom2[0]); expect(tom1[2]).toBeLessThan(tom2[2]);
  });

  it.each([["pipe", [10, 14, 16, 18, 18, 20]], ["country", [14, 16, 20]]] as const)("rider %s: trae pedal, hi-hat y los platillos del rider, dentro de su huella", (id, pulgadas) => {
    const e = rider(id), piezas = equipo(e, false, true), { min, max } = limitesPiezas(piezas);
    expect(piezas.filter(p => p.pedalBombo)).toHaveLength(1);
    const platos = piezas.filter(p => p.golpe).slice(4).map(p => Math.round(centro(p)[2] / .0254)).sort((a, b) => a - b);
    expect(platos).toEqual(pulgadas);
    expect(Math.max(-min[0], max[0])).toBeLessThanOrEqual(e.ancho / 2); expect(Math.max(-min[1], max[1])).toBeLessThanOrEqual(e.fondo / 2);
    expect(max[2]).toBeLessThanOrEqual(e.alto); expect(min[2]).toBeGreaterThanOrEqual(-.001);
    // Un plano guardado con la huella anterior dibuja el mismo set, sin deformarlo.
    const { min: a, max: b } = limitesPiezas(equipo({ ...e, ancho: 1.30, fondo: 1.16, alto: .84 }, false, true));
    for (const i of [0, 1, 2]) { expect(a[i]).toBeCloseTo(min[i], 6); expect(b[i]).toBeCloseTo(max[i], 6); }
  });

  it.each([1.5, 1.75, 1.95])("riders: con %s m, los dos pies quedan sobre los pedales", estatura => {
    for (const id of ["pipe", "country"] as const) {
      const m = montajeMusico({ ...rider(id), musico: { estatura } }, true, true)!;
      // En tallas bajas la pierna izquierda no abre más y pisa el borde interior, igual que en la batería acústica.
      // Las dos tablas miden 8,8 cm de ancho; la del bombo es la que lleva la marca.
      const tablas = m.instrumento.filter(p => { const { min, max } = limitesPiezas([p]); return Math.abs(max[0] - min[0] - .088) < 1e-6 && max[2] < .03; });
      expect(tablas).toHaveLength(2);
      for (const tabla of tablas) {
        const pedal = limitesPiezas([tabla]), pie = limitesPiezas([m.juntas!.zapatos[tabla.pedalBombo ? 1 : 0]]);
        expect(Math.min(pie.max[0], pedal.max[0]) - Math.max(pie.min[0], pedal.min[0])).toBeGreaterThan(estatura < 1.6 ? .035 : .05);
        expect(Math.min(pie.max[1], pedal.max[1]) - Math.max(pie.min[1], pedal.min[1])).toBeGreaterThan(.10);
        expect(Math.abs(pie.min[2] - pedal.max[2])).toBeLessThan(.015);
      }
    }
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
