// Días 42 y 43: latencia propia medida y su uso en el escenario y el motor (datos SIMULADOS).
import { describe, expect, it } from "vitest";
import { escribirEscenario, leerEscenario, validarEscenario, type FuentePuntualEscenario } from "../../compartido/core/escenario.ts";
import { alinearEscenario, reproducirRetardoAB } from "../../compartido/core/escenario_motor.ts";
import { aplicarLatencias, estimarLatencias } from "../../compartido/core/latencia_medida.ts";
import { compararLlegadas, type Medicion, type Toma } from "../../compartido/core/medicion.ts";
import { caso1013 } from "./ayudas_escenario.ts";

const C = 343;
const geo = { "caja-a": { r1: 10, r2: 11.715 }, "caja-b": { r1: 13.43, r2: 11.715 } } as const;
const toma = (id: string, receptorId: "r1" | "r2", caja: "caja-a" | "caja-b", latencia: number): Toma => ({
  id, punto: { nombre: receptorId.toUpperCase(), receptorId }, cajasActivas: [caja], archivoWav: `${id}.wav`,
  conLazo: true, latenciaLazo: 0.006, llegada: geo[caja][receptorId] / C + latencia, avisos: [], fecha: "2026-12-01T10:00:00-05:00",
});
const sesion = (tomas: Toma[]): Medicion => ({
  formato: "msound-medicion", version: 1, id: "piloto", nombre: "Piloto (simulada)", fecha: "2026-12-01",
  condiciones: {},
  captura: { rate: 48000, duracionBarrido: 2, nivelBarridoDbfs: -30, espera: 0.35, banda: { low: 80, high: 16000 }, umbralLlegada: 0.2, canalMicrofono: 0, canalLazo: 1 },
  tomas,
});
// Caja A: 2 ms de DSP; caja B: 3 ms. Dos puntos cada una, con 0,02 ms de diferencia entre tomas.
const tomasBuenas = [
  toma("a1", "r1", "caja-a", 0.00199), toma("a2", "r2", "caja-a", 0.00201),
  toma("b1", "r1", "caja-b", 0.00299), toma("b2", "r2", "caja-b", 0.00301),
];

describe("estimar la latencia propia (día 42)", () => {
  it("promedio, dispersión, número de tomas y puntos por caja", () => {
    const est = estimarLatencias(sesion(tomasBuenas), caso1013());
    const [a, b] = est.porCaja;
    expect(a.cajaId).toBe("caja-a");
    expect(a.latencia).toBeCloseTo(0.002, 12);
    expect(a.incertidumbre!).toBeCloseTo(Math.SQRT2 * 0.00001, 12);
    expect(a.n).toBe(2);
    expect(a.puntos).toEqual(["r1", "r2"]);
    expect(a.avisos).toEqual([]);
    expect(b.latencia).toBeCloseTo(0.003, 12);
  });

  it("avisos: una sola toma, dispersión de más de 0,1 ms y latencia negativa", () => {
    const una = estimarLatencias(sesion([toma("a1", "r1", "caja-a", 0.002)]), caso1013()).porCaja[0];
    expect(una.incertidumbre).toBeNull();
    expect(una.avisos[0]).toMatch(/Una sola toma/);
    const dispersa = estimarLatencias(sesion([toma("a1", "r1", "caja-a", 0.002), toma("a2", "r2", "caja-a", 0.0024)]), caso1013()).porCaja[0];
    expect(dispersa.avisos[0]).toMatch(/pasa de 0,1 ms/);
    const negativa = estimarLatencias(sesion([toma("a1", "r1", "caja-a", -0.0005), toma("a2", "r2", "caja-a", -0.0005)]), caso1013()).porCaja[0];
    expect(negativa.avisos).toContain("La latencia sale negativa, algo imposible: casi siempre son posiciones mal medidas.");
  });
});

