// Escenario versionado (.msound.json): contrato de la versión 1, lectura, validación y
// escritura. Etapa 5A. Ver docs/escenarios.md.
//
// Un escenario guarda una escena completa para poder reabrirla sin conexión y reproducir sus
// cifras con el motor: ambiente, receptores, zonas de audiencia, análisis, variantes A y B y
// los recursos acústicos (polares y perfiles) que usan sus fuentes.
//
// Unidades en el archivo (las del núcleo): m, s, Hz, rad, m/s, °C y dB. Ejes del proyecto
// (docs/convenciones.md). Excepción declarada: un perfil comercial incluido en `recursos`
// conserva su propio formato (grados), porque así lo define core/perfil_arreglo.ts; se pasa a
// radianes al convertirlo en directividad.
//
// Reglas de lectura:
// - Primero se miran `formato` y `version`. Una versión posterior se rechaza sin tocar nada;
//   una anterior pasa por core/escenario_migracion.ts.
// - Los campos desconocidos se ignoran: añadir un campo OPCIONAL no obliga a subir la versión.
// - Todo error se informa con la ruta del campo (por ejemplo «variantes.A.fuentes[1].retardo»).
//   Nada se inventa ni se corrige solo.

import { exigirConfiguracion, type ConfiguracionArreglo } from "./arreglo.ts";
import type { Excitacion } from "./bandas.ts";
import type { Orientacion } from "./cobertura.ts";
import type { MallaCorte, LineaPerfil } from "./corte.ts";
import type { Punto3D } from "./geometria.ts";
import type { ModoSuma } from "./interferencia.ts";
import { puntosDeMalla, type Malla } from "./mapa.ts";
import type { Espectro } from "./mapa_multi.ts";
import { leerPerfilDatos, type PerfilArreglo } from "./perfil_arreglo.ts";
import { crearPolar } from "./polar.ts";
import { procedencia as crearProcedencia, type Escala, type Origen } from "./resultado.ts";
import { ErrorDeEntrada } from "./validacion.ts";
import { migrarEscenario } from "./escenario_migracion.ts";

export const FORMATO_ESCENARIO = "msound-escenario";
export const VERSION_ESCENARIO = 1;
/** Convenciones de cálculo de esta versión del motor. Cambia si cambia una regla que afecta a las cifras. */
export const MODELO_CALCULO = "campo_directo_v1";
/** Diferencia aceptada entre la c guardada y la estimada por temperatura (m/s). */
const TOLERANCIA_C = 0.05;

// ---------- tipos del archivo ----------

export type TipoAnalisis = "retardo" | "interferencia" | "arreglo";

export interface Ambiente {
  medio: "aire_homogeneo";
  propagacion: "campo_directo";
  /** c que se pasa al motor, m/s */
  velocidadSonido: number;
  origenVelocidad: "fijada" | "estimada_por_temperatura";
  /** Obligatoria si c se estima por temperatura. */
  temperaturaC?: number;
}

export interface ReceptorEscenario { id: string; nombre: string; posicion: Punto3D }
export interface ZonaAudiencia { id: string; nombre: string; malla: Malla }

/** Orden del asistente (P4) y de dónde vino, para poder reproducirla. */
export interface Consulta {
  accion: "alinear_en" | "evaluar_ab";
  receptorId?: string;
  origen: "menu" | "texto";
  /** Texto de la pregunta, si la orden vino escrita. */
  texto?: string;
  /**
   * Etapa 7: si el asistente alineó con LLEGADAS MEDIDAS en el receptor objetivo, aquí quedan
   * esas llegadas (s, por ID de caja). Así la propuesta se rehace sin la sesión de medición.
   */
  llegadasMedidas?: Record<string, number>;
}

export interface Analisis {
  tipo: TipoAnalisis;
  receptorAlineacionId?: string;
  receptorPrincipalId?: string;
  zonaAudienciaId?: string;
  rangoNivel?: { minimo: number; maximo: number };
  espectro?: Espectro;
  modoSuma?: ModoSuma;
  corte?: MallaCorte;
  perfil?: LineaPerfil;
  consulta?: Consulta;
}

export interface AcusticaPuntual {
  orientacion: Orientacion;
  polarId: string;
  /** dB a `distanciaReferencia` */
  nivelEje: number;
  distanciaReferencia: number;
  escala: Escala;
  /** rad */
  fasePropia: number;
  polaridadInvertida: boolean;
}

