// Barrido exponencial y recuperación del impulso por deconvolución.
//
// Port literal del prototipo (MSound_Analizador_de_Impulso.html):
//   sweepBand (387-389), makeSweep (391-402), recoverImpulse (404-460).
// Más una versión nueva, impulsoConReferenciaComun, que NO recentra la toma en su propio
// pico: conserva t = 0 en el instante en que empieza a sonar el barrido. Así dos tomas
// hechas con la misma cadena conservan su diferencia de llegada (problema señalado en el
// briefing: «dos capturas centradas independientemente pierden la diferencia de llegada»).

import { fft } from "./fft.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

export interface Banda {
  /** Hz */
  low: number;
  /** Hz */
  high: number;
}

/** Banda útil del barrido del prototipo: 80 Hz a mín(16 kHz, 0,4·fs). */
export function sweepBand(rate: number): Banda {
  return { low: 80, high: Math.min(16000, rate * 0.4) };
}

/** Barrido exponencial con fundidos de 25 ms. `levelDb` en dBFS. */
export function makeSweep(rate: number, seconds: number, levelDb: number, band: Banda): Float32Array {
  const samples = new Float32Array(Math.round(rate * seconds));
  const ratio = Math.log(band.high / band.low);
  const scale = 2 * Math.PI * band.low * seconds / ratio;
  const gain = 10 ** (levelDb / 20);
  const fade = Math.round(rate * 0.025);
  for (let i = 0; i < samples.length; i++) {
    const envelope = Math.min(1, i / fade, (samples.length - 1 - i) / fade);
    samples[i] = gain * envelope * Math.sin(scale * Math.expm1(ratio * i / samples.length));
  }
  return samples;
}

interface Deconvolucion {
  /** Respuesta sin normalizar (hay que dividir por size); índice 0 = inicio del barrido. */
  real: Float64Array;
  size: number;
  /** Índice del mayor valor absoluto en los primeros 0,75 s. */
  arrival: number;
}

/**
 * Parte común: comprobaciones de nivel, H = Y·conj(X)/(|X|² + ε) con bordes suaves en la
 * banda, IFFT y comprobación de ruido. Copia literal de las líneas 405-454 del HTML.
 */
function deconvolucionar(
  recorded: ArrayLike<number>, sweep: ArrayLike<number>, rate: number, lead: number, band: Banda,
): Deconvolucion {
  let peak = 0;
  for (let i = 0; i < recorded.length; i++) peak = Math.max(peak, Math.abs(recorded[i]));
  if (peak >= 0.98) throw Error("La entrada llegó cerca de saturación. Baja su ganancia y repite la toma.");
  if (peak < 0.001) throw Error("La entrada recibió muy poca señal. Revisa la conexión y el nivel del micrófono.");

  const size = 2 ** Math.ceil(Math.log2(recorded.length + sweep.length - 1));
  const signalReal = new Float64Array(size), signalImag = new Float64Array(size);
  const sweepReal = new Float64Array(size), sweepImag = new Float64Array(size);
  signalReal.set(recorded);
  sweepReal.set(sweep, lead);
  fft(signalReal, signalImag);
  fft(sweepReal, sweepImag);

  let maxPower = 0;
  for (let i = 0; i <= size / 2; i++) {
    maxPower = Math.max(maxPower, sweepReal[i] ** 2 + sweepImag[i] ** 2);
  }
  const regularizer = maxPower * 1e-7;
  for (let i = 0; i <= size / 2; i++) {
    const hz = i * rate / size;
    const edge = Math.max(0, Math.min(1,
      (hz - band.low * 0.75) / (band.low * 0.25),
      (band.high * 1.12 - hz) / (band.high * 0.12)));
    const weight = (0.5 - 0.5 * Math.cos(Math.PI * edge)) /
      (sweepReal[i] ** 2 + sweepImag[i] ** 2 + regularizer);
    const re = (signalReal[i] * sweepReal[i] + signalImag[i] * sweepImag[i]) * weight;
    const im = (signalImag[i] * sweepReal[i] - signalReal[i] * sweepImag[i]) * weight;
    signalReal[i] = re;
    signalImag[i] = -im;
    if (i > 0 && i < size / 2) {
      signalReal[size - i] = re;
      signalImag[size - i] = im;
    }
  }
  // FFT del conjugado = IFFT·size conjugada; para una respuesta real basta la parte real.
  fft(signalReal, signalImag);

  let arrival = 0;
  for (let i = 1; i < Math.round(rate * 0.75); i++) {
    if (Math.abs(signalReal[i]) > Math.abs(signalReal[arrival])) arrival = i;
  }
  let noisePower = 0;
  const noiseStart = size - lead;
  const noiseEnd = size - Math.round(rate * 0.05);
  for (let i = noiseStart; i < noiseEnd; i++) noisePower += signalReal[i] ** 2;
  const noiseRms = Math.sqrt(noisePower / (noiseEnd - noiseStart));
  if (Math.abs(signalReal[arrival]) <= Math.max(10 * noiseRms, 1e-10)) {
    throw Error("El impulso no se distingue del ruido. Comprueba que el barrido salga por la caja y repite.");
  }
  return { real: signalReal, size, arrival };
}

