import { afterEach, describe, expect, it } from "vitest";
import { doc, etiquetaDocumento, nombreEnListaDeCanales, pantalla, tipoDeSalida, tiposEnIngles, traducirNombre, usarIdioma } from "../../frontend/stage-plot-idioma.ts";
import { elementoBackline, listasBackline } from "../../frontend/stage-plot-backline.ts";
import { rotuloDeEquipoEnPlanta } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, gruposEquipo, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";

afterEach(() => usarIdioma("es"));

describe("idioma del documento", () => {
  it.each(["Bajo", "", " Yamaha TRBX304 "])("identifica el bajo con la etiqueta %j en la lista de canales", etiqueta => {
    const bajo = { ...elementoNuevo("bajo", 1, 1), etiqueta, modeloComercial: "Yamaha TRBX304" };
    expect(nombreEnListaDeCanales(bajo, "es")).toBe("Bajo · Yamaha TRBX304");
    expect(nombreEnListaDeCanales(bajo, "en")).toBe("Bass · Yamaha TRBX304");
  });

  it("conserva el nombre del músico y recupera el modelo de un rider anterior", () => {
    const voz = { ...elementoNuevo("voz", 1, 1), etiqueta: "Voz principal", referencia: "pipe/Shure SM58" };
    expect(nombreEnListaDeCanales(voz, "en")).toBe("Voz principal · Shure SM58");
    expect(nombreEnListaDeCanales(elementoNuevo("teclado", 1, 1), "es")).toBe("Teclado");
    const cortinilla = elementoBackline("elder", listasBackline.elder.equipos.find(e => e.tipo === "cortinilla")!, 1, 1);
    expect(rotuloDeEquipoEnPlanta(cortinilla).nombre).toBe("Cortinilla con base");
    expect(nombreEnListaDeCanales(cortinilla, "en")).toBe("Bar chimes with stand");
  });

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

  it("el documento impreso no dice «con músico», en ningún idioma", () => {
    for (const idioma of ["es", "en"] as const) {
      usarIdioma(idioma);
      for (const tipo of ["bateria", "acordeon", "trompeta", "teclado"] as const) {
        const e = { ...elementoNuevo(tipo, 1, 1), musico: {} };
        expect(etiquetaDocumento(e)).toBe(etiquetaDocumento({ ...e, musico: undefined }));
        expect(etiquetaDocumento(e)).not.toMatch(/músico|musician/i);
      }
    }
    usarIdioma("es");
  });
});
