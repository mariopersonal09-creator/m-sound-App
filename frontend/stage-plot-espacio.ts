import { cuerpoTarima, rectangulosPasarelas, tarimaSimple } from "./stage-plot-tarima.ts";
import { alturaMontada, limitesEncuadre, tieneZonas, type Plano } from "./stage-plot-modelo.ts";

export type Vector = [number, number, number];
export type Pantalla = [number, number];
export type ModoCamara = "perspectiva" | "frente";

/** Extremos de una zona del montaje, en metros. */
export interface Caja3d { min: Vector; max: Vector }

export interface Vista3d {
  modo: ModoCamara;
  azimut: number;
  elevacion: number;
  zoom: number;
  /** Zona que se encuadra. Sin ella, la cámara abarca el montaje completo. */
  enfoque?: Caja3d;
}

export const vistaInicial: Vista3d = { modo: "perspectiva", azimut: 0.47, elevacion: 0.57, zoom: 1 };
export const sumar = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const restar = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const escalar = (a: Vector, n: number): Vector => [a[0] * n, a[1] * n, a[2] * n];
export const producto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unidad = (a: Vector) => escalar(a, 1 / Math.hypot(a[0], a[1], a[2]));

/** Los datos de la proyección, para que la tarjeta gráfica repita la misma cámara. `distancia` solo existe sin perspectiva. */
export interface Lente { origen: Vector; derecha: Vector; arriba: Vector; atras: Vector; foco: number; cx: number; cy: number; distancia?: number }

export interface Camara {
  lente?: Lente;
  posicion?: Vector;
  haciaCamara?: Vector;
  proyectar: (punto: Vector) => Vector | null;
  desproyectar: (pantalla: Pantalla, eje: 1 | 2, coordenada: number) => Vector | null;
  visible: (normal: Vector, sobreLaCara: Vector) => boolean;
}

export function giroZ(punto: Vector, grados: number): Vector {
  const radianes = grados * Math.PI / 180;
  const coseno = Math.cos(radianes);
  const seno = Math.sin(radianes);
  return [punto[0] * coseno - punto[1] * seno, punto[0] * seno + punto[1] * coseno, punto[2]];
}

/**
 * Dice si algo que está entero fuera de la tarima queda detrás de ella para la cámara. `min` y `max` son sus extremos en planta.
 * Cada lado libre es un plano que separa las dos cosas: si la cámara está del lado del objeto en alguno, la tarima no lo puede tapar.
 */
export function detrasDeTarima(plano: Plano, camara: Pick<Camara, "posicion" | "haciaCamara">, min: readonly number[], max: readonly number[]): boolean {
  const { posicion, haciaCamara } = camara;
  if (!tarimaSimple(plano)) {
    // Manda el cuerpo: lo que está al lado de una pasarela queda delante de él.
    const cuerpo = cuerpoTarima(plano), esquinas = [[min[0], min[1]], [max[0], min[1]], [max[0], max[1]], [min[0], max[1]]];
    const separan = cuerpo.flatMap((a, i) => {
      const b = cuerpo[(i + 1) % cuerpo.length], lejos = (x: number, y: number) => (x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0]);
      if (esquinas.some(([x, y]) => lejos(x, y) < -1e-6)) return [];
      return [posicion ? lejos(posicion[0], posicion[1]) : haciaCamara ? haciaCamara[0] * (b[1] - a[1]) - haciaCamara[1] * (b[0] - a[0]) : 1];
    });
    return separan.length > 0 && separan.every(d => d <= 0);
  }
  const planos: [boolean, 0 | 1, number, -1 | 1][] = [
    [max[0] <= 1e-6, 0, 0, -1], [min[0] >= plano.ancho - 1e-6, 0, plano.ancho, 1],
    [max[1] <= 1e-6, 1, 0, -1], [min[1] >= plano.fondo - 1e-6, 1, plano.fondo, 1],
  ];
  const libres = planos.filter(([fuera]) => fuera);
  return libres.length > 0 && libres.every(([, eje, borde, signo]) =>
    (posicion ? posicion[eje] - borde : haciaCamara?.[eje] ?? signo) * signo <= 0);
}

/**
 * Puntos que la cámara debe abarcar. En planta se quedan dentro del encuadre (tarima, espacio alrededor, una franja del público
 * y los equipos): un público de 20 m o una escucha lejana no achican la tarima. La altura de cada cosa sí cuenta entera.
 */
export function extremosEscena(plano: Plano, volumenes: Vector[] = [], conZonas = true) {
  const extremos: Vector[] = [];
  for (const x of [0, plano.ancho]) for (const y of [0, plano.fondo]) for (const z of [-plano.alturaEscenario, 0]) extremos.push([x, y, z]);
  for (const r of rectangulosPasarelas(plano)) for (const x of [r.x0, r.x1]) for (const y of [r.y0, r.y1]) for (const z of [-plano.alturaEscenario, 0]) extremos.push([x, y, z]);
  const cuadro = limitesEncuadre(plano);
  if (conZonas && tieneZonas(plano)) for (const x of [cuadro.x0, cuadro.x1]) for (const y of [cuadro.y0, cuadro.y1]) extremos.push([x, y, -plano.alturaEscenario]);
  const escucha = plano.retardos?.escucha;
  if (escucha) extremos.push([escucha.x, escucha.y, escucha.z]);
  extremos.push(...volumenes);
  for (const item of plano.elementos) {
    for (const x of [-item.ancho / 2, item.ancho / 2]) for (const y of [-item.fondo / 2, item.fondo / 2]) for (const z of [0, alturaMontada(item)]) {
      extremos.push(sumar(giroZ([x, y, z], item.giro), [item.x, item.y, item.z]));
    }
  }
  const dentro = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
  return extremos.map(([x, y, z]): Vector => [dentro(x, cuadro.x0, cuadro.x1), dentro(y, cuadro.y0, cuadro.y1), z]);
}