export interface FuentePuntualEscenario {
  id: string;
  nombre: string;
  tipo: "puntual";
  posicion: Punto3D;
  /** Retardo electrónico efectivo de la vía, s (≥ 0) */
  retardo: number;
  /** Obligatoria para interferencias; se ignora en retardos. */
  acustica?: AcusticaPuntual;
  /**
   * Etapa 7: lo que tarda la caja sola en sacar el sonido (procesado o DSP), s (≥ 0). No es un
   * retardo que tú pones: se suma a la llegada. Si falta, se supone 0.
   */
  latenciaPropia?: number;
  /** De dónde sale la latencia propia. Por defecto «declarada». */
  origenLatencia?: "medicion" | "declarada";
  /** Desviación estándar de la latencia medida, s (≥ 0). */
  incertidumbreLatencia?: number;
}

export type DirectividadEscenario =
  | { tipo: "polar_fija"; polarId: string }
  | { tipo: "linea_continua"; polarId: string }
  | { tipo: "perfil" };

export interface ElementosEscenario {
  directividad: DirectividadEscenario;
  /** Obligatorios si no hay perfil. Con perfil se toman de él. */
  nivelEje?: number;
  distanciaReferencia?: number;
  escala?: Escala;
  /** Uno por elemento, de arriba hacia abajo. */
  ganancias?: number[];
  /** s, uno por elemento. Con perfil se suman a su latencia. */
  retardos?: number[];
  polaridades?: boolean[];
}

export interface FuenteArregloEscenario {
  id: string;
  nombre: string;
  tipo: "arreglo";
  /** Sin `nombre`: es el de la fuente. Con perfil, `altura`, `retrocesoCentro` y `angulosPermitidos` salen del perfil. */
  configuracion: Omit<ConfiguracionArreglo, "nombre" | "altura" | "retrocesoCentro"> & { altura?: number; retrocesoCentro?: number };
  perfilId?: string;
  elementos: ElementosEscenario;
}

export type FuenteEscenario = FuentePuntualEscenario | FuenteArregloEscenario;

export interface Variante { nombre: string; fuentes: FuenteEscenario[] }

export type RecursoPolar =
  | { id: string; tipo: "omnidireccional"; frecuencia: number }
  | { id: string; tipo: "gaussiana"; frecuencia: number; aperturaH: number; aperturaV: number }
  | {
    id: string; tipo: "tabla"; nombre: string; frecuencia: number;
    horizontal: { angulos: number[]; ganancias: number[] };
    vertical: { angulos: number[]; ganancias: number[] };
    origen: Origen; supuestos: string[];
  };

export interface RecursoPerfil { id: string; perfil: PerfilArreglo }

export interface ProcedenciaEscenario {
  origen: Origen;
  escala: Escala;
  supuestos: string[];
  /** true si las mediciones que alimentan el escenario comparten una referencia temporal común. */
  referenciaTemporalComun?: boolean;
}

export interface Escenario {
  formato: typeof FORMATO_ESCENARIO;
  version: number;
  id: string;
  nombre: string;
  descripcion?: string;
  modeloCalculo: string;
  ambiente: Ambiente;
  receptores: ReceptorEscenario[];
  audiencia: ZonaAudiencia[];
  analisis: Analisis;
  variantes: { A: Variante; B?: Variante };
  recursos: { polares: RecursoPolar[]; perfiles: RecursoPerfil[] };
  procedencia: ProcedenciaEscenario;
}

export interface LecturaEscenario {
  /** Solo si no hay errores. */
  escenario?: Escenario;
  /** Cada error con la ruta del campo. */
  errores: string[];
  /** Versión del archivo si se migró; undefined si ya estaba en la versión actual. */
  migradoDesde?: number;
}

// ---------- validación ----------

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => typeof v === "object" && v !== null && !Array.isArray(v);
const esNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const esTexto = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

class Validador {
  readonly errores: string[] = [];
  error(ruta: string, mensaje: string): void { this.errores.push(`${ruta}: ${mensaje}`); }

