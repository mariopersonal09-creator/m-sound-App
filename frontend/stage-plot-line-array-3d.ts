import type { Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import { geometriaArreglo, type ArregloLineal } from "./stage-plot-line-array.ts";

const carasCubo = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const cuerpo = "#2c3137";
const rejilla = "#15191d";
const herraje = "#6f7a84";

type Perfil = readonly [number, number];

/** Prisma entre dos perfiles [y, z] de cuatro puntos (abajo-frente, abajo-fondo, arriba-fondo, arriba-frente), de x0 a x1. */
function prisma(perfil: readonly [Perfil, Perfil, Perfil, Perfil], x0: number, x1: number, color: string): Pieza {
  const [ff, fb, tb, tf] = perfil;
  const v = (x: number, [y, z]: Perfil): Vector => [x, y, z];
  return {
    color, caras: carasCubo,
    vertices: [v(x0, ff), v(x1, ff), v(x1, fb), v(x0, fb), v(x0, tf), v(x1, tf), v(x1, tb), v(x0, tb)],
  };
}

const mezclar = (a: Perfil, b: Perfil, t: number): Perfil => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * Cajas del line array en metros, en los ejes locales del equipo (−y hacia el público, z desde su base).
 * Cada caja lleva su rejilla frontal y, si es volado, el bumper encima de la primera.
 */
export function piezasLineArray(arreglo: ArregloLineal): Pieza[] {
  const { cajas, ancho } = geometriaArreglo(arreglo);
  const piezas: Pieza[] = [];
  const x = ancho / 2;
  for (const c of cajas) {
    piezas.push(prisma([c.frenteAbajo, c.fondoAbajo, c.fondoArriba, c.frenteArriba], -x, x, cuerpo));
    // La rejilla sobresale 6 mm del frente y deja un marco de 4 % alrededor.
    const borde = 0.04, salida = 0.006;
    const abajo = mezclar(c.frenteAbajo, c.frenteArriba, borde), arriba = mezclar(c.frenteAbajo, c.frenteArriba, 1 - borde);
    const adentro = (p: Perfil): Perfil => mezclar(p, p === abajo ? c.fondoAbajo : c.fondoArriba, 0.02);
    const afuera = (p: Perfil): Perfil => [p[0] - salida, p[1]];
    piezas.push({ ...prisma([afuera(abajo), adentro(abajo), adentro(arriba), afuera(arriba)], -x * 0.94, x * 0.94, rejilla), frente: "rejilla" });
    // Herrajes laterales de unión.
    for (const lado of [-1, 1]) {
      const a = mezclar(c.frenteArriba, c.fondoArriba, 0.1), b = mezclar(c.frenteAbajo, c.fondoAbajo, 0.1);
      piezas.push(prisma([[b[0], b[1] + 0.01], [b[0] + 0.03, b[1] + 0.01], [a[0] + 0.03, a[1] - 0.01], [a[0], a[1] - 0.01]],
        lado * x, lado * (x + 0.012), herraje));
    }
  }
  if (arreglo.montaje === "volado" && cajas.length) {
    // Bumper: marco plano apoyado sobre la primera caja, a lo largo de su cara superior.
    const c = cajas[0];
    const grosor = Math.min(0.06, arreglo.caja.alto * 0.2);
    const sube = (p: Perfil): Perfil => [p[0], p[1] + grosor];
    piezas.push(prisma([c.frenteArriba, c.fondoArriba, sube(c.fondoArriba), sube(c.frenteArriba)], -x * 1.02, x * 1.02, herraje));
  }
  return piezas;
}
