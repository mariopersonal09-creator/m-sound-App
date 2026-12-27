import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { aplicar, girar, por, QUIETO, type Esqueleto, type Giro } from "./stage-plot-esqueleto.ts";
import type { Parte, Persona } from "./stage-plot-personas.ts";

/** Hombro, codo y muñeca del modelo del violinista, en metros y para 1,75 m. */
const REPOSO: Record<"L" | "R", readonly [Vector, Vector, Vector]> = {
  L: [[.151, .020, 1.421], [.251, -.060, 1.191], [.361, -.165, 1.341]],
  R: [[-.189, -.050, 1.421], [-.209, -.230, 1.236], [-.079, -.350, 1.218]],
};
const LADOS = ["L", "R"] as const;
/** Brazo corto y mano a su escala, como pide la guía para los músicos hechos desde una referencia. */
export const BRAZO_VIOLINISTA = .25, ANTEBRAZO_VIOLINISTA = { hombre: .20, mujer: .21 }, MANO_VIOLINISTA = .80;
const largo = (v: Vector) => Math.hypot(...v), suave = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const giroMinimo = (a: Vector, b: Vector): Giro => { const v = cruz(a, b), s = largo(v); return s < 1e-6 ? QUIETO : girar(unidad(v), Math.atan2(s, producto(a, b))); };

export interface BrazoDoblado { hombro: Vector; codo: Vector; muneca: Vector; falta: number }
/** Codo de un brazo de largo fijo, lo más cerca posible del codo del modelo: el hueso nunca se estira. */
export function doblarBrazo(L: "L" | "R", muneca: Vector, antebrazo: number): BrazoDoblado {
  const [hombro, codo0] = REPOSO[L], d = restar(muneca, hombro), D = largo(d), u = escalar(d, 1 / D), a = BRAZO_VIOLINISTA, b = antebrazo;
  const x = Math.min(a, Math.max(-a, (a * a - b * b + D * D) / (2 * D))), alto = Math.sqrt(Math.max(0, a * a - x * x)), hacia = restar(codo0, hombro);
  const lado = unidad(restar(hacia, escalar(u, producto(hacia, u)))), codo = sumar(hombro, sumar(escalar(u, x), escalar(lado, alto)));
  return { hombro, codo, muneca, falta: Math.max(0, D - a - b) };
}
/** Lleva las mangas del modelo a los brazos ya doblados; el resto del saco no se mueve. */
export function doblarMangas(q: Parte, brazos: Record<"L" | "R", BrazoDoblado>): Float32Array {
  const v = q.v.slice();
  LADOS.forEach((L, h) => {
    const [S, E, W] = REPOSO[L], { codo, muneca } = brazos[L], u0 = unidad(restar(E, S)), f0 = unidad(restar(W, E)), u1 = unidad(restar(codo, S)), f1 = unidad(restar(muneca, codo));
    const Gu = giroMinimo(u0, u1), Gf = por(giroMinimo(aplicar(Gu, f0), f1), Gu), ku = largo(restar(codo, S)) / largo(restar(E, S)), LF = largo(restar(W, E)), kf = largo(restar(muneca, codo)) / LF;
    for (let i = 0; i < q.n; i++) {
      const a = q.pesos[i * 4 + h * 2] / 255, b = q.pesos[i * 4 + h * 2 + 1] / 255;
      if (a <= 0) continue;
      const p: Vector = [q.v[i * 3], q.v[i * 3 + 1], q.v[i * 3 + 2]], pu = restar(p, S), su = producto(pu, u0), pf = restar(p, E), sf = producto(pf, f0);
      const enBrazo = sumar(S, aplicar(Gu, sumar(pu, escalar(u0, su * (ku - 1)))));
      // El puño ciñe la muñeca: la manga se angosta hacia la mano.
      const r = restar(pf, escalar(f0, sf)), ciñe = 1 - .40 * suave(sf / LF * 1.05 - .05), enAnte = sumar(codo, aplicar(Gf, sumar(escalar(r, ciñe), escalar(f0, sf * kf))));
      for (let c = 0; c < 3; c++) v[i * 3 + c] = p[c] * (1 - a) + enBrazo[c] * Math.max(0, a - b) + enAnte[c] * Math.min(a, b);
    }
  });
  return v;
}

