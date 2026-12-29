import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { repartirGente } from "../../frontend/stage-plot-gente.ts";
import { aforoEstimado, bloquesSinPista, elementoNuevo, leerPlano, planoNuevo, sobreTablero, type Elemento, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { marcasDePublico } from "../../frontend/stage-plot-lienzo.ts";
import { ubicarPista } from "../../frontend/stage-plot-pista.ts";
import { crearPortico, medidasInicialesPortico } from "../../frontend/stage-plot-portico.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";

const plano = (cambios: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 10, fondo: 6, alturaEscenario: 0.6, publico: 16, adelante: 2, tipoPublico: "mesas", elementos: [], ...cambios });
const con = (p: Plano, cambios: Partial<Elemento> = {}) => {
  const pista = elementoNuevo("pistaBaile", 5, 3);
  expect(ubicarPista(p, pista)).toBeUndefined();
  p.elementos.push(Object.assign(pista, cambios));
  return pista;
};

describe("pista de baile", () => {
  it("queda en el piso, centrada entre la tarima y el público, sin avisos", () => {
    const p = plano(), pista = con(p);
    expect(pista).toMatchObject({ x: 5, z: -0.6, alto: 0.04 });
    expect(pista.y + pista.fondo / 2).toBeCloseTo(-2, 6);
    expect(analizarPlano(p).avisos).toEqual([]);
    expect(leerPlano(JSON.stringify(p)).elementos[0]).toEqual(pista);
  });

  it("crece con los invitados y siempre deja la mitad del fondo para las mesas", () => {
    const poca = con(plano({ publico: 12 })), mucha = con(plano({ publico: 40, tipoPublico: "dePie" }));
    expect(mucha.ancho).toBeGreaterThan(poca.ancho);
    for (const publico of [6, 9, 16, 60]) expect(con(plano({ publico })).fondo).toBeLessThanOrEqual(publico / 2);
  });

  it("sin público usa el espacio de adelante, y si no hay espacio lo dice sin mover nada", () => {
    expect(con(plano({ publico: 0, adelante: 7 })).fondo).toBe(5);
    const pista = elementoNuevo("pistaBaile", 5, 3), antes = { ...pista };
    expect(ubicarPista(plano({ publico: 0, adelante: 0 }), pista)).toContain("No hay espacio");
    expect(pista).toEqual(antes);
  });

  it.each(["mesas", "sentado", "dePie"] as const)("nadie queda encima ni pegado al borde (%s), tampoco girada", tipoPublico => {
    for (const cambios of [{}, { giro: 30 }, { ancho: 8, fondo: 6, y: -9 }, { y: -1.5, fondo: 3 }]) {
      const p = plano({ tipoPublico }), pista = con(p, cambios), { personas, mesas } = repartirGente(p);
      expect(personas.length).toBeGreaterThan(8);
      expect(personas.some(q => sobreTablero(pista, q.x, q.y, .2))).toBe(false);
      mesas.forEach((a, i) => mesas.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2.7)));
    }
  });

  it("en la planta 2D ninguna marca del público pisa la pista", () => {
    const marcas = (p: Plano) => {
      const puntos: [number, number][] = [], nada = () => {};
      const ctx = { save: nada, restore: nada, beginPath: nada, moveTo: nada, fill: nada, stroke: nada, rect: nada, arc: (x: number, y: number) => puntos.push([x / 20, -y / 20]) };
      marcasDePublico(ctx as unknown as CanvasRenderingContext2D, { izquierda: 0, arriba: 0, alto: 0, ancho: 0, escala: 20 } as Parameters<typeof marcasDePublico>[1], p, false);
      return puntos;
    };
    const p = plano(), antes = marcas(p).length, pista = con(p, { giro: 20 }), despues = marcas(p);
    expect(despues.length).toBeGreaterThan(5);
    expect(despues.length).toBeLessThan(antes);
    expect(despues.some(([x, y]) => sobreTablero(pista, x, y))).toBe(false);
  });

  it("descuenta su área del aforo, y sin pista el aforo no cambia", () => {
    const p = plano({ tipoPublico: "dePie" }), antes = aforoEstimado(p), pista = con(p);
    expect(antes).toBe(280);
    expect(aforoEstimado(p)).toBe(280 - pista.ancho * pista.fondo * 2);
    expect(bloquesSinPista(p).length).toBe(3);
  });

  it("se le puede poner un cubo o un equipo encima sin aviso de cruce", () => {
    const p = plano(), pista = con(p);
    p.elementos.push(...crearPortico(p, { ...medidasInicialesPortico, anchoExterior: pista.ancho, fondoExterior: pista.fondo, x: pista.x, y: pista.y, giro: 0 }));
    p.elementos.push({ ...elementoNuevo("monitor", pista.x, pista.y), z: -.6 });
    expect(revisarPlano(p).filter(h => h.elementos?.includes(pista.id))).toEqual([]);
  });
});
