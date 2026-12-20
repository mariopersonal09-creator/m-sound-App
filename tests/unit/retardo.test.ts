// Día 5: geometría y retardo (casos unitarios y entradas inválidas).
import { describe, expect, it } from "vitest";
import { distancia } from "../../compartido/core/geometria.ts";
import { alinearEnReceptor, aplicarAjustes, evaluarReceptores, llegadas, type Fuente } from "../../compartido/core/retardo.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const origen = { x: 0, y: 0, z: 0 };

describe("distancia", () => {
  it("3-4-12 da 13 m", () => {
    expect(distancia(origen, { x: 3, y: 4, z: 12 })).toBe(13);
  });
  it("rechaza coordenadas no finitas", () => {
    expect(() => distancia(origen, { x: Number.NaN, y: 0, z: 0 })).toThrow(ErrorDeEntrada);
  });
});

describe("llegadas y alineación", () => {
  it("10 m a 343 m/s llegan a 29,1545 ms; un τ de 2 ms se suma", () => {
    const [l] = llegadas([{ nombre: "A", posicion: { x: 10, y: 0, z: 0 }, retardo: 0.002 }], { nombre: "R", posicion: origen });
    expect(l.tiempo).toBeCloseTo(10 / 343 + 0.002, 15);
  });

  it("con varias fuentes, todas menos la más lejana reciben retardo", () => {
    const fuentes: Fuente[] = [
      { nombre: "A", posicion: { x: 5, y: 0, z: 0 } },
      { nombre: "B", posicion: { x: 0, y: 8, z: 0 } },
      { nombre: "C", posicion: { x: 0, y: 0, z: 12 } },
    ];
    const al = alinearEnReceptor(fuentes, { nombre: "R", posicion: origen });
    expect(al.recibenRetardo).toEqual(["A", "B"]);
    expect(al.ajustes.find(a => a.fuente === "C")!.ajuste).toBe(0);
    // Tras aplicar los ajustes, la separación en ese receptor es 0.
    const [ev] = evaluarReceptores(aplicarAjustes(fuentes, al.ajustes), [{ nombre: "R", posicion: origen }]);
    expect(ev.separacion).toBeLessThan(1e-15);
  });

  it("tiene en cuenta un retardo electrónico previo", () => {
    // A está más cerca, pero ya lleva 20 ms: ahora es B la que debe esperar.
    const fuentes: Fuente[] = [
      { nombre: "A", posicion: { x: 10, y: 0, z: 0 }, retardo: 0.02 },
      { nombre: "B", posicion: { x: -13.43, y: 0, z: 0 } },
    ];
    const al = alinearEnReceptor(fuentes, { nombre: "R", posicion: origen });
    expect(al.recibenRetardo).toEqual(["B"]);
    expect(al.ajustes[1].ajuste).toBeCloseTo(0.01, 12);
  });

  it("no recomienda retardo si las llegadas ya coinciden salvo el redondeo", () => {
    const fuentes: Fuente[] = [
      { nombre: "PA", posicion: { x: 0, y: 14, z: 0 } },
      { nombre: "REF", posicion: { x: 0, y: 3, z: 0 }, retardo: 11 / 343 },
    ];
    const al = alinearEnReceptor(fuentes, { nombre: "R", posicion: origen });
    expect(al.recibenRetardo).toEqual([]);
    expect(al.ajustes.map(a => a.ajuste)).toEqual([0, 0]);
  });

  it("conserva los ajustes reales aunque sean de un microsegundo", () => {
    const fuentes: Fuente[] = [
      { nombre: "A", posicion: { x: 10, y: 0, z: 0 }, retardo: 1e-6 },
      { nombre: "B", posicion: { x: -10, y: 0, z: 0 } },
    ];
    const al = alinearEnReceptor(fuentes, { nombre: "R", posicion: origen });
    expect(al.recibenRetardo).toEqual(["B"]);
    expect(al.ajustes[1].ajuste).toBeCloseTo(1e-6, 15);
  });

  it("declara procedencia de modelo ideal y el supuesto de τ = 0", () => {
    const al = alinearEnReceptor([{ nombre: "A", posicion: { x: 1, y: 0, z: 0 } }], { nombre: "R", posicion: origen });
    expect(al.procedencia.origen).toBe("modelo_ideal");
    expect(al.procedencia.supuestos.join(" ")).toMatch(/DSP no medida/);
  });

  it("rechaza entradas inválidas", () => {
    const R = { nombre: "R", posicion: origen };
    const A = { nombre: "A", posicion: { x: 1, y: 0, z: 0 } };
    expect(() => alinearEnReceptor([], R)).toThrow("Fuentes: hace falta al menos una fuente.");
    expect(() => alinearEnReceptor([A, { ...A }], R)).toThrow(/nombre único/);
    expect(() => alinearEnReceptor([{ ...A, retardo: -0.001 }], R)).toThrow(/no puede ser negativo/);
    expect(() => alinearEnReceptor([A], R, 0)).toThrow(/mayor que 0/);
    expect(() => evaluarReceptores([A], [])).toThrow(/al menos un receptor/);
    expect(() => aplicarAjustes([A], [])).toThrow(/falta el ajuste/);
  });
});
