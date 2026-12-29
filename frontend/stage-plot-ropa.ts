import { marcoDeCabeza, modelarCabeza, tallaDeCabeza } from "./stage-plot-cabeza.ts";
import { ejeBrazo, formaBrazo, type EjeBrazo, type FormaBrazo } from "./stage-plot-brazo.ts";
import { CORTE, colorMano, corteMano, ladosMuneca, posarMano, unasMano, resolverMano, type ManoResuelta } from "./stage-plot-mano.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { ANTEBRAZO, BAJO_ACROMION } from "./stage-plot-humano.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { corteDe, esTraje, type Corte } from "./stage-plot-modelo.ts";
import { bordeChaqueta, cubreChaleco, LARGO_DIBUJO, telaDeCadera, telaDeManga, telaDePierna, telaDeTorso, type Impreso } from "./stage-plot-ropa-estampado.ts";
import { calzadoDe, hacerZapato } from "./stage-plot-zapato.ts";

// Sastrería del visor realista. Recibe el cuerpo con el que se miden poses y
// contactos y lo viste solo para el dibujo: camisa con cuello, mangas, pantalón
// con pretina y zapatos con suela. Ninguna medida del plano sale de aquí.

type Rgb = [number, number, number];
export interface Prenda {
  v: Vector[]; n: Vector[]; color: Rgb[]; uv: [number, number][];
  indices: number[]; textura?: Impreso; tipo: "tela" | "piel" | "una" | "cuero" | "metal";
}
/** Cuadrícula cerrada en columnas. `alcance` limita dónde se funde con otra prenda. */
interface Malla { filas: number; columnas: number; v: Vector[]; color: Rgb[]; uv: [number, number][]; alcance?: number[]; n?: Vector[]; raja?: number }

const rgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const tono = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
const mezcla = (a: Vector, b: Vector, t: number): Vector => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const largo = (v: Vector) => Math.hypot(v[0], v[1], v[2]);
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const media = (l: Vector[]) => escalar(l.reduce(sumar), 1 / l.length);
const aros = (p: Pieza) => { const n = p.anilloSuave!; return Array.from({ length: p.vertices.length / n }, (_, k) => p.vertices.slice(k * n, k * n + n)); };
const VUELTA = 2 * Math.PI;
const campana = (x: number) => Math.exp(-x * x);

/** Cuerpo continuo a partir de sus secciones: ángulo y altura de la talla base. */
function muestreador(secciones: Vector[][], alturas: number[]) {
  // Pocos armónicos bastan: las secciones son óvalos y así no se marcan los doce lados.
  const arm = secciones.map(s => {
    const n = s.length;
    return [0, 1, 2, 3].map(h => {
      const a: Vector = [0, 0, 0], b: Vector = [0, 0, 0];
      s.forEach((p, j) => { for (let k = 0; k < 3; k++) { a[k] += p[k] * Math.cos(h * j * VUELTA / n) * (h ? 2 : 1) / n; b[k] += p[k] * Math.sin(h * j * VUELTA / n) * (h ? 2 : 1) / n; } });
      return [a, b] as const;
    });
  });
  const m = alturas.length;
  return (altura: number) => {
    let i = 0;
    while (i < m - 2 && altura > alturas[i + 1]) i++;
    const h = alturas[i + 1] - alturas[i], t = (altura - alturas[i]) / h;
    const pesos: [number, number][] = [];
    if (t < 0 || t > 1) pesos.push([i, 1 - t], [i + 1, t]);
    else {
      const t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = 1 - h00, h11 = t3 - t2;
      const tang = (k: number, peso: number) => {
        const a = Math.max(0, k - 1), b = Math.min(m - 1, k + 1), f = peso * h / (alturas[b] - alturas[a]);
        pesos.push([b, f], [a, -f]);
      };
      pesos.push([i, h00], [i + 1, h01]); tang(i, h10); tang(i + 1, h11);
    }
    // Se suma en el sitio: esta cuenta se repite miles de veces por prenda.
    const coef = [0, 1, 2, 3].map(q => [0, 1].map(s => {
      const r: [number, number, number] = [0, 0, 0];
      for (const [k, w] of pesos) { const c = arm[k][q][s]; r[0] += c[0] * w; r[1] += c[1] * w; r[2] += c[2] * w; }
      return r;
    }));
    const centro = coef[0][0];
    const punto = (a: number) => {
      const p: Vector = [centro[0], centro[1], centro[2]];
      for (let q = 1; q < 4; q++) { const c = Math.cos(q * a), s = Math.sin(q * a); for (let k = 0; k < 3; k++) p[k] += coef[q][0][k] * c + coef[q][1][k] * s; }
      return p;
    };
    return { centro, punto };
  };
}

/** Un pliegue es un trazo sobre la tela: cresta suave y, a un lado, el valle que la acompaña. */
interface Pliegue { a: [number, number]; b: [number, number]; ancho: number; alto: number; curva?: number }
function relieve(pliegues: Pliegue[], x: number, y: number, vuelta: number) {
  let total = 0;
  for (const p of pliegues) {
    const ux = p.b[0] - p.a[0], uy = p.b[1] - p.a[1], l2 = ux * ux + uy * uy;
    let dx = x - p.a[0]; const dy = y - p.a[1];
    // El lado corto de la vuelta, medido desde la mitad del trazo.
    dx -= vuelta * Math.round((dx - ux / 2) / vuelta);
    const t = (dx * ux + dy * uy) / l2;
    if (t <= 0 || t >= 1) continue;
    const d = (dx * uy - dy * ux) / Math.sqrt(l2) - (p.curva ?? 0) * 4 * t * (1 - t), k = d / p.ancho * (d < 0 ? 1.30 : .92);
    if (Math.abs(k) > 5) continue;
    const punta = paso(0, .3, t) * paso(0, .45, 1 - t);
    total += p.alto * punta * (Math.exp(-k * k) - .62 * Math.exp(-((k - 1.55) ** 2) / .8));
  }
  return total;
}

/** Azar fijo: la misma prenda siempre cae igual. */
function azar(semilla: number) {
  let s = semilla >>> 0 || 1;
  return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
}

function normales(m: Malla): Vector[] {
  const { filas, columnas: c, v } = m, n: Vector[] = [];
  for (let k = 0; k < filas; k++) {
    const centro = media(v.slice(k * c, k * c + c));
    let signo = 0;
    const fila: Vector[] = [];
    for (let j = 0; j < c; j++) {
      const a = v[k * c + (j + 1) % c], b = v[k * c + (j + c - 1) % c], s = v[Math.min(filas - 1, k + 1) * c + j], i = v[Math.max(0, k - 1) * c + j];
      const w = cruz(restar(a, b), restar(s, i));
      fila.push(w); signo += producto(w, restar(v[k * c + j], centro));
    }
    for (const w of fila) { const l = largo(w); n.push(l > 1e-12 ? escalar(w, 1 / l) : [0, 0, 1]); }
    void signo;
  }
  return n;
}

/** Une dos telas con una costura continua, como si fueran una sola superficie. */
function fundir(a: Malla, b: Malla, k: number) {
  const na = normales(a), nb = normales(b);
  const util = (m: Malla, n: Vector[], cada: number) => {
    const l: { v: Vector; n: Vector; f: number }[] = [];
    m.v.forEach((v, i) => { const f = m.alcance?.[i] ?? 1; if (f > .02 && (i % m.columnas) % cada === 0) l.push({ v, n: n[i], f }); });
    return l;
  };
  const cerca = (m: Malla, n: Vector[], otra: { v: Vector; n: Vector; f: number }[]) => m.v.map((q, i) => {
    const propio = m.alcance?.[i] ?? 1;
    if (propio < .02) return;
    let total = 0, d = 0, f = 0, min = 1; const g: Vector = [0, 0, 0];
    for (const o of otra) {
      const z = q[2] - o.v[2];
      if (z > .11 || z < -.11) continue;
      const x = q[0] - o.v[0], y = q[1] - o.v[1], r = x * x + y * y + z * z;
      if (r > .0121) continue;
      if (r < min) min = r;
      const w = Math.exp(-r / .00045);
      total += w; d += w * (x * o.n[0] + y * o.n[1] + z * o.n[2]); f += w * o.f;
      g[0] += w * o.n[0]; g[1] += w * o.n[1]; g[2] += w * o.n[2];
    }
    if (total < 1e-9) return;
    d /= total; const kk = k * Math.min(propio, f / total), u = 1 - Math.abs(d) / Math.max(1e-6, kk);
    if (u <= 0 || kk < .002) return;
    // Lejos de la otra tela su plano prolongado engaña: el empalme se apaga.
    const lado = 1 - paso(.03, .07, Math.sqrt(Math.max(0, min - d * d)));
    if (lado <= 0) return;
    const otraN = unidad(g), dir = sumar(n[i], otraN), l = largo(dir);
    if (l < .15) return;
    return { dir: escalar(dir, 1 / l), alto: kk / 4 * u * u * lado / Math.max(.6, l / 2), otraN, peso: .5 * u * lado };
  });
  const ua = cerca(a, na, util(b, nb, b.columnas > 30 ? 2 : 1)), ub = cerca(b, nb, util(a, na, a.columnas > 30 ? 2 : 1));
  for (const [m, l] of [[a, ua], [b, ub]] as const) {
    l.forEach((u, i) => { if (u) m.v[i] = sumar(m.v[i], escalar(u.dir, u.alto)); });
    const n = normales(m);
    m.n = n.map((v, i) => { const u = l[i]; return u ? unidad(mezcla(v, u.otraN, u.peso)) : v; });
  }
}

function prenda(m: Malla, tipo: Prenda["tipo"], textura?: Impreso): Prenda {
  const { filas, columnas: c } = m, v = m.v.slice(), n = (m.n ?? normales(m)).slice(), color = m.color.slice(), uv = m.uv.slice(), total = v.length;
  for (let k = 0; k < filas; k++) { const i = k * c; v.push(v[i]); n.push(n[i]); color.push(color[i]); uv.push([uv[i][0] + 1, uv[i][1]]); }
  const indices: number[] = [];
  for (let k = 0; k < filas - 1; k++) for (let j = 0; j < c; j++) {
    if (j === m.raja) continue;
    const a = k * c + j, d = a + c, b = j === c - 1 ? total + k : a + 1, e = j === c - 1 ? total + k + 1 : d + 1;
    indices.push(a, b, e, a, e, d);
  }
  return { v, n, color, uv, indices, textura, tipo };
}

