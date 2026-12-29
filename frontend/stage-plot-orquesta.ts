import { estaturaInicial, medidasIniciales, type Elemento, type InstrumentoOrquesta } from "./stage-plot-modelo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { caja, type Pieza } from "./stage-plot-equipo.ts";
import { figuraHumana, pielDeAnillos, prepararFigura, puntoHombro, segmentosDelBrazo, tramo, HUMERO, ANTEBRAZO, type PiernaSentada, type PoseHumana } from "./stage-plot-humano.ts";
import { inclinarTorso, posturaEscena, type PosturaEscena } from "./stage-plot-postura.ts";
import { seCruzan } from "./stage-plot-cruces.ts";
import { opcionesCodo } from "./stage-plot-poses.ts";

// Instrumentos de orquesta. Cada uno se construye en metros en su propio marco: S va de la base a la
// cabeza, N sale por la cara de las cuerdas o las llaves y W = S × N queda del lado agudo. La postura solo
// decide dónde se apoya ese marco en el cuerpo; los puntos de cada dedo salen del instrumento ya puesto.


/** Medidas reales de lutería en metros (4/4; el contrabajo, 3/4). */
interface Cuerda {
  caja: number; anchos: [abajo: number, cintura: number, arriba: number]; aros: number; arco: number; puente: number; mango: number; cabeza: number;
  diapason: number; cejuela: number; ancho: number; altura: number; grueso: number; pica: number; tono: string; clasica?: true;
}
export const luteria: Record<Exclude<InstrumentoOrquesta, "clarinete" | "flauta">, Cuerda> = {
  violin: { caja: .356, anchos: [.208, .112, .168], aros: .031, arco: .015, puente: .161, mango: .130, cabeza: .105, diapason: .270, cejuela: .024, ancho: .042, altura: .033, grueso: .019, pica: 0, tono: "#93482a" },
  viola: { caja: .395, anchos: [.234, .130, .188], aros: .038, arco: .017, puente: .185, mango: .148, cabeza: .120, diapason: .310, cejuela: .026, ancho: .046, altura: .037, grueso: .021, pica: 0, tono: "#7f4128" },
  violonchelo: { caja: .755, anchos: [.440, .232, .342], aros: .118, arco: .026, puente: .355, mango: .280, cabeza: .190, diapason: .580, cejuela: .032, ancho: .062, altura: .088, grueso: .030, pica: .22, tono: "#7a3f25" },
  contrabajo: { caja: 1.11, anchos: [.665, .370, .500], aros: .200, arco: .027, puente: .510, mango: .450, cabeza: .250, diapason: .850, cejuela: .043, ancho: .088, altura: .155, grueso: .040, pica: .09, tono: "#744027" },
  guitarraClasica: { caja: .485, anchos: [.370, .236, .280], aros: .095, arco: .002, puente: .100, mango: .265, cabeza: .190, diapason: .420, cejuela: .052, ancho: .062, altura: .010, grueso: .023, pica: 0, tono: "#c39058", clasica: true },
};
const ebano = "#33292a", cuerdaClara = "#cfcbc1", plata = "#b9c0c6", granadillo = "#3b3540", arce = "#8a4a28";

type Marco = { o: Vector; s: Vector; n: Vector; w: Vector; q: number };
/** Marco ortogonal: `o` es la base de la caja; `q`, la talla del instrumento. */
function marco(o: Vector, s: Vector, n: Vector, q = 1): Marco {
  const S = unidad(s), N = unidad(restar(n, escalar(S, producto(n, S))));
  return { o, s: S, n: N, w: cruz(S, N), q };
}
const en = (m: Marco, s: number, w = 0, n = 0): Vector => sumar(m.o, sumar(escalar(m.s, s * m.q), sumar(escalar(m.w, w * m.q), escalar(m.n, n * m.q))));
const hacia = (m: Marco, s: number, w: number, n: number): Vector => sumar(escalar(m.s, s), sumar(escalar(m.w, w), escalar(m.n, n)));
/** Piel de anillos con cantos vivos: cada arista decide si se suaviza y la malla no se vuelve a dividir. */
const solida = (anillos: Vector[][], color: string): Pieza => ({ ...pielDeAnillos(anillos, color), anilloSuave: undefined, ejeVeta: [0, anillos[0].length] });
/** Curva suave que pasa por todos los puntos (Catmull-Rom). */
const porPuntos = (p: Vector[], n = 3) => p.slice(1).flatMap((b, i) => {
  const a = p[i], x = p[i - 1] ?? a, y = p[i + 2] ?? b;
  return Array.from({ length: n }, (_, k): Vector => { const t = (k + (i ? 1 : 0)) / (i ? n : n - 1); return [0, 1, 2].map(e => .5 * (2 * a[e] + (b[e] - x[e]) * t + (2 * x[e] - 5 * a[e] + 4 * b[e] - y[e]) * t * t + (3 * a[e] - x[e] - 3 * b[e] + y[e]) * t ** 3)) as Vector; });
});
/** Tubo de sección redonda por una ruta, con el marco transportado. */
function tubo(ruta: Vector[], radio: number | number[], color: string, lados = 10): Pieza {
  let u: Vector = [0, 0, 1];
  return pielDeAnillos(ruta.map((p, i) => {
    const eje = unidad(restar(ruta[i + 1] ?? p, ruta[i - 1] ?? p));
    if (Math.abs(producto(u, eje)) > .95) u = Math.abs(eje[0]) < .9 ? [1, 0, 0] : [0, 1, 0];
    u = unidad(restar(u, escalar(eje, producto(u, eje))));
    const v = cruz(eje, u), r = typeof radio === "number" ? radio : radio[i];
    return Array.from({ length: lados }, (_, j) => { const a = j * 2 * Math.PI / lados; return sumar(p, sumar(escalar(u, r * Math.cos(a)), escalar(v, r * Math.sin(a)))); });
  }), color);
}

