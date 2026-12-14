// Del escenario (.msound.json) al motor: reconstruye fuentes, receptores y directividades y
// reproduce las cifras con las funciones que ya tienen pruebas. Etapa 5A.
//
// Nada se calcula de otra manera: este archivo solo traduce. Dentro del motor, cada fuente y
// cada receptor se llama por su ID (único), y la tabla de nombres sirve para mostrarlos.

import { NOMBRE_EXCITACION } from "./bandas.ts";
import type { LineaPerfil, MallaCorte } from "./corte.ts";
import { directividadDesdePolar, directividadLinea, type Directividad } from "./elemento.ts";
import {
  copiarEscenario, exigirEscenario, type Escenario, type FuenteArregloEscenario, type FuentePuntualEscenario,
  type RecursoPolar, type Variante,
} from "./escenario.ts";
import type { FuenteCoherente, ModoSuma } from "./interferencia.ts";
import type { Malla } from "./mapa.ts";
import type { Espectro } from "./mapa_multi.ts";
import { fuentesDeArreglo, type FuenteArreglo, type OpcionesElementos } from "./motor_arreglo.ts";
import { configuracionDesdePerfil, opcionesDesdePerfil, type PerfilArreglo } from "./perfil_arreglo.ts";
import { crearPolar, polarGaussiana, polarOmnidireccional, type Polar } from "./polar.ts";
import { procedencia, type Procedencia } from "./resultado.ts";
import {
  compararAntesDespues, evaluarReceptores, type EvaluacionReceptor, type Fuente, type Receptor,
} from "./retardo.ts";
import { compararArreglos, type ComparacionAB, type Rango } from "./uniformidad.ts";
import { ErrorDeEntrada } from "./validacion.ts";

/** Por debajo de esta separación (s) dos llegadas se consideran simultáneas (la del caso 10–13). */
export const TOLERANCIA_EMPATE = 1e-12;

const nombreVariante = (e: Escenario, cual: "A" | "B"): Variante => {
  const v = e.variantes[cual];
  if (!v) throw new ErrorDeEntrada("Variante", `Variante ${cual}: el escenario no la tiene.`);
  return v;
};

/** Supuestos comunes que vienen del escenario, más el aviso de referencia temporal. */
function supuestosEscenario(e: Escenario): string[] {
  return [
    `Escenario «${e.nombre}» (${e.id}), modelo de cálculo ${e.modeloCalculo}.`,
    ...e.procedencia.supuestos,
    e.procedencia.referenciaTemporalComun
      ? "Las mediciones del escenario comparten una referencia temporal común."
      : "Sin referencia temporal común medida: las llegadas son geométricas y cualquier nulo predicho queda pendiente de medición.",
  ];
}

// ---------- retardos ----------

/**
 * Fuentes del motor de retardos para una variante (nombre = ID). Para el motor, el retardo de
 * la vía es el que pones en el DSP MÁS la latencia propia de la caja (Etapa 7): los dos atrasan
 * la llegada. En el archivo siguen separados.
 */
export function fuentesRetardo(v: Variante): Fuente[] {
  return v.fuentes.map(f => {
    if (f.tipo !== "puntual") throw new ErrorDeEntrada("Fuentes", `Fuente ${f.nombre}: el cálculo de retardos solo admite cajas puntuales.`);
    return { nombre: f.id, posicion: { ...f.posicion }, retardo: f.retardo + (f.latenciaPropia ?? 0) };
  });
}

/** Supuesto que describe las latencias propias de una variante. */
function supuestoLatencias(v: Variante): string {
  const puntuales = v.fuentes.filter((f): f is FuentePuntualEscenario => f.tipo === "puntual");
  const con = puntuales.filter(f => f.latenciaPropia !== undefined);
  if (!con.length) return "Latencia propia de cada caja: no declarada; se supone 0.";
  const ms = (s: number) => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;
  return `Latencia propia sumada a la llegada: ${con.map(f => `${f.nombre} ${ms(f.latenciaPropia!)} (${f.origenLatencia === "medicion" ? "medida" : "declarada"})`).join("; ")}${con.length < puntuales.length ? "; las demás, 0 (supuesto)" : ""}.`;
}

