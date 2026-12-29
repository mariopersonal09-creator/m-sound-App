// Sirve la interfaz (frontend/) tal como lo hacía el antiguo tools/servidor.mjs: los navegadores
// bloquean los módulos JavaScript cuando la página se abre con doble clic (file://).

import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import { CABECERAS_SEGURIDAD } from "./http.ts";

const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
};

/** Texto que vale la pena comprimir. Las fotos, las letras y los modelos (.bin) ya vienen comprimidos. */
const COMPRIMIBLES = new Set([".html", ".js", ".css", ".webmanifest", ".svg", ".json"]);
const comprimir = {
  br: (datos: Buffer) => promisify(brotliCompress)(datos, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }),
  gzip: (datos: Buffer) => promisify(gzip)(datos),
};
/** Cada texto se comprime una vez por versión del archivo. */
const comprimidos = new Map<string, { marca: string; datos: Buffer }>();

/** La mejor compresión que acepta el navegador; `q=0` significa que no la quiere. */
function codificacion(cabecera: string | string[] | undefined): keyof typeof comprimir | undefined {
  const acepta = new Set(String(cabecera ?? "").toLowerCase().split(",").filter(parte => !/;\s*q=0(\.0*)?\s*$/.test(parte)).map(parte => parte.split(";")[0].trim()));
  return acepta.has("br") ? "br" : acepta.has("gzip") ? "gzip" : undefined;
}

/** Archivos de la carpeta que no son parte de la interfaz publicada. */
const OCULTOS = new Set([".ts", ".md", ".map"]);

export async function servirEstatico(raiz: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const texto = (estado: number, mensaje: string, extra: Record<string, string> = {}) => {
    res.writeHead(estado, { ...CABECERAS_SEGURIDAD, "Content-Type": "text/plain; charset=utf-8", ...extra });
    res.end(req.method === "HEAD" ? undefined : mensaje);
  };
  if (req.method !== "GET" && req.method !== "HEAD") return texto(405, "Método no permitido", { Allow: "GET, HEAD" });

  const base = resolve(raiz);
  let ruta: string;
  try {
    ruta = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  } catch {
    return texto(400, "Ruta inválida");
  }
  if (ruta === "/sw.js") ruta = "/dist/sw.js";
  const archivo = resolve(base, "." + (ruta.endsWith("/") ? ruta + "index.html" : ruta));
  // Impide salir de frontend/ con rutas como /../../secreto, y no publica el código fuente.
  if (!archivo.startsWith(base + sep) || ruta.includes("\0") || OCULTOS.has(extname(archivo))) return texto(404, "No encontrado");

  try {
    const { mtimeMs, size } = await stat(archivo), marca = `W/"${size.toString(36)}-${Math.round(mtimeMs * 1000).toString(36)}"`;
    // «no-cache» guarda la copia pero pregunta siempre: si el archivo no cambió, se responde 304 sin volver a enviarlo.
    const comunes = { ...CABECERAS_SEGURIDAD, "Cache-Control": "no-cache", ETag: marca, Vary: "Accept-Encoding" };
    if (req.headers["if-none-match"]?.split(",").some(m => m.trim() === marca)) {
      res.writeHead(304, comunes);
      res.end();
      return;
    }
    let contenido: Buffer = await readFile(archivo);
    const forma = COMPRIMIBLES.has(extname(archivo)) ? codificacion(req.headers["accept-encoding"]) : undefined;
    if (forma) {
      const clave = forma + archivo, previo = comprimidos.get(clave);
      if (previo?.marca === marca) contenido = previo.datos;
      else comprimidos.set(clave, { marca, datos: contenido = await comprimir[forma](contenido) });
    }
    res.writeHead(200, {
      ...comunes,
      "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream",
      "Content-Length": String(contenido.length),
      ...(forma ? { "Content-Encoding": forma } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : contenido);
  } catch (error) {
    const codigo = (error as { code?: string }).code;
    if (codigo === "ENOENT" || codigo === "EISDIR" || codigo === "ENOTDIR") return texto(404, "No encontrado");
    console.error(error);
    texto(500, "Error del servidor");
  }
}
