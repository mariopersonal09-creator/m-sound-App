import { EFE, guitarrasElectricas, trazar, type GuitarraElectrica, type Punto } from "./stage-plot-guitarras.ts";
import type { Tipo } from "./stage-plot-modelo.ts";

const tinta = "#171b20", metal = "#a0a8aa", acero = "#d5d7d3";
const madera = "#a86d49", parche = "#f2eee3", dorado = "#c8a166";

function contorno(ctx: CanvasRenderingContext2D, forma: Path2D, relleno: string | null, borde: string | null = tinta, grosor = 2) {
  if (relleno) {
    ctx.fillStyle = relleno;
    ctx.fill(forma);
  }
  if (borde) {
    ctx.lineWidth = grosor;
    ctx.strokeStyle = borde;
    ctx.stroke(forma);
  }
}

function silueta(ctx: CanvasRenderingContext2D, datos: string, relleno: string, borde?: string | null, grosor?: number) {
  contorno(ctx, new Path2D(datos), relleno, borde, grosor);
}

function caja(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, relleno: string, borde: string | null = tinta, grosor = 2) {
  const forma = new Path2D();
  forma.roundRect(x, y, w, h, r);
  contorno(ctx, forma, relleno, borde, grosor);
}

function ovalo(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, relleno: string | null, borde: string | null = tinta, grosor = 2) {
  const forma = new Path2D();
  forma.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  contorno(ctx, forma, relleno, borde, grosor);
}

function linea(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, grosor = 1.5) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.stroke();
}

function tornillos(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cantidad: number, color: string, tamano = 1.45) {
  for (let i = 0; i < cantidad; i++) {
    const a = i * 2 * Math.PI / cantidad;
    ovalo(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, tamano, tamano, color, null);
  }
}

function tambor(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cuerpo = '#525858') {
  ovalo(ctx, x, y, r + 2.5, r + 2.5, cuerpo, tinta, 1.5);
  ovalo(ctx, x, y, r + .5, r + .5, acero, tinta, 1);
  ovalo(ctx, x, y, r - 2.5, r - 2.5, parche, "#768084", 1);
  tornillos(ctx, x, y, r + 1.5, 6, "#48494a", 1.2);
}

function platillo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ovalo(ctx, x, y, r, r, dorado, "#554534", 1.7);
  ovalo(ctx, x, y, r * .72, r * .72, null, "#ead39c", 1.1);
  ovalo(ctx, x, y, r * .3, r * .3, "#e4be7a", "#8e6c45", 1);
  ovalo(ctx, x, y, 1.6, 1.6, "#5d5d58", null);
}

// Misma distribución del modelo 3D, a 53 unidades por metro: set de diestro, con el
// tom de piso y el ride a la derecha del baterista, que mira hacia abajo.
function bateria(ctx: CanvasRenderingContext2D) {
  const x = (m: number) => 60 + m * 53, y = (m: number) => 61.5 - m * 53;
  linea(ctx, x(.43), y(-.535), x(.62), y(-.62), "#747e81", 2.5);
  linea(ctx, x(-.565), y(-.43), x(-.76), y(-.52), "#747e81", 2.5);
  caja(ctx, x(-.42), y(-.20), 29.7, 24.2, 4, "#655745", tinta, 2);
  caja(ctx, x(-.42) + 4, y(-.20) + 2, 21.7, 20.2, 2, "#94734d", null);
  for (const m of [-.20, -.56]) caja(ctx, x(-.42) - 1, y(m), 31.7, 5, 2, "#323638", "#b2b4ac", 1);
  linea(ctx, x(-.42) + 4, y(-.60), x(-.50), y(-.67), metal, 2);
  linea(ctx, x(.14) - 4, y(-.60), x(.22), y(-.67), metal, 2);
  caja(ctx, x(-.165) - 3, y(.155), 6, 15, 2, metal, tinta, 1);
  caja(ctx, x(.365) - 3, y(.19), 6, 14, 2, metal, tinta, 1);
  tambor(ctx, x(-.515), y(.01), 10.8);
  tambor(ctx, x(.085), y(-.045), 9.4);
  tambor(ctx, x(-.30), y(-.365), 8.1);
  tambor(ctx, x(.03), y(-.365), 6.8);
  ovalo(ctx, 60, y(.40), 9, 8, "#48484a", "#879094", 1.4);
  platillo(ctx, x(.365), y(-.125), 9.4);
  platillo(ctx, x(-.565), y(-.43), 13.5);
  platillo(ctx, x(.43), y(-.535), 10.8);
}

function cuerdas(ctx: CanvasRenderingContext2D, x: number, y: number, yFin: number, cantidad: number, separacion: number) {
  for (let i = 0; i < cantidad; i++) {
    const dx = (i - (cantidad - 1) / 2) * separacion;
    linea(ctx, x + dx, y, x + dx * 1.32, yFin, "#e3dfd0", .63);
  }
}

function trastes(ctx: CanvasRenderingContext2D, x: number, ancho: number, desde: number, hasta: number) {
  for (let y = desde, paso = 5.7; y < hasta; y += paso, paso = Math.max(2.6, paso * .86)) {
    linea(ctx, x - ancho / 2 + 1, y, x + ancho / 2 - 1, y, "#bbb6a9", .9);
  }
}