const suave = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Medio ancho de la caja a la altura t (0 abajo, 1 en el mango). Con puntas en las CC, salvo la guitarra. */
function contorno({ anchos: [a, c, b], clasica }: Cuerda, bajo: boolean) {
  const [A, C, B] = [a / 2, c / 2, b / 2];
  return (t: number) => {
    const elipse = (r: number, x: number) => r * Math.sqrt(Math.max(.012, 1 - x * x));
    if (t < .21) return elipse(A, (.21 - t) / .21);
    if (clasica) return t < .60 ? A + (C - A) * suave((t - .24) / .36) : t < .81 ? C + (B - C) * suave((t - .60) / .21) : elipse(B, (t - .81) / .205);
    if (t < .385) return A - (A - C) * .30 * suave((t - .21) / .175);
    // La C une las dos puntas; el contorno es continuo y las puntas quedan como arista.
    if (t < .655) { const x = (t - .52) / .135; return C + ((x < 0 ? A - (A - C) * .30 : B - (B - C) * .22) - C) * Math.abs(x) ** 3.2; }
    const hombro = bajo ? .74 : .80;
    if (t < hombro) return B - (B - C) * .22 * (1 - suave((t - .655) / (hombro - .655)));
    // El contrabajo cae de hombros hacia el mango; los demás cierran en curva.
    const x = (t - hombro) / (1 - hombro); return bajo ? B * (1 - .80 * suave(x) ** 1.1) : elipse(B, Math.min(1, x * .985));
  };
}

function cuerpoDeCuerda(m: Marco, c: Cuerda, bajo: boolean, fino: boolean): Pieza[] {
  const W = contorno(c, bajo), H = c.aros, G = Math.min(.006, .004 + c.caja * .003), L = c.caja, borde = Math.min(.005, c.caja * .010);
  const base = c.clasica ? Array.from({ length: 25 }, (_, i) => (1 - Math.cos(Math.PI * i / 24)) / 2)
    : [0, .005, .016, .034, .06, .10, .15, .21, .28, .34, .365, .384, .386, .398, .42, .47, .52, .57, .615, .64, .654, .656, .67, .70, .73, .76, .79, .82, .85, .88, .91, .935, .955, .973, .988, 1];
  // De cerca, un corte más entre cada par: el contorno se lee curvo y las puntas de la C siguen vivas.
  const cortes = fino ? base.flatMap((t, i) => i && t - base[i - 1] > .008 ? [(t + base[i - 1]) / 2, t] : [t]) : base;
  const puntos = fino ? 9 : 7;
  // Tapa y fondo abombados con el borde volado; entre los dos, los aros un poco metidos.
  const plato = (n0: number, sentido: 1 | -1, color: string): Pieza => ({ ...solida(cortes.map(t => {
    const r = W(t) + borde, largo = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** .55, fila = (altura: (x: number) => number) =>
      Array.from({ length: puntos }, (_, i) => { const x = -Math.cos(Math.PI * i / (puntos - 1)); return [x * r, n0 + altura(x)] as const; });
    const curva = fila(x => sentido * (G + c.arco * largo * Math.cos(x * Math.PI / 2) ** 1.4)), plana = fila(() => 0);
    const [arriba, abajo] = sentido > 0 ? [curva, plana] : [plana, curva];
    return [...arriba, ...abajo.reverse()].map(([w, n]) => en(m, t * L, w, n));
  }), color), material: "laca" });
  const aros: Pieza = { ...solida(cortes.map(t => {
    const r = Math.max(.004, W(t) - .001), lados = Array.from({ length: 4 }, (_, i) => i / 3);
    return [...lados.map(k => en(m, t * L, -r + 2 * r * k, H + .0005)), ...lados.map(k => en(m, t * L, r - 2 * r * k, -.0005))];
  }), arce), material: "laca" };
  return [aros, plato(0, -1, bajo ? "#7c4324" : arce), plato(H, 1, c.tono)];
}

/** Altura de la cuerda k (0 la más grave) en la posición s, medida desde el fondo de la caja. */
const cuerdasDe = (c: Cuerda) => c.clasica ? 6 : 4;
function cuerdaEn(c: Cuerda, k: number, s: number): [w: number, n: number] {
  const n = cuerdasDe(c), x = k / (n - 1) - .5, fin = c.caja + c.mango, t = (s - c.puente) / (fin - c.puente);
  const alto = c.aros + c.arco + .006, curva = c.clasica ? 0 : (1 - 4 * x * x) * .10 * c.ancho;
  return [x * (c.ancho * .80 + (c.cejuela * .72 - c.ancho * .80) * t), alto + (c.altura + curva) * (1 - t) + (c.clasica ? .008 : .010 + .16 * c.cejuela) * t];
}
/** Cara del diapasón bajo las cuerdas, en s. */
const caraDiapason = (c: Cuerda, s: number) => cuerdaEn(c, 1, s)[1] - (c.clasica ? .004 : .0025 + .012 * (c.caja + c.mango - s) * c.altura / .033 * .2);

