import { describe, expect, it } from "vitest";
import { leerPlano, planoNuevo, salidaNueva } from "../../frontend/stage-plot-modelo.ts";
import { tipoDeSalida } from "../../frontend/stage-plot-idioma.ts";

describe("modo de una mezcla", () => {
  const con = (modo?: unknown) => JSON.stringify({ ...planoNuevo(), salidas: [{ ...salidaNueva(1), ...(modo ? { modo } : {}) }] });
  it("se guarda y se vuelve a abrir; los planos sin modo quedan igual", () => {
    expect(leerPlano(con("estereo")).salidas![0].modo).toBe("estereo");
    expect(leerPlano(con()).salidas![0]).not.toHaveProperty("modo");
    expect(() => leerPlano(con("cuadrafonico"))).toThrow("modo de mezcla desconocido");
  });
  it("sale junto al tipo en los documentos", () => {
    expect(tipoDeSalida("inear", true, "estereo")).toBe("In-ear · estéreo");
    expect(tipoDeSalida("cuna")).toBe("Cuña");
  });
});
