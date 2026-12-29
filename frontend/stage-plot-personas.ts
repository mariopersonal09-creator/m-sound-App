import { impreso, type Impreso } from "./stage-plot-gl-texturas.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import { acortarBrazos, definirCodos, type Cuerpo } from "./stage-plot-cuerpo.ts";

// Cuerpos, prendas y cabello modelados en Blender sobre la malla libre de MakeHuman (CC0).
// Los archivos viven en `personas/`; la versión portátil los trae dentro de la página.

export type Sexo = "hombre" | "mujer";
interface MallaMeta {
  n: number; s: number; t: number; v: number; hi: number; hp: number; sp: number; uv: number; tri: number;
  caja: number[]; tono?: number; ai?: number; ap?: number; tapa?: Record<string, number>; tapaN?: Record<string, number>;
}
interface Meta {
  sexo: Sexo; huesos: [string, number, Vector, Vector][]; mallas: Record<string, MallaMeta>;
  rasgos: Record<string, Record<string, [number, number, number]>>;
}
/** Una prenda, un peinado o una parte del cuerpo en reposo. */
export interface Parte {
  nombre: string;
  /** Posiciones sin repetir y sus huesos. */
  n: number; v: Float32Array; huesos: Uint8Array; pesos: Uint8Array;
  /** Vértices de dibujo: posición de origen y coordenada de textura. */
  s: number; origen: Uint16Array; uv: Uint16Array; tri: Uint16Array;
  /** Cuatro puntos del rostro que arrastran esta parte cuando cambian los rasgos. */
  ata?: Uint16Array; ataPeso?: Uint8Array;
  /** Matiz propio de cada punto (uñas, nudillos); 128 no cambia el color. */
  tono?: Uint8Array;
  tapa: Map<string, Uint16Array>;
  /** Malla que ya trae sus pliegues: no se subdivide. */
  fina?: boolean;
  /** Punto de la prenda de abajo sobre el que va cosido cada punto (solapas y bolsillos sobre el saco). */
  sobre?: Uint16Array;
  /** Los mismos triángulos con las coordenadas de su lámina de relieve (costuras y pliegues finos). */
  relieve?: { lamina: string; s: number; origen: Uint16Array; uv: Uint16Array; tri: Uint16Array };
}
export interface Rasgo { indices: Uint16Array; delta: Int16Array }
export interface Persona {
  sexo: Sexo; huesos: Meta["huesos"]; indice: Map<string, number>;
  partes: Map<string, Parte>; rasgos: Map<string, Map<string, Rasgo>>;
  /** Escala de la mano frente a la mano de referencia de cada postura. */
  mano?: number;
}

