// Cálculos en el servidor con el mismo núcleo que usa la interfaz (core/). No necesitan sesión:
// son funciones puras. Cada resultado trae su procedencia (modelo, escala y supuestos).

import { leerEscenario } from "../../compartido/core/escenario.ts";
import { reproducirArregloAB, reproducirRetardoAB } from "../../compartido/core/escenario_motor.ts";
import { diferenciaDeFase, type EntradaFase } from "../../compartido/core/fase.ts";
import { longitudDeOnda, velocidadSonidoPorTemperatura } from "../../compartido/core/onda.ts";
import { alinearEnReceptor, type Fuente, type Receptor } from "../../compartido/core/retardo.ts";
import { nivelADistancia } from "../../compartido/core/spl.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";
import { cuerpo, type Contexto } from "../contexto.ts";
import type { Enrutador } from "../http.ts";
import { enviarJson, ErrorHttp, exigirObjeto } from "../http.ts";

/** Convierte los errores de entrada del núcleo en respuestas 400 con el campo a corregir. */
function calcular<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof ErrorDeEntrada) throw new ErrorHttp(400, error.message, { campo: error.campo });
    if (error instanceof TypeError) throw new ErrorHttp(400, "Los datos no tienen la forma esperada. Revisa la documentación de la API.");
    throw error;
  }
}

/** Cifras A/B de un escenario de retardos o de arreglos. */
export function calcularEscenario(datos: unknown) {
  const lectura = leerEscenario(JSON.stringify(datos));
  if (!lectura.escenario) throw new ErrorHttp(422, "El escenario tiene errores.", { detalles: lectura.errores });
  const e = lectura.escenario;
  const tipo = e.analisis.tipo;
  if (tipo === "retardo") return { tipo, escenario: { id: e.id, nombre: e.nombre }, resultado: calcular(() => reproducirRetardoAB(e)) };
  if (tipo === "arreglo") return { tipo, escenario: { id: e.id, nombre: e.nombre }, resultado: calcular(() => reproducirArregloAB(e)) };
  throw new ErrorHttp(422, `El servidor calcula escenarios de retardos y de arreglos; este es de tipo «${tipo}». Ábrelo en la interfaz.`);
}

export function rutasCalculos(api: Enrutador<Contexto>): void {
  const post = (ruta: string, fn: (datos: Record<string, unknown>) => unknown) =>
    api.agregar("POST", `/api/calculos/${ruta}`, async ctx => {
      const datos = exigirObjeto(await cuerpo(ctx));
      enviarJson(ctx.res, 200, calcular(() => fn(datos)));
    });

  // { temperatura: °C }
  post("velocidad-sonido", d => velocidadSonidoPorTemperatura(d.temperatura as number));

  // { frecuencia: Hz, velocidad?: m/s }
  post("longitud-onda", d => longitudDeOnda(d.frecuencia as number, (d.velocidad as number | undefined) ?? undefined));

  // { fuentes: [{ nombre, posicion: {x,y,z}, retardo? }], receptor: { nombre, posicion }, velocidad? }
  post("retardo", d => alinearEnReceptor(d.fuentes as Fuente[], d.receptor as Receptor, (d.velocidad as number | undefined) ?? undefined));

  // { frecuencia, diferenciaTiempo, fase1?, fase2?, polaridadInvertida? }
  post("fase", d => diferenciaDeFase(d as unknown as EntradaFase));

  // { nivelReferencia, distanciaReferencia, distancia, escala: "calibrada" | "relativa" }
  post("spl", d => {
    if (d.escala !== "calibrada" && d.escala !== "relativa") {
      throw new ErrorHttp(400, "La escala debe ser «calibrada» (dB SPL) o «relativa».", { campo: "escala" });
    }
    return nivelADistancia(d.nivelReferencia as number, d.distanciaReferencia as number, d.distancia as number, d.escala);
  });

  // { escenario: <contenido de un .msound.json> }
  api.agregar("POST", "/api/calculos/escenario", async ctx => {
    const datos = exigirObjeto(await cuerpo(ctx));
    enviarJson(ctx.res, 200, calcularEscenario(exigirObjeto(datos.escenario, "El escenario")));
  });
}
