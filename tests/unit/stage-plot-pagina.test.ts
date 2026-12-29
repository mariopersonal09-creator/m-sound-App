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

it("los bloques siguen el orden del trabajo, de las medidas a la salida", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const orden = ["nombre-plano", "titulo-canales", "tabla-patch", "titulo-salidas", "titulo-energia", "ret-ref",
    "titulo-revision", "continuar-guardar", "titulo-guardar", "panel-versiones", "idioma-documento", "area-impresion",
    "configurar-hoja", "imprimir-plano", "exportar-png"];
  const posiciones = orden.map(id => html.indexOf(`id="${id}"`));
  expect(posiciones).not.toContain(-1);
  expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
});

it("las formas de agregar equipos están juntas en la biblioteca", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const biblioteca = /<aside class="[^"]*plot-biblioteca"[\s\S]*?<\/aside>/.exec(html)?.[0] ?? "";
  for (const id of ["vista-equipos", "vista-conjuntos", "asistente-plano", "panel-ficha", "panel-serie"]) expect(biblioteca).toContain(`id="${id}"`);
});

it("los botones repetidos de imprimir y guardar apuntan a uno que existe", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const destinos = [...html.matchAll(/data-pulsa="([^"]+)"/g)].map(m => m[1]);
  expect(destinos).toEqual(["imprimir-plano", "guardar-plano", "guardar-nube"]);
  for (const id of destinos) expect(html).toContain(`id="${id}"`);
});