export const receptoresRetardo = (e: Escenario): Receptor[] =>
  e.receptores.map(r => ({ nombre: r.id, posicion: { ...r.posicion } }));

export interface FilaRetardoAB {
  receptorId: string;
  receptorNombre: string;
  antes: EvaluacionReceptor;
  /** Solo si el escenario tiene B. */
  despues?: EvaluacionReceptor;
  /** true si las llegadas quedan a menos de TOLERANCIA_EMPATE */
  empateAntes: boolean;
  empateDespues?: boolean;
}

export interface AjusteFuente {
  fuenteId: string;
  nombre: string;
  /** s; undefined si la fuente no está en esa variante */
  retardoA?: number;
  retardoB?: number;
  /** B − A, s; undefined si la fuente falta en una de las dos */
  anadido?: number;
}

export interface ReproduccionRetardo {
  filas: FilaRetardoAB[];
  ajustes: AjusteFuente[];
  /** Nombres visibles por ID (fuentes de A y B, y receptores). */
  nombres: Record<string, string>;
  velocidad: number;
  procedencia: Procedencia;
}

/**
 * Reproduce la comparación A/B de retardos guardada en el escenario: evalúa A y, si existe,
 * B tal como están (no vuelve a sumar ningún ajuste).
 */
export function reproducirRetardoAB(e: Escenario): ReproduccionRetardo {
  exigirEscenario(e);
  const c = e.ambiente.velocidadSonido;
  const receptores = receptoresRetardo(e);
  const A = nombreVariante(e, "A"), B = e.variantes.B;
  const antes = evaluarReceptores(fuentesRetardo(A), receptores, c);
  const despues = B ? evaluarReceptores(fuentesRetardo(B), receptores, c) : undefined;
  const filas = e.receptores.map((r, i) => ({
    receptorId: r.id, receptorNombre: r.nombre, antes: antes[i], empateAntes: antes[i].separacion < TOLERANCIA_EMPATE,
    ...(despues ? { despues: despues[i], empateDespues: despues[i].separacion < TOLERANCIA_EMPATE } : {}),
  }));
  const retardo = (v: Variante | undefined, id: string) => (v?.fuentes.find(f => f.id === id) as FuentePuntualEscenario | undefined)?.retardo;
  const ids = [...new Set([...A.fuentes, ...(B?.fuentes ?? [])].map(f => f.id))];
  const nombres: Record<string, string> = {};
  for (const f of [...A.fuentes, ...(B?.fuentes ?? [])]) nombres[f.id] ??= f.nombre;
  for (const r of e.receptores) nombres[r.id] ??= r.nombre;
  const ajustes = ids.map(id => {
    const a = retardo(A, id), b = retardo(B, id);
    return { fuenteId: id, nombre: nombres[id], retardoA: a, retardoB: b, anadido: a !== undefined && b !== undefined ? b - a : undefined };
  });
  return {
    filas, ajustes, nombres, velocidad: c,
    procedencia: procedenciaRetardo(e),
  };
}

export function procedenciaRetardo(e: Escenario): Procedencia {
  const c = e.ambiente.velocidadSonido;
  const A = e.variantes.A, B = e.variantes.B;
  return procedencia("modelo_ideal", "calibrada", [
      "Campo directo en aire homogéneo, sin reflexiones; posiciones como puntos (centro acústico).",
      `Velocidad del sonido ${c} m/s (${e.ambiente.origenVelocidad === "fijada" ? "fijada" : `estimada con ${e.ambiente.temperaturaC} °C`}).`,
      B ? `Se evalúan A («${A.nombre}») y B («${B.nombre}») tal como están guardadas.` : `Solo hay variante A («${A.nombre}»).`,
      supuestoLatencias(A),
      ...supuestosEscenario(e),
    ]);
}

