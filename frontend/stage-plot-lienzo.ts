import { aforoEstimado, esPrincipal, etiquetaElemento, sePisa, sobreTablero, bloquesDeGente, bloquesPreferenciales, densidadDePublico, formaDePublico, formasConAncho, formasConLado, publicoALosLados, limitesEncuadre, limitesPlano, musicoVisible, rectangulosPublico, rectanguloAlrededor, tieneZonas, tipos, type AreaImpresion, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { avanceDelCentro, avanceEn, bordeTarima, poligonosTarima, tarimaSimple } from "./stage-plot-tarima.ts";
import { contiene, giroZ, type Vector } from "./stage-plot-espacio.ts";
import { colorDePlano, fotoDeEquipo, fotoEnVista, orientables } from "./stage-plot-simbolos.ts";
import { dibujarSimbolo, esEstructura, marcoDeMusico, minimoVisualPlanta, tamanoDeSimbolo } from "./stage-plot-planta.ts";
import { huellasDeEquipo, limitesMontaje, usaProyeccionMusico } from "./stage-plot-equipo.ts";
import { doc, idiomaActual, texto, traducirNombre } from "./stage-plot-idioma.ts";
import { aplicarCamara, type CamaraPlanta, type RectanguloPantalla, type VistaPlanta as Vista } from "./stage-plot-camara-2d.ts";
import { proyectarEnPlanta, dibujarCota, dibujarGuias, trazo } from "./stage-plot-anotaciones.ts";
import { ajustesCableado, rutasDeCableado } from "./stage-plot-cableado.ts";
import { guiasDeArrastre } from "./stage-plot-guias.ts";
import type { CotaPlanta } from "./stage-plot-cotas.ts";
import { canalesDeHoja, type ReferenciaHoja } from "./stage-plot-hoja.ts";
import { dibujarRecinto } from "./stage-plot-imagenes.ts";
import { referenciaDeEquipo } from "./stage-plot-backline.ts";

const unidades = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const unidadesEnIngles = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
let numerosEnIngles = false;
/** Arma un documento con los números de su idioma: «6,24» en español, «6.24» en inglés. La pantalla sigue en español. */
export function conNumerosDelDocumento<T>(armar: () => T): T {
  const antes = numerosEnIngles;
  numerosEnIngles = idiomaActual() === "en";
  try { return armar(); } finally { numerosEnIngles = antes; }
}
export const metros = (valor: number) => (numerosEnIngles ? unidadesEnIngles : unidades).format(valor);

/** Medición entre dos puntos del escenario, en metros. Mientras falta el segundo punto solo se dibuja el primero. */
export type Medicion = { a: readonly [number, number]; b?: readonly [number, number] };

export const distanciaEntre = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export type UnidadVista = "m" | "ft";
let unidadVista: UnidadVista = "m";
export function usarUnidad(unidad: UnidadVista) { unidadVista = unidad; }

function piesPulgadas(valor: number) {
  const pulgadas = Math.round(valor / 0.0254);
  const pies = Math.floor(pulgadas / 12);
  const resto = pulgadas % 12;
  return resto ? `${pies}′ ${resto}″` : `${pies}′`;
}

/** Cota sin sufijo en metros (para ejes del plano) y en pies y pulgadas cuando se elige ft. */
export const cota = (valor: number) => (unidadVista === "ft" ? piesPulgadas(valor) : metros(valor));
/** Medida con su unidad. */
export const conUnidad = (valor: number) => (unidadVista === "ft" ? piesPulgadas(valor) : `${metros(valor)} m`);
const clavesForma = { redondeada: "tarimaRedondeada", ovalada: "tarimaOvalada", rombo: "tarimaRombo", octagonal: "tarimaOctagonal" } as const;
const detalleTarima = (plano: Plano, enDocumento: boolean) => (plano.forma ? ` · ${texto(clavesForma[plano.forma], enDocumento)}` : "")
  + (plano.pasarelas?.length ? ` · ${texto("tarimaAvance", enDocumento)} ${conUnidad(-avanceEn(plano, -Infinity, Infinity))}` : "");
/** Ancho × fondo · tarima, para encabezados. */
export const dimensionesDelPlano = (plano: Plano, enDocumento = false) => (unidadVista === "ft"
  ? `${piesPulgadas(plano.ancho)} × ${piesPulgadas(plano.fondo)} · ${texto("tarima", enDocumento)} ${piesPulgadas(plano.alturaEscenario)}`
  : `${metros(plano.ancho)} × ${metros(plano.fondo)} m · ${texto("tarima", enDocumento)} ${metros(plano.alturaEscenario)} m`) + detalleTarima(plano, enDocumento) + (["publico", "ladoIzquierdo", "ladoDerecho", "atras", "adelante"] as const).map(zona => plano[zona] && (zona !== "publico" || rectangulosPublico(plano).length)
    ? ` · ${texto(zona, enDocumento)}${zona === "publico" ? " " + descripcionPublico(plano, enDocumento) : ""} ${conUnidad(plano[zona])}${zona === "publico" ? detallePublico(plano, enDocumento) : ""}` : "").join("");

/** Rótulo del borde frontal. Con público lateral el frente no da al público, y no debe decirlo. */
export const rotuloFrente = (plano: Plano, enDocumento = false) =>
  texto(plano.publico && publicoALosLados(plano) ? "frenteSolo" : "frente", enDocumento);

const nombresDeForma = {
  frontal: "publicoFrontal", lateral: "publicoLateral", alrededor: "publicoAlrededor",
  esquina: "publicoEsquina", tresLados: "publicoTresLados", dosCostados: "publicoDosCostados",
} as const;

/** «≈ 480 personas». Pasa de 100 redondeado a decenas: es una estimación por área. */
export function textoAforo(plano: Plano, enDocumento = false) {
  const personas = aforoEstimado(plano);
  return personas ? `≈ ${metros(personas > 100 ? Math.round(personas / 10) * 10 : personas)} ${texto("personas", enDocumento)}` : "";
}

/** Lo que se sabe del público además de su tamaño, listo para seguir a la medida: « · de pie · pasillo 2 m · ≈ 480 personas». */
export function detallePublico(plano: Plano, enDocumento = false) {
  return [
    plano.tipoPublico ? texto(plano.tipoPublico, enDocumento) : "",
    plano.pasilloPublico ? `${texto("pasillo", enDocumento)} ${conUnidad(plano.pasilloPublico)}` : "",
    plano.preferencial ? `${texto("preferencial", enDocumento)} ${conUnidad(plano.preferencial)}` : "",
    textoAforo(plano, enDocumento),
  ].filter(Boolean).map(parte => " · " + parte).join("");
}

/** «frontal», «lateral derecha» o «alrededor (360°)», con el ancho del bloque si se dio. */
export function descripcionPublico(plano: Plano, enDocumento = false) {
  const forma = formaDePublico(plano);
  const nombre = texto(nombresDeForma[forma], enDocumento);
  const lado = formasConLado.includes(forma) ? " " + texto(plano.ladoPublico === "izquierda" ? "ladoIzquierdo" : "ladoDerecho", enDocumento) : "";
  const ancho = plano.anchoPublico && formasConAncho.includes(forma) ? ` ${conUnidad(plano.anchoPublico)} ×` : "";
  return `${nombre}${lado}${ancho} ${texto("hasta", enDocumento)}`;
}

type Caja = RectanguloPantalla;
type Punto = [number, number];
type Marca = {
  elemento: Elemento;
  ancla: Punto;
  centro: Punto;
  dimension: Punto;
  angulo: number;
  fotoRotulo?: HTMLImageElement;
  mostrarMusicos: boolean;
  limites: Caja;
};

function seCruzan(a: Caja, b: Caja): boolean {
  return a.x < b.x + b.ancho && a.x + a.ancho > b.x && a.y < b.y + b.alto && a.y + a.alto > b.y;
}

export function vistaPlano(plano: Plano, ancho: number, alto: number, exportado = false): Vista {
  const margenHorizontal = 38;
  const inicio = exportado ? 100 : 29;
  const altoDisponible = Math.max(1, alto - inicio - 46);
  const anchoDisponible = Math.max(1, ancho - margenHorizontal * 2);
  return vistaEncuadrada(plano, margenHorizontal, inicio, anchoDisponible, altoDisponible, undefined, exportado);
}

/**
 * Sitúa la tarima para que el encuadre (tarima, espacio alrededor y una franja del público) llene el recuadro dado, centrado.
 * Con `mmPorMetro` la escala queda fija, como en la lámina a 1:50 o 1:100.
 */
export function vistaEncuadrada(plano: Plano, izquierda: number, arriba: number, anchoDisponible: number, altoDisponible: number,
  escalaFija?: number, documento = escalaFija !== undefined): Vista {
  const cuadro = limitesEncuadre(plano, documento), total = limitesPlano(plano);
  const escala = escalaFija ?? Math.min(anchoDisponible / (cuadro.x1 - cuadro.x0), altoDisponible / (cuadro.y1 - cuadro.y0));
  const centroX = (cuadro.x0 + cuadro.x1) / 2, centroY = (cuadro.y0 + cuadro.y1) / 2;
  const publico = -total.y0 * escala, ladoIzq = -total.x0 * escala, ladoDer = (total.x1 - plano.ancho) * escala, atras = (total.y1 - plano.fondo) * escala;
  return {
    izquierda: izquierda + anchoDisponible / 2 - centroX * escala,
    arriba: arriba + altoDisponible / 2 - (plano.fondo - centroY) * escala,
    ancho: plano.ancho * escala,
    alto: plano.fondo * escala,
    escala,
    ...(publico > 1e-6 ? { publico } : {}),
    ...(ladoIzq > 1e-6 ? { ladoIzq } : {}),
    ...(ladoDer > 1e-6 ? { ladoDer } : {}),
    ...(atras > 1e-6 ? { atras } : {}),
  };
}

function punto(vista: Vista, elemento: Elemento): Punto {
  return [vista.izquierda + elemento.x * vista.escala, vista.arriba + vista.alto - elemento.y * vista.escala];
}

export function manijaGiro(vista: Vista, elemento: Elemento) {
  const [cx, cy] = punto(vista, elemento);
  const radio = Math.max(30, Math.min(64, elemento.ancho * vista.escala / 2 + 14));
  const angulo = -elemento.giro * Math.PI / 180;
  return { cx, cy, x: cx + Math.cos(angulo) * radio, y: cy + Math.sin(angulo) * radio };
}

export function coordenadasEscenario(vista: Vista, x: number, y: number) {
  return { x: (x - vista.izquierda) / vista.escala, y: (vista.arriba + vista.alto - y) / vista.escala };
}

/** Selecciona por el centro visible de cada símbolo, incluidos los equipos desplazados para que no se tapen. */
export function elementosEnRectangulo(plano: Plano, vista: Vista, caja: Caja): string[] {
  return marcasDelPlano(plano, vista, false, false).filter(({ centro: [x, y] }) =>
    x >= caja.x && x <= caja.x + caja.ancho && y >= caja.y && y <= caja.y + caja.alto).map(({ elemento }) => elemento.id);
}

/** Una caja directa mide 30 cm: con el mínimo de los demás símbolos parecía de un metro y tapaba a quien toca. */
const minimoDeEquipo = (e: Elemento, minimo: number, impreso: boolean) => e.tipo === "di" ? minimo * (impreso ? 0.5 : 0.7) : minimo;

function marcasDelPlano(plano: Plano, vista: Vista, impreso: boolean, conFotos: boolean, seleccionado?: string): Marca[] {
  // Con muchos elementos los símbolos pequeños se achican un poco en pantalla. La impresión no cambia.
  const densidad = impreso ? 1 : Math.max(0.78, Math.min(1, 16 / Math.max(1, plano.elementos.length)));
  // El máximo sigue a la cámara, para que lo grande crezca con el escenario; el mínimo solo se encoge al alejar.
  const zoom = vista.zoom ?? 1, encuadre = vista.ancho / zoom, alejado = Math.min(1, zoom);
  const minimo = (impreso ? 40 : encuadre < 330 ? 24 : 34) * densidad * alejado;
  const maximo = (impreso ? 150 : encuadre < 330 ? 90 : 128) * densidad * zoom;
  const grupos: { ancla: Punto; miembros: { elemento: Elemento; ancla: Punto }[] }[] = [];
  for (const elemento of plano.elementos) {
    const ancla = punto(vista, elemento);
    const grupo = esEstructura(elemento.tipo) ? undefined : grupos.find(g => !esEstructura(g.miembros[0].elemento.tipo) && Math.hypot(g.ancla[0] - ancla[0], g.ancla[1] - ancla[1]) < minimo * 0.61);
    if (grupo) grupo.miembros.push({ elemento, ancla });
    else grupos.push({ ancla, miembros: [{ elemento, ancla }] });
  }
  return grupos.flatMap(grupo => {
    const orden = grupo.miembros.sort((a, b) => a.elemento.z - b.elemento.z);
    const columnas = orden.length > 4 ? Math.ceil(Math.sqrt(orden.length)) : orden.length;
    const filas = Math.ceil(orden.length / columnas);
    const minimoGrupo = impreso ? minimo : Math.max(...orden.map(({ elemento }) => minimoVisualPlanta(elemento.tipo, minimo)));
    const separacion = orden.length > 4 ? minimoGrupo * 0.95 : minimoGrupo * 1.22;
    // El orden de dibujo sigue la altura (lo de arriba tapa), pero la casilla de cada símbolo sigue su posición
    // real: de arriba abajo por filas y de izquierda a derecha, así un vecino nunca queda al otro lado.
    const porPosicion = [...orden].sort((p, q) => p.ancla[1] - q.ancla[1]);
    const casilla = new Map<Elemento, number>();
    for (let fila = 0; fila < filas; fila++) {
      porPosicion.slice(fila * columnas, (fila + 1) * columnas).sort((p, q) => p.ancla[0] - q.ancla[0])
        .forEach(({ elemento }, columna) => casilla.set(elemento, fila * columnas + columna));
    }
    return orden.map(({ elemento, ancla }) => {
      const indice = casilla.get(elemento)!;
      const centro: Punto = [
        ancla[0] + (indice % columnas - (columnas - 1) / 2) * separacion,
        ancla[1] + (Math.floor(indice / columnas) - (filas - 1) / 2) * separacion,
      ];
      // La miniatura del rótulo solo acompaña al seleccionado en pantalla; el documento usa símbolos.
      const mostrarMusicos = plano.mostrarMusicos !== false;
      const visible = musicoVisible(elemento, mostrarMusicos);
      const recurso = conFotos && !visible && !impreso && elemento.id === seleccionado ? fotoEnVista(elemento, true) : undefined;
      const fotoRotulo = recurso && !recurso.planta ? recurso.imagen : undefined;
      const piso = minimoDeEquipo(elemento, impreso ? minimo : minimoVisualPlanta(elemento.tipo, minimo), impreso);
      const limite = orden.length > 1 ? Math.max(minimoDeEquipo(elemento, minimo, impreso) * 1.15, piso) : maximo;
      const dimension: Punto = tamanoDeSimbolo(elemento, vista.escala, piso, limite, mostrarMusicos);
      const angulo = -elemento.giro * Math.PI / 180;
      const margen = orientables.has(elemento.tipo) ? 7 : 3;
      const cos = Math.abs(Math.cos(angulo)), sen = Math.abs(Math.sin(angulo));
      // Una estructura grande no bloquea las etiquetas de lo que tiene encima: solo reserva su centro.
      const ancho = esEstructura(elemento.tipo) ? 22 : dimension[0] * cos + dimension[1] * sen + margen;
      const alto = esEstructura(elemento.tipo) ? 14 : dimension[0] * sen + dimension[1] * cos + margen;
      let limites: Caja = { x: centro[0] - ancho / 2, y: centro[1] - alto / 2, ancho, alto };
      if (usaProyeccionMusico(elemento, mostrarMusicos)) {
        const { min, max } = limitesMontaje(elemento, 0, mostrarMusicos);
        const [w,h] = marcoDeMusico(elemento, mostrarMusicos);
        const esquinas = [min[0],max[0]].flatMap(x => [min[1],max[1]].map(y =>
          giroZ([x*dimension[0]/w,-y*dimension[1]/h,0], -elemento.giro)));
        const xs = esquinas.map(v => v[0]), ys = esquinas.map(v => v[1]);
        limites = { x: centro[0]+Math.min(...xs)-3, y: centro[1]+Math.min(...ys)-3,
          ancho: Math.max(...xs)-Math.min(...xs)+6, alto: Math.max(...ys)-Math.min(...ys)+6 };
      }
      return { elemento, ancla, centro, dimension, angulo, fotoRotulo, limites, mostrarMusicos };
    });
  });
}

/** La separación de los símbolos es solo gráfica: dice si la planta mueve alguno de su posición. */
export const haySimbolosSeparados = (plano: Plano, vista: Vista, impreso: boolean) => marcasDelPlano(plano, vista, impreso, false).some(separada);
const separada = ({ ancla, centro }: Marca) => Math.hypot(centro[0] - ancla[0], centro[1] - ancla[1]) > 0.5;

/** Punto en la posición real de cada equipo cuyo símbolo se separó de los vecinos. */
function dibujarPosicionesReales(ctx: CanvasRenderingContext2D, marcas: Marca[], exportado: boolean) {
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = exportado ? "#ffffff" : "#121212";
  ctx.fillStyle = exportado ? "#14273a" : "#f8f7f4";
  for (const { ancla } of marcas.filter(separada)) {
    ctx.beginPath();
    ctx.arc(...ancla, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function elementoEnPunto(plano: Plano, vista: Vista, x: number, y: number, seleccionado?: string, conFotos = true): Elemento | undefined {
  const marcas = marcasDelPlano(plano, vista, false, conFotos, seleccionado);
  const area = (marca: Marca) => marca.dimension[0] * marca.dimension[1];
  const tocadas = marcas.filter(({ centro: [cx, cy], dimension: [ancho, alto], angulo }) => {
    const dx = x - cx, dy = y - cy;
    return Math.abs(dx * Math.cos(angulo) + dy * Math.sin(angulo)) < ancho / 2 + 6 &&
      Math.abs(dy * Math.cos(angulo) - dx * Math.sin(angulo)) < alto / 2 + 6;
  });
  const marca = tocadas.find(m => m.elemento.id === seleccionado && !esEstructura(m.elemento.tipo)) ?? tocadas.sort((a, b) => area(a) - area(b))[0];
  if (marca) return marca.elemento;
  return marcas.find(({ elemento, ancla: [cx, cy] }) => {
    const [px, py] = giroZ([(x - cx) / vista.escala, (cy - y) / vista.escala, 0], -elemento.giro);
    return huellasDeEquipo(elemento, plano.mostrarMusicos).some(huella => contiene([px, py], huella.vertices));
  })?.elemento;
}

function linea(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** En pantalla, la letra de la app (tokens.css). El documento conserva la suya para no mover los textos impresos. */
export const letraDibujo = (documento: boolean) => documento ? "Inter, 'Segoe UI', sans-serif" : "'DM Sans', 'Segoe UI', system-ui, sans-serif";
const fuenteOrientacion = (documento: boolean) => `600 11px ${letraDibujo(documento)}`;
const distanciaRotuloPublico = 34;

/** Piso que rodea la tarima: el espacio alrededor y la zona de público. La tarima se pinta encima. Las medidas siguen los ejes del plano. */
function zonasDelPlano(ctx: CanvasRenderingContext2D, vista: Vista, plano: Plano, paso: number, exportado: boolean, conLineas: boolean) {
  const { izquierda, arriba, ancho, escala } = vista;
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const frente = arriba + vista.alto, derecha = izquierda + ancho;
  const px = (x: number) => izquierda + x * escala, py = (y: number) => frente - y * escala;
  const base = rectanguloAlrededor(plano), bloques = rectangulosPublico(plano);
  const inicio = px(x0), fin = px(x1), final = py(y0), techo = py(y1);
  const tinta = exportado ? "#415974" : "#aaa69d";
  const medida = (valor: number) => (valor < 0 ? "−" : "") + cota(Math.abs(valor));
  const trazar = (r: { x0: number; x1: number; y0: number; y1: number }) => ctx.rect(px(r.x0), py(r.y1), (r.x1 - r.x0) * escala, (r.y1 - r.y0) * escala);
  ctx.save();
  ctx.fillStyle = exportado ? "#fafcfe" : "#161513";
  ctx.beginPath();
  trazar(base);
  ctx.fill();
  // El público lleva un tono propio para leerse aparte del espacio de trabajo.
  ctx.fillStyle = exportado ? "#fbf5ea" : "#1d1913";
  ctx.beginPath();
  bloquesDeGente(plano).forEach(trazar);
  ctx.fill();
  const preferenciales = bloquesPreferenciales(plano);
  ctx.fillStyle = exportado ? "#f3e3c6" : "#2c2415";
  ctx.beginPath();
  preferenciales.forEach(trazar);
  ctx.fill();
  marcasDePublico(ctx, vista, plano, exportado);
  ctx.save();
  ctx.beginPath();
  [base, ...bloques].forEach(trazar);
  ctx.clip();
  ctx.strokeStyle = exportado ? "#e4eaf0" : "#24221f";
  for (let i = Math.ceil(y0 / paso); conLineas && i * paso < y1; i++) if (i * paso !== y0) linea(ctx, inicio, py(i * paso), fin, py(i * paso));
  for (let i = Math.ceil(x0 / paso); conLineas && i * paso < x1; i++) if (i * paso !== x0) linea(ctx, px(i * paso), techo, px(i * paso), final);
  ctx.restore();
  ctx.fillStyle = tinta;
  ctx.textAlign = "right";
  for (let i = Math.ceil(y0 / paso); conLineas && i * paso < y1; i++) {
    const y = i * paso, fila = py(y);
    if (y === y0) continue;
    if (y < 0 && fila - frente > 16 && final - fila > 18 || y > plano.fondo && arriba - fila > 16 && fila - techo > 24)
      ctx.fillText(medida(y), izquierda - 7, fila + 4);
  }
  if (final - frente > 16) ctx.fillText(medida(y0), izquierda - 7, final - 5);
  if (arriba - techo > 16) ctx.fillText(medida(y1), izquierda - 7, techo + 13);
  ctx.textAlign = "center";
  for (let i = Math.ceil(x0 / paso); conLineas && i * paso < x1; i++) {
    const x = i * paso, columna = px(x);
    if (x === x0) continue;
    if (x < 0 && izquierda - columna > 30 && columna - inicio > 30 || x > plano.ancho && columna - derecha > 30 && fin - columna > 30)
      ctx.fillText(medida(x), columna, frente + 16);
  }
  if (izquierda - inicio > 30) {
    // Por dentro del contorno, para que la línea no las cruce.
    ctx.textAlign = "left";
    ctx.fillText(medida(x0), inicio + 5, frente + 16);
  }
  if (fin - derecha > 30) {
    ctx.textAlign = "right";
    ctx.fillText(medida(x1), fin - 5, frente + 16);
  }
  ctx.strokeStyle = exportado ? "#6e89a5" : "#7d776e";
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  trazar(base);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = exportado ? "#b0864a" : "#8c7350";
  ctx.beginPath();
  bloques.forEach(trazar);
  if (plano.pasilloPublico) bloquesDeGente(plano).forEach(trazar);
  preferenciales.forEach(trazar);
  ctx.stroke();
  // El nombre va en la franja de delante, a la izquierda: el centro lo ocupa el rótulo FRENTE.
  const franja = preferenciales.find(r => r.y1 <= base.y0);
  const rotulo = texto("preferencial", exportado).toLocaleUpperCase("es");
  ctx.font = `600 11px ${letraDibujo(exportado)}`;
  if (franja && (franja.y1 - franja.y0) * escala > 44 && (franja.x1 - franja.x0) * escala > ctx.measureText(rotulo).width + 12) {
    ctx.textAlign = "left";
    ctx.fillStyle = exportado ? "#8a5a1a" : "#d6b27a";
    ctx.fillText(rotulo, px(Math.max(franja.x0, base.x0)) + 6, py(franja.y0) - 6);
  }
  ctx.restore();
}

/** Trama que distingue público de pie (puntos), sentado (sillas) y en mesas (círculos). Es un dibujo de textura, no una silla por persona. */
export function marcasDePublico(ctx: CanvasRenderingContext2D, vista: Vista, plano: Plano, exportado: boolean) {
  const tipo = plano.tipoPublico;
  if (!tipo) return;
  const { izquierda, escala } = vista, frente = vista.arriba + vista.alto, bloques = bloquesDeGente(plano);
  const area = bloques.reduce((suma, r) => suma + (r.x1 - r.x0) * (r.y1 - r.y0), 0) * escala * escala;
  // Con el público muy grande o muy cerca, la trama se abre para no dibujar miles de marcas.
  const paso = Math.max(tipo === "mesas" ? 30 : 15, escala / Math.sqrt(densidadDePublico(plano)) * (tipo === "mesas" ? 2 : 1), Math.sqrt(area / 5000));
  // Nadie sobre la pista de baile: ninguna marca la pisa, ni con el borde.
  const pistas = plano.elementos.filter(e => e.tipo === "pistaBaile"), holgura = (tipo === "mesas" ? 7 : 3) / escala;
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = exportado ? "#d9c29a" : "#574a33";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const r of bloques) {
    const x0 = izquierda + r.x0 * escala, x1 = izquierda + r.x1 * escala, y0 = frente - r.y1 * escala, y1 = frente - r.y0 * escala;
    const columnas = Math.floor((x1 - x0) / paso), filas = Math.floor((y1 - y0) / paso);
    for (let i = 0; i < columnas; i++) for (let j = 0; j < filas; j++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / columnas, y = y0 + (y1 - y0) * (j + 0.5) / filas;
      if (pistas.some(p => sobreTablero(p, (x - izquierda) / escala, (frente - y) / escala, holgura))) continue;
      if (tipo === "sentado") ctx.rect(x - 2.5, y - 2, 5, 4);
      else { const radio = tipo === "mesas" ? 6 : 1.7; ctx.moveTo(x + radio, y); ctx.arc(x, y, radio, 0, Math.PI * 2); }
    }
  }
  if (tipo === "mesas") ctx.stroke(); else ctx.fill();
  ctx.restore();
}

/**
 * Rótulo de la zona de público: dónde va (en la parte visible del bloque más cercano a la tarima) y qué dice.
 * Si el público sigue fuera del cuadro, lo advierte. Devuelve nada cuando no hay sitio para leerlo.
 */
export function rotuloPublico(ctx: CanvasRenderingContext2D, vista: Vista, plano: Plano, anchoLienzo: number, altoLienzo: number, exportado: boolean) {
  const bloques = rectangulosPublico(plano);
  if (!bloques.length) return;
  const { izquierda, escala } = vista, frente = vista.arriba + vista.alto;
  const pantalla = bloques.map(r => ({ x: izquierda + r.x0 * escala, y: frente - r.y1 * escala, ancho: (r.x1 - r.x0) * escala, alto: (r.y1 - r.y0) * escala }));
  // Para el anillo y el frontal, el bloque de delante; para el lateral, el único.
  const bloque = pantalla[0];
  const visible = { x: Math.max(4, bloque.x), y: Math.max(4, bloque.y), x1: Math.min(anchoLienzo - 4, bloque.x + bloque.ancho), y1: Math.min(altoLienzo - 4, bloque.y + bloque.alto) };
  if (visible.x1 - visible.x < 60 || visible.y1 - visible.y < 18) return;
  const recortado = pantalla.some(r => r.x < 0 || r.y < 0 || r.x + r.ancho > anchoLienzo || r.y + r.alto > altoLienzo);
  const titulo = texto("publico", exportado).toLocaleUpperCase("es");
  const largo = `${titulo} · ${descripcionPublico(plano, exportado)} ${conUnidad(plano.publico ?? 0)}`, corto = `${titulo} · ${conUnidad(plano.publico ?? 0)}`;
  const conAforo = textoAforo(plano, exportado) ? `${largo} · ${textoAforo(plano, exportado)}` : largo;
  const lateral = publicoALosLados(plano);
  // El público lateral suele verse como una franja alta y angosta: ahí el rótulo va en vertical.
  const vertical = lateral && visible.y1 - visible.y > visible.x1 - visible.x;
  const disponible = (vertical ? visible.y1 - visible.y : visible.x1 - visible.x) - 8;
  ctx.save();
  ctx.font = `700 ${exportado ? 13 : 12}px ${letraDibujo(exportado)}`;
  // Sin achicar la letra: si el texto completo no cabe en lo visible, va el corto; si tampoco, no se rotula.
  const nombre = [conAforo, largo].find(t => ctx.measureText(t).width <= disponible) ?? corto;
  const anchoNombre = ctx.measureText(nombre).width;
  ctx.font = `${exportado ? 12 : 11}px ${letraDibujo(exportado)}`;
  const avisoLargo = texto("fueraDeCuadro", exportado);
  const aviso = recortado && ctx.measureText(avisoLargo).width <= disponible ? avisoLargo : "";
  const ancho = Math.max(anchoNombre, aviso ? ctx.measureText(aviso).width : 0) + 4;
  ctx.restore();
  if (anchoNombre > disponible) return;
  const alto = aviso ? 30 : 16;
  if ((vertical ? visible.x1 - visible.x : visible.y1 - visible.y) < alto + 4) return;
  if (vertical) {
    // Centrado en la franja, lejos del borde de la tarima.
    const x = bloques[0].x1 <= 0 ? visible.x + 4 : visible.x1 - 4 - alto;
    return { caja: { x, y: (visible.y + visible.y1) / 2 - ancho / 2, ancho: alto, alto: ancho }, nombre, aviso, vertical };
  }
  // Pegado al borde lejano de lo visible: lejos de la tarima y de sus rótulos.
  const x = Math.max(visible.x + 4, Math.min(visible.x1 - 4 - ancho, (visible.x + visible.x1) / 2 - ancho / 2));
  const y = lateral ? (visible.y + visible.y1) / 2 - alto / 2 : visible.y1 - alto - 6;
  return { caja: { x, y, ancho, alto }, nombre, aviso, vertical };
}

export function dibujarRotuloPublico(ctx: CanvasRenderingContext2D, rotulo: NonNullable<ReturnType<typeof rotuloPublico>>, exportado: boolean) {
  const { nombre, aviso, vertical } = rotulo;
  let caja = rotulo.caja;
  ctx.save();
  ctx.textAlign = "center";
  if (vertical) {
    // Se lee de abajo arriba; lo que sigue dibuja en la caja ya girada.
    ctx.translate(caja.x, caja.y + caja.alto);
    ctx.rotate(-Math.PI / 2);
    caja = { x: 0, y: 0, ancho: caja.alto, alto: caja.ancho };
  }
  ctx.fillStyle = exportado ? "#8a5a1a" : "#d6b27a";
  ctx.font = `700 ${exportado ? 13 : 12}px ${letraDibujo(exportado)}`;
  ctx.fillText(nombre, caja.x + caja.ancho / 2, caja.y + 12, caja.ancho);
  if (aviso) {
    ctx.font = `${exportado ? 12 : 11}px ${letraDibujo(exportado)}`;
    ctx.fillText(aviso, caja.x + caja.ancho / 2, caja.y + 26, caja.ancho);
  }
  ctx.restore();
}

/** Marca del punto de escucha, igual en la planta y en 3D. */
export function dibujarEscucha(ctx: CanvasRenderingContext2D, x: number, y: number, nombre: string, impreso: boolean, documento = impreso) {
  const color = impreso ? "#8a4b00" : "#ffd27a";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.stroke();
  linea(ctx, x - 11, y, x + 11, y);
  linea(ctx, x, y - 11, x, y + 11);
  ctx.font = `700 12px ${letraDibujo(documento)}`;
  ctx.textAlign = "left";
  ctx.lineWidth = 3;
  ctx.strokeStyle = impreso ? "#ffffff" : documento ? "#0b131d" : "#121212";
  ctx.strokeText(nombre, x + 14, y - 5);
  ctx.fillStyle = color;
  ctx.fillText(nombre, x + 14, y - 5);
  ctx.restore();
}

/** Trazo del conjunto de la tarima. Todas las piezas giran igual, así que se rellenan como una sola. */
export function trazarTarima(ctx: CanvasRenderingContext2D, plano: Plano, px: (x: number) => number, py: (y: number) => number) {
  for (const poligono of poligonosTarima(plano)) {
    poligono.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y)));
    ctx.closePath();
  }
}

function rejilla(ctx: CanvasRenderingContext2D, vista: Vista, plano: Plano, exportado: boolean, conLineas = true) {
  const { izquierda, arriba, ancho, alto, escala } = vista;
  const frente = arriba + alto;
  const derecha = izquierda + ancho;
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const minimo = Math.max(1, 28 / escala, Math.max(x1 - x0, y1 - y0) / 20);
  const paso = [1, 2, 5, 10, 20, 50, 100].find(valor => valor >= minimo) ?? 100;

  ctx.font = "11px ui-monospace, monospace";
  if (tieneZonas(plano)) zonasDelPlano(ctx, vista, plano, paso, exportado, conLineas);
  // Con forma propia o pasarelas, la rejilla y el relleno siguen el contorno; la tarima rectangular se dibuja como siempre.
  const simple = tarimaSimple(plano), px2 = (x: number) => izquierda + x * escala, py2 = (y: number) => frente - y * escala;
  const contorno = () => { ctx.beginPath(); trazarTarima(ctx, plano, px2, py2); };
  ctx.fillStyle = exportado ? "#f3f7fb" : "#1c1b19";
  if (simple) ctx.fillRect(izquierda, arriba, ancho, alto);
  else { contorno(); ctx.fill(); }
  dibujarRecinto(ctx, plano, x => izquierda + x * escala, y => frente - y * escala, escala);
  ctx.strokeStyle = exportado ? "#dce3e9" : "#2a2825";
  ctx.fillStyle = exportado ? "#415974" : "#aaa69d";
  ctx.textAlign = "center";
  if (!simple && conLineas) {
    ctx.save();
    contorno(); ctx.clip();
    for (let x = Math.ceil(x0 / paso) * paso; x < x1; x += paso) if (x > 0 && x < plano.ancho) linea(ctx, px2(x), frente, px2(x), py2(y0)); else linea(ctx, px2(x), arriba, px2(x), py2(y0));
    for (let y = Math.ceil(y0 / paso) * paso; y <= 0; y += paso) linea(ctx, px2(x0), py2(y), px2(x1), py2(y));
    ctx.restore();
  }
  // Sin rejilla quedan el contorno, la línea central, el frente y las medidas totales.
  const dentro = (dibujar: () => void) => {
    if (simple) return dibujar();
    ctx.save(); contorno(); ctx.clip(); dibujar(); ctx.restore();
  };
  for (let x = paso; conLineas && x < plano.ancho; x += paso) {
    const px = izquierda + x * escala;
    dentro(() => linea(ctx, px, arriba, px, frente));
    if (derecha - px > 23) ctx.fillText(cota(x), px, frente + 16);
  }
  ctx.textAlign = "right";
  for (let y = paso; conLineas && y < plano.fondo; y += paso) {
    const py = frente - y * escala;
    dentro(() => linea(ctx, izquierda, py, derecha, py));
    if (py - arriba > 18 && frente - py > 16) ctx.fillText(cota(y), izquierda - 7, py + 4);
  }
  ctx.save();
  ctx.strokeStyle = exportado ? "#aebbc8" : "#4a463f";
  ctx.setLineDash([10, 4, 2, 4]);
  linea(ctx, izquierda + ancho / 2, arriba, izquierda + ancho / 2, frente);
  ctx.restore();
  ctx.fillStyle = exportado ? "#0067a51f" : "#4abdff24";
  if (simple) ctx.fillRect(izquierda, frente - 5, ancho, 5);
  ctx.fillStyle = exportado ? "#415974" : "#aaa69d";
  ctx.strokeStyle = exportado ? "#6e89a5" : "#7d776e";
  if (simple) ctx.strokeRect(izquierda, arriba, ancho, alto);
  const bordes = simple ? [] : bordeTarima(plano);
  const bordear = (frontales: boolean) => {
    ctx.beginPath();
    for (const { a, b, frente: f } of bordes) if (f === frontales) { ctx.moveTo(px2(a[0]), py2(a[1])); ctx.lineTo(px2(b[0]), py2(b[1])); }
    ctx.stroke();
  };
  if (!simple) bordear(false);
  ctx.strokeStyle = exportado ? "#0067a5" : "#00b4ff";
  ctx.lineWidth = 3;
  if (simple) linea(ctx, izquierda, frente, derecha, frente);
  else { ctx.save(); ctx.lineCap = "round"; bordear(true); ctx.restore(); }
  ctx.lineWidth = 1;
  ctx.textAlign = "center";
  ctx.fillText("0", izquierda, frente + 16);
  if (ancho > 26) ctx.fillText(cota(plano.ancho), derecha, frente + 16);
  ctx.textAlign = "right";
  ctx.fillText(cota(plano.fondo), izquierda - 7, arriba + 4);
  ctx.textAlign = "center";
  ctx.font = fuenteOrientacion(exportado);
  ctx.fillText(texto("fondo", exportado), izquierda + ancho / 2, arriba - 10);
  ctx.fillStyle = exportado ? "#004f80" : "#00b4ff";
  ctx.fillText(rotuloFrente(plano, exportado), izquierda + ancho / 2, frente - avanceDelCentro(plano) * escala + distanciaRotuloPublico);
  // Izquierda y derecha se leen desde el público.
  if (ancho > (exportado ? 520 : 300)) {
    ctx.textAlign = "left";
    ctx.fillText(texto("izquierda", exportado), izquierda, frente + 34);
    ctx.textAlign = "right";
    ctx.fillText(texto("derecha", exportado), derecha, frente + 34);
  }
}

function marcador(ctx: CanvasRenderingContext2D, marca: Marca, seleccionado: boolean, exportado: boolean, conFotos: boolean,
  equipoDeFoto = marca.elemento) {
  const { elemento, centro, dimension: [ancho, alto], angulo } = marca;
  const color = colorDePlano(elemento.tipo, exportado);
  const propia = conFotos && !musicoVisible(elemento, marca.mostrarMusicos) && !usaProyeccionMusico(elemento, marca.mostrarMusicos) ? fotoDeEquipo(equipoDeFoto, true) : undefined;
  ctx.save();
  ctx.translate(...centro);
  ctx.rotate(angulo);
  if (seleccionado) {
    ctx.beginPath();
    ctx.roundRect(-ancho / 2 - 5, -alto / 2 - 5, ancho + 10, alto + 10, 7);
    ctx.fillStyle = "#00b4ff22";
    ctx.fill();
    ctx.strokeStyle = "#00b4ff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Una foto desde arriba añadida por el usuario reemplaza al símbolo.
  if (propia?.propia && propia.planta) {
    const { imagen } = propia;
    const escala = Math.min(ancho / imagen.naturalWidth, alto / imagen.naturalHeight);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imagen, -imagen.naturalWidth * escala / 2, -imagen.naturalHeight * escala / 2, imagen.naturalWidth * escala, imagen.naturalHeight * escala);
  } else dibujarSimbolo(ctx, elemento, ancho, alto, { color, impreso: exportado }, marca.mostrarMusicos);
  if (orientables.has(elemento.tipo)) {
    ctx.beginPath();
    ctx.moveTo(-4, alto / 2 + 2);
    ctx.lineTo(0, alto / 2 + 7);
    ctx.lineTo(4, alto / 2 + 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

const coloresGrupo = ["#e6c35a", "#c58cf0", "#5fd0b0", "#f08a5f"];
const coloresGrupoImpreso = ["#8a6a00", "#7a3fa0", "#13705a", "#a03d1f"];

/** Color de un grupo, el mismo en la planta y en 3D: se asigna por orden de aparición entre los elementos. */
export function colorDeGrupo(elementos: Elemento[], nombre: string, impreso = false) {
  const orden = [...new Set(elementos.flatMap(elemento => (elemento.grupo ? [elemento.grupo] : [])))];
  return (impreso ? coloresGrupoImpreso : coloresGrupo)[Math.max(0, orden.indexOf(nombre)) % coloresGrupo.length];
}

/** Largo máximo, en píxeles, de la guía entre el marco de un grupo y su rótulo. */
const GUIA_GRUPO = 70;

/**
 * Lugar del rótulo de un grupo: pegado al marco si cabe; si no, el hueco libre más cercano.
 * Con la planta muy llena puede quedar sobre un equipo, pero nunca sobre el rótulo de otro grupo mientras haya dónde ponerlo.
 */
export function situarRotuloDeGrupo(marco: Caja, ancho: number, alto: number, anchoLienzo: number,
  zona: { arriba: number; abajo: number }, ocupadas: Caja[], otrosRotulos: Caja[]): Caja {
  const candidatos = [marco.y - alto, marco.y + marco.alto + 2, marco.y + 3].map(y => ({ x: Math.max(4, marco.x), y, ancho, alto }));
  const x = marco.x + marco.ancho / 2, y = marco.y;
  return candidatos.find(c => !ocupadas.some(otra => seCruzan(c, otra)))
    ?? situarEtiqueta(x, y, ancho, alto, anchoLienzo, zona, ocupadas, GUIA_GRUPO)
    ?? candidatos.find(c => !otrosRotulos.some(otra => seCruzan(c, otra)))
    ?? situarEtiqueta(x, y, ancho, alto, anchoLienzo, zona, otrosRotulos)
    ?? candidatos[0];
}

/**
 * Dibuja el marco punteado de cada grupo de dos o más elementos y devuelve sus rótulos, para pintarlos al final, encima de las miniaturas.
 * Cada rótulo busca un hueco libre y lo reserva para que las etiquetas no lo tapen.
 */
function marcosDeGrupos(ctx: CanvasRenderingContext2D, vista: Vista, plano: Plano, marcas: Marca[], ocupadas: Caja[], exportado: boolean,
  anchoLienzo: number, zona: { arriba: number; abajo: number }): (() => void)[] {
  const rotulos: (() => void)[] = [];
  const guias: (() => void)[] = [];
  const cajas: Caja[] = [];
  const nombres = [...new Set(plano.elementos.flatMap(elemento => (elemento.grupo ? [elemento.grupo] : [])))];
  nombres.forEach(nombre => {
    const miembros = marcas.filter(marca => marca.elemento.grupo === nombre);
    if (miembros.length < 2) return;
    const margen = 7;
    const x0 = Math.min(...miembros.map(m => m.limites.x)) - margen, y0 = Math.min(...miembros.map(m => m.limites.y)) - margen;
    const x1 = Math.max(...miembros.map(m => m.limites.x + m.limites.ancho)) + margen, y1 = Math.max(...miembros.map(m => m.limites.y + m.limites.alto)) + margen;
    const color = colorDeGrupo(plano.elementos, nombre, exportado);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color + (exportado ? "10" : "14");
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 8);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `700 ${exportado ? 14 : 12}px ${letraDibujo(exportado)}`;
    const ancho = ctx.measureText(nombre).width + 12, alto = exportado ? 20 : 18;
    ctx.restore();
    const etiqueta = situarRotuloDeGrupo({ x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 }, ancho, alto, anchoLienzo, zona, ocupadas, cajas);
    ocupadas.push(etiqueta);
    cajas.push(etiqueta);
    // Guía desde el borde del marco hasta el rótulo, solo si quedó separado.
    const desde: Punto = [Math.max(x0, Math.min(x1, etiqueta.x + ancho / 2)), Math.max(y0, Math.min(y1, etiqueta.y + alto / 2))];
    const hasta: Punto = [Math.max(etiqueta.x, Math.min(etiqueta.x + ancho, desde[0])), Math.max(etiqueta.y, Math.min(etiqueta.y + alto, desde[1]))];
    if (distanciaEntre(desde, hasta) > 4) guias.push(() => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      linea(ctx, ...desde, ...hasta);
      ctx.restore();
    });
    rotulos.push(() => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(etiqueta.x, etiqueta.y, ancho, alto, 4);
      ctx.fill();
      ctx.fillStyle = exportado ? "#ffffff" : "#121212";
      ctx.font = `700 ${exportado ? 14 : 12}px ${letraDibujo(exportado)}`;
      ctx.textAlign = "left";
      ctx.fillText(nombre, etiqueta.x + 6, etiqueta.y + alto * 0.7, ancho - 8);
      ctx.restore();
    });
  });
  // Las guías van debajo de todos los rótulos.
  return [...guias, ...rotulos];
}

function dibujarArea(ctx: CanvasRenderingContext2D, vista: Vista, area: AreaImpresion) {
  const x = vista.izquierda + area.x * vista.escala;
  const y = vista.arriba + vista.alto - (area.y + area.fondo) * vista.escala;
  const ancho = area.ancho * vista.escala, alto = area.fondo * vista.escala;
  ctx.save();
  ctx.fillStyle = "#00b4ff14";
  ctx.strokeStyle = "#00b4ff";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 5]);
  ctx.fillRect(x, y, ancho, alto);
  ctx.strokeRect(x, y, ancho, alto);
  ctx.setLineDash([]);
  const texto = `${cota(area.ancho)} × ${cota(area.fondo)}`;
  ctx.font = `700 12px ${letraDibujo(false)}`;
  const w = ctx.measureText(texto).width + 12;
  ctx.fillStyle = "#00b4ff";
  ctx.fillRect(x, y - 18, w, 18);
  ctx.fillStyle = "#121212";
  ctx.textAlign = "left";
  ctx.fillText(texto, x + 6, y - 5);
  ctx.restore();
}

