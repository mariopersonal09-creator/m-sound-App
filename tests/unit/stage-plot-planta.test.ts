import { describe, expect, it } from "vitest";
import { elementoEnPunto, vistaPlano } from "../../app/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo, tipos, type Tipo } from "../../app/stage-plot-modelo.ts";
import { dibujarSimbolo, esEstructura, familiaDe, rotuloDeCanales, tamanoDeSimbolo } from "../../app/stage-plot-planta.ts";

const conCanales = (...canales: number[]) => ({ ...elementoNuevo("bateria", 1, 1), entradas: canales.map(canal => ({ canal, senal: "x" })) });

describe("canales sobre el símbolo", () => {
  it("resume de forma corta", () => {
    expect(rotuloDeCanales(conCanales())).toBe("");
    expect(rotuloDeCanales(conCanales(6))).toBe("6");
    expect(rotuloDeCanales(conCanales(2, 1))).toBe("1·2");
    expect(rotuloDeCanales(conCanales(1, 2, 3, 4, 5))).toBe("1–5");
    expect(rotuloDeCanales(conCanales(1, 4, 9, 12))).toBe("1·4+2");
  });
});

describe("símbolos de la planta", () => {
  it.each([false, true])("traza símbolos distintos a la misma escala en cada paleta (tinta: %s)", impreso => {
    const especialidades = (Object.keys(tipos) as Tipo[]).filter(tipo =>
      ["viento", "percusionMenor", "soporte", "conexion", "microfono"].includes(familiaDe(tipo)));
    expect(especialidades).toHaveLength(30);
    const trazos = especialidades.map(tipo => {
      const operaciones: unknown[] = [];
      const ctx = new Proxy({}, { get: (_, operacion) => (...args: unknown[]) => operaciones.push([operacion, args]) }) as CanvasRenderingContext2D;
      dibujarSimbolo(ctx, elementoNuevo(tipo, 1, 1), 56, 50, { color: "#224466", impreso });
      expect(operaciones.filter(op => Array.isArray(op) && op[0] === "stroke").length).toBeGreaterThan(1);
      expect(operaciones.some(op => Array.isArray(op) && op[0] === "fillText")).toBe(false);
      return JSON.stringify(operaciones);
    });
    expect(new Set(trazos).size).toBe(especialidades.length);
  });

  it("cada tipo tiene un símbolo y los instrumentos principales no caen en la caja genérica", () => {
    for (const tipo of Object.keys(tipos) as Tipo[]) expect(familiaDe(tipo)).toBeTruthy();
    for (const tipo of ["bateria", "guitarra", "bajo", "teclado", "voz", "pa", "sub", "monitor", "tarima", "truss", "led", "congas"] as Tipo[]) {
      expect(familiaDe(tipo)).not.toBe("caja");
    }
  });

  it("las estructuras van a su tamaño real y los equipos pequeños se agrandan sin deformarse demasiado", () => {
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 4, fondo: 3 };
    expect(esEstructura("tarima")).toBe(true);
    expect(tamanoDeSimbolo(tarima, 50, 34, 128)).toEqual([200, 150]);
    const micro = { ...elementoNuevo("voz", 1, 1), ancho: 0.2, fondo: 0.2 };
    expect(tamanoDeSimbolo(micro, 50, 34, 128)).toEqual([34, 34]);
  });

  it("al tocar un equipo sobre una tarima gana el equipo, y fuera de él la tarima", () => {
    const plano = planoNuevo();
    const batería = elementoNuevo("bateria", 5, 3);
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 5, fondo: 4 };
    plano.elementos.push(batería, tarima);
    const vista = vistaPlano(plano, 900, 600);
    const px = (x: number, y: number) => [vista.izquierda + x * vista.escala, vista.arriba + vista.alto - y * vista.escala] as const;
    expect(elementoEnPunto(plano, vista, ...px(5, 3))).toBe(batería);
    expect(elementoEnPunto(plano, vista, ...px(3, 4.6))).toBe(tarima);
    expect(elementoEnPunto(plano, vista, ...px(5, 3), tarima.id)).toBe(batería);
  });
});