function guitarra(ctx: CanvasRenderingContext2D) {
  ctx.translate(59, 63);
  ctx.rotate(-.48);
  silueta(ctx, "M-6 11 C-11 10-14 3-20 5 C-25 8-18 17-22 24 C-30 36-26 47-17 49 C-7 52 9 52 18 48 C30 43 28 33 22 26 C17 20 24 13 19 10 C15 8 11 17 6 15 Z", "#96443e", "#522c2a");
  silueta(ctx, "M-5 13 C-13 12-15 21-12 28 C-7 33-3 31 0 38 C5 43 18 39 18 30 L11 19 L5 14 Z", "#e3d9bf", "#6b584b", 1.2);
  silueta(ctx, "M-4 -31 L4 -31 L6 23 L-6 23 Z", "#48362c", "#201e1b", 1.2);
  silueta(ctx, "M-4 -29 L-8 -41 L-7 -49 L0 -52 L7 -49 L8 -41 L4 -29 Z", "#b58961", "#4c392c", 1.5);
  for (const y of [-46,-40,-34]) for (const x of [-9,9]) caja(ctx, x - 2, y - 1.4, 4, 2.8, 1, acero, "#4a4b47", .7);
  trastes(ctx, 0, 10, -28, 18);
  for (const y of [23,30]) caja(ctx,-8,y,16,3.6,1,"#333137", "#655d53", .8);
  caja(ctx,-7,37,14,3.4,1,acero, "#5a5951", .8);
  cuerdas(ctx, 0, -32, 39, 6, 1.05);
  for (const [x,y] of [[13,32],[16,37],[11,41]]) ovalo(ctx,x,y,1.7,1.7,"#f6e8c7","#7f705c",.65);
}

function bajo(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 62);
  ctx.rotate(-.38);
  silueta(ctx, "M-5 10 C-10 9-11-1-17-1 C-23 1-18 12-22 22 C-30 35-28 46-17 51 C-5 56 13 52 20 44 C27 37 21 27 19 24 C15 17 21 13 16 12 C12 10 10 20 6 19 Z", "#be8752", "#4e3325");
  silueta(ctx, "M-4 20 L5 20 C12 20 12 25 18 28 L18 38 Q14 45 5 45 L1 34 L-1 29 Z", "#303237", "#e2c49a", 1);
  silueta(ctx, "M-4 -42 L4 -42 L6 28 L-6 28 Z", "#594333", "#2b251f", 1.4);
  silueta(ctx, "M-4 -39 L-9 -46 L-10 -55 Q-9-61-3-59 L8-54 L7-42 L4-39 Z", "#b3875a", "#47362b", 1.5);
  for (const y of [-56,-51,-46,-41]) {
    linea(ctx, -8, y, -11,y, metal, 1.5);
    ovalo(ctx, -12, y, 2.4, 1.6, acero, "#4f5150", .8);
  }
  trastes(ctx,0,10,-38,26);
  caja(ctx,-7,27,14,4,1,"#21242a", "#25272d", .8);
  caja(ctx,-8,39,16,5,1,acero, "#666a6c", .9);
  cuerdas(ctx,0,-40,42,4,1.6);
  for (const [x,y] of [[12,34],[14,39],[10,44]]) ovalo(ctx,x,y,1.9,1.9,metal,"#272b2d",.8);
}

/** Violín, viola, violonchelo y contrabajo: misma familia; cambian el largo del mástil, el ancho de la caja y la pica. */
function cuerdaFrotada(ctx: CanvasRenderingContext2D, ancho: number, mastil: number, pica: number, barniz: string) {
  ctx.translate(60, 60);
  ctx.rotate(-.38);
  const arriba = -50 + pica * .4, caja0 = arriba + mastil, fin = 50 - pica, y = (t: number) => caja0 + (fin - caja0) * t, x = (t: number) => t * ancho;
  if (pica) linea(ctx, 0, fin, 0, fin + pica, metal, 2);
  const lado = (s: number) => `C${x(.45 * s)} ${y(-.02)} ${x(.82 * s)} ${y(.06)} ${x(.80 * s)} ${y(.20)} C${x(.80 * s)} ${y(.30)} ${x(.72 * s)} ${y(.32)} ${x(.74 * s)} ${y(.35)} C${x(.48 * s)} ${y(.40)} ${x(.48 * s)} ${y(.52)} ${x(.80 * s)} ${y(.58)} C${x(1.08 * s)} ${y(.68)} ${x(1.06 * s)} ${y(1)} 0 ${y(1)}`;
  silueta(ctx, `M0 ${y(0)} ${lado(1)} Z M0 ${y(0)} ${lado(-1)} Z`, barniz, "#4a2417", 1.8);
  silueta(ctx, `M0 ${y(.02)} L0 ${y(.98)}`, barniz, barniz, 3);
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x(.30 * s), y(.42)); ctx.bezierCurveTo(x(.16 * s), y(.44), x(.56 * s), y(.60), x(.40 * s), y(.63));
    ctx.strokeStyle = "#2a1510"; ctx.lineWidth = 1.7; ctx.stroke();
  }
  silueta(ctx, `M-2.2 ${arriba + 6} L2.2 ${arriba + 6} L3.6 ${y(.36)} L-3.6 ${y(.36)} Z`, "#2b2422", "#171312", 1);
  ovalo(ctx, 0, arriba + 1, 3.6, 4, barniz, "#4a2417", 1.4);
  for (const [s, d] of [[-1, 5], [1, 7.5], [-1, 10], [1, 12.5]]) linea(ctx, 2 * s, arriba + d, 7 * s, arriba + d, "#2b2422", 2);
  silueta(ctx, `M-3 ${y(.66)} L3 ${y(.66)} L2 ${y(.95)} L-2 ${y(.95)} Z`, "#2b2422", "#171312", .8);
  caja(ctx, -x(.24), y(.53), x(.48), 2.2, .8, "#dcb883", "#6b4a2c", .7);
  cuerdas(ctx, 0, arriba + 6, y(.67), 4, 1.1);
}

