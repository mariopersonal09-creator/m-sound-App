// Geometría de un arreglo vertical (line array) genérico. Etapa 4 (P3).
//
// Modelo simplificado (supuestos declarados):
// - Cada elemento es una caja de altura H con su cara frontal plana.
// - Un elemento se une al siguiente por la ARISTA DELANTERA (bisagra delantera), sin separación.
// - El ángulo entre elementos (splay) αₖ ≥ 0 inclina el elemento k+1 hacia abajo respecto al k.
// - El centro acústico está en el centro de la cara frontal, retrocedido d metros hacia atrás.
//
// Acumulación de ángulos: eₖ₊₁ = eₖ − αₖ (elevación; positiva hacia arriba, como en cobertura.ts).
// En el plano vertical del arreglo (h = dirección horizontal del azimut, u = arriba):
//   eje del elemento     a = cos(e)·h + sen(e)·u
//   cara hacia abajo     b = sen(e)·h − cos(e)·u      (perpendicular al eje, sobre la cara)
//   arista inferior      Iₖ = Sₖ + H·b
//   centro acústico      Cₖ = Sₖ + (H/2)·b − d·a
//   siguiente elemento   Sₖ₊₁ = Iₖ
// Con un ángulo constante α las aristas quedan sobre un arco de radio H / (2·sen(α/2)).

import type { Orientacion } from "./cobertura.ts";
import { exigirPunto, type Punto3D } from "./geometria.ts";
import { ErrorDeEntrada, exigirFinito, exigirNoNegativo, exigirPositivo } from "./validacion.ts";

/** Máximo de elementos de un arreglo. */
export const MAXIMO_ELEMENTOS = 64;
/** Mayor ángulo entre elementos aceptado (rad): 90°. */
export const MAXIMO_ANGULO = Math.PI / 2;
/** Tolerancia para reconocer un ángulo permitido (rad): unas 0,00006°. */
const TOLERANCIA_ANGULO = 1e-6;

export interface ConfiguracionArreglo {
  nombre: string;
  /** Arista delantera superior del primer elemento (punto de colgado), m. */
  colgado: Punto3D;
  /** Dirección horizontal del arreglo (rad); 0 apunta hacia +y. */
  azimut: number;
  /** Elevación del eje del primer elemento (rad); negativa hacia abajo. */
  inclinacionSuperior: number;
  /** Ángulo entre el elemento k y el k+1 (rad), ≥ 0. Hay N − 1 ángulos para N elementos. */
  angulos: number[];
  /** Altura de cada elemento (cara frontal), m. */
  altura: number;
  /** Retroceso del centro acústico detrás de la cara frontal, m (≥ 0). */
  retrocesoCentro: number;
  /** Ángulos entre elementos que permite el herraje (rad). Si se omite, se acepta cualquiera entre 0° y 90°. */
  angulosPermitidos?: number[];
}

export interface ElementoUbicado {
  /** 0 es el elemento de arriba. */
  indice: number;
  nombre: string;
  /** Centro acústico, m. */
  centro: Punto3D;
  orientacion: Orientacion;
  aristaSuperior: Punto3D;
  aristaInferior: Punto3D;
}

const grados = (rad: number) => (rad * 180) / Math.PI;

