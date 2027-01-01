import { cruz, escalar, giroZ, producto, restar, sumar, unidad, type Camara, type Vector } from "./stage-plot-espacio.ts";
import { ACABADO, Constructor, type Fisico, type Malla } from "./stage-plot-gl-malla.ts";
import { bloquesSinPista, densidadDePublico, densidades, enPublico, type Elemento, type Plano, type Rectangulo } from "./stage-plot-modelo.ts";

// Gente en la zona de público de la vista 3D. Es ambientación: no se selecciona ni entra en listas ni medidas.
// Las figuras son sencillas a propósito, para que los músicos y los equipos sigan siendo lo que se mira.

/** Figuras que se dibujan como máximo. Si el aforo es mayor, se reparten más separadas. */
export const MAX_GENTE = 1500;
export type PosturaGente = "pie" | "brazos" | "sentado";
/** Ropa de matrimonio: la lleva el público en mesas. */
export type RopaFormal = "traje" | "vestido";
export interface Persona { x: number; y: number; giro: number; talla: number; postura: PosturaGente; formal?: RopaFormal; peinado: number; colores: readonly string[] }
export interface Mesa { x: number; y: number }
export interface Gente { personas: Persona[]; mesas: Mesa[] }

// Tonos apagados: la luz del montaje cae en la tarima y el público queda en penumbra.
const PIELES = ["#9d785e", "#845c3e", "#6c462e", "#533422", "#a8886d", "#734e31"];
const PELOS = ["#2b201b", "#3b2a20", "#54392a", "#332c2a", "#7a5a3c", "#77716b"];
const CAMISAS = ["#473130", "#35424e", "#55524c", "#3c493e", "#5f513e", "#433b4c", "#55413c", "#36494a", "#5f5f5e", "#4b4433", "#393f4b", "#523f48"];
const PANTALONES = ["#2a2f38", "#363330", "#313841", "#403c37", "#2d3236"];
const TRAJES = ["#2b3447", "#3a3d44", "#4a4038", "#36424a", "#5a5650"];
const VESTIDOS = ["#6e2f3f", "#2f5a52", "#7d5a6b", "#34507a", "#8a6a3f", "#5b4377", "#8d6f66", "#3f6a7a"];
const CORBATAS = ["#7a2f38", "#3f5f86", "#6f6140", "#55406a", "#3f6655"];
// Mesa redonda de 60 pulgadas (1,52 m) para ocho, con 3 m entre centros para que pasen los meseros.
const PERSONAS_POR_MESA = 8, RADIO_MESA = .76, RADIO_SILLAS = 1.12, ENTRE_MESAS = 3;

/** Número entre 0 y 1 que siempre es el mismo para los mismos datos: la gente no cambia de sitio al redibujar. */
function azar(a: number, b: number, c: number) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 2147483647);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
const elegir = <T>(lista: readonly T[], t: number) => lista[Math.min(lista.length - 1, Math.floor(t * lista.length))];

/** Lo que ocupa piso en el público. Una pista cuenta aunque su centro quede fuera de la zona. */
const estorbosDeGente = (plano: Plano): Elemento[] =>
  plano.elementos.filter(e => e.tipo === "pistaBaile" || (e.z < 2 - plano.alturaEscenario && enPublico(plano, e.x, e.y)));

