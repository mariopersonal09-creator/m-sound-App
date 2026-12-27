import type { Cabeza } from "./stage-plot-cabeza.ts";
import { impreso, type Impreso } from "./stage-plot-gl-texturas.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import { tejerFilas, tubo, type Rejilla } from "./stage-plot-rejilla.ts";

// Sombreros y gafas del visor realista, calzados a la cabeza: la horma nace del
// contorno del cráneo, la banda baja hasta la frente y el ala tiene su caída.
// Medidas en metros sobre la cabeza en reposo; quien dibuja la lleva a la pose.

type Rgb = [number, number, number];
export interface Tocado extends Rejilla { textura?: Impreso; acabado: "tela" | "paja" | "montura" | "oro" }
const VUELTA = 2 * Math.PI;
const rgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const tono = (c: Rgb, k: number): Rgb => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const campana = (d: number, w: number) => Math.exp(-((d / w) ** 2));
const perfil = (l: readonly (readonly [number, number])[], x: number) => {
  if (x <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, va] = l[i - 1], [b, vb] = l[i]; return va + (vb - va) * (x - a) / (b - a); }
  return l.at(-1)![1];
};

/** Contorno de la frente a la nuca y plano de la banda: más alta en la frente que atrás. */
const horma = (mujer: boolean, cabello: string) => {
  const pelo = cabello === "sin cabello" || cabello === "rapado" ? .002 : .005;
  return { rx: (mujer ? .076 : .080) + pelo, ry: (mujer ? .091 : .096) + pelo, cy: mujer ? .004 : .010, z: 1.674 };
};
type Horma = ReturnType<typeof horma>;
/** Punto del sombrero: ángulo, distancia por fuera de la banda y altura sobre ella. */
const punto = (h: Horma, a: number, fuera: number, alto: number): Vector => {
  const y = h.cy + h.ry * Math.sin(a);
  return [(h.rx + fuera) * Math.cos(a), h.cy + (h.ry + fuera) * Math.sin(a), h.z - .11 * y + alto];
};
/** Punto de la copa: igual, pero encogido hacia el centro. */
const enCopa = (h: Horma, a: number, k: number, alto: number, hundido = 0): Vector => [h.rx * k * Math.cos(a), h.cy + h.ry * k * Math.sin(a), h.z - .11 * (h.cy + h.ry * k * Math.sin(a)) + alto - hundido];

function superficie(C: number, filas: number, de: (a: number, i: number) => { p: Vector; c: Rgb; uv?: [number, number] }, acabado: Tocado["acabado"], textura?: Impreso, vueltas = 0): Tocado {
  const v: Vector[] = [], col: Rgb[] = [], uv: [number, number][] = [];
  for (let i = 0; i < filas; i++) for (let j = 0; j < C; j++) { const a = j * VUELTA / C, r = de(a, i); v.push(r.p); col.push(r.c); uv.push(r.uv ?? [0, 0]); }
  return { ...tejerFilas(v, col, C, filas, uv, vueltas), textura, acabado };
}
/** Ala con canto: cara de abajo, borde y cara de arriba. */
function ala(h: Horma, C: number, ancho: number, grosor: number, caida: (a: number, t: number) => number, color: (t: number, arriba: boolean, a: number) => Rgb, acabado: Tocado["acabado"], textura?: Impreso, vueltas = 0) {
  const N = 9, ts = Array.from({ length: N }, (_, i) => i / (N - 1));
  const filas: { t: number; dz: number; arriba: boolean; extra?: number }[] = [...ts.map(t => ({ t, dz: -grosor / 2, arriba: false })), { t: 1, dz: 0, arriba: true, extra: grosor * .45 }, ...ts.slice().reverse().map(t => ({ t, dz: grosor / 2, arriba: true }))];
  return superficie(C, filas.length, (a, i) => {
    const { t, dz, arriba, extra = 0 } = filas[i];
    return { p: punto(h, a, t * ancho - .003 * (1 - t) + extra, caida(a, t) + dz), c: color(t, arriba, a), uv: [a / VUELTA * vueltas, .02 + .96 * t] };
  }, acabado, textura, vueltas);
}

