// Registro, inicio y cierre de sesión.

import type { Usuario } from "../almacen.ts";
import {
  cookieBorrada, cookieSesion, hashToken, nuevoToken, protegerContrasena, validarContrasena,
  validarNombreUsuario, verificarContrasena, verificarRelleno,
} from "../auth.ts";
import { cuerpo, exigirUsuario, type Contexto } from "../contexto.ts";
import type { Enrutador } from "../http.ts";
import { enviarJson, ErrorHttp, exigirObjeto } from "../http.ts";

const publico = (u: Usuario) => ({ usuario: u.usuario, creado: u.creado, nombreCompleto: u.nombreCompleto, correo: u.correo });

async function abrirSesion(ctx: Contexto, usuario: Usuario, estado: number): Promise<void> {
  const token = nuevoToken();
  await ctx.almacen.guardarSesion(hashToken(token), { usuarioId: usuario.id, expira: Date.now() + ctx.config.duracionSesionMs });
  enviarJson(ctx.res, estado, { usuario: publico(usuario) }, {
    "Set-Cookie": cookieSesion(token, ctx.config.duracionSesionMs, ctx.config.cookieSegura),
  });
}

export function rutasAuth(api: Enrutador<Contexto>): void {
  api.agregar("POST", "/api/auth/registro", async ctx => {
    const datos = exigirObjeto(await cuerpo(ctx));
    const usuario = validarNombreUsuario(datos.usuario);
    const contrasena = validarContrasena(datos.contrasena);
    const nombreCompleto = typeof datos.nombreCompleto === "string" ? datos.nombreCompleto.trim() : "";
    const correo = typeof datos.correo === "string" ? datos.correo.trim().toLowerCase() : "";
    if (!nombreCompleto || nombreCompleto.length > 120 || /[\x00-\x1f]/.test(nombreCompleto)) {
      throw new ErrorHttp(400, "Escribe tu nombre completo.", { campo: "nombreCompleto" });
    }
    if (correo.length > 254 || !/^[^\s@<>,;:"()]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(correo)) {
      throw new ErrorHttp(400, "Escribe un correo electrónico válido.", { campo: "correo" });
    }
    const creado = await ctx.almacen.crearUsuario({ usuario, nombreCompleto, correo, ...(await protegerContrasena(contrasena)) });
    await abrirSesion(ctx, creado, 201);
  });

  api.agregar("POST", "/api/auth/entrar", async ctx => {
    const datos = exigirObjeto(await cuerpo(ctx));
    if (typeof datos.usuario !== "string" || typeof datos.contrasena !== "string") {
      throw new ErrorHttp(400, "Escribe el usuario y la contraseña.");
    }
    const nombre = datos.usuario.trim().toLowerCase();
    const clave = `${nombre}|${ctx.req.socket.remoteAddress ?? ""}`;
    const espera = ctx.limitador.espera(clave);
    if (espera > 0) {
      const minutos = Math.ceil(espera / 60_000);
      throw new ErrorHttp(429, `Demasiados intentos fallidos. Vuelve a intentarlo en ${minutos} min.`);
    }
    const usuario = await ctx.almacen.buscarUsuario(nombre);
    const valida = usuario
      ? await verificarContrasena(datos.contrasena, usuario.hash, usuario.sal)
      : await verificarRelleno(datos.contrasena);
    if (!usuario || !valida) {
      ctx.limitador.fallo(clave);
      throw new ErrorHttp(401, "Usuario o contraseña incorrectos.");
    }
    ctx.limitador.exito(clave);
    await abrirSesion(ctx, usuario, 200);
  });

  api.agregar("POST", "/api/auth/salir", async ctx => {
    if (ctx.sesion) await ctx.almacen.borrarSesion(ctx.sesion);
    enviarJson(ctx.res, 204, undefined, { "Set-Cookie": cookieBorrada(ctx.config.cookieSegura) });
  });

  api.agregar("GET", "/api/auth/yo", ctx => {
    enviarJson(ctx.res, 200, { usuario: publico(exigirUsuario(ctx)) });
  });
}