/** Marcos transportados: el tubo no se retuerce al doblarse. */
function marcos(eje: { total: number; en: (d: number) => Vector; tangente?: (d: number) => Vector }, hasta: number, filas: number, u0: Vector) {
  let u = u0;
  return Array.from({ length: filas }, (_, k) => {
    const s = hasta * k / (filas - 1), c = eje.en(s), t = eje.tangente?.(s) ?? unidad(restar(eje.en(Math.min(eje.total, s + .006)), eje.en(Math.max(0, s - .006))));
    u = unidad(restar(u, escalar(t, producto(u, t))));
    return { s, c, t, u, w: cruz(t, u) };
  });
}

export interface Taller { prendas: Prenda[]; resto: Pieza[] }

export function vestirMusico(todas: Pieza[], detalle: number): Taller {
  const cabeza = todas.find(p => p.cabeza)?.cabeza, camisa = todas.find(p => p.prenda === "camisa" && p.anilloSuave);
  if (!cabeza || !camisa) return { prendas: [], resto: todas };
  const a = cabeza.apariencia, traje: Corte = corteDe(a), mujer = a.silueta === "mujer", conFalda = a.prenda !== "pantalón";
  // Dos cortes comparten molde: la guayabera es una camisa de ruedo recto y manga corta; el chaleco va sobre la camisa elegante.
  const conChaqueta = traje === "chaqueta" || esTraje(traje), corte: Corte = traje === "guayabera" ? "camisa" : traje === "chaleco" ? "elegante" : conChaqueta ? "camiseta" : traje, manga0: Corte = traje === "guayabera" ? "camiseta" : conChaqueta ? "elegante" : corte;
  const fina = detalle >= 200, C = fina ? 128 : 72, q = fina ? 1 : .6;
  const fuera = new Set<Pieza>([camisa]), prendas: Prenda[] = [], extra: Pieza[] = [];
  const cTela = rgb(camisa.color), cPiel = rgb(todas.find(p => p.cabeza)!.color);
  const sentado = todas.some(p => p.piernaFlexionada);
  const dado = azar(parseInt(camisa.color.slice(1), 16) + (mujer ? 77 : 5) + (sentado ? 900 : 0));

  // ── Torso ──
  const base = mujer ? [.915, .97, 1.10, 1.20, 1.28, 1.33, 1.390, 1.430, 1.452, 1.467, 1.477, 1.484] : [.915, .98, 1.10, 1.24, 1.32, 1.390, 1.430, 1.452, 1.467, 1.477, 1.484];
  const secciones = aros(camisa), alturas = secciones.length === base.length ? base : [1, ...base.slice(-(secciones.length - 1))];
  const cuelloAro = secciones.at(-1)!, nC = cuelloAro.length, talla = largo(restar(cuelloAro[0], cuelloAro[nC / 2])) / (mujer ? .144 : .160);
  // La tela sube por el hombro hasta la base del cuello: a 7 mm de la piel en la camisa, a 13 mm en la camiseta.
  const mc = marcoAro(cuelloAro), suelta = corte === "camiseta" ? .0065 : 0, rxC = (mujer ? .057 : .066) + suelta, ryC = (mujer ? .0565 : .0625) + suelta, yC = mujer ? -.0105 : -.0085, cumbre = 1.486;
  secciones[secciones.length - 1] = cuelloAro.map((_, j) => { const t = j * VUELTA / nC, x = Math.cos(t), y = Math.sin(t); return mc(rxC * x * talla, (yC + ryC * y) * talla, (.006 * x * x + (y > 0 ? .003 : corte === "camiseta" ? -.004 : .002) * y * y) * talla); });
  alturas[alturas.length - 1] = cumbre;
  // Hombro en pendiente, como el trapecio real: de la base del cuello baja 4 cm hasta la punta del hombro.
  const caida: Record<number, number> = mujer ? { 1.43: .97, 1.452: .92, 1.467: .88, 1.477: .90 } : { 1.43: .94, 1.452: .87, 1.467: .84, 1.477: .88 };
  secciones.forEach((s, k) => { const f = caida[alturas[k]]; if (!f || k === secciones.length - 1) return; const c = media(s), ex = unidad(restar(s[0], s[s.length / 2])); secciones[k] = s.map(p => sumar(p, escalar(ex, producto(restar(p, c), ex) * (f - 1)))); });
  const torso = muestreador(secciones, alturas);
  // Por dentro: elegante, sentado o con falda. Por fuera: camisa y camiseta de pie.
  const conChaleco = traje === "chaleco", dentro = !(conChaleco && !sentado && !conFalda) && (corte === "elegante" || sentado || conFalda), grueso = conChaqueta ? .0085 : 0;
  const ruedo = (t: number) => conChaqueta ? (sentado || conFalda ? 1.004 : .936) : dentro ? 1.012 : conChaleco ? .972 - .030 * Math.exp(-(((Math.abs(Math.atan2(Math.cos(t), -Math.sin(t))) - .24) / .17) ** 2)) : traje === "guayabera" ? .925 : corte === "camisa" ? .935 + .050 * Math.cos(t) ** 2 : .945;
  const pliegues: Pliegue[] = [], P = VUELTA * .16, F = .75 * P, E = .25 * P;
  const trazo = (ax: number, ay: number, bx: number, by: number, ancho: number, alto: number, curva = 0) => pliegues.push({ a: [ax, ay], b: [bx, by], ancho, alto, curva });
  for (const s of [1, -1]) {
    const costado = s > 0 ? P : .5 * P, j = () => (dado() - .5) * .03;
    // Tensión de la sisa hacia el pecho y caída desde el pecho hasta el ruedo.
    trazo(costado - s * .035, 1.335 + j(), F + s * .075 + j(), 1.255 + j(), .011, .0042, .012 * s);
    trazo(costado - s * .025, 1.30 + j(), F + s * .11 + j(), 1.185 + j(), .013, .0046, .010 * s);
    trazo(costado - s * .02, 1.25 + j(), F + s * .10 + j(), 1.08 + j(), .013, .0042, .014 * s);
    trazo(E + s * .13, 1.33 + j(), E + s * .035 + j(), 1.16 + j(), .014, .0048, -.014 * s);
    trazo(E + s * .16, 1.24 + j(), E + s * .05 + j(), 1.06 + j(), .013, .0044, -.012 * s);
    const abajo = dentro ? 1.0 : .90;
    for (const [x, y, w, h] of [[.055, 1.21, .013, .0050], [.105, 1.17, .012, .0056], [.150, 1.21, .013, .0052], [.195, 1.15, .012, .0050], [.235, 1.19, .014, .0052], [.285, 1.13, .012, .0046], [.33, 1.18, .013, .0050], [.39, 1.14, .013, .0050], [.45, 1.17, .014, .0046]] as const)
      trazo(F + s * x + j(), y + j(), F + s * (x + (dentro ? -.012 : .014)) + j(), abajo, w, h * (dentro ? 1.15 : 1), j() * .5);
  }
  const filas = Math.round(74 * q), mt: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [], alcance: [] };
  const fila = (m: Malla, de: (t: number, j: number) => { v: Vector; c: Rgb; uv: [number, number]; f?: number }) => {
    for (let j = 0; j < m.columnas; j++) { const r = de(j * VUELTA / m.columnas, j); m.v.push(r.v); m.color.push(r.c); m.uv.push(r.uv); m.alcance?.push(r.f ?? 1); }
    m.filas++;
  };
  const uvT = (t: number, z: number): [number, number] => [t / VUELTA, (1.5 - z) / .6];
  const enTorso = (t: number, z: number) => {
    const { centro, punto } = torso(z), p = punto(t), r = restar(p, centro), l = largo(r);
    const x = t * .16, cae = dentro ? 0 : paso(1.24, 1.0, z);
    // La camisa por fuera cae recta desde el pecho; por dentro abomba sobre la pretina.
    const holgura = conChaleco ? (.0035 + .0045 * paso(1.10, .99, z)) * cubreChaleco(t - F / .16 > Math.PI ? t - F / .16 - VUELTA : t - F / .16 < -Math.PI ? t - F / .16 + VUELTA : t - F / .16, z) : dentro ? .007 * Math.exp(-(((z - 1.075) / .035) ** 2)) : (mujer ? .012 : .013) * cae * (.6 + .4 * Math.abs(Math.cos(t))) + .004 * paso(1.0, .94, z);
    const alto = relieve(pliegues, x, z, P) * (conChaleco ? .75 : 1.45);
    return { p: sumar(centro, escalar(r, 1 + (holgura + alto) * talla / l)), alto };
  };
  // La chaqueta va encima de la camiseta: tela más gruesa, pretina que recoge abajo y cuerpo suelto en la espalda.
  const enChaqueta = (t: number, z: number) => {
    const { centro, punto } = torso(z), p = punto(t), r = restar(p, centro), l = largo(r), bajo0 = ruedo(t), pretina = paso(bajo0 + .052, bajo0 + .036, z);
    const alto = relieve(pliegues, t * .16, z, P) * 1.55 * (1 - .85 * pretina), blusa = .010 * Math.exp(-(((z - bajo0 - .085) / .045) ** 2)) + .006 * paso(1.26, 1.10, z) * (1 - .4 * pretina) + .004 * pretina;
    return { p: sumar(centro, escalar(r, 1 + (grueso * (1 - .55 * paso(1.462, 1.484, z)) + blusa * (1 - pretina) + alto) * talla / l)), alto: alto - .0022 * campana((z - bajo0 - .044) / .003) };
  };
  const enCuerpo = conChaqueta ? enChaqueta : enTorso, bordeDe = conChaqueta ? bordeChaqueta : bordeEscote;
  // El escote abierto es un corte de verdad: las columnas del frente se apartan hasta el borde.
  const abierta = corte === "camisa" || conChaqueta, jF = Math.round(.75 * C), columna = VUELTA / C;
  if (abierta) { mt.columnas = C + 1; mt.raja = jF; }
  const delFrente = (t: number) => { const d = t - F / .16; return d > Math.PI ? d - VUELTA : d < -Math.PI ? d + VUELTA : d; };
  const apartada = (j: number, z: number) => {
    if (!abierta) return j * columna;
    const t = (j > jF ? j - 1 : j) * columna, lado = j <= jF && j > jF - C / 2 ? -1 : 1, d = Math.abs(delFrente(t)), w = bordeDe(z), D = 2.5;
    return t + (d < D ? lado * w * (1 - d / D) : 0);
  };
  for (let k = -2; k < filas; k++) fila(mt, (t0, j) => {
    const h0 = ruedo(abierta ? (j > jF ? j - 1 : j) * columna : t0), s = Math.max(0, k) / (filas - 1), z = h0 + (cumbre - h0) * (1 - (1 - s) ** 1.12);
    const t = abierta ? apartada(j, z) : t0, { p: p0, alto } = enCuerpo(t, z), c0 = torso(z).centro, f = paso(1.17, 1.24, z);
    const metida = k < 0 ? .035 * -k : 0;
    // La solapa se vuelve un poco hacia fuera junto al corte.
    const lejos = abierta ? Math.max(0, Math.abs(delFrente(t)) - bordeDe(z)) * .16 : 1, rizo = abierta ? .0050 * paso(1.402, 1.425, z) * Math.exp(-((lejos / .013) ** 2)) * talla : 0;
    const p = rizo ? sumar(p0, escalar(unidad(restar(p0, c0)), rizo)) : p0;
    return { v: metida ? sumar(p, escalar(restar(c0, p), metida + .02)) : p, c: tono(cTela, metida ? .55 : 1 + Math.max(-.30, Math.min(.05, alto * 30)) - (dentro && !conChaqueta ? .16 * paso(1.045, 1.012, z) : 0)), uv: uvT(t, z), f };
  });
  // Camiseta bajo la chaqueta: clara si la chaqueta es oscura y al revés, para que la abertura se lea.
  const cDentro: Rgb = (cTela[0] * .3 + cTela[1] * .59 + cTela[2] * .11) > 135 ? [cTela[0] * .38 + 18, cTela[1] * .38 + 24, cTela[2] * .38 + 34] : [214, 208, 196];
  const interior = () => {
    const mi: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [] }, nI = Math.round(54 * q), z0 = dentro ? 1.015 : .957;
    for (let k = 0; k < nI; k++) fila(mi, t => { const z = z0 + (cumbre - z0) * k / (nI - 1), { p, alto } = enTorso(t, z), d = Math.abs(delFrente(t)), sombraB = .42 * Math.exp(-Math.max(0, bordeChaqueta(z) - d) * .16 / .014); const tapada = paso(.02, .20, d - bordeChaqueta(z)), cI = torso(z).centro, vI = restar(p, cI); return { v: sumar(p, escalar(vI, -.011 * talla * tapada / largo(vI))), c: tono(cDentro, (1 + Math.max(-.26, Math.min(.04, alto * 26))) * (1 - sombraB)), uv: [t / VUELTA, z] }; });
    return [prenda(mi, "tela")];
  };
  prendas.push(hacerPecho(todas.find(p => p.cabeza)!, (t, z) => torso(z).punto(t), mc, abierta && !conChaqueta, talla, fina));
  if (conChaqueta) prendas.push(...interior());
  if (abierta) prendas.push(hacerVista((t, z) => { const { centro, punto } = torso(z), p = conChaqueta ? enChaqueta(t, z).p : punto(t); return { p, r: unidad(restar(p, centro)) }; }, cTela, talla, bordeDe, conChaqueta ? ruedo(0) : undefined));

  // ── Mangas y antebrazos ──
  const brazos: { manga: Malla; estampa?: Impreso }[] = [], palmas = todas.filter(p => p.unionMuneca === "inicio" && p.anilloSuave);
  todas.forEach((p, i) => {
    if (p.manga !== "brazo") return;
    const [, bola, inf, ribete, piel] = todas.slice(i, i + 5);
    if (inf?.manga !== "antebrazo" || piel?.unionMuneca !== "fin") return;
    for (const x of [p, bola, inf, ribete, piel]) fuera.add(x);
    const zs = bola.vertices.map(v => v[2]), sz = (Math.max(...zs) - Math.min(...zs)) / .076, codo0 = media(bola.vertices);
    const aS = aros(p), dir0 = unidad(restar(codo0, media(aS[5]))), hombro = sumar(media(aS[5]), escalar(dir0, -.08 * sz));
    // La mano real mide 20 cm: muñeca y codo se recalculan con las yemas quietas en sus apoyos.
    const palma = palmas[brazos.length], yemas = palma ? todas.slice(todas.indexOf(palma) + 1, todas.indexOf(palma) + 6) : [], entera = yemas.length === 5 && yemas.every(y => y.yema);
    const mano = entera ? resolverMano(palma, yemas, hombro, codo0, largo(restar(codo0, hombro)), ANTEBRAZO * sz, sz * (mujer ? .93 : 1)) : undefined, talla5 = mano?.talla ?? sz;
    const codo = mano?.codo ?? codo0, dir = unidad(restar(codo, hombro));
    const aP = aros(piel), puno = mano ? sumar(mano.muneca, escalar(unidad(restar(codo, mano.muneca)), manga0 === "elegante" ? .012 * sz : CORTE * talla5)) : media(aP[0]), adentro = unidad(restar(torso(1.40).centro, hombro)),
      // La manga nace en el punto alto del hombro, por encima de donde gira el brazo.
      cima = sumar(sumar(hombro, [0, 0, (BAJO_ACROMION - .008) * sz]), sumar(escalar(dir, -.018 * sz), escalar(adentro, .030 * sz))), copa = largo(restar(cima, hombro)) * .95,
      eje = ejeBrazo(cima, hombro, codo, puno, sz);
    const brazo = eje.codo, ante = .180 * sz, forma = formaBrazo(eje, brazo - largo(restar(codo, hombro)), sz, mujer, mano && ladosMuneca(mano));
    const flex = restar(unidad(restar(puno, codo)), dir), doblez = Math.min(1, largo(flex) / 1.2);
    const inicio = aS[5][0], u0 = unidad(restar(inicio, media(aS[5])));
    const hasta = Math.min(eje.total, manga0 === "camiseta" ? brazo * (traje === "guayabera" ? .80 : .64) : manga0 === "camisa" ? brazo + ante * .20 : eje.total - .030 * sz);
    const nM = Math.round((manga0 === "camiseta" ? 34 : manga0 === "camisa" ? 66 : 92) * q), cM = fina ? 64 : 36;
    const ms = marcos(eje, hasta, nM, u0), f0 = mujer ? .90 : 1;
    const radio = (s: number) => {
      const t = (s - copa) / (brazo - copa), c = Math.max(0, 1 - s / (.105 * sz));
      const r = .0615 + (conChaqueta ? .0035 : 0) - .010 * paso(.1, .75, t) - .006 * paso(.6, 1.1, t) - (manga0 === "elegante" ? .010 * paso(brazo + ante * .25, hasta, s) : 0);
      return (r + (manga0 === "camiseta" ? .004 * paso(.2, .6, t) : 0)) * f0 * Math.sqrt(Math.max(.01, 1 - c * c));
    };
    // Lado interno del codo, donde la tela se recoge.
    const marcoCodo = ms.reduce((x, y) => Math.abs(y.s - brazo) < Math.abs(x.s - brazo) ? y : x);
    const dentroA = doblez > .05 ? Math.atan2(producto(flex, marcoCodo.w), producto(flex, marcoCodo.u)) : 0;
    const R = .052, Pm = VUELTA * R, x0 = dentroA * R, pl: Pliegue[] = [], h = .0044 + .0062 * doblez;
    if (manga0 !== "camiseta") for (const [y, lx, dy, w, k] of [[-.050, .085, .030, .0075, .8], [-.022, .095, .014, .008, 1], [.006, .095, -.006, .0075, 1.05], [.034, .085, -.022, .008, .85]] as const) {
      const b = brazo + y * sz;
      pl.push({ a: [x0 + .004, b], b: [x0 + lx, b + dy], ancho: w, alto: h * k }, { a: [x0 - .004, b + .006], b: [x0 - lx, b + dy * .7], ancho: w, alto: h * k });
    }
    for (let k = 0; k < (manga0 === "camiseta" ? 4 : 6); k++) {
      const x = (k + dado() * .6) * Pm / 6, y = (.10 + .05 * dado()) * sz;
      pl.push({ a: [x, y], b: [x + (.05 + .03 * dado()) * (k % 2 ? 1 : -1), y + (.11 + .05 * dado()) * sz], ancho: .010, alto: .0056, curva: .008 * (dado() - .5) });
    }
    if (manga0 === "elegante") for (let k = 0; k < 6; k++) { const x = k * Pm / 6 + dado() * .02, y = hasta - (.004 + .012 * dado()) * sz; pl.push({ a: [x, y], b: [x + .05 * (dado() - .5), y - .09 * sz], ancho: .009, alto: .0060 }); }
    const manga: Malla = { filas: 0, columnas: cM, v: [], color: [], uv: [], alcance: [] };
    // Bajo la tela se nota el brazo: sigue su forma con holgura y nunca lo deja asomar.
    const cae = manga0 === "camiseta" ? .0085 : conChaqueta ? .0080 : .0052, tela = (s: number, d: Vector, r: number) => {
      const w = paso(.10 * sz, .19 * sz, s); if (!w) return r;
      const p = forma.radio(s, d) / sz, hueco = cae + (manga0 === "elegante" ? .0035 : 0) * paso(brazo, brazo + .10 * sz, s), x0 = Math.max(p + hueco * .75, p * .62 + (r * .20 + .17 * p) + hueco * .8);
      // La manga larga se recoge al entrar en el puño.
      const x = manga0 === "elegante" ? x0 + (p + .0095 - x0) * paso(hasta - .055 * sz, hasta, s) : x0;
      return r + (x - r) * w;
    };
    const aro = (m: typeof ms[number], r: number, c: Rgb, s = m.s, relevar = true, f = 0, orla?: number) => fila(manga, t => {
      const x = t * R, alto = relevar ? relieve(pl, x, s, Pm) : 0, d = sumar(escalar(m.u, Math.cos(t)), escalar(m.w, Math.sin(t))), base = orla === undefined ? r : tela(Math.min(s, hasta), d, rF) + orla;
      return { v: sumar(m.c, escalar(d, ((relevar || f ? tela(s, d, r) : base) + alto) * sz)), c: tono(c, relevar ? 1 + Math.max(-.32, Math.min(.05, alto * 30)) : 1), uv: [t / VUELTA, s], f };
    });
    const rF = radio(hasta);
    ms.forEach(m => aro(m, radio(m.s), cTela, m.s, m.s > .09 * sz, 1 - paso(.125 * sz, .19 * sz, m.s)));
    const fin = ms.at(-1)!, mover = (d: number) => ({ ...fin, c: sumar(fin.c, escalar(fin.t, d * sz)) });
    if (manga0 === "camisa") {
      // Dos vueltas de tela recogida: canto redondo, cuerpo y sombra adentro.
      for (const [d, r, k] of [[-.040, .0005, .72], [-.041, .0050, .96], [-.034, .0072, 1.05], [-.018, .0066, 1.03], [-.0165, .0056, .84], [-.015, .0074, 1.03], [-.002, .0074, 1.04], [.003, .0050, 1], [.0035, .0010, .7], [-.010, -.0040, .42]]) aro(mover(d), 0, tono(cTela, k), hasta, false, 0, r);
    } else if (manga0 === "camiseta") {
      for (const [d, r, k] of [[.001, .0004, 1], [.0025, -.001, .85], [-.003, -.004, .55], [-.02, -.006, .4]]) aro(mover(d), 0, tono(cTela, k), hasta, false, 0, r);
    } else {
      // Puño ceñido: sigue la muñeca con 6 a 8 mm de holgura y termina donde empieza la mano.
      for (const [d, r, k] of [[.0010, .0062, .74], [.0022, .0086, .96], [.0045, .0092, 1.03], [.0390, .0088, 1.03], [.0432, .0080, 1.02], [.0446, .0060, .92], [.0436, .0044, .62], [.0280, .0036, .40]]) {
        const m = mover(d), s = Math.min(eje.total, hasta + d * sz);
        fila(manga, t => { const dd = sumar(escalar(m.u, Math.cos(t)), escalar(m.w, Math.sin(t))); return { v: sumar(m.c, escalar(dd, forma.radio(s, dd) + r * sz)), c: tono(cTela, k), uv: [t / VUELTA, s], f: 0 }; });
      }
    }
    brazos.push({ manga });
    if (mano) {
      for (const x of [palma, ...yemas]) fuera.add(x);
      prendas.push(hacerMano(mano, eje, forma, manga0 === "elegante" ? undefined : hasta - .03 * sz, sz, cPiel, fina));
      const unas = unasMano(mano, cPiel);
      prendas.push(coser(unas.v, unas.color as Rgb[], unas.caras, "una"));
      return;
    }
    // La piel sigue el mismo eje: codo, músculo del antebrazo y muñeca.
    if (manga0 !== "elegante") {
      const desde = hasta - .03 * sz, n = aP[0].length, tramoS = eje.total - desde, nF = Math.max(4, Math.round(tramoS / (.028 * sz)));
      const ref = aP[0], cu = unidad(restar(ref[0], puno)), alReves: Vector[][] = [];
      let u = cu;
      const t0 = unidad(restar(media(aP[1]), puno)), giro = Math.sign(producto(cruz(t0, cu), restar(ref[Math.round(n / 4)], puno))) || 1;
      for (let k = nF - 1; k >= 0; k--) {
        const s = desde + tramoS * k / nF, c = eje.en(s), t = unidad(restar(eje.en(s + .006), eje.en(s - .006)));
        u = unidad(restar(u, escalar(t, producto(u, t))));
        const w = cruz(t, u), x = (s - brazo) / ante;
        // El músculo llena el primer tercio y se afina hacia la muñeca.
        const r = (x < 0 ? .0425 + .010 * paso(-.15, -.8, x) : .0425 + .0040 * Math.exp(-(((x - .26) / .20) ** 2)) - .0015 * paso(.5, 1, x)) * (mujer ? .88 : 1);
        alReves.push(Array.from({ length: n }, (_, j) => sumar(c, escalar(sumar(escalar(u, Math.cos(j * VUELTA / n)), escalar(w, giro * Math.sin(j * VUELTA / n) * (x < 0 ? 1 : .93))), r * sz))));
      }
      const filasP = [...alReves.reverse(), ...aP], caras: number[][] = [];
      for (let k = 0; k < filasP.length - 1; k++) for (let j = 0; j < n; j++) { const s = k * n + j, d = k * n + (j + 1) % n; caras.push([s, d, d + n, s + n]); }
      caras.unshift(Array.from({ length: n }, (_, j) => n - 1 - j));
      extra.push({ ...piel, vertices: filasP.flat(), caras, sombraAros: [...alReves.map((_, k) => k < 2 ? .72 + .14 * k : 1), .99, ...(piel.sombraAros ?? []).slice(1)] });
    } else extra.push(piel);
  });
  for (const { manga } of brazos) fundirSeguro(mt, manga, .029 * talla);
  const correas = asentarCorreas(todas.filter(p => p.correaMusico), mt, talla, conChaqueta);
  correas.forEach((p, i) => { fuera.add(todas.filter(x => x.correaMusico)[i]); extra.push(p); });
  prendas.push(prenda(mt, "tela", telaDeTorso(traje, camisa.color, a.pantalon, a.tela, mujer)));
  for (const { manga } of brazos) { const dibujo = telaDeManga(a.tela, camisa.color); if (dibujo) manga.uv = manga.uv.map(([u, s]) => [u, s / LARGO_DIBUJO]); prendas.push(prenda(manga, "tela", dibujo)); }

  // ── Cuello ──
  const cuello = todas.find(p => p.unionCuello === "fin");
  if (cuello) fuera.add(cuello);
  prendas.push(...hacerCuello(corte, mc, talla, conChaqueta ? cDentro : cTela, fina, (t, z) => enTorso(t, z).p, conChaqueta ? [] : correas));
  if (conChaqueta) prendas.push(...hacerCuello("camisa", mc, talla, cTela, fina, (t, z) => enChaqueta(t, z).p, correas, bordeChaqueta));

  // ── Falda ──
  const falda = conFalda && !sentado ? todas.find(p => p !== camisa && p.anilloSuave === 12 && p.vertices.length === 60 && !p.prenda && !p.cuero && p.color === (a.prenda === "vestido" ? camisa.color : a.pantalon)) : undefined;
  if (falda) {
    fuera.add(falda);
    // Piernas a la vista: pantorrilla atrás, tobillo fino y rodilla cubierta por la tela.
    const desnudas = todas.slice(0, todas.indexOf(camisa)).filter(p => p !== falda && p.anilloSuave === 12 && !p.cuero && !p.prenda && p.color === todas.find(x => x.cabeza)!.color), rodillas: Vector[] = [];
    for (const p of desnudas) {
      const sec = aros(p), hP = sec.length === 5 ? [.083, .126, .235, .333, .466] : sec.length === 3 ? [.071, .29, .445] : undefined;
      if (!hP) continue;
      fuera.add(p); rodillas.push(...sec.at(-1)!);
      const m = muestreador(sec, hP), mp: Malla = { filas: 0, columnas: fina ? 40 : 24, v: [], color: [], uv: [] }, tope = hP.at(-1)! + .012, nL = Math.round(34 * q);
      for (let k = 0; k <= nL; k++) fila(mp, t => {
        const z = .062 + (tope - .062) * k / nL, { centro, punto } = m(z), atras = Math.max(0, Math.sin(t)), g = (c: number, d: number) => Math.exp(-(((z - c) / d) ** 2));
        const x = 1 - .16 * g(.12, .06) + (.13 * atras - .03) * g(.335, .07) - .05 * g(.445, .05) * atras;
        return { v: sumar(centro, escalar(restar(punto(t), centro), x)), c: cPiel, uv: [0, 0] };
      });
      prendas.push(prenda(mp, "piel"));
    }
    const m = muestreador(aros(falda), [.45, .62, .80, .93, 1.02]), cF = rgb(falda.color), D = fina ? 120 : 64, mf: Malla = { filas: 0, columnas: D, v: [], color: [], uv: [] }, nF = Math.round(44 * q);
    // La rodilla que avanza levanta la tela: nunca la atraviesa.
    const empuje = (o: Vector, d: Vector, l: number) => {
      let mayor = 0;
      for (const v of rodillas) {
        const e = restar(v, o), h = Math.hypot(e[0], e[1]), giro = (e[0] * d[0] + e[1] * d[1]) / (h * Math.hypot(d[0], d[1]) || 1);
        if (giro > .5) mayor = Math.max(mayor, (h + .022 * talla - l) * Math.exp(-(((1 - giro) / .16) ** 2)));
      }
      return mayor / talla;
    };
    for (let k = -2; k < nF; k++) fila(mf, t => {
      const s = Math.max(0, k) / (nF - 1), z = .45 + .585 * s, { centro, punto } = m(Math.min(1.02, z)), arribaF = torso(z);
      // Godets que nacen en la cadera y se abren hasta el ruedo.
      const vuelo = paso(.95, .45, z), onda = (.6 * Math.sin(9 * t + .7) + .4 * Math.sin(14 * t + 2.1 + 1.5 * z)) * vuelo;
      const r = restar(punto(t), centro), l = largo(r), p = sumar(centro, escalar(r, (1 - (k < 0 ? .06 * -k : 0)) * (1 + (.013 * onda + .004 * vuelo + empuje(centro, r, l) * paso(.80, .52, z)) * talla / l)));
      const u = paso(.93, 1.02, z), rT = restar(arribaF.punto(t), arribaF.centro), pT = sumar(arribaF.centro, escalar(rT, 1 + .005 * talla / largo(rT)));
      return { v: mezcla(p, pT, u), c: tono(cF, k < 0 ? .5 : 1 + .055 * Math.min(.4, onda)), uv: [t / VUELTA * 3, (1.5 - z) / LARGO_DIBUJO] };
    });
    // El vestido sigue con el dibujo del torso.
    prendas.push(prenda(mf, "tela", a.prenda === "vestido" ? telaDeManga(a.tela, camisa.color) : undefined));
  }
  // ── Pantalón ──
  const cueros = todas.filter(p => p.cuero), piernas = todas.filter(p => p.prenda === "pantalon" || p.piernaFlexionada);
  const cPant = piernas[0] ? rgb(piernas[0].color) : cTela;
  if (piernas.length === 2) {
    const mallas = piernas.map((p, i) => { fuera.add(p); return hacerPierna(p, i ? 1 : -1, cPant, talla, corte, fina, dado, conFalda); });
    const cadera: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [], alcance: [] };
    const alto = 1.036, bajo = sentado ? .925 : .845;
    const nP = Math.round(22 * q);
    for (let k = -2; k < nP + 2; k++) fila(cadera, t => {
      const s = Math.min(1, Math.max(0, k / (nP - 1))), z = bajo + (alto - bajo) * s, zT = sentado ? Math.max(.975, z) : z, { centro: cT, punto } = torso(zT), r = restar(punto(t), cT);
      // Sentado, el torso medido termina en la cintura: la cadera baja hasta el asiento.
      const centro = sentado ? restar(cT, escalar(unidad(restar(torso(1.05).centro, torso(.98).centro)), (zT - z) * talla)) : cT;
      const cierre = sentado ? (k < 0 ? .22 + .16 * (k + 2) : Math.sqrt(Math.max(.25, 1 - (1 - Math.min(1, (z - bajo) / .05)) ** 2))) : k < 0 ? .30 + .34 * (k + 2) : Math.min(1, .80 + .2 * paso(bajo, bajo + .05, z)), dentroP = k >= nP ? .06 * (k - nP + 1) : 0;
      const entalle = 1 - (dentro ? .035 : .07) * paso(.93, 1.0, z) - dentroP;
      const ancho = sentado ? 1 + .13 * paso(1.0, .955, z) : 1;
      return { v: sumar(centro, escalar(r, cierre * entalle * .985 * ancho)), c: tono(cPant, k < 0 ? .7 : 1), uv: [t / VUELTA, (1.04 - z) / .3], f: 1 - paso(.93, .98, z) };
    });
    for (const m of mallas) fundirSeguro(cadera, m, (sentado ? .035 : .045) * talla);
    prendas.push(prenda(cadera, "tela", conFalda ? undefined : telaDeCadera()));
    // En el cajón las rodillas van muy abiertas y las manos tocan entre ellas: la prenda se vuelve falda pantalón.
    const rodillas = piernas.map(p => aros(p).map(media).reduce((a, b) => b[1] < a[1] ? b : a)), abierta = Math.abs(rodillas[0][0] - rodillas[1][0]) > .555 * talla;
    if (sentado && conFalda && !abierta) prendas.push(prenda(faldaSentada(piernas, cPant, talla, fina), "tela"));
    else for (const m of mallas) prendas.push(prenda(m, "tela", conFalda ? undefined : telaDePierna(traje)));
    if (dentro && !conFalda) {
      const cinto: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [] }, cC = tono(rgb(cueros[0]?.color ?? "#26292d"), .9);
      for (const [z, r, k] of [[1.000, -.004, .5], [1.0005, .0035, .8], [1.003, .0050, 1.1], [1.031, .0050, 1.1], [1.0335, .0035, .85], [1.034, -.004, .5]]) fila(cinto, t => {
        const { centro, punto } = torso(z), d = restar(punto(t), centro), l = largo(d);
        return { v: sumar(centro, escalar(d, .952 + r * talla / l)), c: tono(cC, k), uv: [0, 0] };
      });
      prendas.push(prenda(cinto, "cuero"));
      prendas.push(hebilla(torso, talla));
    }
  }
  // ── Zapatos ──
  const calzado = calzadoDe(a.corte, a.zapatos, conFalda), cPielHex = todas.find(p => p.cabeza)!.color;
  cueros.forEach((p, i) => { fuera.add(p); prendas.push(...hacerZapato(p, i ? 1 : -1, calzado, cPielHex, fina)); });
  return { prendas, resto: [...todas.filter(p => !fuera.has(p)), ...extra] };
}