interface MetaTrompetista { mallas: Record<string, { n: number; t: number; v: number; tri: number; pesos?: number; huesos?: number; s?: number; sp?: number; uv?: number }>; puno?: [number, number] }
let delTrompetista: Map<string, Parte> | undefined;
/** Cuerpo del trompetista: modelo propio, ya con la postura de tocar; solo la cabeza se comparte con los demás. */
export const trompetista = () => delTrompetista;
let delViolinista: Map<string, Parte> | undefined;
/** Cuerpo del violinista: modelo propio con saco abierto; sus mangas se doblan hasta las manos. */
export const violinista = () => delViolinista;
/** Ancho de la tela con dibujo del trompetista, en metros. */
const PANO = 1.5;
export function leerTrompetista(meta: MetaTrompetista, datos: ArrayBuffer, clave = ""): Map<string, Parte> {
  return new Map(Object.entries(meta.mallas).map(([nombre, m]) => {
    const v = Float32Array.from(new Int16Array(datos, m.v, m.n * 3), x => x / 10000), tri = new Uint16Array(datos, m.tri, m.t * 3).slice();
    const relieve = m.sp === undefined || m.uv === undefined ? undefined : { lamina: `relieve_${clave}_${nombre}`, s: m.s!, origen: new Uint16Array(datos, m.sp, m.s), uv: new Uint16Array(datos, m.uv, m.s! * 2), tri: tri.slice() };
    if (relieve) tri.forEach((k, i) => { tri[i] = relieve.origen[k]; });
    // La tela da la vuelta al torso: en la espalda se repite un punto a cada lado de la costura.
    const origen: number[] = [], u: number[] = [], vuelta = 2 * Math.PI * .17 / PANO, repetido = new Map<number, number>();
    for (let i = 0; i < m.n; i++) { origen.push(i); u.push(.5 + Math.atan2(v[i * 3], -v[i * 3 + 1]) * .17 / PANO); }
    for (let i = 0; i < tri.length; i += 3) {
      const t = [tri[i], tri[i + 1], tri[i + 2]], alto = Math.max(...t.map(k => u[k]));
      t.forEach((k, h) => {
        if (alto - u[k] < vuelta / 2) return;
        let r = repetido.get(k);
        if (r === undefined) { repetido.set(k, r = origen.length); origen.push(k); u.push(u[k] + vuelta); }
        tri[i + h] = r;
      });
    }
    const uv = Uint16Array.from(origen.flatMap((o, i) => [Math.min(1, u[i]) * 65535, Math.max(0, Math.min(1, v[o * 3 + 2] / PANO)) * 65535]));
    return [nombre, { nombre, n: m.n, v, fina: true, huesos: m.huesos === undefined ? new Uint8Array(0) : new Uint8Array(datos, m.huesos, m.n * 4), pesos: m.pesos === undefined ? new Uint8Array(0) : new Uint8Array(datos, m.pesos, m.n * 4), s: origen.length, origen: Uint16Array.from(origen), uv, tri, tapa: new Map(), ...(relieve ? { relieve } : {}) }];
  }));
}
/** Dibujo tono sobre tono para la tela del trompetista. */
export function panoDibujado(dibujo: string): Impreso {
  return impreso("trompetista|" + dibujo, () => {
    const lienzo = document.createElement("canvas"), c = lienzo.getContext("2d")!, lado = lienzo.width = lienzo.height = 1500, tono = (b: number) => `rgb(128,128,${b})`;
    c.fillStyle = tono(128); c.fillRect(0, 0, lado, lado); c.fillStyle = tono(98);
    if (dibujo === "flores") for (let f = 0; f < 22; f++) for (let k = 0; k < 22; k++) for (let h = 0; h < 5; h++) {
      const g = h * 1.2566 + f * 1.7 + k, x = k * 70 + (f % 2) * 35 + Math.cos(g) * 10, y = f * 70 + Math.sin(g) * 10;
      c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
    } else {
      c.globalAlpha = dibujo === "cuadros" ? .6 : 1;
      for (let k = 0; k < lado; k += dibujo === "cuadros" ? 60 : 36) { c.fillRect(k, 0, dibujo === "cuadros" ? 28 : 12, lado); if (dibujo === "cuadros") c.fillRect(0, k, lado, 28); }
    }
    return lienzo;
  }, false, true);
}

const cuerpos = new Map<Sexo, Cuerpo>(), cortas = new Map<Sexo, Persona>();
/** Ropa común de los músicos, hecha desde las referencias. */
export const cuerpoDe = (s: Sexo) => cuerpos.get(s);
const trajes = new Map<Sexo, Cuerpo>();
/** El mismo cuerpo con traje: manga hasta la muñeca, tela lisa y solapas. */
export const trajeDe = (s: Sexo) => trajes.get(s);
/** La misma persona con los brazos y las manos cortos de los músicos rehechos. */
export const personaCorta = (s: Sexo) => cortas.get(s);
export const leerCuerpo = (meta: MetaTrompetista, datos: ArrayBuffer, clave = ""): Cuerpo => ({ partes: leerTrompetista(meta, datos, clave), puno: Math.min(...meta.puno!) });
const personas = new Map<Sexo, Persona>(), laminas = new Map<string, HTMLImageElement>();
let medias: Record<string, Vector> = {};
export const persona = (s: Sexo) => personas.get(s);
/** Color medio de la mejilla de cada piel: permite llevarla al tono elegido. */
export const mediaDePiel = (clave: string): Vector => medias[clave] ?? [.85, .67, .55];