/**
 * Propone B alineando A en un receptor, con el motor de retardos. Devuelve un escenario NUEVO
 * (el original no cambia) con B = A más los ajustes (retardo TOTAL en cada fuente), el receptor
 * de alineación y la consulta que lo pidió. Es lo que hará el asistente (P4).
 */
export function alinearEscenario(
  e: Escenario, receptorId: string, origen: "menu" | "texto" = "menu", texto?: string,
): Escenario {
  exigirEscenario(e);
  if (!e.receptores.some(r => r.id === receptorId)) {
    throw new ErrorDeEntrada("Alinear en", `Alinear en: no existe el receptor «${receptorId}».`);
  }
  const A = nombreVariante(e, "A");
  const informe = compararAntesDespues(fuentesRetardo(A), receptoresRetardo(e), receptorId, e.ambiente.velocidadSonido);
  const nuevo = copiarEscenario(e);
  const receptor = e.receptores.find(r => r.id === receptorId)!;
  nuevo.variantes.B = {
    nombre: `Alineada en ${receptor.nombre}`,
    fuentes: A.fuentes.map(f => ({
      ...structuredClone(f),
      // El motor devuelve retardo + latencia propia; en el archivo se guarda solo lo que se pone en el DSP.
      retardo: (informe.fuentesAjustadas.find(x => x.nombre === f.id)!.retardo ?? 0) - ((f as FuentePuntualEscenario).latenciaPropia ?? 0),
    })) as FuentePuntualEscenario[],
  };
  nuevo.analisis = {
    ...nuevo.analisis, receptorAlineacionId: receptorId,
    consulta: { accion: "alinear_en", receptorId, origen, ...(texto !== undefined ? { texto } : {}) },
  };
  return exigirEscenario(nuevo);
}

// ---------- recursos acústicos ----------

/** Reconstruye una polar del archivo. Las sintéticas se rehacen desde sus parámetros. */
export function polarDesdeRecurso(r: RecursoPolar): Polar {
  if (r.tipo === "omnidireccional") return polarOmnidireccional(r.frecuencia);
  if (r.tipo === "gaussiana") return polarGaussiana(r.frecuencia, r.aperturaH, r.aperturaV);
  return crearPolar(
    { nombre: r.nombre, frecuencia: r.frecuencia, horizontal: r.horizontal, vertical: r.vertical },
    procedencia(r.origen, "relativa", r.supuestos),
  );
}

function polarPorId(e: Escenario, id: string): Polar {
  const r = e.recursos.polares.find(p => p.id === id);
  if (!r) throw new ErrorDeEntrada("Recursos", `Recursos: no existe la polar «${id}».`);
  return polarDesdeRecurso(r);
}

function perfilPorId(e: Escenario, id: string): PerfilArreglo {
  const r = e.recursos.perfiles.find(p => p.id === id);
  if (!r) throw new ErrorDeEntrada("Recursos", `Recursos: no existe el perfil «${id}».`);
  return r.perfil;
}

// ---------- interferencias ----------

/** Fuentes coherentes de una variante, para core/interferencia.ts (nombre = ID). */
export function fuentesInterferencia(e: Escenario, cual: "A" | "B" = "A"): FuenteCoherente[] {
  exigirEscenario(e);
  return nombreVariante(e, cual).fuentes.map(f => {
    if (f.tipo !== "puntual" || !f.acustica) {
      throw new ErrorDeEntrada("Fuentes", `Fuente ${f.nombre}: para interferencias hace falta una caja puntual con datos acústicos.`);
    }
    const a = f.acustica;
    return {
      nombre: f.id, posicion: { ...f.posicion }, orientacion: { ...a.orientacion }, polar: polarPorId(e, a.polarId),
      nivelEje: a.nivelEje, distanciaReferencia: a.distanciaReferencia, escala: a.escala,
      retardo: f.retardo + (f.latenciaPropia ?? 0), fasePropia: a.fasePropia, polaridadInvertida: a.polaridadInvertida,
    };
  });
}

