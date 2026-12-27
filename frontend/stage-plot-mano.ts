import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { ARISTAS, CARAS, DEDOS, MALLA, PUNTOS } from "./stage-plot-mano-datos.ts";

// Mano dibujada: una malla real de 20 cm con quince articulaciones. Las yemas llegan a los mismos
// puntos de contacto que calcula la pose; el largo de cada falange no cambia nunca. Solo dibujo:
// las piezas sencillas siguen midiendo apoyos, choques y huellas.

type Giro = [number, number, number, number];
export type GestoMano = "teclas" | "parche" | "botones" | "mastil" | "puente" | "voz" | "agarre" | "cajon" | "pistones" | "tubo" | "vara" | "digitos";
interface Dedo { huesos: Vector[]; eje: Vector; bisagra: Vector; dorso: Vector; h: [number, number]; d: [Vector, Vector] }
interface Datos { v: Vector[]; caras: number[][]; finas: number[][]; pesos: Float32Array[]; luz: Float32Array; unas: Vector[][] }
export interface FlexionDedo { media: number; ultima: number; base: Giro; falta: number; sube: number; abre: number }
export interface ManoResuelta {
  gesto: GestoMano; dedos: FlexionDedo[]; muneca: Vector; codo: Vector; giroMuneca: Giro; talla: number;
  /** Del reposo a la escena. */
  poner: (p: Vector) => Vector; espejo: boolean; extension: number; desvio: number; costo: number;
}

