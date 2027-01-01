import { impreso, type Impreso } from "./stage-plot-gl-texturas.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import { leerGuitarrista, ponerGuitarrista, type MetaGuitarrista } from "./stage-plot-guitarrista.ts";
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
  filtro?: Filtro; peinados?: Record<string, { malla: MallaMeta; filtro: Filtro }>;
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

/** Bloque reordenado para comprimir mejor: posición, filas, columnas y bytes por número. */
type Filtro = [number, number, number, number][];
/** Deshace el reordenado: cada número viaja como diferencia con el de la fila anterior, columna por columna. */
export function desempacar(datos: ArrayBuffer, filtro: Filtro = []): ArrayBuffer {
  if (!filtro.length) return datos;
  const r = datos.slice(0);
  for (const [i, filas, k, bytes] of filtro) {
    const total = filas * k, de = new Uint8Array(datos, i, total * bytes), a = bytes === 2 ? new Uint16Array(r, i, total) : new Uint8Array(r, i, total);
    for (let c = 0; c < k; c++) for (let f = 0, x = 0; f < filas; f++) {
      const o = c * filas + f, z = bytes === 2 ? de[o] | de[total + o] << 8 : de[o];
      a[f * k + c] = x += bytes === 2 ? z >>> 1 ^ -(z & 1) : z;
    }
  }
  return r;
}

function leerParte(nombre: string, m: MallaMeta, datos: ArrayBuffer): Parte {
  const v = Float32Array.from(new Int16Array(datos, m.v, m.n * 3), x => x / 10000);
  return {
    nombre, n: m.n, v, huesos: new Uint8Array(datos, m.hi, m.n * 4), pesos: new Uint8Array(datos, m.hp, m.n * 4),
    s: m.s, origen: new Uint16Array(datos, m.sp, m.s), uv: new Uint16Array(datos, m.uv, m.s * 2), tri: new Uint16Array(datos, m.tri, m.t * 3),
    ...(m.ai === undefined || m.ap === undefined ? {} : { ata: new Uint16Array(datos, m.ai, m.n * 4), ataPeso: new Uint8Array(datos, m.ap, m.n * 4) }),
    ...(m.tono === undefined ? {} : { tono: new Uint8Array(datos, m.tono, m.n * 3) }),
    tapa: new Map(Object.entries(m.tapa ?? {}).map(([k, i]) => [k.replace("Delete.", ""), new Uint16Array(datos, i, m.tapaN![k])])),
  };
}
/** Un peinado llega en su propio archivo; su descripción viene con la persona. */
export const leerPeinado = (meta: Meta, nombre: string, datos: ArrayBuffer): Parte => {
  const { malla, filtro } = meta.peinados![nombre];
  return leerParte("pelo_" + nombre, malla, desempacar(datos, filtro));
};

export function leerPersona(meta: Meta, empacados: ArrayBuffer): Persona {
  const partes = new Map<string, Parte>(), datos = desempacar(empacados, meta.filtro);
  for (const [nombre, m] of Object.entries(meta.mallas)) partes.set(nombre, leerParte(nombre, m, datos));
  const rasgos = new Map(Object.entries(meta.rasgos).map(([nombre, por]) => [nombre, new Map(Object.entries(por).map(([parte, [i, d, n]]) =>
    [parte, { indices: new Uint16Array(datos, i, n), delta: new Int16Array(datos, d, n * 3) }]))]));
  return { sexo: meta.sexo, huesos: meta.huesos, indice: new Map(meta.huesos.map(([n], i) => [n, i])), partes, rasgos };
}

/** La ropa del hombre sale de las prendas de MakeHuman (CC0) que la app ya trae. */
export function ropaDeHombre(hp: Persona): Cuerpo {
  const de = (a: string) => hp.partes.get(a)!;
  return { ...hp, puno: .45, partes: new Map<string, Parte>(([["camisa", "camisa"], ["camiseta", "camiseta"], ["saco", "chaqueta"], ["pantalon", "vestir"], ["zapato", "zapato_shoes01"], ["boton", "boton"]] as const).map(([n, o]) => [n, de(o)])).set("chaleco", chalecoDe(de("camisa"), hp.huesos)).set("camisa", camisaPorDentro(de("camisa"))).set("botonadura", botonesDe(de("boton"))).set("zapato", zapatoBajo(de("zapato_shoes01"))) };
}