/** Dónde va cada persona, según la forma, la densidad y el tipo de público. Sin tipo definido se dibujan de pie. */
export function repartirGente(plano: Plano): Gente {
  const bloques = bloquesSinPista(plano), area = bloques.reduce((s, r) => s + (r.x1 - r.x0) * (r.y1 - r.y0), 0);
  const gente: Gente = { personas: [], mesas: [] };
  if (!area) return gente;
  const densidad = Math.min(densidadDePublico(plano) || densidades.dePie, MAX_GENTE / area), tipo = plano.tipoPublico ?? "dePie";
  const estorbos = estorbosDeGente(plano);
  const escucha = plano.retardos?.escucha;
  const libre = (x: number, y: number, holgura: number) => !(escucha && Math.hypot(escucha.x - x, escucha.y - y) < holgura) && !estorbos.some(e => {
    const [a, b] = giroZ([x - e.x, y - e.y, 0], -e.giro);
    return Math.abs(a) < e.ancho / 2 + holgura && Math.abs(b) < e.fondo / 2 + holgura;
  });
  const haciaTarima = (x: number, y: number) => {
    const cx = Math.max(plano.ancho * .3, Math.min(plano.ancho * .7, x));
    return Math.atan2(-(cx - x), plano.fondo * .4 - y) * 180 / Math.PI;
  };
  const nueva = (x: number, y: number, giro: number, sentado: boolean, enMesa = false) => {
    const i = gente.personas.length, t = (k: number) => azar(i, k, 7), brazos = !sentado && t(1) < .14;
    const formal = !enMesa ? undefined : t(1) < .5 ? "vestido" as const : "traje" as const, traje = elegir(TRAJES, t(6));
    gente.personas.push({ x, y, giro, talla: .92 + .15 * t(2), postura: sentado ? "sentado" : brazos ? "brazos" : "pie", ...(formal ? { formal } : {}),
      peinado: formal ? +(formal === "vestido") : Math.floor(t(3) * 3),
      colores: [elegir(PIELES, t(4)), elegir(PELOS, t(5)), ...(formal === "traje" ? [traje, traje, elegir(CORBATAS, t(9))]
        : formal ? [elegir(VESTIDOS, t(6)), elegir(VESTIDOS, t(6))] : [elegir(CAMISAS, t(6)), elegir(PANTALONES, t(8))])] });
  };
  bloques.forEach((r, bloque) => {
    // En mesas la unidad que se reparte es la mesa con sus ocho sillas.
    const enMesas = tipo === "mesas", unidades = enMesas ? Math.min(densidad / PERSONAS_POR_MESA, 1 / ENTRE_MESAS ** 2) : densidad;
    const borde = enMesas ? RADIO_SILLAS + .3 : .3;
    rejilla(r, unidades, tipo === "sentado" ? .85 : 1, enMesas ? borde : 0).forEach(([x, y, fila, columna, paso]) => {
      if (enMesas) {
        if (!libre(x, y, borde)) return;
        gente.mesas.push({ x, y });
        for (let k = 0; k < PERSONAS_POR_MESA; k++) {
          const a = (k + .5) * 2 * Math.PI / PERSONAS_POR_MESA;
          nueva(x + Math.cos(a) * RADIO_SILLAS, y + Math.sin(a) * RADIO_SILLAS, a * 180 / Math.PI + 90, true, true);
        }
        return;
      }
      if (tipo === "dePie") {
        const suelto = paso * .55;
        x += (azar(fila, columna, bloque) - .5) * suelto + (fila % 2 ? .25 : -.25) * paso * .8;
        y += (azar(columna, fila, bloque + 9) - .5) * suelto;
      }
      const margen = Math.min(borde, (r.x1 - r.x0) / 2, (r.y1 - r.y0) / 2);
      x = limitar(x, r.x0 + margen, r.x1 - margen); y = limitar(y, r.y0 + margen, r.y1 - margen);
      if (libre(x, y, .35)) nueva(x, y, haciaTarima(x, y) + (tipo === "dePie" ? (azar(fila, columna, 31) - .5) * 24 : 0), tipo !== "dePie");
    });
  });
  return gente;
}
const limitar = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Centros de una cuadrícula con la densidad pedida; `forma` menor que 1 junta las columnas y separa las filas.
 *  Con `borde` son mesas: solo entran las que caben completas y con paso entre ellas. */
