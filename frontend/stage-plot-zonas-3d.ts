import { avanceDelCentro, poligonosTarima } from "./stage-plot-tarima.ts";
import { bloquesDeGente, bloquesPreferenciales, limitesEncuadre, publicoALosLados, rectanguloAlrededor, rectangulosPublico, type Plano, type Rectangulo } from "./stage-plot-modelo.ts";
import { producto, restar, sumar, escalar, type Camara, type Vector } from "./stage-plot-espacio.ts";
import { conUnidad, descripcionPublico, letraDibujo, rotuloFrente } from "./stage-plot-lienzo.ts";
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

type PuntoPantalla = readonly [number, number];
const cruz = (o: PuntoPantalla, a: PuntoPantalla, b: PuntoPantalla) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Envolvente convexa (cadena monótona), en un solo sentido de giro. */
export function envolventeConvexa(puntos: readonly PuntoPantalla[]): PuntoPantalla[] {
  const orden = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cadena = (lista: readonly PuntoPantalla[]) => {
    const salida: PuntoPantalla[] = [];
    for (const p of lista) {
      while (salida.length > 1 && cruz(salida.at(-2)!, salida.at(-1)!, p) <= 0) salida.pop();
      salida.push(p);
    }
    return salida.slice(0, -1);
  };
  return [...cadena(orden), ...cadena(orden.reverse())];
}

/** Dice si la caja y el polígono convexo se tocan: si ningún lado de los dos los separa, se pisan. */
export function pisaPoligono(caja: CajaPantalla, poligono: readonly PuntoPantalla[]): boolean {
  if (poligono.length < 3) return false;
  const xs = poligono.map(p => p[0]), ys = poligono.map(p => p[1]);
  if (Math.max(...xs) <= caja.x || Math.min(...xs) >= caja.x + caja.ancho || Math.max(...ys) <= caja.y || Math.min(...ys) >= caja.y + caja.alto) return false;
  const esquinas: PuntoPantalla[] = [[caja.x, caja.y], [caja.x + caja.ancho, caja.y], [caja.x + caja.ancho, caja.y + caja.alto], [caja.x, caja.y + caja.alto]];
  return !poligono.some((a, i) => esquinas.every(e => cruz(a, poligono[(i + 1) % poligono.length], e) <= 0));
}

function contorno(rect: Rectangulo, z: number): Vector[] {
  return [[rect.x0, rect.y0, z], [rect.x1, rect.y0, z], [rect.x1, rect.y1, z], [rect.x0, rect.y1, z]];
}

