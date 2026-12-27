import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

/** Superficie de filas cerradas lista para dibujar: normales suaves y caras hacia fuera. */
export interface Rejilla { v: Vector[]; n: Vector[]; color: [number, number, number][]; uv: [number, number][]; indices: number[] }
const largo = (v: Vector) => Math.hypot(v[0], v[1], v[2]);

/** `vueltas`, si se da, repite la primera columna al final para que una textura que se repite cierre sin costura. */
export function tejerFilas(v: Vector[], color: [number, number, number][], c: number, filas: number, uv?: [number, number][], vueltas = 0): Rejilla {
  const n: Vector[] = v.map(() => [0, 0, 0]), indices: number[] = [], centro = escalar(v.reduce(sumar), 1 / v.length), total = v.length;
  let signo = 0;
  for (let k = 0; k < filas - 1; k++) for (let j = 0; j < c; j++) {
    const a = k * c + j, b = k * c + (j + 1) % c, d = a + c, e = b + c, f = cruz(restar(v[e], v[a]), restar(v[d], v[b]));
    signo += producto(f, restar(v[a], centro));
    for (const i of [a, b, d, e]) n[i] = sumar(n[i], f);
    const cierra = vueltas > 0 && j === c - 1, b2 = cierra ? total + k : b, e2 = cierra ? total + k + 1 : e;
    indices.push(a, b2, e2, a, e2, d);
  }
  const s = signo < 0 ? -1 : 1, nn = n.map((x): Vector => largo(x) > 1e-14 ? unidad(escalar(x, s)) : [0, 0, 1]);
  if (s < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const vv = v.slice(), cc = color.slice(), tt: [number, number][] = uv ? uv.slice() : v.map(() => [0, 0]);
  if (vueltas > 0) for (let k = 0; k < filas; k++) { const i = k * c; vv.push(v[i]); nn.push(nn[i]); cc.push(color[i]); tt.push([tt[i][0] + vueltas, tt[i][1]]); }
  return { v: vv, n: nn, color: cc, uv: tt, indices };
}

/** Tubo por varios puntos, con radio propio en cada uno. */
export function tubo(puntos: Vector[], radio: (i: number) => number, color: (i: number, a: number) => [number, number, number], lados = 8, guia: Vector = [0, 0, 1], aplanado = 1): Rejilla {
  const v: Vector[] = [], cc: [number, number, number][] = [];
  puntos.forEach((p, i) => {
    const dir = unidad(restar(puntos[Math.min(puntos.length - 1, i + 1)], puntos[Math.max(0, i - 1)])), w = unidad(cruz(dir, guia)), u = cruz(w, dir);
    for (let j = 0; j < lados; j++) { const a = j * 2 * Math.PI / lados; v.push(sumar(p, escalar(sumar(escalar(w, Math.cos(a) * aplanado), escalar(u, Math.sin(a))), radio(i)))); cc.push(color(i, a)); }
  });
  return tejerFilas(v, cc, lados, puntos.length);
}