  objeto(ruta: string, v: unknown): v is Objeto {
    if (esObjeto(v)) return true;
    this.error(ruta, "falta o no es un objeto.");
    return false;
  }
  texto(ruta: string, v: unknown): boolean {
    if (esTexto(v)) return true;
    this.error(ruta, "debe ser un texto no vacío.");
    return false;
  }
  numero(ruta: string, v: unknown, regla: "cualquiera" | "positivo" | "noNegativo" = "cualquiera"): boolean {
    if (!esNumero(v)) { this.error(ruta, "debe ser un número finito."); return false; }
    if (regla === "positivo" && v <= 0) { this.error(ruta, "debe ser mayor que 0."); return false; }
    if (regla === "noNegativo" && v < 0) { this.error(ruta, "no puede ser negativo."); return false; }
    return true;
  }
  uno<T extends string>(ruta: string, v: unknown, opciones: readonly T[]): v is T {
    if (opciones.includes(v as T)) return true;
    this.error(ruta, `debe ser ${opciones.map(o => `«${o}»`).join(" o ")}.`);
    return false;
  }
  booleano(ruta: string, v: unknown): boolean {
    if (typeof v === "boolean") return true;
    this.error(ruta, "debe ser true o false.");
    return false;
  }
  punto(ruta: string, v: unknown): boolean {
    if (!this.objeto(ruta, v)) return false;
    return ["x", "y", "z"].map(k => this.numero(`${ruta}.${k}`, v[k])).every(Boolean);
  }
  lista(ruta: string, v: unknown, vacia = true): v is unknown[] {
    if (!Array.isArray(v)) { this.error(ruta, "falta o no es una lista."); return false; }
    if (!vacia && v.length === 0) { this.error(ruta, "necesita al menos un elemento."); return false; }
    return true;
  }
  /** Revisa que cada elemento tenga un `id` de texto único. Devuelve el conjunto de IDs. */
  ids(ruta: string, lista: unknown[]): Set<string> {
    const vistos = new Set<string>();
    lista.forEach((e, i) => {
      const id = esObjeto(e) ? e.id : undefined;
      if (!esTexto(id)) { this.error(`${ruta}[${i}].id`, "debe ser un texto no vacío."); return; }
      if (vistos.has(id)) this.error(`${ruta}[${i}].id`, `«${id}» está repetido.`);
      vistos.add(id);
    });
    return vistos;
  }
  /** Ejecuta una validación del núcleo y convierte su ErrorDeEntrada en un error con ruta. */
  nucleo(ruta: string, f: () => void): void {
    try { f(); } catch (e) {
      if (e instanceof ErrorDeEntrada) this.error(ruta, e.message);
      else throw e;
    }
  }
}

function validarAmbiente(v: Validador, a: unknown): void {
  if (!v.objeto("ambiente", a)) return;
  v.uno("ambiente.medio", a.medio, ["aire_homogeneo"] as const);
  v.uno("ambiente.propagacion", a.propagacion, ["campo_directo"] as const);
  const cBien = v.numero("ambiente.velocidadSonido", a.velocidadSonido, "positivo");
  if (!v.uno("ambiente.origenVelocidad", a.origenVelocidad, ["fijada", "estimada_por_temperatura"] as const)) return;
  if (a.origenVelocidad === "estimada_por_temperatura") {
    if (!v.numero("ambiente.temperaturaC", a.temperaturaC)) return;
    const estimada = 331.3 + 0.606 * (a.temperaturaC as number);
    if (cBien && Math.abs((a.velocidadSonido as number) - estimada) > TOLERANCIA_C) {
      v.error("ambiente.velocidadSonido", `no coincide con la temperatura (${a.temperaturaC} °C da ${estimada.toFixed(2)} m/s). Corrige una de las dos.`);
    }
  } else if (a.temperaturaC !== undefined) {
    v.numero("ambiente.temperaturaC", a.temperaturaC);
  }
}

function validarMalla(v: Validador, ruta: string, m: unknown): void {
  if (!v.objeto(ruta, m)) return;
  const bien = ["xMin", "xMax", "yMin", "yMax", "alturaOido"].map(k => v.numero(`${ruta}.${k}`, m[k])).every(Boolean)
    && v.numero(`${ruta}.paso`, m.paso, "positivo");
  if (bien) v.nucleo(ruta, () => puntosDeMalla(m as unknown as Malla));
}