/** Mano encogida hacia sus yemas, que no se sueltan del instrumento. */
export function encogerMano(e: Esqueleto, L: "L" | "R"): { encoger: (x: Vector) => Vector; muneca: Vector } {
  const y = [2, 3, 4].map(k => e.yema(L, k)), centro = escalar(y.reduce(sumar), 1 / 3), encoger = (x: Vector): Vector => sumar(centro, escalar(restar(x, centro), MANO_VIOLINISTA));
  return { encoger, muneca: encoger(e.en("wrist." + L)) };
}
/** Manos y muñecas de la persona modelada, a la escala del brazo y entrando rectas en la manga. */
export function manosDelViolinista(cuerpo: Parte, v: Float32Array, e: Esqueleto, p: Persona, brazos: Record<"L" | "R", BrazoDoblado>): (i: number) => boolean {
  const dentro = new Uint8Array(cuerpo.n);
  for (const L of LADOS) {
    const { encoger, muneca: W } = encogerMano(e, L), atras = unidad(restar(brazos[L].codo, W)), C = encoger(e.en("lowerarm01." + L)), u = unidad(restar(C, W)), G = giroMinimo(u, atras);
    const mano = new Set<number>(), ante = new Set<number>(), vuelve = new Map<number, Vector>();
    p.huesos.forEach(([n], i) => {
      const m = /^finger(\d)-(\d)\.(.)$/.exec(n);
      if (m && m[3] === L) { const y = e.yema(L, +m[1]); vuelve.set(i, escalar(restar(y, encoger(y)), +m[2] / 3)); }
      if (n.endsWith("." + L)) { if (/^(wrist|finger|metacarpal)/.test(n)) mano.add(i); else if (/^lowerarm/.test(n)) ante.add(i); }
    });
    for (let i = 0; i < cuerpo.n; i++) {
      const h = cuerpo.huesos[i * 4], esMano = mano.has(h);
      if (!esMano && !ante.has(h)) continue;
      let x = encoger([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]);
      for (let k = 0; k < 4; k++) { const d = vuelve.get(cuerpo.huesos[i * 4 + k]), w = cuerpo.pesos[i * 4 + k] / 255; if (d) x = sumar(x, escalar(d, w)); }
      const r = restar(x, W), s = producto(r, u);
      // Detrás de la muñeca la piel gira hasta seguir la manga.
      if (s > 0) { const k = suave(s / .025), g = aplicar(G, r); x = sumar(W, sumar(escalar(r, 1 - k), escalar(g, k))); }
      if (esMano || s < .085) dentro[i] = 1;
      for (let c = 0; c < 3; c++) v[i * 3 + c] = x[c];
    }
  }
  return i => !!dentro[i];
}

/** Falda con vuelo que sale por debajo del saco. */
function falda(q: Parte): Parte {
  const n = 96, filas = 26, v: number[] = [], tri: number[] = [];
  for (let f = 0; f <= filas; f++) for (let k = 0; k < n; k++) {
    const t = f / filas, g = k / n * 2 * Math.PI, pliegue = 1 + .055 * t * Math.cos(g * 11 + Math.sin(g * 3)) + .02 * t * Math.cos(g * 5);
    v.push(-.012 * t + Math.cos(g) * (.128 + .107 * t ** .8) * pliegue, -.045 + Math.sin(g) * (.100 + .100 * t ** .8) * pliegue, 1.10 - .60 * t);
    if (f < filas) { const a = f * n + k, b = f * n + (k + 1) % n; tri.push(a, a + n, b, b, a + n, b + n); }
  }
  const total = v.length / 3;
  return { ...q, nombre: "falda", n: total, v: Float32Array.from(v), s: total, origen: Uint16Array.from({ length: total }, (_, i) => i), uv: new Uint16Array(total * 2), tri: Uint16Array.from(tri), tapa: new Map() };
}
/** El hombre comparte la postura: cintura más recta, cadera más angosta y sin busto. */
function talleHombre(q: Parte): Parte {
  const v = q.v.slice(), campana = (x: number, c: number, a: number) => Math.exp(-(((x - c) / a) ** 2));
  for (let i = 0; i < v.length; i += 3) {
    const z = v[i + 2], manga = q.nombre === "saco" ? Math.max(q.pesos[i / 3 * 4], q.pesos[i / 3 * 4 + 2]) / 255 : 0;
    const k = (.075 * campana(z, 1.10, .11) - .035 * campana(z, .90, .08)) * (1 - manga);
    v[i] += v[i] * k; v[i + 1] += (v[i + 1] + .045) * k * .7;
    // El pecho mira unos 50° a la izquierda.
    const f = v[i] * .78 - (v[i + 1] + .045) * .62;
    if (f > .06) { const baja = .014 * campana(z, 1.31, .07) * suave((f - .06) / .05) * (1 - manga); v[i] -= baja * .78; v[i + 1] += baja * .62; }
  }
  return { ...q, v };
}
const variantes = new WeakMap<Map<string, Parte>, Partial<Record<"hombre" | "mujer", Map<string, Parte>>>>();
/** Partes del violinista con la silueta elegida; se preparan una sola vez. */
export function cuerpoViolinista(base: Map<string, Parte>, mujer: boolean, piernas: (q: Parte) => Parte): Map<string, Parte> {
  const cual = mujer ? "mujer" : "hombre", hechas = variantes.get(base) ?? {};
  variantes.set(base, hechas);
  return hechas[cual] ??= mujer ? new Map([...base, ["falda", falda(base.get("pantalon")!)], ["pierna", piernas(base.get("pantalon")!)]]) : new Map([...base].map(([n, q]) => [n, talleHombre(q)]));
}
