import { alturaParalInicial, arregloDeModelo, medidasDBR12, medidasDeFabricante } from "./stage-plot-marcas.ts";
import { aplicarArreglo, arregloInicial, type MontajeArreglo } from "./stage-plot-line-array.ts";
import { MAX_CANAL, elementoNuevo, planoNuevo, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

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
  /** Señales que entran a la consola; cada una toma el siguiente canal libre. */
  senales?: string[];
}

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
    { tipo: "voz", dx: 0, dy: 0, etiqueta: "Voz", modelo: "Shure SM58", senales: ["Voz"] },
    monitor(0, -0.75, "Monitor voz"),
  ] },
  { id: "guitarrista", nombre: "Guitarrista", descripcion: "Guitarra con músico, amplificador con su micrófono y monitor.", piezas: [
    { tipo: "guitarra", dx: 0, dy: 0, musico: true, etiqueta: "Guitarra", modelo: "Yamaha Pacifica PAC112V" },
    { tipo: "ampliGuitarra", dx: 0.1, dy: 1.05, etiqueta: "Amplificador de guitarra" },
    { tipo: "micInstrumento", dx: 0.1, dy: 0.62, giro: 180, etiqueta: "Mic. amplificador", modelo: "Sennheiser e 609 silver", senales: ["Guitarra"] },
    monitor(0, -0.85, "Monitor guitarra"),
  ] },
  { id: "bajista", nombre: "Bajista", descripcion: "Bajo con músico, cabezote sobre gabinete, caja DI y monitor.", piezas: [
    { tipo: "bajo", dx: 0, dy: 0, musico: true, etiqueta: "Bajo", modelo: "Yamaha TRBX304" },
    { tipo: "gabineteBajo", dx: 0, dy: 1.05, etiqueta: "Gabinete de bajo" },
    { tipo: "cabezoteBajo", dx: 0, dy: 1.05, z: 1.22, etiqueta: "Cabezote de bajo" },
    { tipo: "di", dx: 0.45, dy: 0.6, etiqueta: "DI bajo", senales: ["Bajo DI"] },
    monitor(0, -0.85, "Monitor bajo"),
  ] },
  { id: "tecladista", nombre: "Tecladista", descripcion: "Teclado con músico, pedal sustain, DI estéreo y monitor.", piezas: [
    { tipo: "teclado", dx: 0, dy: 0, musico: true, etiqueta: "Teclado" },
    { tipo: "pedalSustain", dx: 0.15, dy: 0.15, etiqueta: "Pedal sustain" },
    { tipo: "di", dx: -0.85, dy: 0.25, etiqueta: "DI teclado", senales: ["Teclado L", "Teclado R"] },
    monitor(0, -0.95, "Monitor teclado"),
  ] },
  { id: "baterista", nombre: "Batería con micrófonos", descripcion: "Batería con músico sobre alfombra, micrófonos de bombo, redoblante y aéreos, y monitor.", piezas: [
    { tipo: "alfombra", dx: 0, dy: 0, etiqueta: "Alfombra de batería" },
    { tipo: "bateria", dx: 0, dy: 0, musico: true, etiqueta: "Batería" },
    { tipo: "micJirafaCorta", dx: -0.05, dy: -0.95, etiqueta: "Mic. bombo", modelo: "AKG D112 MkII", senales: ["Bombo"] },
    { tipo: "micInstrumento", dx: -0.95, dy: -0.6, giro: 40, etiqueta: "Mic. redoblante", modelo: "Shure SM57", senales: ["Redoblante"] },
    { tipo: "micAereo", dx: -0.85, dy: 0.65, giro: -30, etiqueta: "Aéreo izq.", modelo: "Shure SM81", senales: ["Aéreo L"] },
    { tipo: "micAereo", dx: 1.05, dy: 0.8, giro: 30, etiqueta: "Aéreo der.", modelo: "Shure SM81", senales: ["Aéreo R"] },
    monitor(1.37, 0.2, "Monitor batería"),
  ] },
  { id: "percusion-latina", nombre: "Percusión latina", descripcion: "Congas con músico, timbales y bongó con sus micrófonos y monitor.", piezas: [
    { tipo: "congas", dx: 0, dy: 0, musico: true, etiqueta: "Congas" },
    { tipo: "micInstrumento", dx: 0, dy: -0.75, giro: 0, etiqueta: "Mic. congas", modelo: "Shure SM57", senales: ["Congas"] },
    { tipo: "timbales", dx: 1.35, dy: 0.1, etiqueta: "Timbales" },
    { tipo: "micInstrumento", dx: 1.35, dy: -0.65, etiqueta: "Mic. timbales", modelo: "Shure SM57", senales: ["Timbales"] },
    { tipo: "bongo", dx: -1.1, dy: 0.1, etiqueta: "Bongó" },
    { tipo: "micInstrumento", dx: -1.1, dy: -0.55, etiqueta: "Mic. bongó", modelo: "Shure SM57", senales: ["Bongó"] },
    monitor(0, -1.45, "Monitor percusión"),
  ] },
  { id: "saxofonista", nombre: "Saxofonista", descripcion: "Saxofonista con micrófono de pinza y monitor.", piezas: [
    { tipo: "saxofonista", dx: 0, dy: 0, etiqueta: "Saxofonista" },
    // Pinza en el borde trasero de la campana del saxo alto; el cuello de ganso queda sobre la boca.
    { tipo: "micPinza", dx: -0.20, dy: -0.36, z: 1.334, etiqueta: "Mic. saxo", modelo: "Shure BETA 98H/C", senales: ["Saxofón"] },
    monitor(0, -0.95, "Monitor saxo"),
  ] },
  { id: "vientos", nombre: "Trompeta y trombón", descripcion: "Trompeta y trombón con músico o atril, micrófonos y monitor compartido.", piezas: [
    { tipo: "trompeta", dx: -0.5, dy: 0, musico: true, etiqueta: "Trompeta", modelo: "Yamaha YTR-2330" },
    { tipo: "micInstrumento", dx: -0.5, dy: -0.75, etiqueta: "Mic. trompeta", modelo: "Shure SM57", senales: ["Trompeta"] },
    { tipo: "trombon", dx: 0.55, dy: 0, etiqueta: "Trombón" },
    { tipo: "micInstrumento", dx: 0.55, dy: -0.75, etiqueta: "Mic. trombón", modelo: "Shure SM57", senales: ["Trombón"] },
    monitor(0, -1.4, "Monitor vientos"),
  ] },
  { id: "acordeonero", nombre: "Acordeonero", descripcion: "Acordeón con músico que canta: micrófono de voz y monitor.", piezas: [
    { tipo: "acordeon", dx: 0, dy: 0, musico: true, etiqueta: "Acordeón", modelo: "HOHNER Corona III", senales: ["Acordeón"] },
    { tipo: "voz", dx: 0, dy: -0.62, etiqueta: "Voz acordeonero", modelo: "Shure SM58", musico: false, senales: ["Voz acordeonero"] },
    monitor(0, -1.15, "Monitor acordeón"),
  ] },
  { id: "caja-guacharaca", nombre: "Caja y guacharaca", descripcion: "Caja vallenata y guacharaca con sus micrófonos y monitor.", piezas: [
    { tipo: "cajaVallenata", dx: -0.45, dy: 0, etiqueta: "Caja vallenata" },
    { tipo: "micJirafaCorta", dx: -0.45, dy: -0.5, etiqueta: "Mic. caja", modelo: "Shure BETA 52A", senales: ["Caja vallenata"] },
    { tipo: "guacharaca", dx: 0.5, dy: 0, etiqueta: "Guacharaca" },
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
  const usados = new Set(plano.elementos.flatMap(e => e.entradas.map(entrada => entrada.canal)));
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
    e.grupo = grupo;
    for (const senal of p.senales ?? []) {
      const numero = canal();
      if (numero !== undefined) e.entradas.push({ canal: numero, senal });
    }
    return e;
  });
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
  return ([["izq.", x], ["der.", plano.ancho - x]] as const).flatMap(([lado, px]) => {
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
}

export interface Escenario {
  id: string;
  nombre: string;
  descripcion: string;
  ancho: number;
  fondo: number;
  altura: number;
  notas: string;
  ubicaciones: { conjunto: string; x: number; y: number; giro?: number }[];
  pa: "sub" | "dbr12";
}

export const escenarios: Escenario[] = [
  { id: "vallenato", nombre: "Conjunto vallenato", descripcion: "Acordeón al centro, cantante, caja, guacharaca y bajo. 6 × 4 m.",
    ancho: 6, fondo: 4, altura: 0.6, pa: "sub", notas: "Conjunto vallenato tradicional con bajo. Confirmar si el acordeonero canta.",
    ubicaciones: [
      { conjunto: "cantante", x: 3, y: 1.3 },
      { conjunto: "acordeonero", x: 1.75, y: 1.9, giro: -10 },
      { conjunto: "caja-guacharaca", x: 3.6, y: 2.85 },
      { conjunto: "bajista", x: 4.85, y: 1.95, giro: 12 },
    ] },
  { id: "banda-5", nombre: "Banda de cinco", descripcion: "Batería al fondo, bajo, guitarra, teclado y voz al frente. 8 × 5 m.",
    ancho: 8, fondo: 5, altura: 0.65, pa: "sub", notas: "Formato de banda de rock o pop. Ajustar la batería a la tarima disponible.",
    ubicaciones: [
      { conjunto: "baterista", x: 4, y: 3.7 },
      { conjunto: "bajista", x: 6.1, y: 2.45, giro: 10 },
      { conjunto: "guitarrista", x: 1.9, y: 2.45, giro: -10 },
      { conjunto: "tecladista", x: 1.05, y: 4.15, giro: -15 },
      { conjunto: "cantante", x: 4, y: 1.35 },
    ] },
  { id: "salsa", nombre: "Orquesta de salsa", descripcion: "Percusión al fondo, bajo y piano, vientos a la derecha y dos voces al frente. 10 × 6 m.",
    ancho: 10, fondo: 6, altura: 0.65, pa: "sub", notas: "Orquesta de salsa base. Sumar trompetas o trombones según la nómina.",
    ubicaciones: [
      { conjunto: "percusion-latina", x: 4.6, y: 4.55 },
      { conjunto: "bajista", x: 7.6, y: 4.35 },
      { conjunto: "tecladista", x: 1.8, y: 4.3, giro: -12 },
      { conjunto: "vientos", x: 7.9, y: 2.4, giro: 15 },
      { conjunto: "cantante", x: 3.8, y: 1.35 },
      { conjunto: "cantante", x: 5.6, y: 1.35 },
    ] },
  { id: "saxo-pista", nombre: "Saxofonista con pista", descripcion: "Saxofonista al centro con monitor y dos Yamaha DBR12 en paral. 4 × 3 m.",
    ancho: 4, fondo: 3, altura: 0.4, pa: "dbr12", notas: "Pista desde computador o celular por DI estéreo. Confirmar el punto de energía.",
    ubicaciones: [{ conjunto: "saxofonista", x: 2, y: 1.6 }] },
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
    if (conjunto) plano.elementos.push(...crearConjunto(conjunto, plano, u.x, u.y, u.giro ?? 0));
  }
  plano.elementos.push(...sistemaPA(plano, escenario.pa === "dbr12"));
  return plano;
}
