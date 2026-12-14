// ARCHIVO GENERADO por scripts/extraer_prototipo.mjs. No lo edites a mano.
// Origen: Documentos del proyecto/MSound_para_Claude/MSound_Analizador_de_Impulso.html
// SHA-256 del HTML: eaa54057c857fdff92c66df02932ba40246a949d03b34132b8d4af92371ae2bf
// Las funciones se copian literalmente; solo se añade la línea export al final.
"use strict";

function readWav(buffer) {
  const view = new DataView(buffer);
  const tag = offset => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  if (view.byteLength < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") {
    throw Error("Selecciona un WAV RIFF compatible.");
  }
  let format, data;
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
        bits: view.getUint16(start + 14, true)
      };
    }
    if (tag(offset) === "data") data = {start, size};
    offset = start + size + (size % 2);
  }
  if (!format || !data || format.channels !== 1) throw Error("Exporta el impulso en WAV mono.");
  const {encoding, rate, alignment, bits} = format;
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
      const low = view.getUint16(offset, true);
      samples[i] = (low + view.getInt8(offset + 2) * 65536) / 8388608;
    }
    if (!Number.isFinite(samples[i])) throw Error("El WAV contiene muestras inválidas.");
  }
  return {samples, rate};
}

function fft(real, imag) {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imag[i], imag[j]] = [imag[j], imag[i]];
    }
  }
  for (let length = 2; length <= n; length *= 2) {
    const half = length / 2;
    const delta = -2 * Math.PI / length;
    for (let k = 0; k < half; k++) {
      const cos = Math.cos(k * delta), sin = Math.sin(k * delta);
      for (let first = k; first < n; first += length) {
        const second = first + half;
        const re = real[second] * cos - imag[second] * sin;
        const im = real[second] * sin + imag[second] * cos;
        real[second] = real[first] - re;
        imag[second] = imag[first] - im;
        real[first] += re;
        imag[first] += im;
      }
    }
  }
}

function spectrum(samples, rate, reference, first, end) {
  const length = end - first;
  const size = 2 ** Math.ceil(Math.log2(length));
  const real = new Float64Array(size), imag = new Float64Array(size);
  const fade = Math.ceil(length * 0.1);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const remaining = length - 1 - i;
    const weight = remaining >= fade ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * remaining / fade);
    real[i] = samples[i + first] * weight;
    peak = Math.max(peak, Math.abs(real[i]));
  }
  if (peak === 0) throw Error("La ventana elegida contiene silencio.");
  fft(real, imag);
  for (let bin = 0; bin <= size / 2; bin++) {
    const angle = -2 * Math.PI * bin * (first - reference) / size;
    const re = real[bin], im = imag[bin];
    real[bin] = re * Math.cos(angle) - im * Math.sin(angle);
    imag[bin] = re * Math.sin(angle) + im * Math.cos(angle);
  }
  return {real, imag, step: rate / size, size, first, end, reference};
}

function magnitudeAt({real, imag}, i) {
  return 20 * Math.log10(Math.max(Math.hypot(real[i], imag[i]), 1e-15));
}

function phaseAt({real, imag}, i) {
  return Math.atan2(imag[i], real[i]) * 180 / Math.PI;
}

function makeWave({samples, rate}) {
  const buffer = new ArrayBuffer(44 + samples.length * 4);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  for (const [offset, name] of [[0,"RIFF"], [8,"WAVE"], [12,"fmt "], [36,"data"]]) {
    for (let i = 0; i < name.length; i++) bytes[offset + i] = name.charCodeAt(i);
  }
  for (const [offset, value] of [[4,buffer.byteLength-8], [16,16], [24,rate],
    [28,rate*4], [40,samples.length*4]]) view.setUint32(offset, value, true);
  for (const [offset, value] of [[20,3], [22,1], [32,4], [34,32]]) view.setUint16(offset, value, true);
  for (let i = 0; i < samples.length; i++) view.setFloat32(44 + i * 4, samples[i], true);
  return new Blob([buffer], {type:"audio/wav"});
}

function sweepBand(rate) {
  return {low: 80, high: Math.min(16000, rate * 0.4)};
}

function makeSweep(rate, seconds, levelDb, band) {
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

function recoverImpulse(recorded, sweep, rate, lead, band) {
  let peak = 0;
  for (const sample of recorded) peak = Math.max(peak, Math.abs(sample));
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
  fft(signalReal, signalImag);

  const before = Math.round(rate * 0.04);
  const after = Math.round(rate * 0.65);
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
  const samples = new Float64Array(before + after);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = signalReal[(size + arrival + i - before) % size] / size;
  }
  return {samples, rate, reference: before, band, live: true};
}

export { readWav, fft, spectrum, magnitudeAt, phaseAt, makeWave, sweepBand, makeSweep, recoverImpulse };
export const PROTOTYPE_SHA256 = "eaa54057c857fdff92c66df02932ba40246a949d03b34132b8d4af92371ae2bf";