function validarEspectro(v: Validador, ruta: string, e: unknown): void {
  if (!v.objeto(ruta, e)) return;
  if (!v.uno(`${ruta}.tipo`, e.tipo, ["frecuencia", "banda"] as const)) return;
  if (e.tipo === "frecuencia") { v.numero(`${ruta}.frecuencia`, e.frecuencia, "positivo"); return; }
  v.uno(`${ruta}.excitacion`, e.excitacion, ["rosa", "blanca"] as const satisfies readonly Excitacion[]);
  if (!v.objeto(`${ruta}.banda`, e.banda)) return;
  const b = e.banda;
  const bien = ["centro", "inferior", "superior"].map(k => v.numero(`${ruta}.banda.${k}`, b[k], "positivo")).every(Boolean);
  if (bien && !((b.inferior as number) < (b.centro as number) && (b.centro as number) < (b.superior as number))) {
    v.error(`${ruta}.banda`, "debe cumplir inferior < centro < superior.");
  }
}

function validarPolar(v: Validador, ruta: string, p: Objeto): void {
  if (!v.uno(`${ruta}.tipo`, p.tipo, ["omnidireccional", "gaussiana", "tabla"] as const)) return;
  v.numero(`${ruta}.frecuencia`, p.frecuencia, "positivo");
  if (p.tipo === "gaussiana") {
    v.numero(`${ruta}.aperturaH`, p.aperturaH, "positivo");
    v.numero(`${ruta}.aperturaV`, p.aperturaV, "positivo");
  } else if (p.tipo === "tabla") {
    v.texto(`${ruta}.nombre`, p.nombre);
    v.uno(`${ruta}.origen`, p.origen, ["modelo_ideal", "medicion", "perfil_fabricante"] as const);
    if (!Array.isArray(p.supuestos) || !p.supuestos.every(esTexto)) v.error(`${ruta}.supuestos`, "debe ser una lista de textos.");
    if (v.objeto(`${ruta}.horizontal`, p.horizontal) && v.objeto(`${ruta}.vertical`, p.vertical) && esNumero(p.frecuencia) && esTexto(p.nombre)) {
      v.nucleo(ruta, () => crearPolar(
        { nombre: p.nombre as string, frecuencia: p.frecuencia as number, horizontal: p.horizontal as never, vertical: p.vertical as never },
        crearProcedencia("modelo_ideal", "relativa", []),
      ));
    }
  }
}

