// Procesar una toma de dos canales: micrófono + lazo de referencia. Etapa 6.
//
// Idea (protocolo del ensayo, docs/ensayo_dbr12/preguntas_abiertas.md): se graban A LA VEZ el
// micrófono y un cable de retorno (lazo) que lleva la misma señal que va a la caja. Los dos
// canales pasan por la misma interfaz y el mismo navegador, así que su latencia es la misma.
// Si se toma t = 0 donde llega el barrido al LAZO, esa latencia (desconocida y variable) se
// cancela. Lo que queda en el micrófono es: recorrido acústico + procesado (DSP) de la caja.
//
//   impulso del micrófono  h_mic[n]   (cero = inicio de reproducción, incluye la latencia)
//   impulso del lazo       h_lazo[n]  (un pico limpio en k_lazo = latencia eléctrica)
//   impulso referenciado   h[n] = h_mic[n + k_lazo]       (k_lazo = pico del lazo)
//   llegada                t = (primeraLlegada(h_mic) − primeraLlegada(h_lazo)) / fs
// El impulso está limitado en banda: el umbral se cruza unas muestras ANTES del pico. Como el
// lazo y el micrófono tienen la misma forma, restar el cruce del lazo cancela ese adelanto.
// Sin lazo no hay con qué cancelarlo: la llegada sale unas 2 muestras antes (0,04 ms a 48 kHz).
//
// Sin lazo se puede procesar igual, pero los tiempos incluyen la latencia de la cadena y NO
// sirven para comparar llegadas entre tomas; solo la magnitud. Se declara así.

import { impulsoConReferenciaComun, primeraLlegada, type Banda } from "./barrido.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

/** Umbral provisional de primera llegada (fracción del pico). No está validado: se revisa en la prueba piloto. */
export const UMBRAL_LLEGADA_PROVISIONAL = 0.2;

export interface ParametrosToma {
  /** Hz */
  rate: number;
  /** Barrido reproducido. */
  barrido: ArrayLike<number>;
  /** Muestras de silencio antes del barrido en la reproducción. */
  espera: number;
  banda: Banda;
  /** s de impulso que se conservan (por defecto 0,75 s). */
  duracion?: number;
  /** Fracción del pico para la primera llegada (0 a 1). */
  umbralLlegada?: number;
}

export interface TomaProcesada {
  /** Impulso del micrófono; con lazo, la muestra 0 es la llegada del barrido al lazo. */
  impulso: Float64Array;
  rate: number;
  conLazo: boolean;
  /** Latencia eléctrica medida en el lazo (s), o null sin lazo. */
  latenciaLazo: number | null;
  /** Primera llegada al micrófono respecto a la referencia (s). Sin lazo incluye la latencia. */
  llegada: number;
  /** Índice de la primera llegada dentro de `impulso`. */
  indiceLlegada: number;
  umbralLlegada: number;
  avisos: string[];
  procedencia: Procedencia;
}

export interface Nivel {
  /** dBFS del mayor valor absoluto; −Infinity en silencio */
  pico: number;
  /** dBFS del valor eficaz; −Infinity en silencio */
  rms: number;
}

/** Nivel de un bloque de muestras, para el medidor. */
export function nivelDbfs(muestras: ArrayLike<number>): Nivel {
  let pico = 0, energia = 0;
  for (let i = 0; i < muestras.length; i++) {
    const x = Math.abs(muestras[i]);
    pico = Math.max(pico, x);
    energia += x * x;
  }
  const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
  return { pico: db(pico), rms: db(muestras.length ? Math.sqrt(energia / muestras.length) : 0) };
}

