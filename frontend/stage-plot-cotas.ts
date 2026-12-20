import type { Punto2d } from "./stage-plot-camara-2d.ts";

export interface CotaPlanta { a: Punto2d; b: Punto2d }
type Escenario = { ancho: number; fondo: number; publico?: number; lados?: number; atras?: number; adelante?: number };
type Area = Escenario & { x: number; y: number };
export const MAX_COTAS = 50;
export const MIN_COTA = 0.01;
const tolerancia = 1e-8;

export const longitudCota = ({ a, b }: CotaPlanta) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function cotaValida(cota: CotaPlanta, { ancho, fondo, publico = 0, lados = 0, atras = 0, adelante = 0 }: Escenario) {
  return longitudCota(cota) >= MIN_COTA - tolerancia && [cota.a, cota.b].every(([x, y]) =>
    Number.isFinite(x) && Number.isFinite(y) && x >= -lados && x <= ancho + lados && y >= -Math.max(publico, adelante) && y <= fondo + atras);
}

export function cotasEnArea(cotas: CotaPlanta[], area: Area): CotaPlanta[] {
  const trasladar = ([x, y]: Punto2d): Punto2d => [x - area.x, y - area.y];
  return cotas.map(({ a, b }) => ({ a: trasladar(a), b: trasladar(b) })).filter(cota =>
    [cota.a, cota.b].every(([x, y]) => x >= -tolerancia && x <= area.ancho + tolerancia && y >= -tolerancia && y <= area.fondo + tolerancia));
}

/** Desplaza la línea de cota en píxeles y conserva el lado aunque se invierta el orden de los puntos. */
export function lineaDeCota(a: Punto2d, b: Punto2d, separacion: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const largo = Math.hypot(dx, dy);
  if (!largo) return;
  const signo = dx > 0 || (dx === 0 && dy > 0) ? 1 : -1;
  const normal: Punto2d = [signo * dy / largo, -signo * dx / largo];
  const desde: Punto2d = [a[0] + normal[0] * separacion, a[1] + normal[1] * separacion];
  const hasta: Punto2d = [b[0] + normal[0] * separacion, b[1] + normal[1] * separacion];
  return { desde, hasta, normal };
}
