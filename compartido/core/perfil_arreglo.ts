// Perfil comercial de un elemento de arreglo: formato JSON, validación y conversión. Etapa 4 (P3).
//
// El perfil reúne lo que hace falta para identificar una simulación con un modelo real:
// geometría, bisagra, ángulos permitidos, nivel en el eje, latencia y directividad por banda
// CON referencia de fase. Todo dato desconocido se escribe "FALTA…" (o null) y se informa.
// Ningún dato se inventa: si falta algo, el perfil no se puede usar y se dice qué falta.
//
// Directividad del perfil (modelo separable, como la polar de la Etapa 2):
//   G(az, el) = Gh(az) + Gv(el) (dB)      φ(az, el) = φh(az) + φv(el) (grados)
//   D = 10^(G/20) · exp(j·φ)
// Cada banda debe estar normalizada al eje: G = 0 dB y φ = 0° en 0°. Entre ángulos se
// interpola linealmente; fuera de los datos se mantiene el extremo. Entre bandas se interpola
// linealmente en log(f) la ganancia (dB) y la fase (grados); fuera de ellas se usa la extrema.
// La fase se interpola por el camino más corto (diferencia envuelta a ±180°): de 170° a −170°
// pasa por 180°. Las muestras vecinas deben diferir menos de 180°.

import type { ConfiguracionArreglo } from "./arreglo.ts";
import type { Complejo } from "./complejo.ts";
import type { Directividad } from "./elemento.ts";
import type { Punto3D } from "./geometria.ts";
import type { OpcionesElementos } from "./motor_arreglo.ts";
import { procedencia, type Escala } from "./resultado.ts";
import { ErrorDeEntrada } from "./validacion.ts";

export const FORMATO_PERFIL = "msound-perfil-arreglo";
export const VERSION_PERFIL = 1;

export interface CurvaPerfil {
  angulos_grados: number[];
  ganancia_db: number[];
  fase_grados: number[];
}

export interface BandaPerfil {
  frecuencia_hz: number;
  horizontal: CurvaPerfil;
  vertical: CurvaPerfil;
}

export interface PerfilArreglo {
  formato: typeof FORMATO_PERFIL;
  version: number;
  modelo: string;
  fabricante: string;
  /** Documento o archivo del fabricante, con fecha. */
  fuente: string;
  elemento: {
    altura_m: number;
    retroceso_centro_acustico_m: number;
    /** Solo se admite "delantera" (la geometría de core/arreglo.ts). */
    bisagra: "delantera";
  };
  angulos_permitidos_grados: number[];
  nivel_eje: { valor_db: number; distancia_m: number; escala: Escala; condicion: string };
  latencia_s: number;
  directividad: { referencia_fase: string; bandas: BandaPerfil[] };
}

export interface LecturaPerfil {
  /** Solo si el perfil está completo y es válido. */
  perfil?: PerfilArreglo;
  /** Rutas de los datos marcados "FALTA" o vacíos. */
  faltantes: string[];
  /** Datos presentes pero inválidos. */
  errores: string[];
}

const esFalta = (v: unknown) => v === null || v === undefined || (typeof v === "string" && /^\s*FALTA/i.test(v));

/** Lee el texto JSON de un perfil y dice qué falta o qué está mal. No lanza por datos faltantes. */
export function leerPerfilArreglo(texto: string): LecturaPerfil {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { faltantes: [], errores: ["El archivo no es JSON válido."] };
  }
  return leerPerfilDatos(datos);
}

/**
 * Igual que leerPerfilArreglo, pero sobre un objeto ya leído. Se usa también para comprobar un
 * perfil antes de convertirlo, sin pasar por JSON (que convertiría un NaN en null y lo haría
 * parecer un dato faltante).
 */
