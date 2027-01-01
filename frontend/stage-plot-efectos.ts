// Efectos especiales: chorro de CO2, lanzallamas, chispas frías, papel, pirotecnia y cilindro de gas.
// Se arman en metros dentro de sus medidas. Un equipo más ancho repite la boquilla: un criojet doble lleva dos.
// Son dibujos de planificación: no calculan distancias de seguridad.

import type { Pieza } from "./stage-plot-equipo.ts";
import { caja, barra } from "./stage-plot-estructuras.ts";
import { cruz, escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { tipos, type Elemento, type Tipo } from "./stage-plot-modelo.ts";

export const esEfecto = (e: Pick<Elemento, "tipo">) => tipos[e.tipo].grupo === "efectos";

const cuerpo = "#4c5665", oscuro = "#232b37", metal = "#8f9aa5", amarillo = "#e0b436", rojo = "#b8432f", gas = "#8f999f", naranja = "#c8743a";

/** Cuerpo de revolución con aristas rectas: cada par del perfil es [avance de 0 a 1, radio en metros]. */
function torno(inicio: Vector, fin: Vector, perfil: readonly (readonly [number, number])[], color: string, n = 16): Pieza {
  const eje = restar(fin, inicio), u = unidad(cruz(unidad(eje), Math.abs(unidad(eje)[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0])), v = cruz(unidad(eje), u);
  const vertices = perfil.flatMap(([t, r]) => Array.from({ length: n }, (_, i): Vector => {
    const g = 2 * Math.PI * i / n;
    return sumar(sumar(inicio, escalar(eje, t)), sumar(escalar(u, r * Math.cos(g)), escalar(v, r * Math.sin(g))));
  }));
  const caras: number[][] = [];
  for (let k = 0; k < perfil.length - 1; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = k * n, b = a + n;
    // Un anillo de radio cero es un punto: la tapa se cierra con triángulos.
    if (!perfil[k][1]) caras.push([a, b + j, b + i].reverse()); else if (!perfil[k + 1][1]) caras.push([a + i, a + j, b]); else caras.push([a + i, a + j, b + j, b + i]);
  }
  return { color, vertices, caras };
}

/** Ancho de una sola boquilla de cada equipo, en metros. */
const PASO = { criojet: 0.232, lanzallamas: 0.371, chispas: 0.2, pirotecnia: 0.2 } as const;
export const boquillasDe = (e: Pick<Elemento, "tipo" | "ancho">) => {
  const paso = PASO[e.tipo as keyof typeof PASO];
  return paso ? Math.max(1, Math.min(12, Math.round(e.ancho / paso))) : 1;
};
/** Repite un módulo a lo ancho. */
const repetir = (e: Elemento, modulo: (x: number, w: number) => Pieza[]) => {
  const n = boquillasDe(e), w = e.ancho / n;
  return Array.from({ length: n }, (_, i) => modulo(-e.ancho / 2 + w * (i + 0.5), w)).flat();
};
const tubo = (x: number, y: number, z0: number, z1: number, r: number, color: string) => torno([x, y, z0], [x, y, z1], [[0, 0], [0, r], [1, r], [1, 0]], color);

/** Válvula con boquilla hacia arriba y la entrada de la manguera atrás. */
const criojet = (e: Elemento) => repetir(e, (x, w) => [
  caja(x, 0, 0, w * 0.96, e.fondo, e.alto * 0.14, oscuro),
  caja(x, 0, e.alto * 0.14, w * 0.62, e.fondo * 0.62, e.alto * 0.44, cuerpo),
  ...[-1, 1].map(s => caja(x + s * w * 0.42, 0, e.alto * 0.14, w * 0.06, e.fondo * 0.5, e.alto * 0.6, metal)),
  tubo(x, 0, e.alto * 0.58, e.alto, w * 0.17, metal),
  tubo(x, 0, e.alto * 0.985, e.alto * 1.0, w * 0.11, oscuro),
  barra([x, e.fondo * 0.3, e.alto * 0.36], [x, e.fondo / 2, e.alto * 0.36], e.alto * 0.24, metal),
]);

const lanzallamas = (e: Elemento) => repetir(e, (x, w) => [
  caja(x, 0, 0, w * 0.96, e.fondo, e.alto * 0.8, cuerpo),
  caja(x, -e.fondo / 2 - 0.002, e.alto * 0.52, w * 0.96, 0.004, e.alto * 0.12, rojo),
  caja(x - w * 0.24, -e.fondo / 2 - 0.002, e.alto * 0.16, w * 0.28, 0.004, e.alto * 0.24, oscuro),
  caja(x, 0, e.alto * 0.8, w * 0.7, e.fondo * 0.7, e.alto * 0.05, metal),
  tubo(x, 0, e.alto * 0.85, e.alto, w * 0.13, metal),
  tubo(x, 0, e.alto * 0.985, e.alto * 1.0, w * 0.08, rojo),
]);

const chispas = (e: Elemento) => repetir(e, (x, w) => [
  caja(x, 0, 0, w * 0.96, e.fondo, e.alto * 0.93, cuerpo),
  caja(x, -e.fondo / 2 - 0.002, e.alto * 0.58, w * 0.66, 0.004, e.alto * 0.2, oscuro),
  caja(x, -e.fondo / 2 - 0.002, e.alto * 0.16, w * 0.66, 0.004, e.alto * 0.05, amarillo),
  tubo(x, 0, e.alto * 0.93, e.alto, w * 0.27, metal),
  tubo(x, 0, e.alto * 0.985, e.alto * 1.0, w * 0.15, amarillo),
]);

/** Carro con ruedas, tolva del papel y cañón inclinado hacia el público. */
function venturi({ ancho: w, fondo: d, alto: h }: Elemento): Pieza[] {
  const r = w * 0.2;
  return [
    caja(0, 0, h * 0.1, w * 0.84, d * 0.94, h * 0.05, oscuro),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => torno([s * w * 0.4, t * d * 0.36, h * 0.065], [s * w * 0.5, t * d * 0.36, h * 0.065], [[0, 0], [0, h * 0.065], [1, h * 0.065], [1, 0]], oscuro))),
    ...[-1, 1].flatMap(s => [barra([s * w * 0.34, d * 0.3, h * 0.15], [s * w * 0.34, d * 0.06, h * 0.62], 0.035, metal), barra([s * w * 0.34, -d * 0.3, h * 0.15], [s * w * 0.34, d * 0.06, h * 0.62], 0.035, metal)]),
    barra([-w * 0.34, d * 0.06, h * 0.62], [w * 0.34, d * 0.06, h * 0.62], 0.04, metal),
    torno([0, d * 0.46, h * 0.36], [0, -d * 0.34, h * 0.88], [[0, 0], [0, r * 0.45], [0.16, r * 0.5], [0.34, r], [1, r], [1, r * 0.86], [0.9, 0]], cuerpo, 20),
    caja(0, d * 0.16, h * 0.6, w * 0.42, d * 0.3, h * 0.36, rojo),
    caja(0, d * 0.16, h * 0.96, w * 0.5, d * 0.36, h * 0.04, metal),
  ];
}

