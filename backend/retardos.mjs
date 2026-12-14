import { leerEscenario } from "../compartido/core/escenario.ts";
import { alinearEscenario, reproducirRetardoAB } from "../compartido/core/escenario_motor.ts";
import { ErrorDeEntrada } from "../compartido/core/validacion.ts";

const MAX_BYTES = 1024 * 1024;
const MAX_LLEGADAS = 20_000;

export function calcularRetardos(escenario, receptorId) {
  if (escenario.analisis.tipo !== "retardo") {
    return { errores: ["Se requiere un escenario de tipo retardo."] };
  }
  receptorId ??= escenario.analisis.receptorAlineacionId;
  if (!receptorId) return { errores: ["Indica receptorId para alinear las cajas."] };
  if (escenario.variantes.A.fuentes.length * escenario.receptores.length > MAX_LLEGADAS) {
    return { estado: 413, errores: ["El piloto admite hasta 20.000 pares de fuente y receptor."] };
  }
  const propuesta = alinearEscenario(escenario, receptorId);
  return {
    receptorId,
    unidades: { tiempo: "s", distancia: "m", velocidad: "m/s" },
    propuesta,
    resultado: reproducirRetardoAB(propuesta),
  };
}

function responder(res, estado, datos) {
  const cuerpo = JSON.stringify(datos, (_, valor) => {
    if (typeof valor === "number" && !Number.isFinite(valor)) {
      throw new ErrorDeEntrada("Resultado", "El cálculo excede el rango numérico.");
    }
    return valor;
  });
  res.writeHead(estado, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(cuerpo);
}

export async function atenderApi(req, res, url) {
  if (url.pathname !== "/api/v1/retardos/alinear") {
    return responder(res, 404, { errores: ["Ruta de API desconocida."] });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return responder(res, 405, { errores: ["Usa POST para calcular retardos."] });
  }
  if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return responder(res, 415, { errores: ["Se requiere application/json."] });
  }

  try {
    const partes = [];
    let bytes = 0;
    for await (const parte of req.iterator({ destroyOnReturn: false })) {
      bytes += parte.length;
      if (bytes > MAX_BYTES) {
        req.resume();
        return responder(res, 413, { errores: ["El escenario supera 1 MiB."] });
      }
      partes.push(parte);
    }
    const texto = Buffer.concat(partes).toString("utf8").replace(/^\uFEFF/, "");
    const { escenario, errores } = leerEscenario(texto);
    if (!escenario) {
      return responder(res, errores[0]?.startsWith("(archivo)") ? 400 : 422, { errores });
    }
    const datos = calcularRetardos(escenario, url.searchParams.get("receptorId"));
    if (datos.errores) return responder(res, datos.estado ?? 422, { errores: datos.errores });
    responder(res, 200, datos);
  } catch (error) {
    if (req.aborted) return;
    if (error instanceof ErrorDeEntrada) {
      return responder(res, 422, { errores: [error.message] });
    }
    responder(res, 500, { errores: ["No se pudo procesar el escenario."] });
  }
}
