// Visor 3D: cámara, proyección, rayo del cursor, prismas, color y celdas.
import { describe, expect, it } from "vitest";
import { ubicarElementos } from "../../compartido/core/arreglo.ts";
import { puntoDelPlano, type MallaCorte } from "../../compartido/core/corte.ts";
import type { Punto3D } from "../../compartido/core/geometria.ts";
import {
  CAJA_SIMBOLO, celdasCorte, celdasPlanta, centroDe, colorDeNivel, envolvente, escalonesLeyenda, FONDO_MAPA,
  prismaCaja, prismaElemento, puntaOrientacion, RAMPA,
} from "../../compartido/core/visor3d_geometria.ts";
import {
  acercar, baseCamara, camaraInicial, caraVisible, celdaEnPunto, INCLINACION_MAXIMA, INCLINACION_MINIMA, orbitar,
  ordenarPorProfundidad, proyectar, rayoAlPlano, type Camara,
} from "../../frontend/camara3d.ts";

const lienzo = { ancho: 800, alto: 600 };
const camara = (extra: Partial<Camara> = {}): Camara =>
  ({ objetivo: { x: 0, y: 10, z: 0 }, giro: 0, inclinacion: 0.5, distancia: 20, ...extra });
const cerca = (a: Punto3D, b: Punto3D, d = 9) => {
  expect(a.x).toBeCloseTo(b.x, d); expect(a.y).toBeCloseTo(b.y, d); expect(a.z).toBeCloseTo(b.z, d);
};

describe("cámara orbital", () => {
  it("giro 0: la cámara queda detrás del escenario (lado −y), mira hacia +y y su derecha es +x", () => {
    const b = baseCamara(camara());
    expect(b.ojo.y).toBeLessThan(10);
    expect(b.ojo.x).toBeCloseTo(0, 12);
    expect(b.adelante.y).toBeGreaterThan(0);
    cerca(b.derecha, { x: 1, y: 0, z: 0 });
    expect(b.arriba.z).toBeGreaterThan(0);
    expect(Math.hypot(b.ojo.x, b.ojo.y - 10, b.ojo.z)).toBeCloseTo(20, 12);
  });

  it("el objetivo cae en el centro del lienzo; +x a la derecha y +z hacia arriba en pantalla", () => {
    const b = baseCamara(camara());
    const c = proyectar(b, lienzo, { x: 0, y: 10, z: 0 });
    expect(c.x).toBeCloseTo(400, 9); expect(c.y).toBeCloseTo(300, 9); expect(c.visible).toBe(true);
    expect(proyectar(b, lienzo, { x: 1, y: 10, z: 0 }).x).toBeGreaterThan(400);
    expect(proyectar(b, lienzo, { x: 0, y: 10, z: 1 }).y).toBeLessThan(300);
  });

  it("un punto detrás de la cámara no es visible", () => {
    const b = baseCamara(camara());
    const detras = { x: b.ojo.x - b.adelante.x, y: b.ojo.y - b.adelante.y, z: b.ojo.z - b.adelante.z };
    expect(proyectar(b, lienzo, detras).visible).toBe(false);
  });

  it("ida y vuelta: proyectar un punto del plano y lanzar el rayo devuelve el mismo punto", () => {
    for (const giro of [0, 0.7, -2.1, Math.PI]) {
      for (const inclinacion of [0.2, 0.9, 1.4]) {
        const b = baseCamara(camara({ giro, inclinacion }));
        for (const p of [{ x: 3, y: 12, z: 1.2 }, { x: -4, y: 6, z: 1.2 }, { x: 0, y: 10, z: 1.2 }]) {
          const q = proyectar(b, lienzo, p);
          cerca(rayoAlPlano(b, lienzo, q.x, q.y, 1.2)!, p, 8);
        }
      }
    }
  });

  it("un rayo que mira por encima del horizonte no llega al plano", () => {
    const b = baseCamara(camara({ inclinacion: 0.1 }));
    expect(rayoAlPlano(b, lienzo, 400, 0, 0)).toBeUndefined();
  });

  it("orbitar limita la inclinación y acercar limita la distancia", () => {
    expect(orbitar(camara(), 0.3, 10).inclinacion).toBe(INCLINACION_MAXIMA);
    expect(orbitar(camara(), 0.3, -10).inclinacion).toBe(INCLINACION_MINIMA);
    expect(orbitar(camara(), 0.3, 0).giro).toBeCloseTo(0.3, 12);
    expect(acercar(camara(), 0.01, 2, 100).distancia).toBe(2);
    expect(acercar(camara(), 100, 2, 100).distancia).toBe(100);
    expect(acercar(camara(), 0.5, 2, 100).distancia).toBe(10);
  });

  it("la cámara inicial deja toda la caja envolvente dentro del lienzo, sin alejarse de más", () => {
    const min = { x: -10, y: 0, z: 0 }, max = { x: 10, y: 30, z: 7 };
    for (const l of [{ ancho: 600, alto: 600 }, { ancho: 1000, alto: 500 }, { ancho: 360, alto: 500 }]) {
      const c = camaraInicial(min, max, l);
      const b = baseCamara(c);
      const xs: number[] = [], ys: number[] = [];
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
        const p = proyectar(b, l, { x, y, z });
        expect(p.visible).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(l.ancho);
        expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(l.alto);
        xs.push(p.x); ys.push(p.y);
      }
      // Ajustada: algún borde toca el margen del 6 %.
      const holgura = Math.min(Math.min(...xs) - l.ancho * 0.06, l.ancho * 0.94 - Math.max(...xs), Math.min(...ys) - l.alto * 0.06, l.alto * 0.94 - Math.max(...ys));
      expect(holgura).toBeLessThan(1);
      expect(camaraInicial(min, max, l)).toEqual(c);
    }
  });

  it("rechaza una distancia no positiva", () => {
    expect(() => baseCamara(camara({ distancia: 0 }))).toThrow(/distancia/);
  });
});

