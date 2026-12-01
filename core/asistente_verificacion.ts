// Asistente (Etapa 5B): comprueba SIN IA que una propuesta guardada se reproduce.
//
// Criterio de cierre de P4 en el briefing: «las cifras de una comparación A/B se reproducen sin
// IA». verificarPropuesta toma la orden guardada en `analisis.consulta`, vuelve a ejecutarla
// desde A con el motor y compara, caja por caja y receptor por receptor, con la B guardada.

import { ejecutarOrden } from "./asistente_ejecutor.ts";
import { TOLERANCIA, type Orden } from "./asistente_orden.ts";
import { exigirEscenario, type Escenario, type FuentePuntualEscenario } from "./escenario.ts";
import { reproducirRetardoAB } from "./escenario_motor.ts";

export type EstadoVerificacion = "coincide" | "no_coincide" | "sin_consulta" | "nada_que_verificar";

export interface Verificacion {
  estado: EstadoVerificacion;
  /** Una línea por diferencia encontrada (vacía si coincide). */
  diferencias: string[];
  mensaje: string;
}

const ms = (s: number) => `${(s * 1000).toFixed(6).replace(".", ",")} ms`;

/** La orden guardada en el escenario, si la hay. */
export function ordenGuardada(e: Escenario): Orden | undefined {
  const c = e.analisis.consulta;
  if (!c) return undefined;
  return {
    accion: c.accion, ...(c.receptorId ? { receptorId: c.receptorId } : {}), origen: c.origen,
    ...(c.texto !== undefined ? { texto: c.texto } : {}),
    ...(c.llegadasMedidas ? { llegadasMedidas: { ...c.llegadasMedidas } } : {}),
  };
}

export function verificarPropuesta(e: Escenario): Verificacion {
  exigirEscenario(e);
  const orden = ordenGuardada(e);
  if (!orden) {
    return { estado: "sin_consulta", diferencias: [], mensaje: "El escenario no guarda ninguna orden del asistente: no hay propuesta que rehacer." };
  }
  if (orden.accion === "evaluar_ab") {
    return { estado: "nada_que_verificar", diferencias: [], mensaje: "La orden guardada es «comparar A y B»: se evalúan A y B tal como están; no hay una B calculada que rehacer." };
  }
  if (!e.variantes.B) {
    return { estado: "no_coincide", diferencias: ["El escenario guarda la orden pero no tiene variante B."], mensaje: "No coincide." };
  }

  const rehecho = ejecutarOrden(e, orden).escenario;
  const diferencias: string[] = [];
  const guardadas = e.variantes.B.fuentes as FuentePuntualEscenario[];
  const nuevas = rehecho.variantes.B!.fuentes as FuentePuntualEscenario[];
  for (const n of nuevas) {
    const g = guardadas.find(x => x.id === n.id);
    if (!g) { diferencias.push(`Falta la caja «${n.nombre}» en la B guardada.`); continue; }
    if (g.tipo !== "puntual") { diferencias.push(`La caja «${g.nombre}» de la B guardada no es puntual.`); continue; }
    if (["x", "y", "z"].some(k => g.posicion[k as "x"] !== n.posicion[k as "x"])) diferencias.push(`La caja «${g.nombre}» cambió de posición en B.`);
    if (Math.abs(g.retardo - n.retardo) >= TOLERANCIA) {
      diferencias.push(`Caja «${g.nombre}»: la B guardada tiene ${ms(g.retardo)} y el motor da ${ms(n.retardo)}.`);
    }
  }
  for (const g of guardadas) if (!nuevas.some(n => n.id === g.id)) diferencias.push(`La B guardada tiene una caja de más: «${g.nombre}».`);

  if (diferencias.length === 0) {
    const a = reproducirRetardoAB(e), b = reproducirRetardoAB(rehecho);
    a.filas.forEach((f, i) => f.despues!.llegadas.forEach((l, k) => {
      const otra = b.filas[i].despues!.llegadas[k];
      if (Math.abs(l.tiempo - otra.tiempo) >= TOLERANCIA) diferencias.push(`${f.receptorNombre}: la llegada de «${a.nombres[l.fuente]}» no coincide.`);
    }));
  }

  return diferencias.length
    ? { estado: "no_coincide", diferencias, mensaje: `No coincide: ${diferencias.length === 1 ? "hay 1 diferencia" : `hay ${diferencias.length} diferencias`}.` }
    : { estado: "coincide", diferencias: [], mensaje: "Coincide: el motor rehace la misma B y las mismas llegadas, sin IA (tolerancia 10⁻¹² s)." };
}