/** Mano, muñeca y antebrazo en una sola piel, desde las uñas hasta dentro de la manga. */
function hacerMano(m: ManoResuelta, eje: EjeBrazo, forma: FormaBrazo, desde: number | undefined, sz: number, piel: Rgb, fina: boolean): Prenda {
  const { caras, borde } = corteMano(fina), v = posarMano(m, fina), color = colorMano(piel, fina) as Rgb[], quads = caras.map(q => m.espejo ? q.slice().reverse() : q);
  if (desde !== undefined) {
    // Aros hacia el codo: heredan la forma de la muñeca y toman la del brazo real, más juntos donde dobla.
    const c0 = media(borde.map(i => v[i])), n = borde.length, tramo = Math.max(.02 * sz, eje.total - desde), cortes: number[] = [];
    for (let s = eje.total; s > desde + .004 * sz;) { const cerca = Math.abs(s - eje.codo) < .065 * sz; s -= (fina ? cerca ? .0065 : .011 : cerca ? .014 : .024) * sz; cortes.push(Math.max(desde, s)); }
    if (cortes.length < 5) cortes.splice(0, cortes.length, ...[1, 2, 3, 4, 5].map(k => eje.total - tramo * k / 5));
    let t = escalar(eje.tangente(eje.total), -1);
    const radial = borde.map(i => { const r = restar(v[i], c0); return restar(r, escalar(t, producto(r, t))); }), radio0 = radial.map(largo), atras = borde.map(i => producto(restar(v[i], c0), t));
    let dirs = radial.map(unidad), previos = borde;
    const corrido = restar(c0, eje.en(eje.total)), filas = cortes.length;
    cortes.forEach((s, i) => {
      const k = i + 1, c = eje.en(s), t1 = escalar(eje.tangente(s), -1), giro = cruz(t, t1), sen = largo(giro);
      // Transporte paralelo: la piel no se retuerce al doblar el codo.
      if (sen > 1e-6) { const e = escalar(giro, 1 / sen), cs = producto(t, t1); dirs = dirs.map(d => sumar(sumar(escalar(d, cs), escalar(cruz(e, d), sen)), escalar(e, producto(e, d) * (1 - cs)))); }
      t = t1;
      const w = paso(0, .060 * sz, eje.total - s), nuevos: number[] = [], sombra = k >= filas - 1 ? .80 : k === filas - 2 ? .92 : 1;
      dirs.forEach((d, j) => {
        const { punta, pliegue } = forma.marcas(s, d), r = forma.radio(s, d);
        nuevos.push(v.length); v.push(sumar(sumar(c, escalar(corrido, 1 - w)), sumar(escalar(d, radio0[j] + (r - radio0[j]) * w), escalar(t, atras[j] * (1 - w)))));
        // Codo más cálido, como los nudillos; pliegue de adentro en sombra suave.
        color.push([piel[0] * sombra * (1 - .14 * pliegue), piel[1] * sombra * (1 - .22 * pliegue - .07 * punta), piel[2] * sombra * (1 - .24 * pliegue - .06 * punta)]);
      });
      for (let j = 0; j < n; j++) { const a = previos[j], b = previos[(j + 1) % n], d = nuevos[(j + 1) % n], e = nuevos[j], q = [b, a, e, d]; quads.push(m.espejo ? q.reverse() : q); }
      previos = nuevos;
    });
  } else {
    // Con puño, el arranque de la muñeca va escondido: se recoge al brazo para que no asome por la manga.
    const fin = eje.en(eje.total), atras = escalar(eje.tangente(eje.total), -1);
    v.forEach((p, i) => {
      const b = producto(restar(p, fin), atras); if (b < .004 * sz) return;
      const c = sumar(fin, escalar(atras, b)), r = restar(p, c), l = largo(r), tope = forma.radio(eje.total - b, unidad(r)) * (1 - .25 * paso(.010 * sz, .030 * sz, b));
      if (l > tope) v[i] = sumar(c, escalar(r, tope / l));
    });
  }
  return coser(v, color, quads, "piel");
}

