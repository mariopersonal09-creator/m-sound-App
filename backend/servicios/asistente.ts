// Servicios del asistente de retardos sin IA (frontend/asistente.html): entender la pregunta,
// ejecutar la orden, analizar, redactar la explicación y verificar la propuesta.

import { llegadasMedidasEn } from "../core/alinear_medido.ts";
import { analizar } from "../core/asistente_analisis.ts";
import { ejecutarOrden } from "../core/asistente_ejecutor.ts";
import { interpretar as interpretarTexto } from "../core/asistente_interprete.ts";
import type { Orden } from "../core/asistente_orden.ts";
import { explicar } from "../core/asistente_redactor.ts";
import { verificarPropuesta } from "../core/asistente_verificacion.ts";
import type { Escenario } from "../core/escenario.ts";
import { leerMedicion as leerArchivoMedicion, type Medicion } from "../core/medicion.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";

/** Convierte una pregunta escrita en una orden (o explica por qué hay que usar el menú). */
export const interpretar = (texto: string, receptores: Escenario["receptores"]) => interpretarTexto(texto, receptores);

/** Lee una sesión .msound-medicion.json para usar sus llegadas medidas. */
export const leerMedicion = (texto: string) => leerArchivoMedicion(texto);

export function responder(e: {
  escenario: Escenario; orden: Orden; cotas: { velocidad: number; posicion: number }; medicion?: Medicion; usarMedido: boolean;
}) {
  if (!(e.cotas.velocidad >= 0)) throw new ErrorDeEntrada("Cota de c", "Cota de c (m/s): debe ser 0 o mayor.");
  if (!(e.cotas.posicion >= 0)) throw new ErrorDeEntrada("Cota de posiciones", "Cota de posiciones (m): debe ser 0 o mayor.");
  // Etapa 7: si hay sesión de medición y el receptor objetivo tiene una toma de cada caja, la
  // orden lleva esas llegadas y el ajuste sale de lo medido. Si no, se dice por qué.
  let orden = e.orden, nota: string | undefined;
  if (e.medicion && e.usarMedido && orden.accion === "alinear_en" && orden.receptorId) {
    const l = llegadasMedidasEn(e.medicion, e.escenario, orden.receptorId);
    if (l.tipo === "completas") orden = { ...orden, llegadasMedidas: l.llegadas };
    else nota = `Se usó la geometría: ${l.motivo}`;
  }
  const { escenario, respuesta } = ejecutarOrden(e.escenario, orden);
  const analisis = analizar(e.escenario, orden, e.cotas);
  return {
    propuesta: orden.accion === "alinear_en" ? escenario : undefined,
    respuesta, analisis, explicacion: explicar(respuesta, analisis), nota,
  };
}

export const verificar = (e: Escenario) => verificarPropuesta(e);
