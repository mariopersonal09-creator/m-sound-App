// Geometría del visor 3D: cámara orbital, proyección en perspectiva propia, rayo del cursor
// contra el plano de oído, prismas de las cajas y color por escalón. Sin dependencias.
//
// Ejes (docs/convenciones.md): +x a la derecha mirando al público, +y hacia el público,
// +z hacia arriba. Ángulos en radianes. Todo es determinista y tiene pruebas en
// tests/unit/visor3d_geometria.test.ts; la página solo dibuja lo que sale de aquí.

import type { ElementoUbicado } from "./arreglo.ts";
import { ejesDeCaja, type Orientacion } from "./cobertura.ts";
import type { Punto3D } from "./geometria.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

// ---------- vectores ----------

const sumar = (a: Punto3D, b: Punto3D): Punto3D => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const restar = (a: Punto3D, b: Punto3D): Punto3D => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const escalar = (a: Punto3D, k: number): Punto3D => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const punto = (a: Punto3D, b: Punto3D) => a.x * b.x + a.y * b.y + a.z * b.z;
const cruz = (a: Punto3D, b: Punto3D): Punto3D =>
  ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const unidad = (a: Punto3D): Punto3D => escalar(a, 1 / Math.hypot(a.x, a.y, a.z));
const desdeVector = (v: [number, number, number]): Punto3D => ({ x: v[0], y: v[1], z: v[2] });

// ---------- cámara ----------

/** Límites de la inclinación: la cámara siempre queda por encima del plano y nunca en la vertical. */
export const INCLINACION_MINIMA = 0.05;
export const INCLINACION_MAXIMA = 1.5;
/** Campo de visión vertical (rad). */
export const CAMPO_VISION = (50 * Math.PI) / 180;
/** Lo que está a menos de esta profundidad (m) delante de la cámara no se dibuja. */
export const CERCA = 0.1;

export interface Camara {
  /** Punto al que mira la cámara, m. */
  objetivo: Punto3D;
  /** Giro alrededor del eje z (rad). 0 = cámara detrás del escenario (lado −y) mirando hacia +y. */
  giro: number;
  /** Ángulo sobre el horizonte (rad). */
  inclinacion: number;
  /** Distancia al objetivo, m. */
  distancia: number;
}

export interface Lienzo { ancho: number; alto: number }

export interface BaseCamara {
  ojo: Punto3D;
  /** Hacia donde mira (unitario). */
  adelante: Punto3D;
  derecha: Punto3D;
  arriba: Punto3D;
}

export function exigirCamara(c: Camara): Camara {
  for (const k of ["x", "y", "z"] as const) exigirFinito(c?.objetivo?.[k], `Cámara: objetivo ${k} (m)`);
  exigirFinito(c.giro, "Cámara: giro (rad)");
  exigirFinito(c.inclinacion, "Cámara: inclinación (rad)");
  exigirPositivo(c.distancia, "Cámara: distancia (m)");
  return c;
}

/** Posición y ejes de la cámara. */
export function baseCamara(c: Camara): BaseCamara {
  exigirCamara(c);
  const ci = Math.cos(c.inclinacion);
  const haciaOjo = { x: ci * Math.sin(c.giro), y: -ci * Math.cos(c.giro), z: Math.sin(c.inclinacion) };
  const ojo = sumar(c.objetivo, escalar(haciaOjo, c.distancia));
  const adelante = escalar(haciaOjo, -1);
  const derecha = unidad(cruz(adelante, { x: 0, y: 0, z: 1 }));
  return { ojo, adelante, derecha, arriba: cruz(derecha, adelante) };
}

/** Píxeles por unidad de tangente: el campo de visión vertical ocupa todo el alto. */
export const escalaPantalla = (l: Lienzo) => l.alto / 2 / Math.tan(CAMPO_VISION / 2);

export interface Proyeccion {
  /** px desde la izquierda */
  x: number;
  /** px desde arriba */
  y: number;
  /** Distancia a lo largo del eje de la cámara, m. */
  profundidad: number;
  /** false si el punto está detrás de la cámara o demasiado cerca. */
  visible: boolean;
}

/** Proyección en perspectiva de un punto. */
export function proyectar(b: BaseCamara, l: Lienzo, p: Punto3D): Proyeccion {
  const v = restar(p, b.ojo);
  const profundidad = punto(v, b.adelante);
  const k = escalaPantalla(l) / Math.max(profundidad, CERCA);
  return {
    x: l.ancho / 2 + punto(v, b.derecha) * k,
    y: l.alto / 2 - punto(v, b.arriba) * k,
    profundidad,
    visible: profundidad >= CERCA,
  };
}