function rejilla(r: Rectangulo, densidad: number, forma: number, borde: number): [number, number, number, number, number][] {
  const ancho = r.x1 - r.x0, largo = r.y1 - r.y0, pedidas = Math.floor(ancho * largo * densidad + 1e-6), paso = 1 / Math.sqrt(densidad);
  const caben = (largo: number) => borde ? Math.max(0, Math.floor((largo - borde * 2) / ENTRE_MESAS + 1 + 1e-6)) : Infinity;
  const maxColumnas = caben(ancho), maxFilas = caben(largo);
  if (!Math.min(pedidas, maxColumnas, maxFilas)) return [];
  const columnas = Math.max(1, Math.min(pedidas, maxColumnas, Math.round(ancho / (paso * forma)))), filas = Math.min(maxFilas, Math.ceil(pedidas / columnas)), total = Math.min(pedidas, columnas * filas);
  return Array.from({ length: total }, (_, i) => {
    const fila = Math.floor(i / columnas), columna = i % columnas, enFila = fila === filas - 1 ? total - fila * columnas : columnas;
    // La primera fila es la más cercana al frente.
    return [r.x0 + (columna + .5) * ancho / enFila, r.y1 - (fila + .5) * largo / filas, fila, columna, Math.min(ancho / columnas, largo / filas)];
  });
}

// ---- Figuras -------------------------------------------------------------------------------------------------------------

const PIEL = 0, PELO = 1, CAMISA = 2, PANTALON = 3, CORBATA = 4, SOMBRA = 5, SILLA = 6, ZAPATO = 7, MANTEL = 8, BLANCA = 9, DORADA = 10, HOJAS = 11, FLOR = 12, PLATO = 13;
const FIJOS: Record<number, string> = { [SOMBRA]: "#0c0f14", [SILLA]: "#4b4f57", [ZAPATO]: "#4a3c33", [MANTEL]: "#7f7a6d", [BLANCA]: "#b9b5aa", [DORADA]: "#8a7443", [HOJAS]: "#3f5a40", [FLOR]: "#a08089", [PLATO]: "#a5a196" };
const ACABADOS: Record<number, Fisico> = {
  [PIEL]: { rugosidad: .72, metal: 0, tipo: ACABADO.mate }, [PELO]: { rugosidad: .8, metal: 0, tipo: ACABADO.mate },
};
const MATE: Fisico = { rugosidad: .92, metal: 0, tipo: ACABADO.mate };
type Aro = readonly [Vector, number, number];

/** Tubo de sección elíptica cerrado en las puntas. `frente` fija hacia dónde va el segundo radio. */
function tubo(c: Constructor, aros: readonly Aro[], lados: number, parte: number, frente: Vector = [0, 1, 0]) {
  const v: Vector[] = [], n: Vector[] = [], indices: number[] = [];
  aros.forEach(([p, a, b], i) => {
    const eje = unidad(restar(aros[Math.min(aros.length - 1, i + 1)][0], aros[Math.max(0, i - 1)][0]));
    const guia = Math.abs(producto(eje, frente)) > .9 ? [0, 0, 1] as Vector : frente;
    const u = unidad(cruz(guia, eje)), w = cruz(eje, u);
    for (let k = 0; k < lados; k++) {
      const t = k * 2 * Math.PI / lados, x = Math.cos(t), y = Math.sin(t);
      v.push(sumar(p, sumar(escalar(u, a * x), escalar(w, b * y))));
      n.push(unidad(sumar(escalar(u, x / Math.max(a, .001)), escalar(w, y / Math.max(b, .001)))));
      if (!i) continue;
      const j = (k + 1) % lados, q = (i - 1) * lados, s = i * lados;
      indices.push(q + k, q + j, s + j, q + k, s + j, s + k);
    }
  });
  const fin = (aros.length - 1) * lados;
  for (let k = 1; k + 1 < lados; k++) { indices.push(0, k + 1, k); indices.push(fin, fin + k, fin + k + 1); }
  c.superficie(v, n, v.map(() => [parte, 0, 0]), v.map(() => [0, 0]), ACABADOS[parte] ?? MATE, [{ indices }]);
}

/** Casco elipsoidal: la cabeza y el cabello. */
function bola(c: Constructor, [x, y, z]: Vector, [a, b, h]: Vector, parte: number, desde = -1) {
  const pasos = 5, aros = Array.from({ length: pasos + 1 }, (_, i): Aro => {
    const s = desde + (1 - desde) * i / pasos, r = Math.sqrt(Math.max(.02, 1 - s * s));
    return [[x, y, z + h * s], a * r, b * r];
  });
  tubo(c, aros, 8, parte);
}