const largo = (v: Vector) => Math.hypot(v[0], v[1], v[2]);
const suave = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const girar = (q: Giro, v: Vector): Vector => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const deEje = (e: Vector, a: number): Giro => { const s = Math.sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; };
const por = (a: Giro, b: Giro): Giro => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const parte = (q: Giro, t: number): Giro => {
  if (t >= 1) return q;
  const s = Math.hypot(q[0], q[1], q[2]);
  if (s < 1e-9) return [0, 0, 0, 1];
  let a = 2 * Math.atan2(s, q[3]); if (a > Math.PI) a -= 2 * Math.PI;
  const k = Math.sin(a * t / 2) / s; return [q[0] * k, q[1] * k, q[2] * k, Math.cos(a * t / 2)];
};
const entre = (a: Vector, b: Vector): Giro => {
  const c = cruz(a, b), w = 1 + producto(a, b);
  if (w < 1e-6) return deEje(unidad(cruz(a, Math.abs(a[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), Math.PI);
  const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l];
};
const anguloDe = (q: Giro) => 2 * Math.atan2(Math.hypot(q[0], q[1], q[2]), Math.abs(q[3]));

const dedos: Dedo[] = DEDOS.map((d, i) => {
  const h = d.huesos.map(p => [...p] as unknown as Vector), dorso = [...d.dorso] as unknown as Vector, eje = unidad(restar(h[3], h[0]));
  const tramos = [1, 2, 3].map(k => unidad(restar(h[k], h[k - 1])));
  return { huesos: h, eje, dorso, bisagra: unidad(cruz(eje, escalar(dorso, -1))), h: i === 4 ? [.013, .010] : i === 3 ? [.0080, .0065] : [.0095, .0080],
    d: [unidad(sumar(tramos[0], tramos[1])), unidad(sumar(tramos[1], tramos[2]))] };
});
const MUNECA: Vector = [0, .001, -.002], NUDILLOS = escalar(dedos.slice(0, 4).map(d => d.huesos[0]).reduce(sumar), .25);
/** Eje del antebrazo en reposo y altura donde la malla de la mano se une al antebrazo. */
const ANTE: Vector = unidad([-.003, .006, -.078]);
export const CORTE = .058;
/** Piel de la palma, bajo los nudillos: donde descansa un mango. */
const PALMA: Vector = [.005, .0132, -.0876];

let datos: Datos | undefined;
export function mallaMano(): Datos {
  if (datos) return datos;
  const bytes = atob(MALLA); let i = 0;
  const lee = () => { let x = 0, k = 1; for (;;) { const b = bytes.charCodeAt(i++); x += (b & 127) * k; if (b < 128) return x % 2 ? -(x + 1) / 2 : x / 2; k *= 128; } };
  const caras: number[][] = [], aristas = new Map<number, number>(), pares: [number, number][] = [], n = PUNTOS + ARISTAS + CARAS;
  let previo = 0;
  for (let c = 0; c < CARAS; c++) { const q: number[] = [], lados = 4 + lee(); for (let k = 0; k < lados; k++) q.push(previo += lee()); caras.push(q); }
  const lado = (a: number, b: number) => Math.min(a, b) * PUNTOS + Math.max(a, b);
  for (const q of caras) for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length], c = lado(a, b); if (!aristas.has(c)) { aristas.set(c, pares.length); pares.push([Math.min(a, b), Math.max(a, b)]); } }
  const x: Vector[] = []; let p: Vector = [0, 0, 0];
  for (let j = 0; j < PUNTOS; j++) x.push(p = [p[0] + lee(), p[1] + lee(), p[2] + lee()]);
  for (const [a, b] of pares) x.push([0, 1, 2].map(k => Math.floor((x[a][k] + x[b][k]) / 2) + lee()) as unknown as Vector);
  for (const q of caras) x.push([0, 1, 2].map(k => Math.floor(q.reduce((s, j) => s + x[j][k], 0) / q.length) + lee()) as unknown as Vector);
  const tramos = (m: number) => { const s = new Float32Array(n); for (let j = 0; j < n;) { const c = lee(), b = lee(); s.fill(b / m, j, j + c); j += c; } return s; };
  const pesos = dedos.map(() => tramos(200)), luz = new Float32Array(n); previo = 0;
  for (let j = 0; j < n; j++) luz[j] = (previo += lee()) / 40;
  const unas = dedos.map(() => { let g: Vector = [0, 0, 0]; return Array.from({ length: 99 }, () => escalar(g = [g[0] + lee(), g[1] + lee(), g[2] + lee()], 1e-5)); }), finas: number[][] = [];
  caras.forEach((q, c) => { const m = q.map((a, k) => PUNTOS + aristas.get(lado(a, q[(k + 1) % q.length]))!); q.forEach((a, k) => finas.push([a, m[k], PUNTOS + ARISTAS + c, m[(k + q.length - 1) % q.length]])); });
  return datos = { v: x.map(v => escalar(v, 1e-5)), caras, finas, pesos, luz, unas };
}

/** Posición de la yema con las dos falanges flexionadas, antes de mover el nudillo. */
function yemaFlexionada(d: Dedo, media: number, ultima: number): Vector {
  const [, m, u, y] = d.huesos, a = sumar(u, girar(deEje(d.bisagra, ultima), restar(y, u)));
  return sumar(m, girar(deEje(d.bisagra, media), restar(a, m)));
}

const LIMITES = { dedo: [-.22, 1.95], pulgar: [-.30, 1.05] } as const;
/** Flexión de la última articulación según la media: van juntas, como en la mano real. */
const acompana = (media: number, pulgar: boolean) => pulgar ? media * .95 : media > 0 ? media * .60 : media * .5;