function dibujarMedicion(ctx: CanvasRenderingContext2D, vista: Vista, { a, b }: Medicion, ancho: number, alto: number) {
  const px = (punto: readonly [number, number]): Punto => [vista.izquierda + punto[0] * vista.escala, vista.arriba + vista.alto - punto[1] * vista.escala];
  const [ax, ay] = px(a);
  ctx.save();
  ctx.strokeStyle = "#ffd27a";
  ctx.fillStyle = "#ffd27a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ax, ay, 4, 0, Math.PI * 2);
  ctx.fill();
  if (b) {
    const [bx, by] = px(b);
    ctx.setLineDash([6, 4]);
    linea(ctx, ax, ay, bx, by);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
    const texto = `${conUnidad(distanciaEntre(a, b))}  (Δx ${cota(Math.abs(b[0] - a[0]))} · Δy ${cota(Math.abs(b[1] - a[1]))})`;
    ctx.font = `700 12px ${letraDibujo(false)}`;
    const w = ctx.measureText(texto).width + 14;
    const x = Math.max(4, Math.min(ancho - w - 4, vista.izquierda + vista.ancho + (vista.ladoDer ?? 0) - w, (ax + bx) / 2 - w / 2));
    const y = Math.max(4, vista.arriba - (vista.atras ?? 0) + 2, Math.min(alto - 24, vista.arriba + vista.alto + (vista.publico ?? 0) - 24, (ay + by) / 2 - 26));
    ctx.fillStyle = "#1c1b19";
    ctx.beginPath();
    ctx.roundRect(x, y, w, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd27a";
    ctx.textAlign = "left";
    ctx.fillText(texto, x + 7, y + 14);
  }
  ctx.restore();
}

// Cada borde de un obstáculo abre una fila o columna candidata. La más cercana
// mantiene la guía corta sin limitar la búsqueda a los vecinos inmediatos.
export function situarEtiqueta(x: number, y: number, ancho: number, alto: number, anchoLienzo: number,
  zona: { arriba: number; abajo: number }, ocupadas: Caja[], guiaMaxima = Infinity): Caja | undefined {
  const margen = 3, izquierda = 4, derecha = anchoLienzo - ancho - 4;
  const inicio = zona.arriba, fin = zona.abajo - alto;
  if (derecha < izquierda || fin < inicio) return;
  const preferidaX = Math.max(izquierda, Math.min(derecha, x - ancho / 2));
  const preferidaY = Math.max(inicio, Math.min(fin, y - alto / 2));
  const filas = new Set([preferidaY, inicio, fin]);
  for (const r of ocupadas) { filas.add(r.y - margen - alto); filas.add(r.y + r.alto + margen); }
  let mejor: Caja | undefined, distancia = Infinity;
  for (const fila of filas) {
    if (fila < inicio || fila > fin || (fila - preferidaY) ** 2 >= distancia) continue;
    const bloqueos = ocupadas.filter(r => fila < r.y + r.alto + margen && fila + alto > r.y - margen);
    const columnas = [preferidaX, izquierda, derecha];
    for (const r of bloqueos) columnas.push(r.x - margen - ancho, r.x + r.ancho + margen);
    for (const columna of columnas) {
      if (columna < izquierda || columna > derecha) continue;
      const costo = (columna - preferidaX) ** 2 + (fila - preferidaY) ** 2;
      if (costo >= distancia || bloqueos.some(r => columna < r.x + r.ancho + margen && columna + ancho > r.x - margen)) continue;
      // Un hueco que obligue a una guía más larga que la permitida no sirve.
      if (Math.hypot(Math.max(columna - x, 0, x - columna - ancho), Math.max(fila - y, 0, y - fila - alto)) > guiaMaxima) continue;
      mejor = { x: columna, y: fila, ancho, alto };
      distancia = costo;
    }
  }
  return mejor;
}

/** Largo máximo, en píxeles, de la guía de una etiqueta en pantalla. */
const GUIA_MAXIMA = 60;

export function rotuloDeEquipoEnPlanta(elemento: Elemento, seleccionado = false, enDocumento = false) {
  const tipo = tipos[elemento.tipo].nombre;
  const modelo = elemento.modeloComercial || referenciaDeEquipo(elemento)?.nombre || "";
  const etiqueta = elemento.etiqueta.trim();
  const nombre = traducirNombre(etiqueta && etiqueta !== modelo ? etiqueta : tipo, enDocumento);
  const detalle = seleccionado
    ? [modelo, elemento.z ? `Z ${conUnidad(elemento.z)}` : ""].filter(Boolean).join(" · ")
    : "";
  return { nombre, detalle, canales: canalesDeHoja(elemento.entradas) };
}

function textoEnAncho(ctx: CanvasRenderingContext2D, texto: string, ancho: number) {
  if (ctx.measureText(texto).width <= ancho) return texto;
  const letras = Array.from(texto);
  while (letras.length && ctx.measureText(letras.join("").trimEnd() + "…").width > ancho) letras.pop();
  return letras.length ? letras.join("").trimEnd() + "…" : "";
}

function dibujarEtiqueta(ctx: CanvasRenderingContext2D, vista: Vista, anchoLienzo: number, altoLienzo: number, marca: Marca, ocupadas: Caja[], exportado: boolean, seleccionado: boolean) {
  const { centro: [x, y], elemento, limites } = marca;
  const { nombre, detalle, canales } = rotuloDeEquipoEnPlanta(elemento, seleccionado, exportado);
  const fotoRotulo = seleccionado ? marca.fotoRotulo : undefined;
  const fuente = `600 ${exportado ? 14 : anchoLienzo < 460 ? 11 : 12}px ${letraDibujo(exportado)}`;
  const fuenteDetalle = `500 ${exportado ? 12 : 10}px ${letraDibujo(exportado)}`;
  const fuenteCanal = `700 ${exportado ? 12 : 10}px ${letraDibujo(exportado)}`;
  ctx.save();
  const inicioTexto = fotoRotulo ? 31 : 10;
  ctx.font = fuenteCanal;
  const anchoCanal = canales ? ctx.measureText(canales).width + 10 : 0;
  ctx.font = fuenteDetalle;
  const anchoDetalle = detalle ? ctx.measureText(detalle).width : 0;
  ctx.font = fuente;
  const anchoNombre = ctx.measureText(nombre).width;
  const alto = detalle ? 33 : fotoRotulo ? 24 : exportado ? 21 : 18;
  const ancho = Math.min(inicioTexto + Math.max(anchoNombre + (canales ? anchoCanal + 5 : 0), anchoDetalle) + 6, anchoLienzo - 12);
  const zona = {
    arriba: exportado ? 87 : 5,
    abajo: Math.min(altoLienzo - 4, vista.arriba + vista.alto + (vista.publico ?? 0) + 4),
  };
  const alcance = exportado || seleccionado ? Infinity : GUIA_MAXIMA;
  let caja = situarEtiqueta(x, y, ancho, alto, anchoLienzo, zona, ocupadas, alcance);
  const soloCanal = !caja && Boolean(canales) && !seleccionado;
  if (soloCanal) caja = situarEtiqueta(x, y, anchoCanal + 9, 18, anchoLienzo, zona, ocupadas, alcance + 28);
  if (!caja) { ctx.restore(); return; }
  ocupadas.push(caja);
  const anchoCaja = caja.ancho, altoCaja = caja.alto;
  const acento = colorDePlano(elemento.tipo, exportado);
  ctx.strokeStyle = exportado ? "#617180" : "#7d776e";
  ctx.lineWidth = seleccionado ? 1.15 : 0.85;
  const destinoX = Math.max(caja.x, Math.min(caja.x + anchoCaja, x));
  const destinoY = Math.max(caja.y, Math.min(caja.y + altoCaja, y));
  const dx = destinoX - x, dy = destinoY - y;
  // En los símbolos irregulares la guía entra unos píxeles en la silueta.
  const fraccion = Math.min(1, .72 / Math.max(Math.abs(dx) / (limites.ancho / 2), Math.abs(dy) / (limites.alto / 2)));
  linea(ctx, x + dx * fraccion, y + dy * fraccion, destinoX, destinoY);
  ctx.beginPath();
  ctx.roundRect(caja.x, caja.y, anchoCaja, altoCaja, 4);
  ctx.fillStyle = exportado ? "#ffffff" : seleccionado ? "#1c1b19" : "#121212";
  ctx.fill();
  ctx.strokeStyle = seleccionado ? "#00b4ff" : exportado ? "#a9b5bf" : "#4a463f";
  ctx.stroke();
  ctx.fillStyle = acento;
  if (!soloCanal) ctx.fillRect(caja.x + 4, caja.y + 5, 2, detalle ? 10 : altoCaja - 10);
  if (fotoRotulo) {
    const escala = Math.min(19 / fotoRotulo.naturalWidth, (alto - 4) / fotoRotulo.naturalHeight);
    const w = fotoRotulo.naturalWidth * escala, h = fotoRotulo.naturalHeight * escala;
    ctx.drawImage(fotoRotulo, caja.x + 10 + (19 - w) / 2, caja.y + (alto - h) / 2, w, h);
  }
  const yPrincipal = caja.y + (detalle ? 10 : altoCaja / 2);
  ctx.textBaseline = "middle";
  if (!soloCanal) {
    ctx.fillStyle = exportado ? "#14273a" : "#f8f7f4";
    ctx.textAlign = "left";
    const w = anchoCaja - inicioTexto - 6 - (anchoCanal ? anchoCanal + 5 : 0);
    ctx.fillText(textoEnAncho(ctx, nombre, w), caja.x + inicioTexto, yPrincipal);
  }
  if (canales) {
    const xCanal = caja.x + anchoCaja - anchoCanal - (soloCanal ? 4 : 3);
    ctx.fillStyle = exportado ? "#edf0f3" : "#34312d";
    ctx.beginPath();
    ctx.roundRect(xCanal, yPrincipal - 6.5, anchoCanal, 13, 3);
    ctx.fill();
    ctx.font = fuenteCanal;
    ctx.fillStyle = exportado ? "#14273a" : "#f8f7f4";
    ctx.textAlign = "center";
    ctx.fillText(canales, xCanal + anchoCanal / 2, yPrincipal);
  }
  if (detalle) {
    ctx.font = fuenteDetalle;
    ctx.textAlign = "left";
    ctx.fillStyle = exportado ? "#415974" : "#aaa69d";
    ctx.fillText(textoEnAncho(ctx, detalle, anchoCaja - inicioTexto - 6), caja.x + inicioTexto, caja.y + 24);
  }
  ctx.restore();
}

interface EdicionPlanta {
  camara: CamaraPlanta;
  seleccion: ReadonlySet<string>;
  rectangulo?: Caja;
  mostrarGiro: boolean;
  arrastrados?: ReadonlySet<string>;
  cotaPrevia?: CotaPlanta;
  inicioCota?: readonly [number, number];
  /** Rótulos de los equipos no seleccionados (en pantalla). Por defecto, sí. */
  rotulos?: boolean;
  /** Líneas de la rejilla de medidas (en pantalla). Por defecto, sí. */
  rejilla?: boolean;
  /** Modo Simple: un nombre con canales por músico o instrumento, sin marcos de grupo ni rótulos de accesorios. */
  esencial?: boolean;
}

function dibujarReferenciaHoja(ctx: CanvasRenderingContext2D, marca: Marca, letra: string, ancho: number, alto: number, ocupadas: Caja[]) {
  const [x, y] = marca.centro;
  const canales = canalesDeHoja(marca.elemento.entradas);
  ctx.save();
  ctx.font = "bold 13px Arial";
  const anchoLetra = Math.max(19, ctx.measureText(letra).width + 9);
  // Si la letra ya es el canal, no se repite.
  const anchoCanales = canales && canales !== letra ? ctx.measureText(canales).width + 11 : 0;
  const w = anchoLetra + anchoCanales, h = 17;
  const caja = situarEtiqueta(x, y, w, h, ancho, { arriba: 2, abajo: alto - 2 }, ocupadas) ?? {
    x: Math.max(1, Math.min(ancho - w, x - w / 2)), y: Math.max(1, Math.min(alto - h, y)), ancho: w, alto: h,
  };
  ocupadas.push(caja);
  const { x: izq, y: cima } = caja;
  ctx.strokeStyle = "#35495a";
  ctx.lineWidth = 1;
  linea(ctx, x, y, Math.max(izq, Math.min(izq + w, x)), Math.max(cima, Math.min(cima + h, y)));
  ctx.fillStyle = "#203b4a";
  ctx.fillRect(izq, cima, anchoLetra, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "white";
  ctx.fillText(letra, izq + anchoLetra / 2, cima + h / 2);
  if (anchoCanales) {
    ctx.fillRect(izq + anchoLetra, cima, anchoCanales, h);
    ctx.strokeRect(izq + anchoLetra, cima + 0.5, anchoCanales - 0.5, h - 1);
    ctx.fillStyle = "#14273a";
    ctx.fillText(canales, izq + anchoLetra + anchoCanales / 2, cima + h / 2);
  }
  ctx.restore();
}

export function dibujarPlano(ctx: CanvasRenderingContext2D, plano: Plano, ancho: number, alto: number, seleccionado?: string,
  exportado = false, conFotos = true, medicion?: Medicion, area?: AreaImpresion, edicion?: EdicionPlanta,
  hoja?: { vista: Vista; referencias: ReadonlyMap<string, ReferenciaHoja> }, encimados: readonly (readonly [string, string])[] = []) {
  const base = hoja?.vista ?? vistaPlano(plano, ancho, alto, exportado);
  const vista = !exportado && edicion ? aplicarCamara(base, ancho, alto, edicion.camara) : base;
  ctx.fillStyle = exportado ? "#ffffff" : "#121212";
  ctx.fillRect(0, 0, ancho, alto);
  if (exportado && !hoja) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#14273a";
    ctx.font = "700 29px Inter, 'Segoe UI', sans-serif";
    ctx.fillText(plano.nombre.trim() || doc("tituloPlano"), 38, 42, ancho - 76);
    ctx.fillStyle = "#415974";
    ctx.font = "16px Inter, 'Segoe UI', sans-serif";
    ctx.fillText(`M-Sound · ${dimensionesDelPlano(plano, true)}${plano.areaImpresion ? ` · ${doc("areaDesde")} (${cota(plano.areaImpresion.x)}; ${cota(plano.areaImpresion.y)})` : ""}`, 38, 67);
  }
  rejilla(ctx, vista, plano, exportado, exportado || edicion?.rejilla !== false);
  if (plano.capas && !plano.capas.length) {
    ctx.save();
    ctx.fillStyle = exportado ? "#8a4b00" : "#ffd27a";
    ctx.font = `700 ${exportado ? 16 : 13}px ${letraDibujo(exportado)}`;
    ctx.textAlign = "center";
    ctx.fillText(texto("capasOcultas", exportado), vista.izquierda + vista.ancho / 2, vista.arriba + vista.alto / 2, vista.ancho - 16);
    ctx.restore();
  }
  const rutas = ajustesCableado(plano).visible ? rutasDeCableado(plano) : [];
  const colores = exportado ? ["#60438a", "#1d665f", "#8a502a", "#305884"] : ["#c9a6f6", "#79d9c7", "#ffc18b", "#89c3ff"];
  const marcas = marcasDelPlano(plano, vista, exportado, conFotos, seleccionado);
  for (const { elemento, ancla, centro } of marcas) {
    if (centro[0] !== ancla[0] || centro[1] !== ancla[1]) {
      ctx.strokeStyle = colorDePlano(elemento.tipo, exportado) + "a0";
      ctx.lineWidth = 1;
      linea(ctx, ...ancla, ...centro);
    }
  }
  const ocupadas = marcas.map(marca => marca.limites);
  const publico = rotuloPublico(ctx, vista, plano, ancho, alto, exportado);
  if (publico) {
    dibujarRotuloPublico(ctx, publico, exportado);
    ocupadas.push(publico.caja);
  }
  // El rótulo FONDO queda reservado para que ninguna etiqueta lo tape.
  ocupadas.push({ x: vista.izquierda + vista.ancho / 2 - 26, y: vista.arriba - 24, ancho: 52, alto: 18 });
  if (hoja || tieneZonas(plano)) {
    ctx.save();
    ctx.font = fuenteOrientacion(exportado);
    const ancho = ctx.measureText(rotuloFrente(plano, exportado)).width;
    ctx.restore();
    const base = vista.arriba + vista.alto - avanceDelCentro(plano) * vista.escala + distanciaRotuloPublico;
    ocupadas.push({ x: vista.izquierda + (vista.ancho - ancho) / 2, y: base - 12, ancho, alto: 16 });
  }
  // El recorte de impresión cambia el origen del plano, así que ahí no se marca la escucha.
  const escucha = plano.areaImpresion && exportado ? undefined : plano.retardos?.escucha;
  const puntoEscucha = escucha && proyectarEnPlanta(vista, [escucha.x, escucha.y]);
  if (puntoEscucha) ocupadas.push({ x: puntoEscucha[0] - 12, y: puntoEscucha[1] - 18, ancho: 80, alto: 30 });
  const esencial = !exportado && edicion?.esencial === true;
  const rotulosDeGrupo = esencial ? [] : marcosDeGrupos(ctx, vista, plano, marcas, ocupadas, exportado, ancho,
    { arriba: exportado && !hoja ? 87 : 4, abajo: alto - 4 });
  const elegido = marcas.find(({ elemento }) => elemento.id === seleccionado);
  const capa = (marca: Marca) => (marca.elemento.tipo === "tarima" || sePisa(marca.elemento.tipo) ? 0 : esEstructura(marca.elemento.tipo) ? 1 : 2);
  const enOrden = [...marcas].sort((a, b) => capa(a) - capa(b) || a.elemento.z - b.elemento.z);
  const dibujarMarca = (marca: Marca) => marcador(ctx, marca, !exportado && edicion?.seleccion.has(marca.elemento.id) === true,
    exportado, conFotos, hoja?.referencias.get(marca.elemento.id)?.equipo);
  for (const marca of enOrden) if (marca !== elegido && capa(marca) < 2) dibujarMarca(marca);
  const pistas = rutas.map(ruta => ({ ...ruta, puntos: ruta.puntos.map(p => proyectarEnPlanta(vista, p)) }));
  ctx.save();
  ctx.lineWidth = exportado ? 1.35 : 1.55;
  ctx.setLineDash([4, 3]);
  for (const { puntos, color } of pistas) {
    ctx.strokeStyle = colores[color % colores.length];
    trazo(ctx, puntos);
  }
  ctx.restore();
  for (const marca of enOrden) if (marca !== elegido && capa(marca) === 2) dibujarMarca(marca);
  if (puntoEscucha) dibujarEscucha(ctx, ...puntoEscucha, texto("escucha", exportado), exportado);
  if (elegido) {
    marcador(ctx, elegido, true, exportado, conFotos);
  }
  const etiqueta = (punto: readonly [number, number], nombre: string, color: string, fondo: string, evitar = false, reservar = false) => {
    if (punto[0] < 0 || punto[0] > ancho || punto[1] < 0 || punto[1] > alto) return;
    ctx.save();
    ctx.font = `700 ${exportado ? 12 : 11}px ${letraDibujo(exportado)}`;
    const w = Math.min(ctx.measureText(nombre).width + 12, ancho - 8, 240);
    const h = 16;
    const caja = evitar ? situarEtiqueta(...punto, w, h, ancho, { arriba: exportado && !hoja ? 92 : 4, abajo: alto - 4 }, ocupadas, 40) : {
      x: Math.max(4, Math.min(ancho - w - 4, punto[0] - w / 2)), y: Math.max(4, Math.min(alto - h - 4, punto[1] - h / 2)), ancho: w, alto: h,
    };
    if (caja && w > 12) {
      if (evitar || reservar) ocupadas.push(caja);
      ctx.fillStyle = fondo;
      ctx.fillRect(caja.x, caja.y, w, h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(caja.x, caja.y, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = color;
      ctx.fillText(nombre, caja.x + w / 2, caja.y + h / 2, w - 8);
    }
    ctx.restore();
  };
  dibujarPosicionesReales(ctx, marcas, exportado);
  const anclas = new Map(marcas.map(({ elemento, ancla }) => [elemento.id, ancla]));
  const choques: Punto[] = [];
  for (const [a, b] of encimados) {
    const pa = anclas.get(a), pb = anclas.get(b);
    if (!pa || !pb) continue;
    const medio: Punto = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
    // Varios pares en el mismo sitio llevan una sola marca.
    if (!choques.some(otro => distanciaEntre(otro, medio) < 18)) choques.push(medio);
  }
  const rojo = exportado ? "#b3261e" : "#ff8a7a";
  for (const medio of choques) {
    ctx.save();
    ctx.strokeStyle = rojo;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(...medio, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ocupadas.push({ x: medio[0] - 10, y: medio[1] - 10, ancho: 20, alto: 20 });
  }
  for (const medio of esencial ? [] : choques) etiqueta(medio, texto("choque", exportado), rojo, exportado ? "#ffffff" : "#121212", true);
  for (const { puntos, canales, color } of pistas) {
    const tramos = puntos.slice(1).map((b, i) => ({ a: puntos[i], b, largo: distanciaEntre(puntos[i], b) }));
    const { a, b } = tramos.reduce((mejor, tramo) => tramo.largo > mejor.largo ? tramo : mejor);
    const ancla = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
    etiqueta(ancla, "CH " + canales, colores[color % colores.length], exportado ? "#ffffff" : "#121212", true);
  }
  const cotas = plano.ocultarCotas ? [] : plano.cotas ?? [];
  for (const cota of cotas) {
    dibujarCota(ctx, vista, cota, exportado, conUnidad, (punto, nombre, color, fondo) => etiqueta(punto, nombre, color, fondo, false, true));
  }
  // Con los rótulos apagados en pantalla, solo el equipo seleccionado lleva el suyo (igual que en 3D).
  const conRotulos = exportado || edicion?.rotulos !== false;
  const rotulable = ({ limites }: Marca) => exportado || seCruzan(limites, { x: -8, y: -8, ancho: ancho + 16, alto: alto + 16 });
  if (!hoja && elegido && rotulable(elegido)) {
    dibujarEtiqueta(ctx, vista, ancho, alto, elegido, ocupadas, exportado, true);
  }
  const ordenDeRotulos = hoja ? marcas : [...marcas].sort((a, b) => Number(b.elemento.entradas.length > 0) - Number(a.elemento.entradas.length > 0));
  if (esencial && conRotulos) {
    const nombrados = new Set<string>(elegido?.elemento.grupo ? [elegido.elemento.grupo] : []);
    for (const marca of [...marcas].sort((a, b) => Number(esPrincipal(b.elemento)) - Number(esPrincipal(a.elemento)))) {
      const { grupo } = marca.elemento;
      // Solo instrumentos: lo demás (PA, cuñas, micrófonos, estructuras) se reconoce por su dibujo.
      if (!esPrincipal(marca.elemento) || (grupo ? nombrados.has(grupo) : marca === elegido)) continue;
      if (grupo) nombrados.add(grupo);
      const suyos = grupo ? plano.elementos.filter(e => e.grupo === grupo) : [marca.elemento];
      const canales = canalesDeHoja(suyos.flatMap(e => e.entradas));
      const nombre = [grupo ?? etiquetaElemento(marca.elemento), canales].filter(Boolean).join(" · ");
      etiqueta([marca.centro[0], marca.limites.y + marca.limites.alto + 11], nombre, "#f2f2f2", "#121212", true);
    }
  }
  for (const marca of esencial ? [] : ordenDeRotulos) {
    if (hoja) {
      const letra = hoja.referencias.get(marca.elemento.id)?.letra;
      if (letra) dibujarReferenciaHoja(ctx, marca, letra, ancho, alto, ocupadas);
    } else if (conRotulos && marca !== elegido && rotulable(marca)) dibujarEtiqueta(ctx, vista, ancho, alto, marca, ocupadas, exportado, false);
  }
  for (const rotulo of rotulosDeGrupo) rotulo();
  if (!exportado && edicion?.cotaPrevia) dibujarCota(ctx, vista, edicion.cotaPrevia, false, conUnidad, etiqueta, true);
  if (!exportado && edicion?.inicioCota && !edicion.cotaPrevia) dibujarMedicion(ctx, vista, { a: edicion.inicioCota }, ancho, alto);
  if (!exportado && edicion?.arrastrados) {
    const ayudas = guiasDeArrastre(plano, edicion.arrastrados, vista.escala);
    if (ayudas) dibujarGuias(ctx, vista, ayudas, conUnidad, etiqueta);
  }
  if (medicion && !exportado) dibujarMedicion(ctx, vista, medicion, ancho, alto);
  if (area && !exportado) dibujarArea(ctx, vista, area);
  if (elegido && !exportado && musicoVisible(elegido.elemento,elegido.mostrarMusicos)) {
    const e = elegido.elemento, margen = (e.musico?.interpretacion?.margen ?? 0)/100;
    if (margen > 0) {
      const { min,max } = limitesMontaje(e), s = vista.escala;
      ctx.save();
      ctx.translate(...punto(vista,e));
      ctx.rotate(-e.giro*Math.PI/180);
      ctx.strokeStyle = "#00b4ff"; ctx.lineWidth = 1.5; ctx.setLineDash([5,4]);
      ctx.strokeRect((min[0]-margen)*s,(-max[1]-margen)*s,(max[0]-min[0]+2*margen)*s,(max[1]-min[1]+2*margen)*s);
      ctx.restore();
    }
  }
  if (elegido && !exportado && edicion?.mostrarGiro !== false) {
    const { cx, cy, x, y } = manijaGiro(vista, elegido.elemento);
    ctx.save();
    ctx.strokeStyle = "#00b4ff";
    ctx.lineWidth = 1.5;
    linea(ctx, cx, cy, x, y);
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#121212";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (!exportado && edicion?.rectangulo) {
    const { x, y, ancho, alto } = edicion.rectangulo;
    ctx.save();
    ctx.fillStyle = "#00b4ff22";
    ctx.strokeStyle = "#00b4ff";
    ctx.setLineDash([5, 3]);
    ctx.fillRect(x, y, ancho, alto);
    ctx.strokeRect(x, y, ancho, alto);
    ctx.restore();
  }
}