/** El arco queda al lado, como se deja el instrumento en el puesto. */
function conArco(ctx: CanvasRenderingContext2D, ancho: number, mastil: number, pica: number, barniz: string) {
  ctx.save();
  cuerdaFrotada(ctx, ancho, mastil, pica, barniz);
  ctx.restore();
  ctx.translate(60, 60);
  ctx.rotate(-.38);
  const x = ancho + 9;
  linea(ctx, x, -38, x, 40, "#6d3a20", 2.2); linea(ctx, x - 3, -36, x - 3, 36, "#efe9da", 1.3);
  caja(ctx, x - 4, 33, 5, 6, 1, "#2b2422", null);
}

function guitarraClasica(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 61);
  ctx.rotate(-.42);
  silueta(ctx, "M0 -6 C10 -7 16 -2 15 7 C14 13 12 15 13 19 C22 24 25 50 0 50 C-25 50 -22 24 -13 19 C-12 15 -14 13 -15 7 C-16 -2 -10 -7 0 -6 Z", "#d59b56", "#5b3218", 2);
  ovalo(ctx, 0, 13, 7.2, 7.2, "#2a1a12", "#8a5a30", 2);
  silueta(ctx, "M-3.6 -38 L3.6 -38 L4.2 8 L-4.2 8 Z", "#3a2a22", "#1f1612", 1);
  silueta(ctx, "M-4 -37 L-6 -54 Q0 -58 6 -54 L4 -37 Z", "#9a5a34", "#4a2a18", 1.4);
  for (const y of [-50, -45, -40]) for (const x of [-8, 8]) caja(ctx, x - 2, y - 1.3, 4, 2.6, 1, "#efe6cf", "#6b5a44", .6);
  trastes(ctx, 0, 8, -35, 6);
  caja(ctx, -11, 34, 22, 4, 1, "#4a2a18", "#2a1610", .8);
  cuerdas(ctx, 0, -38, 35, 6, 1);
}

/** Guitarra eléctrica del banco: el cuerpo sale del mismo contorno que su malla 3D. */
function electrica(ctx: CanvasRenderingContext2D, g: GuitarraElectrica) {
  ctx.translate(61, 62);
  ctx.rotate(-.44);
  const Y = (z: number) => 51 - (z - .073) * 118, mapa = ([x, z]: Punto): Punto => [x * 112, Y(z)];
  const forma = (puntos: readonly Punto[]) => { const p = new Path2D(); trazar(p, puntos, mapa); return p; };
  const cuerpo = forma(g.contorno);
  contorno(ctx, cuerpo, g.color, "#1f1a18", g.filete ? 3.6 : 2);
  if (g.filete) contorno(ctx, cuerpo, null, g.filete, 1.5);
  if (g.golpeador) contorno(ctx, forma(g.golpeador.puntos), g.golpeador.color, "#1f1a1888", .8);
  if (g.efes) for (const lado of [1, -1]) {
    ctx.beginPath();
    EFE.forEach(([x, z], i) => { const p = mapa([x * lado, z]); if (i) ctx.lineTo(...p); else ctx.moveTo(...p); });
    ctx.strokeStyle = "#1d130c"; ctx.lineWidth = 2; ctx.stroke();
  }
  silueta(ctx, "M-3.8 -31 L3.8 -31 L5 " + Y(.35) + " L-5 " + Y(.35) + " Z", g.diapason ?? "#48362c", "#201e1b", 1.1);
  trastes(ctx, 0, 9, -28, Y(.35) - 1);
  if (g.clavijas === "linea") {
    silueta(ctx, "M-3.8 -31 L-7.5 -36 L-5 -54 Q-1 -58 3.5 -54 L6.5 -50 L3 -46 L3.8 -31 Z", g.cabeza, "#3a2c20", 1.4);
    for (let i = 0; i < 6; i++) caja(ctx, -11.4 + i * .5, -37.6 - i * 3.1, 4, 2, .8, acero, "#4a4b47", .6);
  } else {
    silueta(ctx, "M-3.8 -31 L-7.5 -36 L-8.5 -53 L-3.5 -55 L0 -53 L3.5 -55 L8.5 -53 L7.5 -36 L3.8 -31 Z", g.cabeza, "#3a2c20", 1.4);
    for (const y of [-50, -44, -38]) for (const x of [-10, 10]) caja(ctx, x - 2, y - 1.4, 4, 2.8, 1, "#efe6cf", "#4a4b47", .6);
  }
  for (const [z, clase] of g.pastillas) {
    const alto = clase === "simple" ? 3 : 5, color = clase === "dobleMetal" ? "#d9dcdc" : clase === "dobleNegra" ? "#26282b" : "#f6f1e0";
    caja(ctx, -8, Y(z) - alto, 16, alto, 1, color, "#3b3632", .7);
  }
  caja(ctx, -7, Y(.18) - 1.6, 14, 3.2, 1, acero, "#5a5951", .8);
  if (g.bigsby) {
    caja(ctx, -8.5, Y(.14) - 1.8, 17, 3.6, 1.6, acero, "#5a5951", .8);
    linea(ctx, 6, Y(.14), 14, Y(.24), acero, 2);
  }
  cuerdas(ctx, 0, -32, Y(.18), 6, 1.05);
  for (const p of g.mandos) ovalo(ctx, ...mapa(p), 1.8, 1.8, g.filete ? "#e6c069" : "#f6e8c7", "#3b3632", .7);
}