function resolverDedo(d: Dedo, meta: Vector, pulgar: boolean, una?: Vector): FlexionDedo {
  const base = d.huesos[0], v = restar(meta, base), c = largo(v), [min, max] = LIMITES[pulgar ? "pulgar" : "dedo"];
  const alcance = (t: number) => largo(restar(yemaFlexionada(d, t, acompana(t, pulgar)), base));
  let a: number = min, b: number = max;
  if (c >= alcance(a)) b = a; else if (c <= alcance(b)) a = b;
  else for (let k = 0; k < 15; k++) { const m = (a + b) / 2; if (alcance(m) > c) a = m; else b = m; }
  const media = (a + b) / 2, ultima = acompana(media, pulgar), k = restar(yemaFlexionada(d, media, ultima), base), falta = c - largo(k);
  if (pulgar) {
    const t = unidad(v), q = entre(unidad(k), t); let rueda = 0;
    if (una) {
      // La uña del pulgar queda hacia fuera del agarre, sin torcer la base más de lo que gira de verdad.
      const actual = girar(q, girar(deEje(d.bisagra, media + ultima), d.dorso)), p = (x: Vector) => restar(x, escalar(t, producto(x, t))), x = p(actual), y = p(una);
      if (largo(x) > .05 && largo(y) > .05) rueda = Math.atan2(producto(cruz(x, y), t), producto(x, y));
    }
    const total = por(deEje(t, Math.max(-.75, Math.min(.75, rueda * .8))), q);
    return { media, ultima, base: total, falta, sube: anguloDe(total), abre: rueda };
  }
  // Nudillo: primero abre hacia un lado y después flexiona, como una silla de montar.
  const e = d.bisagra, f = restar(d.eje, escalar(e, producto(d.eje, e))), adelante = unidad(f), palma = cruz(e, adelante);
  const ka = producto(k, e), kf = producto(k, adelante), kp = producto(k, palma), escala = largo(k) / (c || 1), va = producto(v, e) * escala, vf = producto(v, adelante), vp = producto(v, palma);
  const r = Math.hypot(ka, kf) || 1e-9, final = Math.asin(Math.max(-1, Math.min(1, va / r))), abre = final - Math.atan2(ka, kf);
  let sube = Math.atan2(vp, vf) - Math.atan2(kp, r * Math.cos(final)); if (sube < -Math.PI / 2) sube += 2 * Math.PI;
  return { media, ultima, base: por(deEje(e, sube), deEje(palma, -abre)), falta, sube, abre };
}

/** Descenso sin derivadas (Nelder y Mead) para las seis medidas que ubican la palma. */
function ajustar(f: (p: number[]) => number, pasos: number[], vueltas: number, inicio = pasos.map(() => 0)): number[] {
  const n = pasos.length, s = [inicio, ...pasos.map((x, i) => inicio.map((y, j) => i === j ? y + x : y))].map(p => ({ p, c: f(p) }));
  for (let k = 0; k < vueltas; k++) {
    s.sort((a, b) => a.c - b.c);
    const peor = s[n], centro = pasos.map((_, j) => s.slice(0, n).reduce((t, x) => t + x.p[j], 0) / n), en = (t: number) => { const p = centro.map((x, j) => x + (peor.p[j] - x) * t); return { p, c: f(p) }; };
    const r = en(-1);
    if (r.c < s[0].c) { const e = en(-2); s[n] = e.c < r.c ? e : r; }
    else if (r.c < s[n - 1].c) s[n] = r;
    else { const c = en(r.c < peor.c ? -.5 : .5); if (c.c < Math.min(r.c, peor.c)) s[n] = c; else for (let i = 1; i <= n; i++) { const p = s[i].p.map((x, j) => (x + s[0].p[j]) / 2); s[i] = { p, c: f(p) }; } }
  }
  return s.sort((a, b) => a.c - b.c)[0].p;
}

/** Flexión cómoda de la articulación media y cuánto importa, por gesto. */
const COMODA: Record<GestoMano, [number, number]> = { teclas: [.62, .5], parche: [.22, .8], cajon: [.18, .8], pistones: [.75, .35], botones: [.70, .3], mastil: [.85, .2], puente: [.70, .3],
  voz: [.55, .5], agarre: [.95, .3], tubo: [1.35, .1], vara: [1.35, .1], digitos: [.80, .25] };

const aro = (p: Pieza, k: number) => { const n = p.anilloSuave!; return p.vertices.slice(k * n, k * n + n); };
const media = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length);

