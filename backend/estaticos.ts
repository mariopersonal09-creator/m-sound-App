// Sirve la interfaz (frontend/) tal como lo hacía el antiguo tools/servidor.mjs: los navegadores
// bloquean los módulos JavaScript cuando la página se abre con doble clic (file://).

import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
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
    const contenido = await readFile(archivo);
    res.writeHead(200, {
      ...CABECERAS_SEGURIDAD,
      "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream",
      "Content-Length": String(contenido.length),
      "Cache-Control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : contenido);
  } catch (error) {
    const codigo = (error as { code?: string }).code;
    if (codigo === "ENOENT" || codigo === "EISDIR" || codigo === "ENOTDIR") return texto(404, "No encontrado");
    console.error(error);
    texto(500, "Error del servidor");
  }
}