/** Recupera el impulso de un canal y convierte los errores del núcleo en mensajes con el nombre del canal. */
function impulsoDeCanal(nombre: string, canal: ArrayLike<number>, p: ParametrosToma) {
  try {
    return impulsoConReferenciaComun(canal, p.barrido, p.rate, p.espera, p.banda, p.duracion ?? 0.75);
  } catch (e) {
    const mensaje = (e as Error).message;
    const extra = nombre === "Lazo" && /poca señal/.test(mensaje)
      ? " Revisa el cable de retorno o que hayas elegido el canal correcto."
      : "";
    throw new ErrorDeEntrada(nombre, `${nombre}: ${mensaje}${extra}`);
  }
}

/** Procesa una toma. `lazo` puede ser null si la interfaz solo graba un canal. */
export function procesarToma(microfono: ArrayLike<number>, lazo: ArrayLike<number> | null, p: ParametrosToma): TomaProcesada {
  exigirPositivo(p?.rate, "Frecuencia de muestreo (Hz)");
  if (!Number.isInteger(p.espera) || p.espera < 0) throw new ErrorDeEntrada("Espera", "Espera: debe ser un número entero de muestras, 0 o mayor.");
  const umbral = p.umbralLlegada ?? UMBRAL_LLEGADA_PROVISIONAL;
  if (!(umbral > 0 && umbral <= 1)) throw new ErrorDeEntrada("Umbral de llegada", "Umbral de llegada: debe estar entre 0 y 1.");
  if (lazo && lazo.length !== microfono.length) throw new ErrorDeEntrada("Canales", "Canales: el micrófono y el lazo deben tener el mismo largo.");

  const avisos: string[] = [];
  const mic = impulsoDeCanal("Micrófono", microfono, p);
  const kMic = primeraLlegada(mic.samples, umbral);
  const comunes = [
    "Amplitud digital sin calibración SPL.",
    `Respuesta válida dentro de la banda ${p.banda.low}–${p.banda.high} Hz.`,
    `Primera llegada: primera muestra que alcanza ${umbral} del pico (umbral provisional, sin validar).`,
  ];

  if (!lazo) {
    return {
      impulso: mic.samples, rate: p.rate, conLazo: false, latenciaLazo: null,
      llegada: kMic / p.rate, indiceLlegada: kMic, umbralLlegada: umbral,
      avisos: ["Sin lazo de referencia: los tiempos incluyen la latencia de la interfaz y del navegador. No compares llegadas entre tomas; solo la magnitud."],
      // (además, sin lazo no se cancela el adelanto del detector: unas 2 muestras)
      procedencia: procedencia("medicion", "relativa", [
        "t = 0 es el inicio de reproducción: incluye una latencia desconocida de la cadena.",
        ...comunes,
      ]),
    };
  }

  const ref = impulsoDeCanal("Lazo", lazo, p);
  // El lazo es eléctrico y limpio: su pico marca la llegada del barrido (t = 0 del impulso).
  const kLazo = ref.indicePico;
  // Mismo detector en los dos canales: el adelanto del umbral se cancela al restar.
  const kLazoUmbral = primeraLlegada(ref.samples, umbral);
  if (kLazo < 8) avisos.push("El lazo llegó casi en la muestra 0: la referencia puede quedar recortada. Aumenta la espera antes del barrido.");
  if (kMic < kLazoUmbral) avisos.push("El micrófono recibió el barrido ANTES que el lazo: revisa que no estén invertidos los canales.");
  const impulso = new Float64Array(mic.samples.length);
  for (let n = 0; n < impulso.length; n++) {
    const k = n + kLazo;
    impulso[n] = k < mic.samples.length ? mic.samples[k] : 0;
  }
  return {
    impulso, rate: p.rate, conLazo: true, latenciaLazo: kLazo / p.rate,
    llegada: (kMic - kLazoUmbral) / p.rate, indiceLlegada: Math.max(0, kMic - kLazo), umbralLlegada: umbral, avisos,
    procedencia: procedencia("medicion", "relativa", [
      "t = 0 es la llegada del barrido al lazo de referencia: la latencia de la interfaz y del navegador se cancela.",
      "Lo que se mide incluye el recorrido acústico y el procesado (DSP) de la caja.",
      ...comunes,
    ]),
  };
}