function instrumentoDeCuerda(m: Marco, c: Cuerda, bajo: boolean, fino: boolean): Pieza[] {
  const fin = c.caja + c.mango, inicioD = fin - c.diapason, lados = 8, piezas = cuerpoDeCuerda(m, c, bajo, fino);
  const anchoD = (s: number) => c.cejuela + (c.ancho - c.cejuela) * (fin - s) / c.diapason;
  const loncha = (s: number, a: number, n0: number, n1: number, redondo = 1): Vector[] => Array.from({ length: lados * 2 }, (_, i) => {
    const t = Math.PI * i / (lados - .5), x = -Math.cos(t), y = Math.sin(t);
    return en(m, s, x * a / 2 * (y < 0 ? 1 : 1), y >= 0 ? n1 - (n1 - n0) * .25 * (1 - y) : n0 + (n1 - n0) * .55 * (1 + y * redondo));
  });
  // Mango de arce y diapasón de ébano encima.
  const cuello = [c.caja - .006, c.caja + .25 * c.mango, c.caja + .7 * c.mango, fin];
  piezas.push({ ...solida(cuello.map((s, i) => loncha(s, anchoD(s) * .98, caraDiapason(c, s) - c.grueso * (i ? 1 : 1.5), caraDiapason(c, s) - .004)), c.tono), material: "madera", respaldo: "dorso del mástil" as const });
  piezas.push({ ...solida([inicioD, inicioD + c.diapason * .35, inicioD + c.diapason * .7, fin].map(s => loncha(s, anchoD(s), caraDiapason(c, s) - Math.min(.012, .007 + .1 * c.cejuela * .5), caraDiapason(c, s), .2)), ebano), material: "madera" });
  delete piezas.at(-2)!.respaldo;
  // Tacón del contrabajo: une el mástil con la caja y termina antes de donde pisa la mano.
  if (bajo) piezas.push({ ...solida(([[-.012, .084, .012], [.012, .078, .030], [.040, .064, .105], [.070, .056, .175], [.100, .050, .215]] as const).map(([d, a, n]) =>
    loncha(c.caja + d, a, Math.min(n, caraDiapason(c, c.caja + d) - c.grueso), caraDiapason(c, c.caja + d) - .012)), c.tono), material: "madera" });
  const nCab = caraDiapason(c, fin) - c.grueso * .5;
  if (c.clasica) {
    // Pala calada de seis clavijas, boca con roseta y puente pegado a la tapa.
    piezas.push({ ...solida([[fin, .056], [fin + .03, .070], [fin + .15, .074], [fin + c.cabeza, .066]].map(([s, a]) => loncha(s, a, nCab - .012 - (s - fin) * .22, nCab + .006 - (s - fin) * .22)), arce), material: "madera" });
    for (const w of [-1, 1]) for (const k of [.05, .09, .13]) piezas.push({ ...tubo([en(m, fin + k, w * .036, nCab - .01 - k * .22), en(m, fin + k, w * .054, nCab - .012 - k * .22)], .008 * m.q, "#e9e0cc"), material: "laca" });
    const boca = c.caja * .655, cara = c.aros + .0065 + c.arco;
    for (const [r, alto, color] of [[.060, .0008, "#5a2f1c"], [.052, .0012, "#d9b27a"], [.046, .0018, "#241a18"]] as const)
      piezas.push(solida([cara - .002, cara + alto].map(n => Array.from({ length: 20 }, (_, i) => { const a = -i * Math.PI / 10; return en(m, boca + r * Math.cos(a), r * Math.sin(a), n); })), color));
    piezas.push({ ...solida([-.085, -.04, .04, .085].map(w => ([[-.012, 0], [.012, 0], [.010, .009], [-.010, .009]] as const).map(([s, n]) => en(m, c.puente + s, w, cara - .001 + n * (Math.abs(w) > .05 ? .6 : 1)))), "#4b2c20"), material: "madera" });
  } else {
    // Clavijero, voluta y clavijas.
    const k = c.cabeza;
    piezas.push({ ...solida([[fin, 1, 0], [fin + k * .35, .95, .02], [fin + k * .62, .74, .10], [fin + k * .80, .60, .10]].map(([s, a, b]) => loncha(s, c.cejuela * 1.12 * a, nCab - c.grueso * .75 - b * k * .5, nCab + c.grueso * .35 - b * k * .6)), c.tono), material: "laca" });
    // La voluta: una cinta que sube por el dorso, pasa por arriba y se enrolla hasta el ojo, cada vez más ancha.
    const pasos = fino ? 40 : 18, giro = 3.5 * Math.PI, ojoS = fin + k * .835, ojoN = nCab - k * .02;
    piezas.push({ ...solida(Array.from({ length: pasos + 1 }, (_, i) => {
      const t = i / pasos, a = -Math.PI / 2 + giro * t, radio = k * (.160 * (1 - t) ** 1.15 + .018), grueso = k * (.046 * (1 - t) + .020), w = c.cejuela * (.34 + .34 * t);
      const p = (l: number, d: number): Vector => en(m, ojoS + Math.cos(a) * (radio + d) , w * l, ojoN + Math.sin(a) * (radio + d));
      return [p(-1, -grueso * .3), p(-.7, -grueso * .5), p(.7, -grueso * .5), p(1, -grueso * .3), p(1, grueso * .3), p(.7, grueso * .5), p(-.7, grueso * .5), p(-1, grueso * .3)];
    }), c.tono), material: "laca" });
    for (const [i, s] of [.14, .28, .42, .56].entries()) { const l = i % 2 ? 1 : -1, d = c.cejuela * .55 + .30 * k * (bajo ? .55 : 1);
      piezas.push({ ...tubo([0, .55, .60, 1].map(t => en(m, fin + s * k, -l * c.cejuela * .5 * (1 - t) + l * d * t, nCab)), [.0035, .0035, .008, .007].map(r => r * m.q * (.6 + k * 4)), ebano, 8), material: "laca" }); }
    // Puente, cordal y efes.
    const [, alto] = cuerdaEn(c, 1, c.puente), cara = c.aros + c.arco + .004, e = Math.min(.012, .003 + c.altura * .06);
    piezas.push({ ...solida([[cara, c.altura * .50 + .004], [cara + (alto - cara) * .22, c.altura * .44 + .003], [cara + (alto - cara) * .5, c.ancho * .36], [alto - .001, c.ancho * .44]].map(([n, a]) => ([[-e, a], [e, a], [e, -a], [-e, -a]] as const).map(([s, w]) => en(m, c.puente + s * (n > cara + .002 ? .6 : 1), w, n))), "#d8b27c"), material: "madera" });
    piezas.push({ ...solida([[.002, .30, c.aros * .8], [.03 * c.caja, .40, c.aros + c.arco * .5 + .010], [c.puente * .74, 1.0, cara + c.altura * .42]].map(([s, a, n]) => loncha(s, c.ancho * a, n - .008 * (.5 + c.caja), n)), ebano), material: "laca" });
    for (const l of [-1, 1]) {
      const f = c.anchos[1] * .33, h = .10 * c.caja, sobre = (s: number, w: number) => en(m, s, l * w, c.aros + .0052 + c.arco * Math.cos(w / (contorno(c, bajo)(s / c.caja)) * Math.PI / 2) ** 1.4 * Math.sin(Math.PI * s / c.caja) ** .55);
      const ruta = [[-1.0, 1.32], [-.86, 1.42], [-.70, 1.24], [-.30, 1.08], [.30, .90], [.70, .74], [.86, .56], [1.0, .66]].map(([s, w]) => sobre(c.puente + s * h, w * f));
      piezas.push(tubo(porPuntos(ruta), .0027 * m.q * (.65 + c.caja), "#1d1413", 6));
    }
  }
  for (let j = 0; j < cuerdasDe(c); j++) {
    const punto = (s: number) => { const [w, n] = cuerdaEn(c, j, s); return en(m, s, w, n); }, r = (.00075 + .00035 * c.caja) * m.q * (1.35 - j * .12);
    const cola: Vector[] = c.clasica ? [] : [en(m, c.puente * .74, cuerdaEn(c, j, c.puente)[0] * .7, c.aros + c.arco + .004 + c.altura * .42)];
    piezas.push({ ...tubo([...cola, punto(c.puente), punto(fin)], r, j > cuerdasDe(c) / 2 - 1 && c.clasica ? "#ece6da" : cuerdaClara, 6), material: "cuerda" });
  }
  if (c.pica) piezas.push({ ...tubo([en(m, .02, 0, c.aros * .5), en(m, -c.pica + .012, 0, c.aros * .5)], .0065 * m.q, plata), pulido: true },
    { ...tubo([en(m, -c.pica + .012, 0, c.aros * .5), en(m, -c.pica, 0, c.aros * .5)], [.010 * m.q, .008 * m.q], "#22262c"), material: "goma" });
  if (c.caja < .5 && !c.clasica) // Mentonera sobre el borde grave, junto al cordal.
    piezas.push({ ...pielDeAnillos([[-.004, .3], [.010, .85], [.030, 1], [.052, .85], [.066, .3]].map(([s, a]) => Array.from({ length: 12 }, (_, i) => { const t = -i * Math.PI / 6; return en(m, s, -c.anchos[0] * .235 + .040 * a * Math.cos(t + Math.PI), c.aros + .021 + .007 * a * Math.sin(-t)); })), ebano), material: "laca" });
  return piezas;
}

