// Servicios de cálculo para la interfaz: POST /api/servicios/<grupo>/<nombre>.
// El cuerpo es { args: [...] } y la respuesta es el resultado, ambos con el códec compartido
// (compartido/codec.ts) para conservar NaN, Infinity y arreglos tipados. No necesitan sesión.

import { codificar, decodificar } from "../../compartido/codec.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";
import type { Contexto } from "../contexto.ts";
import type { Enrutador } from "../http.ts";
import { CABECERAS_SEGURIDAD, ErrorHttp } from "../http.ts";
import { servicios } from "../../compartido/servicios/registro.ts";

type Funcion = (...args: unknown[]) => unknown;

async function leerCuerpo(ctx: Contexto): Promise<unknown[]> {
  if (!/^application\/json\b/i.test(ctx.req.headers["content-type"] ?? "")) {
    throw new ErrorHttp(415, "El cuerpo debe ser JSON (Content-Type: application/json).");
  }
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of ctx.req as AsyncIterable<Buffer>) {
    total += parte.length;
    if (total > ctx.config.limiteCuerpoBytes) throw new ErrorHttp(413, "El cuerpo es demasiado grande.");
    partes.push(parte);
  }
  let datos: unknown;
  try {
    datos = decodificar(Buffer.concat(partes).toString("utf8") || "{}");
  } catch {
    throw new ErrorHttp(400, "El cuerpo no es un JSON válido.");
  }
  const args = (datos as { args?: unknown }).args ?? [];
  if (!Array.isArray(args)) throw new ErrorHttp(400, "«args» debe ser una lista.");
  return args;
}

export function rutasServicios(api: Enrutador<Contexto>): void {
  api.agregar("POST", "/api/servicios/:grupo/:nombre", async (ctx, { grupo, nombre }) => {
    const grupoServicios = Object.hasOwn(servicios, grupo) ? (servicios as Record<string, Record<string, Funcion>>)[grupo] : undefined;
    const funcion = grupoServicios && Object.hasOwn(grupoServicios, nombre) ? grupoServicios[nombre] : undefined;
    if (!funcion) throw new ErrorHttp(404, `No existe el servicio «${grupo}/${nombre}».`);
    const args = await leerCuerpo(ctx);
    let resultado: unknown;
    try {
      resultado = await funcion(...args);
    } catch (error) {
      if (error instanceof ErrorHttp) throw error;
      if (error instanceof ErrorDeEntrada) throw new ErrorHttp(400, error.message, { campo: error.campo });
      if (error instanceof TypeError) {
        console.error(error);
        throw new ErrorHttp(400, "Los datos no tienen la forma esperada.");
      }
      // Errores del núcleo con mensaje para la persona (archivo inválido, combinación imposible…).
      if (error instanceof Error) throw new ErrorHttp(422, error.message);
      throw error;
    }
    const cuerpo = codificar(resultado === undefined ? null : resultado);
    ctx.res.writeHead(200, { ...CABECERAS_SEGURIDAD, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    ctx.res.end(cuerpo);
  });
}