function caja(c: Constructor, [x, y, z]: Vector, [a, b, h]: Vector, parte: number) {
  const p = (i: number, j: number, k: number): Vector => [x + i * a / 2, y + j * b / 2, z + k * h];
  for (const cara of [[p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], [p(-1, -1, 0), p(1, -1, 0), p(1, -1, 1), p(-1, -1, 1)], [p(1, -1, 0), p(1, 1, 0), p(1, 1, 1), p(1, -1, 1)],
    [p(1, 1, 0), p(-1, 1, 0), p(-1, 1, 1), p(1, 1, 1)], [p(-1, 1, 0), p(-1, -1, 0), p(-1, -1, 1), p(-1, 1, 1)], [p(-1, 1, 0), p(1, 1, 0), p(1, -1, 0), p(-1, -1, 0)]]) c.plano(cara, [parte, 0, 0], MATE);
}

function sombraDePie(c: Constructor, radio: number) {
  c.plano(Array.from({ length: 12 }, (_, k): Vector => [Math.cos(k * Math.PI / 6) * radio, Math.sin(k * Math.PI / 6) * radio, .004]), [SOMBRA, 0, 0], MATE);
}

/** Persona de 1,72 m que mira hacia +y. El rojo de cada vértice guarda qué parte es; el color se pone al repartirla. */
function figura(postura: PosturaGente, peinado: number, formal?: RopaFormal): Malla {
  const c = new Constructor(), sentado = postura === "sentado", baja = sentado ? -.40 : 0, silla = formal ? DORADA : SILLA;
  sombraDePie(c, sentado ? .34 : .27);
  for (const l of [-1, 1]) {
    if (sentado) {
      tubo(c, [[[l * .09, -.02, .50], .078, .078], [[l * .11, .40, .50], .062, .062], [[l * .11, .43, .44], .056, .056], [[l * .11, .42, .07], .042, .042]], 6, PANTALON, [1, 0, 0]);
      tubo(c, [[[l * .11, .36, .04], .042, .04], [[l * .12, .60, .035], .036, .03]], 6, ZAPATO);
      tubo(c, [[[l * .19, 0, .98], .048, .05], [[l * .25, .08, .74], .040, .040], [[l * .16, .28, .60], .030, .030]], 6, formal === "vestido" ? PIEL : CAMISA);
      bola(c, [l * .14, .33, .59], [.035, .05, .03], PIEL);
      continue;
    }
    tubo(c, [[[l * .10, 0, .05], .048, .052], [[l * .095, .01, .46], .058, .062], [[l * .085, 0, .88], .082, .09]], 6, PANTALON);
    tubo(c, [[[l * .10, -.07, .04], .042, .04], [[l * .12, .17, .035], .036, .03]], 6, ZAPATO);
    const arriba = postura === "brazos";
    const codo: Vector = arriba ? [l * .30, .10, 1.50] : [l * .245, -.02, 1.12], mano: Vector = arriba ? [l * .23, .16, 1.76] : [l * .22, .09, .90];
    tubo(c, [[[l * .185, 0, 1.385], .050, .052], [codo, .040, .042], [sumar(codo, escalar(restar(mano, codo), .25)), .038, .038]], 6, CAMISA);
    tubo(c, [[sumar(codo, escalar(restar(mano, codo), .2)), .034, .034], [mano, .025, .025]], 6, PIEL);
    bola(c, sumar(mano, escalar(unidad(restar(mano, codo)), .05)), [.035, .03, .055], PIEL);
  }
  tubo(c, [[[0, 0, .84 + baja], .165, .115], [[0, 0, .95 + baja], .160, .115], [[0, .005, 1.10 + baja], .145, .105], [[0, .01, 1.27 + baja], .178, .118],
    [[0, 0, 1.39 + baja], .185, .098], [[0, -.005, 1.45 + baja], .105, .070]], 10, CAMISA);
  tubo(c, [[[0, 0, 1.42 + baja], .055, .058], [[0, .01, 1.55 + baja], .050, .054]], 8, PIEL);
  const cabeza: Vector = [0, .015, 1.61 + baja];
  bola(c, cabeza, [.076, .094, .112], PIEL);
  bola(c, sumar(cabeza, [0, -.018, .022]), [.084, .096, .106], PELO, peinado === 1 ? -.55 : -.1);
  if (peinado === 1) tubo(c, [[sumar(cabeza, [0, -.075, -.20]), .070, .030], [sumar(cabeza, [0, -.070, .02]), .082, .045]], 8, PELO);
  if (peinado === 2) tubo(c, [[sumar(cabeza, [0, .05, .050]), .088, .125], [sumar(cabeza, [0, .05, .062]), .084, .120]], 10, PELO);
  if (formal === "traje") {
    // Pechera y corbata, un poco por delante del saco.
    const frente = (ancho: number, y: number, parte: number) => c.plano([[0, .140 + y, 1.16 + baja], [-ancho * .75, .134 + y, 1.28 + baja], [-ancho, .108 + y, 1.41 + baja],
      [ancho, .108 + y, 1.41 + baja], [ancho * .75, .134 + y, 1.28 + baja]], [parte, 0, 0], MATE);
    frente(.055, 0, BLANCA); frente(.018, .008, CORBATA);
  }
  if (formal === "vestido") tubo(c, [[[0, -.06, .50], .20, .09], [[0, .34, .51], .20, .085], [[0, .46, .44], .20, .075], [[0, .47, .12], .21, .085]], 10, CAMISA, [1, 0, 0]);
  if (sentado) {
    caja(c, [0, -.02, .40], [.44, .44, .04], silla);
    caja(c, [0, -.24, .44], [.42, .035, .44], silla);
    for (const x of [-.19, .19]) for (const y of [-.21, .17]) caja(c, [x, y, 0], [.03, .03, .40], silla);
  }
  return c.terminar();
}