/** Arco: de `talon` a `punta`; las cerdas quedan del lado contrario a `fuera`. */
function arcoDe(talon: Vector, punta: Vector, fuera: Vector, q: number): Pieza[] {
  const eje = restar(punta, talon), u = unidad(fuera), a = (t: number, d: number) => sumar(sumar(talon, escalar(eje, t)), escalar(u, d * q));
  const lado = escalar(unidad(cruz(eje, u)), .0052 * q);
  const cinta = [a(.075, -.021), a(.975, -.021)].flatMap(p => [restar(p, lado), sumar(p, lado)]);
  return [{ ...tubo([a(0, 0), a(.02, 0), a(.25, -.004), a(.55, -.007), a(.85, -.003), a(1, 0)], [.0068, .0062, .0060, .0056, .0050, .0046].map(r => r * q), "#7a3a22"), material: "laca", contactoMano: undefined },
    { ...solida([[.030, .8], [.036, 1], [.088, 1], [.094, .8]].map(([t, k]) => ([[-1, -.004], [1, -.004], [1, -.023], [-1, -.023]] as const).map(([w, d]) => sumar(a(t, d * k), escalar(lado, w * 1.15)))), ebano), material: "laca" },
    { ...solida([[.968, -.024], [.985, -.026], [1.002, -.006]].map(([t, d]) => ([[-1, .003], [1, .003], [1, d], [-1, d]] as const).map(([w, n]) => sumar(a(t, n), escalar(lado, w)))), "#eee6d6"), material: "laca" },
    { color: "#efe8d8", vertices: [...cinta, ...cinta.map(v => sumar(v, escalar(u, .0022 * q)))], caras: [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], material: "cuerda" }];
}

