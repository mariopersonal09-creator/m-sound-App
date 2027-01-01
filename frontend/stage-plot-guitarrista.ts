import { ACABADO, type Fisico } from "./stage-plot-gl-acabado.ts";
import type { Constructor } from "./stage-plot-gl-malla.ts";
import type { Juntas } from "./stage-plot-figura.ts";
import { aparienciaCompleta, coloresCabello, tonosPiel } from "./stage-plot-modelo.ts";
import { laminaImpresa } from "./stage-plot-personas.ts";
import type { Vector } from "./stage-plot-espacio.ts";

// Guitarrista acústico de pie, modelado en Blender desde la referencia y ya en la postura de tocar.
// Se genera con para_app.py y empacar_app.py, en «Modelos 3D/personas-fuentes/guitarrista-de-pie».

const GRUPOS = ["camisa", "pantalon", "zapato", "cuero", "hebilla", "boton", "piel", "ojos", "pestana", "cabello", "guitarra", "herraje"] as const;
type Grupo = typeof GRUPOS[number];
type Nivel = "cerca" | "orquesta";
interface Trozo { n: number; t: number; v: number; u: number; nn: number; tri: number; esc?: number }
export interface MetaGuitarrista { niveles: Record<Nivel, Record<Grupo, Trozo>>; tono: Record<"camisa" | "pantalon" | "zapato" | "piel" | "cabello" | "hebilla", string> }
interface Malla { v: Vector[]; n: Vector[]; uv: [number, number][]; tri: number[] }
export interface Guitarrista { niveles: Record<Nivel, Record<Grupo, Malla>>; hebilla: string }

export function leerGuitarrista(meta: MetaGuitarrista, datos: ArrayBuffer): Guitarrista {
  const leer = (m: Trozo): Malla => {
    const p = new Int16Array(datos, m.v, m.n * 3), u = new Uint16Array(datos, m.u, m.n * 2), n = new Int8Array(datos, m.nn, m.n * 3), k = (m.esc ?? 1) / 65535;
    const tres = (a: ArrayLike<number>, i: number, d: number): Vector => [a[i * 3] / d, a[i * 3 + 1] / d, a[i * 3 + 2] / d];
    const filas = Array.from({ length: m.n }, (_, i) => i);
    return { v: filas.map(i => tres(p, i, 10000)), n: filas.map(i => { const w = tres(n, i, 127), l = Math.hypot(...w) || 1; return [w[0] / l, w[1] / l, w[2] / l]; }),
      uv: filas.map(i => [u[i * 2] * k, 1 - u[i * 2 + 1] * k]), tri: [...new Uint16Array(datos, m.tri, m.t * 3)] };
  };
  const nivel = (k: Nivel) => Object.fromEntries(GRUPOS.map(g => [g, leer(meta.niveles[k][g])])) as Record<Grupo, Malla>;
  return { niveles: { cerca: nivel("cerca"), orquesta: nivel("orquesta") }, hebilla: meta.tono.hebilla };
}

let listo: Guitarrista | undefined;
export const ponerGuitarrista = (g: Guitarrista | undefined) => { listo = g; };

/** El modelo es un hombre de camisa y pelo corto. Con otra silueta, sombrero, gafas, barba o peinado toca la figura común. */
export function sirveGuitarrista(j: Juntas): boolean {
  const a = aparienciaCompleta(j.apariencia);
  return !!listo && !j.torsoPersonalizado && a.silueta === "hombre" && a.cabello === "corto" && a.gorro === "ninguno" && !a.gafas && a.barba === "sin barba" && a.corte === "camisa" && a.prenda === "pantalón" && a.tela === "lisa";
}

const aRgb = (color: string): Vector => { const n = parseInt(color.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Color con el que la lámina sale tal cual: el sombreado la multiplica por dos. */
const IGUAL: Vector = [127.5, 127.5, 127.5];

export function dibujarGuitarrista(c: Constructor, j: Juntas, detalle: number, conGuitarra: boolean): void {
  const g = listo!, a = aparienciaCompleta(j.apariencia), partes = g.niveles[detalle >= 90 ? "cerca" : "orquesta"];
  const poner = (nombre: Grupo, color: Vector, f: Fisico, lamina?: string) => {
    const m = partes[nombre], v = m.v.map(([x, y, z]): Vector => [x * j.s, y * j.s, z * j.s]);
    c.superficie(v, m.n, v.map(() => color), m.uv, f, [{ textura: lamina ? laminaImpresa("guitarrista_" + lamina) : undefined, indices: m.tri }]);
  };
  const tope = (v: Vector) => v.map(x => Math.min(x, 206)) as Vector, clara = aRgb(tonosPiel.clara), piel = aRgb(tonosPiel[a.piel]).map((x, i) => 127.5 * x / clara[i]) as Vector;
  const pelo = a.colorCabello === "negro" ? [54, 47, 44] as Vector : aRgb(coloresCabello[a.colorCabello]);
  const mate = (rugosidad: number, marca: number): Fisico => ({ rugosidad, metal: 0, tipo: ACABADO.mate, marca }), laca: Fisico = { rugosidad: .30, metal: 0, tipo: ACABADO.laca, marca: 2 }, metal: Fisico = { rugosidad: .22, metal: 1, tipo: ACABADO.metal };
  poner("piel", piel, { rugosidad: .70, metal: 0, tipo: ACABADO.piel, marca: 2 }, "color");
  poner("ojos", IGUAL, { rugosidad: .25, metal: 0, tipo: ACABADO.ojo, marca: 2 }, "color");
  poner("pestana", [62, 48, 40], mate(.8, 2), "pestana");
  poner("cabello", pelo, { rugosidad: .66, metal: 0, tipo: ACABADO.pelo, marca: 2 }, "cabello");
  poner("camisa", tope(aRgb(a.camisa)), { rugosidad: .90, metal: 0, tipo: ACABADO.tela, marca: 3 }, "relieve");
  poner("pantalon", tope(aRgb(a.pantalon)), { rugosidad: .90, metal: 0, tipo: ACABADO.tela, marca: 3 }, "relieve");
  poner("zapato", tope(aRgb(a.zapatos)), mate(.70, 3), "relieve");
  poner("cuero", IGUAL, mate(.70, 2), "color");
  poner("boton", IGUAL, mate(.45, 2), "color");
  poner("hebilla", aRgb(g.hebilla), metal);
  if (conGuitarra) { poner("guitarra", IGUAL, laca, "guitarra"); poner("herraje", [201, 204, 208], metal); }
}
