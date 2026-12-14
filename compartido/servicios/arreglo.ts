// Servicios de la página del arreglo vertical (frontend/arreglo.html): comparación A/B en
// planta, perfiles del frente al fondo y corte vertical. Reciben los campos de la página.

import { ubicarElementos, type ConfiguracionArreglo, type ElementoUbicado } from "../core/arreglo.ts";
import { bandasTercioOctava, type Excitacion } from "../core/bandas.ts";
import { corteVertical, perfilFrenteFondo, type Corte } from "../core/corte.ts";
import { directividadLinea } from "../core/elemento.ts";
import { gradosARadianes as rad } from "../core/fase.ts";
import type { ModoSuma } from "../core/interferencia.ts";
import type { Malla } from "../core/mapa.ts";
import type { Espectro } from "../core/mapa_multi.ts";
import { fuentesDeArreglo, mapaArreglo, type FuenteArreglo } from "../core/motor_arreglo.ts";
import { polarGaussiana } from "../core/polar.ts";
import { compararMapas, type Rango } from "../core/uniformidad.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "../core/validacion.ts";

/** Límite de trabajo de cada etapa: 10 millones de evaluaciones (de 1 a 2 s). */
const PRESUPUESTO_ETAPA = 10_000_000;

type Nombre = "A" | "B";

export interface EntradaArreglo {
  /** Altura de cada elemento (m). */
  alturaElemento: number;
  retrocesoCentro: number;
  aperturaHGrados: number;
  configuraciones: { nombre: Nombre; angulos: string; z: number; inclinacionGrados: number }[];
  /** Índice en la lista de bandas() */
  banda: number;
  excitacion: Excitacion;
  modo: ModoSuma;
  malla: Malla;
  rango: Rango;
  velocidad: number;
}

/** Tercios de octava que ofrece la página (125 Hz a 8 kHz). */
export const bandas = () => bandasTercioOctava(125, 8000);

/** «0 1 2,5» → [0, 1, 2.5] (grados). Separadores: espacios o punto y coma. */
function leerAngulos(texto: string, campo: string): number[] {
  const partes = texto.trim() ? texto.trim().split(/[\s;]+/) : [];
  return partes.map((p, k) => {
    const v = Number(p.replace(",", "."));
    if (!Number.isFinite(v)) throw new ErrorDeEntrada(campo, `${campo}: «${p}» (ángulo ${k + 1}) no es un número.`);
    return v;
  });
}

interface Escena {
  elementos: Record<Nombre, ElementoUbicado[]>;
  fuentes: Record<Nombre, FuenteArreglo[]>;
  malla: Malla;
  espectro: Espectro;
}

function armarEscena(e: EntradaArreglo): Escena {
  // Se valida en grados para que el mensaje hable de grados, no de radianes.
  const aperturaH = exigirPositivo(e.aperturaHGrados, "Apertura horizontal (°)");
  const directividad = directividadLinea(e.alturaElemento, polarGaussiana(1000, rad(aperturaH), rad(40)));
  const opciones = { directividad, nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };
  const elementos = {} as Escena["elementos"], fuentes = {} as Escena["fuentes"];
  for (const c of e.configuraciones) {
    const angulos = leerAngulos(c.angulos, `Arreglo ${c.nombre}: ángulos`);
    const z = exigirFinito(c.z, `Arreglo ${c.nombre}: altura de colgado (m)`);
    const inclinacion = exigirFinito(c.inclinacionGrados, `Arreglo ${c.nombre}: inclinación del 1.er elemento (°)`);
    const cfg: ConfiguracionArreglo = {
      nombre: c.nombre, colgado: { x: 0, y: 0, z }, azimut: 0,
      inclinacionSuperior: rad(inclinacion), angulos: angulos.map(rad),
      altura: e.alturaElemento, retrocesoCentro: e.retrocesoCentro,
    };
    elementos[c.nombre] = ubicarElementos(cfg);
    fuentes[c.nombre] = fuentesDeArreglo(cfg, opciones);
  }
  const banda = bandas()[e.banda];
  if (!banda) throw new ErrorDeEntrada("Banda", "Banda: elige una banda de la lista.");
  return { elementos, fuentes, malla: e.malla, espectro: { tipo: "banda", banda, excitacion: e.excitacion } };
}

/** Mapas A y B, su comparación ponderada por área y los perfiles del frente al fondo. */
export function calcular(e: EntradaArreglo) {
  const s = armarEscena(e);
  const mapaA = mapaArreglo(s.fuentes.A, s.malla, s.espectro, e.modo, e.velocidad, PRESUPUESTO_ETAPA);
  const mapaB = mapaArreglo(s.fuentes.B, s.malla, s.espectro, e.modo, e.velocidad, PRESUPUESTO_ETAPA);
  const linea = { origen: { x: 0, y: 0 }, azimut: 0, desde: s.malla.yMin, hasta: s.malla.yMax, paso: Math.min(0.25, s.malla.paso), alturaOido: s.malla.alturaOido };
  const perfiles = {
    A: perfilFrenteFondo(s.fuentes.A, linea, s.espectro, e.modo, e.velocidad, PRESUPUESTO_ETAPA),
    B: perfilFrenteFondo(s.fuentes.B, linea, s.espectro, e.modo, e.velocidad, PRESUPUESTO_ETAPA),
  };
  return {
    elementos: s.elementos,
    malla: s.malla,
    centroBanda: s.espectro.tipo === "banda" ? s.espectro.banda.centro : 0,
    comparacion: { ...compararMapas(mapaA, mapaB, e.rango), mapaA, mapaB },
    perfiles,
    /** Mayor de los dos máximos: misma escala de color para A y B en planta. */
    referenciaPlanta: Math.max(mapaA.maximo, mapaB.maximo),
    referenciaPerfil: {
      A: Math.max(...perfiles.A.niveles.filter(Number.isFinite)),
      B: Math.max(...perfiles.B.niveles.filter(Number.isFinite)),
    },
  };
}

/**
 * Corte vertical de un arreglo. Si el cálculo pasa del límite de trabajo (muchos elementos en
 * una banda aguda), se duplica el paso hasta 4 veces; `paso` > `pasoInicial` indica que pasó.
 */
export function corte(e: EntradaArreglo, nombre: Nombre) {
  const s = armarEscena(e);
  const elementos = s.elementos[nombre];
  const zArriba = Math.max(...elementos.map(el => el.aristaSuperior.z));
  const uAtras = Math.min(...elementos.map(el => Math.min(el.aristaSuperior.y, el.aristaInferior.y, el.centro.y)));
  const uMax = s.malla.yMax;
  const pasoInicial = Math.max(0.05, Math.ceil((uMax / 160) * 20) / 20);
  let paso = pasoInicial, c: Corte | undefined;
  for (let intento = 0; !c; intento++) {
    try {
      c = corteVertical(s.fuentes[nombre], {
        origen: { x: 0, y: 0 }, azimut: 0, uMin: Math.floor(uAtras - 1), uMax,
        zMin: Math.min(0, s.malla.alturaOido - 1), zMax: Math.ceil(zArriba + 2), paso,
      }, s.espectro, e.modo, e.velocidad, PRESUPUESTO_ETAPA);
    } catch (error) {
      if (!(error instanceof ErrorDeEntrada) || error.campo !== "Corte" || intento >= 4) throw error;
      paso *= 2;
    }
  }
  return { corte: c, paso, pasoInicial };
}