const LARGO_CLARINETE = .66, LARGO_FLAUTA = .67, LABIO = .155;
/** `o` es la punta de la boquilla y S sube hacia la boca. */
function clarinete(m: Marco): Pieza[] {
  const p = (d: number, n = 0, w = 0) => en(m, -d, w, n), r = (l: number[]) => l.map(x => x * m.q);
  const piezas: Pieza[] = [{ ...tubo([p(0, .001), p(.02), p(.075), p(.088)], r([.006, .0095, .0125, .0125]), "#26252b", 14), material: "laca" },
    { ...tubo([p(.088), p(.10), p(.15), p(.155)], r([.0145, .0155, .0155, .0145]), granadillo, 14), material: "madera" },
    { ...tubo([p(.155), p(.35), p(.55)], r([.0135, .0138, .0148]), granadillo, 14), material: "madera" },
    { ...tubo([p(.55), p(.575), p(.61), p(.64), p(LARGO_CLARINETE)], r([.0165, .0175, .021, .029, .0365]), granadillo, 18), material: "madera" }];
  for (const d of [.153, .345, .352, .548, LARGO_CLARINETE - .003]) piezas.push({ ...tubo([p(d), p(d + .006)], (d > .6 ? .0372 : .0163) * m.q, plata, 16), pulido: true });
  for (const d of [.215, .238, .262, .400, .424, .449]) piezas.push({ ...tubo([p(d, .0125), p(d, .0172)], .0092 * m.q, plata, 12), pulido: true });
  for (const w of [-1, 1]) piezas.push({ ...tubo([p(.19, .011, w * .012), p(.52, .012, w * .013)], .0022 * m.q, plata, 6), pulido: true });
  for (const [d, w] of [[.185, .013], [.32, -.013], [.49, .014], [.515, -.014]]) piezas.push({ ...tubo([p(d, .006, w), p(d + .028, .009, w * 1.25)], [.0045 * m.q, .0065 * m.q], plata, 8), pulido: true });
  return piezas;
}
/** `o` es el centro del bisel; S va hacia la corona. */
function flauta(m: Marco): Pieza[] {
  const p = (d: number, n = 0, w = 0) => en(m, -d, w, n), piezas: Pieza[] = [{ ...tubo([p(-LABIO), p(.05), p(.2), p(LARGO_FLAUTA - LABIO)], [.0105 * m.q, .0102 * m.q, .0100 * m.q, .0100 * m.q], plata, 14), pulido: true },
    { ...tubo([p(-.022), p(-.008), p(.008), p(.022)], [.0112, .0142, .0142, .0112].map(r => r * m.q), plata, 14), pulido: true }];
  for (const d of [-LABIO, .068, .40]) piezas.push({ ...tubo([p(d), p(d + .012)], .0120 * m.q, plata, 14), pulido: true });
  for (const d of [.115, .140, .165, .190, .215, .255, .280, .305, .335, .365, .425, .455]) piezas.push({ ...tubo([p(d, .0095), p(d, .0135)], .0085 * m.q, "#cdd3d8", 12), pulido: true });
  piezas.push({ ...tubo([p(.09, .006, -.0115), p(.49, .006, -.0115)], .0020 * m.q, plata, 6), pulido: true });
  return piezas;
}

type Mano = { mano: Vector; muñeca: Vector; digitos: NonNullable<PoseHumana["brazos"][number]["digitos"]>; polo: Vector };
/** Palma y muñeca a partir de los cinco puntos: `eje` va hacia los dedos y el pulgar cae donde debe en cada mano. */
function manoEn(centro: Vector, eje: Vector, haciaIndice: Vector, lado: number, s: number, puntas: Vector[], polo: Vector, quiebre: Vector = [0, 0, 0]): Mano {
  const indice = unidad(haciaIndice), e = unidad(restar(eje, escalar(indice, producto(eje, indice)))), normal = cruz(e, escalar(indice, lado));
  return { mano: centro, muñeca: sumar(centro, escalar(unidad(sumar(e, quiebre)), -.082 * s)), digitos: { puntas: puntas as Mano["digitos"]["puntas"], eje: e, normal }, polo };
}

/** Mano izquierda sobre el diapasón: entra por el lado agudo, las yemas pisan y el pulgar queda detrás. */
function manoDeDiapason(m: Marco, c: Cuerda, s: number, paso: number, talla: number, polo: Vector, apertura: number, sobre: readonly number[]): Mano {
  const w0 = (c.cejuela + (c.ancho - c.cejuela) * (c.caja + c.mango - s) / c.diapason) / 2, cara = caraDiapason(c, s), q = m.q, k = talla / q;
  const puntas = sobre.map((cuerda, i) => { const si = s + (1.5 - i) * paso, [w] = cuerdaEn(c, Math.max(0, cuerda), si); return en(m, si, cuerda < 0 ? w0 * .3 : w, caraDiapason(c, si) + (i === 0 || i === 2 ? .0045 : .016)); });
  const lateral = c.caja < .5 && !c.clasica;
  puntas.push(lateral ? en(m, s + paso * .6, -w0 - .006 * k, cara - c.grueso * .45) : en(m, s + paso * .2, -.002, cara - c.grueso - .005 * k));
  const eje = hacia(m, 0, -Math.sin(apertura), Math.cos(apertura));
  return manoEn(en(m, s, w0 + (lateral ? .030 : .036) * k, cara - (lateral ? .006 : .014) * k), eje, m.s, 1, talla, puntas, polo);
}

/** Mano derecha en el talón del arco, a la francesa: dedos caídos sobre la vara y pulgar por debajo. */
function manoDeArco(vara: Vector, haciaPunta: Vector, fuera: Vector, s: number, polo: Vector): Mano {
  const T = unidad(haciaPunta), U = unidad(restar(fuera, escalar(T, producto(fuera, T)))), E = cruz(T, U), p = (t: number, e: number, u: number) => sumar(vara, escalar(sumar(escalar(T, t), sumar(escalar(E, e), escalar(U, u))), s));
  return manoEn(p(.002, -.034, .040), sumar(E, escalar(U, -.35)), T, -1, s, [p(.034, .0105, -.001), p(.010, .0110, -.009), p(-.011, .0108, -.007), p(-.034, .003, .0085), p(.004, -.0105, -.006)], polo, escalar(U, .12));
}

interface Montado { instrumento: Pieza[]; manos: [Mano, Mano]; boquilla?: Vector; asiento?: Pieza[]; piernas?: [PiernaSentada, PiernaSentada] }

function silla(y: number, s: number): Pieza[] {
  const p = (x: number, dy: number, z: number): Vector => [x * s, y + dy * s, z * s], pata = "#4a5058", tapiz = "#5b6473";
  const barra = (a: Vector, b: Vector) => ({ ...tubo([a, b], .011 * s, pata, 8), pulido: true as const });
  return [caja(0, y + .125 * s, .492 * s, .43 * s, .40 * s, .044 * s, tapiz), caja(0, y + .345 * s, .74 * s, .40 * s, .030 * s, .20 * s, tapiz),
    ...[-1, 1].flatMap(l => [barra(p(l * .19, -.045, .506), p(l * .20, -.065, .004)), barra(p(l * .19, .30, .506), p(l * .20, .345, .004)), barra(p(l * .17, .315, .50), p(l * .17, .350, .90))])];
}

