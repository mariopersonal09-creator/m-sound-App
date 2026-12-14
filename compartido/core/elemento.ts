// Directividad de un elemento de arreglo, función de la frecuencia y del ángulo. Etapa 4 (P3).
//
// D(f, az, el) es un factor COMPLEJO relativo al eje (vale 1 en az = el = 0). Multiplica la
// presión de la caja. Su fase es la «fase de directividad»; si es real y negativo equivale a π.
//
// Elemento sintético «línea continua» (no representa a ninguna caja real):
//   En vertical, una línea vibrante uniforme de altura H, en campo lejano:
//     Dv = sen(x)/x,   x = π·H·f·sen(el)/c
//   Primer cero donde sen(el) = c/(H·f). Entre el primer y el segundo cero Dv < 0 (fase π).
//   En horizontal se usa una polar de magnitud (por ejemplo la gaussiana sintética), igual en
//   todas las frecuencias: Dh = 10^(Gh(az)/20).
//   D = Dh·Dv (modelo separable).

import type { Complejo } from "./complejo.ts";
import { gananciaPolar, type Polar } from "./polar.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

/** Número con coma decimal, como se escribe en Colombia. */
const es = (x: number) => String(x).replace(".", ",");

/** Factor de directividad ya resuelto para un ángulo: solo falta la frecuencia. */
export type FactorPorFrecuencia = (f: number) => Complejo;

export interface Directividad {
  nombre: string;
  /** Curva reproducible en el motor remoto cuando la directividad procede de una polar. */
  polar?: Polar;
  /** true si el factor no cambia con la frecuencia (como una polar de la Etapa 2). */
  independienteDeFrecuencia: boolean;
  /**
   * Prepara el factor para un azimut y una elevación vistos desde la caja (rad) y una
   * velocidad del sonido c (m/s). Lo que no depende de f se calcula una sola vez.
   */
  preparar(azimut: number, elevacion: number, c: number): FactorPorFrecuencia;
  /**
   * Tamaño del elemento que hace variar su directividad con la frecuencia (m). Para la línea
   * continua es su altura H: fuera del eje, el lóbulo cambia cada c/H hercios. El motor lo usa
   * para tomar suficientes frecuencias por banda. 0 u omitido si no cambia con f.
   */
  tamano?: number;
  procedencia: Procedencia;
}

/** sen(x)/x, con sinc(0) = 1. */
export function sinc(x: number): number {
  if (Math.abs(x) < 1e-8) return 1 - (x * x) / 6;
  return Math.sin(x) / x;
}

/** Usa una polar de magnitud de la Etapa 2 como directividad: igual en todas las frecuencias y sin fase. */
export function directividadDesdePolar(polar: Polar): Directividad {
  return {
    polar,
    nombre: polar.nombre,
    independienteDeFrecuencia: true,
    preparar(azimut, elevacion) {
      const valor: Complejo = { re: 10 ** (gananciaPolar(polar, azimut, elevacion) / 20), im: 0 };
      return () => valor;
    },
    procedencia: procedencia(polar.procedencia.origen, polar.procedencia.escala, [
      ...polar.procedencia.supuestos,
      `Polar de ${es(polar.frecuencia)} Hz aplicada igual a todas las frecuencias; solo magnitud (fase de directividad nula).`,
    ]),
  };
}

/**
 * Elemento sintético de línea continua de altura H (m). En horizontal usa `horizontal`
 * (solo su curva horizontal); en vertical, sen(x)/x.
 */
export function directividadLinea(altura: number, horizontal: Polar): Directividad {
  exigirPositivo(altura, "Altura de la línea (m)");
  if (!horizontal) throw new ErrorDeEntrada("Directividad", "Directividad de línea: falta la polar horizontal.");
  return {
    polar: horizontal,
    nombre: `Línea continua de ${es(altura)} m (sintética)`,
    independienteDeFrecuencia: false,
    tamano: altura,
    preparar(azimut, elevacion, c) {
      exigirFinito(elevacion, "Elevación (rad)");
      exigirPositivo(c, "Velocidad del sonido (m/s)");
      // La polar está normalizada (0 dB en el eje): con el = 0 su curva vertical aporta 0 dB.
      const dh = 10 ** (gananciaPolar(horizontal, azimut, 0) / 20);
      const k = (Math.PI * altura * Math.sin(elevacion)) / c; // x = k·f
      return f => ({ re: dh * sinc(k * f), im: 0 });
    },
    procedencia: procedencia("modelo_ideal", "relativa", [
      "Elemento sintético: no representa a ninguna caja real.",
      `Vertical: línea continua uniforme de ${es(altura)} m en campo lejano, D = sen(x)/x con x = π·H·f·sen(el)/c.`,
      `Horizontal: ${horizontal.nombre}, igual en todas las frecuencias.`,
      "Modelo separable: D = Dh·Dv. La fase de directividad es 0 o π (signo de sen(x)/x).",
    ]),
  };
}