const lienzo = (w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void) => () => {
  if (typeof document === "undefined") return;
  const m = document.createElement("canvas"); m.width = w; m.height = h;
  const c = m.getContext("2d"); if (!c) return;
  pintar(c); return m;
};
const PAJA = "#ecdfbd", TINTA = "#2a211c";
/** Trenza de caña flecha: puntadas en espiga, parejas y sin luz propia. */
const trenza = (c: CanvasRenderingContext2D, y0: number, y1: number, w: number, color: string) => {
  c.strokeStyle = color; c.lineWidth = 1.4; const alto = 9;
  for (let y = y0, k = 0; y < y1; y += alto, k++) { c.beginPath(); for (let x = -alto; x < w + alto; x += 8) { c.moveTo(x, y); c.lineTo(x + (k % 2 ? 7 : -7), y + alto); } c.stroke(); }
};
/** Ala del vueltiao: vueltas claras y negras cosidas en espiral, con el ribete oscuro. */
const alaVueltiao = () => impreso("tocado|vueltiao-ala", lienzo(128, 256, c => {
  c.fillStyle = PAJA; c.fillRect(0, 0, 128, 256);
  c.fillStyle = TINTA;
  for (const [a, b] of [[.13, .20], [.27, .30], [.40, .50], [.58, .61], [.70, .80], [.87, .895], [.955, 1]]) c.fillRect(0, a * 256, 128, (b - a) * 256);
  // Pinta de dientes entre dos vueltas negras.
  for (const [y, h] of [[.31, .08], [.62, .07]]) for (let x = 0; x < 128; x += 16) { c.beginPath(); c.moveTo(x, y * 256); c.lineTo(x + 8, (y + h) * 256); c.lineTo(x + 16, y * 256); c.fill(); }
  trenza(c, 0, 256, 128, "#8a704626");
}), true);
/** Copa del vueltiao: cinta de rombos, pintas zenúes y vueltas lisas hasta la plantilla. */
const copaVueltiao = () => impreso("tocado|vueltiao-copa", lienzo(128, 512, c => {
  const y = (t: number) => 512 * (1 - t);
  c.fillStyle = PAJA; c.fillRect(0, 0, 128, 512);
  const franja = (a: number, b: number, color = TINTA) => { c.fillStyle = color; c.fillRect(0, y(b), 128, y(a) - y(b)); };
  const rombo = (x: number, t: number, rx: number, rt: number, color: string) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - rx, y(t)); c.lineTo(x, y(t + rt)); c.lineTo(x + rx, y(t)); c.lineTo(x, y(t - rt)); c.fill(); };
  franja(0, .035); franja(.06, .22);
  for (let x = 0; x <= 128; x += 32) { rombo(x, .14, 15, .066, PAJA); rombo(x, .14, 8, .036, TINTA); rombo(x + 16, .14, 4, .018, PAJA); }
  franja(.245, .262); franja(.40, .417);
  // Dos hileras de triángulos enfrentados, como el pecho de grillo.
  c.fillStyle = TINTA;
  for (let x = 0; x < 128; x += 32) { c.beginPath(); c.moveTo(x + 2, y(.275)); c.lineTo(x + 30, y(.275)); c.lineTo(x + 16, y(.325)); c.fill(); c.beginPath(); c.moveTo(x + 2, y(.387)); c.lineTo(x + 30, y(.387)); c.lineTo(x + 16, y(.337)); c.fill(); }
  franja(.47, .56);
  for (let x = 8; x < 128; x += 16) rombo(x, .515, 6, .030, PAJA);
  franja(.60, .615); franja(.70, .725); franja(.80, .815); franja(.90, .925);
  trenza(c, 0, 512, 128, "#8a704626");
}), true);
/** Paño de espiga para la boina: tono sobre tono. */
const espiga = () => impreso("tocado|espiga", lienzo(64, 64, c => {
  c.fillStyle = "#ffffff00"; c.clearRect(0, 0, 64, 64); c.lineWidth = 2.6;
  for (let x = 0; x < 64; x += 16) for (let y = -16; y < 80; y += 8) { const s = (x / 16) % 2 ? 1 : -1; c.strokeStyle = (y / 8) % 2 ? "#0000002c" : "#ffffff20"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y + 9 * s); c.stroke(); }
}), true);

