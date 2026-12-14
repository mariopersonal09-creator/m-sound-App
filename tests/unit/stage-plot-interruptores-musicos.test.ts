import { describe, expect, it } from "vitest";
import { equipo, limitesMontaje, montajeMusico, proyeccionesDelMontaje } from "../../frontend/stage-plot-equipo.ts";
import { etiquetaDocumento } from "../../frontend/stage-plot-idioma.ts";
import { elementoNuevo, leerPlano, musicoVisible, planoNuevo, tieneMusico } from "../../frontend/stage-plot-modelo.ts";
import { limitesDeHuella } from "../../frontend/stage-plot-seleccion.ts";

const saxofonista = () => ({ ...elementoNuevo("saxofonista", 2, 1), etiqueta: "Noysiman", saxo: "alto" as const,
  entradas: [{ canal: 1, senal: "Saxofón" }] });

describe("Interruptores de músicos", () => {
  it.each([undefined, true, false])("conserva el ajuste general %s y la preferencia individual al guardar", mostrarMusicos => {
    const plano = { ...planoNuevo(), mostrarMusicos,
      elementos: [saxofonista(), { ...elementoNuevo("congas", 2, 2), musico: { visible: false, postura: "sentado" as const, estatura: 1.83 } }] };
    const reabierto = leerPlano(JSON.stringify(plano));
    if (mostrarMusicos === undefined) expect(reabierto).not.toHaveProperty("mostrarMusicos");
    else expect(reabierto.mostrarMusicos).toBe(mostrarMusicos);
    expect(reabierto.elementos).toEqual(plano.elementos);
    expect(musicoVisible(reabierto.elementos[0], reabierto.mostrarMusicos)).toBe(mostrarMusicos !== false);
    expect(musicoVisible(reabierto.elementos[1], reabierto.mostrarMusicos)).toBe(false);
  });

  it("rechaza estados no booleanos en ambos niveles", () => {
    const plano = { ...planoNuevo(), elementos: [saxofonista()] };
    expect(() => leerPlano(JSON.stringify({ ...plano, mostrarMusicos: "no" }))).toThrow(/opción Músicos/);
    expect(() => leerPlano(JSON.stringify({ ...plano, elementos: [{ ...plano.elementos[0], musico: { visible: 0 } }] }))).toThrow(/interruptor del músico/);
  });

  it("restaura figuras y poses al volver a encender el general sin cambiar preferencias", () => {
    const congas = { ...elementoNuevo("congas", 2, 2), musico: { postura: "sentado" as const } };
    const saxo = { ...saxofonista(), musico: { visible: false } };
    const antes = equipo(congas);
    expect(tieneMusico(congas)).toBe(true);
    expect(montajeMusico(congas, false)).toBeUndefined();
    expect(proyeccionesDelMontaje(congas, false).every(p => !p.humano)).toBe(true);
    expect(limitesMontaje(congas, 0, false).max[1]).toBeLessThan(limitesMontaje(congas).max[1]);
    expect(equipo(congas, true)).toEqual(antes);
    expect(equipo(saxo, false)).toEqual(equipo(saxo, true));
    expect(congas.musico).toEqual({ postura: "sentado" });
    expect(tieneMusico(saxo)).toBe(false);
  });

  it("deja al saxofón en el paral sin cambiar rótulo, ancla ni canal", () => {
    const e = saxofonista(), original = structuredClone(e);
    const visible = limitesMontaje(e);
    const oculto = limitesMontaje(e, 0, false);
    expect(visible.max[2]).toBeCloseTo(1.75);
    expect(oculto.max[2]).toBeLessThan(1);
    expect(limitesDeHuella(e, "x", false)[1]).toBeLessThan(limitesDeHuella(e, "x", true)[1]);
    expect(etiquetaDocumento(e, false, false)).toBe("Noysiman · alto");
    expect(etiquetaDocumento(e)).toBe("Noysiman · alto · con músico");
    expect(proyeccionesDelMontaje(e, false).every(p => !p.humano)).toBe(true);
    expect(e).toEqual(original);
  });

  it("conserva la base de la guitarra y el mismo asiento vacío de batería", () => {
    const guitarra = elementoNuevo("guitarra", 1, 1);
    expect(equipo({ ...guitarra, musico: {} }, false)).toEqual(equipo(guitarra));
    const bateria = { ...elementoNuevo("bateria", 3, 3), musico: {} };
    const { instrumento, asiento } = montajeMusico(bateria)!;
    expect(equipo(bateria, false)).toEqual([...instrumento, ...asiento].map(p => ({
      ...p, vertices: p.vertices.map(([x,y,z]) => [x+bateria.x,y+bateria.y,z]),
    })));
    expect(proyeccionesDelMontaje(bateria, false).every(p => !p.humano)).toBe(true);
  });
});
