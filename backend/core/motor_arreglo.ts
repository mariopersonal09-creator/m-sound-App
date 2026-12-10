// Motor de suma para arreglos: como core/interferencia.ts, pero con directividad que cambia
// con la frecuencia y puede tener fase. Etapa 4 (P3).
//
//   Pᵢ(f) = Aᵢ · Dᵢ(f, az, el) · (r₀/rᵢ) · exp[j(φᵢ − 2π·f·tᵢ)] · (−1 si la polaridad está invertida)
//   Aᵢ = 10^((L_eje + ganancia)/20), tᵢ = rᵢ/c + τᵢ  (mismas convenciones que la sección 9)
//
// Con una directividad independiente de la frecuencia y sin fase da exactamente lo mismo que
// core/interferencia.ts (hay una prueba que lo comprueba). Por banda: se resuelve cada
// frecuencia y se promedia la energía con la excitación elegida, también en modo incoherente,
// porque aquí |Dᵢ| cambia con f.

import { ubicarElementos, type ConfiguracionArreglo } from "./arreglo.ts";
import { exigirBanda, exigirExcitacion, NOMBRE_EXCITACION, promedioEnBanda, type BandaFrecuencia, type Excitacion } from "./bandas.ts";
import { angulosDesdeCaja, type Orientacion } from "./cobertura.ts";
import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import type { Directividad, FactorPorFrecuencia } from "./elemento.ts";
import { exigirPunto, type Punto3D } from "./geometria.ts";
import { exigirModo, nivelDesdeCuadratica, type ModoSuma } from "./interferencia.ts";
import { puntosDeMalla, type Malla } from "./mapa.ts";
import type { Espectro, MapaVarias } from "./mapa_multi.ts";
import { procedencia, type Escala, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirNoNegativo, exigirPositivo } from "./validacion.ts";

/** Número con coma decimal, como se escribe en Colombia. */
const es = (x: number) => String(x).replace(".", ",");

/** Límite de trabajo: puntos × frecuencias × elementos. */
export const MAXIMO_EVALUACIONES_ARREGLO = 60_000_000;

export interface FuenteArreglo {
  nombre: string;
  posicion: Punto3D;
  orientacion: Orientacion;
  directividad: Directividad;
  /** dB en el eje a r₀ (incluye la ganancia propia del elemento). */
  nivelEje: number;
  distanciaReferencia: number;
  escala: Escala;
  /** τ (s), ≥ 0 */
  retardo: number;
  /** φ (rad); 0 si no se conoce (supuesto). */
  fasePropia: number;
  polaridadInvertida: boolean;
}

/** Recorrido de un elemento a un punto, con su directividad ya preparada para ese ángulo. */
export interface Trayecto {
  nombre: string;
  /** 10^(L_eje/20)·r₀/r, sin directividad */
  amplitud: number;
  /** s */
  llegada: number;
  /** φ + π si la polaridad está invertida (rad) */
  faseInicial: number;
  distancia: number;
  directividad: FactorPorFrecuencia;
  /** Tamaño del elemento / c (s): cuánto cambia su directividad con la frecuencia. 0 si no cambia. */
  escalaDirectividad: number;
}

export function exigirFuentesArreglo(fuentes: FuenteArreglo[]): FuenteArreglo[] {
  if (!Array.isArray(fuentes) || fuentes.length === 0) {
    throw new ErrorDeEntrada("Elementos", "Elementos: hace falta al menos uno.");
  }
  fuentes.forEach((f, i) => {
    const campo = `Elemento ${f?.nombre || i + 1}`;
    if (!f?.nombre) throw new ErrorDeEntrada(campo, `${campo}: necesita un nombre.`);
    exigirPunto(f.posicion, `${campo}: posición`);
    exigirFinito(f.orientacion?.azimut, `${campo}: azimut (rad)`);
    exigirFinito(f.orientacion?.elevacion, `${campo}: elevación (rad)`);
    if (!f.directividad || typeof f.directividad.preparar !== "function") {
      throw new ErrorDeEntrada(campo, `${campo}: falta la directividad.`);
    }
    exigirFinito(f.nivelEje, `${campo}: nivel en el eje (dB)`);
    exigirPositivo(f.distanciaReferencia, `${campo}: distancia de referencia r₀ (m)`);
    exigirNoNegativo(f.retardo, `${campo}: retardo (s)`);
    exigirFinito(f.fasePropia, `${campo}: fase propia (rad)`);
    if (typeof f.polaridadInvertida !== "boolean") throw new ErrorDeEntrada(campo, `${campo}: polaridad invertida debe ser sí o no.`);
    if (f.escala !== "relativa" && f.escala !== "calibrada") throw new ErrorDeEntrada(campo, `${campo}: escala desconocida.`);
  });
  return fuentes;
}