export function crearCamara(plano: Plano, vista: Vista3d, ancho: number, alto: number, volumenes: Vector[] = [], conZonas = true): Camara {
  const { enfoque } = vista;
  const extremos = enfoque
    ? [enfoque.min[0], enfoque.max[0]].flatMap(x => [enfoque.min[1], enfoque.max[1]].flatMap(y => [enfoque.min[2], enfoque.max[2]].map((z): Vector => [x, y, z])))
    : extremosEscena(plano, volumenes, conZonas);
  return camaraSobre(extremos, vista, ancho, alto);
}

/** Cámara que abarca unos puntos dados. */
export function camaraSobre(extremos: Vector[], vista: Vista3d, ancho: number, alto: number): Camara {
  const perspectiva = vista.modo === "perspectiva";
  const centro: Vector = [0, 1, 2].map(i => {
    const valores = extremos.map(p => p[i]);
    return (Math.min(...valores) + Math.max(...valores)) / 2;
  }) as Vector;
  const { azimut, elevacion } = vista;
  const atras: Vector = perspectiva ? [Math.sin(azimut) * Math.cos(elevacion), -Math.cos(azimut) * Math.cos(elevacion), Math.sin(elevacion)] : [0, -1, 0];
  const derecha: Vector = perspectiva ? [Math.cos(azimut), Math.sin(azimut), 0] : [1, 0, 0];
  const arriba = cruz(atras, derecha);
  const foco = Math.min(ancho, alto) * 1.04;
  const mitadX = ancho * 0.455;
  const mitadY = alto * 0.397;
  let distanciaAjustada = 1;
  let caraMasCercana = 0;

  for (const extremo of extremos) {
    const d = restar(extremo, centro);
    const proximo = producto(d, atras);
    const escala = Math.max(Math.abs(producto(d, derecha)) / mitadX, Math.abs(producto(d, arriba)) / mitadY);
    caraMasCercana = Math.max(caraMasCercana, proximo);
    distanciaAjustada = Math.max(distanciaAjustada, escala * foco + (perspectiva ? proximo : 0));
  }

  // La perspectiva agranda lo cercano: centrar lo proyectado, no la caja, permite acercar la cámara.
  let corridoX = 0, corridoY = 0;
  if (perspectiva) {
    const vistos = extremos.map(p => { const d = restar(p, centro); return [producto(d, derecha), producto(d, arriba), producto(d, atras)]; });
    const marco = (distancia: number) => {
      let izq = Infinity, der = -Infinity, abajo = Infinity, tope = -Infinity;
      for (const [x, y, z] of vistos) {
        const k = foco / (distancia - z);
        izq = Math.min(izq, x * k); der = Math.max(der, x * k); abajo = Math.min(abajo, y * k); tope = Math.max(tope, y * k);
      }
      return { izq, der, abajo, tope };
    };
    let cerca = caraMasCercana + .3, lejos = Math.max(distanciaAjustada, cerca);
    for (let i = 0; i < 30; i++) {
      const media = (cerca + lejos) / 2, m = marco(media);
      if (m.der - m.izq <= 2 * mitadX && m.tope - m.abajo <= 2 * mitadY) lejos = media; else cerca = media;
    }
    distanciaAjustada = lejos;
    const m = marco(lejos);
    corridoX = -(m.izq + m.der) / 2;
    corridoY = (m.abajo + m.tope) / 2;
  }

  // En perspectiva la cámara permanece fuera del montaje aun con el zoom al máximo.
  const distancia = perspectiva ? caraMasCercana + (distanciaAjustada - caraMasCercana) / vista.zoom : distanciaAjustada / vista.zoom;
  const origen = sumar(centro, escalar(atras, perspectiva ? distancia : caraMasCercana + 1));
  const cx = ancho / 2 + corridoX;
  const cy = alto * 0.46 + corridoY;
  return {
    lente: { origen, derecha, arriba, atras, foco, cx, cy, distancia: perspectiva ? undefined : distancia },
    posicion: perspectiva ? origen : undefined,
    haciaCamara: atras,
    proyectar(punto) {
      const delta = restar(punto, centro);
      const profundidad = producto(restar(origen, punto), atras);
      if (perspectiva && profundidad < 0.035) return null;
      const escala = foco / (perspectiva ? profundidad : distancia);
      return [cx + producto(delta, derecha) * escala, cy - producto(delta, arriba) * escala, profundidad];
    },
    desproyectar([x, y], eje, coordenada) {
      const carta = sumar(escalar(derecha, (x - cx) / foco), escalar(arriba, (cy - y) / foco));
      const inicio = perspectiva ? origen : sumar(origen, escalar(carta, distancia));
      const direccion = perspectiva ? restar(carta, atras) : escalar(atras, -1);
      if (Math.abs(direccion[eje]) < 1e-8) return null;
      const t = (coordenada - inicio[eje]) / direccion[eje];
      return t < 0 ? null : sumar(inicio, escalar(direccion, t));
    },
    visible(normal, sobreLaCara) {
      if (!perspectiva) return producto(normal, atras) > 0.0001;
      // Igual que producto(normal, restar(origen, sobreLaCara)), sin crear un vector por cara.
      return normal[0] * (origen[0] - sobreLaCara[0]) + normal[1] * (origen[1] - sobreLaCara[1])
        + normal[2] * (origen[2] - sobreLaCara[2]) > 0.0001;
    },
  };
}

export function contiene([x, y]: Pantalla, poligono: Vector[]): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i];
    const [xj, yj] = poligono[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
