// Suma de varias cajas en un punto: coherente (con fase) o incoherente (energía). Etapa 3.
//
// Presión compleja de la caja i en un punto, a la frecuencia f:
//   Pᵢ(f) = Aᵢ · Dᵢ(az, el) · (r₀ / rᵢ) · exp[j(φᵢ − 2π·f·tᵢ)] · (−1 si la polaridad está invertida)
//   Aᵢ = 10^(L_eje/20)   amplitud en el eje a r₀ (real: NO contiene fase de recorrido)
//   Dᵢ = 10^(G/20)       polar de magnitud (sin fase de directividad)
//   tᵢ = rᵢ / c + τᵢ     llegada: recorrido completo más retardo electrónico (igual que core/retardo.ts)
//   φᵢ                   fase propia de la caja (rad)
// Exponente negativo: un retardo mayor hace bajar la fase (docs/convenciones.md).
//
// Briefing: Pᵢ = Aᵢ Dᵢ (r₀/rᵢ) exp[−j2πf((rᵢ−r₀)/c + τᵢ)], con Aᵢ complejo que ya incluye el
// recorrido hasta r₀. Aquí Aᵢ es real y se aplica el recorrido completo rᵢ/c: es la misma
// fórmula cuando Aᵢ = |Aᵢ|·exp(−j2πf r₀/c). Así el recorrido no se cuenta dos veces.
//
// Suma coherente (misma señal en todas las cajas):  |P|² = |Σ Pᵢ|²
// Suma incoherente (señales independientes):         |P|² = Σ |Pᵢ|²
// Nivel = 10·log₁₀(|P|²), en la misma escala que L_eje (relativa o calibrada).

import { angulosDesdeCaja, type Orientacion } from "./cobertura.ts";
import { promedioEnBanda, exigirBanda, exigirExcitacion, NOMBRE_EXCITACION, type BandaFrecuencia, type Excitacion } from "./bandas.ts";
import { magnitudCuadrada, polarAComplejo, type Complejo } from "./complejo.ts";
import { VELOCIDAD_SONIDO_DEFECTO } from "./constantes.ts";
import { envolver } from "./fase.ts";
import { exigirPunto, type Punto3D } from "./geometria.ts";
import { gananciaPolar, type Polar } from "./polar.ts";
import { procedencia, type Escala, type Origen, type Procedencia } from "./resultado.ts";
import { ErrorDeEntrada, exigirFinito, exigirNoNegativo, exigirPositivo } from "./validacion.ts";

export interface FuenteCoherente {
  nombre: string;
  posicion: Punto3D;
  orientacion: Orientacion;
  /** Polar de magnitud normalizada (0 dB en el eje). */
  polar: Polar;
  /** Nivel en el eje a `distanciaReferencia` (dB). */
  nivelEje: number;
  /** r₀ (m) */
  distanciaReferencia: number;
  escala: Escala;
  /** τ, retardo electrónico (s), ≥ 0 */
  retardo: number;
  /** φ, fase propia (rad). Si no se conoce, 0 (supuesto). */
  fasePropia: number;
  polaridadInvertida: boolean;
}

export type ModoSuma = "coherente" | "incoherente";

export const NOMBRE_MODO: Record<ModoSuma, string> = {
  coherente: "Coherente (misma señal)",
  incoherente: "Incoherente (señales independientes)",
};

/** Lo que no depende de la frecuencia: amplitud, llegada y fase inicial de una caja en un punto. */
export interface Contribucion {
  nombre: string;
  /** |Pᵢ| (lineal) */
  amplitud: number;
  /** tᵢ = rᵢ/c + τᵢ (s) */
  llegada: number;
  /** φᵢ (+π si la polaridad está invertida), rad */
  faseInicial: number;
  /** m */
  distancia: number;
}

export function exigirModo(m: ModoSuma): ModoSuma {
  if (m !== "coherente" && m !== "incoherente") throw new ErrorDeEntrada("Modo de suma", "Modo de suma: debe ser «coherente» o «incoherente».");
  return m;
}

