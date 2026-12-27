import { cruz, producto, restar, sumar, escalar, unidad, type Vector } from "./stage-plot-espacio.ts";

/** Matriz 3 × 3 por filas. */
export type Giro = readonly [Vector, Vector, Vector];
export const QUIETO: Giro = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const aplicar = (g: Giro, v: Vector): Vector => [producto(g[0], v), producto(g[1], v), producto(g[2], v)];
export const traspuesta = (g: Giro): Giro => [[g[0][0], g[1][0], g[2][0]], [g[0][1], g[1][1], g[2][1]], [g[0][2], g[1][2], g[2][2]]];
export const por = (a: Giro, b: Giro): Giro => { const c = traspuesta(b); return [aplicar(c, a[0]), aplicar(c, a[1]), aplicar(c, a[2])]; };
export function girar(eje: Vector, a: number): Giro {
  const [x, y, z] = unidad(eje), c = Math.cos(a), s = Math.sin(a), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
/** Base ortonormal con `a` exacto y `b` aproximado, en columnas. */
const base = (a: Vector, b: Vector): Giro => { const x = unidad(a), z = unidad(cruz(x, b)); return traspuesta([x, cruz(z, x), z]); };
/** Giro que lleva el par (a0, b0) al par (a1, b1). */
export const lleva = (a0: Vector, b0: Vector, a1: Vector, b1: Vector): Giro => por(base(a1, b1), traspuesta(base(a0, b0)));
export function ejeAngulo(g: Giro): [Vector, number] {
  const a = Math.acos(Math.max(-1, Math.min(1, (g[0][0] + g[1][1] + g[2][2] - 1) / 2)));
  return a < 1e-6 ? [[1, 0, 0], 0] : [unidad([g[2][1] - g[1][2], g[0][2] - g[2][0], g[1][0] - g[0][1]]), a];
}
export const parte = (g: Giro, k: number): Giro => { const [e, a] = ejeAngulo(g); return girar(e, a * k); };
/** Separa el giro en doblez y torsión alrededor de `eje` (antes de girar). */
export function doblezYTorsion(g: Giro, eje: Vector): [Giro, Giro] {
  const e = unidad(eje), b = aplicar(g, e), v = cruz(e, b), s = Math.hypot(...v);
  const doblez = s < 1e-6 ? QUIETO : girar(v, Math.atan2(s, producto(e, b)));
  return [doblez, por(traspuesta(doblez), g)];
}
const grados = Math.PI / 180;
const ramas = new WeakMap<object, (number[] | undefined)[]>();

/** Esqueleto en reposo con los brazos en A. Cada hueso guarda su giro total y sus hijos lo heredan. */
export class Esqueleto {
  readonly giro: Giro[]; readonly puesto: Vector[]; raiz: Vector = [0, 0, 0];
  private propio: (Giro | undefined)[];
  constructor(readonly huesos: readonly (readonly [string, number, Vector, Vector])[], readonly indice: ReadonlyMap<string, number>) {
    this.giro = huesos.map(() => QUIETO); this.puesto = huesos.map(h => h[2]); this.propio = huesos.map(() => undefined);
  }
  i(n: string) { const i = this.indice.get(n); if (i === undefined) throw new Error("Falta el hueso " + n); return i; }
  cabeza0(n: string) { return this.huesos[this.i(n)][2]; }
  cola0(n: string) { return this.huesos[this.i(n)][3]; }
  en(n: string) { return this.puesto[this.i(n)]; }
  de(n: string) { return this.giro[this.i(n)]; }
  cola(n: string): Vector { const i = this.i(n), h = this.huesos[i]; return sumar(this.puesto[i], aplicar(this.giro[i], restar(h[3], h[2]))); }
  /** Recalcula el esqueleto, o solo un hueso y lo que cuelga de él. Los padres van antes que los hijos: basta un recorrido. */
  actualizar(desde?: number) {
    for (const i of desde === undefined ? this.huesos.keys() : this.rama(desde)) {
      const [, p, a] = this.huesos[i], g = p < 0 ? QUIETO : this.giro[p], propio = this.propio[i];
      this.puesto[i] = p < 0 ? sumar(a, this.raiz) : sumar(this.puesto[p], aplicar(g, restar(a, this.huesos[p][2])));
      this.giro[i] = propio ? por(propio, g) : g;
    }
  }
  /** Un hueso y todos sus descendientes, en orden. */
  private rama(i: number): number[] {
    let r = ramas.get(this.huesos);
    if (!r) ramas.set(this.huesos, r = []);
    if (r[i]) return r[i];
    const dentro = new Set([i]);
    for (let k = i + 1; k < this.huesos.length; k++) if (dentro.has(this.huesos[k][1])) dentro.add(k);
    return r[i] = [...dentro];
  }
  /** Fija el giro total de un hueso, sin importar el de su padre. */
  fijar(n: string, g: Giro) { const i = this.i(n), p = this.huesos[i][1]; this.propio[i] = p < 0 ? g : por(g, traspuesta(this.giro[p])); this.actualizar(i); }
  /** Gira un hueso sobre lo que hereda. */
  sumarGiro(n: string, g: Giro) { const i = this.i(n); this.propio[i] = this.propio[i] ? por(g, this.propio[i]!) : g; this.actualizar(i); }
  soltar() { this.propio.fill(undefined); this.actualizar(); }

  /** Hacia dónde apuntan los dedos y hacia dónde mira la palma en reposo. */
  mano0(L: string): { dedos: Vector; palma: Vector; nudillos: Vector } {
    const w = this.cabeza0("wrist." + L), m = [2, 3, 4, 5].map(i => this.cabeza0(`finger${i}-1.${L}`)), nudillos = escalar(m.reduce(sumar), .25);
    const dedos = unidad(restar(nudillos, w));
    let palma = unidad(cruz(dedos, restar(m[0], m[3])));
    if (producto(palma, restar(this.cola0("finger3-3." + L), m[1])) < 0) palma = escalar(palma, -1);
    return { dedos, palma, nudillos };
  }

  /** Lleva la muñeca a `meta` con el codo hacia `polo` y la mano orientada. Devuelve lo que faltó. */
  brazo(L: string, meta: Vector, polo: Vector, dedos: Vector, palma: Vector): number {
    const [S0, E0, W0] = ["upperarm01.", "lowerarm01.", "wrist."].map(k => this.cabeza0(k + L)), S = this.en("upperarm01." + L);
    const a = Math.hypot(...restar(E0, S0)), b = Math.hypot(...restar(W0, E0)), d = restar(meta, S), largo = Math.hypot(...d), l = Math.min(largo, .995 * (a + b)), u = unidad(d);
    const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), q = unidad(restar(polo, escalar(u, producto(polo, u))));
    const E = sumar(S, sumar(escalar(u, x), escalar(q, h))), W = sumar(S, escalar(u, l));
    const n0 = cruz(restar(E0, S0), restar(W0, E0)), n1 = cruz(restar(E, S), restar(W, E)), hombro = this.de("shoulder01." + L);
    const U = lleva(restar(E0, S0), n0, restar(E, S), n1), V = lleva(restar(W0, E0), n0, restar(W, E), n1);
    const [du, tu] = doblezYTorsion(por(U, traspuesta(hombro)), aplicar(hombro, restar(E0, S0)));
    this.fijar("upperarm01." + L, por(por(du, parte(tu, .45)), hombro)); this.fijar("upperarm02." + L, U);
    const m = this.mano0(L), H = lleva(m.dedos, m.palma, dedos, palma), [, tw] = doblezYTorsion(por(H, traspuesta(V)), unidad(restar(W, E)));
    this.fijar("lowerarm01." + L, por(parte(tw, .22), V)); this.fijar("lowerarm02." + L, por(parte(tw, .72), V)); this.fijar("wrist." + L, H);
    return Math.max(0, largo - l);
  }

  /** Pierna hasta el tobillo; `punta` es hacia dónde mira el pie. */
  pierna(L: string, tobillo: Vector, rodilla: Vector, punta: Vector) {
    const [A0, K0, T0] = ["upperleg01.", "lowerleg01.", "foot."].map(k => this.cabeza0(k + L)), S = this.en("upperleg01." + L);
    const a = Math.hypot(...restar(K0, A0)), b = Math.hypot(...restar(T0, K0)), d = restar(tobillo, S), l = Math.min(Math.hypot(...d), .9995 * (a + b)), u = unidad(d);
    const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), q = unidad(restar(rodilla, escalar(u, producto(rodilla, u))));
    const K = sumar(S, sumar(escalar(u, x), escalar(q, h))), T = sumar(S, escalar(u, l)), frente: Vector = [0, -1, 0];
    const U = lleva(restar(K0, A0), frente, restar(K, S), q), V = lleva(restar(T0, K0), frente, restar(T, K), q), pelvis = this.de("pelvis." + L);
    const [du, tu] = doblezYTorsion(por(U, traspuesta(pelvis)), aplicar(pelvis, restar(K0, A0)));
    this.fijar("upperleg01." + L, por(por(du, parte(tu, .5)), pelvis)); this.fijar("upperleg02." + L, U); this.fijar("lowerleg01." + L, V);
    const f0 = restar(this.cola0("foot." + L), T0), F = lleva([f0[0], f0[1], 0], [0, 0, 1], [punta[0], punta[1], 0], [0, 0, 1]);
    const [, tw] = doblezYTorsion(por(F, traspuesta(V)), restar(T, K));
    this.fijar("lowerleg02." + L, por(parte(tw, .5), V)); this.fijar("foot." + L, F);
  }

  /** Dobla un dedo. El pulgar se cierra en diagonal hacia la palma. */
  dedo(L: string, i: number, flexion: readonly number[], abre = 0, rueda = 0) {
    const m = this.mano0(L), n = `finger${i}-`, padre = this.huesos[this.i(n + "1." + L)][1];
    const d = unidad(restar(this.cola0(n + "1." + L), this.cabeza0(n + "1." + L))), lado = unidad(cruz(m.palma, m.dedos));
    const eje = i > 1 ? cruz(d, m.palma) : cruz(d, unidad(sumar(escalar(m.palma, .55), escalar(lado, -.85 * (Math.sign(producto(lado, d)) || 1)))));
    let g = por(por(this.giro[padre], girar(m.palma, abre * grados)), girar(d, rueda * grados));
    for (let k = 0; k < 3; k++) { g = por(g, girar(eje, flexion[k] * grados)); this.fijar(n + (k + 1) + "." + L, g); }
  }
  /** Centro de cada yema en reposo, medido en la piel: el hueso no pasa por el centro del dedo. */
  pulpas?: ReadonlyMap<string, { centro: Vector; grueso: number }>;
  yema(L: string, i: number): Vector { const n = `finger${i}-3.${L}`, c = this.pulpas?.get(n)?.centro; return c ? sumar(this.en(n), aplicar(this.de(n), restar(c, this.cabeza0(n)))) : this.yemaDelHueso(L, i); }
  private yemaDelHueso(L: string, i: number): Vector { const k = `finger${i}-3.${L}`, p = this.en(k); return sumar(p, escalar(restar(this.cola(k), p), i === 1 ? .82 : .86)); }

  /** Lleva la yema a un punto con el gesto más parecido al inicial. Devuelve la distancia que quedó. */
  tocar(L: string, i: number, meta: Vector, inicial: readonly number[]): number {
    const lim = i === 1 ? [[-45, 60], [-15, 65], [-15, 75], [-45, 45], [-60, 60]] : [[-28, 92], [0, 108], [0, 72], [-20, 20]];
    const x = lim.map((_, k) => inicial[k] ?? 0), origen = x.slice(), paso = x.map(() => 16);
    const costo = (y: number[]) => {
      this.dedo(L, i, y, y[3], y[4] ?? 0);
      return Math.hypot(...restar(this.yema(L, i), meta)) * 1000 + y.reduce((s, v, k) => s + (v - origen[k]) ** 2 * .0009, 0);
    };
    let c = costo(x);
    for (let vuelta = 0; vuelta < 60 && paso[0] > .5; vuelta++) {
      let mejora = false;
      for (let k = 0; k < x.length; k++) for (const signo of [1, -1]) {
        const y = x.slice();
        y[k] = Math.max(lim[k][0], Math.min(lim[k][1], y[k] + signo * paso[k]));
        const nuevo = costo(y);
        if (nuevo < c - 1e-6) { x[k] = y[k]; c = nuevo; mejora = true; break; }
      }
      if (!mejora) for (let k = 0; k < paso.length; k++) paso[k] /= 2;
    }
    costo(x);
    return Math.hypot(...restar(this.yema(L, i), meta));
  }
}