/** Las correas se calculan sobre el cuerpo de medir: en el hombro bajan hasta la tela dibujada para no flotar. */
function asentarCorreas(correas: Pieza[], m: Malla, talla: number, gruesa = false): Pieza[] {
  if (!correas.length) return [];
  const n = m.n ?? normales(m), tela = m.v.map((v, i) => ({ v, n: n[i] })).filter(o => gruesa || o.n[2] > .10), aire = .0065 * talla;
  return correas.map(p => ({ ...p, vertices: p.vertices.map(v => {
    let d = Infinity, o = tela[0];
    for (const x of tela) { const a = v[0] - x.v[0], b = v[1] - x.v[1], c = v[2] - x.v[2], r = a * a + b * b + c * c; if (r < d) { d = r; o = x; } }
    if (d > .0016) return v;
    if (gruesa) { const falta = .0055 * talla - producto(restar(v, o.v), o.n); if (falta > 0) return sumar(v, escalar(o.n, falta)); }
    const alto = producto(restar(v, o.v), o.n), baja = Math.max(0, alto - aire) * paso(.15, .50, o.n[2]);
    return baja ? sumar(v, escalar(o.n, -baja)) : v;
  }) }));
}

/** Caras sueltas de cualquier número de lados a una superficie con normales suaves. */
function coser(v: Vector[], color: Rgb[], caras: number[][], tipo: Prenda["tipo"]): Prenda {
  const n: Vector[] = v.map(() => [0, 0, 0]), indices: number[] = [];
  for (const q of caras) {
    let f: Vector = [0, 0, 0];
    for (let k = 2; k < q.length; k++) { f = sumar(f, cruz(restar(v[q[k - 1]], v[q[0]]), restar(v[q[k]], v[q[0]]))); indices.push(q[0], q[k - 1], q[k]); }
    for (const i of q) n[i] = sumar(n[i], f);
  }
  return { v, n: n.map(x => largo(x) > 1e-14 ? unidad(x) : [0, 0, 1]), color, uv: v.map(() => [0, 0]), indices, tipo };
}

