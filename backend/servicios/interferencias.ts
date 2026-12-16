// Servicios de la página de interferencias (frontend/interferencias.html): curva y bandas en un
// receptor y mapa de varias cajas. Reciben los campos de la página (ms, grados) tal cual.

import { bandasTercioOctava, bandaTercio, type Excitacion } from "../core/bandas.ts";
import { gradosARadianes as rad } from "../core/fase.ts";
import {
  curvaEnPunto, frecuenciasLogaritmicas, nivelEnBanda, nulosIdeales, sumaEnPunto, type FuenteCoherente, type ModoSuma,
} from "../core/interferencia.ts";
import { porcentajeEnRango } from "../core/mapa.ts";
import { mapaVariasCajas, type Espectro } from "../core/mapa_multi.ts";
import { polarGaussiana, polarOmnidireccional } from "../core/polar.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";

export const F_MIN = 20;
export const F_MAX = 20000;

export interface CajaInterferencia {
  nombre: string; x: number; y: number; z: number; azimutGrados: number; elevacionGrados: number;
  nivel: number; retardoMs: number; faseGrados: number; polaridadInvertida: boolean;
}

export interface EscenaInterferencias {
  polar: "omni" | "gaussiana"; aperturaHGrados: number; aperturaVGrados: number;
  cajas: CajaInterferencia[]; receptor: { x: number; y: number; z: number }; velocidad: number; excitacion: Excitacion;
}

function fuentesDe(e: EscenaInterferencias): FuenteCoherente[] {
  const frecuenciaPolar = 1000; // la polar sintética no depende de la frecuencia; se rotula 1 kHz
  const polar = e.polar === "omni"
    ? polarOmnidireccional(frecuenciaPolar)
    : polarGaussiana(frecuenciaPolar, rad(e.aperturaHGrados), rad(e.aperturaVGrados));
  return e.cajas.map(c => ({
    nombre: c.nombre,
    posicion: { x: c.x, y: c.y, z: c.z },
    orientacion: { azimut: rad(c.azimutGrados), elevacion: rad(c.elevacionGrados) },
    polar, nivelEje: c.nivel, distanciaReferencia: 1, escala: "relativa" as const,
    retardo: c.retardoMs / 1000, fasePropia: rad(c.faseGrados), polaridadInvertida: c.polaridadInvertida,
  }));
}

/** Curva por frecuencia, datos de llegada de A y B, nulos del peine y niveles por tercio de octava. */
export function receptor(e: EscenaInterferencias) {
  const fuentes = fuentesDe(e), punto = e.receptor, c = e.velocidad;
  const fs = frecuenciasLogaritmicas(F_MIN, F_MAX, 192);
  const coh = curvaEnPunto(fuentes, punto, fs, "coherente", c);
  const inc = curvaEnPunto(fuentes, punto, fs, "incoherente", c);

  const s = sumaEnPunto(fuentes, punto, 1000, "coherente", c);
  const [a, b] = s.porCaja;
  const dt = b.llegada - a.llegada;
  const desfase = (fuentes[1].fasePropia + (fuentes[1].polaridadInvertida ? Math.PI : 0))
    - (fuentes[0].fasePropia + (fuentes[0].polaridadInvertida ? Math.PI : 0));
  const nulos = nulosIdeales(dt, 2000, desfase);
  const diferenciaNivel = a.nivel - b.nivel;
  const igualNivel = Math.abs(diferenciaNivel) < 0.05;
  const r = 10 ** (-Math.abs(diferenciaNivel) / 20);
  const profundidadMinimos = !igualNivel && !nulos.enTodas ? 20 * Math.log10(Math.abs(1 - r) / (1 + r)) : undefined;

  const bandas = bandasTercioOctava(63, 8000).map(banda => ({
    centro: banda.centro,
    coherente: nivelEnBanda(fuentes, punto, banda, "coherente", e.excitacion, c).nivel,
    incoherente: nivelEnBanda(fuentes, punto, banda, "incoherente", e.excitacion, c).nivel,
  }));
  const procedencia = {
    ...coh.procedencia,
    supuestos: [...coh.procedencia.supuestos,
      `Bandas: se resuelve cada frecuencia y se promedia la energía con ${e.excitacion === "rosa" ? "ruido rosa" : "ruido blanco"} (lo eliges tú).`],
  };
  return {
    curvas: { fs, coherente: coh.niveles, incoherente: inc.niveles },
    a: { llegada: a.llegada, distancia: a.distancia, nivel: a.nivel },
    b: { llegada: b.llegada, distancia: b.distancia, nivel: b.nivel },
    diferenciaTiempo: dt, diferenciaNivel, igualNivel, nulos, profundidadMinimos, bandas, procedencia,
  };
}

/** Mapa en planta de la suma de las cajas, a una frecuencia o en un tercio de octava. */
export function mapa(e: EscenaInterferencias & {
  modo: ModoSuma; espectro: "frecuencia" | "banda"; frecuencia: number;
  xMin: number; xMax: number; yMin: number; yMax: number; paso: number; alturaOido: number; tolerancia: number;
}) {
  const fuentes = fuentesDe(e);
  const f = e.frecuencia;
  const banda = { ...bandaTercio(0) };
  if (e.espectro === "banda") {
    if (!(f > 0)) throw new ErrorDeEntrada("Frecuencia (Hz)", "Frecuencia (Hz): debe ser mayor que 0.");
    Object.assign(banda, { centro: f, inferior: f * 10 ** (-1 / 20), superior: f * 10 ** (1 / 20) });
  }
  const espectro: Espectro = e.espectro === "banda"
    ? { tipo: "banda", banda, excitacion: e.excitacion }
    : { tipo: "frecuencia", frecuencia: f };
  const m = mapaVariasCajas(fuentes, {
    xMin: e.xMin, xMax: e.xMax, yMin: e.yMin, yMax: e.yMax, paso: e.paso, alturaOido: e.alturaOido,
  }, espectro, e.modo, e.velocidad);
  if (!(e.tolerancia >= 0)) throw new ErrorDeEntrada("Tolerancia (dB)", "Tolerancia (dB): debe ser 0 o mayor.");
  const cobertura = porcentajeEnRango(m, m.maximo - e.tolerancia, m.maximo);
  return {
    mapa: m, cobertura, banda: e.espectro === "banda" ? banda : undefined,
    cajas: fuentes.map(fu => ({ nombre: fu.nombre, x: fu.posicion.x, y: fu.posicion.y })),
    receptor: { x: e.receptor.x, y: e.receptor.y },
  };
}
