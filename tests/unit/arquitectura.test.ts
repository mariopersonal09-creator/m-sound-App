// El navegador usa servicios compartidos y los ejemplos locales. El servidor queda aislado.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8");
const archivos = (carpeta: string) => readdirSync(new URL(carpeta, RAIZ)).filter(n => n.endsWith(".ts")).map(n => `${carpeta}${n}`);

function importaciones(texto: string): { tipo: boolean; desde: string }[] {
  return [...texto.matchAll(/^\s*(import|export)\s+(type\s+)?[^;]*?\bfrom\s+"([^"]+)"/gms)]
    .map(m => ({ tipo: Boolean(m[2]), desde: m[3] }));
}

describe("límites entre módulos", () => {
  for (const archivo of archivos("frontend/")) {
    it(`${archivo} no importa código del backend`, () => {
      for (const { tipo, desde } of importaciones(leer(archivo))) {
        if (desde.startsWith("../.contrato/")) {
          expect(tipo, `${archivo}: «${desde}» debe ser import type`).toBe(true);
        } else {
          expect(desde, `${archivo} importa «${desde}»`).not.toMatch(/backend\//);
          expect(desde, `${archivo} importa «${desde}»`).toMatch(/^\.\/|^\.\.\/compartido\/|^\.\.\/escenarios\/[^/]+\.json$/);
        }
      }
    });
  }

  it("compartido/ no importa nada del backend ni del frontend", () => {
    for (const archivo of ["compartido/", "compartido/core/", "compartido/servicios/"].flatMap(archivos)) {
      for (const { desde } of importaciones(leer(archivo))) expect(desde).not.toMatch(/backend|frontend|^node:/);
    }
  });
});