/** `fundir` lee normales previas: conserva las de la primera unión al sumar la segunda. */
function fundirSeguro(a: Malla, b: Malla, k: number) {
  const antes = a.n, mueve = a.v.slice();
  fundir(a, b, k);
  if (antes) a.n = a.n!.map((n, i) => {
    // Donde la segunda unión no llegó, vale la normal ya cosida.
    const d = largo(restar(a.v[i], mueve[i]));
    return d > 1e-7 ? n : antes[i];
  });
}

/** Del marco del cuello de la camisa (lado, atrás, arriba) a la escena. */
type Marco = (x: number, y: number, z: number) => Vector;
function marcoAro(aro: Vector[]): Marco {
  const n = aro.length, centro = media(aro), ex = unidad(restar(aro[0], aro[n / 2])), arriba = unidad(cruz(ex, unidad(restar(aro[n / 4], aro[3 * n / 4])))), ey = cruz(arriba, ex);
  return (x, y, z) => sumar(centro, sumar(sumar(escalar(ex, x), escalar(ey, y)), escalar(arriba, z)));
}

/** Media abertura del escote, en radianes desde el centro del pecho, según la altura. */
const ESCOTE = [[1.400, 0], [1.408, .040], [1.440, .150], [1.456, .235], [1.468, .375], [1.476, .560], [1.482, .86], [1.486, 1.12]];
function bordeEscote(z: number) {
  if (z <= ESCOTE[0][0]) return 0;
  for (let i = 1; i < ESCOTE.length; i++) if (z <= ESCOTE[i][0]) { const [a, b] = [ESCOTE[i - 1], ESCOTE[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }
  return ESCOTE.at(-1)![1];
}
const FRENTE = -Math.PI / 2;

/** Piel del cuello de la cabeza a una altura dada: posición, luz y color por ángulo, para coser el pecho sin que se note. */
function anilloCuello(rostro: Pieza, z0: (y: number) => number, fina: boolean) {
  const marco = marcoDeCabeza(rostro, tallaDeCabeza(rostro)), { v, n, color, columnas, filas } = modelarCabeza(rostro.cabeza!, fina).cara, l: { a: number; v: Vector; n: Vector; c: Rgb }[] = [];
  for (let j = 0; j < columnas; j++) for (let k = filas - 2; k > 0; k--) {
    const a = v[k * columnas + j], b = v[(k + 1) * columnas + j], z = z0(a[1]);
    if (a[2] < z || b[2] >= z) continue;
    const t = (a[2] - z) / Math.max(1e-6, a[2] - b[2]), i = k * columnas + j, e = i + columnas, p = mezcla(a, b, t);
    l.push({ a: Math.atan2(p[1] - .032, p[0]), v: marco.cuello(p), n: marco.normal(unidad(mezcla(n[i], n[e], t))), c: mezcla(color[i] as unknown as Vector, color[e] as unknown as Vector, t) });
    break;
  }
  l.sort((x, y) => x.a - y.a);
  return (t: number) => {
    let a = t; while (a > Math.PI) a -= VUELTA; while (a < -Math.PI) a += VUELTA;
    let i = l.findIndex(x => x.a > a); if (i < 0) i = 0;
    const y = l[i], x = l[(i + l.length - 1) % l.length], paso1 = ((y.a - x.a) % VUELTA + VUELTA) % VUELTA || 1, u = (((a - x.a) % VUELTA + VUELTA) % VUELTA) / paso1;
    return { v: mezcla(x.v, y.v, u), n: unidad(mezcla(x.n, y.n, u)), c: mezcla(x.c as unknown as Vector, y.c as unknown as Vector, u) as Rgb };
  };
}

/** Pecho y base del cuello: una sola piel que sale de la camisa y se cose con el cuello de la cabeza. */
function hacerPecho(rostro: Pieza, tela: (t: number, z: number) => Vector, mc: Marco, abierta: boolean, talla: number, fina: boolean): Prenda {
  const C = fina ? 96 : 48, m: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [] }, eje = mc(0, -.012 * talla, 0), arriba = unidad(restar(mc(0, 0, 1), mc(0, 0, 0)));
  const g = (x: number, a: number, s: number) => Math.exp(-(((x - a) / s) ** 2)), alturas = [1.372, 1.385, 1.398, 1.410, 1.421, 1.431, 1.440, 1.448, 1.455, 1.461, 1.4665, 1.4715], N = fina ? 12 : 7;
  const ts = Array.from({ length: C }, (_, j) => j * VUELTA / C), del = (t: number) => Math.abs(((t - FRENTE + Math.PI) % VUELTA + VUELTA) % VUELTA - Math.PI);
  const junta = ts.map(anilloCuello(rostro, () => 1.5035, fina)), encima = ts.map(anilloCuello(rostro, () => 1.5085, fina));
  // La piel del pecho toma el color de la garganta: es la misma persona.
  const frente = junta.filter((_, j) => del(ts[j]) < .9).map(x => x.c as unknown as Vector), garganta = escalar(frente.reduce(sumar), 1.03 / frente.length) as unknown as Rgb;
  const hundida = (t: number, z: number) => {
    const p = tela(t, z), d = del(t) * .13, r = unidad(restar(p, sumar(eje, escalar(arriba, producto(restar(p, eje), arriba)))));
    // Clavículas, hueco del esternón y el surco suave entre los pectorales.
    const zc = 1.4635 + .10 * Math.max(0, d - .014) - .32 * Math.max(0, d - .05) ** 1.5, clav = .0036 * g(z, zc, .0052) * paso(.006, .020, d) - .0022 * g(z, zc - .013, .008) * paso(.010, .035, d);
    const hueco = -.0045 * g(d, 0, .011) * g(z, 1.4700, .0065) - .0016 * g(d, 0, .009) * paso(1.45, 1.42, z);
    return { p: sumar(p, escalar(r, (-.0045 + clav + hueco) * talla)), clav, hueco };
  };
  const filas: { v: Vector[]; c: Rgb[] }[] = [];
  const sombra = (t: number, z: number) => abierta ? 1 - .20 * Math.exp(-Math.max(0, bordeEscote(z) - del(t)) * .15 / .014) : .8;
  for (const z of alturas) { const h = ts.map(t => hundida(t, z)); filas.push({ v: h.map(x => x.p), c: h.map((x, j) => tono(garganta, sombra(ts[j], z) * (1 + 7 * x.clav + 12 * x.hueco))) }); }
  const a = filas.at(-2)!.v, b = filas.at(-1)!.v, fuera = junta.map(x => sumar(x.v, escalar(x.n, .0004)));
  for (let i = 1; i <= N; i++) {
    const s = i / N, s2 = s * s, s3 = s2 * s, u = paso(.15, 1, s);
    const v = ts.map((t, j) => {
      const l = largo(restar(fuera[j], b[j])), t0 = escalar(unidad(restar(b[j], a[j])), l), t1 = escalar(unidad(restar(encima[j].v, junta[j].v)), l * .9);
      const p = sumar(sumar(escalar(b[j], 2 * s3 - 3 * s2 + 1), escalar(t0, s3 - 2 * s2 + s)), sumar(escalar(fuera[j], 3 * s2 - 2 * s3), escalar(t1, s3 - s2)));
      return sumar(p, escalar(unidad(restar(p, eje)), -.0040 * talla * g(del(t) * .10, 0, .011) * (1 - s) ** 1.5));
    });
    filas.push({ v, c: ts.map((t, j) => { const h = -.0040 * g(del(t) * .10, 0, .011) * (1 - s) ** 1.5; return mezcla(tono(garganta, sombra(t, 1.4715 + .0145 * s) * (1 + 12 * h)) as unknown as Vector, junta[j].c as unknown as Vector, u) as unknown as Rgb; }) });
  }
  filas.push({ v: encima.map(x => sumar(x.v, escalar(x.n, -.0012))), c: encima.map(x => x.c) });
  for (const f of filas) { m.v.push(...f.v); m.color.push(...f.c); for (let j = 0; j < C; j++) m.uv.push([0, 0]); m.filas++; }
  // La luz pasa del pecho al cuello sin marcar la unión.
  const n = normales(m), T = filas.length;
  m.n = n.map((x, i) => { const w = paso(T - 9, T - 2, Math.floor(i / C)); return w ? unidad(mezcla(x, junta[i % C].n, w)) : x; });
  return prenda(m, "piel");
}

/** Vista interior del escote: el canto de la tela se dobla hacia dentro y se ve su grueso. */
function hacerVista(tela: (t: number, z: number) => { p: Vector; r: Vector }, c: Rgb, talla: number, borde = bordeEscote, desde = 1.402): Prenda {
  const v: Vector[] = [], color: Rgb[] = [], caras: number[][] = [], N = desde < 1.3 ? 60 : 26, M = 4;
  for (const s of [-1, 1]) {
    const a0 = v.length;
    for (let i = 0; i <= N; i++) {
      const z = desde + (1.486 - desde) * (1 - (1 - i / N) ** 1.6), w = borde(z), riza = .0050 * paso(1.402, 1.425, z);
      for (const [d, h, k] of [[0, riza, .98], [-.006, riza - .0006, .90], [-.004, riza - .0030, .72], [.06, riza * .4 - .0034, .60], [.14, -.0030, .5]]) { const { p, r } = tela(FRENTE + s * (w + d), z); v.push(sumar(p, escalar(r, h * talla))); color.push(tono(c, k)); }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const q = a0 + i * 5 + k, x = [q, q + 5, q + 6, q + 1]; caras.push(s > 0 ? x : x.reverse()); }
  }
  return coser(v, color, caras, "tela");
}

/** La hoja del cuello descansa encima de la correa: se levanta lo justo y vuelve a bajar a los lados. */
function pasarSobre(v: Vector[], correas: Pieza[], fuera: (p: Vector) => Vector, w: number, talla: number) {
  // Se muestrea la cara de cada tramo, porque son largos y sus esquinas solas dejarían huecos; lo que está lejos del cuello no cuenta.
  const puntos: number[] = [], cerca = .05 * talla, min = [0, 1, 2].map(k => Math.min(...v.map(p => p[k])) - cerca), max = [0, 1, 2].map(k => Math.max(...v.map(p => p[k])) + cerca);
  for (const p of correas) for (const q of p.caras) if (q.length === 4 && [0, 1, 2].every(k => q.some(i => p.vertices[i][k] > min[k]) && q.some(i => p.vertices[i][k] < max[k])))
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const x = mezcla(mezcla(p.vertices[q[0]], p.vertices[q[1]], a / 4), mezcla(p.vertices[q[3]], p.vertices[q[2]], a / 4), b / 4); if (x.every((c, k) => c > min[k] && c < max[k])) puntos.push(...x); }
  if (!puntos.length) return;
  const radio = (.030 * talla) ** 2;
  const sube = v.map((p, i) => {
    if (i % w <= 3) return 0;
    const [dx, dy, dz] = unidad(sumar(fuera(p), [0, 0, 1])); let alto = 0;
    for (let k = 0; k < puntos.length; k += 3) {
      const x = puntos[k] - p[0], y = puntos[k + 1] - p[1], z = puntos[k + 2] - p[2], h = x * dx + y * dy + z * dz, l2 = x * x + y * y + z * z - h * h;
      if (l2 < radio && Math.abs(h) < cerca) alto = Math.max(alto, (h + .0035 * talla) * (1 - paso(.012, .030, Math.sqrt(Math.max(0, l2)) / talla)));
    }
    return alto;
  });
  for (let vuelta = 0; vuelta < 2; vuelta++) { const antes = sube.slice(); antes.forEach((x, i) => { const k = i % w; if (k <= 3) return; const l = [antes[i - w], antes[i + w], k > 4 ? antes[i - 1] : undefined, k < w - 1 ? antes[i + 1] : undefined].filter((y): y is number => y !== undefined); sube[i] = Math.max(x, l.reduce((s, y) => s + y, 0) / l.length); }); }
  sube.forEach((h, i) => { if (h) v[i] = sumar(v[i], escalar(unidad(sumar(fuera(v[i]), [0, 0, 1])), h)); });
}

