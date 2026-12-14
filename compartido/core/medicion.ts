// Sesión de medición (.msound-medicion.json, versión 1) y comparación con un escenario. Etapa 6.
//
// Una sesión reúne las tomas de un ensayo con los datos de la hoja de campo
// (docs/ensayo_dbr12/hoja_de_campo.md). Los WAV se guardan aparte; la sesión los nombra.
//
// Comparación de llegadas (el umbral de 0,5 ms es el inicial de investigación del briefing):
// - Cada toma con UNA caja activa da su llegada medida t_med (con lazo: respecto a la referencia).
// - El motor da la llegada geométrica t_pred = r/c + τ de esa caja en ese receptor.
// - «Latencia aparente» = t_med − t_pred: procesado (DSP) de la caja más errores. Es informativa.
// - En un punto con tomas de dos cajas solas: Δt medido = t_B − t_A y Δt predicho = t_B − t_A del
//   motor. Si las dos cajas tienen la misma latencia propia, se cancela, y el error
//   Δt medido − Δt predicho es lo que hay que revisar. Signo: B − A; error: medido − predicho.
// Sin lazo los tiempos no se comparan (incluyen latencias desconocidas): se dice así.

import { bandasTercioOctava, type Excitacion } from "./bandas.ts";
import { compararPorBandas, type Comparacion } from "./comparacion.ts";
import type { Escenario, FuentePuntualEscenario } from "./escenario.ts";
import { exigirEscenario } from "./escenario.ts";
import { fuentesInterferencia } from "./escenario_motor.ts";
import type { Punto3D } from "./geometria.ts";
import { llegadas } from "./retardo.ts";
import { ErrorDeEntrada } from "./validacion.ts";

export const FORMATO_MEDICION = "msound-medicion";
export const VERSION_MEDICION = 1;
/** Umbral inicial de investigación del briefing (s). */
export const UMBRAL_DIFERENCIA = 0.0005;

export interface Toma {
  id: string;
  /** Punto de medición; `receptorId` lo une a un receptor del escenario. */
  punto: { nombre: string; receptorId?: string; posicion?: Punto3D };
  /** IDs de las cajas que sonaban (fuentes del escenario). */
  cajasActivas: string[];
  /** Nombre del WAV de esta toma (dos canales: micrófono y lazo). */
  archivoWav: string;
  conLazo: boolean;
  /** s, o null sin lazo */
  latenciaLazo: number | null;
  /** Primera llegada al micrófono (s), respecto a la referencia si hay lazo. */
  llegada: number;
  avisos: string[];
  /** Fecha y hora ISO 8601. */
  fecha: string;
}

export interface Medicion {
  formato: typeof FORMATO_MEDICION;
  version: number;
  id: string;
  nombre: string;
  fecha: string;
  /** Escenario con el que se compara (su `id`). */
  escenarioId?: string;
  condiciones: { temperaturaC?: number; preset?: string; ganancia?: string; notas?: string };
  captura: {
    rate: number;
    duracionBarrido: number;
    nivelBarridoDbfs: number;
    /** s de silencio antes del barrido */
    espera: number;
    banda: { low: number; high: number };
    umbralLlegada: number;
    canalMicrofono: number;
    /** null si no hay lazo */
    canalLazo: number | null;
    dispositivo?: string;
  };
  tomas: Toma[];
}

