// Arma el servidor: API en /api/* y la interfaz (frontend/) en el resto de rutas.

import { createServer, type Server } from "node:http";
import { atenderApi } from "./retardos.mjs";
import { Almacen } from "./almacen.ts";
import { hashToken, LimitadorIntentos, NOMBRE_COOKIE } from "./auth.ts";
import type { Configuracion } from "./config.ts";
import type { Contexto } from "./contexto.ts";
import { servirEstatico } from "./estaticos.ts";
import { Enrutador, enviarError, enviarJson, ErrorHttp, exigirMismoOrigen, leerCookies } from "./http.ts";
import { rutasAuth } from "./rutas/auth.ts";
import { rutasCalculos } from "./rutas/calculos.ts";
import { rutasDocumentos } from "./rutas/documentos.ts";
import { rutasSalud } from "./rutas/salud.ts";
import { rutasServicios } from "./rutas/servicios.ts";

export function crearApi(): Enrutador<Contexto> {
  const api = new Enrutador<Contexto>();
  rutasSalud(api);
  rutasAuth(api);
  rutasDocumentos(api);
  rutasCalculos(api);
  rutasServicios(api);
  return api;
}

export function crearServidor(config: Configuracion): { servidor: Server; almacen: Almacen } {
  const almacen = new Almacen(config.carpetaDatos);
  const limitador = new LimitadorIntentos();
  const api = crearApi();

  const servidor = createServer(async (req, res) => {
    let ruta: string;
    try {
      ruta = new URL(req.url ?? "/", "http://x").pathname;
    } catch {
      enviarJson(res, 400, { error: "Ruta inválida." });
      return;
    }
    if (ruta !== "/api" && !ruta.startsWith("/api/")) {
      await servirEstatico(config.carpetaFrontend, req, res);
      return;
    }

    try {
      const metodo = req.method ?? "GET";
      if (metodo !== "GET" && metodo !== "HEAD") exigirMismoOrigen(req);
      if (ruta === "/api/v1/retardos/alinear") {
        await atenderApi(req, res, new URL(req.url!, "http://localhost"));
        return;
      }
      const busqueda = api.buscar(metodo, ruta);
      if (busqueda.tipo === "no_encontrada") throw new ErrorHttp(404, "Ruta de la API desconocida.");
      if (busqueda.tipo === "metodo_no_permitido") {
        enviarJson(res, 405, { error: "Método no permitido." }, { Allow: busqueda.permitidos.join(", ") });
        return;
      }

      const token = leerCookies(req).get(NOMBRE_COOKIE);
      const sesion = token ? hashToken(token) : null;
      const datosSesion = sesion ? await almacen.leerSesion(sesion) : undefined;
      const usuario = datosSesion ? (await almacen.usuarioPorId(datosSesion.usuarioId)) ?? null : null;

      const ctx: Contexto = { req, res, config, almacen, limitador, usuario, sesion: usuario ? sesion : null };
      await busqueda.manejar(ctx, busqueda.parametros);
    } catch (error) {
      if (!res.headersSent) enviarError(res, error);
      else res.destroy();
    }
  });

  // Que una petición lenta o colgada no ocupe el servidor para siempre.
  servidor.requestTimeout = 60_000;
  servidor.headersTimeout = 20_000;
  return { servidor, almacen };
}
