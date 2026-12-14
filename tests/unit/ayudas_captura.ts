// Captura simulada: lo que grabaría el micrófono si el barrido pasara por una cadena con
// latencia conocida y una respuesta al impulso conocida (pocas muestras distintas de 0).
import { makeSweep, sweepBand } from "../../compartido/core/barrido.ts";
import { seededRandom } from "./ayudas_wav.ts";

export const RATE = 48000;
export const BANDA = sweepBand(RATE);
/** Mismos parámetros que la captura del prototipo: −36 dBFS, 2 s, 350 ms de espera. */
export const SWEEP = makeSweep(RATE, 2, -36, BANDA);
export const LEAD = Math.round(RATE * 0.35);
const LONGITUD = LEAD + SWEEP.length + RATE;

/** Ecos: [retardo en muestras desde el inicio del barrido (incluye latencia), amplitud]. */
export function capturaSimulada(ecos: [number, number][], ruido = 1e-5, semilla = 1): Float32Array {
  const random = seededRandom(semilla);
  const grabado = new Float32Array(LONGITUD);
  for (let n = 0; n < LONGITUD; n++) {
    let valor = 0;
    for (const [retardo, amplitud] of ecos) {
      const k = n - LEAD - retardo;
      if (k >= 0 && k < SWEEP.length) valor += amplitud * SWEEP[k];
    }
    grabado[n] = valor + ruido * (random() * 2 - 1);
  }
  return grabado;
}
