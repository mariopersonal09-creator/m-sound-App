import { tipos, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

/** Ajustes con los que se estima la carga de cada circuito. */
export interface AjustesEnergia {
  voltaje: number;
  breaker: number;
}

export const energiaPorDefecto: AjustesEnergia = { voltaje: 120, breaker: 20 };
export const MAX_VATIOS = 20000;
/** Fracción del breaker a partir de la cual se avisa: margen habitual para cargas continuas. */
export const LIMITE_CONTINUO = 0.8;

export interface CargaDeCircuito {
  /** Vacío para los equipos con consumo que aún no tienen circuito. */
  circuito: string;
  equipos: Elemento[];
  vatios: number;
  amperios: number;
  /** Fracción del breaker ocupada (1 = 100 %). */
  uso: number;
  estado: "bien" | "alto" | "excedido" | "sin-circuito";
}

export const ajustesDeEnergia = (plano: Plano): AjustesEnergia => plano.energia ?? energiaPorDefecto;

/** Suma el consumo declarado por circuito. No inventa vatios: un equipo sin dato no cuenta. */
export function cargasPorCircuito(plano: Plano): CargaDeCircuito[] {
  const { voltaje, breaker } = ajustesDeEnergia(plano);
  const grupos = new Map<string, Elemento[]>();
  for (const elemento of plano.elementos) {
    if (!elemento.vatios) continue;
    const circuito = elemento.circuito ?? "";
    grupos.set(circuito, [...(grupos.get(circuito) ?? []), elemento]);
  }
  return [...grupos.entries()]
    // Los circuitos van en orden natural (C2 antes que C10) y lo que falta por asignar, al final.
    .sort(([a], [b]) => Number(!a) - Number(!b) || a.localeCompare(b, "es", { numeric: true }))
    .map(([circuito, equipos]) => {
      const vatios = equipos.reduce((suma, elemento) => suma + (elemento.vatios ?? 0), 0);
      const amperios = vatios / voltaje;
      const uso = amperios / breaker;
      const estado = !circuito ? "sin-circuito" as const : uso > 1 + 1e-9 ? "excedido" as const : uso > LIMITE_CONTINUO + 1e-9 ? "alto" as const : "bien" as const;
      return { circuito, equipos, vatios, amperios, uso, estado };
    });
}

const conConsumo = new Set<Tipo>(["pa", "lineArray", "sub", "monitor", "led", "cabezoteBajo", "ampliGuitarra", "chispas", "lanzallamas"]);

/** Equipos que suelen ir a la corriente y no tienen su consumo anotado. */
export const equiposSinConsumo = (plano: Plano) =>
  plano.elementos.filter(e => !e.vatios && (conConsumo.has(e.tipo) || tipos[e.tipo].grupo === "iluminacion"));

export const vatiosTotales = (plano: Plano) => plano.elementos.reduce((suma, elemento) => suma + (elemento.vatios ?? 0), 0);