/** Acústicas del banco: de hombros anchos (dreadnought) o de cintura marcada y con recorte (gran auditorio). */
function acustica(ctx: CanvasRenderingContext2D, { recorte, tapa, golpeador, filete }: { recorte: boolean; tapa: string; golpeador: string; filete: string }) {
  ctx.translate(60, 61);
  ctx.rotate(-.42);
  const caja6 = recorte
    ? "M-4 -7 C-13 -9 -18 -4 -17 4 C-16 11 -12 14 -13 19 C-15 23 -24 26 -24 37 C-24 48 -12 51 0 51 C12 51 24 48 24 37 C24 26 15 23 13 19 C12 14 16 11 17 5 C18 1 15 -1 12 1 C9 3 7 4 4 0 L4 -7 Z"
    : "M0 -8 C12 -9 20 -7 20 2 C20 9 17 13 18 19 C20 24 24 28 24 37 C24 48 13 51 0 51 C-13 51 -24 48 -24 37 C-24 28 -20 24 -18 19 C-17 13 -20 9 -20 2 C-20 -7 -12 -9 0 -8 Z";
  silueta(ctx, caja6, tapa, "#2a1a12", 3.4);
  contorno(ctx, new Path2D(caja6), null, filete, 1.3);
  silueta(ctx, "M6 18 C12 17 15 22 15 28 C14 32 9 31 7 25 Z", golpeador, null);
  ovalo(ctx, 0, 14, 7, 7, "#1f1612", "#7a5a38", 2);
  silueta(ctx, "M-3.4 -36 L3.4 -36 L4 9 L-4 9 Z", "#2f2420", "#1f1612", 1);
  silueta(ctx, "M-3.6 -35 L-6 -39 L-6.5 -55 L6.5 -55 L6 -39 L3.6 -35 Z", recorte ? "#2a2522" : "#6b3a22", "#1f1612", 1.3);
  for (const y of [-52, -47, -42]) for (const x of [-8.4, 8.4]) caja(ctx, x - 2, y - 1.3, 4, 2.6, 1, acero, "#4a4b47", .6);
  trastes(ctx, 0, 8, -33, 7);
  silueta(ctx, "M-10 34 L10 34 L9 38.5 L-9 38.5 Z", "#2f2420", "#1a1310", .8);
  cuerdas(ctx, 0, -36, 35, 6, 1);
}
const acusticas: Record<string, Parameters<typeof acustica>[1]> = {
  "Taylor 214ce": { recorte: true, tapa: "#bd8743", golpeador: "#54301f", filete: "#f3ead2" },
  "Taylor 814ce": { recorte: true, tapa: "#d3a869", golpeador: "#6a3523", filete: "#8a5030" },
  "Martin D-28": { recorte: false, tapa: "#b57f3e", golpeador: "#1e1c1c", filete: "#f3ead2" },
};

/** Boca en estrella de ocho puntas, como la de las fotos de referencia. */
function bocaEstrella(ctx: CanvasRenderingContext2D, y: number, radio: number, color: string) {
  const puntas = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? radio * .72 : radio, t = i * Math.PI / 8;
    return `${i ? "L" : "M"}${(r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`;
  });
  silueta(ctx, puntas.join(" ") + " Z", color, "#2a1a12", 1);
  ovalo(ctx, 0, y, radio * .5, radio * .5, "#1d130c", "#e9d9ac", 1.4);
}

/** Vihuela mexicana: caja corta, mástil breve, cinco cuerdas, boca redonda con roseta y filete claro. */
function vihuela(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 62);
  ctx.rotate(-.42);
  const caja5 = "M0 -2 C14 -3 21 5 19 14 C18 19 17 21 19 25 C30 34 27 52 0 52 C-27 52 -30 34 -19 25 C-17 21 -18 19 -19 14 C-21 5 -14 -3 0 -2 Z";
  silueta(ctx, caja5, "#e9d3a0", "#3a2212", 3);
  ctx.save();
  ctx.setLineDash([2.2, 2.2]);
  ctx.strokeStyle = "#f4ead2"; ctx.lineWidth = 1.5; ctx.stroke(new Path2D(caja5));
  ctx.restore();
  silueta(ctx, "M-4 -30 L4 -30 L4.6 5 L-4.6 5 Z", "#7a4526", "#1f1612", 1);
  silueta(ctx, "M-4.4 -29 L-7 -46 Q0 -50 7 -46 L4.4 -29 Z", "#9a5a34", "#4a2a18", 1.4);
  for (const [x, y] of [[-9, -42], [-9, -36], [9, -42], [9, -36], [9, -31]]) caja(ctx, x - 2, y - 1.3, 4, 2.6, 1, "#efe6cf", "#6b5a44", .6);
  trastes(ctx, 0, 9, -27, 6);
  ovalo(ctx, 0, 18, 10.5, 10.5, "#4a2d18", "#e9d9ac", 1.6);
  ovalo(ctx, 0, 18, 6.5, 6.5, "#1d130c", "#3b2416", 1);
  caja(ctx, -10, 39, 20, 4, 1, "#6b3f1f", "#2a1610", .8);
  cuerdas(ctx, 0, -30, 40, 5, 1.1);
}

