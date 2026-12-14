import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { servicio } from "../../frontend/servidor.ts";

describe("servicios de campo sin servidor", () => {
  for (const [archivo, tipo] of [
    ["10m-frente-a-13-43m", "retardo"],
    ["ocho-cajas", "interferencia"],
    ["p3-recta-frente-a-j", "arreglo"],
  ]) {
    it("abre, reproduce y vuelve a guardar " + tipo + " sin HTTP", async () => {
      const texto = readFileSync(new URL("../../escenarios/" + archivo + ".msound.json", import.meta.url), "utf8");
      const red = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Sin red"));
      try {
        const { escenario } = await servicio.escenario.abrir(texto);
        expect(escenario).toBeDefined();
        const original = escenario!;
        expect((await servicio.escenario.reproducir(original)).tipo).toBe(tipo);
        if (tipo === "retardo") {
          const r = await servicio.escenario.alinear(original, "r1");
          expect(r.retardo.ajustes[0].anadido).toBeCloseTo(0.01, 12);
        }
        const copia = await servicio.escenario.abrir(await servicio.escenario.escribir(original));
        expect(copia.escenario).toEqual(original);
        expect(red).not.toHaveBeenCalled();
      } finally {
        red.mockRestore();
      }
    });
  }
});
