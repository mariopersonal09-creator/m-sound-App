// Cámaras de video con trípode y puesto del mezclador (switcher).
// A 0° la cámara mira hacia el fondo, es decir, hacia la tarima cuando está entre el público; el operador queda detrás.
// Se arman en metros dentro de sus medidas: cada pieza va en partes del ancho, el fondo y el alto.

import type { Pieza } from "./stage-plot-equipo.ts";
import { barra, caja } from "./stage-plot-estructuras.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import type { Elemento, Tipo } from "./stage-plot-modelo.ts";

const cuerpo = "#4c5665", oscuro = "#232b37", metal = "#8f9aa5", vidrio = "#7acde8", rojo = "#c8402f", tela = "#39434f";

/** Giro para que una cámara puesta en (x, y) mire a un punto. */
export const giroHacia = (x: number, y: number, hasta: readonly [number, number]) => Math.round(Math.atan2(x - hasta[0], hasta[1] - y) * 180 / Math.PI);

function camaraVideo({ ancho: w, fondo: d, alto: h }: Elemento): Pieza[] {
  const p = (x: number, y: number, z: number): Vector => [x * w, y * d, z * h];
  const pies: [number, number][] = [[-0.48, -0.32], [0.48, -0.32], [0, 0.47]];
  return [
    ...pies.flatMap(([x, y]) => [barra(p(x, y, 0.02), p(x * 0.1, y * 0.1, 0.72), 0.04, metal), caja(x * w, y * d, 0, 0.06, 0.06, 0.03, oscuro)]),
    // Estrella que une las patas a media altura.
    ...pies.map(([x, y]) => barra(p(0, 0, 0.26), p(x * 0.66, y * 0.66, 0.26), 0.022, oscuro)),
    caja(0, 0, h * 0.71, 0.13, 0.13, h * 0.06, oscuro),
    // Brazo con que el operador mueve la cabeza.
    barra(p(0.06, -0.05, 0.75), p(0.16, -0.48, 0.66), 0.024, metal),
    caja(0, 0, h * 0.77, 0.11, 0.26, 0.02, metal),
    caja(0, -0.05 * d, h * 0.785, 0.16, 0.3, h * 0.14, cuerpo),
    caja(0, -0.05 * d, h * 0.925, 0.05, 0.2, h * 0.025, oscuro),
    // Lente con parasol hacia el fondo.
    barra([0, -0.05 * d + 0.15, h * 0.858], [0, -0.05 * d + 0.34, h * 0.858], 0.1, oscuro),
    barra([0, -0.05 * d + 0.34, h * 0.858], [0, -0.05 * d + 0.4, h * 0.858], 0.135, oscuro),
    caja(0, -0.05 * d + 0.402, h * 0.858 - 0.045, 0.09, 0.004, 0.09, vidrio),
    // Visor para el operador y luz de aire.
    caja(-0.09, -0.05 * d - 0.06, h * 0.9, 0.2, 0.05, h * 0.08, oscuro),
    caja(-0.09, -0.05 * d - 0.088, h * 0.906, 0.17, 0.004, h * 0.065, vidrio),
    caja(0, -0.05 * d + 0.08, h * 0.95, 0.05, 0.05, h * 0.05, rojo),
  ];
}

function switcher({ ancho: w, fondo: d, alto: h }: Elemento): Pieza[] {
  const mesa = h * 0.58, panel = Math.min(0.584, w * 0.5);
  const tablero: Pieza = { ...caja(-w * 0.2, -d * 0.14, mesa, panel, d * 0.5, 0.06, cuerpo) };
  // El panel sube hacia el fondo.
  tablero.vertices = tablero.vertices.map(([x, y, z], i): Vector => i > 5 ? [x, y, z + 0.09] : [x, y, z]);
  const enPanel = (u: number, v: number, ancho: number, color: string): Pieza => {
    const y = -d * 0.14 + d * 0.5 * v, z = mesa + 0.105 + 0.09 * v;
    return caja(-w * 0.2 + panel * u, y, z - 0.004, panel * ancho, d * 0.055, 0.018, color);
  };
  return [
    ...[-1, 1].flatMap(s => [-1, 1].map(t => caja(s * (w / 2 - 0.03), t * (d / 2 - 0.03), 0, 0.04, 0.04, mesa - 0.04, metal))),
    caja(0, 0, mesa - 0.04, w, d, 0.04, oscuro),
    // Mantel de la mesa por el lado del público de la tarima.
    caja(0, d / 2 - 0.006, mesa * 0.12, w * 0.98, 0.008, mesa * 0.88 - 0.04, tela),
    tablero,
    ...[-0.4, -0.28, -0.16, -0.04, 0.08, 0.2].flatMap(u => [enPanel(u, -0.34, 0.08, rojo), enPanel(u, -0.16, 0.08, "#68b57c"), enPanel(u, 0.06, 0.08, "#d7dcdb")]),
    enPanel(0.38, -0.2, 0.12, metal),
    // Monitor con las cámaras en mosaico.
    caja(-w * 0.2, d * 0.36, mesa, w * 0.2, d * 0.2, 0.02, oscuro), caja(-w * 0.2, d * 0.4, mesa, 0.05, 0.03, h * 0.16, oscuro),
    caja(-w * 0.2, d * 0.37, mesa + h * 0.14, w * 0.46, 0.035, h * 0.28, oscuro),
    ...[-1, 1].flatMap(s => [0, 1].map(k => caja(-w * 0.2 + s * w * 0.11, d * 0.37 - 0.02, mesa + h * (0.155 + 0.128 * k), w * 0.205, 0.004, h * 0.118, k ? vidrio : "#3f8fb4"))),
    // Computador de video.
    caja(w * 0.29, -d * 0.08, mesa, w * 0.28, d * 0.36, 0.022, metal),
    barra([w * 0.29, d * 0.1, mesa + 0.02], [w * 0.29, d * 0.19, mesa + 0.02], 0.02, metal),
    caja(w * 0.29, d * 0.14, mesa + 0.02, w * 0.28, 0.014, h * 0.17, oscuro),
    caja(w * 0.29, d * 0.14 - 0.01, mesa + 0.032, w * 0.26, 0.004, h * 0.15, "#3f8fb4"),
  ];
}

const formas: Partial<Record<Tipo, (e: Elemento) => Pieza[]>> = { camaraVideo, switcher };

/** Piezas en metros, centradas en el elemento y con la base en 0. Sin figura propia devuelve undefined. */
export const piezasDeVideo = (e: Elemento): Pieza[] | undefined => formas[e.tipo]?.(e);
