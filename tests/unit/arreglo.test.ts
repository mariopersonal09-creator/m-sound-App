// Día 19: geometría del arreglo vertical.
import { describe, expect, it } from "vitest";
import { elevaciones, radioDeArco, ubicarElementos, type ConfiguracionArreglo } from "../../compartido/core/arreglo.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const g = (grados: number) => (grados * Math.PI) / 180;
function arreglo(angulosGrados: number[], extra: Partial<ConfiguracionArreglo> = {}): ConfiguracionArreglo {
  return {
    nombre: "L", colgado: { x: 0, y: 0, z: 8 }, azimut: 0, inclinacionSuperior: 0,
    angulos: angulosGrados.map(g), altura: 0.35, retrocesoCentro: 0, ...extra,
  };
}

/** Centro de la circunferencia por tres puntos del plano (y, z). */
function circuncentro(p: [number, number], q: [number, number], r: [number, number]): [number, number] {
  const [ax, ay] = p, [bx, by] = q, [cx, cy] = r;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const ux = ((ax ** 2 + ay ** 2) * (by - cy) + (bx ** 2 + by ** 2) * (cy - ay) + (cx ** 2 + cy ** 2) * (ay - by)) / d;
  const uy = ((ax ** 2 + ay ** 2) * (cx - bx) + (bx ** 2 + by ** 2) * (ax - cx) + (cx ** 2 + cy ** 2) * (bx - ax)) / d;
  return [ux, uy];
}

describe("geometría del arreglo", () => {
  it("un elemento sin inclinación: centro H/2 bajo el colgado y eje horizontal", () => {
    const [e] = ubicarElementos(arreglo([]));
    expect(e.centro.x).toBeCloseTo(0, 12);
    expect(e.centro.y).toBeCloseTo(0, 12);
    expect(e.centro.z).toBeCloseTo(8 - 0.175, 12);
    expect(e.orientacion).toEqual({ azimut: 0, elevacion: 0 });
  });

  it("el retroceso del centro acústico lo mueve hacia atrás sobre el eje", () => {
    const [e] = ubicarElementos(arreglo([], { retrocesoCentro: 0.2, inclinacionSuperior: g(-10) }));
    // eje (0, cos e, sen e): retroceder 0,2 m resta 0,2·eje
    const e0 = g(-10);
    const sinRetroceso = ubicarElementos(arreglo([], { inclinacionSuperior: e0 }))[0].centro;
    expect(e.centro.y).toBeCloseTo(sinRetroceso.y - 0.2 * Math.cos(e0), 12);
    expect(e.centro.z).toBeCloseTo(sinRetroceso.z - 0.2 * Math.sin(e0), 12);
  });

  it("columna recta (ángulos 0): centros alineados en vertical cada H", () => {
    const es = ubicarElementos(arreglo([0, 0, 0, 0, 0]));
    expect(es).toHaveLength(6);
    es.forEach((e, k) => {
      expect(e.centro.y).toBeCloseTo(0, 12);
      expect(e.centro.z).toBeCloseTo(8 - 0.35 * (k + 0.5), 12);
      expect(e.orientacion.elevacion).toBe(0);
    });
  });

  it("los ángulos se acumulan desde arriba", () => {
    expect(elevaciones(arreglo([1, 2, 5], { inclinacionSuperior: g(2) })).map(e => +(e * 180 / Math.PI).toFixed(10)))
      .toEqual([2, 1, -1, -6]);
  });

  it("cada elemento empieza en la arista inferior del anterior (bisagra delantera)", () => {
    const es = ubicarElementos(arreglo([3, 6, 10]));
    for (let k = 1; k < es.length; k++) expect(es[k].aristaSuperior).toEqual(es[k - 1].aristaInferior);
    es.forEach(e => {
      const largo = Math.hypot(e.aristaInferior.y - e.aristaSuperior.y, e.aristaInferior.z - e.aristaSuperior.z);
      expect(largo).toBeCloseTo(0.35, 12);
    });
  });

  it("ángulo constante α: las aristas quedan en un arco de radio H / (2·sen(α/2))", () => {
    const alfa = 5;
    const es = ubicarElementos(arreglo(Array(9).fill(alfa)));
    const puntos = [...es.map(e => e.aristaSuperior), es[es.length - 1].aristaInferior].map(p => [p.y, p.z] as [number, number]);
    const c = circuncentro(puntos[0], puntos[4], puntos[9]);
    const R = radioDeArco(0.35, g(alfa));
    expect(R).toBeCloseTo(0.35 / (2 * Math.sin(g(2.5))), 12);
    puntos.forEach(p => expect(Math.hypot(p[0] - c[0], p[1] - c[1])).toBeCloseTo(R, 9));
  });

  it("el azimut gira todo el arreglo en planta", () => {
    const [, e] = ubicarElementos(arreglo([10], { azimut: g(90) }));
    // Apuntando hacia +x, el desplazamiento horizontal va en x, no en y. Al inclinarse 10° hacia
    // abajo, la cara del segundo elemento se va hacia ATRÁS: su centro queda en x = −(H/2)·sen 10°.
    expect(e.centro.y).toBeCloseTo(0, 12);
    expect(e.centro.x).toBeCloseTo(-0.175 * Math.sin(g(10)), 12);
    expect(e.orientacion.azimut).toBeCloseTo(g(90), 12);
  });

  it("acepta solo los ángulos permitidos", () => {
    const permitidos = [0, 1, 2, 3, 5, 7.5, 10].map(g);
    expect(() => ubicarElementos(arreglo([1, 7.5], { angulosPermitidos: permitidos }))).not.toThrow();
    expect(() => ubicarElementos(arreglo([1, 4], { angulosPermitidos: permitidos }))).toThrow(/4\.00° no es un ángulo permitido/);
  });

  it("rechaza datos inválidos con un mensaje claro", () => {
    expect(() => ubicarElementos(arreglo([-1]))).toThrow(ErrorDeEntrada);
    expect(() => ubicarElementos(arreglo([95]))).toThrow(/entre 0° y 90°/);
    expect(() => ubicarElementos(arreglo([], { altura: 0 }))).toThrow(/altura del elemento/);
    expect(() => ubicarElementos(arreglo([], { inclinacionSuperior: g(100) }))).toThrow(/entre −90° y 90°/);
    expect(() => ubicarElementos(arreglo([45, 45], { inclinacionSuperior: g(-10) }))).toThrow(/más allá de −90°/);
    expect(() => ubicarElementos(arreglo(Array(64).fill(0)))).toThrow(/máximo 64 elementos/);
    expect(() => ubicarElementos(arreglo([0], { angulosPermitidos: [] }))).toThrow(/vacía/);
  });
});