/**
 * Punto del plano horizontal z = altura que se ve en el píxel (px, py). undefined si el rayo
 * no llega al plano (mira por encima del horizonte o es paralelo).
 */
export function rayoAlPlano(b: BaseCamara, l: Lienzo, px: number, py: number, altura: number): Punto3D | undefined {
  const k = escalaPantalla(l);
  const dir = sumar(b.adelante, sumar(escalar(b.derecha, (px - l.ancho / 2) / k), escalar(b.arriba, -(py - l.alto / 2) / k)));
  if (Math.abs(dir.z) < 1e-12) return undefined;
  const t = (altura - b.ojo.z) / dir.z;
  if (!(t > 0)) return undefined;
  return sumar(b.ojo, escalar(dir, t));
}

/** Gira la cámara con un arrastre: limita la inclinación para no pasar por debajo del plano. */
export function orbitar(c: Camara, dGiro: number, dInclinacion: number): Camara {
  const inclinacion = Math.min(INCLINACION_MAXIMA, Math.max(INCLINACION_MINIMA, c.inclinacion + dInclinacion));
  return { ...c, objetivo: { ...c.objetivo }, giro: c.giro + dGiro, inclinacion };
}

/** Acerca (factor < 1) o aleja (factor > 1), dentro de [minima, maxima]. */
export function acercar(c: Camara, factor: number, minima: number, maxima: number): Camara {
  exigirPositivo(factor, "Factor de acercamiento");
  return { ...c, objetivo: { ...c.objetivo }, distancia: Math.min(maxima, Math.max(minima, c.distancia * factor)) };
}

/**
 * Cámara inicial que encuadra una caja envolvente: mira a su centro desde detrás del
 * escenario, un poco a la izquierda y en alto, a la menor distancia que deja sus 8 esquinas
 * dentro del lienzo con un margen del 6 % (búsqueda por bisección, determinista).
 */
export function camaraInicial(min: Punto3D, max: Punto3D, l: Lienzo = { ancho: 1, alto: 1 }): Camara {
  const base = camaraEsfera(min, max);
  const esquinas: Punto3D[] = [];
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) esquinas.push({ x, y, z });
  const mx = l.ancho * 0.06, my = l.alto * 0.06;
  const cabe = (d: number) => {
    const b = baseCamara({ ...base, distancia: d });
    return esquinas.every(p => {
      const q = proyectar(b, l, p);
      return q.visible && q.x >= mx && q.x <= l.ancho - mx && q.y >= my && q.y <= l.alto - my;
    });
  };
  let lejos = base.distancia;
  while (!cabe(lejos)) lejos *= 1.5;
  let cerca = lejos * 0.1;
  for (let k = 0; k < 40; k++) {
    const medio = (cerca + lejos) / 2;
    if (cabe(medio)) lejos = medio; else cerca = medio;
  }
  return { ...base, distancia: lejos };
}

/** Cámara que garantiza ver la esfera que envuelve la caja (punto de partida del encuadre). */
function camaraEsfera(min: Punto3D, max: Punto3D): Camara {
  for (const k of ["x", "y", "z"] as const) {
    exigirFinito(min?.[k], `Encuadre: mínimo ${k} (m)`);
    exigirFinito(max?.[k], `Encuadre: máximo ${k} (m)`);
    if (max[k] < min[k]) throw new ErrorDeEntrada("Encuadre", "Encuadre: el máximo debe ser mayor o igual que el mínimo.");
  }
  const objetivo = escalar(sumar(min, max), 0.5);
  const radio = Math.max(1, Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2);
  return { objetivo, giro: -0.6, inclinacion: 0.55, distancia: radio / Math.sin(CAMPO_VISION / 2) };
}

// ---------- caras ----------

export interface Cara {
  /** Esquinas en orden (polígono plano). */
  esquinas: Punto3D[];
  /** Normal hacia afuera (unitaria). Sin normal, la cara se ve desde los dos lados. */
  normal?: Punto3D;
}

/** Centro de un polígono (promedio de esquinas). */
export const centroDe = (ps: Punto3D[]): Punto3D => escalar(ps.reduce(sumar, { x: 0, y: 0, z: 0 }), 1 / ps.length);

/** true si la cámara ve el lado de afuera de la cara. */
export function caraVisible(b: BaseCamara, cara: Cara): boolean {
  if (!cara.normal) return true;
  return punto(cara.normal, restar(b.ojo, cara.esquinas[0])) > 0;
}