export function resolverMano(palma: Pieza, yemas: Pieza[], hombro: Vector, codo: Vector, humero: number, antebrazo: number, talla: number): ManoResuelta {
  const gesto = (palma.gestoMano ?? "agarre") as GestoMano, a3 = aro(palma, 3), mano = media(a3), ancho = unidad(restar(a3[0], mano));
  let eje = unidad(cruz(ancho, restar(a3[2], mano))); if (producto(eje, restar(media(aro(palma, 4)), mano)) < 0) eje = escalar(eje, -1);
  const normal = cruz(eje, ancho), base = yemas.slice(0, 4).map(p => media(aro(p, 0))), pulgar = producto(restar(base[0], base[3]), ancho) > 0 ? 1 : -1;
  const X = escalar(ancho, pulgar), Y = normal, Z = escalar(eje, -1), espejo = pulgar > 0;
  const puntas = yemas.map(p => media(aro(p, p.vertices.length / p.anilloSuave! - 1))), origen = media(base), libre = gesto === "voz";
  const pul = yemas[4], una5 = unidad(restar(aro(pul, 5)[2], media(aro(pul, 5))));
  const [comoda, rigor] = COMODA[gesto], mango = gesto === "tubo" || gesto === "vara", plana = gesto === "teclas" || gesto === "parche" || gesto === "cajon";
  if (mango) {
    // El pulgar se tiende a lo largo del mango, frente al índice, en vez de encogerse.
    const x = producto(restar(puntas[4], mano), ancho) * pulgar / talla, deseado = gesto === "vara" ? .046 : .036;
    puntas[4] = sumar(puntas[4], escalar(ancho, pulgar * Math.max(0, deseado - x) * talla));
  }
  const marco = (p: number[]) => {
    const q = por(por(deEje([1, 0, 0], p[0]), deEje([0, 1, 0], p[1])), deEje([0, 0, 1], p[2])), inv: Giro = [-q[0], -q[1], -q[2], q[3]];
    const c = sumar(origen, escalar(sumar(sumar(escalar(X, p[3]), escalar(Y, p[4])), escalar(Z, p[5])), talla));
    const dir = (v: Vector): Vector => { const g = girar(q, v); return sumar(sumar(escalar(X, g[0]), escalar(Y, g[1])), escalar(Z, g[2])); };
    const aReposo = (v: Vector): Vector => girar(inv, [producto(v, X), producto(v, Y), producto(v, Z)]);
    return { poner: (v: Vector) => sumar(c, escalar(dir(restar(v, NUDILLOS)), talla)), quitar: (v: Vector) => sumar(NUDILLOS, escalar(aReposo(restar(v, c)), 1 / talla)), aReposo };
  };
  const brazo = (muneca: Vector) => {
    const v = restar(muneca, hombro), d = largo(v), u = escalar(v, 1 / d), D = Math.min(d, (humero + antebrazo) * .998), x = (humero ** 2 - antebrazo ** 2 + D * D) / (2 * D);
    const r = restar(codo, hombro), fuera = restar(r, escalar(u, producto(r, u))), h = Math.sqrt(Math.max(0, humero ** 2 - x * x));
    return { codo: sumar(hombro, sumar(escalar(u, x), escalar(largo(fuera) > 1e-6 ? unidad(fuera) : [0, 0, -1], h))), falta: d - D };
  };
  const evaluar = (p: number[]) => {
    const m = marco(p), muneca = m.poner(MUNECA), b = brazo(muneca), f = m.aReposo(unidad(restar(muneca, b.codo)));
    const extension = Math.atan2(f[1], -f[2]), desvio = Math.asin(Math.max(-1, Math.min(1, f[0])));
    const flex = libre ? [] : dedos.map((d, i) => resolverDedo(d, m.quitar(puntas[i]), i === 4, i === 4 ? m.aReposo(una5) : undefined));
    return { m, muneca, b, f, extension, desvio, flex };
  };
  const costo = (p: number[]) => {
    const { m, b, extension, desvio, flex } = evaluar(p); let c = 0;
    flex.forEach((x, i) => {
      c += (x.falta / .0012) ** 2;
      if (i < 4) c += rigor * (x.media - comoda) ** 2 + 4 * Math.max(0, x.sube - 1.45, -.45 - x.sube) ** 2 + .15 * x.sube ** 2 * (mango ? 0 : 1) + .8 * x.abre ** 2 + 12 * Math.max(0, Math.abs(x.abre) - .35) ** 2;
      else c += .5 * x.sube ** 2 + 6 * Math.max(0, x.sube - .9) ** 2 + .15 * x.abre ** 2 + .4 * (x.media - .15) ** 2;
    });
    c += (Math.max(0, b.falta) / .003) ** 2 + (largo(restar(b.codo, codo)) / (.07 * talla)) ** 2 * .25;
    c += .5 * extension ** 2 + 14 * Math.max(0, extension - .75, -.75 - extension) ** 2 + 1.2 * desvio ** 2 + 14 * Math.max(0, Math.abs(desvio) - .35) ** 2;
    c += .25 * (p[0] ** 2 + p[1] ** 2 + p[2] ** 2) + (p[3] / .02) ** 2 * .3;
    if (mango) {
      // El mango descansa en la piel de la palma, bajo los nudillos.
      const q = m.poner(PALMA), d = restar(q, sumar(mano, escalar(normal, .0172 * talla)));
      c += (producto(d, normal) / (.0025 * talla)) ** 2 + (producto(d, eje) / (.008 * talla)) ** 2;
    } else if (plana) {
      // Palma y nudillos quedan por encima de la superficie que tocan las yemas.
      const plano = Math.min(...puntas.slice(0, 4).map(v => producto(v, escalar(normal, -1)))), alto = (v: Vector) => (producto(m.poner(v), escalar(normal, -1)) - plano) / talla;
      c += (Math.max(0, .010 - alto(PALMA)) / .003) ** 2 + (Math.max(0, .012 - alto([0, .022, -.02])) / .004) ** 2;
    } else c += (p[4] / .02) ** 2 * .3;
    return c;
  };
  const pasos = [.25, .15, .15, .012, .010, .022];
  let p = ajustar(costo, pasos, 170); p = ajustar(costo, pasos.map(x => -x * .5), 130, p);
  const r = evaluar(p);
  const flexion = libre ? dedos.map((d, i): FlexionDedo => {
    // Mano suelta: los dedos se recogen un poco más hacia el meñique.
    const m = i === 4 ? .22 : .30 + .10 * i, s = i === 4 ? .22 : .16 + .07 * i;
    return { media: m, ultima: acompana(m, i === 4), base: i === 4 ? por(deEje(unidad([-.3, .2, -1]), .35), deEje(d.bisagra, s)) : por(deEje(d.bisagra, s), deEje(cruz(d.bisagra, d.eje), [.10, .02, -.06, -.16][i])), falta: 0, sube: s, abre: 0 };
  }) : r.flex;
  return { gesto, dedos: flexion, muneca: r.muneca, codo: r.b.codo, giroMuneca: entre(ANTE, r.f), talla, poner: r.m.poner, espejo, extension: r.extension, desvio: r.desvio, costo: costo(p) };
}

