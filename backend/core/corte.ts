// Corte vertical y perfil del frente al fondo de un arreglo. Etapa 4 (P3).
//
// Corte: malla en el plano VERTICAL que pasa por `origen` (en planta) con dirección `azimut`.
//   Un punto (u, z) del corte es  P = origen + u·h + z·(arriba),  h = (sen az, cos az, 0).
//   u es la distancia horizontal hacia adelante desde el origen (m) y z la altura absoluta (m).
// Perfil del frente al fondo: los puntos del corte a la altura de oído, desde `desde` hasta
//   `hasta` (m), cada `paso` metros. Sirve para ver cómo cambia el nivel con la distancia.

import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import type { Punto3D } from "./geometria.ts";
import type { ModoSuma } from "./interferencia.ts";
import { MAXIMO_PUNTOS } from "./mapa.ts";
import type { Espectro } from "./mapa_multi.ts";
import {
  describirEspectro, extremosDeNiveles, nivelesEnPuntos, procedenciaArreglo, type FuenteArreglo,
} from "./motor_arreglo.ts";
import type { Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

/** Número con coma decimal, como se escribe en Colombia. */
const es = (x: number) => String(x).replace(".", ",");

export interface PlanoVertical {
  /** Punto en planta por donde pasa el plano (z no se usa), m. */
  origen: { x: number; y: number };
  /** Dirección del plano en planta (rad); 0 = +y. */
  azimut: number;
}

export interface MallaCorte extends PlanoVertical {
  uMin: number; uMax: number;
  zMin: number; zMax: number;
  paso: number;
}

export interface Corte {
  /** Distancia horizontal hacia adelante desde el origen (m). */
  us: Float64Array;
  /** Altura (m). */
  zs: Float64Array;
  /** Fila j (z = zs[j]), columna i (u = us[i]) → niveles[j * us.length + i]. NaN sobre un elemento. */
  niveles: Float64Array;
  minimo: number;
  maximo: number;
  malla: MallaCorte;
  espectro: Espectro;
  modo: ModoSuma;
  procedencia: Procedencia;
}

function exigirPlano(p: PlanoVertical): void {
  exigirFinito(p?.origen?.x, "Plano: origen x (m)");
  exigirFinito(p?.origen?.y, "Plano: origen y (m)");
  exigirFinito(p.azimut, "Plano: azimut (rad)");
}

/**
 * Valores de min a max cada `paso`. Con `incluirFinal`, si el paso no divide el tramo se añade
 * max como último punto (el último intervalo queda más corto), para llegar siempre al final.
 */
function eje(min: number, max: number, paso: number, nombre: string, incluirFinal = false): Float64Array {
  exigirFinito(min, `${nombre}, inicio (m)`);
  exigirFinito(max, `${nombre}, final (m)`);
  if (max <= min) throw new ErrorDeEntrada(nombre, `${nombre}: el final debe ser mayor que el inicio.`);
  const n = Math.floor((max - min) / paso + 1e-9) + 1;
  if (n > MAXIMO_PUNTOS) throw new ErrorDeEntrada(nombre, `${nombre}: demasiados puntos. Aumenta el paso.`);
  const valores = Array.from({ length: n }, (_, i) => min + i * paso);
  if (incluirFinal && max - valores[n - 1] > 1e-9 * paso) valores.push(max);
  return Float64Array.from(valores);
}

/** Punto 3D del plano vertical a una distancia horizontal u y una altura z. */
export function puntoDelPlano(plano: PlanoVertical, u: number, z: number): Punto3D {
  return { x: plano.origen.x + u * Math.sin(plano.azimut), y: plano.origen.y + u * Math.cos(plano.azimut), z };
}

export function corteVertical(
  fuentes: FuenteArreglo[], malla: MallaCorte, espectro: Espectro, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
  maximoEvaluaciones?: number,
): Corte {
  exigirPlano(malla);
  exigirPositivo(malla.paso, "Corte: paso (m)");
  const us = eje(malla.uMin, malla.uMax, malla.paso, "Distancia del corte");
  const zs = eje(malla.zMin, malla.zMax, malla.paso, "Altura del corte");
  if (us.length * zs.length > MAXIMO_PUNTOS) {
    throw new ErrorDeEntrada("Corte", `Corte: ${us.length * zs.length} puntos supera el máximo de ${MAXIMO_PUNTOS}. Aumenta el paso.`);
  }
  const puntos: Punto3D[] = [];
  for (const z of zs) for (const u of us) puntos.push(puntoDelPlano(malla, u, z));
  const { niveles } = nivelesEnPuntos(fuentes, puntos, espectro, modo, c, {
    campo: "Corte", consejo: "Aumenta el paso del corte, usa menos elementos o una banda más grave.", maximo: maximoEvaluaciones,
  });
  return {
    us, zs, niveles, ...extremosDeNiveles(niveles), malla: { ...malla, origen: { ...malla.origen } }, espectro, modo,
    procedencia: procedenciaArreglo(fuentes, modo, [
      describirEspectro(espectro),
      "Corte vertical en el plano del arreglo; no incluye el suelo ni reflexiones.",
    ]),
  };
}

export interface LineaPerfil extends PlanoVertical {
  /** m, distancia horizontal inicial (frente del público) */
  desde: number;
  /** m, distancia horizontal final (fondo del público) */
  hasta: number;
  paso: number;
  /** m */
  alturaOido: number;
}

export interface Perfil {
  distancias: Float64Array;
  niveles: Float64Array;
  /**
   * Nivel del primer punto con nivel − nivel del último (dB): cuánto cae del frente al fondo.
   * Se saltan los puntos sin nivel (sobre un elemento). NaN si ninguno tiene nivel.
   */
  caidaFrenteFondo: number;
  espectro: Espectro;
  modo: ModoSuma;
  procedencia: Procedencia;
}

export function perfilFrenteFondo(
  fuentes: FuenteArreglo[], linea: LineaPerfil, espectro: Espectro, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
  maximoEvaluaciones?: number,
): Perfil {
  exigirPlano(linea);
  exigirPositivo(linea.paso, "Perfil: paso (m)");
  exigirFinito(linea.alturaOido, "Perfil: altura de oído (m)");
  // El perfil siempre termina en `hasta`, aunque el paso no divida el tramo.
  const distancias = eje(linea.desde, linea.hasta, linea.paso, "Distancia del perfil", true);
  const puntos = Array.from(distancias, u => puntoDelPlano(linea, u, linea.alturaOido));
  const { niveles } = nivelesEnPuntos(fuentes, puntos, espectro, modo, c, {
    campo: "Perfil", consejo: "Aumenta el paso del perfil, usa menos elementos o una banda más grave.", maximo: maximoEvaluaciones,
  });
  const conNivel = Array.from(niveles).filter(n => !Number.isNaN(n));
  return {
    distancias, niveles, espectro, modo,
    caidaFrenteFondo: conNivel.length ? conNivel[0] - conNivel[conNivel.length - 1] : Number.NaN,
    procedencia: procedenciaArreglo(fuentes, modo, [
      describirEspectro(espectro),
      `Perfil a ${es(linea.alturaOido)} m de altura de oído, de ${es(linea.desde)} a ${es(linea.hasta)} m en la dirección del arreglo.`,
    ]),
  };
}
