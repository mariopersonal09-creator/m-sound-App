// Velocidad del sonido y longitud de onda.

import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "./validacion.ts";

export interface VelocidadSonido {
  /** m/s */
  velocidad: number;
  procedencia: Procedencia;
}

/**
 * Velocidad aproximada del sonido en aire seco: c ≈ 331,3 + 0,606·T (T en °C).
 * Es una aproximación lineal válida cerca de temperatura ambiente; fuera de ese rango
 * pierde precisión. No se fija un rango de corte porque el briefing no lo da: solo se
 * rechaza lo físicamente imposible (c ≤ 0).
 */
export function velocidadSonidoPorTemperatura(temperaturaC: number): VelocidadSonido {
  exigirFinito(temperaturaC, "Temperatura (°C)");
  const velocidad = 331.3 + 0.606 * temperaturaC;
  if (velocidad <= 0) {
    throw new ErrorDeEntrada("Temperatura (°C)", "Temperatura (°C): da una velocidad del sonido no positiva.");
  }
  return {
    velocidad,
    procedencia: procedencia("modelo_ideal", "calibrada", [
      "Aire seco y homogéneo.",
      "Aproximación lineal c ≈ 331,3 + 0,606·T, válida cerca de temperatura ambiente.",
    ]),
  };
}

export interface LongitudDeOnda {
  /** λ en m */
  lambda: number;
  /** λ/2 en m */
  mediaLambda: number;
  /** λ/4 en m */
  cuartoLambda: number;
  procedencia: Procedencia;
}

/** λ = c / f. Frecuencia en Hz y velocidad en m/s (por defecto 343 m/s). */
export function longitudDeOnda(frecuencia: number, velocidad = VELOCIDAD_SONIDO_DEFECTO): LongitudDeOnda {
  exigirPositivo(frecuencia, "Frecuencia (Hz)");
  exigirPositivo(velocidad, "Velocidad del sonido (m/s)");
  const lambda = velocidad / frecuencia;
  return {
    lambda,
    mediaLambda: lambda / 2,
    cuartoLambda: lambda / 4,
    procedencia: procedencia("modelo_ideal", "calibrada", [`Velocidad del sonido ${velocidad} m/s.`]),
  };
}