/** Hacia dónde miran la palma y el pulgar a la altura de la muñeca, ya con el giro del antebrazo. */
export function ladosMuneca(r: ManoResuelta) {
  const o = r.poner(MUNECA), en = (v: Vector) => unidad(restar(r.poner(sumar(MUNECA, girar(r.giroMuneca, v))), o));
  return { palma: en([0, .1, 0]), pulgar: en([.1, 0, 0]) };
}

/** Piel entre el pulgar y la palma: puntos que se relajan, cuánto, y sus vecinos. */
const membranas = new Map<boolean, { i: number; w: number; l: number[] }[]>();
function membrana(fina: boolean) {
  let m = membranas.get(fina); if (m) return m;
  const { caras, finas, pesos } = mallaMano(), l = new Map<number, Set<number>>();
  for (const q of fina ? finas : caras) q.forEach((a, k) => { const b = q[(k + 1) % q.length]; for (const [x, y] of [[a, b], [b, a]]) { if (!l.has(x)) l.set(x, new Set()); l.get(x)!.add(y); } });
  // Parte de donde el peso cambia y se apaga unos 15 mm alrededor, para que el borde no quede en pico.
  let zona = new Map([...l.keys()].map(i => { const w = pesos[4][i]; return [i, suave(w / .10) * suave((1 - w) / .10)]; }));
  for (let k = 0; k < (fina ? 6 : 3); k++) { const antes = zona; zona = new Map([...l].map(([i, s]) => [i, pesos[4][i] > .01 ? Math.max(antes.get(i)!, ...[...s].map(j => antes.get(j)! * (fina ? .90 : .80))) : 0])); }
  m = [...l].map(([i, s]) => ({ i, w: suave(zona.get(i)!), l: [...s] })).filter(x => x.w > .01);
  membranas.set(fina, m); return m;
}