/** Requinto: guitarra pequeña de seis cuerdas, con recorte, clavijero calado y boca en estrella. */
function requinto(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 61);
  ctx.rotate(-.42);
  silueta(ctx, "M-2 -2 C-12 -3 -16 3 -14 11 C-13 15 -11 17 -13 21 C-21 26 -23 48 0 48 C23 48 21 26 13 21 C11 17 12 15 14 11 C15 7 14 5 11 5 C8 6 7 9 5 7 L5 -2 Z", "#eeddb2", "#1f160f", 3);
  silueta(ctx, "M-3.4 -32 L3.4 -32 L4 9 L-4 9 Z", "#7a3f22", "#1f1612", 1);
  silueta(ctx, "M-4.4 -31 L-5.8 -50 Q0 -53 5.8 -50 L4.4 -31 Z", "#6b3018", "#3a1f10", 1.4);
  for (const x of [-2.4, 2.4]) caja(ctx, x - 1.1, -48, 2.2, 14, 1, "#2a1610", null);
  for (const y of [-46, -41, -36]) for (const x of [-7.8, 7.8]) caja(ctx, x - 2, y - 1.3, 4, 2.6, 1, "#efe6cf", "#6b5a44", .6);
  trastes(ctx, 0, 8, -29, 7);
  bocaEstrella(ctx, 17, 13, "#a8842e");
  caja(ctx, -10, 34, 20, 4, 1, "#5a2f18", "#2a1610", .8);
  cuerdas(ctx, 0, -32, 35, 6, 1);
}

function clarinete(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 60);
  ctx.rotate(-.45);
  silueta(ctx, "M-1.6 -54 L1.6 -54 L3.4 -40 L-3.4 -40 Z", "#24211f", "#0f0e0d", 1);
  silueta(ctx, "M-3.6 -40 L3.6 -40 L4.4 36 Q5 46 10 54 L-10 54 Q-5 46 -4.4 36 Z", "#3a3532", "#12100f", 1.4);
  for (const y of [-40, -27, 6, 36]) caja(ctx, -4.8, y - 1.6, 9.6, 3.2, 1, acero, "#4a4b47", .7);
  caja(ctx, -8.6, 52.4, 17.2, 2.4, 1, acero, "#4a4b47", .6);
  for (const y of [-20, -13, -6, 14, 21, 28]) ovalo(ctx, 0, y, 2.6, 2.6, acero, "#4a4b47", .8);
  linea(ctx, 5.4, -22, 5.4, 2, metal, 1.6); linea(ctx, 5.4, 12, 5.4, 34, metal, 1.6);
}

function flauta(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 60);
  ctx.rotate(-.62);
  caja(ctx, -3.4, -56, 6.8, 112, 2, "#d3d9dc", "#5a6266", 1.4);
  for (const y of [-28, 34]) caja(ctx, -4.3, y - 1.6, 8.6, 3.2, 1, "#eef1f2", "#5a6266", .8);
  ovalo(ctx, 0, -42, 4.6, 6, "#eef1f2", "#5a6266", 1); ovalo(ctx, 0, -42, 1.8, 2.6, "#2a2f32", null);
  for (const y of [-19, -12, -5, 2, 9, 16, 23, 41, 47]) ovalo(ctx, 0, y, 2.9, 2.9, "#f4f6f6", "#5a6266", .9);
  linea(ctx, 5, -22, 5, 26, metal, 1.6);
}

function teclado(ctx: CanvasRenderingContext2D) {
  caja(ctx, 6, 38, 108, 45, 4, "#343a40", "#879094", 1.6);
  caja(ctx, 13, 43, 94, 11, 1.5, "#22272b", "#15191d", 1);
  caja(ctx, 54, 45, 13, 5.8, 1, "#829788", "#080e10", .7);
  for (const x of [38,43,47,72,78,82]) caja(ctx,x,47,2.2,2.6,.4,metal,null);
  caja(ctx, 15, 56, 94, 22, 1.4, "#d3cfc3", "#14171b", 1);
  for (let i = 0; i < 19; i++) caja(ctx, 16 + 4.85 * i, 56.4, 4.7, 21.2, .35, "#f8f6ed", "#666761", .55);
  for (let i = 0; i < 18; i++) if ([0,1,3,4,5].includes(i % 7)) {
    caja(ctx, 19.1 + 4.85 * i, 56, 3.1, 13.2, .55, "#25292c", "#0e1114", .65);
    linea(ctx,20.05+4.85*i,57,20.05+4.85*i,65,"#585e60",.6);
  }
  caja(ctx, 9, 61, 4, 11, 1, "#666a69", "#1c2329", 1);
}