/** Dispersión de llegadas con referencia común, sin mezclar simulación y campo. */
export function repetibilidad(tomas: Toma[]) {
  const grupos = new Map<string, { punto: string; caja: string; n: number; menor: number; mayor: number }>();
  const excluidas: string[] = [];
  for (const t of tomas) {
    const receptor = t.punto.receptorId;
    if (!receptor || !t.conLazo || t.latenciaLazo === null || t.cajasActivas.length !== 1 ||
        t.avisos.length || /^simulada-/i.test(t.archivoWav)) {
      excluidas.push(t.id);
      continue;
    }
    const caja = t.cajasActivas[0];
    const clave = JSON.stringify([receptor, caja]);
    const g = grupos.get(clave) ?? { punto: receptor, caja, n: 0, menor: t.llegada, mayor: t.llegada };
    g.n++;
    g.menor = Math.min(g.menor, t.llegada);
    g.mayor = Math.max(g.mayor, t.llegada);
    grupos.set(clave, g);
  }
  return { excluidas, filas: Array.from(grupos.values(), g => ({
    ...g, faltan: Math.max(0, 3 - g.n), rango: g.n > 1 ? g.mayor - g.menor : null,
  })) };
}

// ---------- validación ----------

const esTexto = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const esNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function validarMedicion(datos: unknown): string[] {
  const e: string[] = [];
  const m = datos as Record<string, any>;
  if (!m || typeof m !== "object") return ["(raíz): el archivo debe contener un objeto."];
  if (m.formato !== FORMATO_MEDICION) e.push(`formato: debe ser «${FORMATO_MEDICION}».`);
  if (m.version !== VERSION_MEDICION) e.push(`version: esta app lee la versión ${VERSION_MEDICION}.`);
  for (const k of ["id", "nombre", "fecha"]) if (!esTexto(m[k])) e.push(`${k}: debe ser un texto no vacío.`);
  if (m.escenarioId !== undefined && !esTexto(m.escenarioId)) e.push("escenarioId: debe ser un texto.");
  const cond = m.condiciones;
  if (!cond || typeof cond !== "object") e.push("condiciones: falta o no es un objeto.");
  else if (cond.temperaturaC !== undefined && !esNumero(cond.temperaturaC)) e.push("condiciones.temperaturaC: debe ser un número.");
  const c = m.captura;
  if (!c || typeof c !== "object") e.push("captura: falta o no es un objeto.");
  else {
    for (const k of ["rate", "duracionBarrido"]) if (!(esNumero(c[k]) && c[k] > 0)) e.push(`captura.${k}: debe ser mayor que 0.`);
    if (!(esNumero(c.nivelBarridoDbfs) && c.nivelBarridoDbfs <= 0)) e.push("captura.nivelBarridoDbfs: debe ser un número ≤ 0 dBFS.");
    if (!(esNumero(c.espera) && c.espera >= 0)) e.push("captura.espera: no puede ser negativa.");
    if (!(c.banda && esNumero(c.banda.low) && esNumero(c.banda.high) && c.banda.low > 0 && c.banda.high > c.banda.low)) e.push("captura.banda: debe cumplir 0 < low < high.");
    if (!(esNumero(c.umbralLlegada) && c.umbralLlegada > 0 && c.umbralLlegada <= 1)) e.push("captura.umbralLlegada: debe estar entre 0 y 1.");
    if (!(Number.isInteger(c.canalMicrofono) && c.canalMicrofono >= 0)) e.push("captura.canalMicrofono: debe ser un entero ≥ 0.");
    if (c.canalLazo !== null && !(Number.isInteger(c.canalLazo) && c.canalLazo >= 0)) e.push("captura.canalLazo: entero ≥ 0 o null.");
    if (c.canalLazo !== null && c.canalLazo === c.canalMicrofono) e.push("captura.canalLazo: no puede ser el mismo canal que el micrófono.");
  }
  if (!Array.isArray(m.tomas)) e.push("tomas: falta o no es una lista.");
  else {
    const ids = new Set<string>();
    m.tomas.forEach((t: Record<string, any>, i: number) => {
      const r = `tomas[${i}]`;
      if (!t || typeof t !== "object") { e.push(`${r}: no es un objeto.`); return; }
      if (!esTexto(t.id)) e.push(`${r}.id: debe ser un texto no vacío.`);
      else if (ids.has(t.id)) e.push(`${r}.id: «${t.id}» está repetido.`);
      else ids.add(t.id);
      if (!t.punto || !esTexto(t.punto.nombre)) e.push(`${r}.punto.nombre: debe ser un texto no vacío.`);
      if (!Array.isArray(t.cajasActivas) || t.cajasActivas.length === 0 || !t.cajasActivas.every(esTexto)) e.push(`${r}.cajasActivas: lista con al menos un ID de caja.`);
      if (!esTexto(t.archivoWav)) e.push(`${r}.archivoWav: debe ser un texto no vacío.`);
      if (typeof t.conLazo !== "boolean") e.push(`${r}.conLazo: debe ser true o false.`);
      if (t.conLazo && !(esNumero(t.latenciaLazo) && t.latenciaLazo >= 0)) e.push(`${r}.latenciaLazo: debe ser un número ≥ 0 si hay lazo.`);
      if (!esNumero(t.llegada)) e.push(`${r}.llegada: debe ser un número.`);
      if (!Array.isArray(t.avisos)) e.push(`${r}.avisos: debe ser una lista.`);
      if (!esTexto(t.fecha)) e.push(`${r}.fecha: debe ser un texto no vacío.`);
    });
  }
  return e;
}

