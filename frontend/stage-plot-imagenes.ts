// Logo del documento y plano o foto del recinto: viajan dentro del plano, así que se guardan reducidos.

import type { Plano } from "./stage-plot-modelo.ts";

const listas = new Map<string, HTMLImageElement>();

/** Deja listas las imágenes del plano. Se espera antes de dibujar un documento, que no puede aguardar a que carguen. */
export async function cargarImagenesDelPlano(plano: Plano): Promise<void> {
  const vigentes = [plano.logo, plano.recinto?.imagen].filter(dato => dato !== undefined);
  await Promise.allSettled(vigentes.map(async datos => {
    if (listas.has(datos)) return;
    const imagen = new Image();
    imagen.src = datos;
    await imagen.decode();
    listas.set(datos, imagen);
  }));
  // Deshacer y rehacer puede traer la anterior: se guardan unas pocas, no todas las que pasaron por el plano.
  for (const clave of listas.keys()) if (listas.size > 6 && !vigentes.includes(clave)) listas.delete(clave);
}

export const imagenLista = (datos: string | undefined) => datos === undefined ? undefined : listas.get(datos);

/** El logo sobre un fondo blanco, sin pasar del cuadro. Devuelve el ancho que ocupó; 0 si no hay logo. */
export function dibujarLogo(ctx: CanvasRenderingContext2D, plano: Plano, derecha: number, arriba: number, anchoMaximo: number, altoMaximo: number): number {
  const logo = imagenLista(plano.logo);
  if (!logo) return 0;
  const escala = Math.min(anchoMaximo / logo.naturalWidth, altoMaximo / logo.naturalHeight);
  const ancho = logo.naturalWidth * escala, alto = logo.naturalHeight * escala;
  ctx.drawImage(logo, derecha - ancho, arriba + (altoMaximo - alto) / 2, ancho, alto);
  return ancho;
}

/** El recinto a escala, debajo de los equipos. `px` y `py` pasan metros del plano a píxeles. */
export function dibujarRecinto(ctx: CanvasRenderingContext2D, plano: Plano, px: (x: number) => number, py: (y: number) => number, escala: number): void {
  const recinto = plano.recinto, imagen = imagenLista(recinto?.imagen);
  if (!recinto || !imagen) return;
  const ancho = recinto.ancho * escala, alto = ancho * imagen.naturalHeight / imagen.naturalWidth;
  ctx.save();
  ctx.translate(px(recinto.x), py(recinto.y));
  ctx.rotate(recinto.giro * Math.PI / 180);
  ctx.globalAlpha = recinto.opacidad;
  ctx.drawImage(imagen, -ancho / 2, -alto / 2, ancho, alto);
  ctx.restore();
}
