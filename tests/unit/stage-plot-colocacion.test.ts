import { describe, expect, it } from "vitest";
import { crearSerieDeAltavoces, giroHacia, nombreDeGrupoLibre, type PedidoDeSerie } from "../../frontend/stage-plot-colocacion.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

const base: PedidoDeSerie = { forma: "circulo", tipo: "pa", cantidad: 4, centro: [5, 3], radio: 2, prefijo: "G", grupo: "Anillo 1" };

describe("orientación", () => {
  it("a 0° el frente mira al público (−Y) y el giro crece en sentido contrario a las agujas", () => {
    expect(giroHacia(0, -1)).toBe(0);
    expect(giroHacia(1, 0)).toBe(90);
    expect(giroHacia(0, 1)).toBe(180);
    expect(giroHacia(-1, 0)).toBe(-90);
  });
});

describe("anillo circular", () => {
  it("coloca las cajas a la distancia pedida, nombradas y agrupadas", () => {
    const cajas = crearSerieDeAltavoces(planoNuevo(), base);
    expect(cajas.map(c => c.etiqueta)).toEqual(["G1", "G2", "G3", "G4"]);
    expect(cajas.every(c => c.grupo === "Anillo 1" && c.tipo === "pa")).toBe(true);
    for (const c of cajas) expect(Math.hypot(c.x - 5, c.y - 3)).toBeCloseTo(2, 2);
  });

  it("todas miran hacia el centro", () => {
    const cajas = crearSerieDeAltavoces(planoNuevo(), base);
    // La primera queda en el lado del público (y menor) y mira hacia el fondo: 180°.
    expect([cajas[0].x, cajas[0].y, cajas[0].giro]).toEqual([5, 1, 180]);
    // Con 4 cajas, la segunda queda a la derecha y mira hacia la izquierda: −90°.
    expect([cajas[1].x, cajas[1].y, cajas[1].giro]).toEqual([7, 3, -90]);
  });
});

describe("anillo rectangular y línea", () => {
  it("el rectángulo reparte las cajas por el perímetro y las mira hacia el centro", () => {
    const cajas = crearSerieDeAltavoces(planoNuevo(), { ...base, forma: "rectangulo", cantidad: 8, radio: 2 });
    expect(cajas).toHaveLength(8);
    for (const c of cajas) {
      const dx = 5 - c.x, dy = 3 - c.y;
      expect(giroHacia(dx, dy)).toBeCloseTo(c.giro, 1);
    }
  });

  it("la línea reparte las cajas de extremo a extremo mirando al público", () => {
    const cajas = crearSerieDeAltavoces(planoNuevo(), { ...base, forma: "linea", cantidad: 5, radio: 4, centro: [5, 1], prefijo: "FF" });
    expect(cajas.map(c => c.x)).toEqual([1, 3, 5, 7, 9]);
    expect(cajas.every(c => c.y === 1 && c.giro === 0)).toBe(true);
    expect(cajas[0].etiqueta).toBe("FF1");
  });
});

describe("pedidos inválidos", () => {
  it("rechaza cantidades y medidas fuera de rango", () => {
    expect(() => crearSerieDeAltavoces(planoNuevo(), { ...base, cantidad: 1 })).toThrow(/cantidad/);
    expect(() => crearSerieDeAltavoces(planoNuevo(), { ...base, cantidad: 17 })).toThrow(/cantidad/);
    expect(() => crearSerieDeAltavoces(planoNuevo(), { ...base, radio: 0.1 })).toThrow(/medida/);
  });

  it("no deja cajas fuera del escenario", () => {
    expect(() => crearSerieDeAltavoces(planoNuevo(), { ...base, radio: 4.5 })).toThrow(/no cabe/);
    expect(() => crearSerieDeAltavoces(planoNuevo(), { ...base, centro: [9.5, 3] })).toThrow(/no cabe/);
  });
});

describe("nombre de grupo libre", () => {
  it("salta los números ya usados", () => {
    const plano = planoNuevo();
    plano.elementos.push({ ...elementoNuevo("pa", 1, 1), grupo: "Anillo 1" }, { ...elementoNuevo("pa", 2, 1), grupo: "Anillo 2" });
    expect(nombreDeGrupoLibre(plano, "Anillo")).toBe("Anillo 3");
    expect(nombreDeGrupoLibre(plano, "Línea")).toBe("Línea 1");
  });
});
