// Servicios de la página de calculadoras (frontend/calculadoras.html): retardo, longitud de onda,
// fase, SPL, mapa de una caja y ancho de cobertura. Reciben los valores tal como los escribe la
// persona (ms, grados) y devuelven resultados del núcleo, listos para mostrar.

import { anchoCobertura as calcularAncho } from "../core/cobertura.ts";
import { diferenciaDeFase, gradosARadianes as rad } from "../core/fase.ts";
import { mapaUnaCaja, porcentajeEnRango } from "../core/mapa.ts";
import { longitudDeOnda, velocidadSonidoPorTemperatura } from "../core/onda.ts";
import { polarGaussiana, polarOmnidireccional } from "../core/polar.ts";
import { compararAntesDespues } from "../core/retardo.ts";
import { nivelADistancia, splDesdePresion } from "../core/spl.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";

export interface PuntoNombrado { nombre: string; x: number; y: number; z: number }

export function retardo(e: {
  fuentes: (PuntoNombrado & { retardoMs: number })[]; receptores: PuntoNombrado[]; alinearEn: string; velocidad: number;
}) {
  return compararAntesDespues(
    e.fuentes.map(f => ({ nombre: f.nombre, posicion: { x: f.x, y: f.y, z: f.z }, retardo: f.retardoMs / 1000 })),
    e.receptores.map(r => ({ nombre: r.nombre, posicion: { x: r.x, y: r.y, z: r.z } })),
    e.alinearEn, e.velocidad,
  );
}

/** Longitud de onda. Si hay temperatura, la velocidad sale de ella; si no, se usa la escrita. */
export function onda(e: { frecuencia: number; velocidad: number; temperatura: number }) {
  const velocidad = Number.isFinite(e.temperatura) ? velocidadSonidoPorTemperatura(e.temperatura) : undefined;
  const r = longitudDeOnda(e.frecuencia, velocidad?.velocidad ?? e.velocidad);
  return {
    ...r,
    velocidadUsada: velocidad?.velocidad,
    procedencia: velocidad ? { ...r.procedencia, supuestos: [...velocidad.procedencia.supuestos, ...r.procedencia.supuestos] } : r.procedencia,
  };
}

export function fase(e: { frecuencia: number; diferenciaTiempoMs: number; fase1Grados: number; fase2Grados: number; polaridadInvertida: boolean }) {
  return diferenciaDeFase({
    frecuencia: e.frecuencia, diferenciaTiempo: e.diferenciaTiempoMs / 1000,
    fase1: rad(e.fase1Grados), fase2: rad(e.fase2Grados), polaridadInvertida: e.polaridadInvertida,
  });
}

export const splPresion = (presion: number) => splDesdePresion(presion);

export function splDistancia(e: { nivelReferencia: number; distanciaReferencia: number; distancia: number; escala: "calibrada" | "relativa" }) {
  const r = nivelADistancia(e.nivelReferencia, e.distanciaReferencia, e.distancia, e.escala);
  return { ...r, cambio: r.nivel - e.nivelReferencia };
}

export function mapaCaja(e: {
  x: number; y: number; z: number; azimutGrados: number; elevacionGrados: number;
  polar: "omni" | "gaussiana"; frecuencia: number; aperturaHGrados: number; aperturaVGrados: number;
  xMin: number; xMax: number; yMin: number; yMax: number; paso: number; alturaOido: number; tolerancia: number;
}) {
  const polar = e.polar === "omni"
    ? polarOmnidireccional(e.frecuencia)
    : polarGaussiana(e.frecuencia, rad(e.aperturaHGrados), rad(e.aperturaVGrados));
  const caja = {
    posicion: { x: e.x, y: e.y, z: e.z },
    orientacion: { azimut: rad(e.azimutGrados), elevacion: rad(e.elevacionGrados) },
    nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const,
  };
  const mapa = mapaUnaCaja(caja, polar, {
    xMin: e.xMin, xMax: e.xMax, yMin: e.yMin, yMax: e.yMax, paso: e.paso, alturaOido: e.alturaOido,
  });
  if (!(e.tolerancia >= 0)) throw new ErrorDeEntrada("Tolerancia (dB)", "Tolerancia (dB): debe ser 0 o mayor.");
  const cobertura = porcentajeEnRango(mapa, mapa.maximo - e.tolerancia, mapa.maximo);
  return { mapa, cobertura, caja: { x: e.x, y: e.y, azimut: caja.orientacion.azimut } };
}

export const anchoCobertura = (e: { distancia: number; aperturaGrados: number }) => calcularAncho(e.distancia, rad(e.aperturaGrados));
