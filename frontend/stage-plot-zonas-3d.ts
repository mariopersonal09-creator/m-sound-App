import { formaDePublico, limitesEncuadre, rectanguloAlrededor, rectangulosPublico, type Plano, type Rectangulo } from "./stage-plot-modelo.ts";
import { producto, restar, sumar, escalar, type Camara, type Vector } from "./stage-plot-espacio.ts";
import { conUnidad, descripcionPublico, letraDibujo } from "./stage-plot-lienzo.ts";
import { texto } from "./stage-plot-idioma.ts";

/** Profundidad mínima con que se recorta lo que pasa por detrás de la cámara: el público suele quedar a sus espaldas. */
const CERCA = 0.08;
export type CajaPantalla = { x: number; y: number; ancho: number; alto: number };

function profundidad(camara: Camara, punto: Vector) {
  return camara.posicion && camara.haciaCamara ? producto(restar(camara.posicion, punto), camara.haciaCamara) : Infinity;
}

/** Recorta un polígono del piso contra el plano cercano de la cámara (Sutherland-Hodgman con un solo plano). */
export function recortarDelante(camara: Camara, poligono: readonly Vector[]): Vector[] {
  if (!camara.posicion) return [...poligono];
  const salida: Vector[] = [];
  poligono.forEach((actual, i) => {
    const previo = poligono[(i + poligono.length - 1) % poligono.length];
    const da = profundidad(camara, actual) - CERCA, db = profundidad(camara, previo) - CERCA;
    if (da >= 0 !== db >= 0) salida.push(sumar(previo, escalar(restar(actual, previo), db / (db - da))));
    if (da >= 0) salida.push(actual);
  });
  return salida;
}

function contorno(rect: Rectangulo, z: number): Vector[] {
  return [[rect.x0, rect.y0, z], [rect.x1, rect.y0, z], [rect.x1, rect.y1, z], [rect.x0, rect.y1, z]];
}

function trazar(ctx: CanvasRenderingContext2D, camara: Camara, poligono: readonly Vector[]) {
  const puntos = recortarDelante(camara, poligono).map(camara.proyectar);
  if (puntos.length < 3 || puntos.some(p => !p)) return false;
  ctx.moveTo(puntos[0]![0], puntos[0]![1]);
  for (const p of puntos.slice(1)) ctx.lineTo(p![0], p![1]);
  ctx.closePath();
  return true;
}

/**
 * Zonas sobre el piso del recinto, en perspectiva y en la vista de frente: el espacio alrededor con línea discontinua y el público
 * con un tono propio y su rótulo. Lo que queda detrás de la cámara se recorta en vez de desaparecer.
 */
/** Devuelve la caja del rótulo del público, para que los rótulos de los equipos no la tapen. */
export function dibujarZonas3d(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, z: number, acento: string, documento: boolean): CajaPantalla | undefined {
  const base = rectanguloAlrededor(plano), bloques = rectangulosPublico(plano);
  ctx.save();
  if (bloques.length) {
    ctx.beginPath();
    let alguno = false;
    for (const bloque of bloques) alguno = trazar(ctx, camara, contorno(bloque, z)) || alguno;
    if (alguno) {
      ctx.fillStyle = documento ? "#d6b27a2e" : "#d6b27a1f";
      ctx.fill();
      ctx.strokeStyle = "#d6b27a99";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  if (base.x0 < 0 || base.y0 < 0 || base.x1 > plano.ancho || base.y1 > plano.fondo) {
    ctx.beginPath();
    if (trazar(ctx, camara, contorno(base, z))) {
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = acento + "80";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.restore();
  // De frente el piso se ve de canto: el rótulo no tendría dónde leerse.
  return bloques.length && camara.posicion ? rotulo3d(ctx, camara, plano, bloques[0], z, documento) : undefined;
}

/**
 * Rótulo del público sobre su bloque principal, cerca del borde del encuadre: lejos del rótulo FRENTE y de los equipos,
 * y todavía dentro del cuadro aunque el público siga más allá.
 */
function rotulo3d(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, bloque: Rectangulo, z: number, documento: boolean): CajaPantalla | undefined {
  const lateral = formaDePublico(plano) === "lateral", cuadro = limitesEncuadre(plano);
  const izquierda = plano.ladoPublico === "izquierda";
  const ancla: Vector = lateral
    ? [izquierda ? Math.max(bloque.x0, cuadro.x0) + 0.4 : Math.min(bloque.x1, cuadro.x1) - 0.4, (Math.max(bloque.y0, 0) + Math.min(bloque.y1, plano.fondo)) / 2, z]
    // A un cuarto del ancho visible: el centro lo ocupa el rótulo FRENTE.
    : [Math.max(bloque.x0, cuadro.x0) + (Math.min(bloque.x1, cuadro.x1) - Math.max(bloque.x0, cuadro.x0)) * 0.25, Math.max(bloque.y0, cuadro.y0) + 0.4, z];
  if (profundidad(camara, ancla) < CERCA) return;
  const punto = camara.proyectar(ancla);
  if (!punto) return;
  // Medidas del lienzo en las unidades en que se dibuja, aunque esté escalado por la densidad de la pantalla.
  const lienzo = ctx.canvas;
  if (!lienzo) return;
  const escala = ctx.getTransform?.()?.a || 1;
  const width = lienzo.width / escala, height = lienzo.height / escala;
  const nombre = `${texto("publico", documento).toLocaleUpperCase("es")} · ${descripcionPublico(plano, documento)} ${conUnidad(plano.publico ?? 0)}`;
  ctx.save();
  ctx.font = `700 12px ${letraDibujo(documento)}`;
  const ancho = ctx.measureText(nombre).width;
  const x = Math.max(6 + ancho / 2, Math.min(width - 6 - ancho / 2, punto[0]));
  let y = punto[1];
  // El rótulo FRENTE se pinta 19 px bajo el borde frontal proyectado (stage-plot-3d.ts); si quedan cerca, el público baja una línea.
  const frente = camara.proyectar([plano.ancho / 2, -0.44, -plano.alturaEscenario]);
  if (frente) {
    const fy = Math.min(height - 9, frente[1] + 19), anchoFrente = ctx.measureText(texto("frente", documento)).width + 8;
    if (Math.abs(y - fy) < 16 && Math.abs(x - frente[0]) < (ancho + anchoFrente) / 2) y = fy + 17;
  }
  if (y < 12 || y > height - 4) { ctx.restore(); return; }
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = documento ? "#0b131d" : "#121212";
  ctx.strokeText(nombre, x, y);
  ctx.fillStyle = "#d6b27a";
  ctx.fillText(nombre, x, y);
  ctx.restore();
  return { x: x - ancho / 2 - 3, y: y - 13, ancho: ancho + 6, alto: 17 };
}
