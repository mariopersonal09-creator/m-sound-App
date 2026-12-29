import { describe, expect, it } from "vitest";
import { planoCharanga } from "../../frontend/stage-plot-charanga.ts";
import type { Vector } from "../../frontend/stage-plot-espacio.ts";
import { genteDelPlano, LIBRE_CAMARA, mallasDeGente, MAX_GENTE, pegadaALaCamara, repartirGente } from "../../frontend/stage-plot-gente.ts";
import { aforoEstimado, bloquesDeGente, elementoNuevo, planoNuevo, type Plano } from "../../frontend/stage-plot-modelo.ts";

const plano = (cambios: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 10, fondo: 6, publico: 12, adelante: 2, tipoPublico: "dePie", ...cambios });
const dentro = (p: Plano, x: number, y: number) => bloquesDeGente(p).some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);

describe("gente en la zona de público", () => {
  it("sin zona no hay gente", () => expect(repartirGente(plano({ publico: 0 })).personas).toEqual([]));

  it("dibuja a tantas personas como el aforo, dentro de la zona y siempre en el mismo sitio", () => {
    for (const forma of ["frontal", "lateral", "esquina", "tresLados", "dosCostados", "alrededor"] as const) {
      const p = plano({ ...(forma === "frontal" ? {} : { formaPublico: forma }), pasilloPublico: 2 }), { personas } = repartirGente(p);
      expect(Math.abs(personas.length - Math.min(MAX_GENTE, aforoEstimado(p))), forma).toBeLessThanOrEqual(4);
      expect(personas.every(q => dentro(p, q.x, q.y)), forma).toBe(true);
      expect(repartirGente(p)).toEqual({ personas, mesas: [] });
    }
  });

  it("no pasa del tope en una zona enorme", () => {
    const n = repartirGente(plano({ publico: 100, ladoDerecho: 40, ladoIzquierdo: 40, densidadPublico: 4 })).personas.length;
    expect(n).toBeLessThanOrEqual(MAX_GENTE);
    expect(n).toBeGreaterThan(MAX_GENTE * .95);
  });

  it("todos miran hacia la tarima", () => {
    for (const forma of ["frontal", "alrededor"] as const) {
      const p = plano(forma === "frontal" ? {} : { formaPublico: forma });
      for (const { x, y, giro } of repartirGente(p).personas) {
        const a = giro * Math.PI / 180, dx = p.ancho / 2 - x, dy = p.fondo / 2 - y;
        expect((-Math.sin(a) * dx + Math.cos(a) * dy) / Math.hypot(dx, dy)).toBeGreaterThan(.6);
      }
    }
  });

  it("deja libre la consola que está en el público", () => {
    const consola = { ...elementoNuevo("pa", 5, -8), ancho: 2, fondo: 1, giro: 30 }, p = plano({ elementos: [consola] });
    expect(repartirGente(p).personas.every(q => Math.hypot(q.x - 5, q.y + 8) > .8)).toBe(true);
    expect(repartirGente(p).personas.length).toBeLessThan(repartirGente(plano()).personas.length);
  });

  it("sienta a la gente en sillas o en mesas de ocho, sin encimarla", () => {
    const sillas = repartirGente(plano({ tipoPublico: "sentado" })), mesas = repartirGente(plano({ tipoPublico: "mesas" }));
    expect([...sillas.personas, ...mesas.personas].every(q => q.postura === "sentado")).toBe(true);
    expect(mesas.mesas.length).toBeGreaterThan(3);
    expect(mesas.personas.length).toBe(mesas.mesas.length * 8);
    expect(new Set(mesas.personas.map(q => q.formal))).toEqual(new Set(["traje", "vestido"]));
    expect(sillas.personas.some(q => q.formal)).toBe(false);
    // Aunque se pida mucha densidad, entre mesas queda paso.
    const llenas = repartirGente(plano({ tipoPublico: "mesas", densidadPublico: 3 })).mesas;
    llenas.forEach((a, i) => llenas.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2.7)));
    for (const { personas } of [sillas, mesas]) personas.forEach((a, i) => personas.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(.6)));
  });

  it("las mallas son sanas, apoyan en el piso y miden como una persona", () => {
    for (const tipoPublico of ["dePie", "sentado", "mesas"] as const) for (const malla of mallasDeGente(repartirGente(plano({ tipoPublico })), -1.2)) {
      const { posicion: p, normal: n, indices, min, max } = malla;
      expect([...p, ...n].every(Number.isFinite)).toBe(true);
      expect(min[2]).toBeGreaterThan(-1.205); expect(min[2]).toBeLessThan(-1.18);
      expect(max[2]).toBeLessThan(-1.2 + 2.1);
      let alReves = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => indices[i + k] * 3), u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]);
        const cara = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...cara);
        const s = [0, 1, 2].map(k => n[a + k] + n[b + k] + n[c + k]);
        if (l > 1e-7 && (cara[0] * s[0] + cara[1] * s[1] + cara[2] * s[2]) / l < -.3) alReves++;
      }
      expect(alReves / (indices.length / 3)).toBeLessThan(.02);
    }
  });

  it("mover un equipo de la tarima no rehace la gente; cambiar la zona sí", () => {
    const p = planoCharanga(), antes = genteDelPlano(p), mallas = antes.mallas();
    p.elementos.find(e => e.y > 1)!.x += .5;
    expect(genteDelPlano(p).mallas()).toBe(mallas);
    p.publico = 15;
    expect(genteDelPlano(p)).not.toBe(antes);
  });

  it("no dibuja a quien queda pegado a la cámara", () => {
    const camara: Vector = [5, -20, 1];
    expect(pegadaALaCamara(camara, [4, -20 + LIBRE_CAMARA - .2, 0], [6, -16, 1.7])).toBe(true);
    expect(pegadaALaCamara(camara, [4, -20 + LIBRE_CAMARA + .2, 0], [6, -10, 1.7])).toBe(false);
  });
});
