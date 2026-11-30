// Procedencia de cada resultado. Condición permanente del proyecto: todo resultado dice
// de dónde viene (medición, perfil de fabricante o modelo ideal) y si su escala es
// relativa o calibrada, junto con los supuestos que lo hacen válido.

export type Origen = "modelo_ideal" | "medicion" | "perfil_fabricante";
export type Escala = "relativa" | "calibrada";

export interface Procedencia {
  origen: Origen;
  escala: Escala;
  /** Supuestos en lenguaje claro, para mostrarlos junto al resultado. */
  supuestos: string[];
}

export function procedencia(origen: Origen, escala: Escala, supuestos: string[]): Procedencia {
  return { origen, escala, supuestos: [...supuestos] };
}

export const NOMBRE_ORIGEN: Record<Origen, string> = {
  modelo_ideal: "Modelo ideal",
  medicion: "Medición",
  perfil_fabricante: "Perfil de fabricante",
};

export const NOMBRE_ESCALA: Record<Escala, string> = {
  relativa: "Escala relativa",
  calibrada: "Escala calibrada",
};
