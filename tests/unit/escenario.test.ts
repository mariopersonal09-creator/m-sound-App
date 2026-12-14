// Día 25: contrato del escenario (versión 1), lectura, validación y escritura.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  copiarEscenario, escribirEscenario, exigirEscenario, leerEscenario, validarEscenario, type Escenario,
} from "../../compartido/core/escenario.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const TEXTO = readFileSync(new URL("../fixtures/escenarios/v1_caso_10_13.msound.json", import.meta.url), "utf8");
const base = (): Escenario => JSON.parse(TEXTO) as Escenario;
/** Valida una copia modificada y devuelve sus errores. */
const errores = (cambiar: (e: Record<string, any>) => void): string[] => {
  const e = base() as unknown as Record<string, any>;
  cambiar(e);
  return validarEscenario(e);
};

describe("lectura del escenario", () => {
  it("el ejemplo congelado de la versión 1 se abre sin errores ni migración", () => {
    const l = leerEscenario(TEXTO);
    expect(l.errores).toEqual([]);
    expect(l.migradoDesde).toBeUndefined();
    expect(l.escenario?.variantes.B?.fuentes[0].id).toBe("caja-a");
  });

  it("escribir y volver a leer no cambia nada (ida y vuelta)", () => {
    const e = leerEscenario(TEXTO).escenario!;
    const otra = leerEscenario(escribirEscenario(e)).escenario!;
    expect(otra).toEqual(e);
    expect(escribirEscenario(otra)).toBe(escribirEscenario(e));
  });

  it("copiar no comparte objetos: editar la copia no toca el original", () => {
    const e = base(), c = copiarEscenario(e);
    (c.variantes.A.fuentes[0] as { retardo: number }).retardo = 0.5;
    expect((e.variantes.A.fuentes[0] as { retardo: number }).retardo).toBe(0);
  });

  it("rechaza lo que no es un escenario", () => {
    expect(leerEscenario("{no es json").errores).toEqual(["(archivo): no es JSON válido."]);
    expect(leerEscenario("[1, 2]").errores[0]).toMatch(/debe contener un objeto/);
    expect(leerEscenario('{"formato": "msound-stage"}').errores[0]).toMatch(/no es un escenario de M-Sound/);
  });

  it("una versión posterior se rechaza sin tocar nada; una versión mal escrita es un error", () => {
    const futura = { ...base(), version: 99 };
    expect(leerEscenario(JSON.stringify(futura)).errores).toEqual([
      "version: este escenario es de la versión 99; esta app lee hasta la 1. No se cambió nada.",
    ]);
    for (const version of [0, 1.5, -1, "1", null]) {
      expect(leerEscenario(JSON.stringify({ ...base(), version })).errores).toEqual(["version: debe ser un entero mayor o igual que 1."]);
    }
  });

  it("los campos desconocidos se ignoran (un campo opcional nuevo no obliga a subir la versión)", () => {
    expect(errores(e => { e.notaNueva = "hola"; e.receptores[0].color = "azul"; })).toEqual([]);
  });
});

