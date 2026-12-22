import { describe, expect, it } from "vitest";
import { escribirVinculo, leerVinculo, type VinculoCuenta } from "../../frontend/stage-plot-nube.ts";

function almacen() {
  const datos = new Map<string, string>();
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) };
}

describe("límites del vínculo con la cuenta", () => {
  it("recuerda el plano de 7 cuentas en el mismo navegador (fallo 25 del informe del equipo)", () => {
    const otras: Record<string, VinculoCuenta> = {};
    for (let i = 0; i < 7; i++) otras[String(i).repeat(64)] = { id: `00000000-0000-4000-8000-00000000000${i}`, revision: 3 };
    const guardado = almacen();
    expect(escribirVinculo(guardado, { id: null, otras })).toBe(true);
    expect(Object.keys(leerVinculo(guardado).otras ?? {})).toHaveLength(7);
  });
});