export function exigirFuentes(fuentes: FuenteCoherente[]): FuenteCoherente[] {
  if (!Array.isArray(fuentes) || fuentes.length === 0) throw new ErrorDeEntrada("Cajas", "Cajas: hace falta al menos una.");
  fuentes.forEach((f, i) => {
    const campo = `Caja ${f?.nombre || i + 1}`;
    if (!f?.nombre) throw new ErrorDeEntrada(campo, `${campo}: necesita un nombre.`);
    exigirPunto(f.posicion, `${campo}: posición`);
    exigirFinito(f.orientacion?.azimut, `${campo}: azimut (rad)`);
    exigirFinito(f.orientacion?.elevacion, `${campo}: elevación (rad)`);
    if (!f.polar) throw new ErrorDeEntrada(campo, `${campo}: falta la polar.`);
    exigirFinito(f.nivelEje, `${campo}: nivel en el eje (dB)`);
    exigirPositivo(f.distanciaReferencia, `${campo}: distancia de referencia r₀ (m)`);
    exigirNoNegativo(f.retardo, `${campo}: retardo (s)`);
    exigirFinito(f.fasePropia, `${campo}: fase propia (rad)`);
    if (typeof f.polaridadInvertida !== "boolean") throw new ErrorDeEntrada(campo, `${campo}: polaridad invertida debe ser sí o no.`);
    if (f.escala !== "relativa" && f.escala !== "calibrada") throw new ErrorDeEntrada(campo, `${campo}: escala desconocida.`);
  });
  return fuentes;
}

/** Calcula las contribuciones sin volver a validar (uso interno en bucles largos). */
function contribucionesSinValidar(fuentes: FuenteCoherente[], punto: Punto3D, c: number): Contribucion[] {
  return fuentes.map(f => {
    const a = angulosDesdeCaja(f.posicion, f.orientacion, punto);
    if (a.distancia === 0) throw new ErrorDeEntrada("Punto", `Punto: coincide con la posición de la caja ${f.nombre}.`);
    const g = gananciaPolar(f.polar, a.azimut, a.elevacion);
    return {
      nombre: f.nombre,
      amplitud: 10 ** ((f.nivelEje + g) / 20) * (f.distanciaReferencia / a.distancia),
      llegada: a.distancia / c + f.retardo,
      faseInicial: f.fasePropia + (f.polaridadInvertida ? Math.PI : 0),
      distancia: a.distancia,
    };
  });
}

export function contribuciones(fuentes: FuenteCoherente[], punto: Punto3D, c = VELOCIDAD_SONIDO_DEFECTO): Contribucion[] {
  exigirFuentes(fuentes);
  exigirPunto(punto, "Punto");
  exigirPositivo(c, "Velocidad del sonido (m/s)");
  return contribucionesSinValidar(fuentes, punto, c);
}

/** Pᵢ(f) a partir de su contribución. */
export function presionDe(k: Contribucion, f: number): Complejo {
  return polarAComplejo(k.amplitud, k.faseInicial - 2 * Math.PI * f * k.llegada);
}

/** |P|² total a la frecuencia f. */
export function cuadraticaTotal(ks: Contribucion[], f: number, modo: ModoSuma): number {
  if (modo === "incoherente") return ks.reduce((s, k) => s + k.amplitud * k.amplitud, 0);
  let re = 0, im = 0;
  for (const k of ks) {
    const theta = k.faseInicial - 2 * Math.PI * f * k.llegada;
    re += k.amplitud * Math.cos(theta);
    im += k.amplitud * Math.sin(theta);
  }
  return re * re + im * im;
}

/** 10·log₁₀(|P|²). Un nulo perfecto da −Infinity (se muestra como «nulo total»). */
export const nivelDesdeCuadratica = (p2: number): number => (p2 > 0 ? 10 * Math.log10(p2) : -Infinity);

function origenComun(fuentes: FuenteCoherente[]): Origen {
  return fuentes.every(f => f.polar.procedencia.origen === "perfil_fabricante") ? "perfil_fabricante" : "modelo_ideal";
}

function escalaComun(fuentes: FuenteCoherente[]): Escala {
  return fuentes.every(f => f.escala === "calibrada") ? "calibrada" : "relativa";
}

