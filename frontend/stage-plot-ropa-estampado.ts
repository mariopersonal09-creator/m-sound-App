import { esTraje, type Apariencia, type Corte } from "./stage-plot-modelo.ts";
import { impreso, type Impreso } from "./stage-plot-gl-texturas.ts";

export type { Impreso };

// Costuras, botones y bolsillos. Van pintados sobre transparencia: el color y el
// volumen son de la malla. Sin luces ni sombras con dirección.

const HILO = "#00000030", SURCO = "#0000005c", CANTO = "#ffffff1c";
type Ctx = CanvasRenderingContext2D;
const lienzo = (w: number, h: number, pintar: (c: Ctx) => void) => () => {
  if (typeof document === "undefined") return;
  const m = document.createElement("canvas"); m.width = w; m.height = h;
  const c = m.getContext("2d"); if (!c) return;
  c.lineJoin = c.lineCap = "round"; pintar(c); return m;
};
const linea = (c: Ctx, puntos: number[][], color: string, ancho: number, guion?: number[]) => {
  c.strokeStyle = color; c.lineWidth = ancho; c.setLineDash(guion ?? []); c.beginPath();
  puntos.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]);
};
/** Costura: surco, canto que recoge luz pareja y pespunte. */
const costura = (c: Ctx, p: number[][], dx = 0, dy = 0) => {
  linea(c, p, SURCO, 2.6);
  linea(c, p.map(([x, y]) => [x + dx * .35, y + dy * .35]), CANTO, 2.4);
  if (dx || dy) linea(c, p.map(([x, y]) => [x + dx, y + dy]), HILO, 1.8, [6, 4]);
};
const boton = (c: Ctx, x: number, y: number, r: number, tono: string) => {
  const g = c.createRadialGradient(x, y, r * .6, x, y, r * 1.9);
  g.addColorStop(0, "#00000070"); g.addColorStop(1, "#00000000");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.fill();
  c.fillStyle = tono; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = "#0000004d"; c.lineWidth = r * .16; c.beginPath(); c.arc(x, y, r * .72, 0, 7); c.stroke();
  c.fillStyle = "#00000090";
  for (const i of [-1, 1]) for (const j of [-1, 1]) { c.beginPath(); c.arc(x + i * r * .24, y + j * r * .24, r * .12, 0, 7); c.fill(); }
};

const canales = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const claridad = (hex: string) => canales(hex).reduce((s, v) => s + v) / 3;
const matiz = (hex: string, k: number) => "#" + canales(hex).map(v => Math.round(Math.min(255, k < 1 ? v * k : v + (255 - v) * (k - 1))).toString(16).padStart(2, "0")).join("");

type Tela = Required<Apariencia>["tela"];
/**
 * Dibujo de la tela, en claros y oscuros a la vez: el color promedio de la prenda casi no cambia,
 * así que el contraste medido con el color liso sigue valiendo. `mx` y `my` son píxeles por metro.
 */