export function trazar(ctx: CanvasRenderingContext2D, camara: Camara, poligono: readonly Vector[]) {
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
    for (const bloque of bloquesDeGente(plano)) alguno = trazar(ctx, camara, contorno(bloque, z)) || alguno;
    if (alguno) {
      ctx.fillStyle = documento ? "#d6b27a2e" : "#d6b27a1f";
      ctx.fill();
      ctx.strokeStyle = "#d6b27a99";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  if (bloquesPreferenciales(plano).map(bloque => trazar(ctx, camara, contorno(bloque, z))).some(Boolean)) {
    ctx.fillStyle = documento ? "#d6b27a40" : "#d6b27a2b";
    ctx.fill();
    ctx.strokeStyle = "#d6b27a99";
    ctx.lineWidth = 1;
    ctx.stroke();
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

/** Vuelve a escribir el rótulo del público cuando la gente ya está dibujada y lo taparía. */
export function rotularPublico(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, z: number, documento: boolean) {
  const [bloque] = rectangulosPublico(plano);
  if (bloque && camara.posicion) rotulo3d(ctx, camara, plano, bloque, z, documento);
}

/**
 * Rótulo del público sobre su bloque principal, cerca del borde del encuadre: lejos del rótulo FRENTE y de los equipos,
 * y todavía dentro del cuadro aunque el público siga más allá.
 */
function rotulo3d(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, bloque: Rectangulo, z: number, documento: boolean): CajaPantalla | undefined {
  const lateral = publicoALosLados(plano), cuadro = limitesEncuadre(plano);
  const izquierda = bloque.x1 <= 0;
  const x0 = Math.max(bloque.x0, cuadro.x0), x1 = Math.min(bloque.x1, cuadro.x1), y0 = Math.max(bloque.y0, cuadro.y0), y1 = Math.min(bloque.y1, cuadro.y1);
  // En orden de preferencia. En el frontal, primero a un cuarto del ancho visible: el centro lo ocupa el rótulo FRENTE.
  const anclas: Vector[] = lateral
    // Si no cabe, se aleja de la tarima, siempre dentro del bloque de público.
    ? [0.4, -0.6, -1.6, -2.6].flatMap(d => [0.5, 0.25, 0, 0.75, 1].map((f): Vector =>
      [izquierda ? Math.max(bloque.x0, x0 + d) : Math.min(bloque.x1, x1 - d), y0 + (y1 - y0) * f, z]))
    : [0.4, 0].flatMap(d => [0.25, 0.1, 0, 0.75, 0.9, 1].map((f): Vector => [x0 + (x1 - x0) * f, y0 + d, z]));
  // Medidas del lienzo en las unidades en que se dibuja, aunque esté escalado por la densidad de la pantalla.
  const lienzo = ctx.canvas;
  if (!lienzo) return;
  const escala = ctx.getTransform?.()?.a || 1;
  const width = lienzo.width / escala, height = lienzo.height / escala;
  const nombre = `${texto("publico", documento).toLocaleUpperCase("es")} · ${descripcionPublico(plano, documento)} ${conUnidad(plano.publico ?? 0)}`;
  ctx.save();
  ctx.font = `700 12px ${letraDibujo(documento)}`;
  const ancho = ctx.measureText(nombre).width;
  // La tarima se pinta después del piso y taparía el rótulo: se busca un sitio que no pise su silueta.
  const { ancho: a, alturaEscenario: h } = plano;
  const tarima = [0, -h].flatMap(z => poligonosTarima(plano).flat().map(([x, y]): Vector => [x, y, z])).map(camara.proyectar);
  const silueta = tarima.every(p => p !== null) ? envolventeConvexa(tarima.map(p => [p![0], p![1]])) : [];
  // IZQ. y DER. van bajo las esquinas del frente (stage-plot-3d.ts).
  const lados = ([[0, -0.44, -h], [a, -0.44, -h]] as Vector[]).flatMap(p => {
    const q = camara.proyectar(p);
    return q ? [{ x: q[0] - 24, y: Math.min(height - 9, q[1] + 19) - 11, ancho: 48, alto: 14 }] : [];
  });
  let elegido: { x: number; y: number } | undefined;
  for (const ancla of anclas) {
    if (profundidad(camara, ancla) < CERCA) continue;
    const punto = camara.proyectar(ancla);
    if (!punto) continue;
    const sitio = situar(punto[0], punto[1]);
    if (!sitio) continue;
    elegido ??= sitio;
    const caja = { x: sitio.x - ancho / 2 - 3, y: sitio.y - 13, ancho: ancho + 6, alto: 17 };
    const pisaLado = lados.some(l => caja.x < l.x + l.ancho && l.x < caja.x + caja.ancho && caja.y < l.y + l.alto && l.y < caja.y + caja.alto);
    if (!pisaLado && !pisaPoligono(caja, silueta)) { elegido = sitio; break; }
  }
  if (!elegido) { ctx.restore(); return; }
  const { x, y } = elegido;
  /** Ajusta el rótulo al lienzo y lo aparta del rótulo FRENTE. */
  function situar(px: number, py: number) {
    const x = Math.max(6 + ancho / 2, Math.min(width - 6 - ancho / 2, px));
    let y = py;
    // El rótulo FRENTE se pinta 19 px bajo el borde frontal proyectado (stage-plot-3d.ts); si quedan cerca, el público baja una línea.
    const frente = camara.proyectar([plano.ancho / 2, avanceDelCentro(plano) - 0.44, -plano.alturaEscenario]);
    if (frente) {
      const fy = Math.min(height - 9, frente[1] + 19), anchoFrente = ctx.measureText(rotuloFrente(plano, documento)).width + 8;
      if (Math.abs(y - fy) < 16 && Math.abs(x - frente[0]) < (ancho + anchoFrente) / 2) y = fy + 17;
    }
    return y < 12 || y > height - 4 ? undefined : { x, y };
  }
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = documento ? "#0b131d" : "#121212";
  ctx.strokeText(nombre, x, y);
  ctx.fillStyle = "#d6b27a";
  ctx.fillText(nombre, x, y);
  ctx.restore();
  return { x: x - ancho / 2 - 3, y: y - 13, ancho: ancho + 6, alto: 17 };
}