/**
 * Comportamiento del prototipo: recorta 40 ms antes y 650 ms después del pico y toma el
 * pico como t = 0 (`reference`). Se pierde el instante absoluto de llegada.
 */
export function recoverImpulse(
  recorded: ArrayLike<number>, sweep: ArrayLike<number>, rate: number, lead: number, band: Banda,
) {
  const { real: signalReal, size, arrival } = deconvolucionar(recorded, sweep, rate, lead, band);
  const before = Math.round(rate * 0.04);
  const after = Math.round(rate * 0.65);
  const samples = new Float64Array(before + after);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = signalReal[(size + arrival + i - before) % size] / size;
  }
  return { samples, rate, reference: before, band, live: true as const };
}

export interface ImpulsoReferenciado {
  /** h[n], con n contado desde el inicio de reproducción del barrido. */
  samples: Float64Array;
  rate: number;
  /** Siempre 0: t = 0 es el inicio del barrido (referencia común entre tomas). */
  reference: 0;
  band: Banda;
  /** Índice del mayor pico (puede ser una reflexión). Solo informativo. */
  indicePico: number;
  procedencia: Procedencia;
}

/**
 * Recupera el impulso conservando una referencia temporal común: la muestra 0 es el
 * instante en que el programa empieza a reproducir el barrido. Los tiempos incluyen la
 * latencia de la cadena (interfaz, conversores, DSP); si dos tomas usan la misma cadena,
 * esa latencia se cancela al restarlas.
 * @param duracion segundos de impulso a conservar (por defecto 0,75 s, igual que la
 *                 búsqueda del pico del prototipo).
 */
export function impulsoConReferenciaComun(
  recorded: ArrayLike<number>, sweep: ArrayLike<number>, rate: number, lead: number, band: Banda,
  duracion = 0.75,
): ImpulsoReferenciado {
  exigirPositivo(duracion, "Duración (s)");
  const { real, size, arrival } = deconvolucionar(recorded, sweep, rate, lead, band);
  const length = Math.min(size, Math.round(rate * duracion));
  const samples = new Float64Array(length);
  for (let i = 0; i < length; i++) samples[i] = real[i] / size;
  return {
    samples, rate, reference: 0, band, indicePico: arrival,
    procedencia: procedencia("medicion", "relativa", [
      "t = 0 es el inicio de reproducción del barrido: los tiempos incluyen la latencia de la cadena.",
      "Para comparar tomas, la cadena (interfaz, cables, ajustes) debe ser la misma.",
      "Amplitud digital sin calibración SPL.",
      `Respuesta válida dentro de la banda ${band.low}–${band.high} Hz.`,
    ]),
  };
}

/**
 * Primera muestra cuyo valor absoluto alcanza `umbralRelativo` × (máximo absoluto).
 * Sirve para localizar el sonido directo aunque una reflexión sea más fuerte.
 * El umbral lo eliges tú (no hay un valor validado todavía).
 */
export function primeraLlegada(samples: ArrayLike<number>, umbralRelativo: number): number {
  exigirPositivo(umbralRelativo, "Umbral relativo");
  if (umbralRelativo > 1) throw new ErrorDeEntrada("Umbral relativo", "Umbral relativo: debe estar entre 0 y 1.");
  let maximo = 0;
  for (let i = 0; i < samples.length; i++) maximo = Math.max(maximo, Math.abs(samples[i]));
  if (maximo === 0) throw new ErrorDeEntrada("Impulso", "Impulso: la señal es silencio.");
  const limite = umbralRelativo * maximo;
  for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]) >= limite) return i;
  return -1; // inalcanzable: el máximo siempre supera el límite
}