export function leerPersona(meta: Meta, datos: ArrayBuffer): Persona {
  const partes = new Map<string, Parte>();
  for (const [nombre, m] of Object.entries(meta.mallas)) {
    const v = Float32Array.from(new Int16Array(datos, m.v, m.n * 3), x => x / 10000);
    partes.set(nombre, {
      nombre, n: m.n, v, huesos: new Uint8Array(datos, m.hi, m.n * 4), pesos: new Uint8Array(datos, m.hp, m.n * 4),
      s: m.s, origen: new Uint16Array(datos, m.sp, m.s), uv: new Uint16Array(datos, m.uv, m.s * 2), tri: new Uint16Array(datos, m.tri, m.t * 3),
      ...(m.ai === undefined || m.ap === undefined ? {} : { ata: new Uint16Array(datos, m.ai, m.n * 4), ataPeso: new Uint8Array(datos, m.ap, m.n * 4) }),
      ...(m.tono === undefined ? {} : { tono: new Uint8Array(datos, m.tono, m.n * 3) }),
      tapa: new Map(Object.entries(m.tapa ?? {}).map(([k, i]) => [k.replace("Delete.", ""), new Uint16Array(datos, i, m.tapaN![k])])),
    });
  }
  const rasgos = new Map(Object.entries(meta.rasgos).map(([nombre, por]) => [nombre, new Map(Object.entries(por).map(([parte, [i, d, n]]) =>
    [parte, { indices: new Uint16Array(datos, i, n), delta: new Int16Array(datos, d, n * 3) }]))]));
  return { sexo: meta.sexo, huesos: meta.huesos, indice: new Map(meta.huesos.map(([n], i) => [n, i])), partes, rasgos };
}

export const TEXTURAS = [
  ...["camisa", "camiseta", "chaleco", "jean", "pestana"].flatMap(n => ["h_" + n, "m_" + n]),
  ...["chaqueta", "interior", "saco", "vestir", "corbata", "blanca", "zapato_shoes01", "zapato_shoes05"].map(n => "h_" + n), "m_falda", "m_zapato_shoes03",
  ...["cau", "afr", "asi", "may"].flatMap(p => ["h", "m"].flatMap(s => [`rostro_${s}_${p}`, `piel_${s}_${p}`])),
  "barba_bigote", "barba_candado", "barba_corta", "craneo_h", "craneo_m", "mechon", "ceja_h", "ceja_m", "labio_h", "pestana_l",
  ...["camisa", "pantalon", "zapato"].map(n => "relieve_m_" + n),
  ...["brown", "brownlight", "green", "lightblue"].map(o => "ojo_" + o),
  ...["short01", "afro01", "braid01", "bob01", "bob02"].map(p => "pelo_" + p),
  ...["h_camisa", "h_camiseta", "m_camisa", "m_camiseta", "m_falda"].flatMap(p => ["rayas", "cuadros", "flores"].map(d => `tela_${p}_${d}`)),
];

/** Los modelos viajan comprimidos (gzip) y se abren en el navegador. */
const descomprimir = (r: Response) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

let carga: Promise<boolean> | undefined;
const aviso = new Set<() => void>();
/** Avisa una vez cuando los músicos quedan listos para dibujarse. */
export function alCargarPersonas(fn: () => void) { if (personas.size === 2) fn(); else aviso.add(fn); }

export function cargarPersonas(): Promise<boolean> {
  return carga ??= (async () => {
    if (typeof document === "undefined") return false;
    const paquete = document.getElementById("personas-portatiles")?.textContent;
    const local = paquete ? JSON.parse(paquete) as { archivos: Record<string, string> } : undefined;
    const ruta = local ? "" : new URL("../../personas/", import.meta.url).href;
    const pedir = async (nombre: string) => {
      const r = await fetch(local?.archivos[nombre] ?? ruta + nombre);
      if (!r.ok) throw new Error("No se encontró " + nombre);
      return r;
    };
    const [m, h, hb, j, jb, tm, tb, vm, vb, ch, chb, cj, cjb] = await Promise.all([pedir("medias.json").then(r => r.json()), pedir("hombre.json").then(r => r.json()), pedir("hombre.bin").then(descomprimir),
      pedir("mujer.json").then(r => r.json()), pedir("mujer.bin").then(descomprimir),
      pedir("trompetista.json").then(r => r.json()), pedir("trompetista.bin").then(descomprimir),
      pedir("violinista.json").then(r => r.json()), pedir("violinista.bin").then(descomprimir),
      pedir("cuerpo-hombre.json").then(r => r.json()), pedir("cuerpo-hombre.bin").then(descomprimir), pedir("cuerpo-mujer.json").then(r => r.json()), pedir("cuerpo-mujer.bin").then(descomprimir),
      ...TEXTURAS.map(async n => {
        const imagen = new Image();
        imagen.src = local?.archivos[n + ".webp"] ?? ruta + n + ".webp";
        await imagen.decode();
        laminas.set(n, imagen);
      })]) as [Record<string, Vector>, Meta, ArrayBuffer, Meta, ArrayBuffer, MetaTrompetista, ArrayBuffer, MetaTrompetista, ArrayBuffer, MetaTrompetista, ArrayBuffer, MetaTrompetista, ArrayBuffer];
    medias = m;
    delTrompetista = leerTrompetista(tm, tb);
    delViolinista = leerTrompetista(vm, vb);
    cuerpos.set("hombre", leerCuerpo(ch, chb)); cuerpos.set("mujer", leerCuerpo(cj, cjb, "m"));
    personas.set("hombre", leerPersona(h, hb)); personas.set("mujer", leerPersona(j, jb));
    for (const [s, p] of personas) { cortas.set(s, acortarBrazos(p)); trajes.set(s, definirCodos(cortas.get(s)!, cuerpos.get(s)!)); }
    for (const fn of aviso) fn();
    aviso.clear();
    return true;
  })().catch(error => { console.warn("Músicos 3D no disponibles:", error); return false; });
}