/** Distancia del ojo al centro de cada elemento, para pintar de lo más lejano a lo más cercano. */
export function ordenarPorProfundidad<T>(b: BaseCamara, items: T[], centro: (t: T) => Punto3D): T[] {
  const d = items.map(t => { const v = restar(centro(t), b.ojo); return punto(v, v); });
  return items.map((t, i) => ({ t, d: d[i], i })).sort((p, q) => q.d - p.d || p.i - q.i).map(p => p.t);
}

/** Seis caras de un prisma dado por su centro, sus tres ejes unitarios y sus medidas. */
function prisma(c: Punto3D, ad: Punto3D, de: Punto3D, ar: Punto3D, fondo: number, ancho: number, alto: number): Cara[] {
  const v = (s: number, t: number, u: number) =>
    sumar(c, sumar(escalar(ad, (s * fondo) / 2), sumar(escalar(de, (t * ancho) / 2), escalar(ar, (u * alto) / 2))));
  const cara = (normal: Punto3D, esquinas: Punto3D[]): Cara => ({ esquinas, normal });
  return [
    cara(ad, [v(1, -1, 1), v(1, 1, 1), v(1, 1, -1), v(1, -1, -1)]),          // frente (mira al público)
    cara(escalar(ad, -1), [v(-1, 1, 1), v(-1, -1, 1), v(-1, -1, -1), v(-1, 1, -1)]),
    cara(de, [v(1, 1, 1), v(-1, 1, 1), v(-1, 1, -1), v(1, 1, -1)]),
    cara(escalar(de, -1), [v(-1, -1, 1), v(1, -1, 1), v(1, -1, -1), v(-1, -1, -1)]),
    cara(ar, [v(-1, -1, 1), v(-1, 1, 1), v(1, 1, 1), v(1, -1, 1)]),
    cara(escalar(ar, -1), [v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1), v(-1, -1, -1)]),
  ];
}

export interface MedidasSimbolo { fondo: number; ancho: number; alto: number }

/**
 * Medidas SIMBÓLICAS de una caja puntual (m). El escenario no trae el tamaño físico de las
 * cajas: este cubo solo marca dónde está el centro acústico y hacia dónde apunta.
 */
export const CAJA_SIMBOLO: MedidasSimbolo = { fondo: 0.4, ancho: 0.4, alto: 0.6 };

/** Prisma de una caja puntual centrado en su posición. Sin orientación, mira hacia +y. */
export function prismaCaja(posicion: Punto3D, orientacion: Orientacion | undefined, m: MedidasSimbolo = CAJA_SIMBOLO): Cara[] {
  const e = ejesDeCaja(orientacion ?? { azimut: 0, elevacion: 0 });
  return prisma(posicion, desdeVector(e.adelante), desdeVector(e.derecha), desdeVector(e.arriba), m.fondo, m.ancho, m.alto);
}

/**
 * Medidas SIMBÓLICAS de un elemento de arreglo: la altura sale de sus aristas (dato del
 * escenario o del perfil); el ancho y el fondo no están en el escenario.
 */
export const ELEMENTO_SIMBOLO = { ancho: 1.0, fondo: 0.4 };

/** Prisma de un elemento: cara frontal entre sus aristas superior e inferior, fondo hacia atrás. */
export function prismaElemento(e: ElementoUbicado, ancho = ELEMENTO_SIMBOLO.ancho, fondo = ELEMENTO_SIMBOLO.fondo): Cara[] {
  const ejes = ejesDeCaja(e.orientacion);
  const ad = desdeVector(ejes.adelante), de = desdeVector(ejes.derecha);
  const cara = restar(e.aristaSuperior, e.aristaInferior);
  const alto = Math.hypot(cara.x, cara.y, cara.z);
  const ar = escalar(cara, 1 / alto);
  const centroFrente = escalar(sumar(e.aristaSuperior, e.aristaInferior), 0.5);
  return prisma(sumar(centroFrente, escalar(ad, -fondo / 2)), ad, de, ar, fondo, ancho, alto);
}

/** Punta de la flecha de orientación: `largo` m desde la posición, a lo largo del eje de la caja. */
export function puntaOrientacion(posicion: Punto3D, o: Orientacion, largo: number): Punto3D {
  return sumar(posicion, escalar(desdeVector(ejesDeCaja(o).adelante), largo));
}

// ---------- color ----------

