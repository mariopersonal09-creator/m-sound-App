// Mapa de nivel de VARIAS cajas sobre la malla de audiencia (Etapa 3).
//
// En cada punto se suman las cajas con core/interferencia.ts, de forma coherente o
// incoherente, a una frecuencia o en una banda. Devuelve el mismo tipo `Mapa` que el mapa
// de una caja, para reutilizar `porcentajeEnRango` y la vista.

import { exigirBanda, exigirExcitacion, NOMBRE_EXCITACION, type BandaFrecuencia, type Excitacion } from "./bandas.ts";
import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import {
  cuadraticaEnBanda, cuadraticaTotal, exigirFuentes, exigirModo, nivelDesdeCuadratica, procedenciaSuma,
  puntosParaBanda, contribuciones, type Contribucion, type FuenteCoherente, type ModoSuma,
} from "./interferencia.ts";
import { puntosDeMalla, type Malla, type Mapa } from "./mapa.ts";
import { ErrorDeEntrada, exigirPositivo } from "./validacion.ts";

/** Límite de trabajo: puntos de la malla × frecuencias evaluadas por punto. */
export const MAXIMO_EVALUACIONES = 20_000_000;

export type Espectro =
  | { tipo: "frecuencia"; frecuencia: number }
  | { tipo: "banda"; banda: BandaFrecuencia; excitacion: Excitacion };

export interface MapaVarias extends Mapa {
  modo: ModoSuma;
  espectro: Espectro;
}

function exigirEspectro(e: Espectro): Espectro {
  if (e?.tipo === "frecuencia") exigirPositivo(e.frecuencia, "Frecuencia (Hz)");
  else if (e?.tipo === "banda") { exigirBanda(e.banda); exigirExcitacion(e.excitacion); }
  else throw new ErrorDeEntrada("Espectro", "Espectro: elige una frecuencia o una banda.");
  return e;
}

function contribucionesONulo(fuentes: FuenteCoherente[], punto: { x: number; y: number; z: number }, c: number): Contribucion[] | undefined {
  // Un punto sobre una caja no tiene nivel definido (r = 0): se marca NaN, como en el mapa de una caja.
  if (fuentes.some(f => f.posicion.x === punto.x && f.posicion.y === punto.y && f.posicion.z === punto.z)) return undefined;
  return contribuciones(fuentes, punto, c);
}

export function mapaVariasCajas(
  fuentes: FuenteCoherente[], malla: Malla, espectro: Espectro, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
): MapaVarias {
  exigirFuentes(fuentes);
  exigirEspectro(espectro);
  exigirModo(modo);
  exigirPositivo(c, "Velocidad del sonido (m/s)");
  const { xs, ys } = puntosDeMalla(malla);
  const total = xs.length * ys.length;

  // Calcula primero las contribuciones para estimar el trabajo antes del bucle caro.
  const todas: (Contribucion[] | undefined)[] = new Array(total);
  let evaluaciones = 0;
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const ks = contribucionesONulo(fuentes, { x: xs[i], y: ys[j], z: malla.alturaOido }, c);
      todas[j * xs.length + i] = ks;
      evaluaciones += !ks ? 0 : espectro.tipo === "frecuencia" || modo === "incoherente" ? 1 : puntosParaBanda(espectro.banda, ks);
    }
  }
  if (evaluaciones > MAXIMO_EVALUACIONES) {
    throw new ErrorDeEntrada("Malla",
      `Malla: el cálculo necesita ${evaluaciones.toLocaleString("es-CO")} evaluaciones y el máximo es ${MAXIMO_EVALUACIONES.toLocaleString("es-CO")}. Aumenta el paso o usa una sola frecuencia.`);
  }

  const niveles = new Float64Array(total);
  let minimo = Infinity, maximo = -Infinity;
  todas.forEach((ks, n) => {
    const nivel = !ks
      ? Number.NaN
      : nivelDesdeCuadratica(espectro.tipo === "frecuencia"
        ? cuadraticaTotal(ks, espectro.frecuencia, modo)
        : cuadraticaEnBanda(ks, espectro.banda, modo, espectro.excitacion));
    niveles[n] = nivel;
    if (Number.isFinite(nivel)) { minimo = Math.min(minimo, nivel); maximo = Math.max(maximo, nivel); }
  });

  const frecuencia = espectro.tipo === "frecuencia" ? espectro.frecuencia : espectro.banda.centro;
  return {
    xs, ys, niveles, frecuencia, minimo, maximo, modo, espectro,
    procedencia: procedenciaSuma(fuentes, modo, [
      espectro.tipo === "frecuencia"
        ? `Frecuencia única: ${espectro.frecuencia} Hz (sin promediar por banda).`
        : `Banda ${Math.round(espectro.banda.inferior)}–${Math.round(espectro.banda.superior)} Hz; excitación: ${NOMBRE_EXCITACION[espectro.excitacion]}.`,
      "Los nulos totales (−∞ dB) no cuentan como mínimo del mapa.",
    ]),
  };
}
