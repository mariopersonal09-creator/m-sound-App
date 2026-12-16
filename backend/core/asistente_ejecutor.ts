// Asistente (Etapa 5B): ejecuta una orden sobre un escenario con el motor de retardos.
// No calcula nada propio: usa alinearEscenario y reproducirRetardoAB (core/escenario_motor.ts),
// que a su vez usan core/retardo.ts. Aquí solo se arma la tabla de respuesta.

import { TOLERANCIA, UMBRAL_INVESTIGACION, type AjusteAsistente, type FilaAsistente, type Orden, type RespuestaAsistente } from "./asistente_orden.ts";
import { copiarEscenario, exigirEscenario, type Escenario, type FuentePuntualEscenario } from "./escenario.ts";
import { ajustesDesdeLlegadas } from "./alinear_medido.ts";
import { alinearEscenario, reproducirRetardoAB } from "./escenario_motor.ts";
import { ErrorDeEntrada } from "./validacion.ts";

/** Comprueba que la orden tenga sentido para este escenario. */
export function exigirOrden(e: Escenario, orden: Orden): Orden {
  const ids = new Set(e.receptores.map(r => r.id));
  if (orden?.accion !== "alinear_en" && orden?.accion !== "evaluar_ab") {
    throw new ErrorDeEntrada("Orden", "Orden: la acción debe ser «alinear_en» o «evaluar_ab».");
  }
  if (orden.origen !== "menu" && orden.origen !== "texto") throw new ErrorDeEntrada("Orden", "Orden: el origen debe ser «menu» o «texto».");
  if (orden.accion === "alinear_en") {
    if (!orden.receptorId) throw new ErrorDeEntrada("Orden", "Orden: falta el receptor en el que alinear.");
    if (!ids.has(orden.receptorId)) throw new ErrorDeEntrada("Orden", `Orden: no existe el receptor «${orden.receptorId}».`);
  }
  if (orden.llegadasMedidas !== undefined) {
    if (orden.accion !== "alinear_en") throw new ErrorDeEntrada("Orden", "Orden: las llegadas medidas solo sirven para «alinear_en».");
    const cajas = e.variantes.A.fuentes.map(f => f.id);
    const faltan = cajas.filter(id => !(id in orden.llegadasMedidas!));
    if (faltan.length) throw new ErrorDeEntrada("Orden", `Orden: faltan las llegadas medidas de: ${faltan.join(", ")}.`);
    for (const [id, t] of Object.entries(orden.llegadasMedidas)) {
      if (!cajas.includes(id)) throw new ErrorDeEntrada("Orden", `Orden: no existe la caja «${id}».`);
      if (!Number.isFinite(t)) throw new ErrorDeEntrada("Orden", `Orden: la llegada medida de «${id}» no es un número.`);
    }
  }
  for (const id of orden.destacar ?? []) {
    if (!ids.has(id)) throw new ErrorDeEntrada("Orden", `Orden: no existe el receptor «${id}».`);
  }
  if (e.analisis.tipo !== "retardo") {
    throw new ErrorDeEntrada("Orden", "Orden: en esta versión el asistente solo trabaja con escenarios de retardos (cajas puntuales).");
  }
  return orden;
}

/**
 * Ejecuta la orden. Devuelve el escenario con la B propuesta (nuevo; el original no cambia) y la
 * respuesta con la tabla por receptor y el ajuste de cada caja.
 */
export function ejecutarOrden(e: Escenario, orden: Orden): { escenario: Escenario; respuesta: RespuestaAsistente } {
  exigirEscenario(e);
  exigirOrden(e, orden);
  let escenario: Escenario;
  let ajusteGeometrico: Record<string, number> | undefined;
  if (orden.accion === "alinear_en") {
    // Se alinea siempre desde A, sin la B que hubiera: así repetir la orden no suma dos veces.
    const soloA = copiarEscenario(e);
    delete soloA.variantes.B;
    escenario = alinearEscenario(soloA, orden.receptorId!, orden.origen, orden.texto);
    if (orden.llegadasMedidas) {
      // Etapa 7: el ajuste sale de lo MEDIDO (máx − t). Se guarda la geometría para comparar.
      const medido = ajustesDesdeLlegadas(orden.llegadasMedidas);
      ajusteGeometrico = {};
      for (const f of escenario.variantes.B!.fuentes as FuentePuntualEscenario[]) {
        const inicial = (soloA.variantes.A.fuentes.find(x => x.id === f.id) as FuentePuntualEscenario).retardo;
        ajusteGeometrico[f.id] = f.retardo - inicial;
        f.retardo = inicial + medido[f.id];
      }
      escenario.analisis.consulta = { ...escenario.analisis.consulta!, llegadasMedidas: { ...orden.llegadasMedidas } };
      exigirEscenario(escenario);
    }
  } else {
    if (!e.variantes.B) throw new ErrorDeEntrada("Orden", "Orden: para comparar A y B el escenario necesita una variante B.");
    escenario = copiarEscenario(e);
    escenario.analisis.consulta = { accion: "evaluar_ab", origen: orden.origen, ...(orden.texto !== undefined ? { texto: orden.texto } : {}) };
  }

  const r = reproducirRetardoAB(escenario);
  const destacar = new Set(orden.destacar ?? []);
  const llegadas = (ev: (typeof r.filas)[number]["antes"]) =>
    ev.llegadas.map(l => ({ fuenteId: l.fuente, nombre: r.nombres[l.fuente] ?? l.fuente, tiempo: l.tiempo }));
  const filas: FilaAsistente[] = r.filas.map(f => {
    const despues = f.despues!;
    return {
      receptorId: f.receptorId, receptorNombre: f.receptorNombre,
      objetivo: f.receptorId === orden.receptorId, destacado: destacar.has(f.receptorId),
      llegadasAntes: llegadas(f.antes), llegadasDespues: llegadas(despues),
      separacionAntes: f.antes.separacion, separacionDespues: despues.separacion,
      cambio: despues.separacion - f.antes.separacion,
      primeraDespues: despues.separacion < TOLERANCIA ? null : despues.primera,
      superaUmbralDespues: despues.separacion > UMBRAL_INVESTIGACION,
    };
  });

  const A = escenario.variantes.A.fuentes as FuentePuntualEscenario[];
  const B = escenario.variantes.B!.fuentes as FuentePuntualEscenario[];
  const ajustes: AjusteAsistente[] = B.map(fb => {
    const inicial = A.find(fa => fa.id === fb.id)?.retardo ?? 0;
    const anadido = fb.retardo - inicial;
    return { fuenteId: fb.id, nombre: fb.nombre, inicial, anadido, total: fb.retardo, recibeRetardo: anadido > TOLERANCIA };
  });
  const minimoTotal = Math.min(...ajustes.map(a => a.total));

  return {
    escenario,
    respuesta: {
      orden, filas, ajustes,
      recibenRetardo: ajustes.filter(a => a.recibeRetardo).map(a => a.fuenteId),
      retardoComun: minimoTotal > TOLERANCIA ? minimoTotal : 0,
      base: ajusteGeometrico ? "medicion" : "geometria",
      ...(ajusteGeometrico ? { ajusteGeometrico } : {}),
      procedencia: ajusteGeometrico
        ? { ...r.procedencia, origen: "medicion", supuestos: [`El ajuste salió de las llegadas MEDIDAS en el receptor objetivo (máx − t), no de la geometría.`, ...r.procedencia.supuestos] }
        : r.procedencia,
    },
  };
}