function voz(ctx: CanvasRenderingContext2D) {
  ovalo(ctx, 48, 76, 23, 21, "#373c40", "#7c868b", 2);
  ovalo(ctx, 48, 76, 17, 15.5, "#303539", "#575f63", 1.2);
  ovalo(ctx, 48, 76, 5.2, 5.2, "#858882", "#181c22", 1);
  linea(ctx, 48, 76, 66, 45, "#161b21", 6);
  linea(ctx, 47.5, 75.5, 65.7, 45, metal, 2);
  ctx.translate(69, 43);
  ctx.rotate(.74);
  caja(ctx, -6, -6, 12, 23, 3, "#383e43", "#16191e", 1.4);
  linea(ctx, -3.5, 6,-3.5,14,"#81888a",1.3);
  ovalo(ctx, 0, -10, 8.8, 9.6, "#b9bebc", "#292e31", 1.5);
  for (const y of [-15,-12.5,-10,-7.5,-5]) linea(ctx,-6,y,6,y,"#646c70",.8);
  linea(ctx,-7,-4,7,-4,"#dce0da",1.4);
}

function rejilla(ctx: CanvasRenderingContext2D, borde: string, trama: string, direccion: 'vertical' | 'horizontal') {
  ctx.save();
  ctx.clip(new Path2D(borde));
  for (let v = 8; v < 112; v += 3.4) {
    if (direccion === "vertical") linea(ctx,v,22,v,102,trama,1);
    else linea(ctx,10,v,110,v,trama,1);
  }
  ctx.restore();
}

function pa(ctx: CanvasRenderingContext2D) {
  silueta(ctx, "M40 28 L80 28 Q83 28 85 32 L101 80 L100 90 Q99 94 95 94 L25 94 Q21 94 20 90 L19 80 L35 32 Q36 28 40 28 Z", "#383e43", "#919a9d", 2);
  silueta(ctx, "M41 32 L79 32 L93 78 L27 78 Z", "#4d5359", "#252b30", 1.5);
  caja(ctx, 45, 46, 30, 14, 4, "#242a2d", "#777e81", 1.5);
  caja(ctx, 50, 49, 20, 6, 2, "#151a1d", null);
  linea(ctx, 33, 73, 88, 73, "#797e81", 1);
  const frente = "M24 80 L96 80 L94 90 L26 90 Z";
  silueta(ctx, frente, "#24292d", "#111519", 1.6);
  rejilla(ctx,frente,"#737a7d","vertical");
}

function subgrave(ctx: CanvasRenderingContext2D) {
  caja(ctx, 17, 24, 86, 72, 6, "#363b40", "#91999b", 2.2);
  caja(ctx, 23, 30, 74, 55, 3, "#494e52", "#22262a", 1.5);
  for (const x of [27,84]) {
    caja(ctx,x,42,9,25,3,"#22272a","#818789",1.2);
    caja(ctx,x+2,46,5,17,1,"#15191b",null);
  }
  ovalo(ctx,60,54,8.8,8.8,"#111518","#8c9392",1.1);
  ovalo(ctx,60,54,4.8,4.8,"#24272a","#44494d",.9);
  const frente = "M22 81 H98 V91 H22 Z";
  silueta(ctx, frente, "#272c31", "#14191d", 1.3);
  rejilla(ctx,frente,"#697174","vertical");
  for (const x of [24,96]) for (const y of [32,84]) ovalo(ctx,x,y,2,2,"#979d9e","#24272a",.8);
}

function monitor(ctx: CanvasRenderingContext2D) {
  silueta(ctx, "M34 34 H86 Q92 34 94 41 L105 80 Q106 86 100 92 H20 Q14 86 15 80 L26 41 Q28 34 34 34 Z", "#404549", "#8c9596", 2);
  silueta(ctx, "M36 42 H84 L98 81 Q97 85 94 85 H26 Q23 85 22 81 Z", "#252b2e", "#161b1f", 2);
  ovalo(ctx, 47, 65, 13.6, 13.6, "#51565a", "#11171a", 1.5);
  ovalo(ctx, 47, 65, 6.5, 6.5, "#252b2e", "#6a7074", 1.1);
  silueta(ctx, "M67 54 H80 L86 72 H65 Z", "#53595d", "#181e21", 1.2);
  rejilla(ctx,"M36 42 H84 L98 81 Q97 85 94 85 H26 Q23 85 22 81 Z","#575e61","horizontal");
  linea(ctx, 27, 87, 93, 87, "#8b9294", 1.3);
}

function cajon(ctx: CanvasRenderingContext2D) {
  caja(ctx, 11, 11, 98, 98, 6, "#b77846", "#e4b780", 2);
  caja(ctx, 16, 16, 88, 84, 6, "#342e2d", "#532e20", 2);
  caja(ctx, 21, 21, 78, 74, 4, "#423b38", "#76665a", 1.5);
  // El canto claro de la tapa marca el lado de golpe.
  caja(ctx, 12, 102, 96, 7, 2, "#e6ba80", "#6b4029", 1.4);
}

