import { lineaDeCota, longitudCota, type CotaPlanta } from "./stage-plot-cotas.ts";
import { guiasDeArrastre } from "./stage-plot-guias.ts";
import type { Punto2d, VistaPlanta } from "./stage-plot-camara-2d.ts";

export function proyectarEnPlanta(vista: VistaPlanta, [x, y]: Punto2d): Punto2d {
  return [vista.izquierda + x * vista.escala, vista.arriba + vista.alto - y * vista.escala];
}

export function trazo(ctx: CanvasRenderingContext2D, puntos: readonly Punto2d[]) {
  ctx.beginPath();
  ctx.moveTo(...puntos[0]);
  for (const punto of puntos.slice(1)) ctx.lineTo(...punto);
  ctx.stroke();
}

type Etiqueta = (punto: Punto2d, texto: string, color: string, fondo: string) => void;

export function dibujarGuias(ctx: CanvasRenderingContext2D, vista: VistaPlanta,
  resultado: NonNullable<ReturnType<typeof guiasDeArrastre>>, medir: (m: number) => string, etiqueta: Etiqueta) {
  const p = (punto: Punto2d) => proyectarEnPlanta(vista, punto);
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  for (const { eje, valor, desde, hasta, central } of resultado.guias) {
    ctx.strokeStyle = central ? "#72e6ff" : "#85ebbd";
    trazo(ctx, eje === "x" ? [p([valor, desde]), p([valor, hasta])] : [p([desde, valor]), p([hasta, valor])]);
  }
  ctx.setLineDash([]);
  for (const { a, b, metros } of resultado.distancias) {
    const horizontal = a[1] === b[1];
    const origen = p(a), destino = p(b);
    const desplazar = ([x, y]: Punto2d): Punto2d => horizontal ? [x, y + 9] : [x + 9, y];
    const desde = desplazar(origen), hasta = desplazar(destino);
    const extremo: Punto2d = horizontal ? [0, 4] : [4, 0];
    ctx.strokeStyle = "#ffd27a";
    trazo(ctx, [desde, hasta]);
    trazo(ctx, [origen, [desde[0] + extremo[0], desde[1] + extremo[1]]]);
    trazo(ctx, [destino, [hasta[0] + extremo[0], hasta[1] + extremo[1]]]);
    etiqueta([(desde[0] + hasta[0]) / 2 + (horizontal ? 0 : 18), (desde[1] + hasta[1]) / 2 + (horizontal ? 11 : 0)],
      (metros < -1e-8 ? "−" : "") + medir(Math.abs(metros)), "#ffe3a3", "#2b2210");
  }
  ctx.restore();
}

export function dibujarCota(ctx: CanvasRenderingContext2D, vista: VistaPlanta, cota: CotaPlanta, impreso: boolean,
  medir: (m: number) => string, etiqueta: Etiqueta, previa = false) {
  const a = proyectarEnPlanta(vista, cota.a), b = proyectarEnPlanta(vista, cota.b);
  const separacion = impreso ? 19 : 15;
  const geometria = lineaDeCota(a, b, separacion);
  const sale = (p: Punto2d) => p[0] < vista.izquierda || p[0] > vista.izquierda + vista.ancho || p[1] < vista.arriba || p[1] > vista.arriba + vista.alto;
  const invertir = geometria && [geometria.desde, geometria.hasta].every(sale);
  const linea = invertir ? lineaDeCota(a, b, -separacion) : geometria;
  if (!linea) return;
  const { desde, hasta } = linea;
  const nx = linea.normal[0] * (invertir ? -1 : 1), ny = linea.normal[1] * (invertir ? -1 : 1);
  const color = impreso ? "#174475" : "#9dc7ff";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = impreso ? 1.5 : 1.25;
  if (previa) ctx.setLineDash([4, 3]);
  trazo(ctx, [a, [desde[0] + nx * 4, desde[1] + ny * 4]]);
  trazo(ctx, [b, [hasta[0] + nx * 4, hasta[1] + ny * 4]]);
  trazo(ctx, [desde, hasta]);
  ctx.setLineDash([]);
  for (const [x, y] of [desde, hasta]) trazo(ctx, [[x - (nx + ny) * 4, y + (nx - ny) * 4], [x + (nx + ny) * 4, y - (nx - ny) * 4]]);
  etiqueta([(desde[0] + hasta[0]) / 2, (desde[1] + hasta[1]) / 2], medir(longitudCota(cota)), color, impreso ? "#ffffff" : "#15283e");
  ctx.restore();
}