function trayectosSinValidar(fuentes: FuenteArreglo[], punto: Punto3D, c: number): Trayecto[] | undefined {
  const ts: Trayecto[] = [];
  for (const f of fuentes) {
    const a = angulosDesdeCaja(f.posicion, f.orientacion, punto);
    if (a.distancia === 0) return undefined; // el punto coincide con un elemento: sin nivel definido
    ts.push({
      nombre: f.nombre,
      amplitud: 10 ** (f.nivelEje / 20) * (f.distanciaReferencia / a.distancia),
      llegada: a.distancia / c + f.retardo,
      faseInicial: f.fasePropia + (f.polaridadInvertida ? Math.PI : 0),
      distancia: a.distancia,
      directividad: f.directividad.preparar(a.azimut, a.elevacion, c),
      escalaDirectividad: (f.directividad.tamano ?? 0) / c,
    });
  }
  return ts;
}

/** Trayectos de todos los elementos a un punto. Error si el punto coincide con un elemento. */
export function trayectos(fuentes: FuenteArreglo[], punto: Punto3D, c = VELOCIDAD_SONIDO_DEFECTO): Trayecto[] {
  exigirFuentesArreglo(fuentes);
  exigirPunto(punto, "Punto");
  exigirPositivo(c, "Velocidad del sonido (m/s)");
  const ts = trayectosSinValidar(fuentes, punto, c);
  if (!ts) throw new ErrorDeEntrada("Punto", "Punto: coincide con la posición de un elemento.");
  return ts;
}

/** |P|² a la frecuencia f. */
export function cuadraticaArreglo(ts: Trayecto[], f: number, modo: ModoSuma): number {
  let re = 0, im = 0, energia = 0;
  for (const t of ts) {
    const d = t.directividad(f);
    if (modo === "incoherente") {
      energia += t.amplitud * t.amplitud * (d.re * d.re + d.im * d.im);
      continue;
    }
    const theta = t.faseInicial - 2 * Math.PI * f * t.llegada;
    const cr = t.amplitud * Math.cos(theta), ci = t.amplitud * Math.sin(theta);
    re += cr * d.re - ci * d.im;
    im += cr * d.im + ci * d.re;
  }
  return modo === "incoherente" ? energia : re * re + im * im;
}


/**
 * Frecuencias por banda: 16 por cada «diente» de lo que cambia dentro de la banda, entre 16 y 8192.
 * - Coherente: cambian la suma de los elementos (dispersión de llegadas, como en la sección 10)
 *   y la directividad de cada uno (tamaño/c). Escala = dispersión + tamaño/c.
 * - Incoherente: la fase no importa; solo cambia la directividad. Escala = tamaño/c.
 * Con una directividad que no cambia con f (tamaño 0) da lo mismo que puntosParaBanda.
 */
export function puntosBandaArreglo(b: BandaFrecuencia, dispersionLlegadas: number, escalaDirectividad: number, modo: ModoSuma): number {
  const escala = (modo === "coherente" ? dispersionLlegadas : 0) + escalaDirectividad;
  return Math.min(8192, Math.max(16, Math.ceil(16 * (b.superior - b.inferior) * escala)));
}

function puntosDeTrayectos(b: BandaFrecuencia, ts: Trayecto[], modo: ModoSuma): number {
  let minimo = Infinity, maximo = -Infinity, escala = 0;
  for (const t of ts) {
    minimo = Math.min(minimo, t.llegada); maximo = Math.max(maximo, t.llegada);
    escala = Math.max(escala, t.escalaDirectividad);
  }
  return puntosBandaArreglo(b, maximo - minimo, escala, modo);
}

/** |P|² en una banda: se resuelve cada frecuencia y se promedia la energía con la excitación. */
export function cuadraticaArregloEnBanda(ts: Trayecto[], b: BandaFrecuencia, modo: ModoSuma, excitacion: Excitacion): number {
  return promedioEnBanda(b, excitacion, puntosDeTrayectos(b, ts, modo), f => cuadraticaArreglo(ts, f, modo));
}

