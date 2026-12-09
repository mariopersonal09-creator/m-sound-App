import { afterEach, describe, expect, it } from "vitest";
import { cota, conUnidad, dimensionesDelPlano, usarUnidad } from "../../app/stage-plot-lienzo.ts";
import { planoNuevo } from "../../app/stage-plot-modelo.ts";

afterEach(() => usarUnidad("m"));

describe("unidades de las cotas", () => {
  it("en metros conserva el texto de siempre", () => {
    const plano = { ...planoNuevo(), ancho: 10, fondo: 6.5, alturaEscenario: 0.65 };
    expect(cota(6.5)).toBe("6,5");
    expect(conUnidad(0.65)).toBe("0,65 m");
    expect(dimensionesDelPlano(plano)).toBe("10 × 6,5 m · Tarima 0,65 m");
  });

  it("en pies convierte a pies y pulgadas redondeando a la pulgada", () => {
    usarUnidad("ft");
    expect(cota(3.048)).toBe("10′");
    expect(cota(1)).toBe("3′ 3″");
    expect(conUnidad(0.65)).toBe("2′ 2″");
    expect(dimensionesDelPlano({ ...planoNuevo(), ancho: 10, fondo: 6.5, alturaEscenario: 0.65 })).toBe("32′ 10″ × 21′ 4″ · Tarima 2′ 2″");
  });

  it("sin tarima no escribe «Tarima 0 m»", () => {
    const plano = { ...planoNuevo(), ancho: 6, fondo: 4, alturaEscenario: 0 };
    expect(dimensionesDelPlano(plano)).toBe("6 × 4 m · sin tarima");
    usarUnidad("ft");
    expect(dimensionesDelPlano(plano)).toBe("19′ 8″ × 13′ 1″ · sin tarima");
  });
});

import { elementoNuevo, leerPlano } from "../../app/stage-plot-modelo.ts";

describe("grupos de elementos", () => {
  it("conserva el grupo al guardar y volver a abrir, y descarta nombres vacíos", () => {
    const plano = planoNuevo();
    const bombo = { ...elementoNuevo("bateria", 2, 2), grupo: "Batería" };
    const sin = { ...elementoNuevo("bajo", 5, 2), grupo: "   " };
    plano.elementos.push(bombo, sin);
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.elementos[0].grupo).toBe("Batería");
    expect(leido.elementos[1].grupo).toBeUndefined();
  });

  it("rechaza un nombre de grupo de más de 40 caracteres", () => {
    const plano = planoNuevo();
    plano.elementos.push({ ...elementoNuevo("bajo", 1, 1), grupo: "x".repeat(41) });
    expect(() => leerPlano(JSON.stringify(plano))).toThrow(/grupo/);
  });
});

import { salidaNueva } from "../../app/stage-plot-modelo.ts";

describe("salidas y mezclas de monitor", () => {
  it("guarda y vuelve a leer las salidas en su orden", () => {
    const plano = planoNuevo();
    plano.salidas = [{ ...salidaNueva(1), nombre: "Voz principal", destino: "Cantante" }, { ...salidaNueva(2), tipo: "inear", notas: "Con click" }];
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.salidas?.map(salida => [salida.nombre, salida.tipo, salida.destino, salida.notas])).toEqual([
      ["Voz principal", "cuna", "Cantante", ""],
      ["Mon 2", "inear", "", "Con click"],
    ]);
  });

  it("un plano antiguo sin salidas sigue abriéndose y no inventa la lista", () => {
    expect(leerPlano(JSON.stringify(planoNuevo())).salidas).toBeUndefined();
  });

  it("rechaza tipos desconocidos, IDs repetidos y más de 24 salidas", () => {
    const base = planoNuevo();
    const una = salidaNueva(1);
    expect(() => leerPlano(JSON.stringify({ ...base, salidas: [{ ...una, tipo: "bocina" }] }))).toThrow(/tipo de salida/);
    expect(() => leerPlano(JSON.stringify({ ...base, salidas: [una, { ...una }] }))).toThrow(/ID/);
    expect(() => leerPlano(JSON.stringify({ ...base, salidas: Array.from({ length: 25 }, (_, i) => salidaNueva(i + 1)) }))).toThrow(/máximo 24/);
  });
});

describe("mezclas vinculadas a un equipo", () => {
  it("conserva el equipo vinculado y suelta el vínculo si ese equipo ya no existe", () => {
    const plano = planoNuevo();
    const cuna = elementoNuevo("monitor", 5, 1);
    plano.elementos.push(cuna);
    plano.salidas = [{ ...salidaNueva(1), elementoId: cuna.id }, { ...salidaNueva(2), elementoId: "no-existe" }];
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.salidas?.[0].elementoId).toBe(cuna.id);
    expect(leido.salidas?.[1].elementoId).toBeUndefined();
  });
});
