import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

// Contacto de las yemas: el punto que pide la postura se lleva a la superficie real del instrumento.

/** Hasta aquí la yema debía tocar; más lejos es un dedo levantado a propósito. */
const TOCA = .016;
/** Lo más que se separa un dedo levantado. */
const LEVANTADO = .006;

type Triangulo = readonly [Vector, Vector, Vector];

/** Punto del triángulo más cercano a `q`. */
export function masCercano(q: Vector, [a, b, c]: Triangulo): Vector {
  const ab = restar(b, a), ac = restar(c, a), en = (u: number, v: number) => sumar(a, sumar(escalar(ab, u), escalar(ac, v)));
  const aq = restar(q, a), d1 = producto(ab, aq), d2 = producto(ac, aq);
  if (d1 <= 0 && d2 <= 0) return a;
  const bq = restar(q, b), d3 = producto(ab, bq), d4 = producto(ac, bq);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return en(d1 / (d1 - d3), 0);
  const cq = restar(q, c), d5 = producto(ab, cq), d6 = producto(ac, cq);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return en(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 >= d3 && d5 >= d6) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return en(1 - w, w); }
  const k = 1 / (va + vb + vc);
  return en(vb * k, vc * k);
}

/** Triángulo con la esfera que lo encierra, para descartar rápido los lejanos. */
interface Cara { t: Triangulo; o: Vector; radio: number }
const encerrar = (t: Triangulo): Cara => {
  const o: Vector = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3];
  return { t, o, radio: Math.max(...t.map(v => Math.hypot(v[0] - o[0], v[1] - o[1], v[2] - o[2]))) + 1e-6 };
};

/** Distancias a las que un rayo cruza las caras de una pieza. */
function cruces(q: Vector, d: Vector, caras: readonly Cara[]): number[] {
  const r: number[] = [];
  for (const { t: [a, b, c], o, radio } of caras) {
    // El rayo ni roza la esfera que encierra el triángulo.
    const x = o[0] - q[0], y = o[1] - q[1], z = o[2] - q[2], va = x * d[0] + y * d[1] + z * d[2];
    if (va < -radio || x * x + y * y + z * z - va * va > radio * radio) continue;
    const e1 = restar(b, a), e2 = restar(c, a), h = cruz(d, e2), k = producto(e1, h);
    if (Math.abs(k) < 1e-14) continue;
    const s = restar(q, a), u = producto(s, h) / k;
    if (u < 0 || u > 1) continue;
    const w = cruz(s, e1), v = producto(d, w) / k, t = producto(e2, w) / k;
    if (v >= 0 && u + v <= 1 && t > 0) r.push(t);
  }
  return r;
}

export type Apoyo = (meta: Vector, grueso: number, dorso: Vector) => Vector;

/** Devuelve la función que apoya un punto en las piezas. `s` es la talla del músico; al apoyar, `grueso` va del centro de la yema a la piel y `dorso` es el lado de la uña. */
export function apoyoEn(piezas: readonly Pieza[], s: number): Apoyo {
  const guardado = new Map<string, Vector>();
  const cosas = piezas.map(p => {
    const v = p.vertices.map(x => escalar(x, 1 / s)), min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
    for (const x of v) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], x[k]); max[k] = Math.max(max[k], x[k]); }
    const caras = () => p.caras.flatMap(c => c.slice(2).map((_, i) => encerrar([v[c[0]], v[c[i + 1]], v[c[i + 2]]])));
    let lista: Cara[] | undefined;
    return { get caras() { return lista ??= caras(); }, min, max };
  });
  return (meta, r, dorso) => {
    const clave = meta.join() + r, ya = guardado.get(clave);
    if (ya) return ya;
    const d0 = unidad(dorso), alcance = .045;
    const cercanas = cosas.filter(c => meta.every((x, k) => x > c.min[k] - alcance && x < c.max[k] + alcance));
    let q = meta;
    // Lo hundido sale por el lado de la uña: por el camino más corto podría salir por debajo del parche.
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      let sale = 0;
      for (const { caras, min, max } of cercanas) {
        if (q.some((x, k) => x < min[k] || x > max[k])) continue;
        const t = cruces(q, d0, caras);
        if (t.length % 2) sale = Math.max(sale, Math.min(...t));
      }
      if (!sale || sale > .035) break;
      q = sumar(q, escalar(d0, sale + .0005));
    }
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      let cerca: Vector | undefined, d = alcance;
      for (const { caras, min, max } of cercanas) {
        if (q.some((x, k) => x < min[k] - d || x > max[k] + d)) continue;
        for (const { t, o, radio } of caras) {
          const x = o[0] - q[0], y = o[1] - q[1], z = o[2] - q[2], lejos = d + radio;
          if (x * x + y * y + z * z > lejos * lejos) continue;
          const p = masCercano(q, t), l = Math.hypot(...restar(q, p)); if (l < d) { d = l; cerca = p; }
        }
      }
      if (!cerca) break;
      const queda = d <= TOCA ? r : Math.min(d, r + LEVANTADO);
      if (Math.abs(d - queda) < .0004) break;
      q = sumar(cerca, escalar(d < 1e-6 ? d0 : unidad(restar(q, cerca)), queda));
    }
    guardado.set(clave, q);
    return q;
  };
}