/** Base con dos tubos inclinados hacia el público. */
function canonConfeti({ ancho: w, fondo: d, alto: h }: Elemento): Pieza[] {
  return [
    caja(0, 0, 0, w, d * 0.9, h * 0.07, oscuro),
    caja(0, d * 0.2, h * 0.07, w * 0.8, d * 0.34, h * 0.3, cuerpo),
    ...[-1, 1].flatMap(s => [
      torno([s * w * 0.22, d * 0.3, h * 0.26], [s * w * 0.22, -d * 0.4, h * 0.93], [[0, 0], [0, w * 0.12], [0.94, w * 0.12], [0.94, w * 0.14], [1, w * 0.14], [1, w * 0.1], [0.92, 0]], s < 0 ? metal : gas),
      barra([s * w * 0.22, -d * 0.3, h * 0.07], [s * w * 0.22, -d * 0.16, h * 0.64], 0.04, metal)]),
  ];
}

/** Tubo de pirotecnia sobre su base, con la mecha eléctrica. */
const pirotecnia = (e: Elemento) => repetir(e, (x, w) => [
  caja(x, 0, 0, w * 0.96, e.fondo, e.alto * 0.1, oscuro),
  caja(x, 0, e.alto * 0.1, w * 0.5, e.fondo * 0.5, e.alto * 0.14, metal),
  tubo(x, 0, e.alto * 0.24, e.alto, w * 0.19, naranja),
  tubo(x, 0, e.alto * 0.6, e.alto * 0.7, w * 0.2, amarillo),
  tubo(x, 0, e.alto * 0.985, e.alto * 1.0, w * 0.13, oscuro),
]);

function cilindroCO2({ ancho: w, fondo: d, alto: h }: Elemento): Pieza[] {
  const r = Math.min(w, d) / 2;
  return [
    torno([0, 0, 0], [0, 0, h], [[0, 0], [0, r], [0.8, r], [0.84, r * 0.9], [0.875, r * 0.62], [0.9, r * 0.3], [0.9, 0]], gas, 20),
    torno([0, 0, h * 0.62], [0, 0, h * 0.72], [[0, 0], [0, r * 1.005], [1, r * 1.005], [1, 0]], amarillo, 20),
    tubo(0, 0, h * 0.89, h * 0.96, r * 0.22, metal),
    tubo(0, 0, h * 0.96, h, r * 0.42, oscuro),
    barra([0, 0, h * 0.925], [0, -r * 0.8, h * 0.925], r * 0.26, metal),
  ];
}

const formas: Partial<Record<Tipo, (e: Elemento) => Pieza[]>> = { criojet, lanzallamas, chispas, venturi, canonConfeti, pirotecnia, cilindroCO2 };

/** Piezas en metros, centradas en el elemento y con la base en 0. Sin figura propia devuelve undefined. */
export const piezasDeEfecto = (e: Elemento): Pieza[] | undefined => formas[e.tipo]?.(e);
