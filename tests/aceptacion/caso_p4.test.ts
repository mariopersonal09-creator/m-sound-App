// Aceptación P4 (briefing): «Las cifras de una comparación A/B se reproducen sin IA.»
// El asistente de la versión base no usa IA. Estas pruebas fijan las cifras de dos casos
// con geometría INVENTADA. Se amplían en los días 32 y 33 (texto y verificación).
import { describe, expect, it } from "vitest";
import { analizar } from "../../compartido/core/asistente_analisis.ts";
import { ejecutarOrden } from "../../compartido/core/asistente_ejecutor.ts";
import { interpretar } from "../../compartido/core/asistente_interprete.ts";
import { explicar } from "../../compartido/core/asistente_redactor.ts";
import { verificarPropuesta } from "../../compartido/core/asistente_verificacion.ts";
import { escribirEscenario, leerEscenario } from "../../compartido/core/escenario.ts";
import { caso1013, frenteCentroFondo } from "../unit/ayudas_escenario.ts";

const TOL = 1e-12;

describe("Aceptación P4: cifras del asistente", () => {
  it("10 m frente a 13,43 m, alinear en R1: la caja A recibe +10 ms; R1 de 10 a 0 ms; R2 de 0 a 10 ms y B primero", () => {
    const { respuesta } = ejecutarOrden(caso1013(), { accion: "alinear_en", receptorId: "r1", origen: "menu" });
    expect(respuesta.recibenRetardo).toEqual(["caja-a"]);
    expect(Math.abs(respuesta.ajustes[0].anadido - 0.01)).toBeLessThan(TOL);
    const [r1, r2] = respuesta.filas;
    expect(Math.abs(r1.separacionAntes - 0.01)).toBeLessThan(TOL);
    expect(r1.separacionDespues).toBeLessThan(TOL);
    expect(r1.primeraDespues).toBeNull();
    expect(r2.separacionAntes).toBeLessThan(TOL);
    expect(Math.abs(r2.separacionDespues - 0.01)).toBeLessThan(TOL);
    expect(r2.primeraDespues).toBe("caja-b");
  });

  it("frente, centro y fondo, alinear en el centro: el refuerzo recibe 29,031 ms", () => {
    const { respuesta } = ejecutarOrden(frenteCentroFondo(), { accion: "alinear_en", receptorId: "centro", destacar: ["frente", "fondo"], origen: "menu" });
    const [frente, centro, fondo] = respuesta.filas;
    expect(respuesta.recibenRetardo).toEqual(["refuerzo"]);
    expect(respuesta.ajustes[1].anadido * 1000).toBeCloseTo(29.031, 3);
    expect(frente.separacionAntes).toBeLessThan(TOL);
    expect(frente.separacionDespues * 1000).toBeCloseTo(29.031, 3);
    expect(frente.primeraDespues).toBe("principal");
    expect(centro.separacionAntes * 1000).toBeCloseTo(29.031, 3);
    expect(centro.primeraDespues).toBeNull();
    expect(fondo.separacionAntes * 1000).toBeCloseTo(29.130, 3);
    expect(fondo.separacionDespues * 1000).toBeCloseTo(0.098, 3);
    expect(fondo.primeraDespues).toBe("refuerzo");
  });
});

describe("Aceptación P4: reproducir sin IA", () => {
  const PREGUNTA = "¿Qué pasa al frente y al fondo si alineo las cajas en el centro?";

  it("la orden escrita y la del menú dan la MISMA tabla, el mismo análisis y el mismo texto", () => {
    const e = frenteCentroFondo();
    const i = interpretar(PREGUNTA, e.receptores);
    expect(i.tipo).toBe("orden");
    const desdeTexto = (i as { orden: Parameters<typeof ejecutarOrden>[1] }).orden;
    const desdeMenu = { accion: "alinear_en" as const, receptorId: "centro", destacar: ["frente", "fondo"], origen: "menu" as const };
    const a = ejecutarOrden(e, desdeTexto).respuesta, b = ejecutarOrden(e, desdeMenu).respuesta;
    expect(JSON.stringify(a.filas)).toBe(JSON.stringify(b.filas));
    expect(JSON.stringify(a.ajustes)).toBe(JSON.stringify(b.ajustes));
    expect(explicar(a, analizar(e, desdeTexto))).toEqual(explicar(b, analizar(e, desdeMenu)));
  });

  it("aceptar, guardar, reabrir y verificar: coincide, y reabrir no vuelve a sumar el ajuste", () => {
    const { escenario } = ejecutarOrden(frenteCentroFondo(), { accion: "alinear_en", receptorId: "centro", origen: "texto", texto: PREGUNTA });
    const reabierto = leerEscenario(escribirEscenario(escenario)).escenario!;
    expect(reabierto.analisis.consulta).toEqual({ accion: "alinear_en", receptorId: "centro", origen: "texto", texto: PREGUNTA });
    expect(verificarPropuesta(reabierto).estado).toBe("coincide");
    const otraVez = ejecutarOrden(reabierto, { accion: "alinear_en", receptorId: "centro", origen: "menu" }).respuesta;
    expect(otraVez.ajustes.find(x => x.fuenteId === "refuerzo")!.total * 1000).toBeCloseTo(29.031, 3);
  });

  it("el ejemplo del caso 10–13 guardado en escenarios/ se verifica sin IA", () => {
    expect(verificarPropuesta(caso1013()).estado).toBe("coincide");
  });
});
