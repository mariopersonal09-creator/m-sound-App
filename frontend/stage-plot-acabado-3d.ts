import { producto, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

export const luzPrincipal = unidad([-0.48, -0.64, 1]);
const relleno = unidad([0.84, -0.24, 0.95]);
const contraluz = unidad([0.54, 0.65, 0.72]);
const saturar = (canal: number) => Math.max(0, Math.min(255, Math.round(canal)));

/** Luz principal cálida, relleno y un reflejo frío en las caras que miran al fondo. */
export function iluminarCara(color: readonly number[], normal: Vector, brillo = 0): [number, number, number] {
  const directa = Math.max(0, producto(normal, luzPrincipal));
  const lateral = Math.max(0, producto(normal, relleno));
  const borde = Math.max(0, producto(normal, contraluz));
  const intensidad = 0.57 + directa * 0.59 + lateral * 0.20 + brillo;
  return [
    saturar(color[0] * intensidad + directa * 13 + borde * 10),
    saturar(color[1] * intensidad + directa * 7 + borde * 19),
    saturar(color[2] * intensidad + borde * 34),
  ];
}

export interface Apoyo {
  x: number;
  y: number;
  radioX: number;
  radioY: number;
}

/** La sombra sigue las piezas próximas al suelo, no la anchura de la caja completa. */
export function apoyoEnPiso(piezas: readonly Pieza[], nivel = 0): Apoyo | undefined {
  let izquierda = Infinity, frente = Infinity, derecha = -Infinity, fondo = -Infinity;
  for (const p of piezas) for (const [x, y, z] of p.vertices) {
    if (z < nivel - 0.01 || z > nivel + 0.085) continue;
    izquierda = Math.min(izquierda, x);
    frente = Math.min(frente, y);
    derecha = Math.max(derecha, x);
    fondo = Math.max(fondo, y);
  }
  if (!Number.isFinite(izquierda)) return;
  return {
    x: (izquierda + derecha) / 2, y: (frente + fondo) / 2,
    radioX: Math.max(0.05, (derecha - izquierda) / 2),
    radioY: Math.max(0.05, (fondo - frente) / 2),
  };
}

export interface CajaRotulo { x: number; y: number; ancho: number; alto: number }
export const rotuloVisible = (activo: boolean, rotulos: boolean) => activo || rotulos;
export const fotoEnRotulo = (activo: boolean, fotos: boolean, musico: boolean, documento: boolean) =>
  activo && fotos && !musico && !documento;

function cruza(a: CajaRotulo, b: CajaRotulo) {
  const margen = 3;
  return a.x - margen < b.x + b.ancho && a.x + a.ancho + margen > b.x &&
    a.y - margen < b.y + b.alto && a.y + a.alto + margen > b.y;
}

export function ubicarRotulo(ancla: readonly [number, number], medida: { ancho: number; alto: number },
  lienzo: { ancho: number; alto: number; arriba: number }, ocupadas: readonly CajaRotulo[], guiaMaxima = Infinity): CajaRotulo | undefined {
  const [x, y] = ancla;
  const { ancho, alto } = medida;
  if (ancho <= 0 || ancho > lienzo.ancho - 10) return;
  let mejor: CajaRotulo | undefined;
  let costoMinimo = Infinity;
  // Se prueban también los lados. El costo penaliza la distancia y prefiere el espacio sobre la pieza.
  for (const nivel of [0, 1, 2, 3, 4, 5]) {
    const distancia = 11 + nivel * 19;
    const filas = [y - alto - distancia, y + distancia, y - alto / 2 - nivel * 17];
    for (const [i, cima] of filas.entries()) for (const lado of [0, -1, 1, -2, 2, -3, 3]) {
      const separacion = i === 2 ? ancho / 2 + distancia : Math.min(ancho * 0.58, 58);
      if (i === 2 && lado === 0) continue;
      const izq = Math.max(5, Math.min(x - ancho / 2 + lado * separacion, lienzo.ancho - ancho - 5));
      if (cima < lienzo.arriba || cima + alto > lienzo.alto - 19) continue;
      const caja = { x: izq, y: cima, ancho, alto };
      if (ocupadas.some(otra => cruza(caja, otra))) continue;
      const dx = Math.max(izq - x, x - izq - ancho, 0);
      const dy = Math.max(cima - y, y - cima - alto, 0);
      if (dx === 0 && dy === 0) continue;
      if (Math.hypot(dx, dy) > guiaMaxima) continue;
      const costo = Math.hypot(dx, dy) + Math.abs(izq + ancho / 2 - x) * 0.21 + (i === 1 ? 13 : 0);
      if (costo < costoMinimo) {
        costoMinimo = costo;
        mejor = caja;
      }
    }
  }
  return mejor;
}
