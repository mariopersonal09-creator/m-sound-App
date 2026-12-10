// Extrae funciones del prototipo HTML SIN modificarlo y escribe una copia de trabajo
// ejecutable en Node: scripts/prototipo_extraido.mjs (+ sus tipos .d.mts).
//
// Uso (desde msound-app):  node scripts/extraer_prototipo.mjs
//
// Por qué un programa y no copiar a mano: así el texto de cada función es
// exactamente el del HTML, y la huella SHA-256 deja constancia de qué versión se usó.

import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

export const HTML_PATH = fileURLToPath(
  new URL("../../Documentos del proyecto/MSound_para_Claude/MSound_Analizador_de_Impulso.html", import.meta.url),
);
const OUT_JS = fileURLToPath(new URL("./prototipo_extraido.mjs", import.meta.url));
const OUT_DTS = fileURLToPath(new URL("./prototipo_extraido.d.mts", import.meta.url));

const NAMES = [
  "readWav", "fft", "spectrum", "magnitudeAt", "phaseAt", "makeWave",
  "sweepBand", "makeSweep", "recoverImpulse",
];

/** Devuelve el texto completo de `function name(...) { ... }` contando llaves
 *  y saltando el contenido de cadenas ("...", '...', `...`) y comentarios. */
export function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  if (start < 0) throw Error(`No encontré la función ${name} en el HTML.`);
  // Primero se cierran los paréntesis de los parámetros: pueden contener llaves
  // de desestructuración, como en magnitudeAt({real, imag}, i).
  let parens = 0;
  let bodyFrom = -1;
  for (let i = source.indexOf("(", start); i < source.length; i++) {
    if (source[i] === "(") parens++;
    if (source[i] === ")" && --parens === 0) { bodyFrom = i + 1; break; }
  }
  if (bodyFrom < 0) throw Error(`La función ${name} no cierra sus paréntesis.`);
  let depth = 0;
  let opened = false;
  for (let i = bodyFrom; i < source.length; i++) {
    const ch = source[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      // Salta la cadena completa respetando escapes.
      for (i++; i < source.length && source[i] !== ch; i++) if (source[i] === "\\") i++;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") { i = source.indexOf("\n", i); continue; }
    if (ch === "/" && source[i + 1] === "*") { i = source.indexOf("*/", i) + 1; continue; }
    if (ch === "{") { depth++; opened = true; }
    if (ch === "}") {
      depth--;
      if (opened && depth === 0) return source.slice(start, i + 1);
    }
  }
  throw Error(`La función ${name} no cierra sus llaves.`);
}

export function readPrototype() {
  const html = readFileSync(HTML_PATH, "utf8");
  const sha256 = createHash("sha256").update(readFileSync(HTML_PATH)).digest("hex");
  return { html, sha256 };
}

function main() {
  const { html, sha256 } = readPrototype();
  const bodies = NAMES.map(name => extractFunction(html, name));
  const js = [
    "// ARCHIVO GENERADO por scripts/extraer_prototipo.mjs. No lo edites a mano.",
    "// Origen: Documentos del proyecto/MSound_para_Claude/MSound_Analizador_de_Impulso.html",
    `// SHA-256 del HTML: ${sha256}`,
    "// Las funciones se copian literalmente; solo se añade la línea export al final.",
    '"use strict";',
    "",
    ...bodies.flatMap(body => [body, ""]),
    `export { ${NAMES.join(", ")} };`,
    `export const PROTOTYPE_SHA256 = "${sha256}";`,
    "",
  ].join("\n");
  writeFileSync(OUT_JS, js);

  const dts = `// ARCHIVO GENERADO por scripts/extraer_prototipo.mjs. Tipos de la copia de trabajo.
export interface ProtoSpectrum {
  real: Float64Array; imag: Float64Array; step: number; size: number;
  first: number; end: number; reference: number;
}
export function readWav(buffer: ArrayBuffer): { samples: Float64Array; rate: number };
export function fft(real: Float64Array, imag: Float64Array): void;
export function spectrum(samples: ArrayLike<number>, rate: number, reference: number, first: number, end: number): ProtoSpectrum;
export function magnitudeAt(s: { real: Float64Array; imag: Float64Array }, i: number): number;
export function phaseAt(s: { real: Float64Array; imag: Float64Array }, i: number): number;
export function makeWave(m: { samples: ArrayLike<number>; rate: number }): Blob;
export interface ProtoBand { low: number; high: number }
export function sweepBand(rate: number): ProtoBand;
export function makeSweep(rate: number, seconds: number, levelDb: number, band: ProtoBand): Float32Array;
export function recoverImpulse(recorded: ArrayLike<number>, sweep: ArrayLike<number>, rate: number, lead: number, band: ProtoBand):
  { samples: Float64Array; rate: number; reference: number; band: ProtoBand; live: true };
export const PROTOTYPE_SHA256: string;
`;
  writeFileSync(OUT_DTS, dts);
  console.log(`Extraídas ${NAMES.length} funciones. SHA-256 del HTML: ${sha256}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