/** Coloca el instrumento en el cuerpo ya inclinado y ubica las dos manos. `s` es la talla de la persona y `q` la del instrumento. */
function montar(tipo: InstrumentoOrquesta, s: number, q: number, postura: PosturaEscena, fino: boolean, falda = false): Montado {
  const cuerpo = (p: Vector, sentado = false): Vector => { const v = inclinarTorso(p, postura); return escalar([v[0], v[1], v[2] - (sentado ? .39 : 0)], s); };
  if (tipo === "clarinete") {
    const boca: Vector = [0, -.100 * s, 1.572 * s], m = marco(boca, [0, .60, .80], [0, -.80, .60], q);
    const mano = (d: number, l: number) => { const p = (ds: number, w: number, n: number) => en(m, -d + ds, w, n);
      return manoEn(sumar(p(0, 0, -.004), [l * .050 * s, 0, 0]), sumar([-l * .80, 0, 0], escalar(m.n, .60)), m.s, l, s,
        [p(.024, 0, .0195), p(0, 0, .0195), p(-.024, 0, .0195), p(-.045, l * .013, .017), p(.020, 0, -.0165)], [l * .30, .10, -1]); };
    return { instrumento: clarinete(m), manos: [mano(.238, 1), mano(.424, -1)], boquilla: boca };
  }
  if (tipo === "flauta") {
    const boca: Vector = [0, -.114 * s, 1.560 * s], m = marco(boca, [.95, .16, .26], [0, -.10, 1], q), p = (d: number, w: number, n: number) => en(m, -d, w, n);
    // La izquierda rodea por delante con la palma hacia el cuerpo; la derecha entra por detrás con la palma abajo.
    const izquierda = manoEn(sumar(p(.190, 0, 0), [0, -.030 * s, -.044 * s]), [-.20, .10, 1], m.s, 1, s,
      [p(.140, 0, .0155), p(.190, 0, .0155), p(.215, 0, .0155), p(.236, -.004, .018), p(.150, 0, -.0125)], [.15, -.45, -1], [.35, -.10, 0]);
    const derecha = manoEn(sumar(p(.330, 0, 0), [0, .044 * s, .020 * s]), [0, -1, .25], m.s, -1, s,
      [p(.280, 0, .0155), p(.305, 0, .0155), p(.335, 0, .0155), p(.372, 0, .0155), p(.300, 0, -.0125)], [-.12, .10, -1], [0, 0, .15]);
    return { instrumento: flauta(m), manos: [izquierda, derecha], boquilla: boca };
  }
  const c = luteria[tipo], bajo = tipo === "contrabajo";
  if (tipo === "violin" || tipo === "viola") {
    // El fondo descansa en la clavícula izquierda y la mentonera queda bajo la quijada.
    // El violín va casi de lado y volcado hacia el público: el arco baja y los dos codos caen junto al cuerpo.
    // La viola es más larga: va más al frente y con el mástil un poco caído, para que el codo izquierdo quede junto al cuerpo.
    const apoyo = cuerpo(tipo === "viola" ? [.056, -.066, 1.442] : [.032, -.080, 1.416]), m = marco(apoyo, tipo === "viola" ? [.656, -.755, -.04] : [.87, -.49, .01], tipo === "viola" ? [-.24, -.26, 1] : [-.14, -.62, 1], q);
    const cuerda = tipo === "viola" ? 2 : 3, sube = tipo === "viola" ? .10 : .42;
    const contacto = (c.puente + (c.caja + c.mango - c.diapason)) / 2, [, n] = cuerdaEn(c, cuerda, contacto), roce = en(m, contacto, cuerdaEn(c, cuerda, contacto)[0], n + .001);
    const haciaPunta = unidad(hacia(m, 0, -1, sube)), fuera = unidad(hacia(m, 0, sube, 1)), largo = .745 * q, talon = sumar(sumar(roce, escalar(haciaPunta, (tipo === "viola" ? -.46 : -.35) * q)), escalar(fuera, .024 * q));
    return { instrumento: [...instrumentoDeCuerda(m, c, false, fino), ...arcoDe(talon, sumar(talon, escalar(haciaPunta, largo)), fuera, q)],
      manos: [manoDeDiapason(m, c, c.caja + c.mango - (tipo === "viola" ? .068 : .095), .0225, s, [.10, -.35, -1], tipo === "viola" ? .10 : .15, [2, 2, 2, 3]),
        manoDeArco(sumar(talon, escalar(haciaPunta, .050 * q)), haciaPunta, fuera, s, [-.75, .10, -1])] };
  }
  if (tipo === "violonchelo") {
    // Pica al piso, borde alto contra el esternón y mango a la izquierda de la cabeza.
    const pecho = cuerpo([.112, -.162, 1.205], true), alto = c.pica + c.caja, dz = pecho[2] / (alto * q), inclinado = Math.min(.93, dz), base: Vector = [pecho[0] - .085 * alto * q, pecho[1] - Math.sqrt(1 - inclinado ** 2) * alto * q, 0];
    const S = unidad(restar(pecho, base)), m0 = marco(base, S, [-.05, -1, .4], q), m = { ...m0, o: sumar(en(m0, c.pica, 0, 0), [0, 0, 0] as Vector) };
    const pie = en(m, -c.pica, 0, c.aros * .5); m.o = sumar(m.o, [0, 0, .002 - pie[2]]);
    // Quien es más alto abre un poco más las rodillas: la caja no crece con él.
    const abre = .268 + .13 * Math.max(0, s - q);
    const contacto = c.puente + .075, [w, n] = cuerdaEn(c, 2, contacto), roce = en(m, contacto, w, n + .001), haciaPunta = unidad(hacia(m, .03, 1, .10)), fuera = unidad(hacia(m, 0, -.10, 1));
    const talon = sumar(sumar(roce, escalar(haciaPunta, -.30 * q)), escalar(fuera, .024 * q));
    return { instrumento: [...instrumentoDeCuerda(m, c, false, fino), ...arcoDe(talon, sumar(talon, escalar(haciaPunta, .715 * q)), fuera, q)], asiento: silla(0, s),
      manos: [manoDeDiapason(m, c, c.caja + .120, .028, s, [.75, -.45, -.75], .62, [2, 2, 2, 3]), manoDeArco(sumar(talon, escalar(haciaPunta, .050 * q)), haciaPunta, fuera, s, [-.75, -.05, -1])],
      piernas: [1, -1].map(l => ({ rodilla: [l * abre, -.245, .605], pie: [l * (abre + .007), -.235, 0], giro: 24 })) as [PiernaSentada, PiernaSentada] };
  }
  if (tipo === "contrabajo") {
    // De pie, girado hacia el contrabajo, que queda a su izquierda: el borde toca la cadera y la tapa mira casi al frente.
    // Se recuesta hacia él lo justo para que los brazos cortos lleguen con el tronco recto y el mástil no tape la cara, ni de frente ni a 35°, ni roce el sombrero.
    // El codo derecho se dobla unos 60°: con el brazo estirado hacia el público parecía al revés.
    // La falda es más ancha que el pantalón: el instrumento se aparta para no cortarla.
    // Quien es más alto saca la pica, como en la realidad; la mano que pulsa queda a la altura de la cadera.
    const c = { ...luteria.contrabajo, pica: luteria.contrabajo.pica + Math.max(0, s - q) * .7 };
    const m = marco([(falda ? .384 : .372) * s, -(falda ? .479 : .419) * s, 0], [0, .32, 1], [-.639, -.769, 0], q);
    m.o = sumar(m.o, escalar(m.s, c.pica * q)); const pie = en(m, -c.pica, 0, c.aros * .5); m.o = sumar(m.o, [0, 0, .002 - pie[2]]);
    const pulsa = Math.max(c.caja + c.mango - c.diapason + .13, 1.186 * s / q - c.pica), punto = (ds: number, k: number, alto: number) => { const [w, n] = cuerdaEn(c, k, pulsa + ds); return en(m, pulsa + ds, w, n + alto); };
    const eje = hacia(m, -.95, .604, 0), indice = cruz(m.n, eje), centro = sumar(sumar(punto(.012, 1, 0), escalar(eje, -.066 * s)), escalar(m.n, .034 * s));
    const derecha = manoEn(centro, eje, indice, -1, s, [punto(.004, 2, .004), punto(-.018, 2, .004), sumar(punto(-.045, 2, 0), escalar(m.n, .022 * s)), sumar(punto(-.068, 1, 0), escalar(m.n, .028 * s)),
      en(m, pulsa + .035, -c.ancho * .47, caraDiapason(c, pulsa) - .002)], [-.541, .181, -.647]);
    return { instrumento: instrumentoDeCuerda(m, c, true, fino), manos: [manoDeDiapason(m, c, Math.min(c.caja + c.mango - .10, 1.372 * s / q - c.pica), .031, s, [.45, -.20, -1], .50, [1, 1, 1, 2]), derecha] };
  }
  // Guitarra clásica: cintura de la caja sobre el muslo izquierdo, pie en el apoyapié y mástil hacia arriba.
  const S = unidad([.74, -.10, .67]), m0 = marco([0, 0, 0], S, [-.10, -1, .12], q), cintura: Vector = [.080 * s, -.192 * s, .930 * s], m = { ...m0, o: restar(cintura, hacia(m0, .60 * c.caja * q, 0, 0)) };
  const pulso = c.caja * .56, p = (ds: number, k: number, alto: number) => { const [w, n] = cuerdaEn(c, k, pulso + ds); return en(m, pulso + ds, w, n + alto); }, eje = hacia(m, .30, .94, -.10);
  const derecha = manoEn(sumar(p(-.004, 2, 0), sumar(escalar(eje, -.052 * s), escalar(m.n, .046 * s))), eje, m.s, -1, s, [p(.012, 3, .004), p(.002, 4, .004), p(-.010, 5, .004), sumar(p(-.032, 5, .012), escalar(m.w, .010 * s)), p(.046, 1, .004)], [-1, .15, -.55]);
  const banquito = .11 * s;
  return { instrumento: instrumentoDeCuerda(m, c, false, fino), manos: [manoDeDiapason(m, c, c.caja + c.mango - .105, .026, s, [.10, -.15, -1], .42, [3, 2, 4, 3]), derecha],
    asiento: [...silla(0, s), caja(.150 * s, -.265 * s, 0, .26 * s, .30 * s, banquito - .012 * s, "#3e454e"), caja(.150 * s, -.265 * s, banquito - .012 * s, .28 * s, .32 * s, .012 * s, "#6a717b")],
    piernas: [{ rodilla: [.156, -.212, .672], pie: [.150, -.240, .11], giro: 6 }, { rodilla: [-.235, -.195, .620], pie: [-.268, -.222, 0], giro: 20 }] };
}