describe("prismas de cajas y elementos", () => {
  it("caja con azimut 0: el frente mira a +y y el prisma está centrado en la posición", () => {
    const p = { x: 2, y: 0, z: 3 };
    const caras = prismaCaja(p, { azimut: 0, elevacion: 0 });
    expect(caras).toHaveLength(6);
    cerca(caras[0].normal!, { x: 0, y: 1, z: 0 });
    cerca(centroDe(caras.flatMap(c => c.esquinas)), p);
    cerca(centroDe(caras[0].esquinas), { x: 2, y: CAJA_SIMBOLO.fondo / 2, z: 3 });
  });

  it("azimut 90° apunta a +x; elevación −90° apunta hacia abajo; sin orientación mira a +y", () => {
    cerca(prismaCaja({ x: 0, y: 0, z: 0 }, { azimut: Math.PI / 2, elevacion: 0 })[0].normal!, { x: 1, y: 0, z: 0 });
    cerca(prismaCaja({ x: 0, y: 0, z: 0 }, { azimut: 0, elevacion: -Math.PI / 2 })[0].normal!, { x: 0, y: 0, z: -1 });
    cerca(prismaCaja({ x: 0, y: 0, z: 0 }, undefined)[0].normal!, { x: 0, y: 1, z: 0 });
    cerca(puntaOrientacion({ x: 1, y: 1, z: 1 }, { azimut: 0, elevacion: 0 }, 2), { x: 1, y: 3, z: 1 });
  });

  it("elemento: la cara frontal va de la arista superior a la inferior y el fondo queda detrás", () => {
    const [e] = ubicarElementos({ nombre: "L", colgado: { x: 0, y: 0, z: 7 }, azimut: 0, inclinacionSuperior: -0.2, angulos: [0.1], altura: 0.35, retrocesoCentro: 0 });
    const frente = prismaElemento(e, 1, 0.4)[0];
    cerca(centroDe(frente.esquinas), { x: (e.aristaSuperior.x + e.aristaInferior.x) / 2, y: (e.aristaSuperior.y + e.aristaInferior.y) / 2, z: (e.aristaSuperior.z + e.aristaInferior.z) / 2 });
    const [a, , , d] = frente.esquinas;
    expect(Math.hypot(a.x - d.x, a.y - d.y, a.z - d.z)).toBeCloseTo(0.35, 12);
    expect(frente.normal!.z).toBeCloseTo(Math.sin(-0.2), 12);
  });

  it("desde detrás (−y) se ve la cara trasera, no el frente", () => {
    const b = baseCamara({ objetivo: { x: 0, y: 0, z: 0 }, giro: 0, inclinacion: 0.1, distancia: 10 });
    const caras = prismaCaja({ x: 0, y: 0, z: 0 }, { azimut: 0, elevacion: 0 });
    expect(caraVisible(b, caras[0])).toBe(false);
    expect(caraVisible(b, caras[1])).toBe(true);
    expect(caraVisible(b, { esquinas: caras[0].esquinas })).toBe(true);
  });

  it("ordena de lo más lejano a lo más cercano", () => {
    const b = baseCamara(camara({ giro: 0, inclinacion: 0.1 }));
    const ps = [{ x: 0, y: 5, z: 0 }, { x: 0, y: 25, z: 0 }, { x: 0, y: 15, z: 0 }];
    expect(ordenarPorProfundidad(b, ps, p => p).map(p => p.y)).toEqual([25, 15, 5]);
  });
});

