/* Percusión menor: pandereta de media luna y maracas, en metros. */
import type { Pieza } from "./stage-plot-equipo.ts";
import { pielDeAnillos, tramo } from "./stage-plot-humano.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

const MADERA = "#a3432f", RANURA = "#3b2620", SONAJA = "#d9b65c", CALABAZO = "#c9924e", FRANJA = "#8f3527", MANGO = "#6f4326", GRIP = "#3d434b";
/** Radio exterior del aro, cuánto sube su centro sobre la barra y altura del canto: pandereta de 26 cm. */
const R = .130, CENTRO = .012, CANTO = .042;

/** Origen en el centro de la barra; `barra` sigue el agarre y `aro` apunta a la media luna. */
export function pandereta(origen: Vector, barra: Vector, aro: Vector, k = 1): Pieza[] {
  const u = unidad(barra), v = unidad(restar(aro, escalar(u, producto(aro, u)))), w = cruz(u, v);
  const en = (a: number, r: number, h: number): Vector => sumar(origen, sumar(sumar(escalar(u, r * Math.cos(a) * k), escalar(v, (CENTRO + r * Math.sin(a)) * k)), escalar(w, h * k)));
  const desde = -Math.asin(CENTRO / R), pasos = 30, giro = Math.PI - 2 * desde, h = CANTO / 2;
  const perfil: [number, number][] = [[R - .010, -h + .002], [R - .008, -h], [R - .002, -h], [R, -h + .002], [R, h - .002], [R - .002, h], [R - .008, h], [R - .010, h - .002]];
  const piezas: Pieza[] = [{ ...pielDeAnillos(Array.from({ length: pasos + 1 }, (_, i) => perfil.map(([r, z]) => en(desde + giro * i / pasos, r, z)).reverse()), MADERA), material: "laca" }];
  // Dos hileras de sonajas dobles; cada par asoma por una ranura del aro.
  for (const fila of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = desde + giro * (.11 + .78 * (i + (fila > 0 ? .5 : 0) * .55) / 4.28), z = fila * .0095;
    const ranura = [[-.17, -.0062], [.17, -.0062], [.17, .0062], [-.17, .0062]].map(([d, dz]) => [a + d, z + dz]);
    for (const r of [R + .0004, R - .0104]) {
      const cara = ranura.map((_, j) => j), vs = ranura.map(([b, q]) => en(b, r, q));
      piezas.push({ color: RANURA, vertices: vs, caras: [cara, cara.slice().reverse()] });
    }
    for (const lado of [-1, 1]) {
      const disco = (z0: number, radio: number) => Array.from({ length: 16 }, (_, j): Vector => {
        const b = j * Math.PI / 8, c = en(a, R - .005, z0), fuera = unidad(restar(en(a, R, 0), en(a, 0, 0))), l = cruz(w, fuera);
        return sumar(c, sumar(escalar(fuera, radio * Math.cos(b) * k), escalar(l, radio * Math.sin(b) * k)));
      });
      // La sonaja es una copa baja de latón: borde plano y centro abombado.
      piezas.push({ ...pielDeAnillos([disco(z + lado * .0008, .0205), disco(z + lado * .0016, .0205), disco(z + lado * .0022, .012), disco(z + lado * .0040, .008)].map(d => lado > 0 ? d : d.slice().reverse()), SONAJA), material: "bronce", pulido: true });
    }
  }
  const alcance = (Math.sqrt(R * R - CENTRO * CENTRO) - .006) * k;
  piezas.push({ ...tramo(sumar(origen, escalar(u, -alcance)), sumar(origen, escalar(u, alcance)), .013 * k, .013 * k, GRIP), material: "goma", contactoMano: "apoyo" });
  return piezas;
}

/** Origen en el centro del mango; `eje` va del pomo al calabazo. Mide 28 cm. */
export function maraca(origen: Vector, eje: Vector, k = 1): Pieza[] {
  const e = unidad(eje), u = unidad(cruz(e, Math.abs(e[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), v = cruz(e, u), en = (t: number) => sumar(origen, escalar(e, t * k));
  const torno = (perfil: [number, number][], color: string, lados = 22): Pieza => pielDeAnillos(perfil.map(([t, r]) => {
    const c = en(t);
    return Array.from({ length: lados }, (_, j) => { const a = j * 2 * Math.PI / lados; return sumar(c, sumar(escalar(u, r * k * Math.cos(a)), escalar(v, r * k * Math.sin(a)))); });
  }), color);
  // Calabazo ovalado, más ancho arriba que en el cuello.
  const cuerpo = (t: number) => .0425 * Math.sqrt(Math.max(0, 1 - ((t - .150) / .055) ** 2)) * (1 + .10 * (t - .150) / .055) / 1.004;
  const cortes = Array.from({ length: 17 }, (_, i) => .150 - .0548 * Math.cos(Math.PI * i / 16));
  const franjas = [.133, .162].map((t): Pieza => ({ ...torno([-.0045, -.0035, .0035, .0045].map((d, i) => [t + d, cuerpo(t + d) + (i % 3 ? .0009 : -.0002)]), FRANJA), material: "laca" }));
  return [{ ...torno(cortes.map(t => [t, Math.max(.001, cuerpo(t))]), CALABAZO), material: "laca" }, ...franjas,
    { ...torno([[.088, .0125], [.094, .0165], [.102, .0190], [.107, .0185]], MANGO, 16), material: "laca" },
    { ...tramo(en(-.066), en(.090), .0115 * k, .0125 * k, MANGO), material: "laca", contactoMano: "vara" },
    { ...torno([[-.075, .006], [-.074, .0125], [-.069, .0150], [-.064, .0135], [-.061, .0115]], MANGO, 16), material: "laca" }];
}

/** Juego en reposo: la pandereta parada sobre su barra y el par de maracas acostado alrededor. */
export function percusionMenor(): Pieza[] {
  const r = .0427;
  return [...pandereta([-.045, .072, .0125], [1, 0, 0], [0, 0, 1]), ...maraca([-.005, -.140 + r, r], [-1, 0, 0]), ...maraca([.210 - r, -.065, r], [0, 1, 0])];
}