export function figuraDeOrquesta(e: Elemento, detalle = false) {
  const tipo = e.tipo as InstrumentoOrquesta, s = (e.musico?.estatura ?? estaturaInicial) / estaturaInicial, sentado = tipo === "violonchelo" || tipo === "guitarraClasica";
  // Quien mide menos usa un instrumento más pequeño, como los de estudio (3/4, 1/2); nadie usa uno más grande que el real.
  const q = Math.min(1, s) * e.alto / medidasIniciales(tipo).alto, apariencia = e.musico?.apariencia, viento = tipo === "clarinete" || tipo === "flauta", falda = apariencia?.prenda === "falda" || apariencia?.prenda === "vestido";
  let postura = posturaEscena(tipo, sentado), puesto = montar(tipo, s, q, postura, detalle, falda);
  const hombro = (lado: number) => escalar(puntoHombro(lado, apariencia, sentado, 0, postura), s), alcance = (HUMERO + ANTEBRAZO) * .985 * s;
  // Si una mano no llega, se adelantan ese hombro y el pecho: los huesos nunca se estiran.
  for (let k = 0; k < 12; k++) {
    const falta = puesto.manos.map((m, i) => Math.hypot(...restar(m.muñeca, hombro(i ? -1 : 1))) - alcance), [a, b] = postura.alcanceHombros ?? [0, 0];
    if (Math.max(...falta) <= .001) break;
    postura = { ...postura, alcanceHombros: [falta[0] > 0 ? Math.min(.07, a + .014) : a, falta[1] > 0 ? Math.min(.07, b + .014) : b], avance: viento ? postura.avance : Math.min(.30, postura.avance + .012) };
    puesto = montar(tipo, s, q, postura, detalle, falda);
  }
  const obstaculos = puesto.instrumento.filter(p => p.material !== "cuerda");
  const brazos = puesto.manos.map((m, i) => {
    const h = hombro(i ? -1 : 1), opciones = opcionesCodo(h, m.muñeca, m.polo, s);
    // Primer codo cuya manga no atraviesa el instrumento.
    const cruces = (codo: Vector) => segmentosDelBrazo(h, codo, m.muñeca, s).slice(0, 2).reduce((n, b) => n + obstaculos.filter(o => seCruzan(b.vertices, o.vertices)).length, 0);
    let codo = opciones[0], mejor = Infinity;
    for (const [k, o] of opciones.entries()) { const costo = cruces(o) + k * .04 + 30 * Math.max(0, o[2] - h[2] + .03 * s); if (costo < mejor) { mejor = costo; codo = o; } }
    return { mano: m.mano, muñeca: m.muñeca, codo, digitos: m.digitos };
  }) as PoseHumana["brazos"];
  const pose = { origen: [0, 0] as [number, number], escala: [s, s, s] as Vector, sentado, postura, detallePiernas: detalle, conBoquilla: viento, gesto: "agarre" as const, modelo: tipo === "violin" ? "violin" as const : undefined, apariencia, piernas: puesto.piernas };
  const persona = figuraHumana({ ...pose, brazos }, prepararFigura(pose)), flexionCodos = brazos.map((b, i) => {
    const u = unidad(restar(b.codo, hombro(i ? -1 : 1))), v = unidad(restar(b.muñeca!, b.codo)); return Math.acos(Math.max(-1, Math.min(1, producto(u, v)))) * 180 / Math.PI;
  });
  const promedio = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length), yemas = persona.manos.filter(p => p.yema);
  return { ...persona, flexionCodos, instrumento: puesto.instrumento, asiento: puesto.asiento ?? [], baquetas: [] as Pieza[], puntas: undefined, boquilla: puesto.boquilla,
    manosCentro: [0, 1].map(i => promedio(yemas.slice(i * 5, i * 5 + 5).map(p => promedio(p.vertices.slice(-p.anilloSuave!))))), contactos: puesto.manos.map(m => promedio(m.digitos.puntas)) };
}