function vueltiao(h: Horma, C: number): Tocado[] {
  const blanco: Rgb = [255, 255, 255], hastaArriba = .121, V = 12;
  const copa = superficie(C, 20, (a, i) => {
    const s = i / 19, alto = s < .68 ? .100 * s / .68 : .100 + (hastaArriba - .100) * Math.sin((s - .68) / .32 * Math.PI / 2);
    const k = s < .68 ? 1.035 - .075 * (s / .68) ** 2 : .96 * Math.sqrt(Math.max(0, 1 - ((s - .68) / .32) ** 2));
    // Hendidura suave de la copa, de adelante hacia atrás.
    const x = k * Math.cos(a), hueco = .011 * campana(x, .30) * paso(.70, 1, s);
    return { p: enCopa(h, a, k, alto, hueco), c: blanco, uv: [a / VUELTA * V, 1 - (.01 + .98 * s)] };
  }, "paja", copaVueltiao(), V);
  const caida = (a: number, t: number) => .004 + (.034 * Math.cos(a) ** 2 - .008 * Math.sin(a) ** 2) * t ** 1.8;
  return [ala(h, C, .092, .0036, caida, (_t, arriba) => arriba ? blanco : [214, 208, 196], "paja", alaVueltiao(), V * 2), copa];
}

function fedora(h: Horma, C: number): Tocado[] {
  const fieltro = rgb("#8c745c"), cinta = rgb("#3a2c26");
  const cuerpo = superficie(C, 18, (a, i) => {
    const s = i / 17, alto = s < .66 ? .094 * s / .66 : .094 + .018 * Math.sin((s - .66) / .34 * Math.PI / 2), k0 = s < .66 ? 1.03 - .10 * (s / .66) ** 1.6 : .93 * Math.sqrt(Math.max(0, 1 - ((s - .66) / .34) ** 2));
    // Pellizcos del frente y hendidura en gota.
    const lado = Math.abs(Math.atan2(Math.cos(a), -Math.sin(a))), pellizco = campana(lado - .62, .26) * paso(.30, .62, s) * (1 - paso(.80, 1, s)), k = k0 - .13 * pellizco;
    const x = k * Math.cos(a), y = k * Math.sin(a), gota = campana(x, .30) * paso(.62, .95, s) * paso(1.0, .55, y);
    return { p: enCopa(h, a, k, alto - .010 * paso(-.2, .9, y) * s, .026 * gota), c: tono(fieltro, 1 - .10 * pellizco - .12 * gota) };
  }, "tela");
  const banda = superficie(C, 6, (a, i) => {
    const [alto, f, k] = ([[.001, .0002, .7], [.002, .0030, 1], [.012, .0032, 1.04], [.024, .0030, 1.04], [.034, .0024, 1], [.0345, -.001, .7]] as const)[i];
    // Lazo plano a la izquierda del músico.
    const d = Math.atan2(Math.sin(a), Math.cos(a)), lazo = paso(.23, .19, Math.abs(d)), nudo = campana(d, .035);
    return { p: punto(h, a, h.rx * (.030 - .012 * alto / .034) + f + .0035 * lazo + .002 * nudo, alto), c: tono(cinta, k * (1 - .35 * campana(Math.abs(d) - .21, .02) + .22 * nudo)) };
  }, "tela");
  const caida = (a: number, t: number) => .003 + (.010 * Math.cos(a) ** 2 + (Math.sin(a) < 0 ? -.013 : .015) * Math.sin(a) ** 2) * t ** 1.5;
  return [ala(h, C, .064, .0042, caida, (t, arriba) => tono(fieltro, (arriba ? 1 : .74) * (t > .96 ? .82 : 1)), "tela"), cuerpo, banda];
}

