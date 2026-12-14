// Caso de aceptación de la Etapa 1 (briefing, módulo «Retardo»).
//
// GEOMETRÍA DE PRUEBA INVENTADA, NO MEDIDA: sirve para comprobar el cálculo, no describe
// una instalación real de las DBR12. Ver docs/caso_aceptacion.md.
//   Caja A en (−10; 0; 0) m y caja B en (13,43; 0; 0) m. c = 343 m/s, τ = 0.
//   R1 en el origen: 10 m de A y 13,43 m de B.
//   R2 en el punto medio (1,715; 0; 0): 11,715 m de cada caja.
import { describe, expect, it } from "vitest";
import {
  alinearEnReceptor, aplicarAjustes, compararAntesDespues, evaluarReceptores, type Fuente, type Receptor,
} from "../../compartido/core/retardo.ts";

const fuentes: Fuente[] = [
  { nombre: "A", posicion: { x: -10, y: 0, z: 0 } },
  { nombre: "B", posicion: { x: 13.43, y: 0, z: 0 } },
];
const R1: Receptor = { nombre: "R1", posicion: { x: 0, y: 0, z: 0 } };
const R2: Receptor = { nombre: "R2", posicion: { x: 1.715, y: 0, z: 0 } };
const TOL = 1e-12; // s

describe("caso 10 m frente a 13,43 m", () => {
  const al = alinearEnReceptor(fuentes, R1);

  it("R1: A llega a 29,155 ms y B a 39,155 ms", () => {
    expect(al.llegadas[0].distancia).toBe(10);
    expect(al.llegadas[1].distancia).toBe(13.43);
    expect(al.llegadas[0].tiempo * 1000).toBeCloseTo(29.15452, 5);
    expect(al.llegadas[1].tiempo * 1000).toBeCloseTo(39.15452, 5);
  });

  it("R1: la caja de 10 m (A) recibe +10 ms y B recibe 0", () => {
    expect(al.recibenRetardo).toEqual(["A"]);
    expect(Math.abs(al.ajustes[0].ajuste - 0.010)).toBeLessThan(TOL);
    expect(al.ajustes[1].ajuste).toBe(0);
  });

  it("con el ajuste aplicado, R1 queda alineado y R2 se separa 10 ms (A llega tarde)", () => {
    const ajustadas = aplicarAjustes(fuentes, al.ajustes);
    const [e1, e2] = evaluarReceptores(ajustadas, [R1, R2]);
    expect(e1.separacion).toBeLessThan(TOL);
    expect(Math.abs(e2.separacion - 0.010)).toBeLessThan(TOL);
    expect(e2.primera).toBe("B");
  });

  it("sin ajuste, R2 (equidistante) estaba alineado", () => {
    const [e2] = evaluarReceptores(fuentes, [R2]);
    expect(e2.separacion).toBeLessThan(TOL);
  });
});

describe("informe antes/después (lo que muestra la interfaz)", () => {
  it("alineando en R1: R1 pasa de 10 ms a 0 ms y R2 de 0 ms a 10 ms", () => {
    const informe = compararAntesDespues(fuentes, [R1, R2], "R1");
    const [c1, c2] = informe.receptores;
    expect(Math.abs(c1.antes.separacion - 0.010)).toBeLessThan(TOL);
    expect(c1.despues.separacion).toBeLessThan(TOL);
    expect(c2.antes.separacion).toBeLessThan(TOL);
    expect(Math.abs(c2.despues.separacion - 0.010)).toBeLessThan(TOL);
    expect(informe.fuentesAjustadas[0].retardo).toBeCloseTo(0.010, 12);
  });

  it("rechaza un receptor de alineación que no existe", () => {
    expect(() => compararAntesDespues(fuentes, [R1, R2], "R9")).toThrow(/no existe el receptor/);
  });
});

describe("simetría: cajas a ±4 m y receptores en el eje central", () => {
  const simetricas: Fuente[] = [
    { nombre: "Izquierda", posicion: { x: -4, y: 0, z: 1.8 } },
    { nombre: "Derecha", posicion: { x: 4, y: 0, z: 1.8 } },
  ];
  const eje: Receptor[] = [5, 12, 20].map((y, i) => ({
    nombre: ["Frente", "Centro", "Fondo"][i], posicion: { x: 0, y, z: 1.2 },
  }));

  it("ningún receptor del eje necesita retardo", () => {
    for (const r of eje) {
      const al = alinearEnReceptor(simetricas, r);
      expect(al.recibenRetardo).toEqual([]);
    }
    for (const e of evaluarReceptores(simetricas, eje)) expect(e.separacion).toBe(0);
  });
});
