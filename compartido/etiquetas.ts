// Textos que la interfaz muestra junto a los resultados del backend. Son datos de presentación
// (no cálculos), compartidos para que backend y frontend usen las mismas palabras.

export const NOMBRE_ORIGEN = {
  modelo_ideal: "Modelo ideal",
  medicion: "Medición",
  perfil_fabricante: "Perfil de fabricante",
} as const;

export const NOMBRE_ESCALA = {
  relativa: "Escala relativa",
  calibrada: "Escala calibrada",
} as const;

export const NOMBRE_MODO = {
  coherente: "Coherente (misma señal)",
  incoherente: "Incoherente (señales independientes)",
} as const;

export const NOMBRE_EXCITACION = {
  rosa: "ruido rosa (igual energía por octava)",
  blanca: "ruido blanco (igual energía por hercio)",
} as const;