function dibujoDeTela(c: Ctx, tela: Tela, color: string, ancho: number, alto: number, mx: number, my: number) {
  if (tela === "lisa") return;
  const oscura = claridad(color) < 120, n = (paso: number) => Math.max(1, Math.round(ancho / (paso * mx)));
  if (tela === "rayas") {
    const total = n(.040), w = ancho / total;
    for (let i = 0; i < total; i++) { c.fillStyle = oscura ? "#ffffff42" : "#0000002e"; c.fillRect(i * w, 0, w * .34, alto); c.fillStyle = "#ffffff30"; c.fillRect(i * w + w * .56, 0, w * .12, alto); }
    return;
  }
  if (tela === "cuadros") {
    const total = n(.062), w = ancho / total, h = alto / Math.max(1, Math.round(alto / (.062 * my)));
    c.fillStyle = "#0000002a";
    for (let i = 0; i < total; i++) c.fillRect(i * w, 0, w * .44, alto);
    for (let q = 0; q < alto - 1; q += h) c.fillRect(0, q, ancho, h * .44);
    c.fillStyle = "#ffffff55";
    for (let i = 0; i < total; i++) c.fillRect(i * w + w * .69, 0, w * .07, alto);
    for (let q = 0; q < alto - 1; q += h) c.fillRect(0, q + h * .69, ancho, h * .07);
    return;
  }
  // Flores de cinco pétalos con hojas, en filas corridas para que no se lean en cuadrícula.
  const total = n(.125), w = ancho / total, filas = Math.max(2, 2 * Math.round(alto / (.105 * my) / 2)), h = alto / filas;
  const petalo = claridad(color) > 185 ? matiz(color, .72) : matiz(color, 1.62), hoja = matiz(color, claridad(color) > 185 ? .84 : .74);
  const elipse = (x: number, y: number, rx: number, ry: number, g: number, tono: string) => { c.fillStyle = tono; c.beginPath(); c.ellipse(x, y, rx, ry, g, 0, 7); c.fill(); };
  for (let f = -1; f <= filas; f++) for (let i = -1; i <= total; i++) {
    const F = (f + filas) % filas, I = (i + total) % total, giro = (F * 5 + I * 3) * 1.1, x = (i + (F % 2) / 2 + .10 * Math.sin(I * 7 + F * 3) + .25) * w, y = (f + .5 + .10 * Math.sin(I * 5 + F * 11)) * h, ex = .030 * mx, ey = .030 * my, grande = (I + F) % 3 ? 1 : .72;
    for (const s of [0, 1, 2]) { const g = giro + .5 + s * 2.1; elipse(x + Math.cos(g) * ex * 1.18 * grande, y + Math.sin(g) * ey * 1.18 * grande, ex * .62, ey * .22, g, hoja); }
    for (let k = 0; k < 5; k++) { const g = giro + k * 2 * Math.PI / 5; elipse(x + Math.cos(g) * ex * .50 * grande, y + Math.sin(g) * ey * .50 * grande, ex * .50 * grande, ey * .34 * grande, g, petalo); }
    elipse(x, y, ex * .20, ey * .20, 0, matiz(color, .62));
  }
}

