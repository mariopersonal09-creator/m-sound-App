import { MAX_CANAL, MAX_ELEMENTOS, MAX_ENTRADAS, MAX_SALIDAS, listaCanales, tipos, type Plano, type Tipo } from "./stage-plot-modelo.ts";

export const LIMITE_FICHA = 32768;
export interface FichaMusico {
  formato: "msound-ficha-musico";
  version: 1;
  musico: string;
  instrumento: Tipo;
  referencia: string;
  microfono: string;
  monitor: "ninguno" | "cuna" | "inear";
  canales: { canal: number; senal: string }[];
}
export const instrumentosFicha = (Object.keys(tipos) as Tipo[]).filter(t => tipos[t].grupo === "backline" || t === "voz");

function objeto(v: unknown, claves: string[]): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).length !== claves.length || !claves.every(k => Object.hasOwn(v, k)))
    throw new Error("La estructura de la ficha es inválida.");
  return v as Record<string, unknown>;
}
function cadena(v: unknown, requerido = false) {
  if (typeof v !== "string" || v.length > 70 || /[\x00-\x1f\x7f]/.test(v) || (requerido && !v.trim())) throw new Error("Nombre o señal inválidos (máximo 70 caracteres).");
  return v.trim();
}
export function leerFicha(texto: string): FichaMusico {
  if (new TextEncoder().encode(texto).length > LIMITE_FICHA) throw new Error("La ficha supera 32 KiB.");
  const f = objeto(JSON.parse(texto), ["formato","version","musico","instrumento","referencia","microfono","monitor","canales"]);
  if (f.formato !== "msound-ficha-musico" || f.version !== 1) throw new Error("Formato o versión de ficha desconocidos.");
  const instrumento = instrumentosFicha.find(t => t === f.instrumento);
  if (!instrumento || (f.monitor !== "ninguno" && f.monitor !== "cuna" && f.monitor !== "inear")) throw new Error("Instrumento o monitor desconocido.");
  if (!Array.isArray(f.canales) || f.canales.length > MAX_ENTRADAS) throw new Error("Cantidad de entradas inválida.");
  const usados = new Set<number>();
  const canales = f.canales.map(v => {
    const c = objeto(v, ["canal", "senal"]);
    if (typeof c.canal !== "number" || !Number.isInteger(c.canal) || c.canal < 1 || c.canal > MAX_CANAL || usados.has(c.canal)) throw new Error("Canal fuera de rango o repetido en la ficha.");
    usados.add(c.canal);
    return {canal:c.canal, senal:cadena(c.senal,true)};
  });
  return { formato:"msound-ficha-musico", version:1, musico:cadena(f.musico,true), instrumento, referencia:cadena(f.referencia), microfono:cadena(f.microfono), monitor:f.monitor, canales };
}
/** Señales cantadas o habladas: van a un micrófono de voz, no al instrumento del músico. */
const senalDeVoz = /(?<![\p{L}\p{N}])(voz|voces|vocal(es)?|coros?|cantante|canto|vox|vocals?|vocalista|backing)(?![\p{L}])/iu;
export const esSenalDeVoz = (senal: string) => senalDeVoz.test(senal);

export function proponerFicha(f: FichaMusico, plano: Plano) {
  const monitor = f.monitor === "cuna" ? "monitor" : f.monitor === "inear" ? "inEar" : undefined;
  // Cada voz lleva su propio micrófono, salvo que la ficha ya sea de voz.
  const aparte = (senal: string) => f.instrumento !== "voz" && esSenalDeVoz(senal);
  const voces = f.canales.filter(c => aparte(c.senal)).length;
  if (plano.elementos.length + voces + (monitor ? 2 : 1) > MAX_ELEMENTOS || (monitor && (plano.salidas?.length ?? 0) >= MAX_SALIDAS))
    throw new Error("La ficha supera la capacidad de equipos o mezclas del plano.");
  const ocupados = new Set(listaCanales(plano).map(c => c.entrada.canal));
  const reservados = new Set([...ocupados,...plano.canalesVacios ?? [],...f.canales.map(c => c.canal)]);
  let libre = 1;
  const entradas = f.canales.map(c => {
    if (!ocupados.has(c.canal)) return { ...c, solicitado:c.canal, voz:aparte(c.senal) };
    while (reservados.has(libre)) libre++;
    if (libre > MAX_CANAL) throw new Error("No quedan canales libres.");
    return {canal:libre++, senal:c.senal, solicitado:c.canal, voz:aparte(c.senal)};
  });
  return { monitor, entradas, mezcla:monitor ? (plano.salidas?.length ?? 0) + 1 : undefined } as const;
}