export function leerMedicion(texto: string): { medicion?: Medicion; errores: string[] } {
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { return { errores: ["(archivo): no es JSON válido."] }; }
  const errores = validarMedicion(datos);
  return errores.length ? { errores } : { medicion: datos as Medicion, errores: [] };
}

export function escribirMedicion(m: Medicion): string {
  const errores = validarMedicion(m);
  if (errores.length) throw new ErrorDeEntrada("Medición", `Medición: ${errores.join(" ")}`);
  return `${JSON.stringify(m, null, 2)}\n`;
}

// ---------- comparación con el escenario ----------

export interface LlegadaComparada {
  tomaId: string;
  punto: string;
  cajaId: string;
  /** s */
  medida: number;
  /** r/c + τ del motor (s), SIN la latencia propia */
  predicha: number;
  /** predicha + latencia propia declarada en el escenario (Etapa 7); igual a «predicha» si no hay */
  predichaConLatencia: number;
  /** medida − predicha (s): DSP de la caja + errores. Siempre geométrica, para poder estimar la latencia. */
  latenciaAparente: number;
}

export interface DiferenciaComparada {
  punto: string;
  cajaA: string;
  cajaB: string;
  /** t_B − t_A medido (s) */
  medida: number;
  /** t_B − t_A del motor (s) */
  predicha: number;
  /** medida − predicha (s) */
  error: number;
  superaUmbral: boolean;
}

export interface ComparacionLlegadas {
  llegadas: LlegadaComparada[];
  diferencias: DiferenciaComparada[];
  /** Tomas que no se pudieron comparar y por qué. */
  omitidas: { tomaId: string; motivo: string }[];
}

