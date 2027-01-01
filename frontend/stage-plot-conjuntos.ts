import { alturaParalInicial, arregloDeModelo, fichaComercial, medidasDBR12, medidasDeFabricante } from "./stage-plot-marcas.ts";
import { aplicarArreglo, arregloInicial, type MontajeArreglo } from "./stage-plot-line-array.ts";
import { MAX_CANAL, MAX_ELEMENTOS, elementoNuevo, planoNuevo, tipos, type Apariencia, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

/** Una pieza de un conjunto, relativa a su ancla: dx a la derecha vista desde el público, dy hacia el fondo. */
export interface PiezaConjunto {
  tipo: Tipo;
  dx: number;
  dy: number;
  giro?: number;
  z?: number;
  etiqueta?: string;
  modelo?: string;
  musico?: boolean;
  /** Solo donde el músico puede tocar de las dos formas. */
  postura?: "pie" | "sentado";
  /** Camisa y pantalón del músico, solo en piezas que lo muestran. */
  ropa?: Ropa;
  /** Rostro, cabello y corte: cada músico de un escenario es una persona distinta. */
  persona?: Apariencia;
  /** Señales que entran a la consola; cada una toma el siguiente canal libre. */
  senales?: string[];
}

type Ropa = readonly [camisa: string, pantalon: string];
/** Un color por músico. Todos contrastan al menos 2 a 1 con el fondo y la tarima del visor, y se apartan del color de su instrumento. */
export const ropa = {
  crema: ["#d3c6a6", "#8597ad"], arena: ["#ada189", "#8395ad"], salvia: ["#9ea98a", "#aa9b7e"], celeste: ["#86a5ba", "#aa9b7e"],
  blanco: ["#e6e2d8", "#969ea9"], guayaba: ["#e6e2d8", "#aa9b7e"], lila: ["#a894b6", "#959da7"], turquesa: ["#7faea6", "#b8aa8c"],
  coral: ["#bb7a66", "#959da7"], rosa: ["#a98a8c", "#8395ad"], ladrillo: ["#a65a4c", "#959da7"], cielo: ["#b3c1ca", "#929cab"], marfil: ["#e4dcc8", "#8395ad"],
  indigo: ["#5f78a8", "#ece4d0"], aguamarina: ["#a9d3cb", "#b8aa8c"], olivo: ["#9ea98a", "#c4b696"], malva: ["#a894b6", "#ece4d0"],
} as const satisfies Record<string, Ropa>;

export const personas = {
  cantante: { piel: "trigueña", cabello: "ondulado", colorCabello: "castaño", rostro: "cuadrado", barba: "barba corta", corte: "chaleco", zapatos: "#5b3a24" },
  cantanteVallenato: { piel: "trigueña", cabello: "corto", colorCabello: "negro", rostro: "cuadrado", ojos: "rasgados", gorro: "sombrero vueltiao", corte: "guayabera", zapatos: "#5b3a24" },
  cantante2: { silueta: "mujer", piel: "morena", cabello: "rizos definidos", colorCabello: "castaño", rostro: "ovalado", labios: "gruesos", nariz: "fina", prenda: "vestido", tela: "flores", zapatos: "#efe9dc" },
  guitarrista: { piel: "clara", cabello: "largo", colorCabello: "castaño claro", rostro: "fino", nariz: "aguileña", labios: "finos", barba: "barba corta", corte: "chaqueta", zapatos: "#e6e3dc" },
  bajista: { piel: "oscura", cabello: "afro", colorCabello: "negro", rostro: "redondo", nariz: "ancha", labios: "gruesos", corte: "camisa", tela: "cuadros", zapatos: "#9a6a3a" },
  tecladista: { silueta: "mujer", piel: "clara", cabello: "cola alta", colorCabello: "rojizo", rostro: "fino", nariz: "respingada", gafas: true, corte: "camisa", tela: "flores", zapatos: "#e6e3dc" },
  baterista: { piel: "media", cabello: "rapado", colorCabello: "castaño", rostro: "cuadrado", nariz: "ancha", ojos: "caídos", barba: "candado", corte: "camiseta", tela: "rayas", zapatos: "#8e1f24" },
  conguero: { piel: "oscura", cabello: "trenzas", colorCabello: "negro", rostro: "ovalado", nariz: "ancha", labios: "gruesos", corte: "guayabera", zapatos: "#5b3a24" },
  timbalero: { piel: "morena", cabello: "corto", colorCabello: "negro", rostro: "redondo", gorro: "boina", barba: "bigote", corte: "camisa", zapatos: "#5b3a24" },
  bongosero: { piel: "trigueña", cabello: "rizado", colorCabello: "castaño", rostro: "fino", corte: "camiseta", tela: "rayas", zapatos: "#e6e3dc" },
  trompetista: { piel: "clara", cabello: "corto", colorCabello: "canoso", rostro: "cuadrado", ojos: "caídos", labios: "finos", barba: "barba corta", corte: "chaleco", zapatos: "#5b3a24" },
  trombonista: { piel: "morena", cabello: "sin cabello", colorCabello: "negro", rostro: "cuadrado", labios: "gruesos", gafas: true, barba: "candado", corte: "elegante", zapatos: "#5b3a24" },
  saxofonista: { piel: "morena", cabello: "corto", colorCabello: "negro", gorro: "sombrero de ala", rostro: "cuadrado", barba: "candado", corte: "chaleco", zapatos: "#5b3a24" },
  violinista: { silueta: "mujer", piel: "trigueña", cabello: "largo", colorCabello: "castaño", rostro: "ovalado", nariz: "fina", corte: "elegante", zapatos: "#5b3a24" },
  violinista2: { piel: "clara", cabello: "ondulado", colorCabello: "castaño claro", rostro: "fino", ojos: "caídos", gafas: true, corte: "chaleco", zapatos: "#9a6a3a" },
  violista: { silueta: "mujer", piel: "oscura", cabello: "rizos definidos", colorCabello: "negro", rostro: "redondo", labios: "gruesos", corte: "camisa", zapatos: "#e6e3dc" },
  violonchelista: { piel: "morena", cabello: "corto", colorCabello: "canoso", rostro: "cuadrado", nariz: "aguileña", barba: "barba corta", corte: "camisa", zapatos: "#5b3a24" },
  acordeonero: { piel: "trigueña", cabello: "corto", colorCabello: "canoso", gorro: "sombrero vueltiao", rostro: "redondo", barba: "bigote", corte: "guayabera", zapatos: "#9a6a3a" },
  cajero: { piel: "oscura", cabello: "rapado", colorCabello: "negro", rostro: "ovalado", labios: "gruesos", corte: "guayabera", tela: "flores", zapatos: "#e6e3dc" },
  pianistaJazz: { piel: "clara", cabello: "ondulado", colorCabello: "canoso", rostro: "fino", nariz: "aguileña", gafas: true, corte: "chaleco", zapatos: "#5b3a24" },
  contrabajista: { piel: "oscura", cabello: "corto", colorCabello: "negro", rostro: "ovalado", labios: "gruesos", nariz: "ancha", gorro: "boina", barba: "candado", corte: "camisa", zapatos: "#5b3a24" },
  bateristaJazz: { piel: "trigueña", cabello: "corto", colorCabello: "castaño", rostro: "cuadrado", barba: "barba corta", corte: "camisa", zapatos: "#5b3a24" },
  cantanteJazz: { silueta: "mujer", piel: "morena", cabello: "recogido", colorCabello: "negro", rostro: "ovalado", labios: "gruesos", nariz: "fina", corte: "elegante", prenda: "vestido", zapatos: "#efe9dc" },
  guacharaquero: { piel: "morena", cabello: "ondulado", colorCabello: "negro", rostro: "fino", nariz: "aguileña", corte: "camisa", tela: "rayas", zapatos: "#5b3a24" },
} as const satisfies Record<string, Apariencia>;

export interface Conjunto {
  id: string;
  nombre: string;
  descripcion: string;
  piezas: PiezaConjunto[];
}

// Convenciones: el músico mira al público (−Y); el monitor de piso va delante, girado 180° hacia el músico;
// el amplificador va detrás y su micrófono entre los dos, apuntando al parlante.
const monitor = (dx = 0, dy = -0.85, etiqueta?: string): PiezaConjunto => ({ tipo: "monitor", dx, dy, giro: 180, ...(etiqueta ? { etiqueta } : {}) });

export const conjuntos: Conjunto[] = [
  { id: "cantante", nombre: "Cantante", descripcion: "Micrófono de voz con base y monitor de piso.", piezas: [
    { tipo: "voz", dx: 0, dy: 0, etiqueta: "Voz", modelo: "Shure SM58", persona: personas.cantante, ropa: ropa.blanco, senales: ["Voz"] },
    monitor(0, -0.75, "Monitor voz"),
  ] },
  { id: "guitarrista", nombre: "Guitarrista", descripcion: "Guitarra con músico, amplificador con su micrófono y monitor.", piezas: [
    { tipo: "guitarra", dx: 0, dy: 0, musico: true, persona: personas.guitarrista, ropa: ropa.arena, etiqueta: "Guitarra", modelo: "Yamaha Pacifica PAC112V" },
    { tipo: "ampliGuitarra", dx: 0.1, dy: 1.05, etiqueta: "Amplificador de guitarra" },
    { tipo: "micInstrumento", dx: 0.1, dy: 0.62, giro: 180, etiqueta: "Mic. amplificador", modelo: "Sennheiser e 609 silver", senales: ["Guitarra"] },
    monitor(0, -0.85, "Monitor guitarra"),
  ] },
  { id: "bajista", nombre: "Bajista", descripcion: "Bajo con músico, cabezote sobre gabinete, caja DI y monitor.", piezas: [
    { tipo: "bajo", dx: 0, dy: 0, musico: true, persona: personas.bajista, ropa: ropa.salvia, etiqueta: "Bajo", modelo: "Yamaha TRBX304" },
    { tipo: "gabineteBajo", dx: 0, dy: 1.05, etiqueta: "Gabinete de bajo" },
    { tipo: "cabezoteBajo", dx: 0, dy: 1.05, z: 1.22, etiqueta: "Cabezote de bajo" },
    { tipo: "di", dx: 0.45, dy: 0.6, etiqueta: "DI bajo", senales: ["Bajo DI"] },
    monitor(0, -0.85, "Monitor bajo"),
  ] },
  { id: "tecladista", nombre: "Tecladista", descripcion: "Teclado con músico, pedal sustain, DI estéreo y monitor.", piezas: [
    { tipo: "teclado", dx: 0, dy: 0, musico: true, persona: personas.tecladista, ropa: ropa.lila, etiqueta: "Teclado" },
    { tipo: "pedalSustain", dx: 0.15, dy: 0.15, etiqueta: "Pedal sustain" },
    { tipo: "di", dx: -0.85, dy: 0.25, etiqueta: "DI teclado", senales: ["Teclado L", "Teclado R"] },
    monitor(0, -0.95, "Monitor teclado"),
  ] },
  { id: "pianista", nombre: "Pianista sentado", descripcion: "Piano digital con músico en banqueta, DI estéreo y monitor.", piezas: [
    { tipo: "teclado", dx: 0, dy: 0, musico: true, postura: "sentado", persona: personas.pianistaJazz, ropa: ropa.blanco, etiqueta: "Piano digital" },
    { tipo: "di", dx: -0.85, dy: 0.25, etiqueta: "DI piano", senales: ["Piano L", "Piano R"] },
    monitor(0, -0.95, "Monitor piano"),
  ] },
  { id: "contrabajista", nombre: "Contrabajista", descripcion: "Contrabajo con músico, micrófono, amplificación, caja DI y monitor.", piezas: [
    { tipo: "contrabajo", dx: 0, dy: 0, musico: true, persona: personas.contrabajista, ropa: ropa.crema, etiqueta: "Contrabajo" },
    { tipo: "gabineteBajo", dx: 0, dy: 0.95, etiqueta: "Gabinete de contrabajo" },
    { tipo: "cabezoteBajo", dx: 0, dy: 0.95, z: 1.22, etiqueta: "Cabezote de contrabajo" },
    { tipo: "di", dx: 0.55, dy: 0.45, etiqueta: "DI contrabajo", senales: ["Contrabajo DI"] },
    { tipo: "micInstrumento", dx: -0.10, dy: -0.75, etiqueta: "Mic. contrabajo", modelo: "Shure SM57", senales: ["Contrabajo mic."] },
    monitor(0.75, -0.85, "Monitor contrabajo"),
  ] },
  { id: "baterista", nombre: "Batería con micrófonos", descripcion: "Batería con músico sobre alfombra, micrófonos de bombo, redoblante y aéreos, y monitor.", piezas: [
    { tipo: "alfombra", dx: 0, dy: 0, etiqueta: "Alfombra de batería" },
    { tipo: "bateria", dx: 0, dy: 0, musico: true, persona: personas.baterista, ropa: ropa.rosa, etiqueta: "Batería" },
    { tipo: "micJirafaCorta", dx: 0.02, dy: -1.02, giro: 180, etiqueta: "Mic. bombo", modelo: "AKG D112 MkII", senales: ["Bombo"] },
    { tipo: "micInstrumento", dx: 0.55, dy: 0.19, giro: 295, etiqueta: "Mic. redoblante", modelo: "Shure SM57", senales: ["Redoblante"] },
    { tipo: "micAereo", dx: -0.75, dy: 0.35, giro: 30, etiqueta: "Aéreo izq.", modelo: "Shure SM81", senales: ["Aéreo L"] },
    { tipo: "micAereo", dx: 0.8, dy: 0.4, giro: -30, etiqueta: "Aéreo der.", modelo: "Shure SM81", senales: ["Aéreo R"] },
    { ...monitor(1.37, 0.2, "Monitor batería"), giro: 215 },
  ] },
  { id: "percusion-latina", nombre: "Percusión latina", descripcion: "Congas con músico, timbales y bongó con sus micrófonos y monitor.", piezas: [
    { tipo: "congas", dx: 0, dy: 0, musico: true, persona: personas.conguero, ropa: ropa.crema, etiqueta: "Congas" },
    { tipo: "micInstrumento", dx: 0, dy: -0.75, giro: 0, etiqueta: "Mic. congas", modelo: "Shure SM57", senales: ["Congas"] },
    { tipo: "timbales", dx: 1.35, dy: 0.1, musico: true, persona: personas.timbalero, ropa: ropa.ladrillo, etiqueta: "Timbales" },
    { tipo: "micInstrumento", dx: 1.35, dy: -0.65, etiqueta: "Mic. timbales", modelo: "Shure SM57", senales: ["Timbales"] },
    { tipo: "bongo", dx: -1.1, dy: 0.1, musico: true, persona: personas.bongosero, ropa: ropa.celeste, etiqueta: "Bongó" },
    { tipo: "micInstrumento", dx: -1.1, dy: -0.55, etiqueta: "Mic. bongó", modelo: "Shure SM57", senales: ["Bongó"] },
    monitor(0, -1.45, "Monitor percusión"),
  ] },
  { id: "saxofonista", nombre: "Saxofonista", descripcion: "Saxofonista con micrófono de pinza y monitor.", piezas: [
    { tipo: "saxofonista", dx: 0, dy: 0, persona: personas.saxofonista, ropa: ropa.cielo, etiqueta: "Saxofonista" },
    // Pinza en el borde trasero de la campana del saxo alto; el cuello de ganso queda sobre la boca.
    { tipo: "micPinza", dx: -0.20, dy: -0.36, z: 1.334, etiqueta: "Mic. saxo", modelo: "Shure BETA 98H/C", senales: ["Saxofón"] },
    monitor(0, -0.95, "Monitor saxo"),
  ] },
  { id: "vientos", nombre: "Trompeta y trombón", descripcion: "Trompeta y trombón con músico o atril, micrófonos y monitor compartido.", piezas: [
    { tipo: "trompeta", dx: 0.55, dy: 0, musico: true, persona: personas.trompetista, ropa: ropa.cielo, etiqueta: "Trompeta", modelo: "Yamaha YTR-2330" },
    { tipo: "micInstrumento", dx: 0.55, dy: -0.75, etiqueta: "Mic. trompeta", modelo: "Shure SM57", senales: ["Trompeta"] },
    { tipo: "trombon", dx: -0.55, dy: 0, musico: true, persona: personas.trombonista, ropa: ropa.indigo, etiqueta: "Trombón" },
    { tipo: "micInstrumento", dx: -0.55, dy: -0.75, etiqueta: "Mic. trombón", modelo: "Shure SM57", senales: ["Trombón"] },
    monitor(0, -1.4, "Monitor vientos"),
  ] },
  { id: "cuarteto-cuerdas", nombre: "Cuarteto de cuerdas", descripcion: "Dos violines, viola y violonchelo en semicírculo, con un micrófono para cada uno y monitor compartido.", piezas: [
    { tipo: "violin", dx: -1.45, dy: -0.35, giro: 42, musico: true, persona: personas.violinista, ropa: ropa.celeste, etiqueta: "Violín 1" },
    { tipo: "micInstrumento", dx: -0.85, dy: -1.02, giro: 222, etiqueta: "Mic. violín 1", senales: ["Violín 1"] },
    { tipo: "violin", dx: -0.55, dy: 0.45, giro: 15, musico: true, persona: personas.violinista2, ropa: ropa.marfil, etiqueta: "Violín 2" },
    { tipo: "micInstrumento", dx: -0.32, dy: -0.42, giro: 195, etiqueta: "Mic. violín 2", senales: ["Violín 2"] },
    { tipo: "viola", dx: 0.55, dy: 0.45, giro: -15, musico: true, persona: personas.violista, ropa: ropa.lila, etiqueta: "Viola" },
    { tipo: "micInstrumento", dx: 0.32, dy: -0.42, giro: 165, etiqueta: "Mic. viola", senales: ["Viola"] },
    { tipo: "violonchelo", dx: 1.5, dy: -0.25, giro: -38, musico: true, persona: personas.violonchelista, ropa: ropa.olivo, etiqueta: "Violonchelo" },
    { tipo: "micInstrumento", dx: 0.86, dy: -1.07, giro: 142, etiqueta: "Mic. violonchelo", senales: ["Violonchelo"] },
    monitor(0, -1.45, "Monitor cuarteto"),
  ] },
  { id: "acordeonero", nombre: "Acordeonero", descripcion: "Acordeón con músico que canta: micrófono de voz y monitor.", piezas: [
    { tipo: "acordeon", dx: 0, dy: 0, musico: true, persona: personas.acordeonero, ropa: ropa.celeste, etiqueta: "Acordeón", modelo: "HOHNER Corona III", senales: ["Acordeón"] },
    { tipo: "voz", dx: 0, dy: -0.62, etiqueta: "Voz acordeonero", modelo: "Shure SM58", musico: false, senales: ["Voz acordeonero"] },
    monitor(0, -1.15, "Monitor acordeón"),
  ] },
  { id: "caja-guacharaca", nombre: "Caja y guacharaca", descripcion: "Caja vallenata y guacharaca con sus micrófonos y monitor.", piezas: [
    { tipo: "cajaVallenata", dx: -0.45, dy: 0, musico: true, persona: personas.cajero, ropa: ropa.coral, etiqueta: "Caja vallenata" },
    { tipo: "micJirafaCorta", dx: -0.45, dy: -0.5, etiqueta: "Mic. caja", modelo: "Shure BETA 52A", senales: ["Caja vallenata"] },
    { tipo: "guacharaca", dx: 0.5, dy: 0, musico: true, persona: personas.guacharaquero, ropa: ropa.aguamarina, etiqueta: "Guacharaca" },
    { tipo: "micInstrumento", dx: 0.5, dy: -0.7, etiqueta: "Mic. guacharaca", modelo: "Shure SM57", senales: ["Guacharaca"] },
    monitor(0, -1.35, "Monitor caja y guacharaca"),
  ] },
];

export const conjuntoPorId = (id: string) => conjuntos.find(c => c.id === id);

const girar = (dx: number, dy: number, grados: number): [number, number] => {
  const a = grados * Math.PI / 180;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
};

function canalesLibres(plano: Plano) {
  const usados = new Set([...plano.elementos.flatMap(e => e.entradas.map(entrada => entrada.canal)), ...plano.canalesVacios ?? []]);
  let siguiente = 1;
  return () => {
    while (usados.has(siguiente) && siguiente <= MAX_CANAL) siguiente++;
    if (siguiente > MAX_CANAL) return undefined;
    usados.add(siguiente);
    return siguiente;
  };
}

export function nombreDeGrupoLibre(plano: Plano, base: string) {
  const usados = new Set(plano.elementos.map(e => e.grupo).filter(Boolean));
  if (!usados.has(base)) return base;
  let n = 2;
  while (usados.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

/**
 * Crea los elementos de un conjunto con su ancla en (x, y) y un giro de todo el conjunto.
 * Quedan en un mismo grupo (se mueven juntos), dentro del escenario y con canales libres del plano.
 */
export function crearConjunto(conjunto: Conjunto, plano: Plano, x: number, y: number, giro = 0): Elemento[] {
  const grupo = nombreDeGrupoLibre(plano, conjunto.nombre);
  const canal = canalesLibres(plano);
  const margen = 0.15;
  const dentro = (v: number, max: number) => Math.min(max - margen, Math.max(margen, v));
  // Corre el ancla para que el conjunto completo quepa, sin deformarlo.
  const offsets = conjunto.piezas.map(p => girar(p.dx, p.dy, giro));
  const ajustar = (v: number, eje: 0 | 1, max: number) => {
    const lo = Math.min(...offsets.map(o => o[eje])), hi = Math.max(...offsets.map(o => o[eje]));
    if (hi - lo > max - 2 * (margen + 0.2)) return v;
    return Math.min(max - margen - 0.2 - hi, Math.max(margen + 0.2 - lo, v));
  };
  x = ajustar(x, 0, plano.ancho);
  y = ajustar(y, 1, plano.fondo);
  return conjunto.piezas.map((p, i) => {
    const [ox, oy] = offsets[i];
    const e = elementoNuevo(p.tipo, +dentro(x + ox, plano.ancho).toFixed(3), +dentro(y + oy, plano.fondo).toFixed(3));
    e.giro = ((((p.giro ?? 0) + giro) % 360) + 540) % 360 - 180;
    if (p.z !== undefined) e.z = p.z;
    if (p.etiqueta) e.etiqueta = p.etiqueta;
    if (p.modelo) e.modeloComercial = p.modelo;
    if (p.musico !== undefined) e.musico = { visible: p.musico };
    if (p.ropa) e.musico = { ...(e.musico ?? { visible: true }), apariencia: { ...p.persona, camisa: p.ropa[0], pantalon: p.ropa[1] } };
    if (p.postura && e.musico) e.musico.postura = p.postura;
    e.grupo = grupo;
    for (const senal of p.senales ?? []) {
      const numero = canal();
      if (numero !== undefined) e.entradas.push({ canal: numero, senal });
    }
    return e;
  });
}

/** Instrumentos cuyo micrófono o DI ya está definido en un conjunto: [conjunto, etiquetas de sus piezas con señal]. */
const captacion: Partial<Record<Tipo, [conjunto: string, piezas: string[]]>> = {
  guitarra: ["guitarrista", ["Mic. amplificador"]], bajo: ["bajista", ["DI bajo"]], teclado: ["tecladista", ["DI teclado"]],
  contrabajo: ["contrabajista", ["DI contrabajo", "Mic. contrabajo"]],
  bateria: ["baterista", ["Mic. bombo", "Mic. redoblante", "Aéreo izq.", "Aéreo der."]],
  congas: ["percusion-latina", ["Mic. congas"]], timbales: ["percusion-latina", ["Mic. timbales"]], bongo: ["percusion-latina", ["Mic. bongó"]],
  saxofonista: ["saxofonista", ["Mic. saxo"]], trompeta: ["vientos", ["Mic. trompeta"]], trombon: ["vientos", ["Mic. trombón"]],
  violin: ["cuarteto-cuerdas", ["Mic. violín 1"]], viola: ["cuarteto-cuerdas", ["Mic. viola"]], violonchelo: ["cuarteto-cuerdas", ["Mic. violonchelo"]],
  cajaVallenata: ["caja-guacharaca", ["Mic. caja"]], guacharaca: ["caja-guacharaca", ["Mic. guacharaca"]],
};
/** El resto de instrumentos: un micrófono delante. */
const conMicrofono: Tipo[] = ["percusion", "congasTres", "campana", "saxofon", "guitarraClasica", "clarinete", "flauta", "bombardino", "banjo", "cajon", "tamborAlegre",
  "djembe", "cortinilla", "toys", "bombo", "bomboAlto", "tom", "tomPiso", "redoblante", "redoblanteAlto", "timbalSolo", "platillo", "hiHat"];
const electronicos: Tipo[] = ["bateriaCompacta", "bateriaMalla", "pad"];

const esElectroacustica = (e: Elemento) => /electroac[uú]stic/i.test(`${e.etiqueta} ${fichaComercial(e.modeloComercial)?.uso ?? ""}`) || /\btaylor\b/i.test(e.etiqueta);

function piezasDeCaptacion(e: Elemento): PiezaConjunto[] {
  const propia = captacion[e.tipo];
  if (propia) {
    const piezas = conjuntoPorId(propia[0])!.piezas;
    // La pieza ancla es el instrumento de ese conjunto; los micrófonos se miden desde ella.
    const ancla = piezas.find(p => p.tipo === e.tipo)!;
    return piezas.filter(p => propia[1].includes(p.etiqueta ?? "")).map(p => ({ ...p, dx: p.dx - ancla.dx, dy: p.dy - ancla.dy }));
  }
  const nombre = tipos[e.tipo].nombre;
  // Vihuela y requinto van por caja directa, como los pide un rider.
  if (e.tipo === "vihuela" || e.tipo === "requinto") return [{ tipo: "di", dx: .6, dy: -.2, etiqueta: "DI " + nombre, senales: [nombre] }];
  // La electroacústica trae previo y salida de línea: va por caja directa. La acústica o clásica, con micrófono.
  if (e.tipo === "guitarraClasica" && esElectroacustica(e)) return [{ tipo: "di", dx: .6, dy: -.2, etiqueta: "DI guitarra electroacústica", senales: ["Guitarra electroacústica"] }];
  if (electronicos.includes(e.tipo)) return [{ tipo: "di", dx: -0.85, dy: 0.25, etiqueta: "DI " + nombre, senales: [nombre + " L", nombre + " R"] }];
  if (conMicrofono.includes(e.tipo)) return [{ tipo: "micInstrumento", dx: 0, dy: -0.7, etiqueta: "Mic. " + nombre, modelo: "Shure SM57", senales: [nombre] }];
  return [];
}

/** «Teclado 2 L» → nombre «Teclado», lado « L». */
const partesDeSenal = (senal: string) => {
  const [, nombre, lado = ""] = /^(.*?)(?: \d+)?( [LR])?$/.exec(senal)!;
  return { nombre, lado };
};

/** Como en un rider: lo que se repite va numerado, siguiendo lo que ya haya en el plano. */
function numerarSenales(nuevos: Elemento[], plano: Plano) {
  const contar = (elementos: Elemento[]) => {
    const total = new Map<string, number>();
    for (const e of elementos) for (const { senal = "" } of e.entradas) {
      const { nombre, lado } = partesDeSenal(senal);
      if (lado !== " R") total.set(nombre, (total.get(nombre) ?? 0) + 1);
    }
    return total;
  };
  const previas = contar(plano.elementos), ahora = contar(nuevos), puestas = new Map(previas);
  for (const e of nuevos) for (const entrada of e.entradas) {
    const { nombre, lado } = partesDeSenal(entrada.senal ?? "");
    if ((previas.get(nombre) ?? 0) + (ahora.get(nombre) ?? 0) < 2) continue;
    // El canal derecho lleva el mismo número que su izquierdo.
    const n = (puestas.get(nombre) ?? 0) + (lado === " R" ? 0 : 1);
    puestas.set(nombre, n);
    entrada.senal = `${nombre} ${n}${lado}`;
  }
}

/**
 * Completa unos equipos pedidos por su nombre como en el modo Simple: cada instrumento con su micrófono o DI
 * y cada entrada con el siguiente canal libre. No agrega monitores ni amplificadores, que se piden aparte.
 */
export function conMicrofonos(nuevos: Elemento[], plano: Plano): Elemento[] {
  const canal = canalesLibres(plano);
  const todos: Elemento[] = [];
  const entrada = (e: Elemento, senal: string) => {
    const numero = canal();
    if (numero !== undefined) e.entradas.push({ canal: numero, senal });
  };
  for (const e of nuevos) {
    todos.push(e);
    if (e.entradas.length) continue;
    if (tipos[e.tipo].grupo === "microfonia") { entrada(e, e.tipo === "voz" && e.etiqueta === tipos.voz.nombre ? "Voz" : e.etiqueta); continue; }
    if (e.tipo === "acordeon") { entrada(e, "Acordeón"); continue; }
    const piezas = piezasDeCaptacion(e);
    if (!piezas.length) continue;
    // Comparten grupo para moverse juntos.
    e.grupo ??= nombreDeGrupoLibre({ ...plano, elementos: [...plano.elementos, ...todos] }, e.etiqueta);
    for (const p of piezas) {
      const [ox, oy] = girar(p.dx, p.dy, e.giro);
      const dentro = (v: number, max: number) => +Math.min(max - 0.15, Math.max(0.15, v)).toFixed(3);
      const mic = elementoNuevo(p.tipo, dentro(e.x + ox, plano.ancho), dentro(e.y + oy, plano.fondo));
      mic.giro = ((((p.giro ?? 0) + e.giro) % 360) + 540) % 360 - 180;
      if (p.z !== undefined) mic.z = p.z;
      if (p.etiqueta) mic.etiqueta = p.etiqueta;
      if (p.modelo) mic.modeloComercial = p.modelo;
      mic.grupo = e.grupo;
      for (const senal of p.senales ?? []) entrada(mic, senal);
      todos.push(mic);
    }
  }
  if (plano.elementos.length + todos.length > MAX_ELEMENTOS)
    throw new Error(`Con sus micrófonos, el pedido tiene ${todos.length} elementos y quedan ${MAX_ELEMENTOS - plano.elementos.length} espacios en el plano.`);
  numerarSenales(todos, plano);
  return todos;
}

/** PA estéreo con subgraves en las esquinas del frente. */
function sistemaPA(plano: Plano, dbr12: boolean): Elemento[] {
  const piezas: Elemento[] = [];
  for (const [lado, x] of [["izq.", 0.45], ["der.", plano.ancho - 0.45]] as const) {
    const sub = elementoNuevo("sub", x, 0.45);
    sub.etiqueta = `Sub ${lado}`; sub.grupo = "Sistema de PA";
    const pa = elementoNuevo("pa", x, dbr12 ? 0.35 : 0.45);
    pa.etiqueta = `PA ${lado}`; pa.grupo = "Sistema de PA";
    if (dbr12) {
      Object.assign(pa, medidasDBR12, { modeloComercial: "Yamaha DBR12", alturaSoporte: alturaParalInicial });
      piezas.push(pa);
    } else {
      pa.z = sub.alto;
      piezas.push(sub, pa);
    }
  }
  return piezas;
}

/** Un sistema de PA completo: lo mismo a cada lado del frente de la tarima. */
export interface SistemaPA {
  id: string;
  nombre: string;
  descripcion: string;
  sub: string;
  /** Subgraves apilados por lado. */
  subs: number;
  caja: string;
  /** Sin este campo la caja es de punto y va sobre los subgraves. */
  arreglo?: { montaje: MontajeArreglo; cajas: number; borde?: number };
}

export const sistemasPA: SistemaPA[] = [
  { id: "dbr15-dxs18", nombre: "Compacto Yamaha", descripcion: "2 DBR15 sobre 2 subgraves DXS18.", sub: "Yamaha DXS18", subs: 1, caja: "Yamaha DBR15" },
  { id: "art745-8004", nombre: "Compacto RCF", descripcion: "2 ART 745-A MK5 sobre 2 SUB 8004-AS.", sub: "RCF SUB 8004-AS", subs: 1, caja: "RCF ART 745-A MK5" },
  { id: "vrx-apilado", nombre: "JBL VRX apilado", descripcion: "2 × 3 VRX932LAP apiladas sobre 2 VRX918SP.", sub: "JBL VRX918SP", subs: 1, caja: "JBL VRX932LAP", arreglo: { montaje: "apilado", cajas: 3 } },
  { id: "hdl6-volado", nombre: "Line array pequeño RCF", descripcion: "2 × 6 HDL 6-A voladas y 2 SUB 8004-AS.", sub: "RCF SUB 8004-AS", subs: 1, caja: "RCF HDL 6-A", arreglo: { montaje: "volado", cajas: 6, borde: 5 } },
  { id: "hdl20-volado", nombre: "Line array mediano RCF", descripcion: "2 × 8 HDL 20-A voladas y 4 SUB 8006-AS.", sub: "RCF SUB 8006-AS", subs: 2, caja: "RCF HDL 20-A", arreglo: { montaje: "volado", cajas: 8, borde: 7 } },
  { id: "kara-volado", nombre: "Line array L-Acoustics Kara II", descripcion: "2 × 9 Kara II voladas y 4 KS28.", sub: "L-Acoustics KS28", subs: 2, caja: "L-Acoustics Kara II", arreglo: { montaje: "volado", cajas: 9, borde: 7 } },
  { id: "k2-volado", nombre: "Gran formato L-Acoustics K2", descripcion: "2 × 12 K2 voladas y 6 KS28.", sub: "L-Acoustics KS28", subs: 3, caja: "L-Acoustics K2", arreglo: { montaje: "volado", cajas: 12, borde: 9 } },
];

/**
 * Crea el sistema a los dos lados del frente, en espejo y en un solo grupo. Va en el piso, junto a la tarima, cuando el espacio
 * de los dos lados alcanza; si no, en las esquinas del frente de la tarima.
 */
export function crearSistemaPA(sistema: SistemaPA, plano: Plano): Elemento[] {
  const sub = medidasDeFabricante[sistema.sub], caja = medidasDeFabricante[sistema.caja];
  const ancho = Math.max(sub.ancho, caja.ancho), separacion = 0.3;
  const afuera = Math.min(plano.ladoIzquierdo ?? 0, plano.ladoDerecho ?? 0) >= ancho + separacion;
  const y = Math.min(plano.fondo / 2, sub.fondo / 2 + 0.1), piso = afuera ? 0 - plano.alturaEscenario : 0;
  const grupo = nombreDeGrupoLibre(plano, sistema.nombre), tres = (n: number) => Math.round(n * 1000) / 1000;
  const x = tres(afuera ? -(separacion + ancho / 2) : Math.min(plano.ancho / 2, ancho / 2 + 0.1));
  const equipos = ([["izq.", x], ["der.", plano.ancho - x]] as const).flatMap(([lado, px]) => {
    const comun = { grupo };
    const subs = Array.from({ length: sistema.subs }, (_, i): Elemento => ({ ...elementoNuevo("sub", tres(px), tres(y)), ...sub, ...comun,
      z: tres(piso + i * sub.alto), modeloComercial: sistema.sub, rol: "subs", etiqueta: `Sub ${lado}${sistema.subs > 1 ? " " + (i + 1) : ""}` }));
    const cima = tres(piso + sistema.subs * sub.alto);
    const principal: Elemento = { ...elementoNuevo(sistema.arreglo ? "lineArray" : "pa", tres(px), tres(y)), ...comun, modeloComercial: sistema.caja, rol: "principal", etiqueta: `PA ${lado}` };
    if (sistema.arreglo) {
      principal.arreglo = arregloDeModelo(arregloInicial(sistema.arreglo.montaje, sistema.arreglo.cajas), sistema.caja);
      aplicarArreglo(principal);
      principal.z = sistema.arreglo.borde ? Math.max(cima, tres(sistema.arreglo.borde - principal.alto)) : cima;
    } else Object.assign(principal, caja, { z: cima });
    return [...subs, principal];
  });
  const [izquierda, derecha] = equipos.filter(e => e.arreglo);
  if (izquierda && derecha) Object.assign(izquierda, { parejaDe: derecha.id }), Object.assign(derecha, { parejaDe: izquierda.id });
  return equipos;
}

export interface Escenario {
  id: string;
  nombre: string;
  descripcion: string;
  ancho: number;
  fondo: number;
  altura: number;
  notas: string;
  ubicaciones: { conjunto: string; x: number; y: number; giro?: number; ropa?: Ropa; persona?: Apariencia }[];
  pa: "sub" | "dbr12";
}

export const escenarios: Escenario[] = [
  { id: "vallenato", nombre: "Conjunto vallenato", descripcion: "Acordeón y cantante al frente, caja, guacharaca y bajo. 6 × 4 m.",
    ancho: 6, fondo: 4, altura: 0.6, pa: "sub", notas: "Conjunto vallenato tradicional con bajo. El acordeonero canta.",
    ubicaciones: [
      { conjunto: "cantante", x: 2.65, y: 1.3, ropa: ropa.guayaba, persona: personas.cantanteVallenato },
      { conjunto: "acordeonero", x: 1.5, y: 1.9, giro: -10 },
      { conjunto: "caja-guacharaca", x: 3.6, y: 2.85 },
      { conjunto: "bajista", x: 5.1, y: 1.95, giro: 12 },
    ] },
  { id: "banda-5", nombre: "Banda de cinco", descripcion: "Batería al fondo, bajo, guitarra, teclado y voz al frente. 8 × 5 m.",
    ancho: 8, fondo: 5, altura: 0.65, pa: "sub", notas: "Formato de banda de rock o pop. Ajustar la batería a la tarima disponible.",
    ubicaciones: [
      { conjunto: "baterista", x: 4.25, y: 3.7 },
      { conjunto: "bajista", x: 6.25, y: 2.45, giro: 10 },
      { conjunto: "guitarrista", x: 2.35, y: 2.45, giro: -10 },
      { conjunto: "tecladista", x: 1.05, y: 4.15, giro: -15 },
      { conjunto: "cantante", x: 3.45, y: 1.35 },
    ] },
  { id: "quinteto-jazz", nombre: "Quinteto de jazz", descripcion: "Piano, contrabajo y batería atrás; voz y saxofón al frente. 8 × 5 m.",
    ancho: 8, fondo: 5, altura: 0.6, pa: "sub", notas: "Piano digital con DI estéreo. Confirmar si la sala ofrece piano acústico y si el contrabajista trae su amplificador.",
    ubicaciones: [
      { conjunto: "pianista", x: 1.35, y: 2.95, giro: -35 },
      { conjunto: "contrabajista", x: 3.75, y: 3.4 },
      { conjunto: "baterista", x: 6.2, y: 3.6, ropa: ropa.malva, persona: personas.bateristaJazz },
      { conjunto: "cantante", x: 2.75, y: 1.35, ropa: ropa.turquesa, persona: personas.cantanteJazz },
      { conjunto: "saxofonista", x: 4.75, y: 1.45, giro: 8, ropa: ropa.cielo, persona: { ...personas.saxofonista, corte: "camisa" } },
    ] },
  { id: "salsa", nombre: "Orquesta de salsa", descripcion: "Percusión al fondo, bajo y piano, vientos a la derecha y dos voces al frente. 10 × 6 m.",
    ancho: 10, fondo: 6, altura: 0.65, pa: "sub", notas: "Orquesta de salsa base. Sumar trompetas o trombones según la nómina.",
    ubicaciones: [
      { conjunto: "percusion-latina", x: 4.6, y: 4.55 },
      { conjunto: "bajista", x: 7.05, y: 4.45 },
      { conjunto: "tecladista", x: 1.8, y: 4.3, giro: -12 },
      // A 2,95 m las piernas del trombonista salen de la franja más iluminada de la tarima.
      { conjunto: "vientos", x: 8.35, y: 2.95, giro: -50 },
      { conjunto: "cantante", x: 4.05, y: 1.35 },
      { conjunto: "cantante", x: 5.3, y: 1.35, ropa: ropa.turquesa, persona: personas.cantante2 },
    ] },
  { id: "saxo-pista", nombre: "Saxofonista con pista", descripcion: "Saxofonista al centro con monitor y dos Yamaha DBR12 en paral. 4 × 3 m.",
    ancho: 4, fondo: 3, altura: 0.4, pa: "dbr12", notas: "Pista desde computador o celular por DI estéreo. Confirmar el punto de energía.",
    ubicaciones: [{ conjunto: "saxofonista", x: 2, y: 1.6 }] },
  { id: "camara", nombre: "Cuarteto de cuerdas", descripcion: "Dos violines, viola y violonchelo en semicírculo. 6 × 4 m.",
    ancho: 6, fondo: 4, altura: 0.4, pa: "dbr12", notas: "Formato de cámara. Confirmar atriles, sillas y si la sala necesita refuerzo.",
    ubicaciones: [{ conjunto: "cuarteto-cuerdas", x: 3, y: 2.3 }] },
  { id: "trio-acustico", nombre: "Trío acústico", descripcion: "Guitarra, voz y percusión menor en formato íntimo. 5 × 3 m.",
    ancho: 5, fondo: 3, altura: 0.4, pa: "dbr12", notas: "Formato acústico. La guitarra puede ir por DI en lugar de amplificador.",
    ubicaciones: [
      { conjunto: "guitarrista", x: 1.3, y: 1.75, giro: -12 },
      { conjunto: "cantante", x: 2.5, y: 1.2 },
      { conjunto: "caja-guacharaca", x: 3.8, y: 1.85, giro: 12 },
    ] },
];

export function planoDeEscenario(escenario: Escenario): Plano {
  const plano = planoNuevo();
  Object.assign(plano, { nombre: escenario.nombre, ancho: escenario.ancho, fondo: escenario.fondo,
    alturaEscenario: escenario.altura, notas: escenario.notas });
  for (const u of escenario.ubicaciones) {
    const conjunto = conjuntoPorId(u.conjunto);
    const piezas = conjunto && u.ropa ? conjunto.piezas.map(p => p.ropa ? { ...p, ropa: u.ropa, persona: u.persona ?? p.persona } : p) : conjunto?.piezas;
    if (conjunto && piezas) plano.elementos.push(...crearConjunto({ ...conjunto, piezas }, plano, u.x, u.y, u.giro ?? 0));
  }
  plano.elementos.push(...sistemaPA(plano, escenario.pa === "dbr12"));
  return plano;
}