function hacerCuello(corte: Corte, mc: Marco, talla: number, c: Rgb, fina: boolean, tela: (t: number, z: number) => Vector, correas: Pieza[] = [], bordeDe = bordeEscote): Prenda[] {
  const eje = mc(0, -.010 * talla, 0), arriba = unidad(restar(mc(0, 0, 1), mc(0, 0, 0)));
  const haciaFuera = (p: Vector) => { const q = restar(p, eje); return unidad(restar(q, escalar(arriba, producto(q, arriba)))); };
  // Altura a la que se llega bajando unos metros por la tela: el ancho de la hoja es parejo aunque el hombro sea casi plano.
  const bajar = (t: number, metros: number) => {
    let z = 1.486, p = tela(t, z), falta = metros * talla;
    for (let k = 0; k < 90; k++) { const q = tela(t, z - .0012), l = largo(restar(q, p)); if (l >= falta) return z - .0012 * falta / l; falta -= l; z -= .0012; p = q; }
    return z;
  };
  if (corte === "camiseta") {
    // Cuello redondo de punto: banda de 2 cm con costura abajo y canto doblado arriba.
    const C = fina ? 72 : 40, m: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [] };
    // La costura baja pareja: el ancho se promedia con el de los lados para que no haga pico en el pecho.
    const costura = (ancho: number) => { const z = Array.from({ length: C }, (_, j) => bajar(j * VUELTA / C, ancho)), R = Math.round(C / 9); return z.map((_, j) => { let suma = 0, peso = 0; for (let k = -R; k <= R; k++) { const w = 1 + Math.cos(Math.PI * k / (R + 1)); suma += w * z[(j + k + C) % C]; peso += w; } return suma / peso; }); };
    for (const [ancho, h, dentro, k] of [[.0212, .0001, 0, .72], [.0200, .0016, 0, .90], [.0150, .0024, 0, 1.0], [.0070, .0026, 0, 1.0], [0, .0026, .0008, 1.02], [0, .0034, .0030, .98], [0, .0020, .0046, .80], [0, -.0040, .0046, .55], [0, -.0070, .0040, .45]] as const) {
      const alturas = costura(ancho);
      for (let j = 0; j < C; j++) { const t = j * VUELTA / C, p = tela(t, alturas[j]), r = haciaFuera(p); m.v.push(sumar(p, sumar(escalar(unidad(sumar(arriba, escalar(r, .6))), h * talla), escalar(r, -dentro * talla)))); m.color.push(tono(c, k * .95 * (ancho > .005 && ancho < .0205 && j % 2 ? .975 : 1))); m.uv.push([0, 0]); }
      m.filas++;
    }
    return [prenda(m, "tela")];
  }
  // El pie abraza el cuello, dobla en un filo y la hoja cae hasta la punta. Abierto, la costura baja por el escote.
  const salida: Prenda[] = [], N = fina ? 44 : 24, cerrado = corte === "elegante", M = fina ? 15 : 11, FIN = 1.448;
  for (const s of [1, -1]) {
    const v: Vector[] = [], color: Rgb[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, punta = paso(.52, 1, u);
      let d: number, zB = 1.486;
      if (cerrado) d = Math.PI + ((s > 0 ? -.070 : .020) - Math.PI) * u; // un pie monta sobre el otro, como al abotonar
      else if (u < .60) d = Math.PI + (1.12 - Math.PI) * u / .60;
      else { zB = 1.486 - (1.486 - FIN) * ((u - .60) / .40) ** 1.25; d = bordeDe(zB); }
      const t = FRENTE + s * d, alto = cerrado ? .029 - .006 * punta : .029 - .0235 * paso(.45, .95, u);
      const base0 = tela(t, zB - .0004), r = haciaFuera(base0), base = cerrado && s > 0 ? sumar(base0, escalar(r, .0026 * talla * paso(.80, .97, u))) : base0, tumba = cerrado ? .10 * punta : .75 * paso(.50, .95, u);
      const sale = unidad(sumar(escalar(arriba, 1 - tumba), escalar(r, tumba * .8 - .10 * (1 - punta)))), cima = sumar(base, escalar(sale, alto * talla));
      const d2 = d + (cerrado ? .36 : .34) * paso(.50, 1, u) ** 1.2, zO = bajar(FRENTE + s * d2, cerrado ? .022 + .026 * paso(.50, 1, u) ** 1.3 : .022 + .054 * paso(.45, 1, u) ** 1.3), fin = tela(FRENTE + s * d2, zO), rFin = haciaFuera(fin);
      const orilla = sumar(fin, escalar(unidad(sumar(rFin, escalar(arriba, .9))), (cerrado ? .0100 : .0045) * talla));
      for (let k = 0; k <= M; k++) {
        if (k <= 3) { const w = k / 3; v.push(sumar(sumar(base, escalar(sale, (alto * w - .004 * (1 - w)) * talla)), escalar(r, -.0016 * Math.sin(Math.PI * w) * talla))); color.push(tono(c, .62 + .26 * w)); continue; }
        // Doblez de 2 mm de radio y caída recta, apoyada en el pecho cuando el cuello está abierto.
        const w = (k - 3) / (M - 3), recta = mezcla(cima, orilla, w), apoyo = tela(FRENTE + s * (d + (d2 - d) * w), zB + (zO - zB) * w), rA = haciaFuera(apoyo), sobre = sumar(apoyo, escalar(unidad(sumar(rA, escalar(arriba, .9))), (cerrado ? .0095 : .0052) * talla));
        const libre = mezcla(recta, sobre, paso(.55, .95, u) * paso(0, .35, w)), filo = .0046 * Math.min(1, w * 5) * (1 - .45 * w) + .0030 * Math.sin(Math.PI * w), sube = .0016 * Math.exp(-((w / .10) ** 2));
        v.push(sumar(libre, sumar(escalar(haciaFuera(libre), filo * talla), escalar(arriba, sube * talla)))); color.push(tono(c, w > .80 && w < .90 ? .93 : 1.02));
      }
    }
    pasarSobre(v, correas, haciaFuera, M + 1, talla);
    // Dorso de la hoja, para que el canto se vea grueso.
    const w = M + 1, indices: number[] = [], total = v.length, normal: Vector[] = v.map(() => [0, 0, 0]);
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
      const a = i * w + k, q = [a, a + w, a + w + 1, a + 1];
      if (s < 0) q.reverse();
      indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      const nn = cruz(restar(v[q[2]], v[q[0]]), restar(v[q[3]], v[q[1]]));
      for (const x of q) normal[x] = sumar(normal[x], nn);
    }
    const nU = normal.map(x => largo(x) > 1e-12 ? unidad(x) : arriba);
    const v2 = v.map((p, i) => sumar(p, escalar(nU[i], -.0020 * talla))), ind2: number[] = [];
    for (let i = 0; i < indices.length; i += 3) ind2.push(total + indices[i], total + indices[i + 2], total + indices[i + 1]);
    // Canto entre las dos caras.
    const borde: number[] = [];
    for (let i = 0; i < N; i++) borde.push(i * w + M);
    for (let k = M; k > 0; k--) borde.push(N * w + k);
    borde.push(N * w);
    for (let i = 0; i < borde.length - 1; i++) { const a = borde[i], b = borde[i + 1]; ind2.push(a, a + total, b + total, a, b + total, b, a, b + total, a + total, a, b, b + total); }
    salida.push({ v: [...v, ...v2], n: [...nU, ...nU.map(x => escalar(x, -1))], color: [...color, ...color.map((x, i) => i % w <= 3 ? tono(c, .86) : tono(x, .6))], uv: [...v, ...v2].map(() => [0, 0]), indices: [...indices, ...ind2], tipo: "tela" });
  }
  return salida;
}

