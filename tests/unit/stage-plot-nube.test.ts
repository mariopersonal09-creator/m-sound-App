import { describe, expect, it } from "vitest";
import { CLAVE_VINCULO_NUBE, escribirVinculo, leerVinculo } from "../../frontend/stage-plot-nube.ts";

function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => { datos.set(clave, valor); },
    removeItem: (clave: string) => { datos.delete(clave); },
  };
}

describe("vínculo del borrador con un plano de la cuenta", () => {
  it("sobrevive a una recarga: lo escrito se vuelve a leer igual", () => {
    const almacen = almacenFalso();
    escribirVinculo(almacen, "abc-123", 4);
    expect(leerVinculo(almacen)).toEqual({ id: "abc-123", revision: 4 });
  });

  it("olvidar el vínculo borra la clave", () => {
    const almacen = almacenFalso();
    escribirVinculo(almacen, "abc-123", 4);
    escribirVinculo(almacen, null);
    expect(almacen.datos.has(CLAVE_VINCULO_NUBE)).toBe(false);
    expect(leerVinculo(almacen)).toEqual({ id: null });
  });

  it("sin vínculo guardado no hay plano de la cuenta", () => {
    expect(leerVinculo(almacenFalso())).toEqual({ id: null });
  });

  it("un vínculo dañado o con datos raros se ignora", () => {
    for (const valor of ["{no es json", "null", "42", '{"id":""}', '{"id":7}', '[]'])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: valor }))).toEqual({ id: null });
    expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: '{"id":"x","revision":"3"}' }))).toEqual({ id: "x", revision: undefined });
  });

  it("si el navegador rechaza guardar, no se cae", () => {
    const almacen = { ...almacenFalso(), setItem: () => { throw new Error("cuota llena"); } };
    expect(() => escribirVinculo(almacen, "abc", 1)).not.toThrow();
  });
});
