// Polar (directividad de magnitud) a una frecuencia.
//
// Modelo de esta etapa: SEPARABLE. La ganancia en (azimut, elevación) es la suma en dB de
// una curva horizontal y una vertical: G(az, el) = Gh(az) + Gv(el). Es una aproximación;
// una caja real necesita la esfera completa (y fase) para predicciones finas.
// Las curvas están NORMALIZADAS: 0 dB en el eje (az = 0, el = 0), para no contar dos veces
// el nivel en el eje, que ya da `nivelEje` en el mapa.

import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

export interface CurvaPolar {
  /** rad, estrictamente crecientes */
  angulos: number[];
  /** dB relativos al eje */
  ganancias: number[];
}

export interface Polar {
  nombre: string;
  /** Hz */
  frecuencia: number;
  /** azimut en [−π, π] */
  horizontal: CurvaPolar;
  /** elevación en [−π/2, π/2] */
  vertical: CurvaPolar;
  procedencia: Procedencia;
}

function validarCurva(c: CurvaPolar, campo: string, limite: number): void {
  if (!c || !Array.isArray(c.angulos) || !Array.isArray(c.ganancias) || c.angulos.length < 2
    || c.angulos.length !== c.ganancias.length) {
    throw new ErrorDeEntrada(campo, `${campo}: hacen falta al menos 2 ángulos, cada uno con su ganancia.`);
  }
  c.angulos.forEach((a, i) => {
    exigirFinito(a, `${campo}, ángulo ${i + 1}`);
    exigirFinito(c.ganancias[i], `${campo}, ganancia ${i + 1}`);
    if (Math.abs(a) > limite + 1e-12) {
      throw new ErrorDeEntrada(campo, `${campo}: el ángulo ${i + 1} está fuera de rango.`);
    }
    if (i > 0 && a <= c.angulos[i - 1]) {
      throw new ErrorDeEntrada(campo, `${campo}: los ángulos deben ir en orden creciente y sin repetirse.`);
    }
  });
}

/** Interpolación lineal en dB. Si `circular`, une el último ángulo con el primero + 2π. */
function interpolar(c: CurvaPolar, angulo: number, circular: boolean): number {
  const { angulos: a, ganancias: g } = c;
  const n = a.length;
  if (angulo < a[0] || angulo > a[n - 1]) {
    if (!circular) return angulo < a[0] ? g[0] : g[n - 1]; // fuera de los datos: se mantiene el extremo
    const desde = a[n - 1], hasta = a[0] + 2 * Math.PI;
    const x = angulo < a[0] ? angulo + 2 * Math.PI : angulo;
    const t = hasta === desde ? 0 : (x - desde) / (hasta - desde);
    return g[n - 1] + t * (g[0] - g[n - 1]);
  }
  let i = 1;
  while (a[i] < angulo) i++;
  const t = (angulo - a[i - 1]) / (a[i] - a[i - 1]);
  return g[i - 1] + t * (g[i] - g[i - 1]);
}

export function crearPolar(datos: Omit<Polar, "procedencia">, origen: Procedencia): Polar {
  if (!datos.nombre) throw new ErrorDeEntrada("Polar", "Polar: necesita un nombre.");
  exigirPositivo(datos.frecuencia, "Frecuencia de la polar (Hz)");
  validarCurva(datos.horizontal, "Polar horizontal", Math.PI);
  validarCurva(datos.vertical, "Polar vertical", Math.PI / 2);
  const polar: Polar = {
    ...datos,
    horizontal: { angulos: [...datos.horizontal.angulos], ganancias: [...datos.horizontal.ganancias] },
    vertical: { angulos: [...datos.vertical.angulos], ganancias: [...datos.vertical.ganancias] },
    procedencia: { ...origen, supuestos: [...origen.supuestos, "Modelo separable: G(az, el) = Gh(az) + Gv(el)."] },
  };
  if (Math.abs(gananciaPolar(polar, 0, 0)) > 1e-9) {
    throw new ErrorDeEntrada("Polar", "Polar: debe estar normalizada a 0 dB en el eje (az = 0, el = 0).");
  }
  return polar;
}

/** Ganancia relativa al eje, en dB, para un azimut y una elevación vistos desde la caja (rad). */
export function gananciaPolar(polar: Polar, azimut: number, elevacion: number): number {
  exigirFinito(azimut, "Azimut (rad)");
  exigirFinito(elevacion, "Elevación (rad)");
  return interpolar(polar.horizontal, azimut, true) + interpolar(polar.vertical, elevacion, false);
}

// ---------- polares sintéticas (no corresponden a ninguna caja real) ----------

const SINTETICA = "Polar sintética: no corresponde a ninguna caja real.";

export function polarOmnidireccional(frecuencia: number): Polar {
  return crearPolar({
    nombre: "Omnidireccional (sintética)", frecuencia,
    horizontal: { angulos: [-Math.PI, Math.PI], ganancias: [0, 0] },
    vertical: { angulos: [-Math.PI / 2, Math.PI / 2], ganancias: [0, 0] },
  }, procedencia("modelo_ideal", "relativa", [SINTETICA]));
}

/** −6,02 dB exactos (mitad de presión). */
export const MENOS_6_DB = -20 * Math.log10(2);

/**
 * Polar sintética «gaussiana en dB»: G(θ) = −6,02·(θ / (apertura/2))², con suelo en −40 dB.
 * Da exactamente −6,02 dB en ±apertura/2. Muestreada cada `pasoGrados`.
 */
export function polarGaussiana(frecuencia: number, aperturaH: number, aperturaV: number, pasoGrados = 1): Polar {
  exigirPositivo(aperturaH, "Apertura horizontal (rad)");
  exigirPositivo(aperturaV, "Apertura vertical (rad)");
  exigirPositivo(pasoGrados, "Paso (°)");
  const curva = (limiteGrados: number, apertura: number): CurvaPolar => {
    const angulos: number[] = [], ganancias: number[] = [];
    const pasos = Math.round(limiteGrados / pasoGrados);
    for (let k = -pasos; k <= pasos; k++) {
      const theta = (k * pasoGrados * Math.PI) / 180;
      angulos.push(theta);
      ganancias.push(Math.max(-40, MENOS_6_DB * (theta / (apertura / 2)) ** 2));
    }
    return { angulos, ganancias };
  };
  return crearPolar({
    nombre: `Gaussiana ${Math.round(aperturaH * 180 / Math.PI)}°×${Math.round(aperturaV * 180 / Math.PI)}° (sintética)`,
    frecuencia,
    horizontal: curva(180, aperturaH),
    vertical: curva(90, aperturaV),
  }, procedencia("modelo_ideal", "relativa", [
    SINTETICA,
    "G(θ) = −6,02·(θ/(apertura/2))² dB con suelo en −40 dB.",
  ]));
}