/** Compara las llegadas de las tomas con una caja sola contra la variante elegida del escenario. */
export function compararLlegadas(m: Medicion, e: Escenario, cual: "A" | "B" = "A"): ComparacionLlegadas {
  exigirEscenario(e);
  const errores = validarMedicion(m);
  if (errores.length) throw new ErrorDeEntrada("Medición", `Medición: ${errores.join(" ")}`);
  const variante = e.variantes[cual];
  if (!variante) throw new ErrorDeEntrada("Variante", `Variante ${cual}: el escenario no la tiene.`);
  const fuentes = variante.fuentes.filter((f): f is FuentePuntualEscenario => f.tipo === "puntual");
  const c = e.ambiente.velocidadSonido;

  const comparadas: LlegadaComparada[] = [];
  const omitidas: { tomaId: string; motivo: string }[] = [];
  for (const t of m.tomas) {
    if (!t.conLazo) { omitidas.push({ tomaId: t.id, motivo: "Sin lazo de referencia: los tiempos incluyen latencias desconocidas." }); continue; }
    if (t.cajasActivas.length !== 1) { omitidas.push({ tomaId: t.id, motivo: "Suenan varias cajas: sirve para la comparación por bandas, no para llegadas." }); continue; }
    const receptor = e.receptores.find(r => r.id === t.punto.receptorId);
    if (!receptor) { omitidas.push({ tomaId: t.id, motivo: "El punto no está unido a un receptor del escenario." }); continue; }
    const fuente = fuentes.find(f => f.id === t.cajasActivas[0]);
    if (!fuente) { omitidas.push({ tomaId: t.id, motivo: `La caja «${t.cajasActivas[0]}» no está en la variante ${cual}.` }); continue; }
    const [l] = llegadas([{ nombre: fuente.id, posicion: fuente.posicion, retardo: fuente.retardo }], { nombre: receptor.id, posicion: receptor.posicion }, c);
    comparadas.push({
      tomaId: t.id, punto: receptor.id, cajaId: fuente.id, medida: t.llegada, predicha: l.tiempo,
      predichaConLatencia: l.tiempo + (fuente.latenciaPropia ?? 0), latenciaAparente: t.llegada - l.tiempo,
    });
  }

  // Pares de cajas distintas en un mismo punto (la última toma de cada caja en ese punto).
  const diferencias: DiferenciaComparada[] = [];
  const porPunto = new Map<string, Map<string, LlegadaComparada>>();
  for (const x of comparadas) {
    if (!porPunto.has(x.punto)) porPunto.set(x.punto, new Map());
    porPunto.get(x.punto)!.set(x.cajaId, x);
  }
  const orden = fuentes.map(f => f.id);
  for (const [punto, cajas] of porPunto) {
    const ids = [...cajas.keys()].sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
    for (let i = 0; i < ids.length; i++) for (let k = i + 1; k < ids.length; k++) {
      const a = cajas.get(ids[i])!, b = cajas.get(ids[k])!;
      // El Δt predicho incluye la latencia propia declarada (Etapa 7): si ya está en el escenario, el
      // error mide lo que el modelo todavía no explica.
      const medida = b.medida - a.medida, predicha = b.predichaConLatencia - a.predichaConLatencia, error = medida - predicha;
      diferencias.push({ punto, cajaA: a.cajaId, cajaB: b.cajaId, medida, predicha, error, superaUmbral: Math.abs(error) > UMBRAL_DIFERENCIA });
    }
  }
  return { llegadas: comparadas, diferencias, omitidas };
}

/**
 * Comparación por tercios de octava (P2) de una toma con todas sus cajas sonando, contra un
 * escenario de interferencias (necesita los datos acústicos de cada caja).
 */
export function compararTomaPorBandas(
  m: Medicion, e: Escenario, tomaId: string, impulso: ArrayLike<number>, rate: number,
  excitacion: Excitacion = "rosa", cual: "A" | "B" = "A",
): Comparacion {
  const toma = m.tomas.find(t => t.id === tomaId);
  if (!toma) throw new ErrorDeEntrada("Toma", `Toma: no existe «${tomaId}».`);
  const receptor = e.receptores.find(r => r.id === toma.punto.receptorId);
  if (!receptor) throw new ErrorDeEntrada("Toma", "Toma: el punto no está unido a un receptor del escenario.");
  const todas = fuentesInterferencia(e, cual); // lanza si el escenario no tiene datos acústicos
  const activas = todas.filter(f => toma.cajasActivas.includes(f.nombre));
  if (activas.length !== toma.cajasActivas.length) throw new ErrorDeEntrada("Toma", "Toma: alguna caja activa no está en el escenario.");
  const bandas = bandasTercioOctava(Math.max(125, m.captura.banda.low * 1.5), Math.min(8000, m.captura.banda.high / 1.5));
  return compararPorBandas(activas, receptor.posicion, impulso, rate, bandas, e.analisis.modoSuma ?? "coherente", excitacion, e.ambiente.velocidadSonido);
}
