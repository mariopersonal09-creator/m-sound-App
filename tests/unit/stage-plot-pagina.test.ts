import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("la página del Stage Plot no repite identificadores", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(coincidencia => coincidencia[1]);
  expect(ids.length).toBeGreaterThan(50);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

it("el diagrama de secuencia es interno: no está en la página", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  expect(html).not.toMatch(/data-(ir-)?paso/);
  expect(html).not.toMatch(/secuencia/i);
  // Los enlaces internos que queden apuntan a algo que existe.
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(html).toContain('id="' + id + '"');
});