// ---------- arreglos ----------

function opcionesArreglo(e: Escenario, f: FuenteArregloEscenario, n: number): OpcionesElementos {
  const el = f.elementos;
  const extra = { ganancias: el.ganancias, polaridades: el.polaridades };
  if (el.directividad.tipo === "perfil") {
    const base = opcionesDesdePerfil(perfilPorId(e, f.perfilId!), n);
    // Con perfil, los retardos del archivo se SUMAN a la latencia del perfil.
    const retardos = base.retardos!.map((l, k) => l + (el.retardos?.[k] ?? 0));
    return { ...base, ...extra, retardos };
  }
  const polar = polarPorId(e, el.directividad.polarId);
  const directividad: Directividad = el.directividad.tipo === "linea_continua"
    ? directividadLinea(f.configuracion.altura!, polar)
    : directividadDesdePolar(polar);
  return {
    directividad, nivelEje: el.nivelEje!, distanciaReferencia: el.distanciaReferencia!, escala: el.escala!,
    retardos: el.retardos, ...extra,
  };
}

/** Todas las fuentes (elementos) de los arreglos de una variante, para el motor de arreglos. */
export function fuentesArreglo(e: Escenario, cual: "A" | "B" = "A"): FuenteArreglo[] {
  exigirEscenario(e);
  return nombreVariante(e, cual).fuentes.flatMap(f => {
    if (f.tipo !== "arreglo") throw new ErrorDeEntrada("Fuentes", `Fuente ${f.nombre}: no es un arreglo.`);
    const c = f.configuracion;
    const cfg = f.perfilId
      ? configuracionDesdePerfil(perfilPorId(e, f.perfilId), f.id, c.colgado, c.azimut, c.inclinacionSuperior, c.angulos)
      : { ...c, nombre: f.id, altura: c.altura!, retrocesoCentro: c.retrocesoCentro ?? 0 };
    return fuentesDeArreglo(cfg, opcionesArreglo(e, f, c.angulos.length + 1));
  });
}

export interface CondicionesMapa {
  malla: Malla;
  espectro: Espectro;
  modo: ModoSuma;
  rango: Rango;
  corte?: MallaCorte;
  perfil?: LineaPerfil;
}

/** Condiciones comunes a A y B guardadas en el análisis. */
export function condicionesMapa(e: Escenario): CondicionesMapa {
  exigirEscenario(e);
  const a = e.analisis;
  const zona = e.audiencia.find(z => z.id === a.zonaAudienciaId);
  if (!zona || !a.espectro || !a.modoSuma || !a.rangoNivel) {
    throw new ErrorDeEntrada("Análisis", "Análisis: faltan la zona de audiencia, el espectro, el tipo de suma o el rango de nivel.");
  }
  return { malla: zona.malla, espectro: a.espectro, modo: a.modoSuma, rango: a.rangoNivel, corte: a.corte, perfil: a.perfil };
}

/** Reproduce la comparación A/B de arreglos guardada (misma audiencia, banda y excitación). */
export function reproducirArregloAB(e: Escenario): ReturnType<typeof compararArreglos> {
  const k = condicionesMapa(e);
  const r = compararArreglos(fuentesArreglo(e, "A"), fuentesArreglo(e, "B"), k.malla, k.espectro, k.modo, k.rango, e.ambiente.velocidadSonido);
  const extra = [
    ...supuestosEscenario(e),
    ...(k.espectro.tipo === "banda" ? [`Excitación guardada en el escenario: ${NOMBRE_EXCITACION[k.espectro.excitacion]}.`] : []),
  ];
  const conExtra = (p: Procedencia): Procedencia => ({ ...p, supuestos: [...p.supuestos, ...extra] });
  const procedencias: ComparacionAB["procedencia"] = { a: conExtra(r.procedencia.a), b: conExtra(r.procedencia.b), comparacion: conExtra(r.procedencia.comparacion) };
  return { ...r, procedencia: procedencias };
}
