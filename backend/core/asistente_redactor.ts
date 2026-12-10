// Asistente (Etapa 5B): redacta la explicación con PLANTILLAS fijas. Solo inserta cifras del
// resultado del motor; la misma entrada da siempre el mismo texto (no depende del navegador ni
// del idioma del equipo: los números se escriben a mano con coma decimal).

import type { Analisis } from "./asistente_analisis.ts";
import type { RespuestaAsistente } from "./asistente_orden.ts";

/** s → «12,345 ms» */
export const ms = (s: number): string => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;
/** Hz → «500 Hz» o «5,1 kHz» */
export const hz = (f: number): string => (f >= 1000 ? `${(f / 1000).toFixed(1).replace(".", ",")} kHz` : `${Math.round(f)} Hz`);

const lista = (partes: string[]): string =>
  partes.length <= 1 ? partes.join("") : `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;

/** Párrafos de la explicación, en orden. */
export function explicar(r: RespuestaAsistente, a: Analisis): string[] {
  const nombreCaja = (id: string) => r.ajustes.find(x => x.fuenteId === id)?.nombre ?? id;
  const objetivo = r.filas.find(f => f.objetivo);
  const parrafos: string[] = [];

  if (r.orden.accion === "alinear_en" && objetivo) {
    const reciben = r.ajustes.filter(x => x.recibeRetardo);
    parrafos.push(reciben.length
      ? `Para que las cajas lleguen a la vez a ${objetivo.receptorNombre}, hay que añadir ${lista(reciben.map(x => `${ms(x.anadido)} a ${x.nombre}`))}.`
      : `En ${objetivo.receptorNombre} las cajas ya llegan a la vez: no hace falta añadir retardo.`);
  } else {
    parrafos.push("Comparación de A y B tal como están guardadas en el escenario.");
  }

  // Etapa 7: si el ajuste salió de llegadas medidas, se compara con lo que daría la geometría.
  if (r.base === "medicion" && r.ajusteGeometrico && objetivo) {
    const difs = r.ajustes.map(x => ({ nombre: x.nombre, d: x.anadido - (r.ajusteGeometrico![x.fuenteId] ?? 0) }));
    const mayor = difs.reduce((m, x) => (Math.abs(x.d) > Math.abs(m.d) ? x : m), difs[0]);
    parrafos.push(Math.abs(mayor.d) < 1e-6
      ? `Se usaron las llegadas medidas en ${objetivo.receptorNombre}; coinciden con la geometría.`
      : `Se usaron las llegadas medidas en ${objetivo.receptorNombre}. Con la geometría el ajuste de ${mayor.nombre} sería ${ms(Math.abs(mayor.d))} ${mayor.d > 0 ? "menor" : "mayor"}.`);
  }

  const destacadas = r.filas.filter(f => f.destacado);
  const resto = (destacadas.length ? destacadas : r.filas.filter(f => !f.objetivo));
  for (const f of resto) {
    const quien = f.primeraDespues === null ? "llegan a la vez" : `llega primero ${nombreCaja(f.primeraDespues)}`;
    const aviso = f.superaUmbralDespues ? " Pasa de 0,5 ms: conviene revisarlo." : "";
    parrafos.push(`En ${f.receptorNombre}, la separación entre llegadas pasa de ${ms(f.separacionAntes)} a ${ms(f.separacionDespues)}; ${quien}.${aviso}`);
  }

  if (r.retardoComun > 0) {
    parrafos.push(`Todas las cajas tienen al menos ${ms(r.retardoComun)} de retardo: se podría quitar esa parte a todas sin cambiar ninguna separación.`);
  }

  for (const n of a.nulos) {
    const f = r.filas.find(x => x.receptorId === n.receptorId)!;
    if (n.frecuencia !== null && (f.destacado || (!destacadas.length && !f.objetivo))) {
      parrafos.push(`Nulo ideal en ${f.receptorNombre}: cerca de ${hz(n.frecuencia)}. ${n.nota}`);
    }
  }

  const sinCota = a.sensibilidad.filter(s => s.efectoAjuste === null).map(s => s.supuesto.toLowerCase());
  if (sinCota.length) {
    parrafos.push(`No se pueden acotar: ${lista(sinCota)}. La medición que más ayudaría: ${a.mediciones[0].medicion}`);
  }
  return parrafos;
}