/** Deforma la malla de reposo. `fina` usa los dos niveles; sin ella, solo los 831 puntos base. */
export function posarMano(r: ManoResuelta, fina: boolean): Vector[] {
  const { v, pesos } = mallaMano(), n = fina ? v.length : PUNTOS, sal: Vector[] = [];
  const giros = r.dedos.map((f, i) => ({ f, d: dedos[i] }));
  for (let j = 0; j < n; j++) {
    const o = v[j]; let p = o;
    for (let i = 0; i < 5; i++) {
      const w = pesos[i][j]; if (!w) continue;
      const { f, d } = giros[i], [b, m, u] = d.huesos, t3 = suave((producto(restar(o, u), d.d[1]) / d.h[1] + 1) / 2), t2 = suave((producto(restar(o, m), d.d[0]) / d.h[0] + 1) / 2);
      let q = o;
      const suyo = suave((w - .25) / .70); // la membrana entre dedos sigue la falange poco a poco
      if (t3 && suyo) q = sumar(u, girar(deEje(d.bisagra, f.ultima * t3 * suyo), restar(q, u)));
      if (t2 && suyo) q = sumar(m, girar(deEje(d.bisagra, f.media * t2 * suyo), restar(q, m)));
      q = sumar(b, girar(parte(f.base, w), restar(q, b)));
      p = sumar(p, restar(q, o));
    }
    sal.push(p);
  }
  // Con el pulgar muy cerrado la piel de su base se arruga sobre sí misma: ahí se tiende entre sus vecinos.
  const cierra = suave((anguloDe(r.dedos[4].base) - .12) / .45);
  if (cierra) for (let vuelta = 0; vuelta < (fina ? 26 : 9); vuelta++) {
    const antes = sal.slice();
    for (const { i, w, l } of membrana(fina)) { let x = 0, y = 0, z = 0; for (const j of l) { const q = antes[j]; x += q[0]; y += q[1]; z += q[2]; } const k = .7 * w * cierra, n = l.length, q = antes[i]; sal[i] = [q[0] + (x / n - q[0]) * k, q[1] + (y / n - q[1]) * k, q[2] + (z / n - q[2]) * k]; }
  }
  return sal.map((p, j) => {
    const z = v[j][2], s = suave((z + .024) / .068), fino = 1 - .09 * Math.exp(-(((z - .012) / .024) ** 2));
    if (fino < .999) p = [p[0] * fino, MUNECA[1] + (p[1] - MUNECA[1]) * fino, p[2]];
    return r.poner(s ? sumar(MUNECA, girar(parte(r.giroMuneca, s), restar(p, MUNECA))) : p);
  });
}