describe("validación campo por campo", () => {
  it("IDs repetidos o referencias que no existen", () => {
    expect(errores(e => { e.receptores[1].id = "r1"; })).toContain("receptores[1].id: «r1» está repetido.");
    expect(errores(e => { e.variantes.A.fuentes[1].id = "caja-a"; })).toContain("variantes.A.fuentes[1].id: «caja-a» está repetido.");
    expect(errores(e => { e.analisis.receptorAlineacionId = "r9"; })).toContain("analisis.receptorAlineacionId: no existe el receptor «r9».");
    expect(errores(e => { e.analisis.consulta.receptorId = "r9"; })).toContain("analisis.consulta.receptorId: no existe el receptor «r9».");
  });

  it("números, unidades y dominios", () => {
    expect(errores(e => { e.variantes.B.fuentes[0].retardo = -0.001; })).toContain("variantes.B.fuentes[0].retardo: no puede ser negativo.");
    expect(errores(e => { e.receptores[0].posicion.y = "0"; })).toContain("receptores[0].posicion.y: debe ser un número finito.");
    expect(errores(e => { e.ambiente.velocidadSonido = 0; })).toContain("ambiente.velocidadSonido: debe ser mayor que 0.");
    expect(errores(e => { e.procedencia.escala = "dB"; })).toContain("procedencia.escala: debe ser «relativa» o «calibrada».");
  });

  it("c estimada por temperatura: exige la temperatura y que coincidan", () => {
    expect(errores(e => { e.ambiente.origenVelocidad = "estimada_por_temperatura"; })).toContain("ambiente.temperaturaC: debe ser un número finito.");
    expect(errores(e => { e.ambiente.origenVelocidad = "estimada_por_temperatura"; e.ambiente.temperaturaC = 20; e.ambiente.velocidadSonido = 343.42; })).toEqual([]);
    expect(errores(e => { e.ambiente.origenVelocidad = "estimada_por_temperatura"; e.ambiente.temperaturaC = 30; }))
      .toContain("ambiente.velocidadSonido: no coincide con la temperatura (30 °C da 349.48 m/s). Corrige una de las dos.");
  });

  it("modelo de cálculo distinto, nombres repetidos y variante A obligatoria", () => {
    expect(errores(e => { e.modeloCalculo = "campo_directo_v2"; })[0]).toMatch(/no es el modelo de este programa/);
    expect(errores(e => { e.variantes.A.fuentes[1].nombre = "Caja A"; })).toContain("variantes.A.fuentes[1].nombre: «Caja A» está repetido en la variante.");
    expect(errores(e => { delete e.variantes.A; })).toContain("variantes.A: falta o no es un objeto.");
    expect(errores(e => { e.variantes.A.fuentes = []; })).toContain("variantes.A.fuentes: necesita al menos un elemento.");
  });

  it("requisitos de cada análisis", () => {
    expect(errores(e => { e.receptores = []; e.analisis = { tipo: "retardo" }; })).toContain("receptores: el análisis «retardo» necesita al menos un receptor.");
    expect(errores(e => { e.analisis.tipo = "interferencia"; })).toEqual(expect.arrayContaining([
      "variantes.A.fuentes[0].acustica: el análisis «interferencia» la necesita.",
      "analisis.espectro: el análisis «interferencia» lo necesita.",
      "analisis.modoSuma: el análisis «interferencia» lo necesita.",
    ]));
    expect(errores(e => { e.analisis.tipo = "arreglo"; })).toContain("variantes.A.fuentes[0].tipo: el análisis «arreglo» solo admite fuentes «arreglo».");
  });

  it("espectro y malla se revisan con las reglas del núcleo", () => {
    expect(errores(e => { e.analisis.espectro = { tipo: "banda", banda: { centro: 1000, inferior: 1200, superior: 900 }, excitacion: "rosa" }; }))
      .toContain("analisis.espectro.banda: debe cumplir inferior < centro < superior.");
    expect(errores(e => { e.audiencia = [{ id: "z", nombre: "Z", malla: { xMin: 0, xMax: 1000, yMin: 0, yMax: 1000, paso: 0.1, alturaOido: 1.2 } }]; })[0])
      .toMatch(/^audiencia\[0\]\.malla: Malla: .* supera el máximo/);
  });

  it("exigirEscenario lanza un ErrorDeEntrada con todos los errores", () => {
    const e = base() as unknown as Record<string, any>;
    e.id = ""; e.nombre = "";
    expect(() => exigirEscenario(e as unknown as Escenario)).toThrow(ErrorDeEntrada);
    expect(() => exigirEscenario(e as unknown as Escenario)).toThrow(/id: debe ser un texto no vacío\. nombre: debe ser un texto no vacío\./);
    expect(() => escribirEscenario(e as unknown as Escenario)).toThrow(ErrorDeEntrada);
  });
});
