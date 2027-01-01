export type Punto2d = readonly [number, number];
/**
 * Rectángulo de la tarima en pantalla. `publico` (todo lo que hay delante), `ladoIzq`, `ladoDer` y `atras` son los píxeles que el plano
 * se extiende más allá de cada borde de la tarima, aunque parte quede fuera del cuadro: sirven para poder desplazarse hasta allá.
 */
export type VistaPlanta = { izquierda: number; arriba: number; ancho: number; alto: number; escala: number; publico?: number; ladoIzq?: number; ladoDer?: number; atras?: number; zoom?: number };
export type CamaraPlanta = { zoom: number; dx: number; dy: number };
export type RectanguloPantalla = { x: number; y: number; ancho: number; alto: number };

export const camaraEncuadrada: CamaraPlanta = { zoom: 1, dx: 0, dy: 0 };
export const zoomMinimo = 0.65;
export const zoomMaximo = 8;

const limitar = (n: number, minimo: number, maximo: number) => Math.max(minimo, Math.min(maximo, n));

export function rectanguloEntre(a: Punto2d, b: Punto2d): RectanguloPantalla {
  return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), ancho: Math.abs(a[0] - b[0]), alto: Math.abs(a[1] - b[1]) };
}

export function limitarCamara(base: VistaPlanta, ancho: number, alto: number, camara: CamaraPlanta): CamaraPlanta {
  const limite = (inicio: number, tamano: number, ventana: number, delta: number, antes = 0, despues = 0) => {
    const mitad = tamano * camara.zoom / 2;
    const centro = inicio + tamano / 2;
    const visible = Math.min(64, mitad, ventana / 2);
    return limitar(delta, visible - centro - mitad - despues * camara.zoom, ventana - visible - centro + mitad + antes * camara.zoom);
  };
  return { ...camara, dx: limite(base.izquierda, base.ancho, ancho, camara.dx, base.ladoIzq, base.ladoDer), dy: limite(base.arriba, base.alto, alto, camara.dy, base.atras, base.publico) };
}

export function aplicarCamara(base: VistaPlanta, ancho: number, alto: number, camara: CamaraPlanta): VistaPlanta {
  const { zoom, dx, dy } = limitarCamara(base, ancho, alto, camara);
  return {
    izquierda: base.izquierda + base.ancho * (1 - zoom) / 2 + dx,
    arriba: base.arriba + base.alto * (1 - zoom) / 2 + dy,
    ancho: base.ancho * zoom, alto: base.alto * zoom, escala: base.escala * zoom,
    ...(zoom !== 1 ? { zoom } : {}),
    ...(base.publico ? { publico: base.publico * zoom } : {}),
    ...(base.ladoIzq ? { ladoIzq: base.ladoIzq * zoom } : {}),
    ...(base.ladoDer ? { ladoDer: base.ladoDer * zoom } : {}),
    ...(base.atras ? { atras: base.atras * zoom } : {}),
  };
}

/** Conserva el punto de la planta bajo el cursor o el centro del pellizco. */
export function acercarCamara(base: VistaPlanta, ancho: number, alto: number, actual: CamaraPlanta,
  origen: Punto2d, destino: Punto2d, factor: number): CamaraPlanta {
  const camara = limitarCamara(base, ancho, alto, actual);
  const zoom = limitar(camara.zoom * factor, zoomMinimo, zoomMaximo);
  const cx = base.izquierda + base.ancho / 2, cy = base.arriba + base.alto / 2;
  return limitarCamara(base, ancho, alto, {
    zoom,
    dx: destino[0] - cx - (origen[0] - cx - camara.dx) * zoom / camara.zoom,
    dy: destino[1] - cy - (origen[1] - cy - camara.dy) * zoom / camara.zoom,
  });
}

export function centroYDistancia(a: Punto2d, b: Punto2d) {
  const centro: Punto2d = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return { centro, distancia: Math.hypot(a[0] - b[0], a[1] - b[1]) };
}

export function factorDeRueda(delta: number, modo: number, alto: number): number {
  const pixeles = delta * (modo === 1 ? 16 : modo === 2 ? alto : 1);
  return Math.exp(limitar(pixeles, -180, 180) * -0.003);
}