export function exigirEspectro(e: Espectro): Espectro {
  if (e?.tipo === "frecuencia") exigirPositivo(e.frecuencia, "Frecuencia (Hz)");
  else if (e?.tipo === "banda") { exigirBanda(e.banda); exigirExcitacion(e.excitacion); }
  else throw new ErrorDeEntrada("Espectro", "Espectro: elige una frecuencia o una banda.");
  return e;
}

export function describirEspectro(e: Espectro): string {
  return e.tipo === "frecuencia"
    ? `Frecuencia única: ${es(e.frecuencia)} Hz (sin promediar por banda).`
    : `Banda ${Math.round(e.banda.inferior)}–${Math.round(e.banda.superior)} Hz; excitación: ${NOMBRE_EXCITACION[e.excitacion]} (la eliges tú).`;
}

export function procedenciaArreglo(fuentes: FuenteArreglo[], modo: ModoSuma, extra: string[] = []): Procedencia {
  const escala: Escala = fuentes.every(f => f.escala === "calibrada") ? "calibrada" : "relativa";
  const origen = fuentes.every(f => f.directividad.procedencia.origen === "perfil_fabricante") ? "perfil_fabricante" : "modelo_ideal";
  const directividades = [...new Map(fuentes.map(f => [f.directividad.nombre, f.directividad])).values()];
  return procedencia(origen, escala, [
    `${fuentes.length} elemento(s), cada uno como fuente puntual en su centro acústico, en campo directo, sin reflexiones ni absorción del aire.`,
    modo === "coherente"
      ? "Suma coherente: todos los elementos reproducen la misma señal; se suman presiones con su fase."
      : "Suma incoherente: señales independientes; se suman energías.",
    ...directividades.flatMap(d => [`Directividad: ${d.nombre}.`, ...d.procedencia.supuestos]),
    "Fase propia de cada elemento: 0 rad si no se conoce (supuesto).",
    ...extra,
    ...(escala === "relativa" ? ["Nivel relativo: no son dB SPL."] : []),
  ]);
}

export interface NivelesEnPuntos {
  /** dB por punto; NaN si el punto coincide con un elemento; −Infinity en un nulo total. */
  niveles: Float64Array;
  evaluaciones: number;
}

/** Qué cálculo pide los puntos, para que el mensaje del límite de trabajo diga qué cambiar. */
export interface ContextoDelLimite {
  /** Nombre del cálculo: «Malla», «Corte», «Perfil»… */
  campo: string;
  /** Qué puede cambiar la persona para bajar el trabajo. */
  consejo: string;
  /**
   * Límite de evaluaciones para este cálculo. Por defecto MAXIMO_EVALUACIONES_ARREGLO. Una
   * página interactiva puede pedir uno menor para no congelarse.
   */
  maximo?: number;
}

const LIMITE_MALLA: ContextoDelLimite = {
  campo: "Malla",
  consejo: "Aumenta el paso de la malla, usa menos elementos o una banda más grave.",
};

/** Nivel en cada punto. Se usa en el mapa en planta, el corte vertical y el perfil. */
export function nivelesEnPuntos(
  fuentes: FuenteArreglo[], puntos: Punto3D[], espectro: Espectro, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
  limite: ContextoDelLimite = LIMITE_MALLA,
): NivelesEnPuntos {
  exigirFuentesArreglo(fuentes);
  exigirEspectro(espectro);
  exigirModo(modo);
  exigirPositivo(c, "Velocidad del sonido (m/s)");
  // 1.ª pasada, barata (solo distancias): cuenta el trabajo ANTES de preparar directividades,
  // para no llenar la memoria con un cálculo que de todos modos se va a rechazar.
  let evaluaciones = 0;
  puntos.forEach((p, i) => {
    exigirPunto(p, `Punto ${i + 1}`);
    let minimo = Infinity, maximo = -Infinity, escala = 0;
    for (const f of fuentes) {
      const t = Math.hypot(p.x - f.posicion.x, p.y - f.posicion.y, p.z - f.posicion.z) / c + f.retardo;
      minimo = Math.min(minimo, t); maximo = Math.max(maximo, t);
      escala = Math.max(escala, (f.directividad.tamano ?? 0) / c);
    }
    const porPunto = espectro.tipo === "frecuencia" ? 1 : puntosBandaArreglo(espectro.banda, maximo - minimo, escala, modo);
    evaluaciones += porPunto * fuentes.length;
  });
  const maximo = limite.maximo ?? MAXIMO_EVALUACIONES_ARREGLO;
  if (evaluaciones > maximo) {
    throw new ErrorDeEntrada(limite.campo,
      `${limite.campo}: el cálculo necesita ${evaluaciones.toLocaleString("es-CO")} evaluaciones y el máximo es ${maximo.toLocaleString("es-CO")}. ${limite.consejo}`);
  }
  // 2.ª pasada: cada punto se calcula y se descarta; no se guardan los recorridos.
  const niveles = new Float64Array(puntos.length);
  puntos.forEach((p, n) => {
    const ts = trayectosSinValidar(fuentes, p, c);
    niveles[n] = !ts
      ? Number.NaN
      : nivelDesdeCuadratica(espectro.tipo === "frecuencia"
        ? cuadraticaArreglo(ts, espectro.frecuencia, modo)
        : cuadraticaArregloEnBanda(ts, espectro.banda, modo, espectro.excitacion));
  });
  return { niveles, evaluaciones };
}

