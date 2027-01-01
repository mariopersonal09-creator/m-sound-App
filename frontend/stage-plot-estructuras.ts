// Estructuras y accesorios de tarima: escaleras, rampas, barandas, vallas, carpas, techos, torres, arco y marco de pantalla.
// Cada una se arma en metros dentro de sus medidas: al cambiar el tamaño se repiten peldaños o postes y los tubos no se deforman.
// Son dibujos de planificación; no calculan cargas, anclajes ni viento.

import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { BASE_CASA, type Elemento, type Tipo } from "./stage-plot-modelo.ts";

type Truss = (medidas: Elemento) => Pieza[];

const metal = "#738092", claro = "#aeb9c2", negro = "#101824", piso = "#566377", cuerpo = "#20293b", lona = "#d5d9de", amarillo = "#d8b24a";
const carasCubo = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];

/** Separación entre los ejes de dos tubos o parales, en metros. */
const SECCION = 0.3;
/** Alto de un peldaño, en metros: de él sale cuántos tiene una escalera. */
export const PELDANO = 0.19;

export function caja(x: number, y: number, z: number, ancho: number, fondo: number, alto: number, color: string): Pieza {
  const a = x - ancho / 2, b = x + ancho / 2, c = y - fondo / 2, d = y + fondo / 2, t = z + alto;
  return { color, caras: carasCubo, vertices: [[a, c, z], [b, c, z], [b, d, z], [a, d, z], [a, c, t], [b, c, t], [b, d, t], [a, d, t]] };
}

