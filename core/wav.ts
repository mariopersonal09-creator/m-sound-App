// Lectura de WAV mono. Port literal de readWav del prototipo
// (MSound_Analizador_de_Impulso.html, líneas 84-129): mismos formatos aceptados,
// misma escala de muestras y mismos mensajes de error.

export interface WavData {
  /** Muestras normalizadas a [-1, 1) para PCM; valor tal cual para float32. */
  samples: Float64Array;
  /** Frecuencia de muestreo en Hz. */
  rate: number;
}

interface WavFormat {
  encoding: number;
  channels: number;
  rate: number;
  alignment: number;
  bits: number;
}

/**
 * Lee un WAV RIFF mono: PCM de 16, 24 o 32 bits (formato 1) o flotante de 32 bits
 * (formato 3), incluido WAVE_FORMAT_EXTENSIBLE (65534). Entre 32 y 4 194 304 muestras.
 */
export function readWav(buffer: ArrayBuffer): WavData {
  const view = new DataView(buffer);
  const tag = (offset: number) => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  if (view.byteLength < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") {
    throw Error("Selecciona un WAV RIFF compatible.");
  }
  let format: WavFormat | undefined;
  let data: { start: number; size: number } | undefined;
  for (let offset = 12; offset + 8 <= view.byteLength;) {
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + size > view.byteLength) throw Error("El WAV está incompleto.");
    if (tag(offset) === "fmt " && size >= 16) {
      let encoding = view.getUint16(start, true);
      if (encoding === 65534 && size >= 40) encoding = view.getUint16(start + 24, true);
      format = {
        encoding, channels: view.getUint16(start + 2, true),
        rate: view.getUint32(start + 4, true), alignment: view.getUint16(start + 12, true),
        bits: view.getUint16(start + 14, true),
      };
    }
    if (tag(offset) === "data") data = { start, size };
    offset = start + size + (size % 2); // los bloques RIFF se alinean a 2 bytes
  }
  if (!format || !data || format.channels !== 1) throw Error("Exporta el impulso en WAV mono.");
  const { encoding, rate, alignment, bits } = format;
  const pcm = encoding === 1 && [16, 24, 32].includes(bits);
  if (!(pcm || (encoding === 3 && bits === 32)) || !rate || alignment !== bits / 8) {
    throw Error("Usa PCM de 16, 24 o 32 bits, o WAV flotante de 32 bits.");
  }
  const count = data.size / alignment;
  if (!Number.isInteger(count) || count < 32) throw Error("El WAV tiene un impulso demasiado corto o incompleto.");
  if (count > 4194304) throw Error("Exporta un intervalo más corto del impulso.");
  const samples = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const offset = data.start + i * alignment;
    if (encoding === 3) samples[i] = view.getFloat32(offset, true);
    else if (bits === 16) samples[i] = view.getInt16(offset, true) / 32768;
    else if (bits === 32) samples[i] = view.getInt32(offset, true) / 2147483648;
    else {
      // 24 bits: 2 bytes bajos sin signo + byte alto con signo.
      const low = view.getUint16(offset, true);
      samples[i] = (low + view.getInt8(offset + 2) * 65536) / 8388608;
    }
    if (!Number.isFinite(samples[i])) throw Error("El WAV contiene muestras inválidas.");
  }
  return { samples, rate };
}
