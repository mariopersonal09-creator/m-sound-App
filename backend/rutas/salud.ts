import type { Enrutador } from "../http.ts";
import { enviarJson } from "../http.ts";
import type { Contexto } from "../contexto.ts";

export const VERSION_API = 1;

export function rutasSalud(api: Enrutador<Contexto>): void {
  api.agregar("GET", "/api/salud", ({ res }) => {
    enviarJson(res, 200, { estado: "ok", servicio: "msound-backend", versionApi: VERSION_API, hora: new Date().toISOString() });
  });
}