export interface MapaArreglo extends MapaVarias {
  malla: Malla;
}

/** Menor y mayor nivel finito. Si no hay ninguno (todo nulo o sin dato), los dos son NaN. */
function extremos(niveles: Float64Array): { minimo: number; maximo: number } {
  let minimo = Infinity, maximo = -Infinity;
  for (const n of niveles) if (Number.isFinite(n)) { minimo = Math.min(minimo, n); maximo = Math.max(maximo, n); }
  return minimo === Infinity ? { minimo: Number.NaN, maximo: Number.NaN } : { minimo, maximo };
}

/** Mapa en planta (a la altura de oído) del arreglo. */
export function mapaArreglo(
  fuentes: FuenteArreglo[], malla: Malla, espectro: Espectro, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
  maximoEvaluaciones?: number,
): MapaArreglo {
  const { xs, ys } = puntosDeMalla(malla);
  const puntos: Punto3D[] = [];
  for (let j = 0; j < ys.length; j++) for (let i = 0; i < xs.length; i++) puntos.push({ x: xs[i], y: ys[j], z: malla.alturaOido });
  const { niveles } = nivelesEnPuntos(fuentes, puntos, espectro, modo, c, { ...LIMITE_MALLA, maximo: maximoEvaluaciones });
  return {
    xs, ys, niveles, ...extremos(niveles), malla: { ...malla }, modo, espectro,
    frecuencia: espectro.tipo === "frecuencia" ? espectro.frecuencia : espectro.banda.centro,
    procedencia: procedenciaArreglo(fuentes, modo, [
      describirEspectro(espectro),
      `Público plano a ${es(malla.alturaOido)} m de altura de oído.`,
      "Los nulos totales (−∞ dB) no cuentan como mínimo del mapa.",
    ]),
  };
}

export { extremos as extremosDeNiveles };

export interface OpcionesElementos {
  directividad: Directividad;
  /** Nivel en el eje a r₀ de cada elemento, antes de su ganancia (dB). */
  nivelEje: number;
  distanciaReferencia: number;
  escala: Escala;
  /** Ganancia de cada elemento (dB). Por defecto 0. */
  ganancias?: number[];
  /** Retardo de cada elemento (s). Por defecto 0. */
  retardos?: number[];
  /** Polaridad invertida de cada elemento. Por defecto no. */
  polaridades?: boolean[];
}

/** Convierte la geometría de un arreglo en fuentes para el motor. */
export function fuentesDeArreglo(cfg: ConfiguracionArreglo, op: OpcionesElementos): FuenteArreglo[] {
  const elementos = ubicarElementos(cfg);
  const n = elementos.length;
  const largo = (lista: unknown[] | undefined, nombre: string) => {
    if (lista !== undefined && (!Array.isArray(lista) || lista.length !== n)) {
      throw new ErrorDeEntrada(nombre, `${nombre}: hace falta un valor por elemento (${n}).`);
    }
  };
  largo(op.ganancias, "Ganancias");
  largo(op.retardos, "Retardos");
  largo(op.polaridades, "Polaridades");
  const fuentes = elementos.map((e, k) => ({
    nombre: e.nombre, posicion: e.centro, orientacion: e.orientacion, directividad: op.directividad,
    nivelEje: op.nivelEje + (op.ganancias?.[k] ?? 0), distanciaReferencia: op.distanciaReferencia, escala: op.escala,
    retardo: op.retardos?.[k] ?? 0, fasePropia: 0, polaridadInvertida: op.polaridades?.[k] ?? false,
  }));
  return exigirFuentesArreglo(fuentes);
}
