// Banco de pruebas 3D: análisis geométrico del montaje, sin DOM.
// Detecta cruces entre piezas (GJK sobre la envolvente convexa de cada pieza), piezas bajo el piso
// o fuera de la tarima, y mide la distancia de las manos del músico a sus puntos de contacto.
import { equipo, montajeMusico, type Pieza } from "./stage-plot-equipo.ts";
import { giroZ, sumar, type Vector } from "./stage-plot-espacio.ts";
import { tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";

/** Holgura de cruce: un roce de menos de 3 mm no cuenta como que una pieza atraviesa a otra. */
export const TOLERANCIA_CRUCE = 0.003;

const resta = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const opuesto = (a: Vector): Vector => [-a[0], -a[1], -a[2]];
const largo = (a: Vector) => Math.hypot(a[0], a[1], a[2]);

export interface Caja { min: Vector; max: Vector }

export function cajaDe(puntos: Vector[]): Caja {
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  for (const p of puntos) for (let i = 0; i < 3; i++) {
    if (p[i] < min[i]) min[i] = p[i];
    if (p[i] > max[i]) max[i] = p[i];
  }
  return { min, max };
}

const solapan = (a: Caja, b: Caja) => a.min[0] < b.max[0] && b.min[0] < a.max[0]
  && a.min[1] < b.max[1] && b.min[1] < a.max[1] && a.min[2] < b.max[2] && b.min[2] < a.max[2];

function centroide(puntos: Vector[]): Vector {
  const c: Vector = [0, 0, 0];
  for (const p of puntos) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
  return [c[0] / puntos.length, c[1] / puntos.length, c[2] / puntos.length];
}

/** Encoge un conjunto convexo hacia su centro una distancia fija, para ignorar roces. */
export function encoger(puntos: Vector[], distancia: number): Vector[] {
  const c = centroide(puntos);
  return puntos.map(p => {
    const d = resta(p, c), l = largo(d);
    if (l <= distancia) return c;
    const f = (l - distancia) / l;
    return [c[0] + d[0] * f, c[1] + d[1] * f, c[2] + d[2] * f];
  });
}

function apoyo(puntos: Vector[], d: Vector): Vector {
  let mejor = puntos[0], maximo = -Infinity;
  for (const p of puntos) {
    const v = punto(p, d);
    if (v > maximo) { maximo = v; mejor = p; }
  }
  return mejor;
}

/** GJK: ¿se cruzan las envolventes convexas de dos nubes de puntos? */
export function seCruzan(a: Vector[], b: Vector[]): boolean {
  if (!a.length || !b.length) return false;
  const minkowski = (d: Vector) => resta(apoyo(a, d), apoyo(b, opuesto(d)));
  let d = resta(centroide(a), centroide(b));
  if (largo(d) < 1e-12) d = [1, 0, 0];
  let simplex: Vector[] = [minkowski(d)];
  d = opuesto(simplex[0]);
  for (let vuelta = 0; vuelta < 96; vuelta++) {
    if (largo(d) < 1e-12) return true;
    const nuevo = minkowski(d);
    if (punto(nuevo, d) <= 0) return false;
    simplex = [nuevo, ...simplex];
    const paso = siguiente(simplex);
    if (paso.contiene) return true;
    simplex = paso.simplex;
    d = paso.direccion;
  }
  return true;
}

interface Paso { simplex: Vector[]; direccion: Vector; contiene?: boolean }

function linea([a, b]: Vector[]): Paso {
  const ab = resta(b, a), ao = opuesto(a);
  if (punto(ab, ao) > 0) {
    const direccion = cruz(cruz(ab, ao), ab);
    return largo(direccion) < 1e-14 ? { simplex: [a, b], direccion, contiene: true } : { simplex: [a, b], direccion };
  }
  return { simplex: [a], direccion: ao };
}

function triangulo([a, b, c]: Vector[]): Paso {
  const ab = resta(b, a), ac = resta(c, a), ao = opuesto(a), abc = cruz(ab, ac);
  if (punto(cruz(abc, ac), ao) > 0) {
    if (punto(ac, ao) > 0) return { simplex: [a, c], direccion: cruz(cruz(ac, ao), ac) };
    return linea([a, b]);
  }
  if (punto(cruz(ab, abc), ao) > 0) return linea([a, b]);
  const lado = punto(abc, ao);
  if (Math.abs(lado) < 1e-14) return { simplex: [a, b, c], direccion: abc, contiene: true };
  return lado > 0 ? { simplex: [a, b, c], direccion: abc } : { simplex: [a, c, b], direccion: opuesto(abc) };
}

function tetraedro([a, b, c, d]: Vector[]): Paso {
  const ab = resta(b, a), ac = resta(c, a), ad = resta(d, a), ao = opuesto(a);
  if (punto(cruz(ab, ac), ao) > 0) return triangulo([a, b, c]);
  if (punto(cruz(ac, ad), ao) > 0) return triangulo([a, c, d]);
  if (punto(cruz(ad, ab), ao) > 0) return triangulo([a, d, b]);
  return { simplex: [a, b, c, d], direccion: [0, 0, 0], contiene: true };
}

function siguiente(simplex: Vector[]): Paso {
  if (simplex.length === 2) return linea(simplex);
  if (simplex.length === 3) return triangulo(simplex);
  return tetraedro(simplex);
}

// ─── Análisis del plano ───────────────────────────────────────────────

export type Parte = "cuerpo" | "manos" | "instrumento" | "asiento" | "baquetas";

export interface PiezaMundo { puntos: Vector[]; caja: Caja; parte?: Parte }

export interface Cruce {
  a: string; b: string;
  nombreA: string; nombreB: string;
  piezas: number;
  /** Centro de la zona donde se solapan las cajas de las piezas, para marcarlo en la imagen. */
  lugar: Vector;
  interno?: boolean;
}

export interface Contacto { elemento: string; nombre: string; que: string; desde: Vector; hasta: Vector; distancia: number }

export interface Aviso { elemento: string; nombre: string; texto: string; lugar: Vector }

export interface FichaElemento {
  id: string; nombre: string; tipo: string;
  posicion: Vector; giro: number;
  /** Medidas reales de las piezas en los ejes del elemento (ancho, fondo, alto), en metros. */
  medidas: Vector;
  /** Esquinas de la caja orientada, en coordenadas del escenario. */
  esquinas: Vector[];
  piezas: number;
  musico: boolean;
}

export interface Informe {
  elementos: FichaElemento[];
  cruces: Cruce[];
  internos: Cruce[];
  contactos: Contacto[];
  avisos: Aviso[];
}

export const nombreDe = (e: Elemento) => e.etiqueta || tipos[e.tipo]?.nombre || e.tipo;

const aMundo = (e: Elemento) => (v: Vector): Vector => sumar(giroZ(v, e.giro), [e.x, e.y, e.z]);

function piezasMundo(piezas: Pieza[], parte?: Parte): PiezaMundo[] {
  return piezas.filter(p => p.vertices.length).map(p => ({ puntos: p.vertices, caja: cajaDe(p.vertices), parte }));
}

type Montaje = Partial<Record<Parte, Pieza[]>> & {
  manosCentro?: Vector[]; contactos?: Vector[]; boca?: Vector; boquilla?: Vector;
};

function cruzarGrupos(a: PiezaMundo[], b: PiezaMundo[]): { piezas: number; lugar?: Vector } {
  let piezas = 0;
  const lugares: Vector[] = [];
  for (const pa of a) for (const pb of b) {
    if (!solapan(pa.caja, pb.caja)) continue;
    if (!seCruzan(encoger(pa.puntos, TOLERANCIA_CRUCE), encoger(pb.puntos, TOLERANCIA_CRUCE))) continue;
    piezas++;
    const min = [0, 1, 2].map(i => Math.max(pa.caja.min[i], pb.caja.min[i]));
    const max = [0, 1, 2].map(i => Math.min(pa.caja.max[i], pb.caja.max[i]));
    lugares.push([(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]);
  }
  return { piezas, lugar: lugares.length ? centroide(lugares) : undefined };
}

export function analizarPlano(plano: Plano, musicos = plano.mostrarMusicos ?? true): Informe {
  const informe: Informe = { elementos: [], cruces: [], internos: [], contactos: [], avisos: [] };
  const mundo = new Map<string, PiezaMundo[]>();

  for (const e of plano.elementos) {
    const piezas = piezasMundo(equipo(e, musicos));
    mundo.set(e.id, piezas);
    const nombre = nombreDe(e);
    const locales = piezas.flatMap(p => p.puntos.map(v => giroZ([v[0] - e.x, v[1] - e.y, v[2] - e.z], -e.giro)));
    const caja = locales.length ? cajaDe(locales) : { min: [0, 0, 0] as Vector, max: [0, 0, 0] as Vector };
    const esquinas: Vector[] = [];
    for (const z of [caja.min[2], caja.max[2]]) for (const [x, y] of [[caja.min[0], caja.min[1]], [caja.max[0], caja.min[1]], [caja.max[0], caja.max[1]], [caja.min[0], caja.max[1]]])
      esquinas.push(aMundo(e)([x, y, z]));
    const montaje = montajeMusico(e, musicos) as Montaje | undefined;
    informe.elementos.push({
      id: e.id, nombre, tipo: e.tipo, posicion: [e.x, e.y, e.z], giro: e.giro,
      medidas: [caja.max[0] - caja.min[0], caja.max[1] - caja.min[1], caja.max[2] - caja.min[2]],
      esquinas, piezas: piezas.length, musico: Boolean(montaje),
    });

    // Piso y bordes de la tarima: solo para lo que está sobre ella.
    if (e.z >= 0 && piezas.length) {
      const total = cajaDe(piezas.flatMap(p => [p.caja.min, p.caja.max]));
      if (total.min[2] < -0.005) informe.avisos.push({ elemento: e.id, nombre, texto: `atraviesa el piso ${Math.round(-total.min[2] * 1000)} mm`, lugar: [e.x, e.y, 0] });
      const fuera = Math.max(-total.min[0], -total.min[1], total.max[0] - plano.ancho, total.max[1] - plano.fondo);
      if (fuera > 0.01) informe.avisos.push({ elemento: e.id, nombre, texto: `sale de la tarima ${Math.round(fuera * 100)} cm`, lugar: [e.x, e.y, 0] });
    }

    if (!montaje) continue;
    const mapear = aMundo(e);
    const grupo = (parte: Parte) => piezasMundo((montaje[parte] ?? []).map(p => ({ ...p, vertices: p.vertices.map(mapear) })), parte);
    // Dentro del músico: el cuerpo contra el instrumento y el asiento. Las manos agarran el instrumento a propósito.
    const cuerpo = grupo("cuerpo"), objeto = [...grupo("instrumento"), ...grupo("asiento")];
    const dentro = cruzarGrupos(cuerpo, objeto);
    if (dentro.piezas && dentro.lugar) informe.internos.push({ a: e.id, b: e.id, nombreA: nombre, nombreB: "su instrumento", piezas: dentro.piezas, lugar: dentro.lugar, interno: true });
    const manos = (montaje.manosCentro ?? []).map(mapear), destinos = (montaje.contactos ?? []).map(mapear);
    manos.forEach((mano, i) => {
      const hasta = destinos[i];
      if (hasta) informe.contactos.push({ elemento: e.id, nombre, que: i === 0 ? "mano 1 → contacto" : "mano 2 → contacto", desde: mano, hasta, distancia: largo(resta(hasta, mano)) });
    });
    if (montaje.boca && montaje.boquilla) {
      const boca = mapear(montaje.boca), boquilla = mapear(montaje.boquilla);
      informe.contactos.push({ elemento: e.id, nombre, que: "boquilla", desde: boca, hasta: boquilla, distancia: largo(resta(boquilla, boca)) });
    }
  }

  const lista = plano.elementos;
  for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j];
    const r = cruzarGrupos(mundo.get(a.id)!, mundo.get(b.id)!);
    if (r.piezas && r.lugar) informe.cruces.push({ a: a.id, b: b.id, nombreA: nombreDe(a), nombreB: nombreDe(b), piezas: r.piezas, lugar: r.lugar });
  }
  return informe;
}
