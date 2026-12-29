import { alisar, repartirPesos, vecindad } from "./stage-plot-cuerpo.ts";
import { escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Parte } from "./stage-plot-personas.ts";

/** Medidas del saco en reposo, en metros: ruedo bajo la cadera, primer botón y donde se juntan solapa y cuello. */
const RUEDO = .80, BOTON = 1.09, MUESCA = 1.395, DESDE = 1.18, CENTRO = -.045;
const suave = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const punto = (v: Float32Array, i: number): Vector => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
const cruz = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Contorno de una prenda a cierta altura, como lo rodearía una tela tensa: distancia al centro según el giro (0, el frente). */
function contorno(q: Parte, sirve: (i: number) => boolean, z: number): Float32Array {
  const p: [number, number][] = [], G = 72, r = new Float32Array(G);
  for (let i = 0; i < q.n; i++) if (Math.abs(q.v[i * 3 + 2] - z) < .014 && Math.abs(q.v[i * 3]) < .25 && sirve(i)) p.push([q.v[i * 3], q.v[i * 3 + 1] - CENTRO]);
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mitad = (l: [number, number][]) => { const o: [number, number][] = []; for (const x of l) { while (o.length > 1 && (o.at(-1)![0] - o.at(-2)![0]) * (x[1] - o.at(-2)![1]) - (o.at(-1)![1] - o.at(-2)![1]) * (x[0] - o.at(-2)![0]) <= 0) o.pop(); o.push(x); } o.pop(); return o; };
  const h = [...mitad(p), ...mitad(p.slice().reverse())];
  for (let g = 0; g < G; g++) {
    const t = g / G * 2 * Math.PI, dx = Math.sin(t), dy = -Math.cos(t);
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ey = b[1] - a[1], det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const s = (a[0] * ey - a[1] * ex) / det, u = (a[0] * dy - a[1] * dx) / det;
      if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) r[g] = Math.max(r[g], s);
    }
  }
  return r;
}

/** Orillas de la prenda, cada una como una línea ordenada de puntos. */
function orillas(q: Parte): number[][] {
  const veces = new Map<number, number>(), junto = new Map<number, number[]>(), r: number[][] = [], visto = new Set<number>();
  for (let i = 0; i < q.tri.length; i += 3) for (let h = 0; h < 3; h++) { const a = q.origen[q.tri[i + h]], b = q.origen[q.tri[i + (h + 1) % 3]], k = Math.min(a, b) * 65536 + Math.max(a, b); if (a !== b) veces.set(k, (veces.get(k) ?? 0) + 1); }
  for (const [k, n] of veces) if (n === 1) { const a = Math.floor(k / 65536), b = k % 65536; for (const [x, y] of [[a, b], [b, a]]) { const l = junto.get(x); if (l) l.push(y); else junto.set(x, [y]); } }
  for (const s of junto.keys()) if (!visto.has(s)) {
    const l = [s]; visto.add(s);
    for (let a = s; ;) { const y = junto.get(a)!.find(x => !visto.has(x)); if (y === undefined) break; visto.add(y); l.push(y); a = y; }
    r.push(l);
  }
  return r;
}

/** Mitades de la abertura, de la nuca al botón, con lo que cada punto lleva recorrido (0 a 1). */
function abertura(q: Parte, v: Float32Array) {
  const lazo = orillas(q).sort((a, b) => b.length - a.length)[0], n = lazo.length;
  let nuca = 0;
  lazo.forEach((i, k) => { if (v[i * 3 + 2] > 1.40 && v[i * 3 + 1] > v[lazo[nuca] * 3 + 1]) nuca = k; else if (v[lazo[nuca] * 3 + 2] <= 1.40 && v[i * 3 + 2] > 1.40) nuca = k; });
  return [1, -1].map(paso => {
    const l: number[] = [];
    for (let k = 0; k < n; k++) { const i = lazo[(nuca + paso * k + n * 2) % n]; if (v[i * 3 + 2] < BOTON) break; l.push(i); }
    const largo = [0];
    for (let k = 1; k < l.length; k++) largo.push(largo[k - 1] + Math.hypot(...restar(punto(v, l[k]), punto(v, l[k - 1]))));
    return { l, t: largo.map(x => x / largo.at(-1)!), signo: Math.sign(v[l[l.length >> 1] * 3]) };
  });
}
const enLinea = (l: readonly Vector[], t: number): Vector => { const x = Math.max(0, Math.min(1, t)) * (l.length - 1), a = Math.min(l.length - 2, Math.floor(x)); return sumar(l[a], escalar(restar(l[a + 1], l[a]), x - a)); };

