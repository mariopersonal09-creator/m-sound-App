import { describe, expect, it } from "vitest";
import { equipo, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { conjuntos } from "../../frontend/stage-plot-conjuntos.ts";
import { elementoNuevo } from "../../frontend/stage-plot-modelo.ts";
import type { Vector } from "../../frontend/stage-plot-espacio.ts";

const pulgadas = (n: number) => n * .0254;

describe("batería acústica", () => {
  const golpes = equipo({ ...elementoNuevo("bateria", 0, 0) }, false, true).filter(p => p.golpe).map(p => limitesPiezas([p]));
  const datos = golpes.map(({ min, max }) => ({ x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, ancho: max[0] - min[0], alto: max[2] }));
  const [redoblante, tom10, tom12, piso, hiHat, crash, ride] = datos;

  it("los tambores y platillos tienen la medida real", () => {
    // El parche es algo menor que el casco: el aro ocupa el borde.
    for (const [pieza, n] of [[redoblante, 14], [tom10, 10], [tom12, 12], [piso, 16]] as const) {
      expect(pieza.ancho).toBeGreaterThan(pulgadas(n) * .92); expect(pieza.ancho).toBeLessThan(pulgadas(n) * 1.01);
    }
    for (const [pieza, n] of [[hiHat, 14], [crash, 16], [ride, 20]] as const) expect(pieza.ancho).toBeCloseTo(pulgadas(n), 2);
    for (const tom of [tom10, tom12]) expect(tom.alto).toBeLessThan(.86);
  });

  it("está montada para diestro: hi-hat a la izquierda del baterista, tom de piso y ride a su derecha", () => {
    // El baterista mira al público (−y): su izquierda es +x.
    expect(hiHat.x).toBeGreaterThan(redoblante.x);
    expect(piso.x).toBeLessThan(-.4); expect(ride.x).toBeLessThan(-.4);
    expect(tom10.x).toBeGreaterThan(tom12.x);
  });

  it("toca redoblante y tom de piso, con cada pie en su pedal", () => {
    const m = montajeMusico({ ...elementoNuevo("bateria", 0, 0), musico: {} }, true, true)!;
    const cerca = (p: Vector, q: typeof piso) => Math.hypot(p[0] - q.x, p[1] - q.y);
    expect(cerca(m.puntas![0], redoblante)).toBeLessThan(redoblante.ancho / 2);
    expect(cerca(m.puntas![1], piso)).toBeLessThan(piso.ancho / 2);
    const pedal = limitesPiezas(m.instrumento.filter(p => p.pedalBombo)), zapato = limitesPiezas([m.juntas.zapatos[1]]);
    expect(zapato.min[2]).toBeGreaterThan(pedal.max[2] - .003); expect(zapato.min[2]).toBeLessThan(pedal.max[2] + .01);
    expect(Math.abs((zapato.min[0] + zapato.max[0] - pedal.min[0] - pedal.max[0]) / 2)).toBeLessThan(.03);
  });

  it("los micrófonos del conjunto miran al set", () => {
    const piezas = conjuntos.find(c => c.id === "baterista")!.piezas;
    for (const [nombre, x, y] of [["Mic. bombo", -.14, -.4], ["Mic. redoblante", redoblante.x, redoblante.y], ["Aéreo izq.", 0, 0], ["Aéreo der.", 0, 0]] as const) {
      const p = piezas.find(q => q.etiqueta === nombre)!, a = (p.giro ?? 0) * Math.PI / 180, dx = x - p.dx, dy = y - p.dy;
      // La cápsula sale hacia −y local.
      expect((Math.sin(a) * dx - Math.cos(a) * dy) / Math.hypot(dx, dy), nombre).toBeGreaterThan(.75);
    }
  });
});
