// Planos del Stage Plot (.msound-stage.json) y escenarios (.msound.json) de cada usuario.
// Cada usuario solo ve, cambia y borra los suyos.

import { leerEscenario } from "../../compartido/core/escenario.ts";
import { esIdValido, type TipoDocumento } from "../almacen.ts";
import { cuerpo, exigirUsuario, type Contexto } from "../contexto.ts";
import type { Enrutador } from "../http.ts";
import { enviarJson, ErrorHttp, exigirObjeto } from "../http.ts";
import { calcularEscenario } from "./calculos.ts";

interface Tipo {
  ruta: TipoDocumento;
  singular: string;
  /** Lanza ErrorHttp 422 si el contenido no es válido. */
  validar: (contenido: Record<string, unknown>) => void;
}

/**
 * Comprobación ligera del plano: formato y versión. La validación completa la hace la interfaz
 * (frontend/stage-plot-modelo.ts) al abrirlo, igual que con un archivo descargado.
 */
function validarPlano(c: Record<string, unknown>): void {
  if (c.formato !== "msound-stage-plot") throw new ErrorHttp(422, "El contenido no es un plano de escenario de M-Sound.");
  if (c.version !== 1 && c.version !== 2 && c.version !== 3) throw new ErrorHttp(422, "Se admiten planos de las versiones 1 a 3.");
}

function validarEscenario(c: Record<string, unknown>): void {
  const lectura = leerEscenario(JSON.stringify(c));
  if (!lectura.escenario) throw new ErrorHttp(422, "El escenario tiene errores.", { detalles: lectura.errores });
}

const TIPOS: Tipo[] = [
  { ruta: "planos", singular: "plano", validar: validarPlano },
  { ruta: "escenarios", singular: "escenario", validar: validarEscenario },
];

function leerNombre(valor: unknown, contenido: Record<string, unknown> | undefined, obligatorio: boolean): string | undefined {
  if (valor === undefined) {
    if (!obligatorio) return undefined;
    const propio = typeof contenido?.nombre === "string" ? contenido.nombre.trim() : "";
    return (propio || "Sin nombre").slice(0, 120);
  }
  if (typeof valor !== "string" || !valor.trim()) throw new ErrorHttp(400, "El nombre debe ser un texto no vacío.", { campo: "nombre" });
  if (valor.trim().length > 120) throw new ErrorHttp(400, "El nombre no puede pasar de 120 caracteres.", { campo: "nombre" });
  return valor.trim();
}

/** El cliente puede elegir el ID de un plano para reenviar el alta sin duplicarla. Sin ID lo pone el servidor. */
function leerId(valor: unknown): string | undefined {
  if (valor === undefined || valor === null) return undefined;
  const id = typeof valor === "string" ? valor.toLowerCase() : "";
  if (!esIdValido(id)) throw new ErrorHttp(422, "El ID del plano debe ser un UUID.", { campo: "id" });
  return id;
}

export function rutasDocumentos(api: Enrutador<Contexto>): void {
  for (const tipo of TIPOS) {
    const base = `/api/${tipo.ruta}`;
    const noExiste = () => new ErrorHttp(404, `No existe ese ${tipo.singular} en tu cuenta.`);

    api.agregar("GET", base, async ctx => {
      const usuario = exigirUsuario(ctx);
      enviarJson(ctx.res, 200, { documentos: await ctx.almacen.listar(usuario.id, tipo.ruta) });
    });

    api.agregar("POST", base, async ctx => {
      const usuario = exigirUsuario(ctx);
      const datos = exigirObjeto(await cuerpo(ctx));
      const contenido = exigirObjeto(datos.contenido, "El contenido");
      tipo.validar(contenido);
      const nombre = leerNombre(datos.nombre, contenido, true)!;
      const id = tipo.ruta === "planos" ? leerId(datos.id) : undefined;
      const { documento, nuevo } = await ctx.almacen.crear(usuario.id, tipo.ruta, nombre, contenido, ctx.config.maxDocumentos, id);
      enviarJson(ctx.res, nuevo ? 201 : 200, { documento });
    });

    api.agregar("GET", `${base}/:id`, async (ctx, { id }) => {
      const usuario = exigirUsuario(ctx);
      const leido = await ctx.almacen.leer(usuario.id, tipo.ruta, id);
      if (!leido) throw noExiste();
      enviarJson(ctx.res, 200, leido);
    });

    api.agregar("PUT", `${base}/:id`, async (ctx, { id }) => {
      const usuario = exigirUsuario(ctx);
      const datos = exigirObjeto(await cuerpo(ctx));
      const contenido = datos.contenido === undefined ? undefined : exigirObjeto(datos.contenido, "El contenido");
      if (contenido) tipo.validar(contenido);
      const nombre = leerNombre(datos.nombre, contenido, false);
      if (nombre === undefined && contenido === undefined) throw new ErrorHttp(400, "Envía un nombre o un contenido nuevo.");
      const documento = await ctx.almacen.actualizar(usuario.id, tipo.ruta, id, { nombre, contenido });
      if (!documento) throw noExiste();
      enviarJson(ctx.res, 200, { documento });
    });

    api.agregar("DELETE", `${base}/:id`, async (ctx, { id }) => {
      const usuario = exigirUsuario(ctx);
      if (!(await ctx.almacen.borrar(usuario.id, tipo.ruta, id))) throw noExiste();
      enviarJson(ctx.res, 204);
    });
  }

  // Cifras A/B de un escenario guardado, calculadas con el mismo motor de core/.
  api.agregar("GET", "/api/escenarios/:id/ab", async (ctx, { id }) => {
    const usuario = exigirUsuario(ctx);
    const leido = await ctx.almacen.leer(usuario.id, "escenarios", id);
    if (!leido) throw new ErrorHttp(404, "No existe ese escenario en tu cuenta.");
    enviarJson(ctx.res, 200, calcularEscenario(leido.contenido));
  });
}