export function leerPerfilDatos(datos: unknown): LecturaPerfil {
  const faltantes: string[] = [], errores: string[] = [];
  const raiz = (datos ?? {}) as Record<string, unknown>;
  const obtener = (ruta: string): unknown => ruta.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), raiz);
  const texto_ = (ruta: string) => {
    const v = obtener(ruta);
    if (esFalta(v)) faltantes.push(ruta);
    else if (typeof v !== "string" || !v.trim()) errores.push(`${ruta}: debe ser un texto.`);
  };
  const numero = (ruta: string, positivo: boolean, noNegativo = false) => {
    const v = obtener(ruta);
    if (esFalta(v)) { faltantes.push(ruta); return; }
    if (typeof v !== "number" || !Number.isFinite(v)) errores.push(`${ruta}: debe ser un número.`);
    else if (positivo && v <= 0) errores.push(`${ruta}: debe ser mayor que 0.`);
    else if (noNegativo && v < 0) errores.push(`${ruta}: no puede ser negativo.`);
  };

  if (raiz.formato !== FORMATO_PERFIL) errores.push(`formato: debe ser "${FORMATO_PERFIL}".`);
  if (raiz.version !== VERSION_PERFIL) errores.push(`version: este programa lee la versión ${VERSION_PERFIL}.`);
  texto_("modelo"); texto_("fabricante"); texto_("fuente");
  numero("elemento.altura_m", true);
  numero("elemento.retroceso_centro_acustico_m", false, true);
  const bisagra = obtener("elemento.bisagra");
  if (esFalta(bisagra)) faltantes.push("elemento.bisagra");
  else if (bisagra !== "delantera") errores.push("elemento.bisagra: por ahora solo se admite \"delantera\".");

  const angulos = obtener("angulos_permitidos_grados");
  if (esFalta(angulos)) faltantes.push("angulos_permitidos_grados");
  else if (!Array.isArray(angulos) || angulos.length === 0 || angulos.some(a => typeof a !== "number" || !Number.isFinite(a) || a < 0 || a > 90)) {
    errores.push("angulos_permitidos_grados: lista de números entre 0 y 90.");
  }

  numero("nivel_eje.valor_db", false);
  numero("nivel_eje.distancia_m", true);
  const escala = obtener("nivel_eje.escala");
  if (esFalta(escala)) faltantes.push("nivel_eje.escala");
  else if (escala !== "relativa" && escala !== "calibrada") errores.push("nivel_eje.escala: \"relativa\" o \"calibrada\".");
  texto_("nivel_eje.condicion");
  numero("latencia_s", false, true);
  texto_("directividad.referencia_fase");

  const bandas = obtener("directividad.bandas");
  if (esFalta(bandas)) faltantes.push("directividad.bandas");
  else if (!Array.isArray(bandas) || bandas.length === 0) errores.push("directividad.bandas: hace falta al menos una banda.");
  else validarBandas(bandas as BandaPerfil[], errores, faltantes);

  const completo = faltantes.length === 0 && errores.length === 0;
  return { ...(completo ? { perfil: datos as PerfilArreglo } : {}), faltantes, errores };
}

function validarBandas(bandas: BandaPerfil[], errores: string[], faltantes: string[]): void {
  let anterior = 0;
  bandas.forEach((b, i) => {
    const ruta = `directividad.bandas[${i}]`;
    if (esFalta(b?.frecuencia_hz)) { faltantes.push(`${ruta}.frecuencia_hz`); return; }
    if (typeof b.frecuencia_hz !== "number" || !(b.frecuencia_hz > anterior)) {
      errores.push(`${ruta}.frecuencia_hz: las frecuencias deben ser positivas y crecientes.`);
      return;
    }
    anterior = b.frecuencia_hz;
    for (const [plano, limite] of [["horizontal", 180], ["vertical", 90]] as const) {
      const c = b[plano];
      const r = `${ruta}.${plano}`;
      if (esFalta(c)) { faltantes.push(r); continue; }
      // Un «FALTA» dentro de una curva es un dato que falta, no un error.
      const listas = ["angulos_grados", "ganancia_db", "fase_grados"] as const;
      const vacias = listas.filter(k => esFalta(c[k]) || (Array.isArray(c[k]) && c[k].some(esFalta)));
      if (vacias.length) { vacias.forEach(k => faltantes.push(`${r}.${k}`)); continue; }
      const n = c.angulos_grados?.length;
      if (!n || n < 2 || c.ganancia_db?.length !== n || c.fase_grados?.length !== n) {
        errores.push(`${r}: hacen falta al menos 2 ángulos, cada uno con ganancia y fase.`);
        continue;
      }
      const todos = [...c.angulos_grados, ...c.ganancia_db, ...c.fase_grados];
      if (todos.some(v => typeof v !== "number" || !Number.isFinite(v))) { errores.push(`${r}: todos los valores deben ser números.`); continue; }
      if (c.angulos_grados.some((a, k) => Math.abs(a) > limite || (k > 0 && a <= c.angulos_grados[k - 1]))) {
        errores.push(`${r}: ángulos crecientes, sin repetir, dentro de ±${limite}°.`);
        continue;
      }
      const g0 = interpolar(c.angulos_grados, c.ganancia_db, 0), f0 = interpolarFase(c.angulos_grados, c.fase_grados, 0);
      if (Math.abs(g0) > 1e-9 || Math.abs(f0) > 1e-9) errores.push(`${r}: debe estar normalizada al eje (0 dB y 0° en 0°).`);
    }
  });
}

/** Busca el tramo [xs[i−1], xs[i]] que contiene x. Fuera de los datos devuelve el extremo. */
function tramo(xs: number[], x: number): { i: number; t: number } | { extremo: number } {
  const n = xs.length;
  if (x <= xs[0]) return { extremo: 0 };
  if (x >= xs[n - 1]) return { extremo: n - 1 };
  let i = 1;
  while (xs[i] < x) i++;
  if (xs[i] === x) return { extremo: i }; // en una muestra vale su dato, sin sumarle vueltas de 360°
  return { i, t: (x - xs[i - 1]) / (xs[i] - xs[i - 1]) };
}

/** Interpolación lineal; fuera de los datos se mantiene el extremo. */
function interpolar(xs: number[], ys: number[], x: number): number {
  const p = tramo(xs, x);
  if ("extremo" in p) return ys[p.extremo];
  return ys[p.i - 1] + p.t * (ys[p.i] - ys[p.i - 1]);
}