/** Rampa validada de los mapas: un tono, luminosidad monótona, escalones de 3 dB. */
export const RAMPA = ["#d6ebff", "#a6d2ff", "#72b6ff", "#3d97ff", "#0f78f0", "#0a5fc2", "#0a4891", "#0b3263"] as const;
export const FONDO_MAPA = "#1a222d";
export const ESCALON_DB = 3;

/** Color de un nivel respecto a la referencia (el máximo): cada 3 dB por debajo, un escalón. */
export function colorDeNivel(nivel: number, referencia: number): string {
  if (!Number.isFinite(nivel) || !Number.isFinite(referencia)) return FONDO_MAPA;
  const k = Math.floor((referencia - nivel) / ESCALON_DB);
  return k < RAMPA.length ? RAMPA[Math.max(0, k)] : FONDO_MAPA;
}

/** Textos de la leyenda (dB), del escalón más alto al fondo. */
export function escalonesLeyenda(referencia: number): { color: string; desde: number; hasta: number }[] {
  exigirFinito(referencia, "Referencia (dB)");
  return [
    ...RAMPA.map((color, k) => ({ color, desde: referencia - ESCALON_DB * (k + 1), hasta: k === 0 ? Infinity : referencia - ESCALON_DB * k })),
    { color: FONDO_MAPA, desde: -Infinity, hasta: referencia - ESCALON_DB * RAMPA.length },
  ];
}

// ---------- mallas pintadas ----------

export interface Celda {
  esquinas: Punto3D[];
  centro: Punto3D;
  nivel: number;
}

/**
 * Celdas de una malla en planta: cada punto (xs[i], ys[j]) es el centro de un cuadro de lado
 * `paso` a la altura `z`. niveles[j·nx + i], como en core/mapa.ts.
 */
export function celdasPlanta(xs: ArrayLike<number>, ys: ArrayLike<number>, niveles: ArrayLike<number>, paso: number, z: number): Celda[] {
  exigirPositivo(paso, "Paso (m)");
  const h = paso / 2, celdas: Celda[] = [];
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], y = ys[j];
      celdas.push({
        esquinas: [{ x: x - h, y: y - h, z }, { x: x + h, y: y - h, z }, { x: x + h, y: y + h, z }, { x: x - h, y: y + h, z }],
        centro: { x, y, z }, nivel: niveles[j * xs.length + i],
      });
    }
  }
  return celdas;
}

/**
 * Celdas del corte vertical: cada punto (us[i], zs[j]) del plano es el centro de un cuadro de
 * lado `paso`. `punto(u, z)` lleva del plano al espacio (core/corte.ts → puntoDelPlano).
 */
export function celdasCorte(
  us: ArrayLike<number>, zs: ArrayLike<number>, niveles: ArrayLike<number>, paso: number, punto3d: (u: number, z: number) => Punto3D,
): Celda[] {
  exigirPositivo(paso, "Paso (m)");
  const h = paso / 2, celdas: Celda[] = [];
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < us.length; i++) {
      const u = us[i], z = zs[j];
      celdas.push({
        esquinas: [punto3d(u - h, z - h), punto3d(u + h, z - h), punto3d(u + h, z + h), punto3d(u - h, z + h)],
        centro: punto3d(u, z), nivel: niveles[j * us.length + i],
      });
    }
  }
  return celdas;
}

export interface CeldaElegida { i: number; j: number; x: number; y: number; nivel: number }

/**
 * Celda de la malla en planta que contiene el punto (x, y): la de centro más cercano, si el
 * punto cae dentro de medio paso del borde. undefined si queda fuera.
 */
export function celdaEnPunto(
  xs: ArrayLike<number>, ys: ArrayLike<number>, niveles: ArrayLike<number>, paso: number, x: number, y: number,
): CeldaElegida | undefined {
  if (!xs.length || !ys.length || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  const h = paso / 2;
  if (x < xs[0] - h || x > xs[xs.length - 1] + h || y < ys[0] - h || y > ys[ys.length - 1] + h) return undefined;
  const i = Math.min(xs.length - 1, Math.max(0, Math.round((x - xs[0]) / paso)));
  const j = Math.min(ys.length - 1, Math.max(0, Math.round((y - ys[0]) / paso)));
  return { i, j, x: xs[i], y: ys[j], nivel: niveles[j * xs.length + i] };
}

/** Caja envolvente de varios puntos. */
export function envolvente(ps: Punto3D[]): { min: Punto3D; max: Punto3D } {
  if (!ps.length) return { min: { x: -1, y: -1, z: 0 }, max: { x: 1, y: 1, z: 1 } };
  const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const p of ps) {
    for (const k of ["x", "y", "z"] as const) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  }
  return { min, max };
}
