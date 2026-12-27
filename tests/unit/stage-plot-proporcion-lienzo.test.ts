import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Al cambiar el tamaño de la ventana, el cuadro anterior sigue en pantalla hasta que llega el nuevo.
// Sin object-fit el navegador lo estira y el escenario y los músicos salen con proporciones falsas.
it.each([
  ["el escenario", "frontend/stage-plot.css", /^\.plot-canvas \{[^}]*object-fit: ?contain/m],
  ["el detalle del instrumento", "frontend/stage-plot-primer-plano.ts", /canvas\s*\{[^}]*object-fit: ?contain/],
] as const)("%s conserva su proporción mientras se redibuja", (_, ruta, regla) => {
  expect(readFileSync(ruta, "utf8")).toMatch(regla);
});