/** Boina plana: cuerpo que cae sobre una visera corta, en paño de espiga. */
function boina(h: Horma, C: number): Tocado[] {
  const lana = rgb("#857a69"), V = 22;
  const cuerpo = superficie(C, 18, (a, i) => {
    const s = i / 17, frente = Math.max(0, -Math.sin(a)), atras = Math.max(0, Math.sin(a)), vuelo = .012 + .026 * frente ** 1.5 - .002 * atras, corte = .34;
    const sube = Math.min(1, s / corte), q = s < corte ? 1 : Math.max(0, 1 - (s - corte) / (1 - corte));
    const f = vuelo * Math.sin(sube * Math.PI / 2), alto = .026 * sube * (1 - .45 * frente ** 2), techo = s < corte ? 0 : (.098 - .026) * (1 - q ** 2.1) ** .72;
    const [x, y] = [(h.rx + f) * q * Math.cos(a), h.cy + (h.ry + f) * q * Math.sin(a)];
    const costura = campana(Math.cos(a) * q, .045) * paso(corte, corte + .1, s);
    return { p: [x, y, h.z - .11 * y + alto + techo - .0012 * costura], c: tono(lana, (i === 0 ? .55 : 1) * (1 - .22 * costura)), uv: [a / VUELTA * V, s * 9] };
  }, "tela", espiga(), V);
  return [visera(h, C, lana, .054, .004, .020, .92), cuerpo];
}
function gorra(h: Horma, C: number, camisa: Rgb): Tocado[] {
  const cuerpo = superficie(C, 18, (a, i) => {
    const s = i / 17, t = s * Math.PI / 2, frente = Math.max(0, -Math.sin(a)), k = (1.03 + .015 * frente) * Math.cos(t) ** .62, alto = .100 * Math.sin(t) ** (1.12 - .22 * frente);
    // Seis paños cosidos y los ojetes de ventilación.
    const g = ((a / VUELTA * 6 + .5) % 1 - .5) * VUELTA / 6, costura = campana(g * Math.cos(t), .030) * (s > .03 ? 1 : 0), ojete = campana(Math.hypot((Math.abs(g) - .26) * .09, alto - .072), .0035);
    return { p: enCopa(h, a, i === 17 ? 0 : k, alto - .0014 * costura), c: tono(camisa, (i === 0 ? .6 : 1) * (1 - .24 * costura - .3 * ojete)) };
  }, "tela");
  return [visera(h, C, tono(camisa, .84), .064, .030, .006, 1), cuerpo, boton(h, camisa, .1005)];
}
/** Visera curva: nace en la frente, avanza y baja a los lados. */
function visera(h: Horma, C: number, c: Rgb, avance: number, comba: number, cae: number, abre: number): Tocado {
  const filas = [[0, -1], [.35, -1], [.7, -1], [.95, -1], [1, 0], [.95, 1], [.7, 1], [.35, 1], [0, 1]] as const, n = Math.round(C / 2);
  const v: Vector[] = [], col: Rgb[] = [];
  // Cada columna es un corte del canto; las dos puntas mueren contra la banda.
  for (const [t, cara] of filas) for (let j = 0; j <= n; j++) {
    const u = -1 + 2 * j / n, a = -Math.PI / 2 + u * 1.02 * abre, sale = avance * Math.max(0, 1 - Math.abs(u) ** 2.4) ** .8, p = punto(h, a, .001 + sale * t, 0);
    p[2] += .004 - cae * t ** 1.3 * sale / avance - comba * (Math.sin(u * 1.02 * abre) ** 2) * (.35 + .65 * t * sale / avance) + cara * .0022;
    v.push(p); col.push(tono(c, cara < 0 ? .55 : t > .9 ? .86 : 1 - .10 * campana(t - .72, .05)));
  }
  return { ...tejerFilas(v, col, n + 1, filas.length), acabado: "tela" };
}
const boton = (h: Horma, c: Rgb, alto: number): Tocado => superficie(12, 4, (a, i) => {
  const [r, z] = ([[.0075, -.002], [.0075, .0015], [.005, .0032], [0, .0038]] as const)[i];
  return { p: [r * Math.cos(a), h.cy + r * Math.sin(a), h.z - .11 * h.cy + alto + z], c: tono(c, .9) };
}, "tela");

