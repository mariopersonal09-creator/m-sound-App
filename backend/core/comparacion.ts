// Comparar la predicción con una medición en un receptor (Etapa 3, P2).
//
// La medición es un impulso h[n] recuperado con referencia común (core/barrido.ts).
// Su respuesta en frecuencia se calcula EXACTAMENTE en las frecuencias pedidas con la
// transformada discreta directa, exponente negativo:
//   H(f) = Σ h[n] · e^{−j2π·f·n/fs}
// Como la medición no está calibrada en SPL, se compara la FORMA: se resta la diferencia
// media entre medido y predicho (desplazamiento) y se informa lo que queda por banda.

import { frecuenciasDeBanda, promedioEnBanda, exigirBanda, exigirExcitacion, NOMBRE_EXCITACION, type BandaFrecuencia, type Excitacion } from "./bandas.ts";
import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import { envolver } from "./fase.ts";
import type { Punto3D } from "./geometria.ts";
import {
  contribuciones, cuadraticaTotal, exigirModo, nivelDesdeCuadratica, NOMBRE_MODO, procedenciaSuma,
  type FuenteCoherente, type ModoSuma,
} from "./interferencia.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

function exigirImpulso(samples: ArrayLike<number>, rate: number): void {
  exigirPositivo(rate, "Frecuencia de muestreo (Hz)");
  if (!samples || samples.length === 0) throw new ErrorDeEntrada("Impulso", "Impulso: no tiene muestras.");
}

/** H(f) en un conjunto de frecuencias: |H|² y fase envuelta (rad). */
export function respuestaEnFrecuencias(
  samples: ArrayLike<number>, rate: number, frecuencias: ArrayLike<number>,
): { cuadratica: Float64Array; fase: Float64Array } {
  exigirImpulso(samples, rate);
  const n = frecuencias.length;
  const cuadratica = new Float64Array(n), fase = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const f = exigirPositivo(frecuencias[k], `Frecuencia ${k + 1} (Hz)`);
    if (f >= rate / 2) throw new ErrorDeEntrada(`Frecuencia ${k + 1} (Hz)`, `Frecuencia ${k + 1} (Hz): debe ser menor que la mitad de la frecuencia de muestreo.`);
    // Recurrencia de rotación: evita un seno y un coseno por muestra.
    const paso = -2 * Math.PI * f / rate;
    const cr = Math.cos(paso), ci = Math.sin(paso);
    let wr = 1, wi = 0, re = 0, im = 0;
    for (let i = 0; i < samples.length; i++) {
      const h = samples[i];
      re += h * wr; im += h * wi;
      const t = wr * cr - wi * ci; wi = wr * ci + wi * cr; wr = t;
      if ((i & 1023) === 1023) { const m = Math.hypot(wr, wi); wr /= m; wi /= m; } // corrige la deriva numérica
    }
    cuadratica[k] = re * re + im * im;
    fase[k] = envolver(Math.atan2(im, re));
  }
  return { cuadratica, fase };
}

export interface FilaComparacion {
  banda: BandaFrecuencia;
  /** dB */
  predicho: number;
  /** dB (escala digital) */
  medido: number;
  /** medido − predicho − desplazamiento (dB) */
  diferencia: number;
}

export interface Comparacion {
  filas: FilaComparacion[];
  /** Diferencia media medido − predicho, restada antes de comparar (dB). */
  desplazamiento: number;
  /** Mayor |diferencia| (dB) */
  maximaAbsoluta: number;
  /** Raíz del promedio de diferencias² (dB) */
  rms: number;
  procedencia: Procedencia;
  procedenciaPrediccion: Procedencia;
}

/**
 * Compara, banda por banda, la predicción en un receptor con un impulso medido allí.
 * Ambos se promedian en las MISMAS frecuencias (`puntos` por banda, escala logarítmica).
 * Para comparar con un modelo de campo directo, `samples` debería cortarse antes de las
 * primeras reflexiones (eso lo decides tú al elegir la duración del impulso).
 */
export function compararPorBandas(
  fuentes: FuenteCoherente[], receptor: Punto3D, samples: ArrayLike<number>, rate: number,
  bandas: BandaFrecuencia[], modo: ModoSuma, excitacion: Excitacion, c = VELOCIDAD_SONIDO_DEFECTO, puntos = 64,
): Comparacion {
  exigirImpulso(samples, rate);
  exigirModo(modo);
  exigirExcitacion(excitacion);
  if (!Array.isArray(bandas) || bandas.length === 0) throw new ErrorDeEntrada("Bandas", "Bandas: hace falta al menos una.");
  bandas.forEach((b, i) => exigirBanda(b, `Banda ${i + 1}`));
  if (!Number.isInteger(puntos) || puntos < 1) throw new ErrorDeEntrada("Puntos", "Puntos: debe ser un entero mayor o igual que 1.");
  const ks = contribuciones(fuentes, receptor, c);

  const crudas = bandas.map(banda => {
    const predicho = nivelDesdeCuadratica(promedioEnBanda(banda, excitacion, puntos, f => cuadraticaTotal(ks, f, modo)));
    // La medición se evalúa en las mismas frecuencias, y en el mismo orden, que usa promedioEnBanda.
    const { cuadratica } = respuestaEnFrecuencias(samples, rate, frecuenciasDeBanda(banda, puntos));
    let i = 0;
    const medido = nivelDesdeCuadratica(promedioEnBanda(banda, excitacion, puntos, () => cuadratica[i++]));
    return { banda, predicho, medido };
  });

  const validas = crudas.filter(r => Number.isFinite(r.predicho) && Number.isFinite(r.medido));
  if (validas.length === 0) throw new ErrorDeEntrada("Comparación", "Comparación: ninguna banda tiene nivel finito en predicción y medición.");
  const desplazamiento = validas.reduce((s, r) => s + r.medido - r.predicho, 0) / validas.length;
  const filas = crudas.map(r => ({ ...r, diferencia: r.medido - r.predicho - desplazamiento }));
  const finitas = filas.filter(r => Number.isFinite(r.diferencia)).map(r => r.diferencia);
  return {
    filas, desplazamiento,
    maximaAbsoluta: Math.max(...finitas.map(Math.abs)),
    rms: Math.sqrt(finitas.reduce((s, d) => s + d * d, 0) / finitas.length),
    procedencia: procedencia("medicion", "relativa", [
      "Se compara la forma: se resta la diferencia media entre medido y predicho porque la medición no está calibrada en SPL.",
      `Suma predicha: ${NOMBRE_MODO[modo]}; excitación: ${NOMBRE_EXCITACION[excitacion]}; ${puntos} frecuencias por banda.`,
      "El impulso medido incluye todo lo que hay en su duración: si contiene reflexiones, no es comparable con un modelo de campo directo.",
    ]),
    procedenciaPrediccion: procedenciaSuma(fuentes, modo),
  };
}