function validarFuente(
  v: Validador, ruta: string, f: unknown, polares: Set<string>, perfiles: Map<string, PerfilArreglo>,
): void {
  if (!v.objeto(ruta, f)) return;
  v.texto(`${ruta}.nombre`, f.nombre);
  if (!v.uno(`${ruta}.tipo`, f.tipo, ["puntual", "arreglo"] as const)) return;
  if (f.tipo === "puntual") {
    v.punto(`${ruta}.posicion`, f.posicion);
    v.numero(`${ruta}.retardo`, f.retardo, "noNegativo");
    if (f.latenciaPropia !== undefined) v.numero(`${ruta}.latenciaPropia`, f.latenciaPropia, "noNegativo");
    if (f.origenLatencia !== undefined) v.uno(`${ruta}.origenLatencia`, f.origenLatencia, ["medicion", "declarada"] as const);
    if (f.incertidumbreLatencia !== undefined) v.numero(`${ruta}.incertidumbreLatencia`, f.incertidumbreLatencia, "noNegativo");
    if (f.latenciaPropia === undefined && (f.origenLatencia !== undefined || f.incertidumbreLatencia !== undefined)) {
      v.error(`${ruta}.latenciaPropia`, "falta: el origen o la incertidumbre de la latencia necesitan su valor.");
    }
    if (f.acustica === undefined) return;
    const r = `${ruta}.acustica`, a = f.acustica;
    if (!v.objeto(r, a)) return;
    if (v.objeto(`${r}.orientacion`, a.orientacion)) {
      v.numero(`${r}.orientacion.azimut`, a.orientacion.azimut);
      v.numero(`${r}.orientacion.elevacion`, a.orientacion.elevacion);
    }
    if (v.texto(`${r}.polarId`, a.polarId) && !polares.has(a.polarId as string)) v.error(`${r}.polarId`, `no existe la polar «${a.polarId}» en recursos.polares.`);
    v.numero(`${r}.nivelEje`, a.nivelEje);
    v.numero(`${r}.distanciaReferencia`, a.distanciaReferencia, "positivo");
    v.uno(`${r}.escala`, a.escala, ["relativa", "calibrada"] as const);
    v.numero(`${r}.fasePropia`, a.fasePropia);
    v.booleano(`${r}.polaridadInvertida`, a.polaridadInvertida);
    return;
  }
  // arreglo
  let perfil: PerfilArreglo | undefined;
  if (f.perfilId !== undefined) {
    perfil = perfiles.get(f.perfilId as string);
    if (!perfil) v.error(`${ruta}.perfilId`, `no existe el perfil «${f.perfilId}» en recursos.perfiles.`);
  }
  let n = 0;
  if (v.objeto(`${ruta}.configuracion`, f.configuracion)) {
    const c = f.configuracion;
    const cfg = {
      ...c, nombre: esTexto(f.nombre) ? f.nombre : "?",
      altura: perfil ? perfil.elemento.altura_m : c.altura,
      retrocesoCentro: perfil ? perfil.elemento.retroceso_centro_acustico_m : c.retrocesoCentro,
      angulosPermitidos: perfil ? perfil.angulos_permitidos_grados.map(x => (x * Math.PI) / 180) : c.angulosPermitidos,
    } as ConfiguracionArreglo;
    if (perfil && (c.altura !== undefined || c.retrocesoCentro !== undefined || c.angulosPermitidos !== undefined)) {
      v.error(`${ruta}.configuracion`, "con perfilId, la altura, el retroceso y los ángulos permitidos salen del perfil: no los repitas aquí.");
    }
    v.nucleo(`${ruta}.configuracion`, () => exigirConfiguracion(cfg));
    if (Array.isArray(c.angulos)) n = c.angulos.length + 1;
  }
  const r = `${ruta}.elementos`;
  if (!v.objeto(r, f.elementos)) return;
  const el = f.elementos;
  if (v.objeto(`${r}.directividad`, el.directividad) && v.uno(`${r}.directividad.tipo`, el.directividad.tipo, ["polar_fija", "linea_continua", "perfil"] as const)) {
    const d = el.directividad;
    if (d.tipo === "perfil") {
      if (f.perfilId === undefined) v.error(`${r}.directividad`, "el tipo «perfil» necesita perfilId en la fuente.");
    } else if (v.texto(`${r}.directividad.polarId`, d.polarId) && !polares.has(d.polarId as string)) {
      v.error(`${r}.directividad.polarId`, `no existe la polar «${d.polarId}» en recursos.polares.`);
    }
    if (d.tipo !== "perfil") {
      v.numero(`${r}.nivelEje`, el.nivelEje);
      v.numero(`${r}.distanciaReferencia`, el.distanciaReferencia, "positivo");
      v.uno(`${r}.escala`, el.escala, ["relativa", "calibrada"] as const);
    }
  }
  for (const [k, regla] of [["ganancias", "cualquiera"], ["retardos", "noNegativo"], ["polaridades", "booleano"]] as const) {
    const lista = el[k];
    if (lista === undefined) continue;
    if (!v.lista(`${r}.${k}`, lista)) continue;
    if (n && lista.length !== n) v.error(`${r}.${k}`, `hace falta un valor por elemento (${n}).`);
    lista.forEach((x, i) => (regla === "booleano" ? v.booleano(`${r}.${k}[${i}]`, x) : v.numero(`${r}.${k}[${i}]`, x, regla)));
  }
}

function validarVariante(
  v: Validador, ruta: string, va: unknown, polares: Set<string>, perfiles: Map<string, PerfilArreglo>,
): void {
  if (!v.objeto(ruta, va)) return;
  v.texto(`${ruta}.nombre`, va.nombre);
  if (!v.lista(`${ruta}.fuentes`, va.fuentes, false)) return;
  v.ids(`${ruta}.fuentes`, va.fuentes);
  const nombres = new Set<string>();
  va.fuentes.forEach((f, i) => {
    validarFuente(v, `${ruta}.fuentes[${i}]`, f, polares, perfiles);
    const nombre = esObjeto(f) ? f.nombre : undefined;
    if (esTexto(nombre)) {
      if (nombres.has(nombre)) v.error(`${ruta}.fuentes[${i}].nombre`, `«${nombre}» está repetido en la variante.`);
      nombres.add(nombre);
    }
  });
}