function conga(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ovalo(ctx,x,y,r+3,r+3,madera,"#4b3a30",1.7);
  ovalo(ctx,x,y,r+1,r+1,"#aca7a1","#3e3a37",1.3);
  ovalo(ctx,x,y,r-2,r-2,"#eee1bd","#7c674f",1.3);
  ovalo(ctx,x,y,r-5,r-5,null,"#d0bf94",.9);
  tornillos(ctx,x,y,r+1.7,6,acero,2);
}

function congas(ctx: CanvasRenderingContext2D) {
  linea(ctx, 24, 66, 96, 54, "#575d60", 6);
  linea(ctx, 43, 75, 36, 85, metal, 3.5);
  linea(ctx, 79, 75, 87, 84, metal, 3.5);
  conga(ctx,35,60,20);
  conga(ctx,85,60,20);
}

function congasTres(ctx: CanvasRenderingContext2D) {
  conga(ctx, 31, 37, 20);
  conga(ctx, 89, 37, 20);
  conga(ctx, 60, 78, 20);
}

function cajaVallenata(ctx: CanvasRenderingContext2D) {
  ovalo(ctx,60,63,29,29,"#624b3a","#372d2c",2);
  const radioExterior = 29, radioInterior = 25;
  for (let i=0;i<12;i++) {
    const a=i*2*Math.PI/12, b=a+Math.PI/12;
    linea(ctx,60+radioExterior*Math.cos(a),63+radioExterior*Math.sin(a),
      60+radioInterior*Math.cos(b),63+radioInterior*Math.sin(b),"#dbc8a1",2.3);
  }
  ovalo(ctx,60,63,25.2,25.2,"#ab7651","#402f27",1.9);
  ovalo(ctx,60,63,22.5,22.5,"#ecdfbe","#6d5644",1.3);
  ovalo(ctx,60,63,19.4,19.4,null,"#cdbe9c",1);
}

function bateriaElectronica(ctx: CanvasRenderingContext2D, deMalla: boolean) {
  const union = "#a2a8a6";
  for (const [x, y, x2, y2] of [[21, 73, 21, 45], [21, 45, 99, 45], [99, 45, 99, 73], [31, 58, 47, 62], [88, 58, 79, 62]]) {
    linea(ctx, x, y, x2, y2, tinta, 6);
    linea(ctx, x, y, x2, y2, union, 3);
  }
  for (const [x, y] of [[21, 74], [99, 74]]) caja(ctx, x - 6, y, 12, 6, 2, "#565b5d", tinta, 1.4);
  const parches = deMalla ? [[38, 58, 11], [51, 43, 10], [70, 43, 10], [83, 63, 11]] : [[38, 59, 10], [57, 45, 9], [76, 58, 10]];
  for (const [x, y, radio] of parches) {
    if (deMalla) tambor(ctx, x, y, radio);
    else ovalo(ctx, x, y, radio, radio, "#444b4f", "#93999b", 1.8);
  }
  for (const [x, y] of [[24, 38], [93, 36]]) {
    ovalo(ctx, x, y, 12, 11, "#3b4145", "#92999b", 1.9);
    ovalo(ctx, x, y, 3, 2.7, "#697378", tinta, 1.1);
  }
  caja(ctx, 23, 51, 13, 9, 2, "#252b2e", "#8d9799", 1.3);
  caja(ctx, 25, 53, 5, 3, 1, "#99b3a2", null);
  caja(ctx, 55, 72, 13, 12, 2.5, "#525b5f", "#9da4a5", 1.5);
  caja(ctx, 58, 84, 7, 10, 1.5, "#333a3d", "#969fa1", 1.3);
}

/** Bombardino: campana ancha hacia arriba, codo grande abajo y pistones en el centro. */
function bombardino(ctx: CanvasRenderingContext2D) {
  const laton = "#d9a04a", borde = "#4a3012", bomba = (d: string, ancho: number) => {
    const forma = new Path2D(d);
    ctx.strokeStyle = borde; ctx.lineWidth = ancho + 2.4; ctx.stroke(forma);
    ctx.strokeStyle = laton; ctx.lineWidth = ancho; ctx.stroke(forma);
  };
  bomba("M80 74 L80 46 Q80 38 73 38 Q66 38 66 46 L66 66", 5.5);
  bomba("M42 66 L42 84 A19 19 0 0 0 80 84 L80 62", 9.5);
  silueta(ctx, "M18 12 Q35 22 37 46 L36.5 70 L47.5 70 L47 46 Q49 22 66 12 Z", laton, borde, 1.8);
  ovalo(ctx, 42, 12, 24, 5, "#8a5a1e", borde, 1.8);
  for (const x of [52, 57.5, 63]) {
    caja(ctx, x - 2.4, 49, 4.8, 33, 1.6, "#e8bd70", borde, 1);
    linea(ctx, x, 49, x, 44, acero, 1.6);
    caja(ctx, x - 2.6, 42, 5.2, 2.6, 1.2, acero, "#4a4b47", .8);
  }
  linea(ctx, 66, 33, 90, 30, borde, 4.4); linea(ctx, 66, 33, 88, 30.3, laton, 2.4);
  caja(ctx, 88, 26, 7, 8, 2, acero, "#4a4b47", 1);
}