function mesa(): Malla {
  const c = new Constructor();
  sombraDePie(c, RADIO_MESA + .12);
  tubo(c, [[[0, 0, .01], RADIO_MESA + .07, RADIO_MESA + .07], [[0, 0, .71], RADIO_MESA, RADIO_MESA], [[0, 0, .74], RADIO_MESA - .01, RADIO_MESA - .01]], 20, MANTEL);
  c.plano(Array.from({ length: 20 }, (_, k): Vector => [Math.cos(k * Math.PI / 10) * (RADIO_MESA - .01), Math.sin(k * Math.PI / 10) * (RADIO_MESA - .01), .741]), [MANTEL, 0, 0], MATE);
  // Un plato por puesto y un centro de flores bajo, que no tapa la vista.
  for (let k = 0; k < PERSONAS_POR_MESA; k++) {
    const a = (k + .5) * 2 * Math.PI / PERSONAS_POR_MESA, x = Math.cos(a) * .56, y = Math.sin(a) * .56;
    c.plano(Array.from({ length: 10 }, (_, i): Vector => [x + Math.cos(i * Math.PI / 5) * .13, y + Math.sin(i * Math.PI / 5) * .13, .752]), [PLATO, 0, 0], MATE);
  }
  bola(c, [0, 0, .82], [.17, .17, .08], HOJAS);
  for (let k = 0; k < 6; k++) bola(c, [Math.cos(k * Math.PI / 3) * .10, Math.sin(k * Math.PI / 3) * .10, .89], [.055, .055, .05], FLOR);
  bola(c, [0, 0, .93], [.06, .06, .055], FLOR);
  return c.terminar();
}

const moldes = new Map<string, Malla>();
function molde(clave: string, hacer: () => Malla) {
  let m = moldes.get(clave);
  if (!m) moldes.set(clave, m = hacer());
  return m;
}
const canales = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