/** Chaleco sacado de la camisa (MakeHuman, CC0): sin mangas, con escote en V y ruedo en la cintura, 7 mm por fuera. */
function chalecoDe(camisa: Parte, huesos: Meta["huesos"]): Parte {
  const brazo = huesos.map(([n]) => /^(upperarm|lowerarm|wrist|finger|metacarpal)/.test(n));
  const { n, origen } = camisa, o = camisa.v, normal = new Float32Array(n * 3);
  for (let k = 0; k < camisa.tri.length; k += 3) {
    const [a, b, d] = [0, 1, 2].map(j => origen[camisa.tri[k + j]] * 3);
    const u = [0, 1, 2].map(j => o[b + j] - o[a + j]), w = [0, 1, 2].map(j => o[d + j] - o[a + j]);
    for (const i of [a, b, d]) for (let j = 0; j < 3; j++) normal[i + j] += u[(j + 1) % 3] * w[(j + 2) % 3] - u[(j + 2) % 3] * w[(j + 1) % 3];
  }
  const tramo = (z: number, z0: number, z1: number, a: number, b: number) => a + (b - a) * Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
  const sisa = (z: number) => z < 1.27 ? .23 : z < 1.36 ? tramo(z, 1.27, 1.36, .23, .158) : tramo(z, 1.36, 1.47, .158, .128);
  const ruedo = (x: number, y: number) => y < -.02 ? .975 - .045 * Math.max(0, 1 - Math.abs(Math.abs(x) - .045) / .045) : .99;
  const techo = (x: number, y: number) => y < -.02 ? Math.min(1.5, 1.17 + Math.abs(x) * 3.4) : 1.5;
  const fuera = new Uint8Array(n), delBrazo = new Uint8Array(n), v = o.slice();
  for (let i = 0; i < n; i++) {
    const x = o[i * 3], y = o[i * 3 + 1], z = o[i * 3 + 2];
    let peso = 0;
    for (let k = 0; k < 4; k++) if (brazo[camisa.huesos[i * 4 + k]]) peso += camisa.pesos[i * 4 + k] / 255;
    delBrazo[i] = +(peso > .65);
    fuera[i] = +(peso > .5 || Math.abs(x) > sisa(z) || z < ruedo(x, y) || z > techo(x, y));
    // Los puntos que se pasan del borde se traen a él, para que el corte salga limpio.
    if (Math.abs(x) > sisa(z)) v[i * 3] = Math.sign(x) * sisa(z);
    v[i * 3 + 2] = Math.max(ruedo(x, y), Math.min(techo(x, y), z));
    // La camisa abre por delante; el chaleco cierra: los dos bordes se juntan en el centro.
    if (y < -.02 && z < 1.17 && Math.abs(x) < .025) v[i * 3] = 0;
    const l = Math.hypot(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]) || 1;
    for (let j = 0; j < 3; j++) v[i * 3 + j] += normal[i * 3 + j] / l * .007;
  }
  // Solo quedan los puntos que se dibujan: lo que recorta la camisa de debajo mira todos los de la prenda de encima.
  const punto = new Map<number, number>(), dibujo = new Map<number, number>(), tri: number[] = [];
  for (let k = 0; k < camisa.tri.length; k += 3) {
    const t3 = [camisa.tri[k], camisa.tri[k + 1], camisa.tri[k + 2]];
    if (t3.every(s => fuera[origen[s]]) || t3.some(s => delBrazo[origen[s]])) continue;
    for (const s of t3) {
      if (!punto.has(origen[s])) punto.set(origen[s], punto.size);
      if (!dibujo.has(s)) dibujo.set(s, dibujo.size);
      tri.push(dibujo.get(s)!);
    }
  }
  const elegir = <T extends Float32Array | Uint8Array | Uint16Array>(de: T, por: number, indices: Iterable<number>, a: T) => { let i = 0; for (const x of indices) a.set(de.subarray(x * por, x * por + por), i++ * por); return a; };
  return { nombre: "chaleco", n: punto.size, v: elegir(v, 3, punto.keys(), new Float32Array(punto.size * 3)),
    huesos: elegir(camisa.huesos, 4, punto.keys(), new Uint8Array(punto.size * 4)), pesos: elegir(camisa.pesos, 4, punto.keys(), new Uint8Array(punto.size * 4)),
    s: dibujo.size, origen: Uint16Array.from(dibujo.keys(), s => punto.get(origen[s])!), uv: elegir(camisa.uv, 2, dibujo.keys(), new Uint16Array(dibujo.size * 2)),
    tri: Uint16Array.from(tri), tapa: new Map() };
}