/** Montura de pasta a escala del rostro, con los ojos a la vista. */
function gafas(mujer: boolean, pielOscura: boolean, fina: boolean): Tocado[] {
  const oro = pielOscura, c = rgb(oro ? "#d8b765" : "#3a2620"), acabado = oro ? "oro" as const : "montura" as const, n = fina ? 40 : 24, lados = fina ? 8 : 6, salida: Tocado[] = [];
  const cx = mujer ? .0325 : .0335, aX = .0252, aZ = .0198, z0 = 1.6365, plano = (x: number) => -.1165 + 5.0 * x * x;
  for (const s of [1, -1]) {
    const pts = Array.from({ length: n + 1 }, (_, i): Vector => { const t = i * VUELTA / n, k = Math.cos(t), q = Math.sin(t), x = cx + aX * Math.sign(k) * Math.abs(k) ** .74 + (q > 0 ? .0018 * q : 0), z = z0 + aZ * Math.sign(q) * Math.abs(q) ** .80; return [s * x, plano(x), z]; });
    const v: Vector[] = [], col: Rgb[] = [];
    pts.forEach((p, i) => {
      const t = i * VUELTA / n, grueso = (oro ? .0013 : .0019) * (1 + (oro ? .2 : .55) * Math.max(0, Math.sin(t))), dx = s * Math.cos(t), dz = Math.sin(t);
      for (let j = 0; j < lados; j++) { const q = j * VUELTA / lados; v.push([p[0] + dx * grueso * Math.cos(q), p[1] + grueso * 1.15 * Math.sin(q), p[2] + dz * grueso * Math.cos(q)]); col.push(c); }
    });
    salida.push({ ...tejerFilas(v, col, lados, n + 1), acabado });
    const r = oro ? .0012 : .0021, x1 = cx + aX;
    salida.push({ ...tubo([[s * (x1 - .001), plano(x1) - .0005, z0 + .0095], [s * (x1 + .0055), plano(x1) + .006, z0 + .0098], [s * .0765, -.050, z0 + .0095], [s * .0810, -.004, z0 + .0085], [s * .0790, .018, z0 - .002], [s * .0755, .030, z0 - .018]], i => r * (i > 3 ? .8 : 1), () => c, lados, [0, 0, 1], .62), acabado });
  }
  const b = cx - aX + .001;
  salida.push({ ...tubo([-1, -.5, 0, .5, 1].map((u): Vector => [u * b, plano(b * u) - .0008, z0 + .0062 + .0026 * (1 - u * u)]), () => oro ? .0012 : .0021, () => c, lados), acabado });
  return salida;
}

/** Altura de la banda del sombrero en un punto de la cabeza: por encima, el cabello queda dentro. */
export function bandaGorro(a: Cabeza["apariencia"]): ((y: number) => number) | undefined {
  if (a.gorro === "ninguno") return;
  const h = horma(a.silueta === "mujer", a.cabello);
  return y => h.z - .11 * y;
}
export function tocadoDe({ apariencia: a }: Cabeza, fina: boolean): Tocado[] {
  const mujer = a.silueta === "mujer", h = horma(mujer, a.cabello), C = fina ? 96 : 48;
  const puesto = a.gorro === "sombrero vueltiao" ? vueltiao(h, C) : a.gorro === "sombrero de ala" ? fedora(h, C) : a.gorro === "boina" ? boina(h, C) : a.gorro === "gorra" ? gorra(h, C, rgb(a.camisa)) : [];
  return a.gafas ? [...puesto, ...gafas(mujer, a.piel === "oscura" || a.piel === "morena", fina)] : puesto;
}