export function procedenciaSuma(fuentes: FuenteCoherente[], modo: ModoSuma, extra: string[] = []): Procedencia {
  const polares = [...new Set(fuentes.map(f => `${f.polar.nombre} (${f.polar.frecuencia} Hz)`))];
  const escala = escalaComun(fuentes);
  return procedencia(origenComun(fuentes), escala, [
    "Campo directo, cajas puntuales, sin reflexiones ni absorción del aire.",
    modo === "coherente"
      ? "Suma coherente: todas las cajas reproducen la misma señal; se suman presiones con su fase."
      : "Suma incoherente: señales independientes; se suman energías (|Pᵢ|²), sin fase.",
    "La polar es solo de magnitud: se supone fase de directividad nula.",
    "Fase propia y polaridad de cada caja: datos que tú das. Si no se conocen se usa 0 rad (supuesto).",
    `Polar usada: ${polares.join("; ")}. Se aplica igual a todas las frecuencias.`,
    ...extra,
    ...(escala === "relativa" ? ["Nivel relativo: no son dB SPL."] : []),
  ]);
}

export interface NivelPorCaja {
  nombre: string;
  /** dB de esa caja sola */
  nivel: number;
  /** s */
  llegada: number;
  /** fase de Pᵢ envuelta a (−π, π], rad */
  fase: number;
  distancia: number;
}

export interface SumaEnPunto {
  frecuencia: number;
  modo: ModoSuma;
  /** dB; −Infinity si es un nulo total */
  nivel: number;
  porCaja: NivelPorCaja[];
  /** nivel − nivel de la caja más fuerte (dB): ganancia o pérdida por sumar */
  respectoAMasFuerte: number;
  procedencia: Procedencia;
}

export function sumaEnPunto(
  fuentes: FuenteCoherente[], punto: Punto3D, frecuencia: number, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
): SumaEnPunto {
  exigirPositivo(frecuencia, "Frecuencia (Hz)");
  exigirModo(modo);
  const ks = contribuciones(fuentes, punto, c);
  const porCaja = ks.map(k => {
    const p = presionDe(k, frecuencia);
    return {
      nombre: k.nombre, nivel: nivelDesdeCuadratica(magnitudCuadrada(p)), llegada: k.llegada,
      fase: envolver(Math.atan2(p.im, p.re)), distancia: k.distancia,
    };
  });
  const nivel = nivelDesdeCuadratica(cuadraticaTotal(ks, frecuencia, modo));
  return {
    frecuencia, modo, nivel, porCaja,
    respectoAMasFuerte: nivel - Math.max(...porCaja.map(p => p.nivel)),
    procedencia: procedenciaSuma(fuentes, modo, [`Frecuencia única: ${frecuencia} Hz.`]),
  };
}

/** Frecuencias en escala logarítmica: fMin·2^(k/porOctava) hasta fMax. */
export function frecuenciasLogaritmicas(fMin: number, fMax: number, porOctava: number): Float64Array {
  exigirPositivo(fMin, "Frecuencia mínima (Hz)");
  exigirPositivo(fMax, "Frecuencia máxima (Hz)");
  exigirPositivo(porOctava, "Puntos por octava");
  if (fMax < fMin) throw new ErrorDeEntrada("Frecuencia máxima (Hz)", "Frecuencia máxima (Hz): debe ser mayor o igual que la mínima.");
  const n = Math.floor(Math.log2(fMax / fMin) * porOctava + 1e-9) + 1;
  if (n > 100_000) throw new ErrorDeEntrada("Puntos por octava", "Puntos por octava: demasiados puntos (máximo 100 000).");
  return Float64Array.from({ length: n }, (_, k) => fMin * 2 ** (k / porOctava));
}

export interface CurvaEnPunto {
  frecuencias: Float64Array;
  /** dB por frecuencia; −Infinity en un nulo total */
  niveles: Float64Array;
  modo: ModoSuma;
  procedencia: Procedencia;
}

/** Respuesta en frecuencia predicha en un punto (curva de magnitud). */
export function curvaEnPunto(
  fuentes: FuenteCoherente[], punto: Punto3D, frecuencias: ArrayLike<number>, modo: ModoSuma, c = VELOCIDAD_SONIDO_DEFECTO,
): CurvaEnPunto {
  exigirModo(modo);
  const ks = contribuciones(fuentes, punto, c);
  const fs = Float64Array.from(frecuencias);
  fs.forEach((f, i) => exigirPositivo(f, `Frecuencia ${i + 1} (Hz)`));
  const niveles = fs.map(f => nivelDesdeCuadratica(cuadraticaTotal(ks, f, modo)));
  return { frecuencias: fs, niveles, modo, procedencia: procedenciaSuma(fuentes, modo, ["Curva por frecuencia, sin suavizar."]) };
}

