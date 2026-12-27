import { COLUMNAS_BRAZO, FILAS_ANTEBRAZO, FILAS_BRAZO, RADIOS_BRAZO } from "./stage-plot-brazo-datos.ts";
import { ANTEBRAZO } from "./stage-plot-humano.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

// Forma del brazo para el dibujo: bíceps, punta del codo, músculo del antebrazo
// y muñeca plana, medidos en un cuerpo real. Las poses no dependen de esto.

const VUELTA = 2 * Math.PI;
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const largo = (v: Vector) => Math.hypot(v[0], v[1], v[2]);
const mezcla = (a: Vector, b: Vector, t: number): Vector => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

let tabla: Uint8Array | undefined;
/** Radio en metros (1,75 m de estatura). `x`: hombro 0, codo 1, muñeca 2. `a`: desde el pliegue del codo, o la palma, hacia el pulgar. */
function medido(mujer: boolean, x: number, a: number) {
  tabla ??= Uint8Array.from(atob(RADIOS_BRAZO), c => c.charCodeAt(0));
  const N = COLUMNAS_BRAZO, f = x <= 1 ? Math.max(0, x) * (FILAS_BRAZO - 1) : FILAS_BRAZO + Math.min(1, x - 1) * (FILAS_ANTEBRAZO - 1), tope = x <= 1 ? FILAS_BRAZO - 1 : FILAS_BRAZO + FILAS_ANTEBRAZO - 1;
  const i = Math.min(tope - 1, Math.floor(f)), t = f - i, c = ((a / VUELTA * N) % N + N) % N, j = Math.floor(c), u = c - j, base = mujer ? (FILAS_BRAZO + FILAS_ANTEBRAZO) * N : 0;
  const en = (k: number) => tabla![base + k * N + j % N] * (1 - u) + tabla![base + k * N + (j + 1) % N] * u;
  return (en(i) * (1 - t) + en(i + 1) * t) / 3000;
}

export interface EjeBrazo {
  total: number; codo: number; en: (s: number) => Vector; tangente: (s: number) => Vector;
  /** Dirección del brazo y del antebrazo, y ángulo entre los dos. */
  dir: Vector; ante: Vector; flexion: number;
}

/** Línea central: hombro redondo y codo casi en esquina, como el hueso. */
export function ejeBrazo(cima: Vector, hombro: Vector, codo: Vector, fin: Vector, sz: number): EjeBrazo {
  const dir = unidad(restar(codo, hombro)), ante = unidad(restar(fin, codo)), quiebre = sumar(hombro, escalar(dir, .045 * sz));
  const linea: Vector[] = [cima], curva = (a: Vector, b: Vector, c: Vector, redondeo: number) => {
    const r = Math.min(redondeo * sz, largo(restar(a, b)) * .48, largo(restar(c, b)) * .48), p = sumar(b, escalar(unidad(restar(a, b)), r)), q = sumar(b, escalar(unidad(restar(c, b)), r));
    for (let k = 0; k <= 10; k++) { const t = k / 10; linea.push(mezcla(mezcla(p, b, t), mezcla(b, q, t), t)); }
  };
  curva(cima, quiebre, codo, .055); curva(quiebre, codo, fin, .016); linea.push(fin);
  const s = [0]; for (let i = 1; i < linea.length; i++) s.push(s[i - 1] + largo(restar(linea[i], linea[i - 1])));
  const total = s.at(-1)!, enCodo = s[17], flexion = Math.acos(Math.max(-1, Math.min(1, producto(dir, ante))));
  const en = (d: number) => { let i = 0; while (i < s.length - 2 && d > s[i + 1]) i++; return mezcla(linea[i], linea[i + 1], (d - s[i]) / Math.max(1e-9, s[i + 1] - s[i])); };
  // La piel reparte el doblez en 11 cm aunque el hueso gire en un punto.
  const abre = .055 * sz, tangente = (d: number): Vector => {
    if (d > enCodo - abre) return unidad(mezcla(dir, ante, paso(enCodo - abre, enCodo + abre, d)));
    return unidad(restar(en(Math.min(enCodo - .02 * sz, d + .006)), en(Math.max(0, d - .006))));
  };
  return { total, codo: enCodo, en, tangente, dir, ante, flexion };
}