/** La camisa va por dentro del pantalón y cerrada hasta el cuello. */
function camisaPorDentro(camisa: Parte): Parte {
  const v = camisa.v.slice();
  for (let i = 0; i < camisa.n; i++) {
    const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2];
    if (Math.abs(x) < .2 && z < 1.0) { v[i * 3] *= .9; v[i * 3 + 1] = -.01 + (y + .01) * .88; v[i * 3 + 2] = 1.0; }
    else if (y < -.02 && z < 1.41 && Math.abs(x) < .022) v[i * 3] = 0;
  }
  return { ...camisa, v };
}
/** Los botones de la camisa, llevados sobre el chaleco (bajo el escote). */
function botonesDe(boton: Parte): Parte {
  const v = boton.v.slice(), tri: number[] = [];
  for (let i = 0; i < boton.n; i++) v[i * 3 + 1] -= .0095;
  for (let k = 0; k < boton.tri.length; k += 3) {
    const t3 = [boton.tri[k], boton.tri[k + 1], boton.tri[k + 2]];
    if (t3.every(s => { const z = boton.v[boton.origen[s] * 3 + 2]; return z > .99 && z < 1.17; })) tri.push(...t3);
  }
  return { ...boton, nombre: "botonadura", v, tri: Uint16Array.from(tri) };
}

/** La caña del zapato va tapada por el pantalón; se recorta para que no lo atraviese. */
function zapatoBajo(zapato: Parte): Parte {
  const tri: number[] = [];
  for (let k = 0; k < zapato.tri.length; k += 3) {
    const t3 = [zapato.tri[k], zapato.tri[k + 1], zapato.tri[k + 2]];
    if (t3.every(s => zapato.v[zapato.origen[s] * 3 + 2] < .13)) tri.push(...t3);
  }
  return { ...zapato, tri: Uint16Array.from(tri) };
}

/** Todas las láminas que algún músico puede usar. La ropa común no lleva lámina propia: solo la falda y el relieve de la mujer. */
export const TEXTURAS = [
  "guitarrista_color", "guitarrista_relieve", "guitarrista_cabello", "guitarrista_pestana", "guitarrista_guitarra",
  ...["cau", "afr", "asi", "may"].flatMap(p => ["h", "m"].flatMap(s => [`rostro_${s}_${p}`, `piel_${s}_${p}`])),
  "barba_bigote", "barba_candado", "barba_corta", "craneo_h", "craneo_m", "mechon", "ceja_h", "ceja_m", "labio_h", "pestana_l", "m_pestana", "m_falda",
  ...["camisa", "pantalon", "zapato"].map(n => "relieve_m_" + n),
  ...["brown", "brownlight", "green", "lightblue"].map(o => "ojo_" + o),
  ...["short01", "afro01", "braid01", "bob01", "bob02"].map(p => "pelo_" + p),
  ...["rayas", "cuadros", "flores"].map(d => "tela_m_falda_" + d),
];

export const PEINADOS_APARTE = ["corto", "ondulado", "largo", "cola", "chongo", "short01", "afro01", "braid01"].map(n => "hombre_pelo_" + n);

/** Los modelos viajan comprimidos (gzip) y se abren en el navegador. */
const descomprimir = (r: Response) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

