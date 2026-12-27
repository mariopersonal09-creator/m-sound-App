import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { tejerFilas } from "./stage-plot-rejilla.ts";
import type { Prenda } from "./stage-plot-ropa.ts";

// Zapatos del visor realista. La pieza que recibe da el sitio, el giro y la
// talla del pie; aquí se dibuja la horma, la suela, las piezas del corte y los
// cordones. Es solo dibujo: el apoyo y la huella salen de la pieza original.

type Rgb = [number, number, number];
export type Calzado = "tenis" | "cordones" | "mocasin" | "bailarina";
const VUELTA = 2 * Math.PI;
const rgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const tono = (c: Rgb, k: number): Rgb => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const limitar = (u: number) => Math.min(1, Math.max(0, u));
const paso = (a: number, b: number, x: number) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const largo = (v: Vector) => Math.hypot(v[0], v[1], v[2]);
const media = (l: Vector[]) => escalar(l.reduce(sumar), 1 / l.length);
/** Perfil suave por puntos [y, valor]. */
const perfil = (l: readonly (readonly [number, number])[], y: number) => {
  if (y <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++) if (y <= l[i][0]) { const [a, va] = l[i - 1], [b, vb] = l[i]; return va + (vb - va) * paso(a, b, y); }
  return l.at(-1)![1];
};

/** Horma de cada calzado, en metros sobre un pie de 27,4 cm: y negativa es la punta. */
const hormas = {
  tenis: { punta: .86, empeine: [[-.137, .031], [-.112, .043], [-.075, .050], [-.035, .066], [.010, .088], [.045, .094], [.100, .088], [.137, .070]], suela: [[-.137, .024], [0, .025], [.137, .031]], hueco: 0 },
  cordones: { punta: 1.02, empeine: [[-.137, .018], [-.110, .034], [-.070, .043], [-.030, .061], [.012, .083], [.045, .090], [.100, .082], [.137, .066]], suela: [[-.137, .009], [-.030, .010], [.050, .025], [.137, .028]], hueco: .013 },
  mocasin: { punta: .94, empeine: [[-.137, .022], [-.110, .036], [-.070, .042], [-.030, .055], [.012, .070], [.045, .076], [.100, .070], [.137, .060]], suela: [[-.137, .010], [-.030, .011], [.050, .021], [.137, .024]], hueco: .009 },
  bailarina: { punta: .92, empeine: [[-.137, .020], [-.110, .031], [-.070, .040], [-.030, .056], [.012, .078], [.045, .088], [.100, .078], [.137, .050]], suela: [[-.137, .007], [-.030, .008], [.050, .017], [.137, .021]], hueco: .008 },
} as const satisfies Record<Calzado, { punta: number; empeine: readonly (readonly [number, number])[]; suela: readonly (readonly [number, number])[]; hueco: number }>;

/** Qué calzado pide la ropa: cuero de cordones con traje, mocasín en café o miel, bailarina con falda y tenis en lo demás. */
export function calzadoDe(corte: string, zapatos: string, conFalda: boolean): Calzado {
  if (conFalda) return "bailarina";
  if (corte === "elegante" || corte === "chaleco") return "cordones";
  return zapatos === "#5b3a24" || zapatos === "#9a6a3a" ? "mocasin" : "tenis";
}

