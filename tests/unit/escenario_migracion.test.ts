// Día 25: migración entre versiones (la tabla de la versión 1 está vacía).
import { describe, expect, it } from "vitest";
import { migrarEscenario, PASOS_MIGRACION, type PasoMigracion } from "../../compartido/core/escenario_migracion.ts";

describe("migración de escenarios", () => {
  it("en la versión 1 no hay pasos", () => {
    expect(Object.keys(PASOS_MIGRACION)).toEqual([]);
  });

  it("de una versión a la misma no cambia nada", () => {
    const datos = { version: 1, a: 1 };
    expect(migrarEscenario(datos, 1, 1)).toEqual(datos);
  });

  it("aplica la cadena paso a paso, sin atajos, y no modifica la entrada", () => {
    // Pasos de PRUEBA (no existen en la app): 1→2 renombra «paso» a «pasoX» y «pasoY»;
    // 2→3 añade un supuesto declarado en vez de inventar un dato.
    const pasos: Record<number, PasoMigracion> = {
      1: d => { const { paso, ...resto } = d as { paso: number }; return { ...resto, pasoX: paso, pasoY: paso }; },
      2: d => ({ ...d, supuestos: ["Dato nuevo sin valor en la versión 2: se deja como supuesto."] }),
    };
    const entrada = Object.freeze({ version: 1, paso: 0.5 });
    const salida = migrarEscenario(entrada, 1, 3, pasos);
    expect(salida).toEqual({ version: 3, pasoX: 0.5, pasoY: 0.5, supuestos: ["Dato nuevo sin valor en la versión 2: se deja como supuesto."] });
    expect(entrada).toEqual({ version: 1, paso: 0.5 });
  });

  it("si falta un paso, lo dice", () => {
    expect(() => migrarEscenario({ version: 1 }, 1, 2)).toThrow(/no hay un paso de migración de la versión 1 a la 2/);
    expect(() => migrarEscenario({ version: 3 }, 3, 2)).toThrow(/versiones no válidas/);
  });
});
