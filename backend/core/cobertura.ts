// Cobertura geométrica y ángulos vistos desde la caja.
//
// Ejes de la escena (docs/convenciones.md): x a lo ancho (derecha mirando al público),
// y hacia el público, z hacia arriba. Ángulos en radianes.
//
// Orientación de una caja:
//   azimut    giro alrededor de z; 0 = apunta hacia +y (al público); positivo hacia +x.
//   elevacion inclinación del eje; positivo hacia arriba, negativo hacia abajo.
// No se modela el giro sobre el propio eje (roll): se supone 0.

import { exigirPunto, type Punto3D } from "./geometria.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

/** Ancho cubierto a la distancia axial d con apertura total θ: W = 2·d·tan(θ/2). */
export function anchoCobertura(distanciaAxial: number, aperturaTotal: number): number {
  exigirPositivo(distanciaAxial, "Distancia axial (m)");
  exigirPositivo(aperturaTotal, "Apertura total (rad)");
  if (aperturaTotal >= Math.PI) {
    throw new ErrorDeEntrada("Apertura total (rad)", "Apertura total (rad): debe ser menor que 180°.");
  }
  return 2 * distanciaAxial * Math.tan(aperturaTotal / 2);
}

export interface Orientacion {
  /** rad */
  azimut: number;
  /** rad */
  elevacion: number;
}

type Vector = [number, number, number];
const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: Vector, b: Vector): Vector =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Ejes propios de la caja: adelante (su eje), derecha y arriba. */
export function ejesDeCaja(o: Orientacion): { adelante: Vector; derecha: Vector; arriba: Vector } {
  exigirFinito(o?.azimut, "Azimut (rad)");
  exigirFinito(o?.elevacion, "Elevación (rad)");
  const { azimut: az, elevacion: el } = o;
  const adelante: Vector = [Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)];
  const derecha: Vector = [Math.cos(az), -Math.sin(az), 0];
  return { adelante, derecha, arriba: cruz(derecha, adelante) };
}

export interface AngulosLocales {
  /** Ángulo horizontal respecto al eje de la caja (rad), positivo hacia su derecha. */
  azimut: number;
  /** Ángulo vertical respecto al eje de la caja (rad), positivo hacia arriba. */
  elevacion: number;
  /** m */
  distancia: number;
}

/** Ángulos con que la caja «ve» un punto, medidos en el sistema de la propia caja. */
export function angulosDesdeCaja(posicion: Punto3D, orientacion: Orientacion, destino: Punto3D): AngulosLocales {
  exigirPunto(posicion, "Posición de la caja");
  exigirPunto(destino, "Punto");
  const { adelante, derecha, arriba } = ejesDeCaja(orientacion);
  const v: Vector = [destino.x - posicion.x, destino.y - posicion.y, destino.z - posicion.z];
  const xl = punto(v, derecha), yl = punto(v, adelante), zl = punto(v, arriba);
  return {
    azimut: Math.atan2(xl, yl),
    elevacion: Math.atan2(zl, Math.hypot(xl, yl)),
    distancia: Math.hypot(v[0], v[1], v[2]),
  };
}

/** Orientación que hace apuntar la caja exactamente hacia un punto. */
export function orientacionHacia(posicion: Punto3D, destino: Punto3D): Orientacion {
  exigirPunto(posicion, "Posición de la caja");
  exigirPunto(destino, "Punto");
  const dx = destino.x - posicion.x, dy = destino.y - posicion.y, dz = destino.z - posicion.z;
  if (dx === 0 && dy === 0 && dz === 0) {
    throw new ErrorDeEntrada("Punto", "Punto: coincide con la posición de la caja.");
  }
  return { azimut: Math.atan2(dx, dy), elevacion: Math.atan2(dz, Math.hypot(dx, dy)) };
}
