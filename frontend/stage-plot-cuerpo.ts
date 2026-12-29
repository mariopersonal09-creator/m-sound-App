import { escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Parte, Persona, Sexo } from "./stage-plot-personas.ts";
import { bajoElSaco, cortarSaco, detallesDelSaco } from "./stage-plot-saco.ts";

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

/** Holgura de la manga sobre el brazo, en la mitad del brazo y del codo al puño. */
const HOLGURA: Record<string, readonly [number, number]> = { camisa: [.013, .012], camiseta: [.013, .013], saco: [.018, .017] };
/** Punta del codo: lo que sobresale por detrás al doblar el brazo. */
const PUNTA_CODO = .007;

/** Pares de puntos vecinos de una prenda y los que quedan en la orilla. */
export function vecindad(q: Parte) {
  const veces = new Map<number, number>(), orilla = new Uint8Array(q.n);
  for (let i = 0; i < q.tri.length; i += 3) for (let h = 0; h < 3; h++) { const a = q.origen[q.tri[i + h]], b = q.origen[q.tri[i + (h + 1) % 3]], par = Math.min(a, b) * 65536 + Math.max(a, b); if (a !== b) veces.set(par, (veces.get(par) ?? 0) + 1); }
  for (const [par, n] of veces) if (n === 1) orilla[Math.floor(par / 65536)] = orilla[par % 65536] = 1;
  return { pares: [...veces.keys()], orilla };
}
/** Acerca cada punto al centro de sus vecinos; `zona` dice cuánto. Un valor negativo devuelve el volumen. */
export function alisar(q: Parte, v: Float32Array, pares: readonly number[], pasos: readonly ((i: number) => number)[]) {
  const suma = new Float32Array(q.n * 3), cuenta = new Uint16Array(q.n);
  for (const paso of pasos) {
    suma.fill(0); cuenta.fill(0);
    for (const par of pares) { const a = Math.floor(par / 65536), b = par % 65536; cuenta[a]++; cuenta[b]++; for (let h = 0; h < 3; h++) { suma[a * 3 + h] += v[b * 3 + h]; suma[b * 3 + h] += v[a * 3 + h]; } }
    for (let i = 0; i < q.n; i++) { const k = cuenta[i] && paso(i); if (k) for (let h = 0; h < 3; h++) v[i * 3 + h] += (suma[i * 3 + h] / cuenta[i] - v[i * 3 + h]) * k; }
  }
}

/** Reparte los pesos de los huesos entre puntos vecinos: un salto de peso rasga la tela al doblar. */
export function repartirPesos(q: Parte, huesos: Uint8Array, pesos: Uint8Array, pares: readonly number[], zona: Float32Array) {
  const usados = [...new Set(Array.from(huesos).filter((_, i) => pesos[i]))], columna = new Map(usados.map((h, i) => [h, i])), m = usados.length;
  let w = new Float32Array(q.n * m);
  for (let i = 0; i < q.n * 4; i++) if (pesos[i]) w[(i >> 2) * m + columna.get(huesos[i])!] += pesos[i] / 255;
  const cuenta = new Uint16Array(q.n), utiles = pares.filter(par => zona[Math.floor(par / 65536)] || zona[par % 65536]);
  for (const par of utiles) { cuenta[Math.floor(par / 65536)]++; cuenta[par % 65536]++; }
  for (let vuelta = 0; vuelta < 14; vuelta++) {
    const s = new Float32Array(w.length);
    for (const par of utiles) { const a = Math.floor(par / 65536) * m, b = par % 65536 * m; for (let h = 0; h < m; h++) { s[a + h] += w[b + h]; s[b + h] += w[a + h]; } }
    const nuevo = w.slice();
    for (let i = 0; i < q.n; i++) if (zona[i] && cuenta[i]) for (let h = 0; h < m; h++) nuevo[i * m + h] += (s[i * m + h] / cuenta[i] - w[i * m + h]) * zona[i];
    w = nuevo;
  }
  for (let i = 0; i < q.n; i++) if (zona[i]) {
    const mayores = usados.map((h, k) => [h, w[i * m + k]] as const).sort((a, b) => b[1] - a[1]).slice(0, 4), todo = mayores.reduce((s, y) => s + y[1], 0);
    let queda = 255;
    for (let h = 3; h >= 0; h--) { const y = mayores[h], n = h ? Math.round((y?.[1] ?? 0) / todo * 255) : queda; huesos[i * 4 + h] = y?.[0] ?? mayores[0][0]; pesos[i * 4 + h] = n; queda -= n; }
  }
}