/** Aro ordenado donde la mano se une al antebrazo, y caras que quedan. */
const cortes = new Map<boolean, { caras: number[][]; borde: number[] }>();
export function corteMano(fina: boolean) {
  let c = cortes.get(fina); if (c) return c;
  const { v, caras: gruesas, finas } = mallaMano(), caras = (fina ? finas : gruesas).filter(q => q.some(i => v[i][2] < CORTE)), sigue = new Map<number, number>(), usadas = new Set<string>();
  for (const q of caras) q.forEach((a, k) => usadas.add(a + "," + q[(k + 1) % q.length]));
  for (const q of caras) q.forEach((a, k) => { const b = q[(k + 1) % q.length]; if (!usadas.has(b + "," + a)) sigue.set(a, b); });
  const borde: number[] = []; let i = [...sigue.keys()][0];
  while (i !== undefined && borde.length <= sigue.size && !(borde.length && i === borde[0])) { borde.push(i); i = sigue.get(i)!; }
  cortes.set(fina, c = { caras, borde }); return c;
}

/** Color de cada punto: sombra suave entre los dedos, nudillos y yemas más cálidos, palma clara y uñas. */
export function colorMano(piel: readonly number[], fina: boolean): number[][] {
  const { v, luz, pesos } = mallaMano(), n = fina ? v.length : PUNTOS, claro = (piel[0] * .3 + piel[1] * .59 + piel[2] * .11) / 255;
  return Array.from({ length: n }, (_, j) => {
    const p = v[j], s = .74 + .28 * luz[j]; let calido = 0;
    dedos.forEach((d, i) => {
      if (pesos[i][j] < .3) return;
      const cerca = (q: Vector, r: number) => Math.exp(-((largo(restar(p, q)) / r) ** 2));
      calido = Math.max(calido, .8 * cerca(d.huesos[3], .011), .55 * cerca(sumar(d.huesos[1], escalar(d.dorso, .008)), .009), .5 * cerca(sumar(d.huesos[0], escalar(d.dorso, .013)), .011));
    });
    const palma = suave((p[1] - .004) / .012) * suave((-p[2] - .005) / .03) * (1 - claro) * .55;
    const tono = [1 + .02 * calido, 1 - .085 * calido, 1 - .075 * calido];
    return piel.map((c, k) => (c + ([226, 172, 146][k] - c) * palma) * tono[k] * (s + (1 - s) * [.22, .06, 0][k]));
  });
}

/** Las cinco uñas ya posadas, en cuadrículas de 9 × 11 desde la cutícula hasta el borde libre. */
export function unasMano(r: ManoResuelta, piel: readonly number[]) {
  const claro = (piel[0] * .3 + piel[1] * .59 + piel[2] * .11) / 255, v: Vector[] = [], color: number[][] = [], caras: number[][] = [];
  const placa = [0, 1, 2].map(k => piel[k] * .36 + [248, 178, 168][k] * (.58 + .46 * claro) * .64), blanco = [0, 1, 2].map(k => placa[k] * .25 + [252, 242, 230][k] * (.72 + .30 * claro) * .75);
  mallaMano().unas.forEach((g, i) => {
    const d = dedos[i], f = r.dedos[i], [b, m, u] = d.huesos, a0 = v.length;
    g.forEach((o, j) => {
      let q = sumar(u, girar(deEje(d.bisagra, f.ultima), restar(o, u)));
      q = sumar(m, girar(deEje(d.bisagra, f.media), restar(q, m)));
      v.push(r.poner(sumar(b, girar(f.base, restar(q, b)))));
      const a = Math.floor(j / 9), x = Math.abs(j % 9 - 4) / 4, orilla = x === 1 || a === 0 ? .60 : x === .75 || a === 1 ? .92 : 1.06, libre = a >= 9 ? 1 : 0;
      color.push(placa.map((c, k) => (c + (blanco[k] - c) * libre) * (libre && x < 1 ? 1.02 : orilla)));
    });
    for (let a = 0; a < 10; a++) for (let j = 0; j < 8; j++) { const q = a0 + a * 9 + j, c = [q, q + 1, q + 10, q + 9]; caras.push(r.espejo ? c.reverse() : c); }
  });
  return { v, color, caras };
}
