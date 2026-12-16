// Lo que recibe cada manejador de la API.

import type { IncomingMessage, ServerResponse } from "node:http";
import type { Almacen, Usuario } from "./almacen.ts";
import type { LimitadorIntentos } from "./auth.ts";
import type { Configuracion } from "./config.ts";
import { ErrorHttp, leerJson } from "./http.ts";

export interface Contexto {
  req: IncomingMessage;
  res: ServerResponse;
  config: Configuracion;
  almacen: Almacen;
  limitador: LimitadorIntentos;
  /** Usuario con sesión iniciada, o null. */
  usuario: Usuario | null;
  /** SHA-256 del token de la sesión actual, si hay. */
  sesion: string | null;
}

export function exigirUsuario(ctx: Contexto): Usuario {
  if (!ctx.usuario) throw new ErrorHttp(401, "Inicia sesión para usar esta función.");
  return ctx.usuario;
}

export const cuerpo = (ctx: Contexto): Promise<unknown> => leerJson(ctx.req, ctx.config.limiteCuerpoBytes);
