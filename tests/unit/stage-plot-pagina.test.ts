import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("la página del Stage Plot no repite identificadores", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(coincidencia => coincidencia[1]);
  expect(ids.length).toBeGreaterThan(50);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

it("la secuencia enlaza las herramientas del mismo plano sin separar pasos", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  expect(html).not.toMatch(/data-(ir-)?paso/);
  const enlaces = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  expect(enlaces).toContain("titulo-revision");
  expect(enlaces).toContain("titulo-documento");
  for (const id of enlaces) expect(html).toContain('id="' + id + '"');
});