function validarAnalisis(v: Validador, a: unknown, receptores: Set<string>, zonas: Set<string>, variantes: unknown): void {
  if (!v.objeto("analisis", a)) return;
  v.uno("analisis.tipo", a.tipo, ["retardo", "interferencia", "arreglo"] as const);
  const ref = (k: string, conjunto: Set<string>, que: string) => {
    if (a[k] === undefined) return;
    if (v.texto(`analisis.${k}`, a[k]) && !conjunto.has(a[k] as string)) v.error(`analisis.${k}`, `no existe ${que} «${a[k]}».`);
  };
  ref("receptorAlineacionId", receptores, "el receptor");
  ref("receptorPrincipalId", receptores, "el receptor");
  ref("zonaAudienciaId", zonas, "la zona de audiencia");
  if (a.rangoNivel !== undefined && v.objeto("analisis.rangoNivel", a.rangoNivel)) {
    const r = a.rangoNivel;
    if (v.numero("analisis.rangoNivel.minimo", r.minimo) && v.numero("analisis.rangoNivel.maximo", r.maximo) && (r.maximo as number) < (r.minimo as number)) {
      v.error("analisis.rangoNivel", "el máximo debe ser mayor o igual que el mínimo.");
    }
  }
  if (a.espectro !== undefined) validarEspectro(v, "analisis.espectro", a.espectro);
  if (a.modoSuma !== undefined) v.uno("analisis.modoSuma", a.modoSuma, ["coherente", "incoherente"] as const);
  if (a.corte !== undefined && v.objeto("analisis.corte", a.corte)) {
    const c = a.corte;
    if (v.objeto("analisis.corte.origen", c.origen)) { v.numero("analisis.corte.origen.x", c.origen.x); v.numero("analisis.corte.origen.y", c.origen.y); }
    for (const k of ["azimut", "uMin", "uMax", "zMin", "zMax"]) v.numero(`analisis.corte.${k}`, c[k]);
    v.numero("analisis.corte.paso", c.paso, "positivo");
  }
  if (a.perfil !== undefined && v.objeto("analisis.perfil", a.perfil)) {
    const p = a.perfil;
    if (v.objeto("analisis.perfil.origen", p.origen)) { v.numero("analisis.perfil.origen.x", p.origen.x); v.numero("analisis.perfil.origen.y", p.origen.y); }
    for (const k of ["azimut", "desde", "hasta", "alturaOido"]) v.numero(`analisis.perfil.${k}`, p[k]);
    v.numero("analisis.perfil.paso", p.paso, "positivo");
  }
  if (a.consulta !== undefined && v.objeto("analisis.consulta", a.consulta)) {
    const c = a.consulta;
    v.uno("analisis.consulta.accion", c.accion, ["alinear_en", "evaluar_ab"] as const);
    v.uno("analisis.consulta.origen", c.origen, ["menu", "texto"] as const);
    if (c.accion === "alinear_en" && c.receptorId === undefined) v.error("analisis.consulta.receptorId", "«alinear_en» necesita un receptor.");
    if (c.receptorId !== undefined && v.texto("analisis.consulta.receptorId", c.receptorId) && !receptores.has(c.receptorId as string)) {
      v.error("analisis.consulta.receptorId", `no existe el receptor «${c.receptorId}».`);
    }
    if (c.texto !== undefined && typeof c.texto !== "string") v.error("analisis.consulta.texto", "debe ser un texto.");
    if (c.llegadasMedidas !== undefined) {
      const ruta = "analisis.consulta.llegadasMedidas";
      if (!v.objeto(ruta, c.llegadasMedidas)) return;
      if (c.accion !== "alinear_en") v.error(ruta, "solo tiene sentido con «alinear_en».");
      const ids = new Set(esObjeto(variantes) && esObjeto(variantes.A) && Array.isArray(variantes.A.fuentes)
        ? variantes.A.fuentes.map(f => (esObjeto(f) ? f.id : undefined)) : []);
      for (const [id, tiempo] of Object.entries(c.llegadasMedidas)) {
        if (!ids.has(id)) v.error(`${ruta}.${id}`, `no existe la caja «${id}» en la variante A.`);
        v.numero(`${ruta}.${id}`, tiempo);
      }
    }
  }
}