describe("color por escalón de 3 dB", () => {
  it("cada 3 dB por debajo de la referencia baja un escalón; bajo 24 dB o sin dato, el fondo", () => {
    expect(colorDeNivel(10, 10)).toBe(RAMPA[0]);
    expect(colorDeNivel(12, 10)).toBe(RAMPA[0]);
    expect(colorDeNivel(7.1, 10)).toBe(RAMPA[0]);
    expect(colorDeNivel(7, 10)).toBe(RAMPA[1]);
    expect(colorDeNivel(-13.9, 10)).toBe(RAMPA[7]);
    expect(colorDeNivel(-14, 10)).toBe(FONDO_MAPA);
    expect(colorDeNivel(Number.NaN, 10)).toBe(FONDO_MAPA);
    expect(colorDeNivel(-Infinity, 10)).toBe(FONDO_MAPA);
  });

  it("la leyenda tiene los 8 tonos y el fondo, con límites cada 3 dB", () => {
    const l = escalonesLeyenda(0);
    expect(l).toHaveLength(9);
    expect(l[0]).toEqual({ color: RAMPA[0], desde: -3, hasta: Infinity });
    expect(l[1]).toEqual({ color: RAMPA[1], desde: -6, hasta: -3 });
    expect(l[8]).toEqual({ color: FONDO_MAPA, desde: -Infinity, hasta: -24 });
  });
});

describe("celdas de los mapas", () => {
  const xs = [-1, 0, 1], ys = [2, 3], niveles = [1, 2, 3, 4, 5, 6];

  it("una celda por punto de la malla, centrada en él y con su nivel (fila j, columna i)", () => {
    const c = celdasPlanta(xs, ys, niveles, 1, 1.2);
    expect(c).toHaveLength(6);
    expect(c[4].centro).toEqual({ x: 0, y: 3, z: 1.2 });
    expect(c[4].nivel).toBe(5);
    expect(c[0].esquinas[0]).toEqual({ x: -1.5, y: 1.5, z: 1.2 });
  });

  it("elige la celda bajo el punto y nada fuera de la malla", () => {
    expect(celdaEnPunto(xs, ys, niveles, 1, 0.4, 2.6)).toEqual({ i: 1, j: 1, x: 0, y: 3, nivel: 5 });
    expect(celdaEnPunto(xs, ys, niveles, 1, -1.49, 1.51)?.nivel).toBe(1);
    expect(celdaEnPunto(xs, ys, niveles, 1, 1.6, 2)).toBeUndefined();
    expect(celdaEnPunto(xs, ys, niveles, 1, 0, 3.6)).toBeUndefined();
  });

  it("el corte se lleva al espacio con puntoDelPlano", () => {
    const m: MallaCorte = { origen: { x: 0, y: 0 }, azimut: Math.PI / 2, uMin: 0, uMax: 2, zMin: 0, zMax: 1, paso: 1 };
    const c = celdasCorte([0, 1, 2], [0, 1], [1, 2, 3, 4, 5, 6], 1, (u, z) => puntoDelPlano(m, u, z));
    expect(c).toHaveLength(6);
    cerca(c[5].centro, { x: 2, y: 0, z: 1 });
    expect(c[5].nivel).toBe(6);
  });

  it("envolvente de varios puntos", () => {
    expect(envolvente([{ x: 1, y: -2, z: 3 }, { x: -1, y: 4, z: 0 }])).toEqual({ min: { x: -1, y: -2, z: 0 }, max: { x: 1, y: 4, z: 3 } });
  });
});
