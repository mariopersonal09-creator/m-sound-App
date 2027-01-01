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

it("concentra las acciones de archivo e impresión en la entrega", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const entrega = html.slice(html.indexOf("plot-entrega"), html.indexOf("</main>"));
  for (const id of ["guardar-plano", "guardar-nube", "imprimir-plano"]) expect(entrega).toContain('id="' + id + '"');
  expect(html).not.toContain("data-pulsa");
  expect(html.match(/<button[^>]*>Imprimir/g)).toHaveLength(1);
  expect(html).toContain('id="ir-entrega"');
});

it("los atajos del escenario, historial y pedido están en un solo diálogo", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const panel = html.match(/<dialog id="dialogo-atajos"[^]*?<\/dialog>/)?.[0] ?? "";
  expect(html).toContain('id="abrir-atajos"');
  for (const atajo of ["Mayús + clic", "Ctrl + Z", "Ctrl + Enter", "M / I / U", "Esc"]) expect(panel).toContain(atajo);
});

it("ofrece selección múltiple desde la vista inicial y búsqueda en la lista", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  expect(html.match(/id="seleccion-multiple"[^>]+>/)?.[0]).not.toContain("hidden");
  expect(html).toMatch(/id="panel-varios"[^]*?id="buscar-varios" type="search"[^]*?id="lista-varios"/);
});

it("los errores se cierran y ocupan espacio propio, incluso en celular", () => {
  const css = readFileSync(new URL("../../frontend/stage-plot.css", import.meta.url), "utf8");
  const codigo = readFileSync(new URL("../../frontend/stage-plot.ts", import.meta.url), "utf8");
  expect(css).toMatch(/#estado-plano\[data-error="true"\]\s*\{[^}]*position: static/);
  expect(codigo).toContain('cerrar.addEventListener("click"');
});

it("en celular, el botón de editar queda debajo del plano y no lo empuja al tocar un equipo", () => {
  const css = readFileSync(new URL("../../frontend/stage-plot.css", import.meta.url), "utf8");
  const orden = (clase: string) => Number([...css.matchAll(/^\s*\.plot-lienzo > ([^{]+)\{ order: (\d+); \}/gm)].find(([, selector]) => selector.includes(clase))?.[2] ?? 0);
  expect(orden(".plot-superficie")).toBeGreaterThan(0);
  expect(orden(".plot-ir-inspector")).toBeGreaterThan(orden(".plot-superficie"));
});

it("el plano vacío nombra paneles que existen en pantalla", () => {
  const html = readFileSync(new URL("../../frontend/stage-plot.html", import.meta.url), "utf8");
  const texto = (clase: string) => html.match(new RegExp(`<span class="${clase}">([^<]+)</span>`))![1];
  const citados = (clase: string) => [...texto(clase).matchAll(/«([^»]+)»/g)].map(([, nombre]) => nombre);
  expect(citados("pista-avanzada")).toHaveLength(2);
  for (const nombre of citados("pista-avanzada")) expect(html, nombre).toMatch(new RegExp(`<(h2|summary)[^>]*>${nombre}`));
  // El modo Simple arma sus grupos desde el código.
  const simple = readFileSync(new URL("../../frontend/stage-plot-simple.ts", import.meta.url), "utf8");
  for (const nombre of citados("pista-simple")) expect(simple, nombre).toContain(`["${nombre}", [`);
});
