/* Djembe en su base y cortinilla (barra de campanillas) en su soporte, en metros y con el origen en el piso. */
import type { Pieza } from "./stage-plot-equipo.ts";
import { pielDeAnillos, tramo } from "./stage-plot-humano.ts";
import type { Vector } from "./stage-plot-espacio.ts";

const MADERA = "#8a4b2c", CUERDA = "#d8c9a3", CUERO = "#ead9b8", ARO = "#738092", TUBO = "#5b6675", GOMA = "#101824", LATON = "#d2b063";

/** Superficie de revolución sobre un eje vertical. Cada par es altura y radio, de abajo hacia arriba. */
function torno(perfil: readonly (readonly [z: number, r: number])[], color: string, material: Pieza["material"], x = 0, y = 0, lados = 28): Pieza {
  return { ...pielDeAnillos(perfil.map(([z, r]) => Array.from({ length: lados }, (_, j): Vector => {
    const a = j * 2 * Math.PI / lados;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z];
  })), color), material };
}

const pie = (x: number, y: number): Pieza => torno([[0, .013], [.004, .016], [.022, .016], [.028, .012]], GOMA, "goma", x, y, 12);

/** Medidas del djembe montado: parche de 33 cm (13″) y casco de 62 cm, con el parche a 98 cm del piso. */
export const MEDIDAS_DJEMBE = [.44, .44, .98] as const;

export function djembeConBase(): Pieza[] {
  // Copa: campana abierta abajo, cintura estrecha y caja ancha arriba.
  const casco = [[.360, .106], [.372, .110], [.430, .096], [.500, .080], [.570, .071], [.620, .074], [.680, .092], [.740, .118], [.800, .140], [.860, .154], [.915, .160], [.955, .161]] as const;
  const piezas: Pieza[] = [torno(casco, MADERA, "madera"),
    torno([[.700, .1035], [.703, .110], [.713, .113], [.720, .1115]], ARO, "cromo"),
    torno([[.912, .162], [.915, .169], [.927, .169], [.930, .162]], ARO, "cromo"),
    torno([[.945, .162], [.950, .165], [.972, .165], [.980, .158]], CUERO, "parche")];
  // La cuerda sube y baja en zigzag entre los dos aros.
  const puntos = 14;
  for (let i = 0; i < puntos; i++) for (const lado of [-.5, .5]) {
    const a = i * 2 * Math.PI / puntos, b = a + lado * 2 * Math.PI / puntos;
    const codo: Vector = [.146 * Math.cos((a + b) / 2), .146 * Math.sin((a + b) / 2), .800];
    const abajo: Vector = [.114 * Math.cos(a), .114 * Math.sin(a), .712], arriba: Vector = [.168 * Math.cos(b), .168 * Math.sin(b), .920];
    for (const [desde, hasta] of [[abajo, codo], [codo, arriba]]) piezas.push({ ...tramo(desde, hasta, .0042, .0042, CUERDA), material: "cuerda" });
  }
  // Base: cuna alrededor de la cintura y cuatro patas abiertas.
  piezas.push(torno([[.606, .076], [.608, .088], [.632, .090], [.634, .080]], TUBO, "cromo"));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a), y = Math.sin(a);
    piezas.push({ ...tramo([x * .288, y * .288, .020], [x * .088, y * .088, .622], .011, .011, TUBO), material: "cromo" }, pie(x * .288, y * .288));
  }
  return piezas;
}

/** Medidas de la cortinilla montada: barra de 64 cm a 1,30 m del piso. */
export const MEDIDAS_CORTINILLA = [.64, .40, 1.30] as const;

export function cortinillaConBase(): Pieza[] {
  const y = -.060, frente = y - .034;
  const piezas: Pieza[] = [
    { ...tramo([0, y, .10], [0, y, .74], .0125, .0125, TUBO), material: "cromo" },
    { ...tramo([0, y, .72], [0, y, 1.262], .009, .009, ARO), material: "cromo" },
    torno([[.700, .012], [.704, .019], [.746, .019], [.750, .012]], GOMA, "goma", 0, y, 14),
    torno([[.300, .012], [.304, .020], [.340, .020], [.344, .012]], GOMA, "goma", 0, y, 14),
    { ...tramo([0, y, 1.262], [0, frente, 1.276], .010, .010, GOMA), material: "goma" },
  ];
  for (const grados of [90, 210, 330]) {
    const a = grados * Math.PI / 180, x = .240 * Math.cos(a), fondo = y + .240 * Math.sin(a);
    piezas.push({ ...tramo([x, fondo, .020], [0, y, .322], .009, .009, TUBO), material: "cromo" }, pie(x, fondo));
  }
  // Barra de madera de sección rectangular.
  const [a, b, c, d, bajo, alto] = [-.32, .32, frente - .013, frente + .013, 1.252, 1.300];
  piezas.push({ color: MADERA, material: "madera", vertices: [[a, c, bajo], [b, c, bajo], [b, d, bajo], [a, d, bajo], [a, c, alto], [b, c, alto], [b, d, alto], [a, d, alto]],
    caras: [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  // Campanillas de la más larga a la más corta. Van un poco más gruesas que las reales para que se lean desde el público.
  const cantidad = 24;
  for (let i = 0; i < cantidad; i++) {
    const x = -.299 + i * .598 / (cantidad - 1), largo = .270 - .185 * i / (cantidad - 1);
    piezas.push({ ...tramo([x, frente, 1.240 - largo], [x, frente, 1.240], .0072, .0072, LATON), material: "bronce" },
      { ...tramo([x, frente, 1.238], [x, frente, 1.254], .003, .003, CUERDA), material: "cuerda" });
  }
  return piezas;
}