/** Diferencia de fase envuelta a (−180°, 180°]. */
export function diferenciaDeFase(desde: number, hasta: number): number {
  const d = (((hasta - desde) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

/**
 * Interpolación de una fase (grados) por el camino más corto entre dos muestras vecinas:
 * de 170° a −170° pasa por 180°, no por 0°. Por eso las muestras deben estar lo bastante
 * juntas para que la fase cambie menos de 180° entre ellas.
 */
export function interpolarFase(xs: number[], ys: number[], x: number): number {
  const p = tramo(xs, x);
  if ("extremo" in p) return ys[p.extremo];
  return ys[p.i - 1] + p.t * diferenciaDeFase(ys[p.i - 1], ys[p.i]);
}

function exigirCompleto(perfil: PerfilArreglo): PerfilArreglo {
  const l = leerPerfilDatos(perfil);
  if (!l.perfil) {
    throw new ErrorDeEntrada("Perfil",
      `Perfil: no se puede usar. ${[...l.faltantes.map(f => `Falta ${f}.`), ...l.errores].join(" ")}`);
  }
  return perfil;
}

/** Directividad compleja del perfil, interpolada en ángulo y en log(f). */
export function directividadDesdePerfil(perfil: PerfilArreglo): Directividad {
  exigirCompleto(perfil);
  const bandas = perfil.directividad.bandas;
  const grados = 180 / Math.PI;
  return {
    nombre: `${perfil.fabricante} ${perfil.modelo} (perfil)`,
    independienteDeFrecuencia: bandas.length === 1,
    tamano: perfil.elemento.altura_m,
    preparar(azimut, elevacion) {
      const az = azimut * grados, el = elevacion * grados;
      const porBanda = bandas.map(b => ({
        g: interpolar(b.horizontal.angulos_grados, b.horizontal.ganancia_db, az) + interpolar(b.vertical.angulos_grados, b.vertical.ganancia_db, el),
        f: interpolarFase(b.horizontal.angulos_grados, b.horizontal.fase_grados, az) + interpolarFase(b.vertical.angulos_grados, b.vertical.fase_grados, el),
      }));
      const logs = bandas.map(b => Math.log(b.frecuencia_hz));
      const g = porBanda.map(p => p.g), fi = porBanda.map(p => p.f);
      return (f: number): Complejo => {
        const lf = Math.log(f);
        const ganancia = interpolar(logs, g, lf), fase = interpolarFase(logs, fi, lf) / grados;
        const m = 10 ** (ganancia / 20);
        return { re: m * Math.cos(fase), im: m * Math.sin(fase) };
      };
    },
    procedencia: procedencia("perfil_fabricante", perfil.nivel_eje.escala, [
      `Perfil de ${perfil.fabricante} ${perfil.modelo}. Fuente: ${perfil.fuente}.`,
      `Referencia de fase del perfil: ${perfil.directividad.referencia_fase}.`,
      "La fase del perfil se usa tal cual, referida al centro acústico. Si el fabricante la da referida a otro punto (por ejemplo la cara frontal), el recorrido hasta el centro se contaría dos veces: revisa la referencia antes de usarlo.",
      "Modelo separable: G = Gh + Gv y φ = φh + φv. Interpolación lineal en ángulo y en log(f); la fase, por el camino más corto entre muestras vecinas.",
      "Solo se usa la directividad relativa al eje; la respuesta en frecuencia en el eje no se modela.",
    ]),
  };
}

/** Configuración del arreglo con la geometría y los ángulos permitidos del perfil. */
export function configuracionDesdePerfil(
  perfil: PerfilArreglo, nombre: string, colgado: Punto3D, azimut: number, inclinacionSuperior: number, angulos: number[],
): ConfiguracionArreglo {
  exigirCompleto(perfil);
  return {
    nombre, colgado, azimut, inclinacionSuperior, angulos,
    altura: perfil.elemento.altura_m,
    retrocesoCentro: perfil.elemento.retroceso_centro_acustico_m,
    angulosPermitidos: perfil.angulos_permitidos_grados.map(a => (a * Math.PI) / 180),
  };
}

/**
 * Opciones de los elementos según el perfil: su directividad, su nivel en el eje (con la
 * distancia y la escala del perfil) y su latencia, igual para los `n` elementos.
 */
export function opcionesDesdePerfil(perfil: PerfilArreglo, n: number): OpcionesElementos {
  exigirCompleto(perfil);
  if (!Number.isInteger(n) || n < 1) throw new ErrorDeEntrada("Elementos", "Elementos: debe ser un entero mayor o igual que 1.");
  return {
    directividad: directividadDesdePerfil(perfil),
    nivelEje: perfil.nivel_eje.valor_db,
    distanciaReferencia: perfil.nivel_eje.distancia_m,
    escala: perfil.nivel_eje.escala,
    retardos: Array(n).fill(perfil.latencia_s),
  };
}