/** Lo que cada tipo de análisis necesita para poder calcularse. */
function validarRequisitos(v: Validador, e: Objeto): void {
  const a = e.analisis as Objeto, tipo = a.tipo;
  const variantes = [["A", (e.variantes as Objeto).A], ["B", (e.variantes as Objeto).B]].filter(([, x]) => esObjeto(x)) as [string, Objeto][];
  const fuentes = (nombre: string, va: Objeto) => (Array.isArray(va.fuentes) ? va.fuentes : []).map((f, i) => [`variantes.${nombre}.fuentes[${i}]`, f as Objeto] as const);
  if (tipo === "retardo" || tipo === "interferencia") {
    if (!Array.isArray(e.receptores) || e.receptores.length === 0) v.error("receptores", `el análisis «${tipo}» necesita al menos un receptor.`);
    for (const [n, va] of variantes) for (const [ruta, f] of fuentes(n, va)) {
      if (esObjeto(f) && f.tipo !== "puntual") v.error(`${ruta}.tipo`, `el análisis «${tipo}» solo admite fuentes «puntual».`);
      if (tipo === "interferencia" && esObjeto(f) && f.tipo === "puntual" && f.acustica === undefined) v.error(`${ruta}.acustica`, "el análisis «interferencia» la necesita.");
    }
  }
  if (tipo === "interferencia" || tipo === "arreglo") {
    if (a.espectro === undefined) v.error("analisis.espectro", `el análisis «${tipo}» lo necesita.`);
    if (a.modoSuma === undefined) v.error("analisis.modoSuma", `el análisis «${tipo}» lo necesita.`);
  }
  if (tipo === "arreglo") {
    if (a.zonaAudienciaId === undefined) v.error("analisis.zonaAudienciaId", "el análisis «arreglo» lo necesita.");
    if (a.rangoNivel === undefined) v.error("analisis.rangoNivel", "el análisis «arreglo» lo necesita.");
    for (const [n, va] of variantes) for (const [ruta, f] of fuentes(n, va)) {
      if (esObjeto(f) && f.tipo !== "arreglo") v.error(`${ruta}.tipo`, "el análisis «arreglo» solo admite fuentes «arreglo».");
    }
  }
}

