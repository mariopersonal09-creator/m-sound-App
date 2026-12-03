import { afterEach, describe, expect, it } from "vitest";
import { doc, etiquetaDocumento, pantalla, tipoDeSalida, tiposEnIngles, traducirNombre, usarIdioma } from "../../app/stage-plot-idioma.ts";
import { elementoNuevo, gruposEquipo, tipos, type Tipo } from "../../app/stage-plot-modelo.ts";

afterEach(() => usarIdioma("es"));

describe("idioma del documento", () => {
  it("en español los textos del documento son los de siempre", () => {
    expect(doc("canales")).toBe("Lista de canales");
    expect(doc("frente")).toBe("FRENTE · PÚBLICO");
    expect(tipoDeSalida("cuna")).toBe("Cuña");
    expect(etiquetaDocumento(elementoNuevo("bateria", 1, 1))).toBe("Batería");
  });

  it("en inglés cambia el documento pero la pantalla sigue en español", () => {
    usarIdioma("en");
    expect(doc("canales")).toBe("Input list");
    expect(doc("izquierda")).toBe("AUDIENCE LEFT");
    expect(tipoDeSalida("cuna")).toBe("Wedge");
    expect(pantalla("canales")).toBe("Lista de canales");
  });

  it("traduce el nombre por defecto de cada tipo y de cada categoría", () => {
    usarIdioma("en");
    expect(etiquetaDocumento(elementoNuevo("bateria", 1, 1))).toBe("Drum kit");
    expect(traducirNombre(gruposEquipo.microfonia)).toBe("Microphones");
    expect(traducirNombre("Audio y monitoreo")).toBe("Audio and monitoring");
  });

  it("deja igual los nombres escritos a mano, las marcas y lo que no conoce", () => {
    usarIdioma("en");
    const voz = { ...elementoNuevo("voz", 1, 1), etiqueta: "Voz de Mario" };
    expect(etiquetaDocumento(voz)).toBe("Voz de Mario");
    expect(traducirNombre("Shure SM58")).toBe("Shure SM58");
  });

  it("no traduce cuando se pide el texto de pantalla", () => {
    usarIdioma("en");
    expect(traducirNombre("Batería", false)).toBe("Batería");
  });

  it("todos los tipos tienen nombre en inglés distinto de vacío", () => {
    for (const tipo of Object.keys(tipos) as Tipo[]) expect(tiposEnIngles[tipo].trim().length).toBeGreaterThan(2);
  });
});
