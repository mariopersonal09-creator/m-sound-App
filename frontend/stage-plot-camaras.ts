import { alturaMontada, tieneMusico, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { camaraSobre, crearCamara, extremosEscena, type Caja3d, type Camara, type Vector, type Vista3d } from "./stage-plot-espacio.ts";

/** Las tres vistas con las que se presenta un montaje. Se guardan dentro del plano, así que viajan con cada versión y cada archivo. */
export const nombresCamara = { publico: "Público", lateral: "Lateral", detalle: "Detalle" } as const;
export type ClaveCamara = keyof typeof nombresCamara;
export const clavesCamara = Object.keys(nombresCamara) as ClaveCamara[];
export type CamarasPlano = Partial<Record<ClaveCamara, Vista3d>>;

export const ZOOM_MINIMO = 0.56, ZOOM_MAXIMO = 2.75;
export const ELEVACION_MINIMA = 0.13, ELEVACION_MAXIMA = 1.48;

function numero(valor: unknown, minimo: number, maximo: number): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < minimo - 1e-6 || valor > maximo + 1e-6) throw new Error("Una cámara guardada del plano no es válida.");
  return valor;
}

function leerPunto(valor: unknown): Vector {
  if (!Array.isArray(valor) || valor.length !== 3) throw new Error("Una cámara guardada del plano no es válida.");
  return valor.map(n => numero(n, -500, 500)) as Vector;
}

function leerCamara(valor: unknown): Vista3d {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error("Una cámara guardada del plano no es válida.");
  const dato = valor as Record<string, unknown>;
  if (dato.modo !== "perspectiva" && dato.modo !== "frente") throw new Error("Una cámara guardada del plano no es válida.");
  let enfoque: Caja3d | undefined;
  if (dato.enfoque !== undefined) {
    const { min, max } = (dato.enfoque ?? {}) as Record<string, unknown>;
    enfoque = { min: leerPunto(min), max: leerPunto(max) };
    if (enfoque.min.some((n, i) => n > enfoque!.max[i])) throw new Error("Una cámara guardada del plano no es válida.");
  }
  return {
    modo: dato.modo, azimut: numero(dato.azimut, -7, 7), elevacion: numero(dato.elevacion, 0, Math.PI / 2),
    zoom: numero(dato.zoom, ZOOM_MINIMO, ZOOM_MAXIMO), ...(enfoque ? { enfoque } : {}),
  };
}

export function leerCamaras(valor: unknown): CamarasPlano {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error("Las cámaras del plano no son válidas.");
  const dato = valor as Record<string, unknown>, camaras: CamarasPlano = {};
  for (const clave of clavesCamara) if (dato[clave] !== undefined) camaras[clave] = leerCamara(dato[clave]);
  return camaras;
}

/** Copia sin nada que cambie después al mover el visor. */
export const copiarVista = ({ modo, azimut, elevacion, zoom, enfoque }: Vista3d): Vista3d =>
  ({ modo, azimut, elevacion, zoom, ...(enfoque ? { enfoque: { min: [...enfoque.min], max: [...enfoque.max] } } : {}) });

/** Caja que ocupan unos equipos, con sus músicos. Sin equipos no hay caja. */
export function cajaDeElementos(elementos: readonly Elemento[], musicos = true): Caja3d | undefined {
  if (!elementos.length) return undefined;
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  for (const e of elementos) {
    const a = e.giro * Math.PI / 180, persona = musicos && tieneMusico(e);
    const mx = (Math.abs(Math.cos(a)) * e.ancho + Math.abs(Math.sin(a)) * e.fondo) / 2, my = (Math.abs(Math.sin(a)) * e.ancho + Math.abs(Math.cos(a)) * e.fondo) / 2;
    // El músico sobresale del instrumento: se le reserva el espacio de una persona.
    const x = persona ? Math.max(mx, .45) : mx, y = persona ? Math.max(my, .45) : my;
    const techo = Math.max(alturaMontada(e), persona ? 1.9 : 0);
    [e.x - x, e.y - y, e.z].forEach((n, i) => { min[i] = Math.min(min[i], n); });
    [e.x + x, e.y + y, e.z + techo].forEach((n, i) => { max[i] = Math.max(max[i], n); });
  }
  return { min, max };
}

const esquinas = ({ min, max }: Caja3d): Vector[] =>
  [min[0], max[0]].flatMap(x => [min[1], max[1]].flatMap(y => [min[2], max[2]].map((z): Vector => [x, y, z])));

const sugeridas: Record<ClaveCamara, Vista3d> = {
  publico: { modo: "perspectiva", azimut: 0, elevacion: .16, zoom: 1 },
  lateral: { modo: "perspectiva", azimut: .95, elevacion: .3, zoom: 1 },
  detalle: { modo: "perspectiva", azimut: .3, elevacion: .24, zoom: 1 },
};

/** Vista de partida mientras no se guarde otra. El detalle se acerca a la banda; sin instrumentos, al centro del montaje. */
export function camaraSugerida(plano: Plano, clave: ClaveCamara): Vista3d {
  const vista = copiarVista(sugeridas[clave]);
  if (clave !== "detalle") return vista;
  const enfoque = cajaDeElementos(plano.elementos.filter(e => tipos[e.tipo].grupo === "backline"), plano.mostrarMusicos ?? true);
  return enfoque ? { ...vista, enfoque } : { ...vista, zoom: 1.7 };
}

export function camaraDe(plano: Plano, clave: ClaveCamara): Vista3d {
  const guardada = plano.camaras?.[clave];
  return guardada ? copiarVista(guardada) : camaraSugerida(plano, clave);
}

/**
 * Cámara única para mirar varias opciones. Cada plano por separado se encuadraría a su tamaño y las opciones no se podrían
 * comparar: aquí se abarcan todas. El ángulo sale de la primera opción que tenga guardada esa vista.
 */
export function camaraComun(planos: readonly [Plano, ...Plano[]], clave: ClaveCamara, ancho: number, alto: number): Camara {
  const conCamara = planos.find(p => p.camaras?.[clave]) ?? planos[0];
  const vista = camaraDe(conCamara, clave);
  if (vista.enfoque && conCamara.camaras?.[clave]) return crearCamara(conCamara, vista, ancho, alto);
  const cajas = planos.map(p => camaraSugerida(p, clave).enfoque).filter(c => c !== undefined);
  if (vista.enfoque) return camaraSobre(cajas.flatMap(esquinas), vista, ancho, alto);
  return camaraSobre(planos.flatMap(p => {
    const musicos = p.mostrarMusicos ?? true ? p.elementos.filter(e => tieneMusico(e)) : [];
    return extremosEscena(p, musicos.flatMap(e => esquinas(cajaDeElementos([e])!)), false);
  }), vista, ancho, alto);
}
