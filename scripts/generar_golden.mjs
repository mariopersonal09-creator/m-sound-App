// Genera los archivos patrón de tests/golden usando la copia de trabajo del prototipo.
//
// Uso (desde msound-app):
//   node scripts/extraer_prototipo.mjs   (si cambió el HTML)
//   node scripts/generar_golden.mjs
//
// Reproduce lo que hace el analizador cuando cargas el WAV con el selector de archivo,
// dejas referencia 0 y la ventana que propone por defecto (completa), y pulsas
// "Exportar CSV" sin rellenar ángulos ni distancia.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readPrototype } from "./extraer_prototipo.mjs";
import {
  readWav, spectrum, magnitudeAt, phaseAt, makeWave, PROTOTYPE_SHA256,
} from "./prototipo_extraido.mjs";

const GOLDEN = new URL("../tests/golden/", import.meta.url);
const WAV_NAME = "impulso_sintetico_48k.wav"; // No coincide con MSound_..._pico_t0-N.wav
const CSV_NAME = WAV_NAME.replace(/\.wav$/i, "") + "_respuesta.csv"; // como en el HTML

export const HEADER =
  "frequency_hz,real,imag,magnitude_db_uncalibrated,phase_deg,sample_rate_hz,time_zero_sample,window_start_sample,window_end_exclusive,horizontal_deg,vertical_deg,distance_m,source";

// --- 0. Comprobar que la copia de trabajo y la transcripción corresponden al HTML actual.
const { html, sha256 } = readPrototype();
if (sha256 !== PROTOTYPE_SHA256) {
  throw Error("El HTML cambió desde la última extracción. Ejecuta antes scripts/extraer_prototipo.mjs.");
}
// Las líneas del botón "Exportar CSV" (HTML, líneas 375-384) no están en una función con
// nombre; aquí se transcriben. Para no desviarnos, exigimos que el HTML siga teniendo
// exactamente estas líneas.
for (const line of [
  `const rows = ["${HEADER}"];`,
  "const lowBin = input.band ? Math.ceil(input.band.low / step) : 0;",
  "const highBin = input.band ? Math.floor(input.band.high / step) : size / 2;",
  'rows.push([i * step, real[i], imag[i], magnitudeAt(result,i), phaseAt(result,i), ...fixed].join(","));',
  'download(new Blob([rows.join("\\n") + "\\n"], {type:"text/csv"}),',
]) {
  if (!html.includes(line)) throw Error("El HTML ya no contiene la línea esperada del exportador:\n" + line);
}

// --- 1. WAV: el ejemplo sintético del botón "Probar señal sintética" (HTML, líneas 356-364),
//        escrito con makeWave (mono, float32, 48 kHz).
const synthetic = new Float64Array(4800);
synthetic[144] = 0.64;
synthetic[168] = 0.32;
synthetic[840] = -0.14;
const wavBytes = new Uint8Array(await makeWave({ samples: synthetic, rate: 48000 }).arrayBuffer());
writeFileSync(new URL(WAV_NAME, GOLDEN), wavBytes);

// --- 2. Lectura del WAV como lo hace el selector de archivo (readWav + load()).
const input = { ...readWav(wavBytes.buffer), name: WAV_NAME, demo: false };
// load(): rellena los campos de texto con toFixed(5); analyze() los lee como números.
const reference = Number(String(input.reference ?? 0));
const start = Number((-1000 * (input.reference ?? 0) / input.rate).toFixed(5));
const end = Number((1000 * (input.samples.length - (input.reference ?? 0)) / input.rate).toFixed(5));
const first = Math.round(reference + start * input.rate / 1000);
const stop = Math.round(reference + end * input.rate / 1000);
const result = spectrum(input.samples, input.rate, reference, first, stop);

// --- 3. CSV: transcripción del manejador de "Exportar CSV".
const { step, size, real, imag } = result;
const fields = ["", "", ""]; // horizontal, vertical y distancia vacíos
const fixed = [input.rate, result.reference, result.first, result.end, ...fields,
  input.demo ? "synthetic" : input.live ? "live_peak_reference" : "wav"];
const rows = [HEADER];
const lowBin = input.band ? Math.ceil(input.band.low / step) : 0;
const highBin = input.band ? Math.floor(input.band.high / step) : size / 2;
for (let i = lowBin; i <= highBin; i++) {
  rows.push([i * step, real[i], imag[i], magnitudeAt(result, i), phaseAt(result, i), ...fixed].join(","));
}
writeFileSync(new URL(CSV_NAME, GOLDEN), rows.join("\n") + "\n");

console.log(`WAV: ${wavBytes.length} bytes · CSV: ${rows.length - 1} filas (bins ${lowBin}–${highBin})`);
console.log(`Ventana: muestras ${first}–${stop} (exclusivo) · FFT de ${size} puntos · paso ${step} Hz`);
console.log(`Destino: ${fileURLToPath(GOLDEN)}`);
