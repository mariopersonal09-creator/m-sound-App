// Utilidades HTTP sin dependencias: respuestas JSON, lectura del cuerpo, cookies y un
// enrutador pequeño con parámetros (/api/planos/:id).

import type { IncomingMessage, ServerResponse } from "node:http";

/** Error con código HTTP. `campo` dice qué dato hay que corregir, si aplica. */
export class ErrorHttp extends Error {
  readonly estado: number;
  readonly campo?: string;
  readonly detalles?: string[];
  constructor(estado: number, mensaje: string, opciones: { campo?: string; detalles?: string[] } = {}) {
    super(mensaje);
    this.name = "ErrorHttp";
    this.estado = estado;
    this.campo = opciones.campo;
    this.detalles = opciones.detalles;
  }
}

export const CABECERAS_SEGURIDAD: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "X-Frame-Options": "SAMEORIGIN",
};

export function enviarJson(
  res: ServerResponse, estado: number, datos?: unknown, extra: Record<string, string | string[]> = {},
): void {
  const cuerpo = estado === 204 || datos === undefined ? "" : JSON.stringify(datos);
  res.writeHead(estado, {
    ...CABECERAS_SEGURIDAD,
    ...(cuerpo ? { "Content-Type": "application/json; charset=utf-8" } : {}),
    "Cache-Control": "no-store",
    ...extra,
  });
  res.end(cuerpo);
}

export function enviarError(res: ServerResponse, error: unknown): void {
  if (error instanceof ErrorHttp) {
    enviarJson(res, error.estado, {
      error: error.message,
      ...(error.campo ? { campo: error.campo } : {}),
      ...(error.detalles ? { detalles: error.detalles } : {}),
    }, error.estado === 413 ? { Connection: "close" } : {});
    return;
  }
  console.error(error);
  enviarJson(res, 500, { error: "Error interno del servidor." });
}

/** Lee un cuerpo JSON con límite de tamaño. Exige Content-Type: application/json. */
export async function leerJson(req: IncomingMessage, limite: number): Promise<unknown> {
  const tipo = req.headers["content-type"] ?? "";
  if (!/^application\/json\b/i.test(tipo)) {
    throw new ErrorHttp(415, "El cuerpo debe ser JSON (Content-Type: application/json).");
  }
  const declarado = Number(req.headers["content-length"]);
  const excedido = () => new ErrorHttp(413, `El cuerpo supera el máximo de ${Math.round(limite / 1024 / 1024)} MB.`);
  if (Number.isFinite(declarado) && declarado > limite) throw excedido();
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req as AsyncIterable<Buffer>) {
    total += parte.length;
    if (total > limite) throw excedido();
    partes.push(parte);
  }
  const texto = Buffer.concat(partes).toString("utf8");
  if (!texto.trim()) throw new ErrorHttp(400, "Falta el cuerpo JSON.");
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErrorHttp(400, "El cuerpo no es un JSON válido.");
  }
}

/** Exige un objeto JSON (no lista ni valor suelto). */
export function exigirObjeto(datos: unknown, nombre = "El cuerpo"): Record<string, unknown> {
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    throw new ErrorHttp(400, `${nombre} debe ser un objeto JSON.`);
  }
  return datos as Record<string, unknown>;
}

export function leerCookies(req: IncomingMessage): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const parte of (req.headers.cookie ?? "").split(";")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    const clave = parte.slice(0, i).trim();
    if (!clave || cookies.has(clave)) continue;
    try {
      cookies.set(clave, decodeURIComponent(parte.slice(i + 1).trim()));
    } catch { /* Cookie mal codificada: se ignora. */ }
  }
  return cookies;
}

/**
 * Protección contra peticiones de otros sitios (CSRF). Además de SameSite=Strict y de exigir
 * JSON, si el navegador manda Origin debe coincidir con el servidor.
 */
export function exigirMismoOrigen(req: IncomingMessage): void {
  const origen = req.headers.origin;
  if (!origen) return;
  let host = "";
  try {
    host = new URL(origen).host;
  } catch { /* Origin inválido: se rechaza abajo. */ }
  if (!host || host !== req.headers.host) throw new ErrorHttp(403, "Petición rechazada: viene de otro sitio.");
}

export type Parametros = Record<string, string>;

interface Ruta<C> {
  metodo: string;
  patron: RegExp;
  claves: string[];
  manejar: (contexto: C, parametros: Parametros) => Promise<void> | void;
}

export type Busqueda<C> =
  | { tipo: "encontrada"; manejar: Ruta<C>["manejar"]; parametros: Parametros }
  | { tipo: "metodo_no_permitido"; permitidos: string[] }
  | { tipo: "no_encontrada" };

export class Enrutador<C> {
  #rutas: Ruta<C>[] = [];

  agregar(metodo: string, ruta: string, manejar: Ruta<C>["manejar"]): this {
    const claves: string[] = [];
    const patron = new RegExp("^" + ruta.split("/").map(segmento => {
      if (!segmento.startsWith(":")) return segmento.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      claves.push(segmento.slice(1));
      return "([^/]+)";
    }).join("/") + "/?$");
    this.#rutas.push({ metodo, patron, claves, manejar });
    return this;
  }

  buscar(metodo: string, ruta: string): Busqueda<C> {
    const permitidos: string[] = [];
    for (const r of this.#rutas) {
      const coincidencia = r.patron.exec(ruta);
      if (!coincidencia) continue;
      if (r.metodo !== metodo) {
        permitidos.push(r.metodo);
        continue;
      }
      const parametros: Parametros = {};
      r.claves.forEach((clave, i) => { parametros[clave] = decodeURIComponent(coincidencia[i + 1]); });
      return { tipo: "encontrada", manejar: r.manejar, parametros };
    }
    return permitidos.length ? { tipo: "metodo_no_permitido", permitidos } : { tipo: "no_encontrada" };
  }
}
