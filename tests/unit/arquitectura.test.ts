// Regla de arquitectura: el frontend solo muestra. No puede importar código del backend (ni el
// núcleo de cálculo); de él solo ve tipos del contrato (.contrato/) con `import type`. Lo
// compartido (compartido/) no tiene lógica de la app y no importa nada del backend.

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8");
const archivos = (carpeta: string) => readdirSync(new URL(carpeta, RAIZ)).filter(n => n.endsWith(".ts")).map(n => `${carpeta}${n}`);

/**
 * Páginas que todavía calculan en el navegador y se pasarán al backend más adelante. El Stage
 * Plot (stage-plot-*.ts, banco3d*.ts) tampoco importa el backend, pero aún tiene su lógica dentro
 * del frontend: es la fase siguiente.
 */
const PENDIENTES = new Set(["frontend/medicion.ts"]);

function importaciones(texto: string): { tipo: boolean; desde: string }[] {
  return [...texto.matchAll(/^\s*(import|export)\s+(type\s+)?[^;]*?\bfrom\s+"([^"]+)"/gms)]
    .map(m => ({ tipo: Boolean(m[2]), desde: m[3] }));
}

describe("el frontend solo muestra", () => {
  for (const archivo of archivos("frontend/").filter(a => !PENDIENTES.has(a))) {
    it(`${archivo} no importa código del backend`, () => {
      for (const { tipo, desde } of importaciones(leer(archivo))) {
        if (desde.startsWith("../.contrato/")) {
          expect(tipo, `${archivo}: «${desde}» debe ser import type`).toBe(true);
        } else {
          expect(desde, `${archivo} importa «${desde}»`).not.toMatch(/backend\//);
          expect(desde, `${archivo} importa «${desde}»`).toMatch(/^\.\/|^\.\.\/compartido\//);
        }
      }
    });
  }

  it("compartido/ no importa nada del backend ni del frontend", () => {
    for (const archivo of archivos("compartido/")) {
      for (const { desde } of importaciones(leer(archivo))) expect(desde).not.toMatch(/backend|frontend/);
    }
  });
});
