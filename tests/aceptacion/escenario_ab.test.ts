// Aceptación de la Etapa 5A: un escenario guardado se abre y reproduce sus cifras A/B con el
// motor, sin IA, y las mismas cifras salen después de guardar y volver a abrir.
// GEOMETRÍAS DE PRUEBA INVENTADAS: no describen ninguna instalación real.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { escribirEscenario, leerEscenario, type Escenario } from "../../compartido/core/escenario.ts";
import { alinearEscenario, fuentesRetardo, receptoresRetardo, reproducirRetardoAB } from "../../compartido/core/escenario_motor.ts";
import { compararAntesDespues } from "../../compartido/core/retardo.ts";

const TOL = 1e-12; // s, la del caso 10–13
const abrir = (ruta: string): Escenario => {
  const l = leerEscenario(readFileSync(new URL(ruta, import.meta.url), "utf8"));
  expect(l.errores).toEqual([]);
  return l.escenario!;
};
const reabrir = (e: Escenario): Escenario => leerEscenario(escribirEscenario(e)).escenario!;

describe("Aceptación 5A: retardos 10 m frente a 13,43 m desde el archivo", () => {
  const e = abrir("../../escenarios/10m-frente-a-13-43m.msound.json");

  it("reproduce las cifras guardadas: +10 ms en la caja A; R1 de 10 ms a 0; R2 de 0 a 10 ms y B primero", () => {
    const r = reproducirRetardoAB(e);
    const [r1, r2] = r.filas;
    expect(r.ajustes.find(a => a.fuenteId === "caja-a")!.anadido).toBeCloseTo(0.01, 12);
    expect(r.ajustes.find(a => a.fuenteId === "caja-b")!.anadido).toBe(0);
    expect(Math.abs(r1.antes.separacion - 0.01)).toBeLessThan(TOL);
    expect(r1.despues!.separacion).toBeLessThan(TOL);
    expect(r1.empateDespues).toBe(true);
    expect(r2.antes.separacion).toBeLessThan(TOL);
    expect(Math.abs(r2.despues!.separacion - 0.01)).toBeLessThan(TOL);
    expect(r2.despues!.primera).toBe("caja-b");
    expect(r.nombres["caja-b"]).toBe("Caja B");
    expect(r.procedencia.supuestos.join(" ")).toMatch(/Sin referencia temporal común medida/);
  });

  it("guardar y volver a abrir da exactamente las mismas cifras (y no vuelve a sumar el ajuste)", () => {
    const antes = reproducirRetardoAB(e), despues = reproducirRetardoAB(reabrir(reabrir(e)));
    expect(despues.filas).toEqual(antes.filas);
    expect(despues.ajustes).toEqual(antes.ajustes);
  });

  it("alinear A en R1 con el motor regenera la B guardada", () => {
    const sinB: Escenario = { ...e, variantes: { A: e.variantes.A } };
    const propuesto = alinearEscenario(sinB, "r1");
    propuesto.variantes.B!.fuentes.forEach((f, k) => {
      const guardada = e.variantes.B!.fuentes[k];
      expect(f.id).toBe(guardada.id);
      expect(Math.abs((f as { retardo: number }).retardo - (guardada as { retardo: number }).retardo)).toBeLessThan(TOL);
    });
    expect(propuesto.analisis.consulta).toEqual({ accion: "alinear_en", receptorId: "r1", origen: "menu" });
    expect(propuesto.variantes.B!.nombre).toBe("Alineada en R1");
    expect(sinB.variantes.B).toBeUndefined(); // el original no cambia
  });

  it("da lo mismo que el motor de retardos directamente (caso de la Etapa 1)", () => {
    const directo = compararAntesDespues(fuentesRetardo(e.variantes.A), receptoresRetardo(e), "r1", 343);
    const r = reproducirRetardoAB(e);
    directo.receptores.forEach((d, i) => {
      expect(r.filas[i].antes).toEqual(d.antes);
      d.despues.llegadas.forEach((l, k) => expect(Math.abs(r.filas[i].despues!.llegadas[k].tiempo - l.tiempo)).toBeLessThan(TOL));
    });
  });

  it("frente, centro y fondo: alinear en el centro (caso del plan de la Etapa 5B)", () => {
    const e3: Escenario = {
      ...e, id: "frente-centro-fondo", nombre: "Frente, centro y fondo",
      receptores: [
        { id: "frente", nombre: "Frente", posicion: { x: 0, y: 5, z: 1.2 } },
        { id: "centro", nombre: "Centro", posicion: { x: 0, y: 15, z: 1.2 } },
        { id: "fondo", nombre: "Fondo", posicion: { x: 0, y: 25, z: 1.2 } },
      ],
      analisis: { tipo: "retardo" },
      variantes: { A: { nombre: "Base", fuentes: [
        { id: "caja-a", nombre: "Principal", tipo: "puntual", posicion: { x: 0, y: 0, z: 2 }, retardo: 0 },
        { id: "caja-b", nombre: "Refuerzo", tipo: "puntual", posicion: { x: 0, y: 10, z: 2 }, retardo: 0 },
      ] } },
    };
    const r = reproducirRetardoAB(alinearEscenario(e3, "centro"));
    const [frente, centro, fondo] = r.filas;
    expect(r.ajustes.find(a => a.fuenteId === "caja-b")!.anadido! * 1000).toBeCloseTo(29.031, 3);
    expect(centro.empateDespues).toBe(true);
    expect(frente.despues!.separacion * 1000).toBeCloseTo(29.031, 3);
    expect(frente.despues!.primera).toBe("caja-a");
    expect(fondo.despues!.separacion * 1000).toBeCloseTo(0.098, 3);
    expect(fondo.despues!.primera).toBe("caja-b");
  });
});