function hacerPierna(p: Pieza, lado: number, c: Rgb, talla: number, corte: Corte, fina: boolean, dado: () => number, falda = false): Malla {
  let sec = aros(p);
  const flexionada = !!p.piernaFlexionada;
  if (flexionada) sec = sec.slice().reverse();
  let h: number[];
  if (flexionada) {
    // Altura equivalente: distancia recorrida desde el tobillo.
    h = [.071]; for (let i = 1; i < sec.length; i++) h.push(h[i - 1] + Math.max(.004, largo(restar(media(sec[i]), media(sec[i - 1]))) / talla));
  } else h = [.071, .29, .50, .74, .90, 1.0];
  if (h.length !== sec.length) h = sec.map((_, i) => .071 + .93 * i / (sec.length - 1));
  const m = muestreador(sec, h), C = fina ? 80 : 44, filas = Math.round(104 * (fina ? 1 : .6)), fin = h.at(-1)!;
  const R = .075, P = VUELTA * R, F = .75 * P, E = .25 * P, pl: Pliegue[] = [], j = () => (dado() - .5) * .02;
  const tr = (ax: number, ay: number, bx: number, by: number, ancho: number, alto: number, curva = 0) => pl.push({ a: [ax, ay], b: [bx, by], ancho, alto, curva });
  const int = lado > 0 ? .5 * P : 0, ext = lado > 0 ? 0 : .5 * P, haciaInt = lado > 0 ? -1 : 1;
  if (!flexionada) {
    // Entrepierna: rayos que salen del tiro hacia el muslo.
    tr(int - haciaInt * .02, .845, F - haciaInt * .03, .775, .012, .0066, .006);
    tr(int - haciaInt * .015, .79, F + haciaInt * .03, .635, .012, .0050, .010);
    tr(F - .05, .905, F + .06, .885, .010, .0046, .004);
    tr(int - haciaInt * .01, .815, F + haciaInt * .01, .70, .013, .0052, .008);
    tr(int, .87, F - haciaInt * .07, .855, .011, .0044);
    tr(int + haciaInt * .02, .84, E, .76, .013, .0052, -.006);
    tr(int + haciaInt * .02, .80, E + haciaInt * .02, .68, .013, .0046, -.006);
    // Rodilla: la tela se dobla atrás y se tensa adelante.
    for (const [y, k] of [[.55, .9], [.505, 1.1], [.462, .9]]) { tr(E - .10 + j(), y + .012, E + .005, y + j(), .010, .0050 * k, .004); tr(E + .10 + j(), y + .016, E - .005, y + j(), .010, .0050 * k, -.004); }
    tr(F - .06, .575 + j(), F + .055, .545 + j(), .013, .0042, .008); tr(F + .06, .47 + j(), F - .05, .435 + j(), .013, .0040, -.008);
  } else {
    const rod = .071 + .54;
    for (const y of [-.05, -.015, .02, .055]) { tr(E - .11, rod + y + .012, E + .005, rod + y, .010, .0050, .004); tr(E + .11, rod + y + .012, E - .005, rod + y, .010, .0050, -.004); }
  }
  // Pantorrilla y caída sobre el zapato.
  tr(F + .10, .40 + j(), F - .03, .24 + j(), .015, .0040, .010); tr(E + .06, .36 + j(), E - .06, .20 + j(), .015, .0042, -.010);
  for (const [x, y, dx, dy, k] of [[0, .165, .15, .030, 1], [.17, .200, -.15, .024, .9], [.30, .160, .14, .034, 1], [.05, .118, .15, .016, 1.1], [.24, .112, .15, .020, 1.1]]) tr(x + j(), y, x + dx, y + dy + j(), .0095, .0052 * k, .006 * (dado() - .5));
  const recto = corte === "elegante" ? .92 : corte === "camiseta" ? .95 : .97, r0 = m(.071), radio = largo(restar(r0.punto(0), r0.centro)) / talla, ruedo = .0575 * recto / Math.max(.02, radio);
  const malla: Malla = { filas: 0, columnas: C, v: [], color: [], uv: [], alcance: [] };
  // Sentado, el muslo termina en una curva que queda bajo la cadera.
  const cupula = flexionada ? 7 : 0;
  for (let k = -2; k < filas + cupula; k++) {
    const giro = Math.max(0, k - filas + 1) / Math.max(1, cupula) * Math.PI / 2;
    for (let i = 0; i < C; i++) {
      const t = i * VUELTA / C, frente = Math.max(0, -Math.sin(t)), s = Math.min(1, Math.max(0, k) / (filas - 1)), z0 = falda ? .071 : .046 + .020 * frente, z = z0 + (fin - z0) * s;
      const { centro, punto } = m(z), d = restar(punto(t), centro), l = largo(d);
      // Bota recta: el tobillo no se ciñe como en una sudadera.
      const f = falda ? 1.02 : 1 + (ruedo - 1) * paso(.56, .10, z) - .045 * campana((z - .49) / .13) + .02 * campana((z - .36) / .07) * Math.max(0, Math.sin(t)) - .13 * paso(.90, .99, z) - (flexionada ? .10 * paso(fin - .16, fin, z) : 0);
      // De dril, el ruedo va doblado hacia afuera.
      const vuelta = corte === "camiseta" && !falda ? paso(z0 + .040, z0 + .034, z) : 0;
      const alto = falda ? 0 : relieve(pl, t * R, z, P) * 1.5 * (1 - .8 * vuelta) + .0036 * vuelta, adentro = k < 0 ? .10 * -k : 0;
      const p = sumar(centro, escalar(d, (f * (1 - adentro) + alto * talla / l) * Math.max(.02, Math.cos(giro))));
      // El ruedo se recuesta en el talón del zapato.
      const atras = falda ? 0 : .023 * talla * paso(.34, .05, z);
      if (atras) { const d0 = unidad(restar(m(.071).punto(.75 * VUELTA), m(.071).centro)); for (let e = 0; e < 3; e++) p[e] -= d0[e] * atras; }
      malla.v.push(giro ? sumar(p, escalar(unidad(restar(centro, m(fin - .03).centro)), .055 * talla * Math.sin(giro))) : p);
      malla.color.push(tono(c, adentro ? .5 : vuelta ? 1.10 : 1 + Math.max(-.30, Math.min(.05, alto * 27))));
      malla.uv.push([(lado > 0 ? t : (VUELTA * 1.5 - t)) / VUELTA % 1.0001, z]);
      malla.alcance!.push(paso(.66, .76, z));
    }
    malla.filas++;
  }
  void ext;
  // Al invertir las secciones la cara exterior queda al revés.
  if (flexionada && !haciaAfuera(malla)) {
    const gira = <T>(l: T[]) => l.map((_, i) => { const k = Math.floor(i / C); return l[k * C + (C - i % C) % C]; });
    malla.v = gira(malla.v); malla.color = gira(malla.color); malla.uv = gira(malla.uv);
  }
  return malla;
}