export interface FormaBrazo {
  /** Radio de la piel en metros en la dirección `d`, perpendicular al eje. */
  radio: (s: number, d: Vector) => number;
  /** Cuánto se acerca `d` a la punta del codo y al pliegue de adentro, de 0 a 1. */
  marcas: (s: number, d: Vector) => { punta: number; pliegue: number };
  /** Giro del antebrazo de codo a muñeca, en radianes: 0 con la palma arriba, −π con la palma abajo. */
  pronacion: number;
}

/** Orienta la forma medida: el pliegue mira hacia donde dobla el codo y la muñeca sigue a la palma. */
export function formaBrazo(eje: EjeBrazo, hombroEn: number, sz: number, mujer: boolean, mano?: { palma: Vector; pulgar: Vector }): FormaBrazo {
  const { dir, ante, flexion } = eje, llano = (v: Vector, t: Vector) => unidad(restar(v, escalar(t, producto(v, t))));
  // El pulgar queda del lado de afuera del codo con la palma arriba: eso dice si es brazo derecho o izquierdo.
  const palma = mano ? llano(mano.palma, ante) : undefined, lado = mano && producto(cruz(ante, mano.pulgar), mano.palma) < 0 ? -1 : 1;
  const flex = restar(ante, dir), frente = largo(flex) > .03 ? flex : palma ?? cruz(dir, [1, 0, 0]);
  const angulo = (d: Vector, t: Vector) => { const a = llano(frente, t), l = escalar(cruz(a, t), lado); return Math.atan2(producto(d, l), producto(d, a)); };
  let pronacion = palma ? angulo(palma, ante) : -Math.PI / 2; if (pronacion > Math.PI / 2) pronacion -= VUELTA;
  const dobla = Math.sin(Math.min(Math.PI, flexion) / 2) ** 2, k = (mujer ? 1 : .96) * sz, largoAnte = ANTEBRAZO * sz;
  const donde = (s: number, d: Vector) => {
    const x = s < eje.codo ? (s - hombroEn) / (eje.codo - hombroEn) : 1 + (s - eje.codo) / largoAnte;
    return { x, a: angulo(d, eje.tangente(s)) - pronacion * Math.max(0, Math.min(1, x - 1)) };
  };
  const marcas = (s: number, d: Vector) => {
    const z = (s - eje.codo) / sz, c = Math.cos(angulo(d, eje.tangente(s)));
    return { punta: Math.exp(-((z / .022) ** 2)) * Math.max(0, -c) ** 6, pliegue: Math.exp(-((z / .016) ** 2)) * Math.max(0, c) ** 1.5 * dobla };
  };
  return { pronacion, marcas, radio: (s, d) => {
    const { x, a } = donde(s, d), z = (s - eje.codo) / sz, c = Math.cos(angulo(d, eje.tangente(s)));
    let r = medido(mujer, x, a) * k;
    // Codo doblado: el hueso sale atrás en punta y la piel se hunde en el pliegue.
    r += .0125 * sz * dobla * Math.exp(-((z / .026) ** 2)) * Math.max(0, -c) ** 5;
    r *= 1 - .34 * dobla * Math.exp(-((z / .030) ** 2)) * Math.max(0, c) ** 1.2;
    // El bíceps se recoge al doblar; los flexores del antebrazo también.
    r += .0045 * sz * dobla * Math.max(0, c) * (Math.exp(-(((x - .62) / .16) ** 2)) + .8 * Math.exp(-(((x - 1.26) / .14) ** 2)));
    return r;
  } };
}