/** Valida un objeto ya leído (de la versión actual). Devuelve la lista de errores con su ruta. */
export function validarEscenario(datos: unknown): string[] {
  const v = new Validador();
  if (!v.objeto("(raíz)", datos)) return v.errores;
  const e = datos;
  if (e.formato !== FORMATO_ESCENARIO) v.error("formato", `debe ser «${FORMATO_ESCENARIO}».`);
  if (e.version !== VERSION_ESCENARIO) v.error("version", `debe ser ${VERSION_ESCENARIO}.`);
  v.texto("id", e.id);
  v.texto("nombre", e.nombre);
  if (e.descripcion !== undefined && typeof e.descripcion !== "string") v.error("descripcion", "debe ser un texto.");
  if (v.texto("modeloCalculo", e.modeloCalculo) && e.modeloCalculo !== MODELO_CALCULO) {
    v.error("modeloCalculo", `«${e.modeloCalculo}» no es el modelo de este programa («${MODELO_CALCULO}»).`);
  }
  validarAmbiente(v, e.ambiente);

  let receptores = new Set<string>();
  if (v.lista("receptores", e.receptores)) {
    receptores = v.ids("receptores", e.receptores);
    e.receptores.forEach((r, i) => {
      if (!v.objeto(`receptores[${i}]`, r)) return;
      v.texto(`receptores[${i}].nombre`, r.nombre);
      v.punto(`receptores[${i}].posicion`, r.posicion);
    });
  }
  let zonas = new Set<string>();
  if (v.lista("audiencia", e.audiencia)) {
    zonas = v.ids("audiencia", e.audiencia);
    e.audiencia.forEach((z, i) => {
      if (!v.objeto(`audiencia[${i}]`, z)) return;
      v.texto(`audiencia[${i}].nombre`, z.nombre);
      validarMalla(v, `audiencia[${i}].malla`, z.malla);
    });
  }

  let polares = new Set<string>();
  const perfiles = new Map<string, PerfilArreglo>();
  if (v.objeto("recursos", e.recursos)) {
    const r = e.recursos;
    if (v.lista("recursos.polares", r.polares)) {
      polares = v.ids("recursos.polares", r.polares);
      r.polares.forEach((p, i) => { if (v.objeto(`recursos.polares[${i}]`, p)) validarPolar(v, `recursos.polares[${i}]`, p); });
    }
    if (v.lista("recursos.perfiles", r.perfiles)) {
      v.ids("recursos.perfiles", r.perfiles);
      r.perfiles.forEach((p, i) => {
        if (!v.objeto(`recursos.perfiles[${i}]`, p)) return;
        const l = leerPerfilDatos(p.perfil);
        l.faltantes.forEach(f => v.error(`recursos.perfiles[${i}].perfil.${f}`, "falta (el perfil debe estar completo para usarse)."));
        l.errores.forEach(m => v.error(`recursos.perfiles[${i}].perfil`, m));
        if (l.perfil && esTexto(p.id)) perfiles.set(p.id, l.perfil);
      });
    }
  }

  if (v.objeto("variantes", e.variantes)) {
    validarVariante(v, "variantes.A", e.variantes.A, polares, perfiles);
    if (e.variantes.B !== undefined) validarVariante(v, "variantes.B", e.variantes.B, polares, perfiles);
  }
  validarAnalisis(v, e.analisis, receptores, zonas, e.variantes);
  if (v.objeto("procedencia", e.procedencia)) {
    const p = e.procedencia;
    v.uno("procedencia.origen", p.origen, ["modelo_ideal", "medicion", "perfil_fabricante"] as const);
    v.uno("procedencia.escala", p.escala, ["relativa", "calibrada"] as const);
    if (!Array.isArray(p.supuestos) || !p.supuestos.every(s => typeof s === "string")) v.error("procedencia.supuestos", "debe ser una lista de textos.");
    if (p.referenciaTemporalComun !== undefined) v.booleano("procedencia.referenciaTemporalComun", p.referenciaTemporalComun);
  }
  if (v.errores.length === 0) validarRequisitos(v, e);
  return v.errores;
}

// ---------- lectura y escritura ----------

/**
 * Lee el texto de un .msound.json: comprueba formato y versión, migra si es de una versión
 * anterior y valida. No lanza: devuelve los errores con su ruta.
 */
export function leerEscenario(texto: string): LecturaEscenario {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { errores: ["(archivo): no es JSON válido."] };
  }
  if (!esObjeto(datos)) return { errores: ["(raíz): el archivo debe contener un objeto."] };
  if (datos.formato !== FORMATO_ESCENARIO) return { errores: [`formato: este archivo no es un escenario de M-Sound (se esperaba «${FORMATO_ESCENARIO}»).`] };
  const version = datos.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { errores: ["version: debe ser un entero mayor o igual que 1."] };
  }
  if (version > VERSION_ESCENARIO) {
    return { errores: [`version: este escenario es de la versión ${version}; esta app lee hasta la ${VERSION_ESCENARIO}. No se cambió nada.`] };
  }
  let actual: unknown = datos, migradoDesde: number | undefined;
  if (version < VERSION_ESCENARIO) {
    try {
      actual = migrarEscenario(datos, version, VERSION_ESCENARIO);
      migradoDesde = version;
    } catch (e) {
      return { errores: [`version: no se pudo migrar desde la versión ${version}: ${(e as Error).message}`] };
    }
  }
  const errores = validarEscenario(actual);
  return errores.length ? { errores, migradoDesde } : { escenario: actual as Escenario, errores: [], migradoDesde };
}

/** Lanza un ErrorDeEntrada con todos los errores si el escenario no es válido. */
export function exigirEscenario(e: Escenario): Escenario {
  const errores = validarEscenario(e);
  if (errores.length) throw new ErrorDeEntrada("Escenario", `Escenario: ${errores.join(" ")}`);
  return e;
}

/** Texto del .msound.json (UTF-8, con sangría de 2 espacios). Valida antes de escribir. */
export function escribirEscenario(e: Escenario): string {
  exigirEscenario(e);
  return `${JSON.stringify(e, null, 2)}\n`;
}

/** Copia profunda (los escenarios son JSON puro). */
export const copiarEscenario = (e: Escenario): Escenario => structuredClone(e);