export function barra(inicio: Vector, fin: Vector, grosor: number, color = metal): Pieza {
  const eje = unidad(restar(fin, inicio)), guia: Vector = Math.abs(eje[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u = escalar(unidad(cruz(guia, eje)), grosor / 2), v = escalar(cruz(eje, unidad(u)), grosor / 2);
  const marco = (p: Vector) => [restar(restar(p, u), v), sumar(restar(p, v), u), sumar(sumar(p, u), v), sumar(restar(p, u), v)];
  return { color, caras: carasCubo, vertices: [...marco(inicio), ...marco(fin)] };
}

/** Lona de una sola cara: se ve del lado hacia el que giran sus puntos, así el techo no tapa el escenario visto desde arriba. */
const paño = (puntos: Vector[], color = lona): Pieza => ({ color, vertices: puntos, caras: [puntos.map((_, i) => i)] });
/** Lona que se ve por los dos lados. */
const panoDoble = (puntos: Vector[], color = lona): Pieza =>
  ({ color, vertices: puntos, caras: [puntos.map((_, i) => i), puntos.map((_, i) => puntos.length - 1 - i)] });

/** Cuántos tramos de a lo sumo `largo` metros caben, sin pasarse de `tope`. */
const tramos = (medida: number, largo: number, tope = 30) => Math.max(1, Math.min(tope, Math.ceil(medida / largo - 1e-6)));

export const peldanosDe = (alto: number) => Math.max(1, Math.min(30, Math.round(alto / PELDANO)));

/** Sube hacia el fondo local: a 0° el primer peldaño queda hacia el público. */
function escalera({ ancho, fondo, alto }: Elemento): Pieza[] {
  const n = peldanosDe(alto), huella = fondo / n, contra = alto / n;
  return Array.from({ length: n }, (_, i) => {
    const y = -fondo / 2 + huella * (i + 0.5);
    return [caja(0, y, 0, ancho, huella, contra * (i + 1) - 0.025, cuerpo),
      caja(0, y, contra * (i + 1) - 0.025, ancho, huella, 0.025, piso),
      // Filo marcado para ver cada peldaño en la oscuridad.
      caja(0, y - huella / 2 + 0.015, contra * (i + 1) - 0.002, ancho, 0.03, 0.002, amarillo)];
  }).flat();
}

/** Plano inclinado que sube hacia el fondo local. */
function rampa({ ancho, fondo, alto }: Elemento): Pieza[] {
  const w = ancho / 2, d = fondo / 2;
  const cuna: Pieza = { color: piso, vertices: [[-w, -d, 0], [w, -d, 0], [w, d, 0], [-w, d, 0], [w, d, alto], [-w, d, alto]],
    caras: [[0, 3, 2, 1], [0, 1, 4, 5], [1, 2, 4], [2, 3, 5, 4], [3, 0, 5]] };
  const franjas = Array.from({ length: tramos(fondo, 0.3, 24) - 1 }, (_, i) => {
    const t = (i + 1) / tramos(fondo, 0.3, 24), y = -d + fondo * t, z = alto * t;
    return barra([-w + 0.04, y, z - 0.004], [w - 0.04, y, z - 0.004], 0.012, amarillo);
  });
  return [cuna, ...franjas];
}

/** Postes a máximo un metro, pasamanos, travesaño medio y rodapié. */
function baranda({ ancho, fondo, alto }: Elemento): Pieza[] {
  const g = Math.min(0.045, fondo, ancho / 4), n = tramos(ancho, 1.0);
  const x = (i: number) => -ancho / 2 + g / 2 + (ancho - g) * i / n;
  return [
    ...Array.from({ length: n + 1 }, (_, i) => caja(x(i), 0, 0, g, g, alto, metal)),
    caja(0, 0, alto - g, ancho, g, g, claro),
    caja(0, 0, alto * 0.5, ancho - g, g * 0.7, g * 0.7, metal),
    caja(0, 0, 0, ancho, fondo, 0.025, cuerpo),
  ];
}

/** Dónde está la pared de la valla, en partes de su fondo, desde el centro hacia la tarima. */
export const PARED_VALLA = 0.22;
/** Ancho de una sección de valla antiavalancha, en metros. */
export const SECCION_VALLA = 1.035;
export const modulosDeValla = (ancho: number) => Math.max(1, Math.round(ancho / SECCION_VALLA));

/** Valla peatonal: marco de tubo con barrotes y dos pies atravesados por sección. */
function vallaPeatonal({ ancho, fondo, alto }: Elemento): Pieza[] {
  const m = Math.max(1, Math.round(ancho / 2.3)), w = ancho / m, g = 0.038, bajo = 0.16;
  return Array.from({ length: m }, (_, k) => {
    const x = -ancho / 2 + w * (k + 0.5), n = tramos(w, 0.12);
    return [
      ...[-1, 1].flatMap(s => [caja(x + s * (w / 2 - g / 2), 0, 0.03, g, g, alto - 0.03, claro), caja(x + s * w * 0.36, 0, 0, 0.05, fondo, 0.03, metal), caja(x + s * w * 0.36, 0, 0.03, 0.03, 0.03, bajo - 0.03, metal)]),
      caja(x, 0, alto - g, w, g, g, claro), caja(x, 0, bajo, w, g, g, claro),
      ...Array.from({ length: n - 1 }, (_, i) => caja(x - w / 2 + w * (i + 1) / n, 0, bajo + g, 0.016, 0.016, alto - bajo - 2 * g, metal)),
    ];
  }).flat();
}

/** Valla antiavalancha: el público se para sobre la pisadera y su peso la sostiene; los tornapuntas quedan del lado de la tarima. */
function vallaPublico({ ancho, fondo, alto }: Elemento): Pieza[] {
  const g = 0.05, frente = fondo * PARED_VALLA, n = tramos(ancho, 0.14, 230);
  // Una fila larga es la misma valla repetida: un paral con su tornapunta en cada unión.
  const m = modulosDeValla(ancho), lados = Array.from({ length: m + 1 }, (_, i) => -ancho / 2 + g / 2 + (ancho - g) * i / m);
  return [
    caja(0, 0, 0, ancho, fondo, 0.025, cuerpo),
    ...lados.flatMap(x => [caja(x, frente, 0.025, g, g, alto - 0.025, claro), barra([x, fondo / 2 - g, 0.04], [x, frente, alto * 0.75], g * 0.7)]),
    caja(0, frente, alto - g, ancho, g, g, claro),
    caja(0, frente, 0.12, ancho - g, g * 0.6, g * 0.6, metal),
    ...Array.from({ length: n - 1 }, (_, i) => caja(-ancho / 2 + ancho * (i + 1) / n, frente, 0.12, 0.018, 0.018, alto - 0.12 - g, metal)),
  ];
}

const cuatro = (w: number, d: number): [number, number][] => [[-w, -d], [w, -d], [w, d], [-w, d]];

/** Carpa plegable: cuatro patas, marco y techo a cuatro aguas. Su lona se ve por fuera y por dentro. */
function carpa({ ancho, fondo, alto }: Elemento, color = lona): Pieza[] {
  const g = Math.min(0.06, ancho / 10, fondo / 10), w = ancho / 2, d = fondo / 2, alero = alto * 0.76;
  const esquinas = cuatro(w, d), cima: Vector = [0, 0, alto];
  return [
    ...cuatro(w - g / 2, d - g / 2).flatMap(([x, y]) => [caja(x, y, 0, g, g, alero, claro), barra([x, y, alero], [0, 0, alto - g], g * 0.6)]),
    ...esquinas.map(([x, y], i) => {
      const [u, v] = esquinas[(i + 1) % 4];
      return panoDoble([[x, y, alero], [u, v, alero], cima], color);
    }),
    ...esquinas.map(([x, y], i) => {
      const [u, v] = esquinas[(i + 1) % 4];
      return panoDoble([[x, y, alero - 0.18], [u, v, alero - 0.18], [u, v, alero], [x, y, alero]], color);
    }),
  ];
}

/** Tres paredes de lona, del piso al alero. El lado abierto es el fondo local: el que mira a la tarima desde el público. */
function paredes({ ancho, fondo, alto }: Elemento, color: string, desde = 0): Pieza[] {
  const w = ancho / 2, d = fondo / 2, t = alto * 0.76, pano = (a: [number, number], b: [number, number]) =>
    panoDoble([[...a, desde], [...b, desde], [...b, t], [...a, t]], color);
  return [pano([-w, -d], [w, -d]), pano([-w, -d], [-w, d]), pano([w, -d], [w, d]),
    // Costuras de la lona, para que la pared no sea una mancha lisa.
    ...[-1, 1].flatMap(s => [-0.25, 0, 0.25].map(k => caja(s * w, k * fondo, desde, 0.014, 0.03, t - desde, "#4b5768"))),
    ...[-0.25, 0, 0.25].map(k => caja(k * ancho, -d, desde, 0.03, 0.014, t - desde, "#4b5768"))];
}
const carpaCerrada = (e: Elemento) => [...carpa(e, "#343d4b"), ...paredes(e, "#3a4557")];

/** Casa de consolas (FOH): tarima baja, mesa con la consola y carpa cerrada a los lados y atrás. El operador mira hacia el fondo local, hacia el escenario. */
function casaConsolas(e: Elemento): Pieza[] {
  const { ancho, fondo } = e, base = BASE_CASA, mesa = base + 0.75, w = Math.min(ancho * 0.7, 1.8), d = Math.min(fondo * 0.3, 0.8), y = fondo * 0.12;
  const consola: Pieza = { color: "#2b3442", vertices: [], caras: carasCubo };
  const [cw, cd] = [w * 0.42, d * 0.36];
  consola.vertices = [...cuatro(cw, cd).map(([x, j]): Vector => [x, y + j, mesa]),
    ...cuatro(cw, cd).map(([x, j]): Vector => [x, y + j, mesa + (j > 0 ? 0.2 : 0.08)])];
  return [
    caja(0, 0, 0, ancho - 0.12, fondo - 0.12, base, cuerpo),
    caja(0, y, mesa - 0.04, w, d, 0.04, negro),
    ...cuatro(w / 2 - 0.05, d / 2 - 0.05).map(([x, j]) => caja(x, y + j, base, 0.05, 0.05, mesa - base - 0.04, metal)),
    consola,
    ...carpaCerrada(e),
  ];
}

/** Marco de un techo: cuatro columnas, vigas y el perfil de arriba repetido a lo largo, con fondo de lona y faldón delantero. */
function techo({ ancho, fondo, alto }: Elemento, perfil: (t: number) => number, puntos: number, alero: (y: number) => number): Pieza[] {
  const g = Math.min(0.2, ancho / 20, fondo / 20), w = ancho / 2, d = fondo / 2;
  const porticos = tramos(fondo, 2.5, 6), x = (i: number) => -w + g / 2 + (ancho - g) * i / puntos;
  // El perfil (de 0 en los lados a 1 en la cumbrera) se levanta sobre el alero de cada profundidad.
  const punto = (i: number, y: number): Vector => [x(i), y, alero(y) + (alto - g * 0.3 - alero(d)) * perfil(i / puntos)];
  const piezas: Pieza[] = cuatro(w - g / 2, d - g / 2).map(([cx, cy]) => caja(cx, cy, 0, g, g, alero(cy), claro));
  for (let k = 0; k <= porticos; k++) {
    const y = -d + g / 2 + (fondo - g) * k / porticos;
    for (let i = 0; i < puntos; i++) piezas.push(barra(punto(i, y), punto(i + 1, y), g * 0.55, claro));
    piezas.push(barra([-w + g, y, alero(y)], [w - g, y, alero(y)], g * 0.4));
  }
  for (const i of [0, puntos / 2, puntos]) piezas.push(barra(punto(i, -d + g / 2), punto(i, d - g / 2), g * 0.5));
  // Por dentro, el cielo de la carpa; por fuera no se dibuja, para ver lo que hay debajo.
  for (let i = 0; i < puntos; i++) piezas.push(paño([punto(i, -d), punto(i, d), punto(i + 1, d), punto(i + 1, -d)]));
  // Telón de fondo y remate delantero.
  for (let i = 0; i < puntos; i++) piezas.push(panoDoble([[x(i), d, 0.05], [x(i + 1), d, 0.05], punto(i + 1, d), punto(i, d)], "#2b3240"));
  for (let i = 0; i < puntos; i++) {
    const a = punto(i, -d), b = punto(i + 1, -d);
    piezas.push(panoDoble([[a[0], a[1], a[2] - 0.22], [b[0], b[1], b[2] - 0.22], b, a], cuerpo));
  }
  return piezas;
}

const techoDosAguas = (e: Elemento) => techo(e, t => 1 - Math.abs(2 * t - 1), 8, () => e.alto * 0.78);
const techoArco = (e: Elemento) => techo(e, t => Math.sin(Math.PI * t), 12, () => e.alto * 0.68);
/** Sin cumbrera: alto adelante y bajo atrás, para que el agua corra hacia atrás. */
const techoInclinado = (e: Elemento) => techo(e, () => 0, 4, y => e.alto * (0.9 - 0.09 * (2 * y / e.fondo)));

/** Tramo de truss entre medidas, centrado en (x, y) y con la base en z. `cruzado` lo tiende a lo largo del fondo. */
function tramoDeTruss(truss: Truss, e: Elemento, x: number, y: number, z: number, ancho: number, fondo: number, alto: number, cruzado = false): Pieza[] {
  return truss({ ...e, ancho, fondo, alto }).map(p => ({ ...p,
    vertices: p.vertices.map(([a, b, c]): Vector => cruzado ? [x - b, y + a, z + c] : [x + a, y + b, z + c]) }));
}

/** Lo que baja del tope de una torre o un marco hasta donde se enganchan los equipos, y cuánto queda adelante del centro. */
export function ganchoDe(e: Pick<Elemento, "tipo" | "fondo" | "alto">): { bajo: number; adelante: number } | undefined {
  if (e.tipo === "torreSonido") return { bajo: e.alto - SECCION, adelante: Math.max(0, e.fondo / 2 - 0.45) };
  if (e.tipo === "marcoPantalla") return { bajo: e.alto - SECCION, adelante: 0 };
  return undefined;
}

/** Torre para volar un arreglo: mástil atrás, viga hacia el frente y base ancha con lastre. */
function torreSonido(e: Elemento, truss: Truss): Pieza[] {
  const { ancho, fondo, alto } = e, g = 0.1, s = Math.min(SECCION, ancho / 2, fondo / 3), atras = fondo / 2 - s / 2 - 0.1;
  return [
    ...[-1, 1].map(l => caja(l * (ancho / 2 - g / 2), 0, 0, g, fondo, g, negro)),
    ...[-fondo / 2 + g / 2, atras].map(y => caja(0, y, 0, ancho - 2 * g, g, g, negro)),
    ...[-0.22, 0, 0.22].map(x => caja(x * ancho, fondo / 2 - 0.18, g, ancho * 0.18, 0.2, 0.3, "#4a515c")),
    ...tramoDeTruss(truss, e, 0, atras, g, s, s, alto - g - s),
    // La viga cubre todo el fondo: el arreglo cuelga de su extremo delantero.
    ...tramoDeTruss(truss, e, 0, 0, alto - s, fondo, s, s, true),
    barra([0, atras, alto - s - Math.min(1, alto / 5)], [0, atras - Math.min(0.9, fondo / 2), alto - s], 0.06),
  ];
}

/** Torre elevadora de trípode con barra en T y cuatro reflectores. */
function torreLuces({ ancho, fondo, alto }: Elemento): Pieza[] {
  const barraZ = alto - 0.34, n = 4;
  const patas: [number, number][] = [[-ancho / 2 + 0.03, fondo / 2 - 0.03], [ancho / 2 - 0.03, fondo / 2 - 0.03], [0, -fondo / 2 + 0.03]];
  return [
    ...patas.flatMap(([x, y]) => [{ ...barra([x, y, 0.03], [0, 0, 0.7], 0.035), pata: false }, caja(x, y, 0, 0.06, 0.06, 0.03, negro)]),
    barra([0, 0, 0.3], [0, 0, barraZ * 0.55], 0.06, claro),
    barra([0, 0, barraZ * 0.55], [0, 0, barraZ], 0.045),
    caja(0, 0, barraZ - 0.025, ancho, 0.05, 0.05, claro),
    ...Array.from({ length: n }, (_, i) => {
      const x = -ancho / 2 + 0.13 + (ancho - 0.26) * i / (n - 1);
      return [caja(x, 0, barraZ + 0.025, 0.03, 0.03, 0.06, negro), caja(x, 0, barraZ + 0.085, 0.24, 0.2, alto - barraZ - 0.085, negro),
        caja(x, -0.108, barraZ + 0.11, 0.18, 0.016, alto - barraZ - 0.135, "#7acde8")];
    }).flat(),
  ];
}

/** Arco de entrada: dos cordones curvos unidos por celosía, de pie sobre sus bases. */
function arcoEntrada({ ancho, fondo, alto }: Elemento): Pieza[] {
  const s = Math.min(SECCION, ancho / 8, alto / 4), g = s * 0.14, n = 16, arranque = alto * 0.45;
  // Eje exterior e interior del arco, de una base a la otra.
  const curva = (dentro: number, i: number, y: number): Vector => {
    const rx = ancho / 2 - g / 2 - dentro, rz = alto - arranque - g / 2 - dentro, a = Math.PI * (1 - i / n);
    return [rx * Math.cos(a), y, arranque + rz * Math.sin(a)];
  };
  const piezas: Pieza[] = [];
  for (const y of [-fondo / 2 + g / 2, fondo / 2 - g / 2]) for (const dentro of [0, s]) {
    const puntos: Vector[] = [[-ancho / 2 + g / 2 + dentro, y, 0.04], ...Array.from({ length: n + 1 }, (_, i) => curva(dentro, i, y)), [ancho / 2 - g / 2 - dentro, y, 0.04]];
    for (let i = 1; i < puntos.length; i++) piezas.push(barra(puntos[i - 1], puntos[i], g, claro));
  }
  for (const y of [-fondo / 2 + g / 2, fondo / 2 - g / 2]) {
    for (let i = 0; i <= n; i++) piezas.push(barra(curva(0, i, y), curva(s, i, y), g * 0.7));
    for (let i = 0; i < n; i++) piezas.push(barra(curva(i % 2 ? s : 0, i, y), curva(i % 2 ? 0 : s, i + 1, y), g * 0.6));
    for (const l of [-1, 1]) for (let j = 0; j <= 3; j++) {
      const z = 0.04 + (arranque - 0.04) * j / 3;
      piezas.push(barra([l * (ancho / 2 - g / 2), y, z], [l * (ancho / 2 - g / 2 - s), y, z], g * 0.7));
    }
  }
  for (let i = 0; i <= n; i += 2) piezas.push(barra(curva(0, i, -fondo / 2 + g / 2), curva(0, i, fondo / 2 - g / 2), g * 0.7));
  return [...piezas, ...[-1, 1].map(l => caja(l * (ancho / 2 - s / 2 - g / 2), 0, 0, s + g, fondo, 0.04, negro))];
}

/** Marco para pantalla: dos parales, travesaño arriba y bases hacia adelante y atrás. */
function marcoPantalla(e: Elemento, truss: Truss): Pieza[] {
  const { ancho, fondo, alto } = e, s = Math.min(SECCION, ancho / 8, alto / 4), x = ancho / 2 - s / 2;
  return [
    ...[-x, x].flatMap(cx => [caja(cx, 0, 0, s, fondo, 0.06, negro), ...tramoDeTruss(truss, e, cx, 0, 0.06, s, s, alto - s - 0.06),
      barra([cx, fondo / 2 - 0.05, 0.06], [cx, 0, alto * 0.45], 0.05)]),
    ...tramoDeTruss(truss, e, 0, 0, alto - s, ancho, s, s),
  ];
}

const formas: Partial<Record<Tipo, (e: Elemento, truss: Truss) => Pieza[]>> = {
  escalera, rampa, baranda, vallaPublico, vallaPeatonal, carpa: e => carpa(e), carpaCerrada, casaConsolas, techoDosAguas, techoArco, techoInclinado,
  torreSonido, torreLuces, arcoEntrada, marcoPantalla,
};

/** Piezas en metros, centradas en el elemento y con la base en 0. Sin figura propia devuelve undefined. */
export const piezasDeEstructura = (e: Elemento, truss: Truss): Pieza[] | undefined => formas[e.tipo]?.(e, truss);