/**
 * Marca la punta del codo y ciñe las mangas al brazo: sueltas colgaban por debajo del codo y lo borraban. Cambia las mallas en reposo.
 * Devuelve el traje: la misma ropa con manga hasta la muñeca, tela lisa y solapas.
 */
export function definirCodos(p: Persona, c: Cuerpo): Cuerpo {
  const en = (n: string) => p.huesos[p.indice.get(n)!][2], suave = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const lados = ["L", "R"].map(L => {
    const S = en("upperarm01." + L), E = en("lowerarm01." + L), W = en("wrist." + L), punta = unidad(restar(unidad(restar(E, S)), unidad(restar(W, E)))), signo = Math.sign(S[0]);
    const lado = unidad([0, 1, 2].map(k => { const a = restar(E, S), b = restar(W, E); return a[(k + 1) % 3] * b[(k + 2) % 3] - a[(k + 2) % 3] * b[(k + 1) % 3]; }) as Vector);
    /** Tramo (0 hombro, 1 codo, 2 muñeca), distancia al hueso y giro alrededor de él. */
    const medir = (v: Vector) => {
      let r: { t: number; o: Vector; d: Vector; r: number } | undefined;
      for (const [k, a, b] of [[0, S, E], [1, E, W]] as const) {
        const u = restar(b, a), t = Math.max(0, Math.min(1, producto(restar(v, a), u) / producto(u, u))), o = sumar(a, escalar(u, t)), d = restar(v, o), l = Math.hypot(...d);
        if (!r || l < r.r) r = { t: k + t, o, d, r: l };
      }
      return { ...r!, giro: Math.atan2(producto(r!.d, lado), producto(r!.d, punta)) };
    };
    return { E, W, punta, signo, medir };
  });
  const punto = (v: Float32Array, i: number): Vector => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], delBrazo = p.huesos.map(([n]) => tramo(n) === 1 || tramo(n) === 2);
  const conPunta = (q: Parte): Parte => {
    const v = q.v.slice();
    for (let i = 0; i < q.n; i++) if (delBrazo[q.huesos[i * 4]]) for (const { E, punta, signo } of lados) {
      if (v[i * 3] * signo < 0) continue;
      const d = restar(punto(v, i), E), atras = producto(d, punta);
      if (atras <= 0) continue;
      const a = Math.hypot(...restar(d, escalar(punta, atras))), k = PUNTA_CODO * Math.exp(-((a / .024) ** 2)) * suave(atras / .02);
      for (let h = 0; h < 3; h++) v[i * 3 + h] += punta[h] * k;
    }
    return { ...q, v };
  };
  const piel = conPunta(p.partes.get("piel")!);
  p.partes.set("piel", piel);
  // Radio del brazo por tramo y dirección; donde no hay puntos se toma lo vecino.
  const T = 40, G = 12, radio = lados.map(({ signo, medir }) => {
    const m = Array.from({ length: T + 1 }, () => new Float32Array(G));
    for (let i = 0; i < piel.n; i++) if (delBrazo[piel.huesos[i * 4]] && piel.v[i * 3] * signo > 0) {
      const x = medir(punto(piel.v, i)), t = Math.round(x.t / 2 * T), g = Math.floor((x.giro / Math.PI + 1) / 2 * G) % G;
      for (let a = -1; a <= 1; a++) if (m[t + a]) m[t + a][g] = Math.max(m[t + a][g], x.r);
    }
    for (let vuelta = 0; vuelta < 6; vuelta++) for (let t = 0; t <= T; t++) for (let g = 0; g < G; g++) if (!m[t][g]) m[t][g] = Math.max(m[t][(g + 1) % G], m[t][(g + G - 1) % G]) || m[t - 1]?.[g] || m[t + 1]?.[g] || 0;
    for (let vuelta = 0; vuelta < 2; vuelta++) { const a = m.map(f => f.slice()); for (let t = 0; t <= T; t++) for (let g = 0; g < G; g++) { const f = [a[t][g] * 2, a[t][(g + 1) % G], a[t][(g + G - 1) % G], (a[t - 1] ?? a[t])[g], (a[t + 1] ?? a[t])[g]]; m[t][g] = f.reduce((x, y) => x + y, 0) / 6; } }
    return (t: number, giro: number) => {
      const y = Math.min(T - .001, t / 2 * T), x = (giro / Math.PI + 1) / 2 * G - .5 + G, a = Math.floor(y), b = Math.floor(x), u = y - a, w = x - b, l = (i: number, j: number) => m[i][j % G];
      return (l(a, b) * (1 - w) + l(a, b + 1) * w) * (1 - u) + (l(a + 1, b) * (1 - w) + l(a + 1, b + 1) * w) * u;
    };
  });
  // Los huesos de la piel, por tramo y dirección: la manga dobla por donde dobla el brazo.
  const deLaPiel = lados.map(({ signo, medir }) => {
    const r: { t: number; giro: number; i: number }[] = [];
    for (let i = 0; i < piel.n; i++) if (delBrazo[piel.huesos[i * 4]] && piel.v[i * 3] * signo > 0) { const x = medir(punto(piel.v, i)); r.push({ t: x.t, giro: x.giro, i }); }
    return r;
  });
  const enAntebrazo = p.huesos.map(([n]) => { const L = n.slice(-2); return deMano.test(n) ? p.indice.get("lowerarm02" + L)! : -1; });
  const manga = (q: Parte, [arriba, abajo]: readonly [number, number], fin = 0): Parte => {
    const v = q.v.slice(), huesos = q.huesos.slice(), pesos = q.pesos.slice(), tramos = new Float32Array(q.n), { pares, orilla } = vecindad(q);
    lados.forEach(({ E, W, signo, medir }, k) => {
      const suyos: number[] = [];
      for (let i = 0; i < q.n; i++) if (delBrazo[q.huesos[i * 4]] && v[i * 3] * signo > 0) suyos.push(i);
      if (fin) {
        // Manga larga: lo que pasa del codo se estira hasta la muñeca.
        const u = unidad(restar(W, E)), l = producto(restar(W, E), u), alcance = Math.max(...suyos.map(i => producto(restar(punto(v, i), E), u) / l));
        for (const i of suyos) { const a = producto(restar(punto(v, i), E), u) / l; if (a > 0) for (let h = 0; h < 3; h++) v[i * 3 + h] += u[h] * l * a * (fin / alcance - 1) * suave(a / .12); }
      }
      for (const i of suyos) {
        const x = medir(punto(v, i)), fuerza = fin ? suave((x.t - .02) / .22) : suave((x.t - .12) / .40), tope = radio[k](x.t, x.giro) + arriba + (abajo - arriba) * suave((x.t - .3) / .6);
        tramos[i] = x.t;
        if (x.r > tope && fuerza) { const f = 1 - fuerza * (1 - (tope + (x.r - tope) * (fin ? .12 : .28)) / x.r); for (let h = 0; h < 3; h++) v[i * 3 + h] = x.o[h] + x.d[h] * f; }
        const w = suave((x.t - .22) / .22);
        if (!w) continue;
        let cerca = 0, menor = Infinity;
        for (const s of deLaPiel[k]) { const g = Math.abs(s.giro - x.giro), d = ((s.t - x.t) * .24) ** 2 + (Math.min(g, 2 * Math.PI - g) * .035) ** 2; if (d < menor) { menor = d; cerca = s.i; } }
        const total = new Map<number, number>(), suma = (h: number, y: number) => { if (y) total.set(h, (total.get(h) ?? 0) + y); };
        for (let h = 0; h < 4; h++) { suma(q.huesos[i * 4 + h], q.pesos[i * 4 + h] * (1 - w)); const b = piel.huesos[cerca * 4 + h]; suma(enAntebrazo[b] < 0 ? b : enAntebrazo[b], piel.pesos[cerca * 4 + h] * w); }
        const mayores = [...total].sort((a, b) => b[1] - a[1]).slice(0, 4), todo = mayores.reduce((s, y) => s + y[1], 0);
        let queda = 255;
        for (let h = 3; h >= 0; h--) { const y = mayores[h], n = h ? Math.round((y?.[1] ?? 0) / todo * 255) : queda; huesos[i * 4 + h] = y?.[0] ?? mayores[0][0]; pesos[i * 4 + h] = n; queda -= n; }
      }
    });
    // La axila y el frente de la manga: el paso del torso al brazo, sin saltos.
    const paso = new Float32Array(q.n);
    for (let i = 0; i < q.n; i++) for (const { signo, medir } of lados) if (q.v[i * 3] * signo > .13 && q.v[i * 3 + 2] > 1.02) { const x = medir(punto(q.v, i)); paso[i] = .8 * suave((.20 - x.r) / .05) * suave((x.t - .02) / .12) * (1 - suave((x.t - 1.02) / .15)); }
    repartirPesos(q, huesos, pesos, pares, paso);
    // Los hundidos que quedan en la tela se reparten entre los puntos vecinos.
    const zona = tramos.map((x, i) => orilla[i] || !x ? 0 : .55 * suave((x - .22) / .2) * (1 - suave((x - (fin ? 1.6 : .92)) / .2)));
    alisar(q, v, pares, Array.from({ length: fin ? 16 : 10 }, () => (i: number) => zona[i]));
    if (fin) alisar(q, v, pares, Array.from({ length: 40 }, (_, k) => (i: number) => orilla[i] ? 0 : k % 2 ? -.52 : .50));
    if (fin) {
      // Orillas del saco y del puño, parejas.
      for (const { E, W, signo } of lados) {
        const u = unidad(restar(W, E)), boca = Array.from(tramos.keys()).filter(i => orilla[i] && tramos[i] > 1.5 && v[i * 3] * signo > 0), largo = (i: number) => producto(restar(punto(v, i), E), u), medio = boca.reduce((s, i) => s + largo(i), 0) / Math.max(1, boca.length);
        for (const i of boca) { const d = medio - largo(i); for (let h = 0; h < 3; h++) v[i * 3 + h] += u[h] * d; }
      }
      const deOrilla = pares.filter(par => orilla[Math.floor(par / 65536)] && orilla[par % 65536]);
      alisar(q, v, deOrilla, Array.from({ length: 24 }, () => (i: number) => orilla[i] ? .5 : 0));
      alisar(q, v, pares, Array.from({ length: 6 }, () => (i: number) => orilla[i] || tramos[i] < 1.5 && Math.abs(v[i * 3]) > .12 ? 0 : .4));
    }
    return { ...q, v, huesos, pesos };
  };
  const camisa = c.partes.get("camisa")!, saco = c.partes.get("saco");
  const partes = new Map(c.partes);
  if (saco) {
    const largo = cortarSaco({ ...manga(saco, [.015, .014], .90), relieve: undefined }, c.partes.get("pantalon")!, camisa, delBrazo);
    const L = lados.find(x => x.signo > 0)!;
    partes.set("camisa", bajoElSaco({ ...manga(camisa, [.009, .009], .96), relieve: undefined }, largo, c.partes.get("pantalon")!, delBrazo, L.E, L.W)); partes.set("saco", largo); partes.set("solapa", detallesDelSaco(largo, delBrazo));
  }
  for (const [n, h] of Object.entries(HOLGURA)) { const q = c.partes.get(n); if (q) c.partes.set(n, manga(q, h)); }
  return { partes, puno: .93 };
}