export const lamina = (nombre: string) => laminas.get(nombre);
/** Las láminas se dibujan por ambas caras: puños, faldas y mechones se ven por dentro. */
export const laminaImpresa = (nombre: string): Impreso => impreso("persona|" + nombre, () => laminas.get(nombre), false, true);

/** El desgaste de un jean solo se lee como tal en azul: en caqui o gris parece mancha, así que se apaga y quedan los pliegues. */
export function laminaPareja(base: string, fuerza: number): Impreso {
  return impreso(`persona|${base}|pareja${fuerza}`, () => {
    const imagen = laminas.get(base);
    if (!imagen) return;
    const lienzo = document.createElement("canvas"), c = lienzo.getContext("2d", { willReadFrequently: true })!;
    lienzo.width = imagen.width; lienzo.height = imagen.height;
    c.drawImage(imagen, 0, 0);
    const d = c.getImageData(0, 0, lienzo.width, lienzo.height);
    for (let i = 2; i < d.data.length; i += 4) d.data[i] = 128 + (d.data[i] - 128) * fuerza;
    c.putImageData(d, 0, 0);
    return lienzo;
  }, false, true);
}

/** Tela con dibujo tono sobre tono: la lámina de la prenda conserva sus pliegues y solo cambia su luz. */
export function telaDibujada(base: string, dibujo: string): Impreso {
  if (!laminas.has(dibujo)) return laminaImpresa(base);
  return impreso(`persona|${base}|${dibujo}`, () => {
    const imagen = laminas.get(base), mascara = laminas.get(dibujo);
    if (!imagen || !mascara) return;
    const lienzo = document.createElement("canvas"), c = lienzo.getContext("2d", { willReadFrequently: true })!, otro = document.createElement("canvas"), k = otro.getContext("2d", { willReadFrequently: true })!;
    lienzo.width = otro.width = imagen.width; lienzo.height = otro.height = imagen.height;
    c.drawImage(imagen, 0, 0); k.drawImage(mascara, 0, 0, otro.width, otro.height);
    const d = c.getImageData(0, 0, lienzo.width, lienzo.height), m = k.getImageData(0, 0, otro.width, otro.height).data;
    for (let i = 2; i < d.data.length; i += 4) d.data[i] = d.data[i] * m[i] / 150;
    c.putImageData(d, 0, 0);
    return lienzo;
  }, false, true);
}

/** Pinta sobre el rostro la barba y la base del cabello, con el pelo ya compensado por el tinte de la piel. */
export function rostroPintado(base: string, capas: { mascara: string; color: Vector; fuerza: number }[], tinte: Vector): Impreso {
  if (!capas.length) return laminaImpresa(base);
  return impreso(`persona|${base}|${JSON.stringify([capas, tinte.map(Math.round)])}`, () => {
    const imagen = laminas.get(base);
    if (!imagen) return;
    const lienzo = document.createElement("canvas"), c = lienzo.getContext("2d")!;
    lienzo.width = imagen.width; lienzo.height = imagen.height;
    c.drawImage(imagen, 0, 0);
    for (const { mascara, color, fuerza } of capas) {
      const m = laminas.get(mascara);
      if (!m) continue;
      const capa = document.createElement("canvas"), k = capa.getContext("2d")!;
      capa.width = m.width; capa.height = m.height;
      k.drawImage(m, 0, 0);
      const d = k.getImageData(0, 0, capa.width, capa.height), rgb = color.map((x, i) => Math.min(255, x * 127.5 / Math.max(1, tinte[i])));
      for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i] * fuerza; for (let h = 0; h < 3; h++) d.data[i + h] = rgb[h]; }
      k.putImageData(d, 0, 0);
      c.drawImage(capa, 0, 0, lienzo.width, lienzo.height);
    }
    return lienzo;
  }, false, true);
}