interface Puesto { malla: Malla; x: number; y: number; giro: number; escala: number; colores: readonly string[] }
/** Junta varias figuras en una sola malla, ya giradas y con su ropa. */
function juntar(puestos: readonly Puesto[], z: number): Malla {
  const vertices = puestos.reduce((s, p) => s + p.malla.posicion.length / 3, 0), caras = puestos.reduce((s, p) => s + p.malla.indices.length, 0);
  const posicion = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), color = new Uint8Array(vertices * 4).fill(255), material = new Uint8Array(vertices * 4), indices = new Uint32Array(caras);
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  let v = 0, k = 0;
  for (const { malla: m, x, y, giro, escala, colores } of puestos) {
    const a = giro * Math.PI / 180, co = Math.cos(a), se = Math.sin(a), total = m.posicion.length / 3;
    const tintas = Array.from({ length: 14 }, (_, i) => canales(colores[i] ?? FIJOS[i] ?? "#808080"));
    for (let i = 0; i < total; i++) {
      const o = i * 3, d = (v + i) * 3, px = m.posicion[o] * escala, py = m.posicion[o + 1] * escala;
      posicion[d] = x + px * co - py * se; posicion[d + 1] = y + px * se + py * co; posicion[d + 2] = z + m.posicion[o + 2] * escala;
      normal[d] = m.normal[o] * co - m.normal[o + 1] * se; normal[d + 1] = m.normal[o] * se + m.normal[o + 1] * co; normal[d + 2] = m.normal[o + 2];
      for (let e = 0; e < 3; e++) { min[e] = Math.min(min[e], posicion[d + e]); max[e] = Math.max(max[e], posicion[d + e]); }
      color.set(tintas[m.color[i * 4]], (v + i) * 4);
    }
    material.set(m.material, v * 4);
    for (let i = 0; i < m.indices.length; i++) indices[k + i] = m.indices[i] + v;
    v += total; k += m.indices.length;
  }
  return { posicion, normal, color, uv: new Float32Array(vertices * 3), material, indices, grupos: [{ inicio: 0, cuenta: caras }], min, max, extremos: [] };
}

export interface GenteEnEscena extends Gente { mallas: () => readonly Malla[] }
let ultima: { clave: string; gente: GenteEnEscena } | undefined;
/** Reparto y mallas de la gente. Se recalculan solo si cambian la zona o los equipos que hay en ella, no al girar la cámara. */
export function genteDelPlano(plano: Plano): GenteEnEscena {
  const { ancho, fondo, alturaEscenario, publico, formaPublico, ladoPublico, anchoPublico, tipoPublico, densidadPublico, pasilloPublico, ladoIzquierdo, ladoDerecho, atras, adelante, pasarelas } = plano;
  const clave = JSON.stringify([pasarelas, ancho, fondo, alturaEscenario, publico, formaPublico, ladoPublico, anchoPublico, tipoPublico, densidadPublico, pasilloPublico, ladoIzquierdo, ladoDerecho, atras, adelante,
    plano.retardos?.escucha, estorbosDeGente(plano).map(e => [e.tipo, e.x, e.y, e.z, e.giro, e.ancho, e.fondo])]);
  if (ultima?.clave === clave) return ultima.gente;
  const reparto = repartirGente(plano);
  let hechas: readonly Malla[] | undefined;
  const gente: GenteEnEscena = { ...reparto, mallas: () => hechas ??= mallasDeGente(reparto, -alturaEscenario) };
  ultima = { clave, gente };
  return gente;
}

/** Una malla por cuadro de 3 m: así se descarta lo que no se ve y lo que queda pegado a la cámara. */
export function mallasDeGente({ personas, mesas }: Gente, z: number): Malla[] {
  const cuadros = new Map<string, Puesto[]>();
  const poner = (p: Puesto) => {
    const clave = `${Math.floor(p.x / 3)},${Math.floor(p.y / 3)}`, lista = cuadros.get(clave);
    if (lista) lista.push(p); else cuadros.set(clave, [p]);
  };
  for (const { x, y, giro, talla, postura, formal, peinado, colores } of personas)
    poner({ malla: molde(`${postura}${peinado}${formal ?? ""}`, () => figura(postura, peinado, formal)), x, y, giro, escala: talla, colores });
  for (const { x, y } of mesas) poner({ malla: molde("mesa", mesa), x, y, giro: 0, escala: 1, colores: [] });
  return [...cuadros.values()].map(p => juntar(p, z));
}

