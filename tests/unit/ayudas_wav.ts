// Ayudas para las pruebas: fabrican WAV en memoria byte a byte, sin depender del código
// que se está probando.

export interface WavSpec {
  encoding: number; // 1 = PCM, 3 = float, 65534 = extensible
  bits: number;
  channels?: number;
  rate?: number;
  /** Valores ya codificados: enteros para PCM, decimales para float. */
  values: number[];
  /** Subformato real cuando encoding = 65534. */
  subFormat?: number;
}

export function buildWav({ encoding, bits, channels = 1, rate = 48000, values, subFormat }: WavSpec): ArrayBuffer {
  const bytesPerSample = bits / 8;
  const alignment = bytesPerSample * channels;
  const dataSize = values.length * bytesPerSample;
  const fmtSize = encoding === 65534 ? 40 : 16;
  const pad = dataSize % 2;
  const total = 12 + 8 + fmtSize + 8 + dataSize + pad;
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < 4; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF"); view.setUint32(4, total - 8, true); ascii(8, "WAVE");
  ascii(12, "fmt "); view.setUint32(16, fmtSize, true);
  view.setUint16(20, encoding, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * alignment, true);
  view.setUint16(32, alignment, true);
  view.setUint16(34, bits, true);
  if (encoding === 65534) {
    view.setUint16(36, 22, true); // cbSize
    view.setUint16(38, bits, true); // bits válidos
    view.setUint32(40, 0, true); // máscara de canales
    view.setUint16(44, subFormat ?? 1, true); // primeros 2 bytes del GUID = formato
  }
  const dataTag = 20 + fmtSize;
  ascii(dataTag, "data"); view.setUint32(dataTag + 4, dataSize, true);
  let offset = dataTag + 8;
  for (const value of values) {
    if (encoding === 3 || (encoding === 65534 && subFormat === 3)) view.setFloat32(offset, value, true);
    else if (bits === 16) view.setInt16(offset, value, true);
    else if (bits === 24) {
      view.setUint8(offset, value & 0xff);
      view.setUint8(offset + 1, (value >> 8) & 0xff);
      view.setInt8(offset + 2, value >> 16);
    } else if (bits === 32) view.setInt32(offset, value, true);
    else if (bits === 8) view.setUint8(offset, value);
    offset += bytesPerSample;
  }
  return buffer;
}

/** Convierte bytes leídos con fs en un ArrayBuffer propio (fs puede compartir memoria). */
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Generador pseudoaleatorio determinista (LCG), para que las pruebas se repitan igual. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Diferencia angular envuelta a (−180, 180] grados. */
export function wrappedDiffDeg(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}
