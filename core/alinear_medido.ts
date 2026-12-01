// Alinear con LLEGADAS MEDIDAS. Etapa 7.
//
// Si en el receptor objetivo hay una toma con lazo de cada caja sola, el retardo que iguala las
// llegadas se puede sacar directamente de lo medido, sin depender de la geometría:
//   ajuste_i = máx(t_medida) − t_medida_i
// (la misma regla de core/retardo.ts, con tiempos medidos en vez de r/c + τ). Las llegadas
// medidas ya incluyen la latencia propia de cada caja y el retardo que tenía puesto en el DSP.
// El asistente guarda esas llegadas en la orden para poder rehacer la propuesta sin la sesión.

import type { Escenario } from "./escenario.ts";
import { compararLlegadas, type Medicion } from "./medicion.ts";

export type LlegadasEnReceptor =
  | { tipo: "completas"; llegadas: Record<string, number>; tomas: Record<string, string> }
  | { tipo: "incompletas"; motivo: string };

/** Llegadas medidas de cada caja de la variante A en un receptor (la última toma de cada caja). */
export function llegadasMedidasEn(m: Medicion, e: Escenario, receptorId: string): LlegadasEnReceptor {
  const r = compararLlegadas(m, e, "A");
  const aqui = r.llegadas.filter(x => x.punto === receptorId);
  const llegadas: Record<string, number> = {}, tomas: Record<string, string> = {};
  for (const x of aqui) { llegadas[x.cajaId] = x.medida; tomas[x.cajaId] = x.tomaId; }
  const faltan = e.variantes.A.fuentes.filter(f => !(f.id in llegadas)).map(f => f.nombre);
  if (faltan.length) {
    const receptor = e.receptores.find(x => x.id === receptorId)?.nombre ?? receptorId;
    return { tipo: "incompletas", motivo: `En ${receptor} faltan tomas con lazo de: ${faltan.join(", ")}.` };
  }
  return { tipo: "completas", llegadas, tomas };
}

/** ajuste_i = máx(t) − t_i, por ID de caja (s). */
export function ajustesDesdeLlegadas(llegadas: Record<string, number>): Record<string, number> {
  const ultima = Math.max(...Object.values(llegadas));
  return Object.fromEntries(Object.entries(llegadas).map(([id, t]) => [id, ultima - t]));
}