/** Banjo de cinco cuerdas: parche redondo, aro con ganchos y la clavija de la quinta a mitad del mástil. */
function banjo(ctx: CanvasRenderingContext2D) {
  ctx.translate(60, 62);
  ctx.rotate(-.42);
  ovalo(ctx, 0, 27, 24, 24, "#6a3a22", "#24130a", 2.4);
  ovalo(ctx, 0, 27, 20.6, 20.6, "#a3a9ad", "#3f4448", 1);
  tornillos(ctx, 0, 27, 20, 16, "#4a4f53", 1);
  ovalo(ctx, 0, 27, 18, 18, "#efe3c4", "#70767a", 1.2);
  silueta(ctx, "M-3.2 -36 L3.2 -36 L3.8 11 L-3.8 11 Z", "#33261d", "#1f1612", 1);
  silueta(ctx, "M-4 -35 L-5.4 -51 Q0 -54 5.4 -51 L4 -35 Z", "#6a3a22", "#2c170c", 1.4);
  for (const y of [-47, -41]) for (const x of [-7.4, 7.4]) caja(ctx, x - 2, y - 1.3, 4, 2.6, 1, "#efe6cf", "#6b5a44", .6);
  caja(ctx, -8.6, -16, 5, 2.8, 1, "#efe6cf", "#6b5a44", .7);
  trastes(ctx, 0, 10, -33, 9);
  caja(ctx, -7, 33, 14, 2.6, .8, "#9a6a3a", "#3a2212", .7);
  cuerdas(ctx, 0, -36, 43, 5, 1);
}

type Ilustracion = readonly [pintar: (ctx: CanvasRenderingContext2D) => void, x: number, y: number, ancho: number, alto: number];
const ilustraciones: Partial<Record<Tipo, Ilustracion>> = {
  bateria: [bateria, 5, 20, 110, 83],
  bateriaCompacta: [ctx => bateriaElectronica(ctx, false), 10, 24, 98, 72],
  bateriaMalla: [ctx => bateriaElectronica(ctx, true), 10, 24, 98, 72],
  guitarra: [guitarra, 25, 7, 71, 111],
  vihuela: [vihuela, 25, 7, 71, 111],
  requinto: [requinto, 25, 7, 71, 111],
  banjo: [banjo, 25, 7, 71, 111],
  bombardino: [bombardino, 14, 4, 84, 108],
  bajo: [bajo, 24, 0, 67, 114],
  violin: [ctx => conArco(ctx, 15, 46, 0, "#a4532c"), 22, 8, 76, 104],
  viola: [ctx => conArco(ctx, 18, 42, 0, "#8d4526"), 20, 8, 82, 104],
  violonchelo: [ctx => cuerdaFrotada(ctx, 22, 38, 12, "#a9552c"), 22, 8, 78, 104],
  contrabajo: [ctx => cuerdaFrotada(ctx, 27, 36, 8, "#7d3f22"), 18, 8, 84, 104],
  guitarraClasica: [guitarraClasica, 20, 6, 80, 108],
  clarinete: [clarinete, 25, 6, 70, 108],
  flauta: [flauta, 22, 10, 76, 100],
  teclado: [teclado, 5, 36, 110, 49],
  voz: [voz, 23, 20, 75, 79],
  pa: [pa, 18, 26, 84, 70],
  sub: [subgrave, 15, 22, 90, 76],
  monitor: [monitor, 13, 32, 94, 62],
  cajon: [cajon, 10, 10, 100, 100],
  congas: [congas, 10, 32, 100, 56],
  congasTres: [congasTres, 6, 12, 108, 91],
  cajaVallenata: [cajaVallenata, 29, 32, 62, 62],
};

function ilustracionDeModelo(tipo: Tipo, modelo: string): Ilustracion | undefined {
  if (tipo === "guitarra" && guitarrasElectricas[modelo]) return [ctx => electrica(ctx, guitarrasElectricas[modelo]), 21, 7, 78, 110];
  if (tipo === "guitarraClasica" && acusticas[modelo]) return [ctx => acustica(ctx, acusticas[modelo]), 20, 6, 80, 108];
}

/** El modelo tiene dibujo propio: la foto genérica de su tipo lo haría ver igual a los demás. */
export const tieneSilueta = (e: { tipo: Tipo; modeloComercial?: string }) => Boolean(ilustracionDeModelo(e.tipo, e.modeloComercial ?? ""));

/** Ajusta la silueta a su espacio sin alterar sus proporciones ni las medidas del plano. */
export function dibujarIlustracion(ctx: CanvasRenderingContext2D, tipo: Tipo, ancho: number, alto: number, modelo = ""): boolean {
  const ilustracion = ilustracionDeModelo(tipo, modelo) ?? ilustraciones[tipo];
  if (!ilustracion) return false;
  const [pintar, x, y, anchoArte, altoArte] = ilustracion;
  const escala = Math.min(ancho / anchoArte, alto / altoArte);
  ctx.save();
  // Dibujados desde el puesto del músico; en la planta él queda al fondo, de cara al público.
  if (tipo === "teclado" || tipo === "bateriaMalla" || tipo === "bateriaCompacta") ctx.rotate(Math.PI);
  ctx.scale(escala, escala);
  ctx.translate(-x - anchoArte / 2, -y - altoArte / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  pintar(ctx);
  ctx.restore();
  return true;
}