/**
 * Corta la chaqueta como saco de traje: tela sin bolsas, abertura pareja a los dos lados y ruedo recto bajo la cadera.
 * De la cintura hacia abajo cuelga por fuera del pantalón y se mueve con él, de pie o sentado.
 */
export function cortarSaco(q: Parte, pantalon: Parte, camisa: Parte, delBrazo: readonly boolean[]): Parte {
  const v = q.v.slice(), huesos = q.huesos.slice(), pesos = q.pesos.slice(), { pares, orilla } = vecindad(q);
  const tronco = (i: number) => !delBrazo[q.huesos[i * 4]] && Math.abs(q.v[i * 3]) < .25, libre = (w: Parte) => (i: number) => !delBrazo[w.huesos[i * 4]];
  // Cuerpo que hay que rodear, cada 2 cm de alto.
  const Z0 = .76, PASO = .02, niveles = Array.from({ length: 24 }, (_, k) => {
    const z = Z0 + PASO * k, abajo = contorno(pantalon, () => true, Math.min(z, 1.0)), arriba = contorno(camisa, libre(camisa), Math.max(z, 1.10)), w = suave((z - .98) / .12);
    return abajo.map((x, g) => Math.max(x + .012, (x + .015) * (1 - w) + (arriba[g] + .010) * w));
  });
  for (let vuelta = 0; vuelta < 3; vuelta++) { const a = niveles.map(f => f.slice()); niveles.forEach((f, k) => f.forEach((_, g) => { f[g] = Math.max(a[k][g], (a[Math.max(0, k - 1)][g] + a[Math.min(23, k + 1)][g] + a[k][g] + a[k][(g + 1) % 72] + a[k][(g + 71) % 72]) / 5); })); }
  const radio = (z: number, giro: number) => { const y = Math.max(0, Math.min(22.999, (z - Z0) / PASO)), x = (giro / (2 * Math.PI) + 1) * 72, a = Math.floor(y), b = Math.floor(x), u = y - a, w = x - b, l = (i: number, j: number) => niveles[i][j % 72]; return (l(a, b) * (1 - w) + l(a, b + 1) * w) * (1 - u) + (l(a + 1, b) * (1 - w) + l(a + 1, b + 1) * w) * u; };
  // La chaqueta remete el ruedo hacia adentro: se desdobla y se estira hasta su largo.
  const piso = Math.min(...Array.from({ length: q.n }, (_, i) => tronco(i) ? q.v[i * 3 + 2] : 9)), fuera = contorno(q, tronco, piso + .035);
  const alto = new Float32Array(q.n);
  let fondo = 9;
  for (let i = 0; i < q.n; i++) if (tronco(i)) {
    const [x, y, z] = punto(q.v, i), g = Math.atan2(x, CENTRO - y);
    alto[i] = z < piso + .035 ? z - Math.max(0, fuera[Math.round((g / (2 * Math.PI) + 1) * 72) % 72] - Math.hypot(x, y - CENTRO)) * .8 : z;
    if (orilla[i]) fondo = Math.min(fondo, alto[i]);
  }
  const largo = (DESDE - RUEDO) / (DESDE - fondo);
  for (let i = 0; i < q.n; i++) if (alto[i] && alto[i] < DESDE) {
    const [x, y] = punto(v, i), g = Math.atan2(x, CENTRO - y), z = Math.max(RUEDO, DESDE - (DESDE - alto[i]) * largo), w = suave((DESDE - alto[i]) / .07), r = Math.hypot(x, y - CENTRO) * (1 - w) + radio(z, g) * w;
    v[i * 3] = Math.sin(g) * r; v[i * 3 + 1] = CENTRO - Math.cos(g) * r; v[i * 3 + 2] = z;
  }
  // El ruedo queda a una altura; solo las puntas de adelante suben redondeadas.
  const ruedo = orillas(q).sort((a, b) => b.length - a.length)[0].filter(i => v[i * 3 + 2] < .93);
  for (const i of ruedo) { const g = Math.abs(Math.atan2(v[i * 3], CENTRO - v[i * 3 + 1])); if (g > .50) v[i * 3 + 2] = RUEDO + .035 * (1 - suave((g - .50) / .22)); }
  // Abertura igual a los dos lados.
  const M = 80, mitades = abertura(q, v), lineas = mitades.map(m => Array.from({ length: M + 1 }, (_, k) => {
    const t = k / M; let a = 0; while (a < m.t.length - 2 && m.t[a + 1] < t) a++;
    const u = (t - m.t[a]) / Math.max(1e-9, m.t[a + 1] - m.t[a]), x = sumar(punto(v, m.l[a]), escalar(restar(punto(v, m.l[a + 1]), punto(v, m.l[a])), u));
    return [x[0] * m.signo, x[1], x[2]] as Vector;
  }));
  let linea = lineas[0].map((x, k) => escalar(sumar(x, lineas[1][k]), .5));
  for (let vuelta = 0; vuelta < 40; vuelta++) linea = linea.map((x, k) => k === M ? x : escalar(sumar(sumar(k ? linea[k - 1] : [-linea[1][0], linea[1][1], linea[1][2]], linea[k + 1]), escalar(x, 2)), .25));
  linea[0][0] = 0;
  for (const m of mitades) m.l.forEach((i, k) => { const x = enLinea(linea, m.t[k]); v[i * 3] = x[0] * m.signo; v[i * 3 + 1] = x[1]; v[i * 3 + 2] = x[2]; });
  // Tela tensa: se van las bolsas y arrugas del modelo y se conserva el volumen.
  const zona = new Float32Array(q.n);
  for (let i = 0; i < q.n; i++) if (!orilla[i]) zona[i] = tronco(i) ? 1 : suave((.32 - Math.abs(q.v[i * 3])) / .08);
  alisar(q, v, pares, Array.from({ length: 14 }, () => (i: number) => zona[i] * .5));
  alisar(q, v, pares, Array.from({ length: 80 }, (_, k) => (i: number) => zona[i] * (k % 2 ? -.51 : .50)));
  const bajo = pares.filter(par => orilla[Math.floor(par / 65536)] && orilla[par % 65536]);
  alisar(q, v, bajo, Array.from({ length: 12 }, () => (i: number) => orilla[i] && v[i * 3 + 2] < BOTON + .02 && tronco(i) ? .5 : 0));
  for (let i = 0; i < q.n; i++) if (tronco(i) && v[i * 3 + 2] < 1.12) { const x = v[i * 3], y = v[i * 3 + 1] - CENTRO, r = Math.hypot(x, y), m = radio(v[i * 3 + 2], Math.atan2(x, -y)) - .002; if (r < m) { v[i * 3] *= m / r; v[i * 3 + 1] = CENTRO + y * m / r; } }
  // Debajo de la cintura, la tela sigue al pantalón.
  const cadera = new Float32Array(q.n);
  for (let i = 0; i < q.n; i++) if (tronco(i) && v[i * 3 + 2] < 1.14) {
    const z = v[i * 3 + 2], w = suave((1.10 - z) / .12);
    cadera[i] = .8 * suave((1.14 - z) / .05);
    if (!w) continue;
    let cerca = 0, menor = Infinity;
    for (let k = 0; k < pantalon.n; k++) { const dz = pantalon.v[k * 3 + 2] - Math.min(z, 1.03); if (dz > .04 || dz < -.04) continue; const d = dz * dz + (pantalon.v[k * 3] - v[i * 3]) ** 2 + (pantalon.v[k * 3 + 1] - v[i * 3 + 1]) ** 2; if (d < menor) { menor = d; cerca = k; } }
    const total = new Map<number, number>();
    for (let h = 0; h < 4; h++) { for (const [b, y] of [[q.huesos[i * 4 + h], q.pesos[i * 4 + h] * (1 - w)], [pantalon.huesos[cerca * 4 + h], pantalon.pesos[cerca * 4 + h] * w]]) if (y) total.set(b, (total.get(b) ?? 0) + y); }
    const mayores = [...total].sort((a, b) => b[1] - a[1]).slice(0, 4), todo = mayores.reduce((s, y) => s + y[1], 0);
    let queda = 255;
    for (let h = 3; h >= 0; h--) { const y = mayores[h], n = h ? Math.round((y?.[1] ?? 0) / todo * 255) : queda; huesos[i * 4 + h] = y?.[0] ?? mayores[0][0]; pesos[i * 4 + h] = n; queda -= n; }
  }
  for (let i = 0; i < q.n; i++) if (v[i * 3 + 2] > 1.36 && Math.abs(v[i * 3]) < .20) cadera[i] = .7;
  repartirPesos(q, huesos, pesos, pares, cadera);
  return { ...q, v, huesos, pesos };
}

