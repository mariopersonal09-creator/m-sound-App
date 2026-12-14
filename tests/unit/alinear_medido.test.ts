// Día 44: alinear con llegadas medidas y el asistente con latencias medidas (datos SIMULADOS).
import { describe, expect, it } from "vitest";
import { analizar } from "../../compartido/core/asistente_analisis.ts";
import { ejecutarOrden } from "../../compartido/core/asistente_ejecutor.ts";
import { explicar } from "../../compartido/core/asistente_redactor.ts";
import { verificarPropuesta } from "../../compartido/core/asistente_verificacion.ts";
import { ajustesDesdeLlegadas, llegadasMedidasEn } from "../../compartido/core/alinear_medido.ts";
import { escribirEscenario, leerEscenario, type FuentePuntualEscenario } from "../../compartido/core/escenario.ts";
import { aplicarLatencias, estimarLatencias } from "../../compartido/core/latencia_medida.ts";
import type { Medicion, Toma } from "../../compartido/core/medicion.ts";
import { caso1013 } from "./ayudas_escenario.ts";

const C = 343;
const toma = (id: string, receptorId: string, caja: string, llegada: number): Toma => ({
  id, punto: { nombre: receptorId, receptorId }, cajasActivas: [caja], archivoWav: `${id}.wav`,
  conLazo: true, latenciaLazo: 0.006, llegada, avisos: [], fecha: "2026-12-01T10:00:00-05:00",
});
const sesion = (tomas: Toma[]): Medicion => ({
  formato: "msound-medicion", version: 1, id: "s", nombre: "S (simulada)", fecha: "2026-12-01", condiciones: {},
  captura: { rate: 48000, duracionBarrido: 2, nivelBarridoDbfs: -30, espera: 0.35, banda: { low: 80, high: 16000 }, umbralLlegada: 0.2, canalMicrofono: 0, canalLazo: 1 },
  tomas,
});
// Caja A con 2 ms de DSP y caja B con 3 ms; medidas en R1 (10 m y 13,43 m).
const enR1 = [toma("a", "r1", "caja-a", 10 / C + 0.002), toma("b", "r1", "caja-b", 13.43 / C + 0.003)];
const alinearR1 = { accion: "alinear_en" as const, receptorId: "r1", origen: "menu" as const };

describe("llegadas medidas en un receptor", () => {
  it("completas: una por caja; incompletas: dice cuál falta", () => {
    const l = llegadasMedidasEn(sesion(enR1), caso1013(), "r1");
    expect(l.tipo).toBe("completas");
    expect(llegadasMedidasEn(sesion([enR1[0]]), caso1013(), "r1")).toEqual({ tipo: "incompletas", motivo: "En R1 faltan tomas con lazo de: Caja B." });
  });

  it("ajuste = máx(t) − t", () => {
    expect(ajustesDesdeLlegadas({ x: 0.03, y: 0.041 })).toEqual({ x: expect.closeTo(0.011, 15), y: 0 });
  });
});

describe("el asistente alinea con lo medido", () => {
  const l = llegadasMedidasEn(sesion(enR1), caso1013(), "r1");
  const llegadasMedidas = (l as { llegadas: Record<string, number> }).llegadas;

  it("sin latencias en el escenario: el ajuste medido (11 ms) difiere del geométrico (10 ms), y lo dice", () => {
    const { respuesta } = ejecutarOrden(caso1013(), { ...alinearR1, llegadasMedidas });
    expect(respuesta.base).toBe("medicion");
    expect(respuesta.ajustes[0].anadido * 1000).toBeCloseTo(11, 9);
    expect(respuesta.ajusteGeometrico!["caja-a"] * 1000).toBeCloseTo(10, 9);
    expect(respuesta.procedencia.origen).toBe("medicion");
    const texto = explicar(respuesta, analizar(caso1013(), { ...alinearR1, llegadasMedidas }));
    expect(texto[1]).toBe("Se usaron las llegadas medidas en R1. Con la geometría el ajuste de Caja A sería 1,000 ms menor.");
  });

  it("con las latencias medidas en el escenario, lo medido y la geometría coinciden", () => {
    const e = aplicarLatencias(caso1013(), estimarLatencias(sesion([...enR1, toma("a2", "r2", "caja-a", 11.715 / C + 0.002), toma("b2", "r2", "caja-b", 11.715 / C + 0.003)]), caso1013()), "S");
    const { respuesta } = ejecutarOrden(e, { ...alinearR1, llegadasMedidas });
    expect(respuesta.ajustes[0].anadido).toBeCloseTo(respuesta.ajusteGeometrico!["caja-a"], 12);
    expect(respuesta.filas[0].separacionDespues).toBeLessThan(1e-12);
    expect(explicar(respuesta, analizar(e, { ...alinearR1, llegadasMedidas }))[1]).toBe("Se usaron las llegadas medidas en R1; coinciden con la geometría.");
  });

  it("la propuesta guarda las llegadas medidas y se verifica sin IA y sin la sesión", () => {
    const { escenario } = ejecutarOrden(caso1013(), { ...alinearR1, llegadasMedidas });
    const reabierto = leerEscenario(escribirEscenario(escenario)).escenario!;
    expect(reabierto.analisis.consulta!.llegadasMedidas).toEqual(llegadasMedidas);
    expect(verificarPropuesta(reabierto).estado).toBe("coincide");
    (reabierto.variantes.B!.fuentes[0] as FuentePuntualEscenario).retardo = 0.01; // como si se usara la geometría
    expect(verificarPropuesta(reabierto).estado).toBe("no_coincide");
  });

  it("con latencias medidas, la sensibilidad a la latencia ya no dice «no se puede acotar»", () => {
    const tomas = [...enR1, toma("a2", "r2", "caja-a", 11.715 / C + 0.00202), toma("b2", "r2", "caja-b", 11.715 / C + 0.00298)];
    const e = aplicarLatencias(caso1013(), estimarLatencias(sesion(tomas), caso1013()), "S");
    const a = analizar(e, alinearR1);
    const lat = a.sensibilidad[2];
    expect(lat.supuesto).toBe("Latencia propia medida de cada caja");
    expect(lat.efectoAjuste!).toBeGreaterThan(0);
    expect(a.supuestos.map(s => s.texto)).not.toContain("Las cajas tienen la misma latencia propia (no está medida).");
    expect(a.mediciones[0].incertidumbre).not.toMatch(/Latencia/);
  });

  it("rechaza llegadas medidas incompletas o con cajas que no existen", () => {
    expect(() => ejecutarOrden(caso1013(), { ...alinearR1, llegadasMedidas: { "caja-a": 0.03 } })).toThrow(/faltan las llegadas medidas de: caja-b/);
    expect(() => ejecutarOrden(caso1013(), { ...alinearR1, llegadasMedidas: { ...llegadasMedidas, "caja-z": 0 } })).toThrow(/no existe la caja «caja-z»/);
  });
});
