// Día 30: el ejecutor del asistente arma la tabla con el motor de retardos.
import { describe, expect, it } from "vitest";
import { ejecutarOrden } from "../../compartido/core/asistente_ejecutor.ts";
import type { Escenario, FuentePuntualEscenario } from "../../compartido/core/escenario.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";
import { caso1013, frenteCentroFondo } from "./ayudas_escenario.ts";

const menu = (receptorId: string, destacar?: string[]) => ({ accion: "alinear_en" as const, receptorId, origen: "menu" as const, ...(destacar ? { destacar } : {}) });

describe("ejecutor del asistente", () => {
  it("no cambia el escenario de entrada", () => {
    const e = frenteCentroFondo(), copia = structuredClone(e);
    ejecutarOrden(e, menu("centro"));
    expect(e).toEqual(copia);
  });

  it("receptor ya alineado: ninguna caja recibe retardo", () => {
    const e = caso1013();
    const { respuesta } = ejecutarOrden(e, menu("r2")); // R2 equidista de las dos cajas
    expect(respuesta.recibenRetardo).toEqual([]);
    expect(respuesta.ajustes.every(a => a.anadido === 0)).toBe(true);
    expect(respuesta.filas[1].primeraDespues).toBeNull();
  });

  it("alinea desde A aunque el escenario ya traiga una B (no suma dos veces)", () => {
    const e = caso1013(); // trae B con +10 ms en la caja A
    const { respuesta } = ejecutarOrden(e, menu("r1"));
    expect(respuesta.ajustes.find(a => a.fuenteId === "caja-a")!.total).toBeCloseTo(0.01, 12);
  });

  it("con retardo inicial: el añadido y el total se informan por separado", () => {
    const e = frenteCentroFondo([0.002, 0]);
    const { respuesta } = ejecutarOrden(e, menu("centro"));
    const refuerzo = respuesta.ajustes.find(a => a.fuenteId === "refuerzo")!;
    const principal = respuesta.ajustes.find(a => a.fuenteId === "principal")!;
    expect(principal.inicial).toBe(0.002);
    expect(principal.anadido).toBe(0);
    expect(refuerzo.total * 1000).toBeCloseTo(29.031 + 2, 3);
    expect(respuesta.retardoComun).toBe(0.002); // las dos tienen al menos 2 ms: se informa, no se quita
  });

  it("tres cajas: varias reciben retardo y todas llegan a la vez al objetivo", () => {
    const e = frenteCentroFondo();
    (e.variantes.A.fuentes as FuentePuntualEscenario[]).push({ id: "lejana", nombre: "Lejana", tipo: "puntual", posicion: { x: 0, y: -5, z: 2 }, retardo: 0 });
    const { respuesta } = ejecutarOrden(e, menu("centro"));
    expect(respuesta.recibenRetardo.sort()).toEqual(["principal", "refuerzo"]);
    const centro = respuesta.filas.find(f => f.receptorId === "centro")!;
    expect(centro.separacionDespues).toBeLessThan(1e-12);
    expect(centro.objetivo).toBe(true);
  });

  it("marca las separaciones de más de 0,5 ms y los receptores destacados", () => {
    const { respuesta } = ejecutarOrden(frenteCentroFondo(), menu("centro", ["frente", "fondo"]));
    const [frente, centro, fondo] = respuesta.filas;
    expect([frente.destacado, centro.destacado, fondo.destacado]).toEqual([true, false, true]);
    expect(frente.superaUmbralDespues).toBe(true);   // 29 ms
    expect(fondo.superaUmbralDespues).toBe(false);   // 0,098 ms
    expect(fondo.cambio * 1000).toBeCloseTo(0.098 - 29.130, 2); // resta de dos cifras redondeadas a 3 decimales
  });

  it("comparar A y B evalúa la B guardada tal cual", () => {
    const { respuesta } = ejecutarOrden(caso1013(), { accion: "evaluar_ab", origen: "menu" });
    expect(respuesta.ajustes.find(a => a.fuenteId === "caja-a")!.anadido).toBeCloseTo(0.01, 12);
    expect(() => ejecutarOrden(frenteCentroFondo(), { accion: "evaluar_ab", origen: "menu" })).toThrow(/necesita una variante B/);
  });

  it("rechaza órdenes sin sentido", () => {
    const e = caso1013();
    expect(() => ejecutarOrden(e, menu("r9"))).toThrow(/no existe el receptor «r9»/);
    expect(() => ejecutarOrden(e, { accion: "alinear_en", origen: "menu" })).toThrow(/falta el receptor/);
    expect(() => ejecutarOrden(e, menu("r1", ["zz"]))).toThrow(ErrorDeEntrada);
    const otro = { ...e, analisis: { ...e.analisis, tipo: "interferencia" } } as unknown as Escenario;
    expect(() => ejecutarOrden(otro, menu("r1"))).toThrow();
  });
});