export function hacerZapato(p: Pieza, lado: number, tipo: Calzado, piel: string, fina: boolean): Prenda[] {
  const n = p.anilloSuave!, a = p.vertices.slice(0, n), c = media(a), dx = restar(a[0], a[n / 2]), dy = restar(a[n / 4], a[3 * n / 4]);
  const sx = largo(dx) / .0964, sy = largo(dy) / .26, ex = unidad(dx), arriba = unidad(cruz(dx, dy)), ey = cruz(arriba, ex), sz = (sx + sy) / 2;
  const enEscena = (x: number, y: number, z: number): Vector => sumar(c, sumar(sumar(escalar(ex, x * sx), escalar(ey, y * sy)), escalar(arriba, z * sz)));
  const color = rgb(p.color), claro = (color[0] + color[1] + color[2]) / 3 > 150, cPiel = rgb(piel), h = hormas[tipo], tenis = tipo === "tenis";
  const goma: Rgb = claro ? [206, 198, 182] : [226, 220, 206], suelaC: Rgb = tenis ? goma : claro ? [150, 118, 84] : [46, 36, 30];

  // Planta: ancha en los nudillos, recogida en el arco y redonda en el talón. La punta mira un poco hacia dentro.
  const C = fina ? 64 : 36, centroX = (y: number) => -lado * .011 * limitar(-y / .137) ** 2.2;
  const ancho = (y: number) => perfil([[-.137, .048], [-.062, .0515], [.022, .0395], [.075, .0360], [.137, .0375]], y);
  const contorno = (t: number): [number, number] => {
    const s = Math.sin(t), k = Math.cos(t), y = .137 * Math.sign(s) * Math.abs(s) ** (s < 0 ? h.punta : .82);
    // La cara de dentro es más recta que la de fuera.
    const dentro = Math.sign(k) === -lado ? .95 : 1.03;
    return [centroX(y) + Math.sign(k) * Math.abs(k) ** (s < 0 ? .80 + .2 * (h.punta - .86) : .74) * ancho(y) * dentro, y];
  };
  const levanta = (y: number) => (tenis ? .009 : .007) * paso(-.070, -.137, y) ** 1.3;
  const cantoSuela = (y: number) => perfil(h.suela, y) + levanta(y);
  const potencia = (y: number) => perfil([[-.137, 2.5], [-.06, 2.25], [.0, 2.0], [.07, 2.6], [.137, 3.4]], y);
  const sobre = (y: number, r: number) => { const q = potencia(y); return cantoSuela(y) + perfil(h.empeine, y) * Math.max(0, 1 - r ** q) ** (1 / q); };

  const v: Vector[] = [], col: Rgb[] = []; let filas = 0;
  const fila = (de: (t: number) => { p: [number, number, number]; c: Rgb }) => {
    for (let j = 0; j < C; j++) { const r = de(j * VUELTA / C); v.push(enEscena(...r.p)); col.push(r.c); }
    filas++;
  };
  // Suela: planta, arco levantado delante del tacón, canto y filete.
  const planta = (y: number) => levanta(y) * .9 + h.hueco * paso(.052, .040, y) * paso(-.035, .010, y);
  const eje = (y: number) => Math.max(-.085, Math.min(.092, y));
  for (const [r, z, k] of [[.02, 0, .45], [.93, 0, .5], [tenis ? .985 : .97, .004, .72], [tenis ? 1.03 : 1.015, .42, .98], [tenis ? 1.035 : 1.03, .86, 1.02], [tenis ? 1.02 : 1.02, 1, 1.04], [.965, 1.0, .5]] as const) fila(t => {
    const [x, y] = contorno(t), ys = eje(y), xs = centroX(ys), b = planta(y), alto = cantoSuela(y), zeta = z <= .01 ? b + z : b + (alto - b) * z;
    // Vira de color en los tenis: una línea fina a media suela.
    return { p: [xs + (x - xs) * r, ys + (y - ys) * r, zeta], c: tono(suelaC, k) };
  });
  // Corte: de la vira a la lengüeta.
  const N = fina ? 22 : 12, puntera = (x: number, y: number) => y + 5.5 * x * x;
  const pintar = (x: number, y: number, r: number): Rgb => {
    const u = x - centroX(y), ax = Math.abs(u), cerca = (d: number, w: number) => Math.exp(-((d / w) ** 2));
    if (y > .012 && y < .088 && r < .62) return tipo === "bailarina" ? cPiel : tono(color, .34);
    if (tipo === "bailarina") {
      const escote = -.066 + 9 * u * u, dentro = paso(escote - .004, escote + .003, y) * (1 - paso(.60, .70, r));
      const k = 1 - .22 * cerca(y - escote, .004) * (1 - paso(.6, .8, r));
      return [0, 1, 2].map(i => (color[i] * (1 - dentro) + cPiel[i] * dentro) * k) as Rgb;
    }
    if (tenis) {
      const borde = puntera(u, y) + .088, tapa = 1 - paso(-.003, .003, borde);
      const cara = tono(color, 1 - .24 * cerca(ax - .0265, .0022) * paso(-.066, -.060, y) * paso(.040, .030, y) - .20 * cerca(y - .070 - .25 * ax, .0028) * paso(.3, .6, r) - .22 * cerca(borde, .0032));
      const lengua = ax < .0125 && y > -.060 ? 1 : 0, k = r > .965 ? .72 : 1;
      return [0, 1, 2].map(i => ((cara[i] * (lengua ? .74 : 1)) * (1 - tapa) + goma[i] * (claro ? .93 : .98) * tapa) * k) as Rgb;
    }
    if (tipo === "cordones") {
      const borde = puntera(u, y) + .078, k = 1 - .34 * cerca(borde, .0026) - .26 * cerca(ax - .024 - .10 * (y + .04), .0022) * paso(-.056, -.050, y) * paso(.040, .030, y);
      return tono(color, (ax < .0095 && y > -.050 ? .72 : 1) * k * (r > .97 ? .70 : 1));
    }
    // Mocasín: costura en U sobre la pala y antifaz en el empeine.
    const lU = Math.hypot(u / .031, Math.min(0, y + .062) / .046) - 1, banda = paso(-.034, -.031, y) * paso(-.006, -.009, y);
    return tono(color, (1 - .36 * cerca(lU, .07) * (y < -.032 ? 1 : 0)) * (1 + .16 * banda) * (1 - .30 * (cerca(y + .0325, .002) + cerca(y + .0075, .002))) * (r > .97 ? .70 : 1));
  };
  for (let i = 0; i <= N; i++) {
    const g = Math.PI / 2 * (1 - i / N);
    fila(t => {
      const [xc, yc] = contorno(t), ys = eje(yc), xs = centroX(ys), q = potencia(yc), r = Math.sin(g) ** (2 / q) * (i === N ? 0 : 1);
      const x = xs + (xc - xs) * r * .985, y = ys + (yc - ys) * r * .985;
      return { p: [x, y, sobre(y, r) - .0005], c: pintar(x, y, r) };
    });
  }
  const salida: Prenda[] = [{ ...tejerFilas(v, col, C, filas), tipo: "cuero" }];
  if (tipo === "tenis" || tipo === "cordones") {
    // Cordones: tramos cruzados que siguen el empeine, cada uno con su grueso.
    const cL: Rgb = tenis ? claro ? [236, 232, 222] : [238, 234, 224] : tono(color, 1.5), grueso = tenis ? .0030 : .0017, media = tenis ? .0190 : .0140;
    const ys = tenis ? [-.052, -.037, -.022, -.007, .008] : [-.041, -.028, -.015, -.002], lados = fina ? 8 : 5, pasos = fina ? 8 : 4;
    ys.forEach((y0, k) => {
      const vL: Vector[] = [], cc: Rgb[] = [], sesgo = (k % 2 ? 1 : -1) * .0035;
      const punto = (s: number): Vector => { const x = media * s, y = y0 + sesgo * s, w = ancho(y); return enEscena(centroX(y) + x, y, sobre(y, Math.min(.98, Math.abs(x) / w)) + grueso * (.75 - 1.5 * Math.max(0, Math.abs(s) - .8) / .2)); };
      for (let i = 0; i <= pasos; i++) {
        const s = -1 + 2 * i / pasos, o = punto(s), dir = unidad(restar(punto(s + .05), punto(s - .05))), w = unidad(cruz(dir, arriba)), u = cruz(w, dir);
        for (let j = 0; j < lados; j++) { const q = j * VUELTA / lados; vL.push(sumar(o, escalar(sumar(escalar(w, Math.cos(q) * 1.25), escalar(u, Math.sin(q) * .8)), grueso * sz))); cc.push(tono(cL, .86 + .14 * Math.max(0, Math.sin(q)))); }
      }
      salida.push({ ...tejerFilas(vL, cc, lados, pasos + 1), tipo: "tela" });
    });
  }
  return salida;
}
