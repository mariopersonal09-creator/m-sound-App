import { describe, expect, it } from "vitest";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { alturaMontada, elementoNuevo, inventarioPlano, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { alturaParalInicial, conParal, DBR12, fichaComercial, huellaDBR12, medidasDBR12 } from "../../frontend/stage-plot-marcas.ts";

function cajaPA() {
  return { ...elementoNuevo("pa", 0, 0), ...medidasDBR12, modeloComercial: DBR12 };
}

describe("Yamaha DBR12", () => {
  it("conserva las medidas de catálogo con y sin paral, y distingue sus montajes en inventario", () => {
    expect(fichaComercial(DBR12)?.tipo).toBe("pa");
    const suelo = cajaPA(), elevada = { ...cajaPA(), alturaSoporte: alturaParalInicial };
    const plano = { ...planoNuevo(), elementos: [suelo, elevada] };
    expect(leerPlano(JSON.stringify(plano)).elementos).toEqual(plano.elementos);
    expect(inventarioPlano(plano)[0].modelos).toHaveLength(2);
    expect(huellaDBR12(suelo)).toEqual([.376, .348]);
    expect(huellaDBR12(elevada)[0]).toBeGreaterThan(.85);
    expect(alturaMontada(elevada)).toBeCloseTo(2.001);
    expect(conParal(DBR12, elevada, "es")).toBe("Yamaha DBR12 · paral 1,40 m");
    expect(conParal(DBR12, elevada, "en")).toBe("Yamaha DBR12 · stand 1.40 m");
    expect(conParal(DBR12, suelo, "es")).toBe(DBR12);
  });

  it.each([.05, 1.4, 1.75, 3])("el tubo termina en la base de la caja a %s m y los tres pies llegan al piso", alturaSoporte => {
    const e = { ...cajaPA(), alturaSoporte };
    const piezas = equipo(e);
    const z = (p: typeof piezas[number]) => p.vertices.map(v => v[2]);
    expect(Math.min(...z(piezas[0]))).toBeCloseTo(alturaSoporte);
    expect(Math.max(...z(piezas[0]))).toBeCloseTo(alturaSoporte + .601);
    expect(piezas.some(p => Math.min(...z(p)) < alturaSoporte && Math.abs(Math.max(...z(p)) - alturaSoporte) < 1e-8)).toBe(true);
    expect(piezas.filter(p => Math.min(...z(p)) === 0)).toHaveLength(3);
    for (const p of piezas) expect(p.vertices.flat().every(Number.isFinite)).toBe(true);
  });
});
