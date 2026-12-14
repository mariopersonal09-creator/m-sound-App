// Geometría del visor 3D: prismas de las cajas y de los elementos, celdas de los mapas y
// color por escalón. La cámara y la proyección en pantalla son de la interfaz
// (frontend/camara3d.ts): solo dibujan lo que sale de aquí.
//
// Ejes (docs/convenciones.md): +x a la derecha mirando al público, +y hacia el público,
// +z hacia arriba. Ángulos en radianes. Todo es determinista y tiene pruebas en
// tests/unit/visor3d_geometria.test.ts; la página solo dibuja lo que sale de aquí.

import type { ElementoUbicado } from "./arreglo.ts";
import { ejesDeCaja, type Orientacion } from "./cobertura.ts";
import type { Punto3D } from "./geometria.ts";
import { exigirFinito, exigirPositivo } from "./validacion.ts";

// ---------- vectores ----------

const sumar = (a: Punto3D, b: Punto3D): Punto3D => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const restar = (a: Punto3D, b: Punto3D): Punto3D => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const escalar = (a: Punto3D, k: number): Punto3D => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const desdeVector = (v: [number, number, number]): Punto3D => ({ x: v[0], y: v[1], z: v[2] });

// ---------- caras ----------

export interface Cara {
  /** Esquinas en orden (polígono plano). */
  esquinas: Punto3D[];
  /** Normal hacia afuera (unitaria). Sin normal, la cara se ve desde los dos lados. */
  normal?: Punto3D;
}

/** Centro de un polígono (promedio de esquinas). */
export const centroDe = (ps: Punto3D[]): Punto3D => escalar(ps.reduce(sumar, { x: 0, y: 0, z: 0 }), 1 / ps.length);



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


/** Caja envolvente de varios puntos. */
export function envolvente(ps: Punto3D[]): { min: Punto3D; max: Punto3D } {
  if (!ps.length) return { min: { x: -1, y: -1, z: 0 }, max: { x: 1, y: 1, z: 1 } };
  const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const p of ps) {
    for (const k of ["x", "y", "z"] as const) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  }
  return { min, max };
}