/** Lo que se baja junto. El guitarrista de pie es un modelo propio, aparte del hombre y la mujer comunes. */
export type GrupoMusicos = Sexo | "guitarrista";
let paquete: Record<string, string> | null | undefined;
/** Archivos de la versión portátil, o null si se piden al servidor. */
function archivosLocales() {
  if (paquete === undefined) {
    const texto = document.getElementById("personas-portatiles")?.textContent;
    paquete = texto ? (JSON.parse(texto) as { archivos: Record<string, string> }).archivos : null;
  }
  return paquete;
}
const rutaDe = (nombre: string) => archivosLocales()?.[nombre] ?? new URL("../../personas/", import.meta.url).href + nombre;
async function pedir(nombre: string) {
  const r = await fetch(rutaDe(nombre));
  if (!r.ok) throw new Error("No se encontró " + nombre);
  return r;
}
const pedirJson = (nombre: string) => pedir(nombre).then(r => r.json());
const metas = new Map<Sexo, Promise<Meta>>();
const pedirMeta = (s: Sexo) => { let m = metas.get(s); if (!m) metas.set(s, m = pedirJson(s + ".json")); return m; };
const pedirDatos = (nombre: string) => pedir(nombre).then(descomprimir);
/** Los peinados del hombre viajan aparte porque son lo que más pesa; los de la mujer vienen con ella. */
const PEINADO = "hombre_pelo_", peinados = new Map<string, Parte>();
/** Archivo del peinado, si viaja aparte. */
export const archivoDePelo = (s: Sexo, nombre: string) => s === "hombre" ? PEINADO + nombre : undefined;
export const peinadoDe = (s: Sexo, nombre: string) => peinados.get(archivoDePelo(s, nombre) ?? "") ?? persona(s)?.partes.get("pelo_" + nombre);
const pedidas = new Map<string, Promise<void>>();
/** Cada lámina o peinado se baja una sola vez, la primera vez que un músico la necesita. */
function pedirLamina(n: string) {
  let pedido = pedidas.get(n);
  if (!pedido) pedidas.set(n, pedido = (async () => {
    if (n.startsWith(PEINADO)) {
      const [meta, datos] = await Promise.all([pedirMeta("hombre"), pedirDatos(n + ".bin")]);
      peinados.set(n, leerPeinado(meta, n.slice(PEINADO.length), datos));
      return;
    }
    const imagen = new Image();
    imagen.src = rutaDe(n + ".webp");
    await imagen.decode();
    laminas.set(n, imagen);
  })());
  return pedido;
}
let hizoFalta = false;
/** ¿Ya llegaron estas láminas y peinados? Mientras falte una, el músico se dibuja con el modelo sencillo. */
export function laminasListas(nombres: readonly string[]): boolean {
  const listas = nombres.every(n => laminas.has(n) || peinados.has(n));
  if (!listas) hizoFalta = true;
  return listas;
}
/** ¿Algún músico se armó sin sus láminas desde la última vez? Entonces hay que rehacer su malla. */
export function faltaronLaminas(): boolean { const r = hizoFalta; hizoFalta = false; return r; }

let comunes: Promise<unknown> | undefined;
const cargas = new Map<GrupoMusicos, Promise<boolean>>();
async function cargarPersona(s: Sexo) {
  comunes ??= pedirJson("medias.json").then(m => { medias = m; });
  const [meta, datos, cuerpo] = await Promise.all([pedirMeta(s), pedirDatos(s + ".bin"),
    s === "mujer" ? Promise.all([pedirJson("cuerpo-mujer.json") as Promise<MetaTrompetista>, pedirDatos("cuerpo-mujer.bin")]) : undefined, comunes]);
  const p = leerPersona(meta, datos), c = cuerpo ? leerCuerpo(...cuerpo, "m") : ropaDeHombre(p), corta = acortarBrazos(p);
  cuerpos.set(s, c);
  cortas.set(s, corta);
  trajes.set(s, definirCodos(corta, c));
  personas.set(s, p);
}

async function cargarGuitarrista() {
  const [meta, datos] = await Promise.all([pedirJson("guitarrista.json") as Promise<MetaGuitarrista>, pedirDatos("guitarrista.bin"), ...TEXTURAS.filter(n => n.startsWith("guitarrista_")).map(pedirLamina)]);
  ponerGuitarrista(leerGuitarrista(meta, datos));
}

/** Trae solo los modelos y las láminas pedidos; cada uno se baja una vez. Si falta uno, los demás llegan igual. */
export async function cargarPersonas(grupos: readonly GrupoMusicos[] = ["hombre", "mujer", "guitarrista"], nombres: readonly string[] = [...TEXTURAS, ...PEINADOS_APARTE]): Promise<boolean> {
  if (typeof document === "undefined") return false;
  const sueltas = nombres.map(n => pedirLamina(n).then(() => true, error => { console.warn(`Lámina no disponible (${n}):`, error); return false; }));
  const llegadas = await Promise.all([...sueltas, ...grupos.map(g => {
    if (!cargas.has(g)) cargas.set(g, (g === "guitarrista" ? cargarGuitarrista() : cargarPersona(g)).then(() => true, error => { console.warn(`Músicos 3D no disponibles (${g}):`, error); return false; }));
    return cargas.get(g)!;
  })]);
  return llegadas.includes(true);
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