/** Lo que está a menos de esta distancia de la cámara no se dibuja: taparía el escenario. */
export const LIBRE_CAMARA = 3;
export const pegadaALaCamara = (origen: Vector, min: Vector, max: Vector) =>
  Math.hypot(...origen.map((o, i) => Math.max(min[i] - o, 0, o - max[i]))) < LIBRE_CAMARA;

/** Siluetas planas para el dibujo sencillo, de la más lejana a la más cercana. */
export function dibujarGente(ctx: CanvasRenderingContext2D, camara: Camara, { personas, mesas }: Gente, z: number, visible: (x: number, y: number) => boolean) {
  const cosas = [...personas.map(p => ({ x: p.x, y: p.y, persona: p as Persona | undefined })), ...mesas.map(m => ({ ...m, persona: undefined }))];
  const vistas = cosas.flatMap(cosa => {
    if (!visible(cosa.x, cosa.y)) return [];
    const pie = camara.proyectar([cosa.x, cosa.y, z]), alto = !cosa.persona ? .74 : cosa.persona.postura === "sentado" ? 1.32 : 1.72 * cosa.persona.talla;
    const tope = pie && camara.proyectar([cosa.x, cosa.y, z + alto]);
    return pie && tope && pie[2] > LIBRE_CAMARA ? [{ ...cosa, pie, tope, metro: (pie[1] - tope[1]) / alto }] : [];
  }).sort((a, b) => b.pie[2] - a.pie[2]);
  ctx.save();
  for (const { persona, pie: [x, y], tope: [, arriba], metro: m } of vistas) {
    const forma = (color: string, cx: number, cy: number, rx: number, ry: number) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(.1, Math.abs(rx)), Math.max(.1, Math.abs(ry)), 0, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    };
    if (m <= 0) continue;
    if (!persona) {
      ctx.fillStyle = FIJOS[MANTEL]; ctx.fillRect(x - RADIO_MESA * m, arriba, RADIO_MESA * 2 * m, Math.max(0, y - arriba));
      forma(FIJOS[PLATO], x, arriba, RADIO_MESA * m, RADIO_MESA * m * .3); forma(FIJOS[FLOR], x, arriba - .1 * m, .16 * m, .12 * m);
      continue;
    }
    const [piel, pelo, camisa, pantalon] = persona.colores, sentado = persona.postura === "sentado";
    ctx.fillStyle = persona.formal ? FIJOS[DORADA] : sentado ? FIJOS[SILLA] : pantalon;
    ctx.fillRect(x - .14 * m, arriba + .72 * m, .28 * m, Math.max(0, y - arriba - .72 * m));
    ctx.beginPath();
    ctx.moveTo(x - .21 * m, arriba + .34 * m); ctx.lineTo(x + .21 * m, arriba + .34 * m); ctx.lineTo(x + .16 * m, arriba + .86 * m); ctx.lineTo(x - .16 * m, arriba + .86 * m);
    ctx.closePath(); ctx.fillStyle = camisa; ctx.fill();
    if (persona.postura === "brazos") {
      ctx.beginPath(); ctx.moveTo(x - .19 * m, arriba + .38 * m); ctx.lineTo(x - .25 * m, arriba); ctx.moveTo(x + .19 * m, arriba + .38 * m); ctx.lineTo(x + .25 * m, arriba);
      ctx.strokeStyle = piel; ctx.lineWidth = .07 * m; ctx.stroke();
    }
    forma(piel, x, arriba + .2 * m, .055 * m, .13 * m);
    forma(pelo, x, arriba + .115 * m, .085 * m, .115 * m);
  }
  ctx.restore();
}