describe("latencia propia en el escenario y el motor (día 43)", () => {
  const e = aplicarLatencias(caso1013(), estimarLatencias(sesion(tomasBuenas), caso1013()), "Piloto");
  const caja = (id: string) => e.variantes.A.fuentes.find(f => f.id === id) as FuentePuntualEscenario;

  it("queda en el escenario como medida, con su incertidumbre, y sobrevive a guardar y abrir", () => {
    expect(caja("caja-a").latenciaPropia).toBeCloseTo(0.002, 12);
    expect(caja("caja-a").origenLatencia).toBe("medicion");
    expect(caja("caja-b").incertidumbreLatencia).toBeGreaterThan(0);
    expect(caja("caja-a").retardo).toBe(0); // el retardo del DSP no cambia
    expect(e.procedencia.referenciaTemporalComun).toBe(true);
    expect(e.procedencia.supuestos.at(-1)).toMatch(/^Latencia propia medida en la sesión «Piloto»: caja-a 2,000 ms/);
    expect(leerEscenario(escribirEscenario(e)).escenario).toEqual(e);
  });

  it("el motor suma la latencia a la llegada, pero el retardo propuesto es solo lo del DSP", () => {
    // La caja B tarda 1 ms más: para igualar en R1 hay que dar a la caja A 10 + 1 = 11 ms.
    const b = alinearEscenario(e, "r1");
    const retardoA = (b.variantes.B!.fuentes[0] as FuentePuntualEscenario).retardo;
    expect(retardoA * 1000).toBeCloseTo(11, 9);
    expect((b.variantes.B!.fuentes[1] as FuentePuntualEscenario).retardo).toBeCloseTo(0, 12);
    const r = reproducirRetardoAB(b);
    expect(r.filas[0].despues!.separacion).toBeLessThan(1e-12);
    expect(r.ajustes[0].anadido! * 1000).toBeCloseTo(11, 9);
    expect(r.procedencia.supuestos.join(" ")).toMatch(/Latencia propia sumada a la llegada: Caja A 2,000 ms \(medida\)/);
  });

  it("la comparación usa la latencia del escenario en el error, pero la latencia aparente sigue siendo geométrica", () => {
    const m = sesion(tomasBuenas.filter(x => x.punto.receptorId === "r1"));
    const antes = compararLlegadas(m, caso1013()).diferencias[0];
    expect(antes.error * 1000).toBeCloseTo(1, 1); // la caja B tarda 1 ms más y el modelo no lo sabía
    const despues = compararLlegadas(m, e);
    expect(despues.diferencias[0].error * 1000).toBeCloseTo(0, 1);
    expect(despues.llegadas[0].latenciaAparente * 1000).toBeCloseTo(2, 1); // volver a estimar no da 0
  });

  it("rechaza latencias negativas al llevarlas al escenario", () => {
    const est = estimarLatencias(sesion([toma("a1", "r1", "caja-a", -0.001)]), caso1013());
    expect(() => aplicarLatencias(caso1013(), est, "x")).toThrow(/negativo\. Revisa las posiciones/);
    expect(() => aplicarLatencias(caso1013(), { porCaja: [], omitidas: [] }, "x")).toThrow(/ninguna caja/);
  });

  it("valida los campos nuevos", () => {
    const malo = structuredClone(e);
    (malo.variantes.A.fuentes[0] as FuentePuntualEscenario).latenciaPropia = -0.001;
    expect(validarEscenario(malo)).toContain("variantes.A.fuentes[0].latenciaPropia: no puede ser negativo.");
    const sinValor = structuredClone(caso1013());
    (sinValor.variantes.A.fuentes[0] as FuentePuntualEscenario).origenLatencia = "medicion";
    expect(validarEscenario(sinValor)).toContain("variantes.A.fuentes[0].latenciaPropia: falta: el origen o la incertidumbre de la latencia necesitan su valor.");
    const llegadas = structuredClone(caso1013());
    llegadas.analisis.consulta = { accion: "alinear_en", receptorId: "r1", origen: "menu", llegadasMedidas: { "caja-z": 0.03 } };
    expect(validarEscenario(llegadas)).toContain("analisis.consulta.llegadasMedidas.caja-z: no existe la caja «caja-z» en la variante A.");
  });
});
