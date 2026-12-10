import { describe, expect, it } from "vitest";
import { cargasPorCircuito, vatiosTotales } from "../../frontend/stage-plot-energia.ts";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { arrastrarEn3d, capturarPosturas, cargaDeTarima, moverEnGrupo, restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const equipo = (vatios?: number, circuito?: string) => ({ ...elementoNuevo("pa", 1, 1), ...(vatios === undefined ? {} : { vatios }), ...(circuito ? { circuito } : {}) });

describe("energía por circuito", () => {
  it("suma vatios, convierte a amperios y calcula el uso del breaker", () => {
    const plano = planoNuevo();
    plano.elementos.push(equipo(600, "C1"), equipo(600, "C1"), equipo(240, "C2"), equipo(undefined, "C3"));
    const cargas = cargasPorCircuito(plano);
    expect(cargas.map(c => [c.circuito, c.vatios, c.amperios, c.uso, c.estado])).toEqual([
      ["C1", 1200, 10, 0.5, "bien"],
      ["C2", 240, 2, 0.1, "bien"],
    ]);
    expect(vatiosTotales(plano)).toBe(1440);
  });

  it("avisa por encima del 80 % y cuando supera el breaker, y deja al final lo que no tiene circuito", () => {
    const plano = planoNuevo();
    plano.energia = { voltaje: 100, breaker: 10 };
    plano.elementos.push(equipo(100), equipo(800, "C10"), equipo(810, "C2"), equipo(1100, "C3"));
    expect(cargasPorCircuito(plano).map(c => [c.circuito, c.estado])).toEqual([["C2", "alto"], ["C3", "excedido"], ["C10", "bien"], ["", "sin-circuito"]]);
  });

  it("se guarda y se vuelve a leer; rechaza valores fuera de rango", () => {
    const plano = planoNuevo();
    plano.energia = { voltaje: 220, breaker: 16 };
    plano.elementos.push(equipo(350, " C1 "));
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.energia).toEqual({ voltaje: 220, breaker: 16 });
    expect([leido.elementos[0].vatios, leido.elementos[0].circuito]).toEqual([350, "C1"]);
    expect(() => leerPlano(JSON.stringify({ ...plano, energia: { voltaje: 0, breaker: 16 } }))).toThrow(/voltaje/);
    expect(() => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [equipo(-5)] }))).toThrow(/consumo/);
  });

  it("la comparación de versiones lo reporta", () => {
    const antes = planoNuevo();
    antes.elementos.push(equipo(100, "C1"));
    const despues = structuredClone(antes);
    despues.elementos[0].circuito = "C2";
    despues.energia = { voltaje: 120, breaker: 30 };
    const cambios = compararPlanos(antes, despues);
    expect(cambios.some(c => c.startsWith("Energía de") && c.includes("C2"))).toBe(true);
    expect(cambios).toContain("Ajustes de energía (voltaje o breaker) modificados.");
  });
});

describe("la tarima lleva lo que sostiene", () => {
  function montaje() {
    const plano = planoNuevo();
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 2, fondo: 2, alto: 0.3 };
    const bateria = { ...elementoNuevo("bateria", 5.5, 3), z: 0.3 };
    const enElPiso = elementoNuevo("pa", 4.5, 3);
    const lejos = { ...elementoNuevo("guitarra", 8, 3), z: 0.3 };
    plano.elementos.push(tarima, bateria, enElPiso, lejos);
    return { plano, tarima, bateria, enElPiso, lejos };
  }

  it("solo cuenta lo que está encima y a la altura de la cima", () => {
    const { plano, tarima, bateria } = montaje();
    expect(cargaDeTarima(plano, tarima)).toEqual([bateria]);
  });

  it("al mover la tarima se mueve lo de arriba, y nada más", () => {
    const { plano, tarima, bateria, enElPiso, lejos } = montaje();
    tarima.x = 6;
    tarima.y = 4;
    moverEnGrupo(plano, tarima, 5, 3);
    expect([bateria.x, bateria.y, bateria.z]).toEqual([6.5, 4, 0.3]);
    expect([enElPiso.x, lejos.x]).toEqual([4.5, 8]);
  });

  it("también en 3D, paso a paso, y cancelar devuelve todo", () => {
    const { plano, tarima, bateria } = montaje();
    const antes = capturarPosturas(plano, tarima);
    for (const x of [5.5, 6, 7]) arrastrarEn3d(plano, tarima, [x, 3, 0], 0);
    expect([tarima.x, bateria.x]).toEqual([7, 7.5]);
    restaurarPosturas(plano, antes);
    expect([tarima.x, bateria.x]).toEqual([5, 5.5]);
  });

  it("la tarima se detiene si lo que carga llegaría al borde", () => {
    const { plano, tarima, bateria } = montaje();
    tarima.x = 10;
    moverEnGrupo(plano, tarima, 5, 3);
    expect([tarima.x, bateria.x]).toEqual([9.5, 10]);
  });
});

import { girarConCarga } from "../../frontend/stage-plot-movimiento.ts";

describe("girar una tarima con su carga", () => {
  function montaje() {
    const plano = planoNuevo();
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 2, fondo: 2, alto: 0.3 };
    const bateria = { ...elementoNuevo("bateria", 5.5, 3), z: 0.3, giro: 10 };
    const enElPiso = elementoNuevo("pa", 4.5, 3);
    plano.elementos.push(tarima, bateria, enElPiso);
    return { plano, tarima, bateria, enElPiso };
  }

  it("lo de arriba gira alrededor del centro de la tarima y suma el mismo ángulo", () => {
    const { plano, tarima, bateria, enElPiso } = montaje();
    expect(girarConCarga(plano, tarima, 90)).toBe(true);
    expect([tarima.x, tarima.y, tarima.giro]).toEqual([5, 3, 90]);
    expect([bateria.x, bateria.y, bateria.giro, bateria.z]).toEqual([5, 3.5, 100, 0.3]);
    expect([enElPiso.x, enElPiso.y, enElPiso.giro]).toEqual([4.5, 3, 0]);
  });

  it("si la carga saldría del escenario no gira nada", () => {
    const { plano, tarima, bateria } = montaje();
    tarima.y = 0.2;
    bateria.x = 4.2;
    bateria.y = 0.2;
    expect(girarConCarga(plano, tarima, 90)).toBe(false);
    expect([tarima.giro, bateria.x, bateria.y]).toEqual([0, 4.2, 0.2]);
  });

  it("un equipo sin carga gira como siempre", () => {
    const { plano, enElPiso } = montaje();
    expect(girarConCarga(plano, enElPiso, 45)).toBe(true);
    expect([enElPiso.giro, enElPiso.x]).toEqual([45, 4.5]);
  });
});