/** Quita de la camisa lo que el saco siempre tapa: espalda, costados y mangas hasta cerca del puño. */
export function bajoElSaco(q: Parte, saco: Parte, pantalon: Parte, delBrazo: readonly boolean[], codo: Vector, muneca: Vector): Parte {
  const u = restar(muneca, codo), tapado = new Uint8Array(q.n), tri: number[] = [];
  for (let i = 0; i < q.n; i++) {
    const [x, y, z] = punto(q.v, i), a = Math.abs(x);
    tapado[i] = +(delBrazo[q.huesos[i * 4]] && a > .17 ? producto(restar([a, y, z], codo), u) / producto(u, u) < .72 : z < 1.40 && (a > (z < 1.05 ? .078 : z < 1.12 ? .100 : .120) || y > -.04));
  }
  // Por fuera del pantalón y sin bolsa sobre la correa, para no empujar el saco.
  const PANTALON: Float32Array[] = [], v = q.v.slice(), fuera = Array.from({ length: 12 }, (_, k) => contorno(saco, i => !delBrazo[saco.huesos[i * 4]], .96 + .02 * k).map((x, g) => { const c = PANTALON[k] ??= contorno(pantalon, () => true, .96 + .02 * k); return Math.max(x - .004 - .008 * suave((.22 - .02 * k) / .10), c[g] + .005); }));
  for (let i = 0; i < q.n; i++) if (v[i * 3 + 2] < 1.18 && !delBrazo[q.huesos[i * 4]]) {
    const x = v[i * 3], y = v[i * 3 + 1] - CENTRO, z = v[i * 3 + 2], r = Math.hypot(x, y), giro = (Math.atan2(x, -y) / (2 * Math.PI) + 1) * 72, g = Math.floor(giro), f = fuera[Math.max(0, Math.min(11, Math.round((z - .96) / .02)))];
    const m = f[g % 72] * (1 - giro + g) + f[(g + 1) % 72] * (giro - g);
    if (r > m) { v[i * 3] *= m / r; v[i * 3 + 1] = CENTRO + y * m / r; }
  }
  const { pares, orilla } = vecindad(q);
  alisar(q, v, pares, Array.from({ length: 24 }, (_, k) => (i: number) => orilla[i] || delBrazo[q.huesos[i * 4]] ? 0 : suave((1.26 - v[i * 3 + 2]) / .06) * suave((v[i * 3 + 2] - 1.03) / .04) * (k % 2 ? -.45 : .5)));
  for (let i = 0; i < q.tri.length; i += 3) if (![0, 1, 2].every(h => tapado[q.origen[q.tri[i + h]]])) tri.push(q.tri[i], q.tri[i + 1], q.tri[i + 2]);
  return { ...q, v, tri: Uint16Array.from(tri) };
}