export function exigirConfiguracion(cfg: ConfiguracionArreglo): ConfiguracionArreglo {
  if (!cfg?.nombre) throw new ErrorDeEntrada("Arreglo", "Arreglo: necesita un nombre.");
  const campo = `Arreglo ${cfg.nombre}`;
  exigirPunto(cfg.colgado, `${campo}: punto de colgado`);
  exigirFinito(cfg.azimut, `${campo}: azimut (rad)`);
  exigirFinito(cfg.inclinacionSuperior, `${campo}: inclinación del primer elemento (rad)`);
  if (Math.abs(cfg.inclinacionSuperior) > Math.PI / 2) {
    throw new ErrorDeEntrada(campo, `${campo}: la inclinación del primer elemento debe estar entre −90° y 90°.`);
  }
  exigirPositivo(cfg.altura, `${campo}: altura del elemento (m)`);
  exigirNoNegativo(cfg.retrocesoCentro, `${campo}: retroceso del centro acústico (m)`);
  if (!Array.isArray(cfg.angulos)) throw new ErrorDeEntrada(campo, `${campo}: faltan los ángulos entre elementos.`);
  if (cfg.angulos.length + 1 > MAXIMO_ELEMENTOS) {
    throw new ErrorDeEntrada(campo, `${campo}: máximo ${MAXIMO_ELEMENTOS} elementos.`);
  }
  const permitidos = cfg.angulosPermitidos;
  if (permitidos !== undefined) {
    if (!Array.isArray(permitidos) || permitidos.length === 0) {
      throw new ErrorDeEntrada(campo, `${campo}: la lista de ángulos permitidos está vacía.`);
    }
    permitidos.forEach((p, i) => exigirFinito(p, `${campo}: ángulo permitido ${i + 1} (rad)`));
  }
  cfg.angulos.forEach((a, k) => {
    const nombre = `${campo}: ángulo entre los elementos ${k + 1} y ${k + 2}`;
    exigirFinito(a, `${nombre} (rad)`);
    if (a < 0 || a > MAXIMO_ANGULO) throw new ErrorDeEntrada(campo, `${nombre}: debe estar entre 0° y 90°.`);
    if (permitidos && !permitidos.some(p => Math.abs(p - a) <= TOLERANCIA_ANGULO)) {
      throw new ErrorDeEntrada(campo,
        `${nombre}: ${grados(a).toFixed(2)}° no es un ángulo permitido (${permitidos.map(p => grados(p).toFixed(2)).join(", ")}°).`);
    }
  });
  // La elevación acumulada no puede pasar de −90°: el arreglo se doblaría sobre sí mismo.
  const ultima = cfg.inclinacionSuperior - cfg.angulos.reduce((s, a) => s + a, 0);
  if (ultima < -Math.PI / 2 - 1e-12) {
    throw new ErrorDeEntrada(campo, `${campo}: la suma de ángulos lleva el último elemento más allá de −90°.`);
  }
  return cfg;
}

/** Número de elementos: un ángulo menos que elementos. */
export const numeroDeElementos = (cfg: ConfiguracionArreglo): number => cfg.angulos.length + 1;

/** Elevación del eje de cada elemento (rad), acumulando los ángulos desde arriba. */
export function elevaciones(cfg: ConfiguracionArreglo): number[] {
  exigirConfiguracion(cfg);
  const e = [cfg.inclinacionSuperior];
  cfg.angulos.forEach(a => e.push(e[e.length - 1] - a));
  return e;
}

/** Centro, orientación y aristas de cada elemento. */
export function ubicarElementos(cfg: ConfiguracionArreglo): ElementoUbicado[] {
  const es = elevaciones(cfg);
  const hx = Math.sin(cfg.azimut), hy = Math.cos(cfg.azimut);
  const H = cfg.altura, d = cfg.retrocesoCentro;
  let s: Punto3D = { ...cfg.colgado };
  return es.map((e, k) => {
    const ce = Math.cos(e), se = Math.sin(e);
    const a = { x: ce * hx, y: ce * hy, z: se };        // eje
    const b = { x: se * hx, y: se * hy, z: -ce };       // cara hacia abajo
    const inferior = { x: s.x + H * b.x, y: s.y + H * b.y, z: s.z + H * b.z };
    const centro = {
      x: s.x + (H / 2) * b.x - d * a.x,
      y: s.y + (H / 2) * b.y - d * a.y,
      z: s.z + (H / 2) * b.z - d * a.z,
    };
    const elemento: ElementoUbicado = {
      indice: k, nombre: `${cfg.nombre} ${k + 1}`, centro,
      orientacion: { azimut: cfg.azimut, elevacion: e },
      aristaSuperior: s, aristaInferior: inferior,
    };
    s = inferior;
    return elemento;
  });
}

/** Radio del arco que forman las aristas con un ángulo constante α (m). Infinito si α = 0 (columna recta). */
export function radioDeArco(altura: number, angulo: number): number {
  exigirPositivo(altura, "Altura del elemento (m)");
  exigirNoNegativo(angulo, "Ángulo entre elementos (rad)");
  return angulo === 0 ? Infinity : altura / (2 * Math.sin(angulo / 2));
}
