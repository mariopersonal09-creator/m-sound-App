import type { Punto2d } from "./stage-plot-camara-2d.ts";
import { limitesPlano, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { limitesDeHuella, type Eje } from "./stage-plot-seleccion.ts";

type Guia = { eje: Eje; valor: number; desde: number; hasta: number; central: boolean };
type Distancia = { a: Punto2d; b: Punto2d; metros: number };

/** Trabaja con la envolvente de la selección y las huellas nominales de los equipos visibles. */
export function guiasDeArrastre(plano: Plano, ids: ReadonlySet<string>, escala: number) {
  const movidos = plano.elementos.filter(e => ids.has(e.id));
  if (!movidos.length || escala <= 0) return;
  const referencias = plano.elementos.filter(e => !ids.has(e.id));
  const extremos = (equipos: Elemento[], eje: Eje) => {
    const medidas = equipos.map(e => limitesDeHuella(e, eje, plano.mostrarMusicos));
    return [Math.min(...medidas.map(([min]) => min)), Math.max(...medidas.map(([, max]) => max))] as const;
  };
  const x = extremos(movidos, "x"), y = extremos(movidos, "y");
  const centro = ([min, max]: readonly [number, number]) => (min + max) / 2;
  const cx = centro(x), cy = centro(y);
  const tolerancia = Math.min(0.2, 7 / escala);
  const guias: Guia[] = [];

  for (const eje of ["x", "y"] as const) {
    const propio = eje === "x" ? x : y;
    const transversal = eje === "x" ? y : x;
    let diferencia = Infinity;
    let guia: Guia | undefined;
    if (eje === "x" && Math.abs(cx - plano.ancho / 2) <= tolerancia) {
      guias.push({ eje, valor: plano.ancho / 2, desde: 0, hasta: plano.fondo, central: true });
    }
    for (const elemento of referencias) {
      const ajeno = limitesDeHuella(elemento, eje, plano.mostrarMusicos);
      const distancia = [Math.abs(propio[0] - ajeno[0]), Math.abs(centro(propio) - centro(ajeno)), Math.abs(propio[1] - ajeno[1])];
      const menor = Math.min(...distancia);
      if (menor > tolerancia || menor >= diferencia) continue;
      const ext = limitesDeHuella(elemento, eje === "x" ? "y" : "x", plano.mostrarMusicos);
      diferencia = menor;
      guia = { eje, valor: [ajeno[0], centro(ajeno), ajeno[1]][distancia.indexOf(menor)],
        desde: Math.min(transversal[0], ext[0]), hasta: Math.max(transversal[1], ext[1]), central: false };
    }
    if (guia && !guias.some(otra => otra.eje === eje && Math.abs(otra.valor - guia!.valor) < 1e-8)) guias.push(guia);
  }
  // Fuera de la tarima, las distancias útiles son a su borde y al final de la zona.
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const tramo = (centro: number, inicio: number, tarima: number, fin: number) =>
    centro < 0 ? [inicio, 0] : centro > tarima ? [tarima, fin] : [0, tarima];
  const [izquierda, derecha] = tramo(cx, x0, plano.ancho, x1);
  const [frente, fondo] = tramo(cy, y0, plano.fondo, y1);
  const distancias: Distancia[] = [
    { a: [izquierda, cy], b: [x[0], cy], metros: x[0] - izquierda },
    { a: [x[1], cy], b: [derecha, cy], metros: derecha - x[1] },
    { a: [cx, frente], b: [cx, y[0]], metros: y[0] - frente },
    { a: [cx, y[1]], b: [cx, fondo], metros: fondo - y[1] },
  ];
  return { guias, distancias };
}
