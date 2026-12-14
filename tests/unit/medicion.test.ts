// Día 38: sesión de medición y comparación con el escenario (datos SIMULADOS).
import { describe, expect, it } from "vitest";
import { procesarToma } from "../../compartido/core/captura.ts";
import { compararLlegadas, compararTomaPorBandas, escribirMedicion, leerMedicion, validarMedicion, type Medicion, type Toma } from "../../compartido/core/medicion.ts";
import { BANDA, capturaSimulada, LEAD, RATE, SWEEP } from "./ayudas_captura.ts";
import { caso1013 } from "./ayudas_escenario.ts";
import { repetibilidad } from "../../compartido/core/medicion.ts";

const toma = (id: string, receptorId: string, caja: string, llegada: number, extra: Partial<Toma> = {}): Toma => ({
  id, punto: { nombre: receptorId.toUpperCase(), receptorId }, cajasActivas: [caja], archivoWav: `${id}.wav`,
  conLazo: true, latenciaLazo: 0.004, llegada, avisos: [], fecha: "2026-12-01T10:00:00-05:00", ...extra,
});
const sesion = (tomas: Toma[]): Medicion => ({
  formato: "msound-medicion", version: 1, id: "ensayo-1", nombre: "Ensayo de prueba (simulado)", fecha: "2026-12-01",
  escenarioId: "caso-10-13", condiciones: { temperaturaC: 20, preset: "FALTA" },
  captura: { rate: 48000, duracionBarrido: 2, nivelBarridoDbfs: -30, espera: 0.35, banda: { low: 80, high: 16000 }, umbralLlegada: 0.2, canalMicrofono: 0, canalLazo: 1 },
  tomas,
});
const DSP = 0.0025; // latencia propia simulada, igual en las dos cajas

describe("sesión de medición", () => {
  it("separa receptores y descarta simulaciones, recorte y tomas sin referencia en campo", () => {
    const r = repetibilidad([
      ...[0.03, 0.03002, 0.03001].map((t, i) => toma(String(i), "r1", "a", t)),
      toma("b", "r2", "a", 0.05),
      toma("c", "r1", "a", 0.02, { archivoWav: "simulada-c.wav" }),
      toma("d", "r1", "a", 0.04, { avisos: ["Recorte"] }),
      toma("e", "r1", "a", 0.01, { conLazo: false, latenciaLazo: null }),
    ]);
    expect(r.excluidas).toEqual(["c", "d", "e"]);
    expect(r.filas[0].rango).toBeCloseTo(0.00002, 10);
    expect(r.filas[0].faltan).toBe(0);
    expect(r.filas[1]).toMatchObject({ faltan: 2, rango: null });
  });
  it("escribir y leer da lo mismo; los errores salen con su ruta", () => {
    const m = sesion([toma("t1", "r1", "caja-a", 0.03)]);
    expect(leerMedicion(escribirMedicion(m)).medicion).toEqual(m);
    expect(validarMedicion({ ...m, captura: { ...m.captura, canalLazo: 0 } })).toContain("captura.canalLazo: no puede ser el mismo canal que el micrófono.");
    expect(validarMedicion({ ...m, tomas: [m.tomas[0], m.tomas[0]] })).toContain("tomas[1].id: «t1» está repetido.");
    expect(validarMedicion({ ...m, captura: { ...m.captura, nivelBarridoDbfs: 3 } })).toContain("captura.nivelBarridoDbfs: debe ser un número ≤ 0 dBFS.");
    expect(leerMedicion("{x").errores).toEqual(["(archivo): no es JSON válido."]);
  });
});

describe("comparar llegadas con el escenario (caso 10–13)", () => {
  const e = caso1013();
  const tA = 10 / 343 + DSP, tB = 13.43 / 343 + DSP;

  it("misma latencia propia en las dos cajas: Δt medido = Δt predicho (10 ms) y error 0", () => {
    const r = compararLlegadas(sesion([toma("a", "r1", "caja-a", tA), toma("b", "r1", "caja-b", tB)]), e);
    expect(r.llegadas.map(x => x.latenciaAparente)).toEqual([expect.closeTo(DSP, 12), expect.closeTo(DSP, 12)]);
    expect(r.diferencias).toHaveLength(1);
    const d = r.diferencias[0];
    expect([d.cajaA, d.cajaB]).toEqual(["caja-a", "caja-b"]);
    expect(d.medida * 1000).toBeCloseTo(10, 9);
    expect(d.error).toBeCloseTo(0, 12);
    expect(d.superaUmbral).toBe(false);
  });

  it("si la caja B tiene 0,8 ms más de latencia, el error es +0,8 ms y pasa del umbral", () => {
    const r = compararLlegadas(sesion([toma("a", "r1", "caja-a", tA), toma("b", "r1", "caja-b", tB + 0.0008)]), e);
    expect(r.diferencias[0].error * 1000).toBeCloseTo(0.8, 9);
    expect(r.diferencias[0].superaUmbral).toBe(true);
  });

  it("omite, diciendo por qué, lo que no se puede comparar", () => {
    const r = compararLlegadas(sesion([
      toma("sin-lazo", "r1", "caja-a", tA, { conLazo: false, latenciaLazo: null }),
      toma("dos", "r1", "caja-a", tA, { cajasActivas: ["caja-a", "caja-b"] }),
      toma("suelto", "x", "caja-a", tA, { punto: { nombre: "Suelto" } }),
      toma("otra", "r1", "caja-z", tA),
    ]), e);
    expect(r.llegadas).toEqual([]);
    expect(r.omitidas.map(o => o.motivo)).toEqual([
      "Sin lazo de referencia: los tiempos incluyen latencias desconocidas.",
      "Suenan varias cajas: sirve para la comparación por bandas, no para llegadas.",
      "El punto no está unido a un receptor del escenario.",
      "La caja «caja-z» no está en la variante A.",
    ]);
  });

  it("de la captura simulada a la comparación: 3,43 m medidos con lazo dan la llegada del motor", () => {
    // Caja A a 3,43 m del micrófono (10 ms), interfaz con 300 muestras de latencia.
    const tProc = procesarToma(capturaSimulada([[300 + 480, 0.3]]), capturaSimulada([[300, 0.5]], 1e-5, 7), { rate: RATE, barrido: SWEEP, espera: LEAD, banda: BANDA });
    const e2 = caso1013();
    e2.receptores[0].posicion = { x: -10 + 3.43, y: 0, z: 0 };
    const r = compararLlegadas(sesion([toma("real", "r1", "caja-a", tProc.llegada)]), e2);
    expect(r.llegadas[0].latenciaAparente).toBeCloseTo(0, 9);
  });

  it("la comparación por bandas necesita un escenario con datos acústicos", () => {
    expect(() => compararTomaPorBandas(sesion([toma("a", "r1", "caja-a", tA)]), e, "a", new Float64Array(4800), 48000))
      .toThrow(/datos acústicos/);
  });
});
