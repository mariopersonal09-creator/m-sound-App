import { afterEach, describe, expect, it } from "vitest";
import { cambiosDeCargue, cargueCsv, cotasDeMontaje, identificarGuia, listaDeCargue, pendientesDeGuia, reconocerVersion, revisionAnterior } from "../../frontend/stage-plot-guia.ts";
import { escalaDeElevacion, extension, nivelesDe } from "../../frontend/stage-plot-elevacion.ts";
import { usarIdioma } from "../../frontend/stage-plot-idioma.ts";
import { aplicarArreglo, arregloInicial, conCajas } from "../../frontend/stage-plot-line-array.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { crearVersion } from "../../frontend/stage-plot-versiones.ts";

function montaje(cajas: number): Plano {
  const plano = planoNuevo();
  plano.alturaEscenario = 0.5;
  for (const [etiqueta, x] of [["PA izq.", 1], ["PA der.", plano.ancho - 1]] as const) {
    const e = { ...elementoNuevo("lineArray", x, 1), id: etiqueta, etiqueta, z: 3, modeloComercial: "RCF HDL 6-A", arreglo: arregloInicial("volado", cajas) };
    plano.elementos.push(aplicarArreglo(e));
  }
  return plano;
}
const cajasDe = (plano: Plano) => listaDeCargue(plano).find(f => f.nombre === "RCF HDL 6-A");
afterEach(() => usarIdioma("es"));

describe("guía técnica y cargue", () => {
  it("al pasar de 12 a 10 cajas cambian el listado y las elevaciones, y la revisión anterior conserva las suyas", () => {
    const plano = montaje(6), primera = crearVersion(plano, "Doce");
    const alturas = nivelesDe(plano, "frente").map(n => n.altura);
    for (const e of plano.elementos) { e.arreglo = conCajas(e.arreglo!, 5); aplicarArreglo(e); }
    const segunda = crearVersion(plano, "Diez", "borrador", new Date(), [primera]);
    expect(cajasDe(plano)).toMatchObject({ cantidad: 10, detalle: expect.stringContaining("5 + 5") });
    expect(nivelesDe(plano, "frente").map(n => n.altura)).not.toEqual(alturas);
    const vieja = leerPlano(primera.contenido);
    expect(cajasDe(vieja)?.cantidad).toBe(12);
    expect(cambiosDeCargue(listaDeCargue(vieja), listaDeCargue(plano))).toEqual([{ nombre: "RCF HDL 6-A", antes: 12, ahora: 10 }]);
    expect(identificarGuia({ plano: vieja, version: primera })).toContain("Revisión 1");
    expect(identificarGuia({ plano, version: segunda })).toContain("Revisión 2");
    expect(revisionAnterior(segunda, [segunda, primera])).toBe(primera);
    expect(revisionAnterior(primera, [segunda, primera])).toBeUndefined();
  });

  it("el plano en edición solo toma el número de una versión idéntica", () => {
    const plano = montaje(6), version = crearVersion(plano, "A");
    expect(reconocerVersion(plano, [version]).version).toBe(version);
    plano.elementos[0].x += 0.1;
    expect(reconocerVersion(plano, [version]).version).toBeUndefined();
    expect(identificarGuia({ plano })).toContain("Sin guardar como versión");
  });

  it("incluye equipos de capas ocultas, micrófonos de los canales y cables del patch", () => {
    const plano = montaje(6), caja = elementoNuevo("caja", 1, 1), bajo = elementoNuevo("bajo", 4, 1);
    bajo.entradas = [{ canal: 3, senal: "Bajo", microfono: "DI activa", patch: { cajaId: caja.id, puerto: 1 } }];
    plano.elementos.push(caja, bajo);
    plano.capas = [];
    const filas = listaDeCargue(plano);
    expect(filas.find(f => f.grupo === "audio" && f.nombre === "RCF HDL 6-A")?.cantidad).toBe(12);
    expect(filas.find(f => f.grupo === "canales")).toMatchObject({ cantidad: 1, nombre: "DI activa", detalle: "CH 3" });
    expect(filas.find(f => f.grupo === "cables")).toMatchObject({ cantidad: 1, nombre: "Cable de 4 m o más" });
  });

  it("mide las alturas desde el piso del lugar y agrupa las iguales", () => {
    const niveles = nivelesDe(montaje(6), "frente");
    expect(niveles.find(n => n.texto === "Line array ×2 · abajo")?.altura).toBeCloseTo(3.5, 6);
    expect(niveles.at(-1)?.altura).toBeCloseTo(0.5, 6);
    expect(extension({ ...elementoNuevo("truss", 5, 5), giro: 90, ancho: 4, fondo: 0.3 }, "lateral")).toEqual([expect.closeTo(3, 6), expect.closeTo(7, 6)]);
    expect(escalaDeElevacion(montaje(6), 277, 189)).toBeGreaterThanOrEqual(50);
  });

  it("acota tarima y PA sin perder las cotas propias ni cambiar el plano", () => {
    const plano = montaje(6);
    plano.cotas = [{ a: [1, 1], b: [2, 1] }];
    const antes = JSON.stringify(plano), cotas = cotasDeMontaje(plano);
    expect(cotas).toContainEqual(plano.cotas[0]);
    expect(cotas).toContainEqual({ a: [0, 0], b: [plano.ancho, 0] });
    expect(cotas).toContainEqual({ a: [plano.ancho / 2, 1], b: [plano.ancho - 1, 1] });
    construirTodo(plano);
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("señala lo que falta sin inventarlo, también en inglés", () => {
    const plano = montaje(6);
    plano.elementos.push(elementoNuevo("beam", 5, 3));
    const textos = pendientesDeGuia(plano).map(p => p.texto).join("\n");
    expect(textos).toContain("Marca y modelo: Cabeza móvil Beam");
    expect(textos).toContain("Consumo sin anotar");
    expect(textos).toContain("rigging");
    plano.elementos.push({ ...elementoNuevo("led", 5, 5), z: 1 });
    expect(pendientesDeGuia(plano).map(p => p.texto).join("\n")).toMatch(/Qué sostiene.*Pantalla LED/);
    usarIdioma("en");
    expect(pendientesDeGuia(plano).map(p => p.texto).join("\n")).toContain("Make and model");
  });

  it("el CSV protege comillas y fórmulas", () => {
    const csv = cargueCsv([{ grupo: "audio", cantidad: 2, nombre: '=1+1 "x"', detalle: "", referencias: "A, B" }], "Montaje", "Revisión 1");
    expect(csv).toContain(`2;"'=1+1 ""x""";"";"A, B"`);
  });
});

function construirTodo(plano: Plano) { listaDeCargue(plano); pendientesDeGuia(plano); nivelesDe(plano, "lateral"); }