/** El instrumento solo, en su paral. Las medidas del elemento lo escalan por ejes. */
export function instrumentoEnParal(e: Elemento, detalle = false): Pieza[] {
  const tipo = e.tipo as InstrumentoOrquesta, base = medidasIniciales(tipo), hierro = "#4a5058", piezas: Pieza[] = [];
  const pata = (a: Vector, b: Vector, r = .008): Pieza => ({ ...tubo([a, b], r, hierro, 8), planta: "soporte" });
  if (tipo === "clarinete" || tipo === "flauta") {
    const alto = base.alto, m = marco([0, 0, tipo === "clarinete" ? alto : alto - LABIO], [0, 0, 1], [0, -1, 0]);
    piezas.push(...(tipo === "clarinete" ? clarinete(m) : flauta(m)), { ...tubo([[0, 0, 0], [0, 0, .008], [0, 0, .016]], [.058, .058, .044], hierro, 20), planta: "soporte" }, pata([0, 0, .012], [0, 0, .10], .006));
  } else {
    const c = luteria[tipo], largo = c.caja + c.mango + c.cabeza, z = base.alto - largo * .995, atras = c.aros / 2;
    const m = marco([0, -atras, z], [0, .03, 1], [0, -1, .03]);
    piezas.push(...instrumentoDeCuerda(m, { ...c, pica: c.pica && z - .004 }, tipo === "contrabajo", detalle));
    const y = -atras + .024 + c.caja * .012, x = c.anchos[0] * .42, zAgarre = z + c.caja * .9;
    piezas.push(pata([0, y + .03, .02], [0, y + .03 + c.caja * .02, zAgarre], .009), pata([-x, -c.aros * .9, .010], [0, y + .03, z * .6 + .06], .010), pata([x, -c.aros * .9, .010], [0, y + .03, z * .6 + .06], .010), pata([0, y + .10 + c.caja * .09, .010], [0, y + .03, z * .6 + .10], .010));
    if (z > .03) for (const l of [-1, 1]) piezas.push(pata([0, y + .03, z - .012], [l * x * .5, -c.aros * 1.02, z - .012], .009));
  }
  const k: Vector = [e.ancho / base.ancho, e.fondo / base.fondo, e.alto / base.alto];
  return piezas.map(p => ({ ...p, vertices: p.vertices.map(([a, b, d]): Vector => [a * k[0], b * k[1], Math.max(0, d) * k[2]]) }));
}
