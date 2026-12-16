// WAV de varios canales: escritura y lectura. Etapa 6.
//
// core/wav.ts (readWav) es un port literal del prototipo y solo lee MONO; no se modifica.
// Aquí se escribe y se lee un WAV RIFF con N canales intercalados, en flotante de 32 bits
// (formato 3, recomendado: no satura ni redondea lo que grabó el navegador) o PCM de 24 bits
// (formato 1, más compacto; recorta a [−1, 1)). Un WAV mono escrito aquí lo lee readWav.

import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

export type FormatoWav = "float32" | "pcm24";

export interface WavMulticanal {
  /** Un arreglo por canal, todos del mismo largo. */
  canales: Float64Array[];
  /** Hz */
  rate: number;
  formato: FormatoWav;
}

/** Máximo de muestras por canal que se aceptan (unos 87 s a 48 kHz). */
export const MAXIMO_MUESTRAS = 4_194_304;

/** Escribe un WAV RIFF con los canales intercalados. */
export function escribirWav(canales: ArrayLike<number>[], rate: number, formato: FormatoWav = "float32"): ArrayBuffer {
  if (!Array.isArray(canales) || canales.length < 1 || canales.length > 8) {
    throw new ErrorDeEntrada("Canales", "Canales: hacen falta entre 1 y 8.");
  }
  exigirPositivo(rate, "Frecuencia de muestreo (Hz)");
  if (!Number.isInteger(rate)) throw new ErrorDeEntrada("Frecuencia de muestreo (Hz)", "Frecuencia de muestreo (Hz): debe ser un entero.");
  const n = canales[0].length;
  if (canales.some(c => c.length !== n)) throw new ErrorDeEntrada("Canales", "Canales: todos deben tener el mismo número de muestras.");
  if (n < 1 || n > MAXIMO_MUESTRAS) throw new ErrorDeEntrada("Canales", `Canales: entre 1 y ${MAXIMO_MUESTRAS} muestras.`);
  if (formato !== "float32" && formato !== "pcm24") throw new ErrorDeEntrada("Formato", "Formato: «float32» o «pcm24».");

  const bytes = formato === "float32" ? 4 : 3;
  const alineacion = bytes * canales.length;
  const datos = n * alineacion;
  const buffer = new ArrayBuffer(44 + datos + (datos % 2));
  const v = new DataView(buffer);
  const texto = (offset: number, s: string) => { for (let i = 0; i < 4; i++) v.setUint8(offset + i, s.charCodeAt(i)); };
  texto(0, "RIFF"); v.setUint32(4, buffer.byteLength - 8, true); texto(8, "WAVE");
  texto(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, formato === "float32" ? 3 : 1, true);
  v.setUint16(22, canales.length, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * alineacion, true);
  v.setUint16(32, alineacion, true);
  v.setUint16(34, bytes * 8, true);
  texto(36, "data"); v.setUint32(40, datos, true);

  let offset = 44;
  for (let i = 0; i < n; i++) {
    for (const canal of canales) {
      const x = canal[i];
      if (!Number.isFinite(x)) throw new ErrorDeEntrada("Canales", `Canales: la muestra ${i + 1} no es un número finito.`);
      if (formato === "float32") {
        v.setFloat32(offset, x, true);
      } else {
        const entero = Math.max(-8388608, Math.min(8388607, Math.round(x * 8388608)));
        v.setUint8(offset, entero & 0xff);
        v.setUint8(offset + 1, (entero >> 8) & 0xff);
        v.setInt8(offset + 2, entero >> 16);
      }
      offset += bytes;
    }
  }
  return buffer;
}

/** Lee un WAV RIFF de 1 a 8 canales: flotante de 32 bits o PCM de 16, 24 o 32 bits. */
export function leerWavMulticanal(buffer: ArrayBuffer): WavMulticanal {
  const v = new DataView(buffer);
  const etiqueta = (offset: number) => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  if (v.byteLength < 12 || etiqueta(0) !== "RIFF" || etiqueta(8) !== "WAVE") {
    throw new ErrorDeEntrada("WAV", "WAV: el archivo no es un WAV RIFF.");
  }
  let fmt: { codificacion: number; canales: number; rate: number; alineacion: number; bits: number } | undefined;
  let datos: { inicio: number; tamano: number } | undefined;
  for (let offset = 12; offset + 8 <= v.byteLength;) {
    const tamano = v.getUint32(offset + 4, true), inicio = offset + 8;
    if (inicio + tamano > v.byteLength) throw new ErrorDeEntrada("WAV", "WAV: el archivo está incompleto.");
    if (etiqueta(offset) === "fmt " && tamano >= 16) {
      let codificacion = v.getUint16(inicio, true);
      if (codificacion === 65534 && tamano >= 40) codificacion = v.getUint16(inicio + 24, true);
      fmt = {
        codificacion, canales: v.getUint16(inicio + 2, true), rate: v.getUint32(inicio + 4, true),
        alineacion: v.getUint16(inicio + 12, true), bits: v.getUint16(inicio + 14, true),
      };
    }
    if (etiqueta(offset) === "data") datos = { inicio, tamano };
    offset = inicio + tamano + (tamano % 2);
  }
  if (!fmt || !datos) throw new ErrorDeEntrada("WAV", "WAV: faltan los bloques «fmt» o «data».");
  const { codificacion, canales, rate, alineacion, bits } = fmt;
  if (canales < 1 || canales > 8) throw new ErrorDeEntrada("WAV", "WAV: se aceptan de 1 a 8 canales.");
  const flotante = codificacion === 3 && bits === 32;
  const pcm = codificacion === 1 && [16, 24, 32].includes(bits);
  if (!(flotante || pcm) || !rate || alineacion !== (bits / 8) * canales) {
    throw new ErrorDeEntrada("WAV", "WAV: usa flotante de 32 bits o PCM de 16, 24 o 32 bits.");
  }
  const n = datos.tamano / alineacion;
  if (!Number.isInteger(n) || n < 1 || n > MAXIMO_MUESTRAS) throw new ErrorDeEntrada("WAV", "WAV: número de muestras fuera de rango.");
  const salida = Array.from({ length: canales }, () => new Float64Array(n));
  const bytes = bits / 8;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < canales; c++) {
      const o = datos.inicio + i * alineacion + c * bytes;
      let x: number;
      if (flotante) x = v.getFloat32(o, true);
      else if (bits === 16) x = v.getInt16(o, true) / 32768;
      else if (bits === 32) x = v.getInt32(o, true) / 2147483648;
      else x = (v.getUint16(o, true) + v.getInt8(o + 2) * 65536) / 8388608;
      if (!Number.isFinite(x)) throw new ErrorDeEntrada("WAV", "WAV: hay muestras inválidas.");
      salida[c][i] = x;
    }
  }
  return { canales: salida, rate, formato: flotante ? "float32" : "pcm24" };
}
