// Geometría 3D mínima. Coordenadas en metros.
// Ejes propuestos (ver docs/convenciones.md): x a lo ancho, y hacia el público, z hacia arriba.

import { exigirFinito } from "./validacion.ts";

export interface Punto3D {
  x: number;
  y: number;
  z: number;
}

export function exigirPunto(p: Punto3D, campo: string): Punto3D {
  exigirFinito(p?.x, `${campo} x (m)`);
  exigirFinito(p?.y, `${campo} y (m)`);
  exigirFinito(p?.z, `${campo} z (m)`);
  return p;
}

/** Distancia euclídea 3D en metros. */
export function distancia(a: Punto3D, b: Punto3D): number {
  exigirPunto(a, "Punto A");
  exigirPunto(b, "Punto B");
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}
