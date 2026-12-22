import type { Vector } from "./stage-plot-espacio.ts";

/**
 * Ordena de atrás hacia adelante (mayor profundidad primero), en el mismo arreglo.
 * Da el mismo orden que `sort((a, b) => b.profundidad - a.profundidad)`, que es estable,
 * pero compara números de un arreglo tipado en vez de leer objetos de formas distintas:
 * con unas 20.000 caras por cuadro, esa lectura era la mayor parte del costo del orden.
 */
export function ordenarPorProfundidad<T extends { profundidad: number }>(caras: T[]): T[] {
  const n = caras.length;
  const claves = new Float64Array(n);
  const indices = new Uint32Array(n);
  for (let i = 0; i < n; i++) { claves[i] = caras[i].profundidad; indices[i] = i; }
  // El desempate por posición reproduce la estabilidad; NaN cuenta como empate, igual que antes.
  indices.sort((a, b) => (claves[b] - claves[a]) || a - b);
  const copia = caras.slice();
  for (let i = 0; i < n; i++) caras[i] = copia[indices[i]];
  return caras;
}

/** Las caras de los objetos tapados (o de los visibles) en un solo arreglo, sin las copias de `filter().flat()`. */
export function juntarCaras<T>(porObjeto: readonly (readonly T[])[], tapados: readonly boolean[], cuales: boolean): T[] {
  const todas: T[] = [];
  for (let i = 0; i < porObjeto.length; i++) {
    if (!tapados[i] !== !cuales) continue;
    const caras = porObjeto[i];
    for (let j = 0; j < caras.length; j++) todas.push(caras[j]);
  }
  return todas;
}

/**
 * Normal unitaria del triángulo a, b, c, o `undefined` si es degenerado. Mismas operaciones,
 * en el mismo orden, que `escalar(cruz(restar(b, a), restar(c, a)), 1 / longitud)`: el resultado
 * es idéntico bit a bit, sin los tres vectores intermedios por cara.
 */
export function normalDeCara(a: Vector, b: Vector, c: Vector): Vector | undefined {
  const u0 = b[0] - a[0], u1 = b[1] - a[1], u2 = b[2] - a[2];
  const v0 = c[0] - a[0], v1 = c[1] - a[1], v2 = c[2] - a[2];
  const x = u1 * v2 - u2 * v1, y = u2 * v0 - u0 * v2, z = u0 * v1 - u1 * v0;
  const longitud = Math.sqrt(x * x + y * y + z * z);
  if (!longitud) return undefined;
  const inversa = 1 / longitud;
  return [x * inversa, y * inversa, z * inversa];
}

/** Los puntos proyectados de una cara, o `undefined` si alguno quedó detrás de la cámara. Sin arreglos intermedios. */
export function contornoProyectado(indices: readonly number[], proyectados: readonly (Vector | null)[]): Vector[] | undefined {
  const contorno: Vector[] = new Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const punto = proyectados[indices[i]];
    if (punto === null) return undefined;
    contorno[i] = punto;
  }
  return contorno;
}

/** Profundidad media de los puntos; suma en el mismo orden que `reduce`, así que da el mismo número. */
export function profundidadMedia(contorno: readonly Vector[]): number {
  let total = 0;
  for (let i = 0; i < contorno.length; i++) total += contorno[i][2];
  return total / contorno.length;
}

// Unas pocas miles de combinaciones por escena: se arma cada texto una sola vez.
const textosRgb = new Map<number, string>();
/** `rgb(r,g,b)` para canales enteros de 0 a 255, igual que `` `rgb(${[r,g,b].join(",")})` ``. */
export function textoRgb(color: readonly number[]): string {
  const r = color[0], g = color[1], b = color[2];
  if (!(Number.isInteger(r) && Number.isInteger(g) && Number.isInteger(b) && r >= 0 && g >= 0 && b >= 0 && r < 256 && g < 256 && b < 256))
    return `rgb(${color.join(",")})`;
  const clave = (r << 16) | (g << 8) | b;
  let texto = textosRgb.get(clave);
  if (texto === undefined) textosRgb.set(clave, texto = `rgb(${r},${g},${b})`);
  return texto;
}

/** Hasta qué tamaño, en unidades del lienzo, una cara cabe en un píxel físico. En exportaciones ampliadas baja solo. */
export function limiteDiminuto(ctx: CanvasRenderingContext2D): number {
  const escala = Math.abs(ctx.getTransform?.()?.a ?? 1) || 1;
  return Math.min(0.6, 1 / escala);
}

/**
 * Pinta como un rectángulo una cara que no llega a un píxel y dice si lo hizo. En un músico visto entero son más
 * de un tercio de las caras: el contorno exacto no se distingue y cuesta unas doce órdenes al lienzo en vez de dos.
 */
export function pintarDiminuta(ctx: CanvasRenderingContext2D, contorno: readonly Vector[], color: string, grosor: number, limite: number): boolean {
  let x0 = contorno[0][0], x1 = x0, y0 = contorno[0][1], y1 = y0;
  for (let i = 1; i < contorno.length; i++) {
    const x = contorno[i][0], y = contorno[i][1];
    if (x < x0) x0 = x; else if (x > x1) x1 = x;
    if (y < y0) y0 = y; else if (y > y1) y1 = y;
    if (x1 - x0 > limite || y1 - y0 > limite) return false;
  }
  ctx.fillStyle = color;
  ctx.fillRect(x0 - grosor / 2, y0 - grosor / 2, x1 - x0 + grosor, y1 - y0 + grosor);
  return true;
}
