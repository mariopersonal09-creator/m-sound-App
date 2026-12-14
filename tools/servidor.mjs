// Servidor local mínimo, sin dependencias, para abrir la interfaz en el navegador.
// Solo escucha en 127.0.0.1 (este equipo); no es accesible desde la red.
//
// Uso (desde msound-app):  npm run app    →  abre http://127.0.0.1:5173
//
// Por qué hace falta: los navegadores bloquean los módulos JavaScript (import/export)
// cuando la página se abre con doble clic (file://).

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { atenderApi } from "../backend/retardos.mjs";

const RAIZ = fileURLToPath(new URL("../app/", import.meta.url));
const PUERTO = Number(process.env.PORT) || 5173;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

export function crearServidor() {
  return createServer(atender);
}

async function atender(peticion, respuesta) {
  try {
    const url = new URL(peticion.url ?? "/", "http://x");
    if (url.pathname.startsWith("/api/")) return await atenderApi(peticion, respuesta, url);
    const ruta = url.pathname === "/sw.js" ? "/dist/sw.js" : decodeURIComponent(url.pathname);
    const archivo = resolve(RAIZ, "." + (ruta.endsWith("/") ? ruta + "index.html" : ruta));
    // Impide salir de la carpeta app/ con rutas como /../../secreto.
    if (archivo !== RAIZ && !archivo.startsWith(resolve(RAIZ) + sep)) throw Object.assign(Error(), { code: "ENOENT" });
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    respuesta.end(contenido);
  } catch (error) {
    const noExiste = error?.code === "ENOENT" || error?.code === "EISDIR";
    respuesta.writeHead(noExiste ? 404 : 500, { "Content-Type": "text/plain; charset=utf-8" });
    respuesta.end(noExiste ? "No encontrado" : "Error del servidor");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  crearServidor().listen(PUERTO, "127.0.0.1", () => {
    console.log(`M Sound en http://127.0.0.1:${PUERTO}  (Ctrl+C para detener)`);
  });
}
