// Día 32: intérprete por reglas (sin IA) y redactor con plantillas.
import { describe, expect, it } from "vitest";
import { analizar } from "../../compartido/core/asistente_analisis.ts";
import { ejecutarOrden } from "../../compartido/core/asistente_ejecutor.ts";
import { interpretar, normalizar } from "../../compartido/core/asistente_interprete.ts";
import { explicar, hz, ms } from "../../compartido/core/asistente_redactor.ts";
import { caso1013, frenteCentroFondo } from "./ayudas_escenario.ts";

const receptores = frenteCentroFondo().receptores;
const PREGUNTA = "¿Qué pasa al frente y al fondo si alineo las cajas en el centro?";

describe("intérprete por reglas", () => {
  it("normaliza: minúsculas, sin tildes ni signos", () => {
    expect(normalizar("¿Qué PASA… al Fondo?")).toBe("que pasa al fondo");
  });

  it("la pregunta del briefing: alinear en el centro, destacando frente y fondo", () => {
    expect(interpretar(PREGUNTA, receptores)).toEqual({
      tipo: "orden",
      orden: { accion: "alinear_en", receptorId: "centro", destacar: ["frente", "fondo"], origen: "texto", texto: PREGUNTA },
    });
  });

  it("sin tildes ni mayúsculas, y con nombres como «R1»", () => {
    expect(interpretar("QUE PASA SI ALINEO EN EL CENTRO", receptores)).toMatchObject({ tipo: "orden", orden: { receptorId: "centro" } });
    expect(interpretar("alinear las cajas en r1", caso1013().receptores)).toMatchObject({ tipo: "orden", orden: { receptorId: "r1" } });
    expect(interpretar("iguala las llegadas en el fondo", receptores)).toMatchObject({ tipo: "orden", orden: { receptorId: "fondo" } });
  });

  it("comparar A y B", () => {
    expect(interpretar("Compara A y B en el fondo", receptores)).toEqual({
      tipo: "orden", orden: { accion: "evaluar_ab", destacar: ["fondo"], origen: "texto", texto: "Compara A y B en el fondo" },
    });
  });

  it("no adivina: receptor ambiguo, inexistente o frase fuera del conjunto", () => {
    const varios = interpretar("alinea en el frente o en el fondo", receptores);
    expect(varios).toMatchObject({ tipo: "menu" });
    expect((varios as { motivo: string }).motivo).toMatch(/varios receptores después: Frente, Fondo/);
    expect(interpretar("alinea en el centro del escenario", receptores)).toMatchObject({ tipo: "orden", orden: { receptorId: "centro" } });
    expect(interpretar("alinea en la consola", receptores)).toMatchObject({ tipo: "menu", motivo: expect.stringMatching(/no encontré en qué receptor/) });
    expect(interpretar("sube el volumen", receptores)).toMatchObject({ tipo: "menu", motivo: expect.stringMatching(/No reconozco la acción/) });
    expect(interpretar("   ", receptores)).toEqual({ tipo: "menu", motivo: "La pregunta está vacía." });
  });

  it("«centrado» no se confunde con «centro» (palabras completas)", () => {
    expect(interpretar("alinea lo centrado", receptores)).toMatchObject({ tipo: "menu" });
  });
});

describe("redactor con plantillas", () => {
  const e = frenteCentroFondo();
  const orden = { accion: "alinear_en" as const, receptorId: "centro", destacar: ["frente", "fondo"], origen: "menu" as const };
  const texto = () => explicar(ejecutarOrden(e, orden).respuesta, analizar(e, orden));

  it("formatos fijos con coma decimal", () => {
    expect(ms(0.029031)).toBe("29,031 ms");
    expect(hz(500)).toBe("500 Hz");
    expect(hz(5100)).toBe("5,1 kHz");
  });

  it("misma entrada, mismo texto", () => {
    expect(texto()).toEqual(texto());
  });

  it("explica la caja que recibe el retardo, lo que pasa en frente y fondo, el nulo y lo que no se puede acotar", () => {
    const t = texto();
    expect(t[0]).toBe("Para que las cajas lleguen a la vez a Centro, hay que añadir 29,031 ms a Refuerzo.");
    expect(t[1]).toBe("En Frente, la separación entre llegadas pasa de 0,000 ms a 29,031 ms; llega primero Principal. Pasa de 0,5 ms: conviene revisarlo.");
    expect(t[2]).toBe("En Fondo, la separación entre llegadas pasa de 29,130 ms a 0,098 ms; llega primero Refuerzo.");
    expect(t.some(p => p.startsWith("Nulo ideal en Fondo: cerca de 5,1 kHz."))).toBe(true);
    expect(t[t.length - 1]).toMatch(/^No se pueden acotar: latencia propia igual en todas las cajas y fase propia y polaridad\./);
  });

  it("si ya estaba alineado, lo dice", () => {
    const r = ejecutarOrden(caso1013(), { accion: "alinear_en", receptorId: "r2", origen: "menu" });
    expect(explicar(r.respuesta, analizar(caso1013(), { accion: "alinear_en", receptorId: "r2", origen: "menu" }))[0])
      .toBe("En R2 las cajas ya llegan a la vez: no hace falta añadir retardo.");
  });
});