/**
 * Puntos por banda para no perder el peine: al menos 16 puntos por cada «diente»
 * (1/Δt de separación) dentro de la banda; mínimo 16 y máximo 8192.
 */
export function puntosParaBanda(b: BandaFrecuencia, ks: Contribucion[]): number {
  const llegadas = ks.map(k => k.llegada);
  const dispersion = Math.max(...llegadas) - Math.min(...llegadas);
  return Math.min(8192, Math.max(16, Math.ceil(16 * (b.superior - b.inferior) * dispersion)));
}

export function cuadraticaEnBanda(ks: Contribucion[], b: BandaFrecuencia, modo: ModoSuma, excitacion: Excitacion): number {
  if (modo === "incoherente") return cuadraticaTotal(ks, b.inferior, modo); // no depende de f en este modelo
  return promedioEnBanda(b, excitacion, puntosParaBanda(b, ks), f => cuadraticaTotal(ks, f, modo));
}

export interface NivelEnBanda {
  banda: BandaFrecuencia;
  nivel: number;
  modo: ModoSuma;
  excitacion: Excitacion;
  procedencia: Procedencia;
}

/** Nivel en una banda: se resuelve cada frecuencia y se promedia la energía con la excitación elegida. */
export function nivelEnBanda(
  fuentes: FuenteCoherente[], punto: Punto3D, banda: BandaFrecuencia, modo: ModoSuma, excitacion: Excitacion,
  c = VELOCIDAD_SONIDO_DEFECTO,
): NivelEnBanda {
  exigirBanda(banda);
  exigirModo(modo);
  exigirExcitacion(excitacion);
  const ks = contribuciones(fuentes, punto, c);
  return {
    banda, modo, excitacion,
    nivel: nivelDesdeCuadratica(cuadraticaEnBanda(ks, banda, modo, excitacion)),
    procedencia: procedenciaSuma(fuentes, modo, [
      `Banda ${Math.round(banda.inferior)}–${Math.round(banda.superior)} Hz; excitación: ${NOMBRE_EXCITACION[excitacion]} (la eliges tú).`,
    ]),
  };
}

export interface Nulos {
  /** Frecuencias (Hz) de los nulos, de menor a mayor, hasta fMax. */
  frecuencias: number[];
  /** true si las dos señales están en contrafase en todas las frecuencias (Δt = 0 y desfase π). */
  enTodas: boolean;
}

/**
 * Nulos ideales de DOS señales de igual amplitud: frecuencias donde la diferencia de fase
 * desfase − 2π·f·Δt vale π (más vueltas enteras). Δt = t₂ − t₁ (s), desfase = φ₂ − φ₁ (+π
 * si una polaridad está invertida). Con 1 ms y desfase 0: 500, 1500, 2500 Hz…
 * Si las amplitudes difieren, en esas frecuencias hay mínimos, no nulos totales.
 */
export function nulosIdeales(diferenciaTiempo: number, fMax: number, desfase = 0): Nulos {
  exigirFinito(diferenciaTiempo, "Diferencia de tiempo (s)");
  exigirPositivo(fMax, "Frecuencia máxima (Hz)");
  exigirFinito(desfase, "Desfase (rad)");
  if (diferenciaTiempo === 0) {
    return { frecuencias: [], enTodas: Math.abs(envolver(desfase - Math.PI)) < 1e-12 };
  }
  // f·Δt = (desfase − π)/(2π) − k  →  f = (b + n)/|Δt|, n = 0, 1, 2…
  const a = (desfase - Math.PI) / (2 * Math.PI);
  const b0 = diferenciaTiempo > 0 ? a : -a;
  let v = b0 - Math.floor(b0);
  if (v < 1e-12) v = 1; // f = 0 no cuenta como nulo audible
  const frecuencias: number[] = [];
  const dt = Math.abs(diferenciaTiempo);
  for (let n = 0; (v + n) / dt <= fMax * (1 + 1e-12); n++) frecuencias.push((v + n) / dt);
  return { frecuencias, enTodas: false };
}