/** Escote en V del chaleco: altura del borde según la distancia angular al centro del pecho. */
const SISA = { d: 1.57, z: 1.362, rd: .52, rz: .106 };
const bordeV = (d: number) => 1.232 + .245 * (1 - Math.exp(-2.85 * d));
/** Qué tanto cubre el chaleco un punto del torso, de 0 a 1. `d` es el ángulo desde el centro del pecho. */
export function cubreChaleco(d: number, z: number) {
  const a = Math.abs(d), suave = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  return suave((bordeV(a) - z) / .008 + .5) * suave((Math.hypot((a - SISA.d) / SISA.rd, (z - SISA.z) / SISA.rz) - .94) / .12);
}
function chaleco(c: Ctx, tela: string, mujer: boolean) {
  const X = 1536, y = (z: number) => (1.5 - z) / .6 * 1024, R = 2048 / (2 * Math.PI), corbata = matiz(tela, .58);
  // Corbata: nudo bajo el cuello y pala que entra en el chaleco.
  if (!mujer) {
    const pala = [[-24, 1.446], [24, 1.446], [60, 1.215], [-60, 1.215]], nudo = [[-46, 1.478], [46, 1.478], [26, 1.440], [-26, 1.440]];
    for (const [f, k] of [[pala, 1], [nudo, 1.12]] as const) { c.fillStyle = matiz(corbata, k); c.beginPath(); f.forEach(([a, z], i) => i ? c.lineTo(X + a, y(z)) : c.moveTo(X + a, y(z))); c.closePath(); c.fill(); }
    linea(c, [[X - 26, y(1.440)], [X + 26, y(1.440)]], SURCO, 5);
    c.save(); c.beginPath(); pala.forEach(([a, z], i) => i ? c.lineTo(X + a, y(z)) : c.moveTo(X + a, y(z))); c.closePath(); c.clip();
    for (let z = 1.44; z > 1.19; z -= .034) linea(c, [[X - 62, y(z)], [X + 62, y(z - .036)]], "#ffffff40", 9);
    c.restore();
  }
  const ds = Array.from({ length: 129 }, (_, i) => (i - 64) / 64 * Math.PI), escote = ds.map(d => [X + d * R, y(bordeV(Math.abs(d)))]);
  for (const dx of [-2048, 0]) {
    c.save(); c.translate(dx, 0);
    c.beginPath(); escote.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.lineTo(X + 1024, 1040); c.lineTo(X - 1024, 1040); c.closePath();
    for (const s of [1, -1]) { c.moveTo(X + (s * SISA.d + SISA.rd) * R, y(SISA.z)); c.ellipse(X + s * SISA.d * R, y(SISA.z), SISA.rd * R, SISA.rz / .6 * 1024, 0, 0, 2 * Math.PI); }
    c.fillStyle = tela; c.fill("evenodd");
    // Canto del escote y de las sisas: borde oscuro, luz pareja y pespunte.
    linea(c, escote, "#00000070", 5); linea(c, escote.map(([a, b]) => [a, b + 5]), CANTO, 4); linea(c, escote.map(([a, b]) => [a, b + 13]), HILO, 1.8, [6, 4]);
    for (const s of [1, -1]) { const aro = Array.from({ length: 49 }, (_, i) => { const w = i / 48 * 2 * Math.PI; return [Math.cos(w), Math.sin(w)]; }), en = (k: number) => aro.map(([a, b]) => [X + (s * SISA.d + a * SISA.rd * k) * R, y(SISA.z + b * SISA.rz * k)]); linea(c, en(1), "#00000070", 5); linea(c, en(1.10), HILO, 1.8, [6, 4]); }
    // Cierre, pinzas, bolsillos de ribete y trabilla atrás.
    linea(c, [[X + 16, y(1.232)], [X + 16, 1024]], "#00000070", 4); linea(c, [[X + 12, y(1.232)], [X + 12, 1024]], CANTO, 3);
    for (const s of [1, -1]) {
      costura(c, [[X + s * 205, y(1.29)], [X + s * 178, y(1.14)], [X + s * 196, 1024]]);
      for (const [a, b, z] of [[110, 268, 1.085], [130, 250, 1.262]]) if (z < 1.2 || s > 0) { c.fillStyle = matiz(tela, .80); c.fillRect(Math.min(X + s * a, X + s * b), y(z), b - a, 17); linea(c, [[X + s * a, y(z)], [X + s * b, y(z)]], "#00000070", 3); linea(c, [[X + s * a, y(z) + 17], [X + s * b, y(z) + 17]], CANTO, 3); }
    }
    const boton2 = claridad(tela) < 110 ? "#cfc4ac" : matiz(tela, .5);
    for (let z = 1.212; z > .99; z -= .054) boton(c, X, y(z), 12.5, boton2);
    costura(c, [[X + 1024, y(1.47)], [X + 1024, 1024]]);
    c.fillStyle = matiz(tela, .84); c.fillRect(X + 1024 - 190, y(1.075), 380, 26); c.fillStyle = "#c9c2b4"; c.fillRect(X + 1024 - 22, y(1.075) - 4, 44, 34); c.fillStyle = matiz(tela, .84); c.fillRect(X + 1024 - 13, y(1.075) + 4, 26, 18);
    c.restore();
  }
}
/** Media abertura de la chaqueta, en radianes desde el centro del pecho: casi recta abajo y abierta en las solapas. */
const ABERTURA = [[.90, .40], [1.02, .35], [1.18, .30], [1.32, .33], [1.40, .42], [1.440, .52], [1.462, .66], [1.476, .84], [1.486, 1.12]];
export function bordeChaqueta(z: number) {
  if (z <= ABERTURA[0][0]) return ABERTURA[0][1];
  for (let i = 1; i < ABERTURA.length; i++) if (z <= ABERTURA[i][0]) { const a = ABERTURA[i - 1], b = ABERTURA[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }
  return ABERTURA.at(-1)![1];
}
/** Chaqueta corta de dril: canesú, costuras en V, bolsillos con tapa, pretina y botones de metal. */
function chaqueta(c: Ctx, tela: string) {
  const X = 1536, R = 2048 / (2 * Math.PI), y = (z: number) => (1.5 - z) / .6 * 1024, hilo = claridad(tela) > 165 ? "#00000048" : "#e8c48a78", cose = (p: number[][], dx: number, dy: number) => { linea(c, p, SURCO, 3.2); linea(c, p.map(([a, b]) => [a + dx, b + dy]), hilo, 2.2, [7, 4]); linea(c, p.map(([a, b]) => [a + dx * 1.9, b + dy * 1.9]), hilo, 2.0, [7, 4]); };
  for (const s of [1, -1]) {
    // Tapeta que sigue el borde de la abertura.
    const canto = (d: number) => Array.from({ length: 40 }, (_, i) => { const z = 1.44 - .54 * i / 39; return [X + s * (bordeChaqueta(z) + d) * R, y(z)]; });
    linea(c, canto(.03), hilo, 2.0, [7, 4]); cose(canto(.20), s * 6, 0);
    for (let z = 1.385; z > .99; z -= .086) boton(c, X + s * (bordeChaqueta(z) + .105) * R, y(z), 11.5, "#b9b2a4");
    const m = X + s * 1.02 * R, a = m - 92, b = m + 92;
    cose([[X + s * .53 * R, y(1.350)], [X + s * 1.56 * R, y(1.350)]], 0, 6);
    // Tapa del bolsillo en punta y pinzas en V hasta la pretina.
    const tapa = [[a, y(1.350)], [a, y(1.312)], [m, y(1.294)], [b, y(1.312)], [b, y(1.350)]];
    c.fillStyle = "#ffffff12"; c.beginPath(); tapa.forEach(([p, q], i) => i ? c.lineTo(p, q) : c.moveTo(p, q)); c.fill();
    linea(c, tapa, SURCO, 4); linea(c, tapa.map(([p, q]) => [m + (p - m) * .93, q - 7]), hilo, 2, [7, 4]); boton(c, m, y(1.313), 9.5, "#b9b2a4");
    cose([[a + 8, y(1.310)], [m - 34, y(1.005)]], 5, 0); cose([[b - 8, y(1.310)], [m + 34, y(1.005)]], -5, 0);
  }
  cose([[30, y(1.392)], [512, y(1.372)], [994, y(1.392)]], 0, 7);
  for (const s of [1, -1]) cose([[512 + s * 250, y(1.383)], [512 + s * 150, y(1.005)]], -s * 5, 0);
}
/** Guayabera: alforzas de arriba abajo y cuatro bolsillos con botón. */
function guayabera(c: Ctx) {
  const X = 1536, y = (z: number) => (1.5 - z) / .6 * 1024;
  const alforzas = (x: number, desde: number) => { for (let k = -3; k <= 3; k++) { linea(c, [[x + k * 9, y(desde)], [x + k * 9, 1024]], "#0000004a", 3); linea(c, [[x + k * 9 + 4, y(desde)], [x + k * 9 + 4, 1024]], "#ffffff40", 3); } };
  for (const s of [1, -1]) {
    alforzas(X + s * 148, 1.425);
    for (const [z0, z1] of [[1.322, 1.215], [1.105, .978]]) {
      const a = X + s * 82, b = X + s * 262, m = (a + b) / 2, caja = [[a, y(z0)], [a, y(z1)], [b, y(z1)], [b, y(z0)]];
      c.fillStyle = "#ffffff14"; c.fillRect(Math.min(a, b), y(z0), Math.abs(b - a), y(z1) - y(z0));
      alforzasEn(c, m, y(z0) + 30, y(z1)); linea(c, [...caja, caja[0]], SURCO, 3.2); linea(c, [[a, y(z0) + 28], [m, y(z0) + 42], [b, y(z0) + 28]], SURCO, 3); boton(c, m, y(z0) + 26, 8.5, "#f4efe4");
    }
  }
  for (const s of [-1, 0, 1]) alforzas(512 + s * 170, 1.385);
}
const alforzasEn = (c: Ctx, x: number, y0: number, y1: number) => { for (let k = -3; k <= 3; k++) { linea(c, [[x + k * 9, y0], [x + k * 9, y1]], "#0000004a", 3); linea(c, [[x + k * 9 + 4, y0], [x + k * 9 + 4, y1]], "#ffffff40", 3); } };

/** Torso: 2048 px por vuelta (≈1 m) y 1024 px para los 60 cm que bajan desde el cuello. */
function torso(corte: Corte, camisa: string, pantalon: string, tela: Tela, mujer: boolean) {
  return lienzo(2048, 1024, c => {
    const X = 1536, y = (z: number) => (1.5 - z) / .6 * 1024, cerrada = corte === "elegante" || corte === "chaleco";
    dibujoDeTela(c, tela, camisa, 2048, 1024, 2048, 1024 / .6);
    if (corte === "chaqueta" || esTraje(corte)) { chaqueta(c, camisa); return; }
    for (const x of [0, 1024, 2048]) costura(c, [[x, y(1.32)], [x, 1024]], x === 2048 ? -9 : 9);
    if (corte === "camiseta") { linea(c, [[0, y(.958)], [2048, y(.958)]], HILO, 1.8, [6, 4]); return; }
    if (corte === "guayabera") { guayabera(c); linea(c, [[0, y(.940)], [2048, y(.940)]], HILO, 1.8, [6, 4]); }
    // Canesú en la espalda y tabla central.
    costura(c, [[60, y(1.405)], [512, y(1.385)], [964, y(1.405)]], 0, 9);
    if (corte === "camisa") linea(c, Array.from({ length: 129 }, (_, i) => [i * 16, y(.945 + .050 * Math.cos(i * Math.PI / 64) ** 2)]), HILO, 1.8, [6, 4]);
    // Tapeta de los botones.
    const a = 31, arriba = cerrada ? y(1.475) : y(1.425);
    linea(c, [[X + a, arriba], [X + a, 1024]], SURCO, 3.4); linea(c, [[X - a, arriba + 22], [X - a, 1024]], "#00000030", 2.4);
    linea(c, [[X + a - 4, arriba], [X + a - 4, 1024]], CANTO, 3);
    linea(c, [[X + a - 9, arriba], [X + a - 9, 1024]], HILO, 1.8, [6, 4]); linea(c, [[X - a + 7, arriba + 22], [X - a + 7, 1024]], HILO, 1.8, [6, 4]);
    const luz = claridad(camisa);
    for (let z = cerrada ? 1.462 : 1.395; z > .96; z -= .083) boton(c, X, y(z), 11.5, luz > 150 ? "#f4efe4" : luz < 70 ? "#3b3c40" : "#ece4d3");
    if (corte === "chaleco") { chaleco(c, matiz(pantalon, .86), mujer); return; }
    // Bolsillo de pecho, a la izquierda de quien la lleva.
    if (!mujer && corte === "camisa") {
      const x0 = X + 128, x1 = X + 318, z0 = y(1.318), z1 = y(1.205), m = (x0 + x1) / 2;
      const caja = [[x0, z0], [x0 + 3, z1 - 16], [m, z1], [x1 - 3, z1 - 16], [x1, z0]];
      linea(c, caja, SURCO, 2.8); linea(c, caja.map(([x, v]) => [x + (m - x) * .07, v - (v - z0) * .07]), HILO, 1.8, [6, 4]);
      costura(c, [[x0, z0], [x1, z0]], 0, 26);
    }
  });
}

/** Cadera: bragueta, bolsillos y pretina. */
const cadera = lienzo(2048, 512, c => {
  const y = (z: number) => (1.04 - z) / .3 * 512, X = 1536;
  costura(c, [[0, y(1.0)], [2048, y(1.0)]], 0, 9);
  costura(c, [[X, y(1.0)], [X, y(.86)]]); linea(c, [[X + 62, y(1.0)], [X + 60, y(.905)], [X + 10, y(.872)]], HILO, 2, [6, 4]);
  for (const s of [1, -1]) costura(c, [[X + s * 210, y(1.0)], [X + s * 300, y(.955)], [X + s * 400, y(.905)]], -s * 7, 7);
  for (const s of [1, -1]) { const m = 512 + s * 190, l = [[m - 120, y(.962)], [m + 120, y(.962)], [m + 116, y(.885)], [m, y(.862)], [m - 116, y(.885)], [m - 120, y(.962)]]; linea(c, l, SURCO, 2.8); linea(c, l.map(([x, v]) => [m + (x - m) * .92, y(.915) + (v - y(.915)) * .9]), HILO, 2, [6, 4]); }
  costura(c, [[512, y(1.0)], [512, y(.84)]], 8);
});
/** Pierna: costura exterior con pespunte, interior sencilla y dobladillo. De vestir lleva raya planchada; de dril, hilo miel y desgaste. */
const pierna = (tipo: "sencilla" | "vestir" | "dril") => lienzo(512, 1024, c => {
  if (tipo === "dril") for (const [z, rx, rz, k] of [[.68, 74, 190, .24], [.47, 64, 78, .22]]) {
    c.save(); c.translate(384, z * 1024); c.scale(rx, rz); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(255,255,255," + k + ")"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  if (tipo === "dril") {
    // Índigo más hondo hacia las costuras; al frente, bigotes del uso, y atrás, los dobleces de la corva.
    for (const [x, ancho] of [[0, 88], [256, 70], [512, 88]]) { const g = c.createLinearGradient(x - ancho, 0, x + ancho, 0); g.addColorStop(0, "#0d183000"); g.addColorStop(.5, "#0d183066"); g.addColorStop(1, "#0d183000"); c.fillStyle = g; c.fillRect(x - ancho, 0, 2 * ancho, 1024); }
    const suave = (p: number[][], color: string) => { for (const w of [16, 10, 5]) linea(c, p, color, w); };
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) suave([[384 + s * 26, 838 - k * 30], [384 + s * 70, 846 - k * 26], [384 + s * 112, 868 - k * 20]], "#ffffff12");
    for (let k = 0; k < 5; k++) suave([[66, 470 + k * 26], [128, 458 + k * 28], [190, 472 + k * 26]], "#ffffff10");
    for (const z of [84, 98]) linea(c, [[0, z], [512, z]], "#ffffff26", 5, [9, 13]);
  }
  for (const x of [0, 512]) costura(c, [[x, 0], [x, 1024]], x ? -6 : 6);
  linea(c, [[256, 0], [256, 1024]], SURCO, 2);
  if (tipo === "vestir") { for (const x of [128, 384]) { linea(c, [[x + 3, 60], [x + 3, 900]], "#0000002e", 4); linea(c, [[x - 1, 60], [x - 1, 900]], "#ffffff3c", 3); } return; }
  if (tipo === "dril") { for (const x of [5, 507]) linea(c, [[x, 90], [x, 1024]], "#e0b26a8a", 2, [7, 4]); linea(c, [[0, .092 * 1024], [512, .092 * 1024]], SURCO, 4); return; }
  linea(c, [[0, .088 * 1024], [512, .088 * 1024]], HILO, 2, [6, 4]);
});
const TIPOS_PIERNA = { sencilla: pierna("sencilla"), vestir: pierna("vestir"), dril: pierna("dril") };
export const tipoDePierna = (corte: Corte): keyof typeof TIPOS_PIERNA => corte === "camiseta" || corte === "chaqueta" ? "dril" : esTraje(corte) ? "vestir" : corte === "elegante" || corte === "chaleco" ? "vestir" : "sencilla";
/** Manga: se repite a lo largo, 24 cm por vuelta de dibujo. */
export const LARGO_DIBUJO = .24;
export function telaDeManga(tela: Tela, camisa: string): Impreso | undefined {
  return tela === "lisa" ? undefined : impreso(`ropa|manga|${tela}|${camisa}`, lienzo(640, 512, c => dibujoDeTela(c, tela, camisa, 640, 512, 640 / .36, 512 / LARGO_DIBUJO)), true);
}

export const telaDeTorso = (corte: Corte, camisa: string, pantalon: string, tela: Tela, mujer: boolean): Impreso =>
  impreso(`ropa|${corte}|${camisa}|${corte === "chaleco" ? pantalon : ""}|${tela}|${mujer}`, torso(corte, camisa, pantalon, tela, mujer));
export const telaDeCadera = (): Impreso => impreso("ropa|cadera", cadera);
export const telaDePierna = (corte: Corte): Impreso => impreso(`ropa|pierna|${tipoDePierna(corte)}`, TIPOS_PIERNA[tipoDePierna(corte)]);
