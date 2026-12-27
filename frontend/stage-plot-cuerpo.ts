import { escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Parte, Persona, Sexo } from "./stage-plot-personas.ts";

// Cuerpo común de los músicos, cortado de las mallas hechas desde las referencias de Mario.
// La cabeza, el cabello y las manos siguen siendo los de la persona modelada.

/** Ropa del cuerpo nuevo y punto del antebrazo (0 codo, 1 muñeca) donde termina el puño recogido. */
export interface Cuerpo { partes: Map<string, Parte>; puno: number }

/** Brazo de 25 cm y antebrazo de 20 cm (21 en la mujer); la mano, un 11 % más pequeña que la real. */
export const ESCALA_BRAZO: Record<Sexo, { brazo: number; antebrazo: number; mano: number }> = {
  hombre: { brazo: 1, antebrazo: .77, mano: .80 }, mujer: { brazo: .94, antebrazo: .90, mano: .80 },
};
/** El antebrazo se acorta más de lo que se adelgaza. */
const GRUESO = .90;
/** Fin de la manga corta, del hombro (0) al codo (1). */
const MANGA_CORTA = .66;

const deMano = /^(wrist|finger|metacarpal)/, tramo = (n: string) => deMano.test(n) ? 3 : n.startsWith("lowerarm") ? 2 : n.startsWith("upperarm") ? 1 : 0;

/** Eje del cuello en reposo. */
const CUELLO = [0, -.012] as const, radioCuello = (x: number, y: number) => Math.hypot(x - CUELLO[0], y - CUELLO[1]);
/** El cuello baja derecho dentro de la camisa: la base que se abre hacia los hombros no la atraviesa. */
function recogerCuello(p: Persona, q: Parte, v: Float32Array) {
  const suave = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < q.n; i++) {
    const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2], r = radioCuello(x, y), tope = y < -.03 ? .066 : .055;
    if (z < 1.36 || z > 1.53 || r < tope || r > .16 || tramo(p.huesos[q.huesos[i * 4]][0])) continue;
    const k = 1 + (tope / r - 1) * (1 - suave((z - 1.485) / .045));
    v[i * 3] = CUELLO[0] + (x - CUELLO[0]) * k; v[i * 3 + 1] = CUELLO[1] + (y - CUELLO[1]) * k;
  }
}

/** La base del cuello sigue al pecho y no a la clavícula: al subir un brazo no asoma por la camisa. */
function cuelloQuieto(p: Persona, q: Parte): Uint8Array {
  const pecho = p.indice.get("spine01")!, clavicula = p.huesos.map(([n]) => /^(clavicle|shoulder|upperarm)/.test(n)), h = q.huesos.slice();
  for (let i = 0; i < q.n; i++) if (q.v[i * 3 + 2] > 1.36 && radioCuello(q.v[i * 3], q.v[i * 3 + 1]) < .115) for (let k = i * 4; k < i * 4 + 4; k++) if (clavicula[h[k]]) h[k] = pecho;
  return h;
}

/** Copia de la persona con brazos, antebrazos y manos cortos: huesos y malla cambian juntos. */
export function acortarBrazos(p: Persona): Persona {
  const k = ESCALA_BRAZO[p.sexo], en = (n: string) => p.huesos[p.indice.get(n)!][2], mover = new Map<number, (v: Vector) => Vector>();
  for (const L of ["L", "R"]) {
    const S = en("upperarm01." + L), E = en("lowerarm01." + L), W = en("wrist." + L), u = unidad(restar(W, E));
    const E1 = sumar(S, escalar(restar(E, S), k.brazo)), W1 = sumar(E1, escalar(restar(W, E), k.antebrazo));
    const fn: Record<number, (v: Vector) => Vector> = {
      1: v => sumar(S, escalar(restar(v, S), k.brazo)),
      2: v => { const d = restar(v, E), s = producto(d, u); return sumar(E1, sumar(escalar(restar(d, escalar(u, s)), GRUESO), escalar(u, s * k.antebrazo))); },
      3: v => sumar(W1, escalar(restar(v, W), k.mano)),
    };
    p.huesos.forEach(([n], i) => { const t = tramo(n); if (t && n.endsWith("." + L)) mover.set(i, fn[t]); });
  }
  const huesos = p.huesos.map(([n, padre, a, b], i) => { const f = mover.get(i); return [n, padre, f ? f(a) : a, f ? f(b) : b] as [string, number, Vector, Vector]; });
  // La cola del último hueso de cada tramo es la cabeza del siguiente.
  for (const L of ["L", "R"]) for (const [de, a] of [["upperarm02.", "lowerarm01."], ["lowerarm02.", "wrist."]]) {
    const i = p.indice.get(de + L), j = p.indice.get(a + L);
    if (i !== undefined && j !== undefined) huesos[i][3] = huesos[j][2];
  }
  const partes = new Map([...p.partes].map(([nombre, q]) => {
    if (nombre !== "piel" && nombre !== "rostro") return [nombre, q];
    const v = q.v.slice();
    for (let i = 0; i < q.n; i++) {
      const x: Vector = [q.v[i * 3], q.v[i * 3 + 1], q.v[i * 3 + 2]];
      for (let h = 0; h < 4; h++) {
        const f = mover.get(q.huesos[i * 4 + h]), w = q.pesos[i * 4 + h] / 255;
        if (f && w) { const y = f(x); for (let c = 0; c < 3; c++) v[i * 3 + c] += (y[c] - x[c]) * w; }
      }
    }
    recogerCuello(p, q, v);
    return [nombre, { ...q, v, huesos: cuelloQuieto(p, q) }];
  }));
  return { ...p, huesos, partes, mano: k.mano };
}

