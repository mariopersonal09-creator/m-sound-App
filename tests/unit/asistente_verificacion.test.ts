// Día 33: verificación sin IA y herramienta de terminal.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ejecutarOrden } from "../../compartido/core/asistente_ejecutor.ts";
import { verificarPropuesta } from "../../compartido/core/asistente_verificacion.ts";
import type { FuentePuntualEscenario } from "../../compartido/core/escenario.ts";
import { caso1013, frenteCentroFondo } from "./ayudas_escenario.ts";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const herramienta = (archivo: string) => {
  try {
    return { salida: 0, texto: execFileSync(process.execPath, ["scripts/reproducir_ab.mjs", archivo], { cwd: RAIZ, encoding: "utf8" }) };
  } catch (e) {
    const x = e as { status: number; stdout: string; stderr: string };
    return { salida: x.status, texto: x.stdout + x.stderr };
  }
};

describe("verificación sin IA", () => {
  it("el ejemplo guardado coincide con el motor", () => {
    expect(verificarPropuesta(caso1013())).toMatchObject({ estado: "coincide", diferencias: [] });
  });

  it("una propuesta nueva, guardada, también coincide", () => {
    const { escenario } = ejecutarOrden(frenteCentroFondo(), { accion: "alinear_en", receptorId: "centro", origen: "texto", texto: "alinea en el centro" });
    expect(verificarPropuesta(escenario).estado).toBe("coincide");
  });

  it("si alguien cambia la B guardada, lo detecta y dice dónde", () => {
    const e = caso1013();
    (e.variantes.B!.fuentes[0] as FuentePuntualEscenario).retardo = 0.0105;
    const v = verificarPropuesta(e);
    expect(v.estado).toBe("no_coincide");
    expect(v.diferencias[0]).toMatch(/^Caja «Caja A»: la B guardada tiene 10,500000 ms y el motor da 10,000000 ms\.$/);
  });

  it("sin orden guardada, o con «comparar A y B», no hay nada que rehacer", () => {
    const sin = caso1013();
    delete sin.analisis.consulta;
    expect(verificarPropuesta(sin).estado).toBe("sin_consulta");
    const comparar = caso1013();
    comparar.analisis.consulta = { accion: "evaluar_ab", origen: "menu" };
    expect(verificarPropuesta(comparar).estado).toBe("nada_que_verificar");
  });
});

describe("herramienta de terminal (scripts/reproducir_ab.mjs)", () => {
  it("imprime la tabla y verifica el ejemplo (salida 0)", () => {
    const r = herramienta("escenarios/10m-frente-a-13-43m.msound.json");
    expect(r.salida).toBe(0);
    expect(r.texto).toContain("R1 | 10,000 ms → 0,000 ms | empate");
    expect(r.texto).toContain("R2 | 0,000 ms → 10,000 ms | Caja B");
    expect(r.texto).toContain("Verificación sin IA: Coincide");
  });

  it("archivo inexistente o de otro tipo: salida 1", () => {
    expect(herramienta("no-existe.msound.json").salida).toBe(1);
    expect(herramienta("escenarios/p3-recta-frente-a-j.msound.json")).toMatchObject({ salida: 1, texto: expect.stringMatching(/es de tipo «arreglo»/) });
  });
});

describe("el núcleo no usa la red", () => {
  it("ningún archivo de core/ llama a fetch ni a XMLHttpRequest", () => {
    const carpeta = new URL("../../compartido/core/", import.meta.url);
    for (const nombre of readdirSync(carpeta).filter((n: string) => n.endsWith(".ts"))) {
      const texto = readFileSync(new URL(nombre, carpeta), "utf8");
      expect(/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(texto), nombre).toBe(false);
    }
  });
});