/** Falda de alguien sentado: una sola tela tensada sobre los dos muslos, que cae después de las rodillas. */
function faldaSentada(piernas: Pieza[], c: Rgb, talla: number, fina: boolean): Malla {
  const m = piernas.map(p => {
    const sec = aros(p).slice().reverse(), h = [0];
    for (let i = 1; i < sec.length; i++) h.push(h[i - 1] + largo(restar(media(sec[i]), media(sec[i - 1]))) / talla);
    return { en: muestreador(sec, h), fin: h.at(-1)! };
  });
  const D = fina ? 96 : 56, filas = fina ? 46 : 28, malla: Malla = { filas: 0, columnas: D, v: [], color: [], uv: [] };
  for (let k = -2; k < filas + 7; k++) {
    // s: 0 en el ruedo, 1 en la cadera; después, la curva que cierra bajo la espalda.
    const s = Math.min(1, Math.max(0, k) / (filas - 1)), giro = Math.max(0, k - filas + 1) / 7 * Math.PI / 2;
    const cortes2 = m.map(x => { const z = x.fin * s; return { ...x.en(z), antes: x.en(Math.max(0, z - .02)).centro, luego: x.en(Math.min(x.fin, z + .02)).centro }; });
    const o = escalar(sumar(cortes2[0].centro, cortes2[1].centro), .5), eje = unidad(sumar(restar(cortes2[0].luego, cortes2[0].antes), restar(cortes2[1].luego, cortes2[1].antes)));
    const x0 = restar(cortes2[1].centro, cortes2[0].centro), X = unidad(restar(x0, escalar(eje, punto3(x0, eje)))), Y = cruz(eje, X);
    const plano: [number, number][] = [];
    for (const q of cortes2) for (let i = 0; i < 28; i++) { const d = restar(q.punto(i * VUELTA / 28), o); plano.push([punto3(d, X), punto3(d, Y)]); }
    const borde = envolvente(plano);
    for (let i = 0; i < D; i++) {
      const t = i * VUELTA / D, dx = Math.cos(t), dy = Math.sin(t);
      let l = 0;
      for (let j = 0; j < borde.length; j++) {
        const a = borde[j], b = borde[(j + 1) % borde.length], ex = b[0] - a[0], ey = b[1] - a[1], det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-12) continue;
        const w = (a[0] * ey - a[1] * ex) / det, u = (a[0] * dy - a[1] * dx) / det;
        if (w > l && u >= -1e-6 && u <= 1 + 1e-6) l = w;
      }
      const onda = Math.sin(11 * t + .6) * .0035 * paso(.5, 0, s), g = (l + (.010 + onda) * talla) * (k < 0 ? 1 + .05 * k : 1) * Math.max(.02, Math.cos(giro));
      malla.v.push(sumar(o, sumar(sumar(escalar(X, dx * g), escalar(Y, dy * g)), escalar(eje, .055 * talla * Math.sin(giro)))));
      malla.color.push(tono(c, k < 0 ? .5 : 1)); malla.uv.push([0, 0]);
    }
    malla.filas++;
  }
  return malla;
}

const punto3 = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Contorno convexo de unos puntos en el plano. */
function envolvente(p: [number, number][]) {
  const o = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), giro = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const mitad = (l: [number, number][]) => { const r: [number, number][] = []; for (const q of l) { while (r.length > 1 && giro(r.at(-2)!, r.at(-1)!, q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
  return [...mitad(o), ...mitad(o.reverse())];
}

function haciaAfuera(m: Malla) {
  const k = m.filas >> 1, c = m.columnas, n = normales(m), centro = media(m.v.slice(k * c, k * c + c));
  let s = 0; for (let j = 0; j < c; j++) s += producto(n[k * c + j], restar(m.v[k * c + j], centro));
  return s > 0;
}

function hebilla(torso: ReturnType<typeof muestreador>, talla: number): Prenda {
  const { centro, punto } = torso(1.017), f = .75 * VUELTA, d = restar(punto(f), centro), l = largo(d), frente = unidad(d);
  const lateral = unidad(restar(punto(f + .12), punto(f - .12))), arriba = unidad(cruz(lateral, frente)), sube = arriba[2] < 0 ? escalar(arriba, -1) : arriba;
  const o = sumar(centro, escalar(d, .952 + .0075 * talla / l)), v: Vector[] = [], n: Vector[] = [], indices: number[] = [];
  const pto = (x: number, y: number, z: number) => sumar(o, escalar(sumar(sumar(escalar(lateral, x), escalar(sube, y)), escalar(frente, z)), talla));
  // Marco rectangular con canto: contorno exterior e interior.
  const ex = [[-.024, -.019], [.024, -.019], [.024, .019], [-.024, .019]], inn = ex.map(([x, y]) => [x * .72, y * .66]);
  for (const [x, y] of ex) { v.push(pto(x, y, 0)); n.push(unidad(sumar(sumar(escalar(lateral, x * 30), escalar(sube, y * 30)), escalar(frente, .3)))); }
  for (const [x, y] of ex) { v.push(pto(x * .94, y * .94, .003)); n.push(unidad(sumar(sumar(escalar(lateral, x * 14), escalar(sube, y * 14)), frente))); }
  for (const [x, y] of inn) { v.push(pto(x, y, .003)); n.push(unidad(sumar(sumar(escalar(lateral, -x * 14), escalar(sube, -y * 14)), frente))); }
  for (const [x, y] of inn) { v.push(pto(x, y, -.001)); n.push(frente); }
  const gira = producto(cruz(lateral, sube), frente) > 0;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const a = r * 4 + i, b = r * 4 + (i + 1) % 4, q = [a, b, b + 4, a + 4]; if (!gira) q.reverse(); indices.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  return { v, n, color: v.map(() => [214, 206, 188]), uv: v.map(() => [0, 0]), indices, tipo: "metal" };
}