/** Cuello que da la vuelta por la nuca, solapas con su muesca y tapas de bolsillo, sobre el saco ya cortado. */
export function detallesDelSaco(q: Parte, delBrazo: readonly boolean[]): Parte {
  const v: number[] = [], origenes: number[] = [], tri: number[] = [], normal = new Float32Array(q.n * 3), utiles: number[] = [];
  for (let i = 0; i < q.tri.length; i += 3) { const [a, b, c] = [0, 1, 2].map(h => q.origen[q.tri[i + h]]), n = cruz(restar(punto(q.v, b), punto(q.v, a)), restar(punto(q.v, c), punto(q.v, a))); for (const x of [a, b, c]) for (let h = 0; h < 3; h++) normal[x * 3 + h] += n[h]; }
  let sentido = 0;
  for (let i = 0; i < q.n; i++) { if (Math.abs(q.v[i * 3]) < .22 && !delBrazo[q.huesos[i * 4]]) utiles.push(i); sentido += normal[i * 3] * q.v[i * 3] + normal[i * 3 + 1] * (q.v[i * 3 + 1] - CENTRO); }
  sentido = Math.sign(sentido);
  /** Lleva un punto a la tela y da su normal hacia afuera. */
  const posar = (x: Vector) => {
    let n: Vector = [0, 0, 1], cerca = 0;
    for (let vuelta = 0; vuelta < 2; vuelta++) {
      let s = 0, m: Vector = [0, 0, 0], menor = Infinity; n = [0, 0, 0];
      for (const i of utiles) {
        const d = (q.v[i * 3] - x[0]) ** 2 + (q.v[i * 3 + 1] - x[1]) ** 2 + (q.v[i * 3 + 2] - x[2]) ** 2;
        if (d < menor) { menor = d; cerca = i; }
        if (d > .0025) continue;
        const w = Math.exp(-d / .00022), l = Math.hypot(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]) || 1;
        s += w; m = sumar(m, escalar(punto(q.v, i), w)); n = sumar(n, escalar(punto(normal, i), w / l * sentido));
      }
      if (s < 1e-9) { m = punto(q.v, cerca); n = escalar(punto(normal, cerca), sentido); s = 1; }
      n = unidad(n); x = restar(x, escalar(n, producto(restar(x, escalar(m, 1 / s)), n)));
    }
    return { x, n, cerca };
  };
  const malla = (filas: { x: Vector; cerca: number }[][], vuelta: boolean) => {
    const base = v.length / 3, C = filas[0].length;
    for (const f of filas) for (const { x, cerca } of f) { v.push(...x); origenes.push(cerca); }
    for (let f = 0; f + 1 < filas.length; f++) for (let k = 0; k + 1 < C; k++) { const a = base + f * C + k, b = a + C; tri.push(...(vuelta ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); }
  };
  for (const { l, t, signo } of abertura(q, q.v)) {
    const linea = l.map(i => punto(q.v, i)), en = (u: number) => { let a = 0; while (a < t.length - 2 && t[a + 1] < u) a++; const w = Math.max(0, Math.min(1, (u - t[a]) / Math.max(1e-9, t[a + 1] - t[a]))); return sumar(linea[a], escalar(restar(linea[a + 1], linea[a]), w)); };
    // Donde la abertura, ya adelante, baja a la altura de la muesca.
    let muesca = .5;
    for (let u = 1; u > .2; u -= .005) if (en(u)[2] > MUESCA) { muesca = u; break; }
    const tira = (desde: number, hasta: number, filas: number, ancho: (s: number) => number, alza: (s: number) => number, sesgo: (s: number) => number, grueso: number) => malla(Array.from({ length: filas + 1 }, (_, f) => {
      const s = f / filas, u = desde + (hasta - desde) * s, e = en(u), g = unidad(restar(en(Math.min(1, u + .03)), en(Math.max(0, u - .03)))), a = posar(e);
      let d = unidad(cruz(a.n, g));
      if (d[0] * signo + (u < .3 ? d[1] : 0) < 0) d = escalar(d, -1);
      if (u < .02) d = unidad([0, d[1], d[2]]);
      const h = alza(s), w = ancho(s), fila = [{ x: sumar(e, escalar(a.n, -.003)), cerca: a.cerca }, { x: sumar(sumar(e, [0, 0, h]), escalar(d, -.002)), cerca: a.cerca }, { x: sumar(sumar(e, [0, 0, h * .92]), escalar(sumar(a.n, d), .004)), cerca: a.cerca }];
      for (let k = 1; k <= 7; k++) { const y = k / 7, b = posar(sumar(sumar(e, escalar(d, w * y)), escalar(g, sesgo(s) * y))); fila.push({ x: sumar(b.x, escalar(b.n, grueso + h * .35 * (1 - y) ** 2)), cerca: b.cerca }); }
      const fin = fila.at(-1)!, b = posar(fin.x);
      fila.push({ x: sumar(b.x, escalar(b.n, -.001)), cerca: b.cerca });
      return fila;
    }), signo > 0);
    // La solapa nace angosta en el botón y abre hasta la muesca; el cuello es más angosto y monta sobre ella.
    tira(1, muesca + .004, 26, s => .006 + .072 * Math.sin(Math.min(1, s * 1.04) * Math.PI / 2) ** 1.25, () => 0, s => -.012 * suave((s - .75) / .25), .0055);
    tira(muesca - .004, 0, 24, s => .046 - .004 * suave(s / .3), s => .020 * suave(s / .45), s => .010 * (1 - suave(s / .12)), .0075);
  }
  // Tapas de bolsillo, a cada lado de la cadera.
  for (const signo of [1, -1]) malla(Array.from({ length: 11 }, (_, f) => {
    const g = signo * (.80 + .62 * f / 10), alto = (k: number) => .960 - .050 * k / 4;
    const fila = Array.from({ length: 5 }, (_, k) => { const b = posar([Math.sin(g) * .20, CENTRO - Math.cos(g) * .15, alto(k)]); return { x: sumar(b.x, escalar(b.n, k ? .005 : -.001)), cerca: b.cerca }; });
    const b = posar(fila[4].x); fila.push({ x: sumar(b.x, escalar(b.n, -.001)), cerca: b.cerca });
    return fila;
  }), signo > 0);
  const n = v.length / 3, copia = (d: Uint8Array) => Uint8Array.from({ length: n * 4 }, (_, i) => d[origenes[i >> 2] * 4 + i % 4]);
  const r: Parte = { nombre: "solapa", n, v: Float32Array.from(v), huesos: copia(q.huesos), pesos: copia(q.pesos), s: n, origen: Uint16Array.from({ length: n }, (_, i) => i), uv: new Uint16Array(n * 2), tri: Uint16Array.from(tri), tapa: new Map(), fina: true, sobre: Uint16Array.from(origenes) };
  repartirPesos(r, r.huesos, r.pesos, vecindad(r).pares, new Float32Array(n).fill(.7));
  return r;
}
