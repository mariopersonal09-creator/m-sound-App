// Llegadas y alineación de retardos entre fuentes, en campo directo y aire homogéneo.
//
// Llegada de la vía i al receptor:  tᵢ = rᵢ / c + τᵢ
//   rᵢ = distancia 3D (m), c = velocidad del sonido (m/s), τᵢ = retardo electrónico (s).
// Para igualar llegadas en un receptor se añade a cada vía:  máx(tⱼ) − tᵢ.
// Retardo positivo = llegada posterior (docs/convenciones.md).

import { TOLERANCIA_EMPATE, VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import { distancia, exigirPunto, type Punto3D } from "./geometria.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirNoNegativo, exigirPositivo } from "./validacion.ts";

export interface Fuente {
  nombre: string;
  posicion: Punto3D;
  /** Retardo electrónico ya aplicado a esta vía, en s. Por defecto 0. */
  retardo?: number;
}

export interface Receptor {
  nombre: string;
  posicion: Punto3D;
}

export interface Llegada {
  fuente: string;
  /** m */
  distancia: number;
  /** Retardo electrónico de la vía, s */
  retardo: number;
  /** Instante de llegada tᵢ = rᵢ/c + τᵢ, s */
  tiempo: number;
}

export interface Ajuste {
  fuente: string;
  /** Retardo que hay que AÑADIR a la vía, s (≥ 0). */
  ajuste: number;
}

export interface Alineacion {
  receptor: string;
  llegadas: Llegada[];
  ajustes: Ajuste[];
  /** Fuentes que reciben un ajuste mayor que 0 (las que llegan antes). */
  recibenRetardo: string[];
  procedencia: Procedencia;
}

export interface EvaluacionReceptor {
  receptor: string;
  llegadas: Llegada[];
  /** Nombre de la fuente que llega primero. */
  primera: string;
  /** máx(tᵢ) − mín(tᵢ), s: cuánto se separan las llegadas en este receptor. */
  separacion: number;
}

function supuestos(velocidad: number, fuentes: Fuente[]): string[] {
  const lista = [
    "Campo directo en aire homogéneo, sin reflexiones.",
    `Velocidad del sonido ${velocidad} m/s.`,
    "Posiciones tomadas como puntos (centro acústico de cada caja).",
  ];
  if (fuentes.every(f => !f.retardo)) {
    lista.push("Retardo electrónico propio de cada vía = 0 (latencia del DSP no medida).");
  }
  return lista;
}

function validarFuentes(fuentes: Fuente[]): void {
  if (!Array.isArray(fuentes) || fuentes.length === 0) {
    throw new ErrorDeEntrada("Fuentes", "Fuentes: hace falta al menos una fuente.");
  }
  const nombres = new Set<string>();
  for (const f of fuentes) {
    if (!f.nombre || nombres.has(f.nombre)) {
      throw new ErrorDeEntrada("Fuentes", `Fuentes: cada fuente necesita un nombre único («${f.nombre ?? ""}»).`);
    }
    nombres.add(f.nombre);
    exigirPunto(f.posicion, `Posición de ${f.nombre}`);
    exigirNoNegativo(f.retardo ?? 0, `Retardo de ${f.nombre} (s)`);
  }
}

/** Instantes de llegada de cada fuente a un receptor. */
export function llegadas(fuentes: Fuente[], receptor: Receptor, velocidad = VELOCIDAD_SONIDO_DEFECTO): Llegada[] {
  validarFuentes(fuentes);
  exigirPunto(receptor?.posicion, `Posición de ${receptor?.nombre ?? "receptor"}`);
  exigirPositivo(velocidad, "Velocidad del sonido (m/s)");
  return fuentes.map(f => {
    const r = distancia(f.posicion, receptor.posicion);
    const tau = f.retardo ?? 0;
    return { fuente: f.nombre, distancia: r, retardo: tau, tiempo: r / velocidad + tau };
  });
}

/** Calcula cuánto retardo añadir a cada vía para que todas lleguen a la vez al receptor. */
export function alinearEnReceptor(
  fuentes: Fuente[], receptor: Receptor, velocidad = VELOCIDAD_SONIDO_DEFECTO,
): Alineacion {
  const lista = llegadas(fuentes, receptor, velocidad);
  const ultima = Math.max(...lista.map(l => l.tiempo));
  const ajustes = lista.map(l => {
    const falta = ultima - l.tiempo;
    return { fuente: l.fuente, ajuste: falta > TOLERANCIA_EMPATE ? falta : 0 };
  });
  return {
    receptor: receptor.nombre,
    llegadas: lista,
    ajustes,
    recibenRetardo: ajustes.filter(a => a.ajuste > 0).map(a => a.fuente),
    procedencia: procedencia("modelo_ideal", "calibrada", supuestos(velocidad, fuentes)),
  };
}

/** Devuelve las fuentes con los ajustes sumados a su retardo electrónico. */
export function aplicarAjustes(fuentes: Fuente[], ajustes: Ajuste[]): Fuente[] {
  validarFuentes(fuentes);
  return fuentes.map(f => {
    const a = ajustes.find(x => x.fuente === f.nombre);
    if (!a) throw new ErrorDeEntrada("Ajustes", `Ajustes: falta el ajuste de ${f.nombre}.`);
    exigirNoNegativo(a.ajuste, `Ajuste de ${f.nombre} (s)`);
    return { ...f, posicion: { ...f.posicion }, retardo: (f.retardo ?? 0) + a.ajuste };
  });
}

export interface ComparacionReceptor {
  receptor: string;
  antes: EvaluacionReceptor;
  despues: EvaluacionReceptor;
}

export interface InformeRetardo {
  alineacion: Alineacion;
  fuentesAjustadas: Fuente[];
  receptores: ComparacionReceptor[];
}

/**
 * Alinea en el receptor `alinearEn` y muestra, en TODOS los receptores, cómo quedan las
 * llegadas antes y después de aplicar ese ajuste. Es la pregunta guía del proyecto.
 */
export function compararAntesDespues(
  fuentes: Fuente[], receptores: Receptor[], alinearEn: string, velocidad = VELOCIDAD_SONIDO_DEFECTO,
): InformeRetardo {
  const objetivo = receptores?.find(r => r.nombre === alinearEn);
  if (!objetivo) {
    throw new ErrorDeEntrada("Alinear en", `Alinear en: no existe el receptor «${alinearEn}».`);
  }
  const alineacion = alinearEnReceptor(fuentes, objetivo, velocidad);
  const fuentesAjustadas = aplicarAjustes(fuentes, alineacion.ajustes);
  const antes = evaluarReceptores(fuentes, receptores, velocidad);
  const despues = evaluarReceptores(fuentesAjustadas, receptores, velocidad);
  return {
    alineacion,
    fuentesAjustadas,
    receptores: receptores.map((r, i) => ({ receptor: r.nombre, antes: antes[i], despues: despues[i] })),
  };
}

/** Llegadas y separación entre llegadas en varios receptores (p. ej. frente, centro, fondo). */
export function evaluarReceptores(
  fuentes: Fuente[], receptores: Receptor[], velocidad = VELOCIDAD_SONIDO_DEFECTO,
): EvaluacionReceptor[] {
  if (!Array.isArray(receptores) || receptores.length === 0) {
    throw new ErrorDeEntrada("Receptores", "Receptores: hace falta al menos un receptor.");
  }
  return receptores.map(receptor => {
    const lista = llegadas(fuentes, receptor, velocidad);
    const tiempos = lista.map(l => l.tiempo);
    const minimo = Math.min(...tiempos);
    return {
      receptor: receptor.nombre,
      llegadas: lista,
      primera: lista[tiempos.indexOf(minimo)].fuente,
      separacion: Math.max(...tiempos) - minimo,
    };
  });
}
