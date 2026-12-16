// Asistente (Etapa 5B, P4): la ORDEN es lo único que pasa de la pregunta al cálculo.
//
// La versión base no usa IA: la orden sale del menú o de reglas fijas sobre el texto
// (core/asistente_interprete.ts). Como el resto solo recibe la orden, la misma orden da
// siempre la misma tabla, venga de donde venga. Así se reproducen las cifras sin IA.

import type { Consulta } from "./escenario.ts";
import type { Procedencia } from "./resultado.ts";

export type Accion = "alinear_en" | "evaluar_ab";

export interface Orden {
  accion: Accion;
  /** Receptor objetivo (obligatorio para «alinear_en»). */
  receptorId?: string;
  /** Receptores que la pregunta nombró y que la tabla destaca (por ejemplo frente y fondo). */
  destacar?: string[];
  origen: Consulta["origen"];
  /** Texto de la pregunta, si vino escrita. */
  texto?: string;
  /**
   * Etapa 7: llegadas MEDIDAS en el receptor objetivo (s, por ID de caja). Si están, el ajuste
   * sale de ellas (máx − t) y no de la geometría.
   */
  llegadasMedidas?: Record<string, number>;
}

/** Umbral inicial de investigación del briefing para diferencias de llegada (s). */
export const UMBRAL_INVESTIGACION = 0.0005;
/** Por debajo de esta separación (s) dos llegadas son simultáneas; también es la tolerancia de «recibe retardo». */
export const TOLERANCIA = 1e-12;

export interface LlegadaFila {
  fuenteId: string;
  nombre: string;
  /** s */
  tiempo: number;
}

export interface FilaAsistente {
  receptorId: string;
  receptorNombre: string;
  /** Es el receptor en el que se alinea. */
  objetivo: boolean;
  /** La pregunta lo nombró. */
  destacado: boolean;
  llegadasAntes: LlegadaFila[];
  llegadasDespues: LlegadaFila[];
  /** s */
  separacionAntes: number;
  separacionDespues: number;
  /** separacionDespues − separacionAntes, s */
  cambio: number;
  /** ID de la caja que llega primero en B; null si hay empate. */
  primeraDespues: string | null;
  /** La separación en B pasa del umbral de 0,5 ms. */
  superaUmbralDespues: boolean;
}

export interface AjusteAsistente {
  fuenteId: string;
  nombre: string;
  /** Retardo que traía en A, s */
  inicial: number;
  /** Lo que se añade (B − A), s */
  anadido: number;
  /** Retardo total en B, s */
  total: number;
  /** anadido > TOLERANCIA */
  recibeRetardo: boolean;
}

export interface RespuestaAsistente {
  orden: Orden;
  filas: FilaAsistente[];
  ajustes: AjusteAsistente[];
  /** IDs de las cajas que reciben retardo. */
  recibenRetardo: string[];
  /**
   * Retardo que TODAS las cajas tienen en común en B (s). Se podría quitar a todas sin cambiar
   * ninguna separación; se informa, no se cambia. 0 si alguna caja no tiene retardo.
   */
  retardoComun: number;
  /** De dónde salió el ajuste: geometría (r/c + τ + latencia propia) o llegadas medidas. */
  base: "geometria" | "medicion";
  /** Solo si base = «medicion»: el ajuste que daría la geometría, para comparar (s, por ID). */
  ajusteGeometrico?: Record<string, number>;
  procedencia: Procedencia;
}