/** Qué piel queda a la vista: cuello, antebrazos fuera de la manga y, con falda, las piernas. */
export function pielALaVista(p: Persona, q: Parte, puno: number, corta: boolean, falda: boolean): (i: number) => boolean {
  const en = (n: string) => p.huesos[p.indice.get(n)!][2], t = p.huesos.map(([n]) => tramo(n)), ve = new Uint8Array(q.n);
  for (let i = 0; i < q.n; i++) {
    const v: Vector = [q.v[i * 3], q.v[i * 3 + 1], q.v[i * 3 + 2]], L = v[0] > 0 ? ".L" : ".R", hueso = q.huesos[i * 4], brazo = t[hueso];
    if (brazo) {
      const S = en("upperarm01" + L), E = en("lowerarm01" + L), W = en("wrist" + L), avance = (a: Vector, b: Vector) => { const d = restar(b, a); return producto(restar(v, a), d) / producto(d, d); };
      ve[i] = +(brazo === 3 || (corta ? brazo === 2 || avance(S, E) > MANGA_CORTA - .05 : brazo === 2 && avance(E, W) > puno - .30));
    } else if (v[2] < 1) ve[i] = +(falda && v[2] > .066);
    else ve[i] = +(v[2] > 1.505 && (v[1] < -.03 || radioCuello(v[0], v[1]) < .075) || v[2] > 1.395 && radioCuello(v[0], v[1]) < .069 + Math.max(0, v[2] - 1.485));
  }
  return i => !!ve[i];
}
const cubiertas = new WeakMap<Parte, WeakMap<Parte, { bajo: Uint8Array; franja: Uint8Array }>>();
/** Lo que queda bajo otra prenda no se dibuja, salvo una franja junto al borde: así la tela de abajo no la atraviesa. */
export function sinCubrir(q: Parte, encima: Parte): { ver: (i: number) => boolean; franja: Uint8Array } {
  let de = cubiertas.get(encima);
  if (!de) cubiertas.set(encima, de = new WeakMap());
  let dato = de.get(q);
  if (!dato) {
    const lado = .016, casilla = (a: number) => Math.floor(a / lado), mapa = new Map<string, number[]>();
    for (let i = 0; i < encima.n; i++) { const k = [0, 1, 2].map(c => casilla(encima.v[i * 3 + c])).join(), l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); }
    const bajo = new Uint8Array(q.n);
    for (let i = 0; i < q.n; i++) {
      const c = [0, 1, 2].map(k => casilla(q.v[i * 3 + k]));
      buscar: for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) for (const j of mapa.get(`${c[0] + a},${c[1] + b},${c[2] + d}`) ?? [])
        if (Math.hypot(encima.v[j * 3] - q.v[i * 3], encima.v[j * 3 + 1] - q.v[i * 3 + 1], encima.v[j * 3 + 2] - q.v[i * 3 + 2]) < .0155) { bajo[i] = 1; break buscar; }
    }
    // Se deja ver la vecindad del borde. «franja» cuenta los anillos hasta él, para meter la tela poco a poco.
    const franja = new Uint8Array(q.n);
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      const antes = bajo.slice();
      for (let k = 0; k < q.tri.length; k += 3) { const t = [q.origen[q.tri[k]], q.origen[q.tri[k + 1]], q.origen[q.tri[k + 2]]]; if (t.some(i => !antes[i])) for (const i of t) { if (antes[i]) franja[i] = vuelta; bajo[i] = 0; } }
    }
    for (let i = 0; i < q.n; i++) if (bajo[i]) franja[i] = 4;
    de.set(q, dato = { bajo, franja });
  }
  const { bajo, franja } = dato;
  return { ver: i => !bajo[i], franja };
}
