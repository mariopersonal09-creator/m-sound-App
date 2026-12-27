import type { Lente, Vector } from "./stage-plot-espacio.ts";
import { ACABADO, type Grupo, type Malla } from "./stage-plot-gl-malla.ts";

// Niveles de detalle (LOD) y descarte por cámara. Un nivel no copia vértices: es otra lista de índices sobre
// los mismos datos, donde cada celda de unos milímetros queda representada por uno de sus vértices.

/** Tamaño de celda de cada nivel, en metros. El 0 es la malla completa. */
export const CELDAS = [0, .006, .013, .028] as const;
export interface Nivel { indices: Uint32Array; grupos: Grupo[] }

/** El nivel más liviano cuya celda no pasa de un píxel real de pantalla. */
export function nivelPara(metrosPorPixel: number): number {
  let n = 0;
  while (n + 1 < CELDAS.length && metrosPorPixel >= CELDAS[n + 1]) n++;
  return n;
}

/** Junta los vértices de una celda que comparten acabado y miran hacia el mismo lado, y quita lo que se aplana. */
export function simplificar(malla: Malla, celda: number): Nivel {
  const { posicion: p, normal: n, material: m, uv, indices, min } = malla, total = p.length / 3, jefe = new Uint32Array(total);
  const celdas = new Map<number, number>(), lado = 2048, grupoDe = new Uint8Array(total);
  malla.grupos.forEach((g, j) => { for (let i = g.inicio; i < g.inicio + g.cuenta; i++) grupoDe[indices[i]] = j; });
  for (let i = 0; i < total; i++) {
    const a = i * 3, x = Math.floor((p[a] - min[0]) / celda), y = Math.floor((p[a + 1] - min[1]) / celda), z = Math.floor((p[a + 2] - min[2]) / celda);
    // El octante de la normal separa las dos caras de una lámina; el acabado, piel de tela.
    const tipo = m[i * 4 + 2] >> 4, pelo = tipo === ACABADO.pelo;
    // El cabello es una masa cerrada: ni sus mechones ni su dibujo se distinguen a esa distancia.
    const octante = pelo ? 0 : (n[a] > 0 ? 1 : 0) + (n[a + 1] > 0 ? 2 : 0) + (n[a + 2] > 0 ? 4 : 0), clave = ((x * lado + y) * lado + z) * 8192 + grupoDe[i] % 64 * 128 + octante * 16 + tipo;
    const previo = celdas.get(clave);
    if (previo === undefined) { celdas.set(clave, i); jefe[i] = i; }
    // En la costura de un dibujo dos vértices ocupan el mismo sitio con coordenadas lejanas: ahí no se juntan.
    else jefe[i] = pelo || Math.abs(uv[previo * 3] - uv[a]) + Math.abs(uv[previo * 3 + 1] - uv[a + 1]) < .2 ? previo : i;
  }
  const salida = new Uint32Array(indices.length), grupos: Grupo[] = [];
  let k = 0;
  for (const g of malla.grupos) {
    const inicio = k, vistos = new Set<number>();
    for (let i = g.inicio; i < g.inicio + g.cuenta; i += 3) {
      const a = jefe[indices[i]], b = jefe[indices[i + 1]], c = jefe[indices[i + 2]];
      if (a === b || b === c || a === c) continue;
      // Capas que quedaron una sobre otra: basta un triángulo.
      const lo = Math.min(a, b, c), hi = Math.max(a, b, c), clave = (lo * 131072 + (a + b + c - lo - hi)) * 131072 + hi;
      if (total < 131072 && vistos.has(clave)) continue;
      vistos.add(clave);
      salida[k++] = a; salida[k++] = b; salida[k++] = c;
    }
    if (k > inicio) grupos.push({ textura: g.textura, inicio, cuenta: k - inicio });
  }
  return { indices: salida.slice(0, k), grupos };
}

/** Cuánto mide un píxel en el punto más cercano del objeto, o `undefined` si queda fuera de la imagen. */
export function pixelEn(lente: Lente, esquinas: readonly Vector[], ancho: number, alto: number): number | undefined {
  let cerca = Infinity, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, detras = 0;
  for (const v of esquinas) {
    const d = [v[0] - lente.origen[0], v[1] - lente.origen[1], v[2] - lente.origen[2]], en = (e: Vector) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2];
    const fondo = lente.distancia || -en(lente.atras);
    if (fondo < .05) { detras++; continue; }
    cerca = Math.min(cerca, fondo);
    const x = lente.cx + lente.foco * en(lente.derecha) / fondo, y = lente.cy - lente.foco * en(lente.arriba) / fondo;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (detras === esquinas.length) return;
  // Con una esquina detrás de la cámara la proyección no acota nada: se dibuja completo.
  if (detras) return 0;
  if (x1 < 0 || x0 > ancho || y1 < 0 || y0 > alto) return;
  return cerca / lente.foco;
}
