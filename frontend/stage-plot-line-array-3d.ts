import type { Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import { altoDelMarco, geometriaArreglo, type ArregloLineal } from "./stage-plot-line-array.ts";
import { curva, torno } from "./stage-plot-metales.ts";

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
export function piezasLineArray(arreglo: ArregloLineal, detalle = false): Pieza[] {
  const { cajas, ancho } = geometriaArreglo(arreglo);
  const piezas: Pieza[] = [];
  const x = ancho / 2;
  let salidaAnterior: Vector | undefined;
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
    if (!detalle) continue;
    // Coordenadas relativas a la cuña, con v desde el borde inferior. Las
    // tapas, insertos y puentes siguen la inclinación de cada caja.
    const punto = (u: number, v: number) =>
      mezclar(mezclar(c.frenteAbajo, c.fondoAbajo, u), mezclar(c.frenteArriba, c.fondoArriba, u), v);
    const placa = (u: number, v: number, w: number, h: number, a: number, b: number, color: string) =>
      prisma([punto(u, v), punto(u + w, v), punto(u + w, v + h), punto(u, v + h)], Math.min(a, b), Math.max(a, b), color);
    const escala = Math.min(1, ancho / .7);
    const radio = Math.min(.008 * escala, arreglo.caja.alto * .037, arreglo.caja.fondo * .021);
    for (const lado of [-1, 1]) {
      const s = x * lado;
      piezas.push(placa(.27, .3, .39, .4, s, s + lado * .002, "#414c57"),
        placa(.29, .33, .35, .34, s, s + lado * .003, "#101419"),
        placa(.31, .48, .31, .11, s, s + lado * .008, "#515963"),
        placa(.755, .04, .17, .92, s, s + lado * .005, "#47505a"));
      for (const u of [.14, .85]) for (const v of [.14, .86]) {
        const [y, z] = punto(u, v);
        const base = s + lado * (u < .5 ? .012 : .005);
        const pin = torno([base, y, z], [base + lado * .0045, y, z],
          [[0, radio * 1.28], [.32, radio * 1.28], [.37, radio], [.83, radio], [1, radio * .83]], "#9ca9b3", 12);
        piezas.push({ ...pin, detalleArreglo: "costado" },
          torno([base + lado * .0044, y, z], [base + lado * .0048, y, z],
            [[0, radio * .45], [1, radio * .45]], "#25313c", 6));
      }
    }
    // Placa frontal lisa, sin marcas ni especificaciones de fabricante.
    piezas.push(placa(-.024, .13, .02, .1, -.064 * x, .064 * x, "#808a91"));
    // Representación visual genérica. No crea conexiones en el patch.
    const volado = arreglo.montaje === "volado";
    const terminal = (v: number): Vector => {
      const [y, z] = punto(.805, v);
      const fin: Vector = [x + Math.max(.007, .018 * escala), y, z];
      piezas.push(torno([x, y, z], fin, [[0, 1.65 * radio], [.6, 1.65 * radio], [.62, radio], [1, radio]], "#171b20", 8));
      return fin;
    };
    const entrada = terminal(volado ? .71 : .29);
    if (salidaAnterior) {
      const inicio = salidaAnterior;
      // Reservar sitio para el terminal, la funda y los pasadores del
      // costado opuesto, también en arreglos compactos.
      const vuelo = Math.max(.004, Math.min(.052, arreglo.caja.alto * .24,
        ancho * .094 - .0165 - (inicio[0] - x) - radio * .65));
      const ruta = Array.from({length: 13}, (_, i): Vector => {
        const t = i / 12, f = t * t * (3 - 2 * t);
        return [inicio[0] + 4 * vuelo * t * (1 - t), inicio[1] + (entrada[1] - inicio[1]) * f,
          inicio[2] + (entrada[2] - inicio[2]) * f];
      });
      piezas.push({ ...curva(ruta, radio * .65, "#d8402d"), pulido: false, tuboCurvo: false, detalleArreglo: "puente" });
    }
    salidaAnterior = terminal(volado ? .29 : .71);
  }
  if (arreglo.montaje === "volado" && cajas.length) {
    // Bumper: marco plano apoyado sobre la primera caja, a lo largo de su cara superior.
    const c = cajas[0];
    const grosor = altoDelMarco(arreglo.caja);
    const sube = (p: Perfil): Perfil => [p[0], p[1] + grosor];
    const tramo = (a: number, b: number, izq: number, der: number) => {
      const p = mezclar(c.frenteArriba, c.fondoArriba, a), q = mezclar(c.frenteArriba, c.fondoArriba, b);
      piezas.push({ ...prisma([p, q, sube(q), sube(p)], x * izq, x * der, herraje), detalleArreglo: "marco" });
    };
    if (!detalle) tramo(0, 1, -1.02, 1.02);
    else {
      tramo(0, .105, -1.02, 1.02);
      tramo(.895, 1, -1.02, 1.02);
      for (const u of [-.955, 0, .955]) tramo(.105, .895, u - .065, u + .065);
    }
  }
  return piezas;
}
