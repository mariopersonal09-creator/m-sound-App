import { equipo } from "./stage-plot-equipo.ts";
import { altoColgado } from "./stage-plot-colgado.ts";
import { doc, etiquetaDocumento, idiomaActual, traducirNombre } from "./stage-plot-idioma.ts";
import { conUnidad } from "./stage-plot-lienzo.ts";
import { tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { rectangulosPasarelas } from "./stage-plot-tarima.ts";
import { colorDePlano } from "./stage-plot-simbolos.ts";

export type LadoElevacion = "frente" | "lateral";
/** Altura que se acota al margen, en metros desde el piso del lugar. */
export interface Nivel { texto: string; altura: number; desde: number }
interface Tramo { desde: number; hasta: number; texto: string }
type Trazado = { silueta: [number, number][][]; profundidad: number }[];

const t = (es: string, en: string) => idiomaActual() === "en" ? en : es;
/** Metros desde el piso del lugar: la Z del plano se mide desde la tarima. */
export const sobreElPiso = (plano: Plano, z: number) => z + plano.alturaEscenario;
const acotados = new Set<string>(["lineArray", "led", "carpa", "carpaCerrada", "casaConsolas", "techoDosAguas", "techoArco", "techoInclinado", "torreSonido", "torreLuces", "arcoEntrada", "marcoPantalla"]);
export const seAcota = (e: Elemento) => acotados.has(e.tipo) || (e.tipo === "truss" && e.ancho > e.alto);

/** Extremos del equipo a lo ancho (frente) o a lo hondo (lateral), con su giro. */
export function extension(e: Elemento, lado: LadoElevacion): [number, number] {
  const a = e.giro * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const medio = lado === "frente" ? (e.ancho * c + e.fondo * s) / 2 : (e.ancho * s + e.fondo * c) / 2;
  const centro = lado === "frente" ? e.x : e.y;
  return [centro - medio, centro + medio];
}

/** Alturas que necesita quien monta: tarima, estructuras, line arrays y pantallas. Las iguales van en un solo renglón. */
export function nivelesDe(plano: Plano, lado: LadoElevacion): Nivel[] {
  const grupos = new Map<string, Elemento[]>();
  for (const e of plano.elementos.filter(seAcota)) {
    const clave = [e.tipo, e.z.toFixed(2), e.alto.toFixed(2)].join("|");
    grupos.set(clave, [...(grupos.get(clave) ?? []), e]);
  }
  const niveles: Nivel[] = plano.alturaEscenario > 0 ? [{ texto: doc("tarima"), altura: plano.alturaEscenario, desde: lado === "frente" ? plano.ancho : plano.fondo }] : [];
  for (const iguales of grupos.values()) {
    const [e] = iguales, desde = Math.max(...iguales.map(i => extension(i, lado)[1]));
    const nombre = iguales.length > 1 ? `${traducirNombre(tipos[e.tipo].nombre)} ×${iguales.length}` : etiquetaDocumento(e);
    const cima = e.arreglo?.montaje === "volado" ? altoColgado(e) : e.alto;
    niveles.push({ texto: `${nombre} · ${t("abajo", "bottom")}`, altura: sobreElPiso(plano, e.z), desde },
      { texto: `${nombre} · ${t("arriba", "top")}`, altura: sobreElPiso(plano, e.z + cima), desde });
  }
  return niveles.sort((a, b) => b.altura - a.altura);
}

/** Las dos cajas o arreglos de PA más separados que están a la misma distancia del frente. */
export function parejaDePA(plano: Plano): [Elemento, Elemento] | undefined {
  for (const tipo of ["lineArray", "pa"]) {
    const cajas = plano.elementos.filter(e => e.tipo === tipo && (!e.rol || e.rol === "principal")).sort((a, b) => a.x - b.x);
    const a = cajas[0], b = cajas.at(-1);
    if (a && b && b.x - a.x > 1 && Math.abs(a.y - b.y) < 0.5) return [a, b];
  }
  return undefined;
}

/** Cada bloque de la tarima en esa vista: el cuerpo y sus piezas del frente. */
const bloquesTarima = (plano: Plano, lado: LadoElevacion): [number, number][] => [[0, lado === "frente" ? plano.ancho : plano.fondo],
  ...rectangulosPasarelas(plano).map((r): [number, number] => lado === "frente" ? [r.x0, r.x1] : [r.y0, r.y1])];
function alcanceTarima(plano: Plano, lado: LadoElevacion): [number, number] {
  const bloques = bloquesTarima(plano, lado);
  return [Math.min(...bloques.map(b => b[0])), Math.max(...bloques.map(b => b[1]))];
}

function tramosDe(plano: Plano, lado: LadoElevacion): Tramo[] {
  const fin = lado === "frente" ? plano.ancho : plano.fondo;
  const tramos: Tramo[] = [{ desde: 0, hasta: fin, texto: doc("tarima") }];
  const pa = lado === "frente" ? parejaDePA(plano) : undefined;
  // Lo que la tarima avanza hacia el público, o lo que una pieza se abre más que ella.
  const [inicio, final] = alcanceTarima(plano, lado);
  if (lado === "lateral" && inicio < 0) tramos.push({ desde: inicio, hasta: 0, texto: t("Hacia el público", "Towards the audience") });
  else if (inicio < 0 || final > fin) tramos.push({ desde: inicio, hasta: final, texto: t("Tarima con avances", "Stage with thrust") });
  if (pa) tramos.push({ desde: pa[0].x, hasta: pa[1].x, texto: t("PA, entre centros", "PA, centre to centre") });
  const extremos = plano.elementos.map(e => extension(e, lado));
  const desde = Math.min(inicio, ...extremos.map(e => e[0])), hasta = Math.max(final, ...extremos.map(e => e[1]));
  if (desde < inicio - 0.01 || hasta > final + 0.01) tramos.push({ desde, hasta, texto: t("Montaje completo", "Whole setup") });
  return tramos;
}

const escalas = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500];
const MARGEN_NIVELES = 66, ALTO_TITULO = 9, ALTO_COTA = 6.5, ALTO_CABECERA = 13;

function limites(plano: Plano, lado: LadoElevacion) {
  const extremos = [alcanceTarima(plano, lado), ...plano.elementos.map(e => extension(e, lado))];
  return { desde: Math.min(...extremos.map(e => e[0])) - 0.15, hasta: Math.max(...extremos.map(e => e[1])) + 0.15,
    alto: Math.max(1, plano.alturaEscenario, ...plano.elementos.map(e => sobreElPiso(plano, e.z + altoColgado(e)))) + 0.1 };
}

/** Una escala para las dos vistas, de las que trae el escalímetro, que deje caber el montaje en la página. */
export function escalaDeElevacion(plano: Plano, ancho: number, alto: number): number {
  const vistas = (["frente", "lateral"] as const).map(lado => ({ ...limites(plano, lado), cotas: tramosDe(plano, lado).length }));
  const cabe = (n: number) => vistas.every(v => (v.hasta - v.desde) * 1000 / n <= ancho - MARGEN_NIVELES)
    && vistas.reduce((suma, v) => suma + v.alto * 1000 / n + ALTO_TITULO + v.cotas * ALTO_COTA + 4, ALTO_CABECERA) <= alto;
  return escalas.find(cabe) ?? 1000;
}

function siluetas(e: Elemento, lado: LadoElevacion): Trazado {
  return equipo(e, false).map(({ vertices, caras }) => {
    let suma = 0;
    for (const v of vertices) suma += lado === "frente" ? v[1] : -v[0];
    return { profundidad: suma / (vertices.length || 1), silueta: caras.map(cara => {
      const puntos = cara.map((i): [number, number] => [vertices[i][lado === "frente" ? 0 : 1], vertices[i][2]]);
      let area = 0;
      puntos.forEach(([x, y], i) => { const [u, w] = puntos[(i + 1) % puntos.length]; area += x * w - u * y; });
      // Todas las caras giran igual: así la de atrás no abre un hueco en la de adelante.
      return area < 0 ? puntos.reverse() : puntos;
    }) };
  }).sort((a, b) => b.profundidad - a.profundidad);
}

const TINTA = "#152f40", TENUE = "#486273", COTA = "#174475";
export const DENSIDAD_ELEVACION = 8;

/** Vista de frente y vista lateral, con alturas desde el piso del lugar. Las medidas van en milímetros de papel. */
export function laminaElevaciones(plano: Plano, ancho: number, alto: number, titulo: string, datos: string): HTMLCanvasElement {
  const hoja = document.createElement("canvas");
  hoja.width = Math.round(ancho * DENSIDAD_ELEVACION); hoja.height = Math.round(alto * DENSIDAD_ELEVACION);
  const ctx = hoja.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo dibujar las elevaciones.");
  ctx.scale(DENSIDAD_ELEVACION, DENSIDAD_ELEVACION);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, ancho, alto);
  const escribir = (texto: string, x: number, y: number, tam: number, color = TINTA, fuerte = false, lado: CanvasTextAlign = "left", maximo?: number) => {
    ctx.font = `${fuerte ? 700 : 400} ${tam}px Arial, sans-serif`; ctx.fillStyle = color; ctx.textAlign = lado;
    ctx.fillText(texto, x, y, maximo);
  };
  const raya = (puntos: [number, number][], color: string, grosor: number, guion: number[] = []) => {
    ctx.beginPath(); puntos.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.setLineDash(guion); ctx.stroke(); ctx.setLineDash([]);
  };
  const escala = escalaDeElevacion(plano, ancho, alto), mm = 1000 / escala;
  escribir(titulo, 0, 4.4, 4.4, TINTA, true, "left", ancho * 0.55);
  escribir(`${t("Escala", "Scale")} 1:${escala} · ${t("Alturas desde el piso del lugar", "Heights from venue floor")}`, ancho, 4.4, 3, TENUE, false, "right");
  escribir(datos, 0, 9, 3, TENUE, false, "left", ancho);
  let arriba = ALTO_CABECERA;
  for (const lado of ["frente", "lateral"] as const) {
    const l = limites(plano, lado);
    const anchoDibujo = (l.hasta - l.desde) * mm, izquierda = Math.max(0, (ancho - MARGEN_NIVELES - anchoDibujo) / 2);
    const piso = arriba + ALTO_TITULO + l.alto * mm;
    const X = (v: number) => izquierda + (v - l.desde) * mm, Y = (altura: number) => piso - altura * mm;
    escribir(lado === "frente" ? t("Vista de frente, desde el público", "Front elevation, from the audience")
      : t("Vista lateral, desde la derecha del público (público a la izquierda)", "Side elevation, from audience right (audience on the left)"), 0, arriba + 4, 3.6, TINTA, true);
    const lejos = (e: Elemento) => lado === "frente" ? e.y : -e.x;
    const orden = [...plano.elementos].sort((a, b) => lejos(b) - lejos(a)), limite = lado === "frente" ? plano.fondo : 0;
    const pintar = (e: Elemento) => {
      const tinte = colorDePlano(e.tipo, true);
      for (const { silueta } of siluetas(e, lado)) {
        ctx.beginPath();
        for (const cara of silueta) { cara.forEach(([x, z], i) => { const px = X(x), py = Y(sobreElPiso(plano, z)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.closePath(); }
        ctx.strokeStyle = tinte; ctx.lineWidth = 0.26; ctx.lineJoin = "round"; ctx.stroke();
        ctx.fillStyle = "#f7f9fa"; ctx.fill("nonzero");
      }
    };
    for (const e of orden) if (lejos(e) > limite) pintar(e);
    if (plano.alturaEscenario > 0) {
      // Las piezas del frente quedan más cerca de quien mira: van encima del cuerpo.
      for (const [a, b] of bloquesTarima(plano, lado)) {
        ctx.fillStyle = "#e4eaed"; ctx.fillRect(X(a), Y(plano.alturaEscenario), (b - a) * mm, plano.alturaEscenario * mm);
        ctx.strokeStyle = TINTA; ctx.lineWidth = 0.25; ctx.strokeRect(X(a), Y(plano.alturaEscenario), (b - a) * mm, plano.alturaEscenario * mm);
      }
    }
    for (const e of orden) if (lejos(e) <= limite) pintar(e);
    raya([[izquierda, piso], [izquierda + anchoDibujo, piso]], TINTA, 0.5);
    // Los rótulos de altura se separan entre sí y una línea los une con su nivel.
    const niveles = nivelesDe(plano, lado), paso = 3.7, borde = izquierda + anchoDibujo;
    const lugares = niveles.map(n => Y(n.altura));
    for (let i = 1; i < lugares.length; i++) lugares[i] = Math.max(lugares[i], lugares[i - 1] + paso);
    const sobra = (lugares.at(-1) ?? 0) - (piso + 1);
    if (sobra > 0) for (let i = lugares.length - 1, tope = piso + 1; i >= 0; i--, tope -= paso) lugares[i] = Math.min(lugares[i], tope);
    niveles.forEach((n, i) => {
      const y = Y(n.altura);
      raya([[X(n.desde), y], [borde + 1, y], [borde + 5, lugares[i]], [borde + 6.5, lugares[i]]], COTA, 0.16, [0.9, 0.7]);
      escribir(conUnidad(n.altura), borde + 7.2, lugares[i] + 1, 2.9, COTA, true);
      escribir(n.texto, borde + 20, lugares[i] + 1, 2.7, TINTA, false, "left", MARGEN_NIVELES - 20);
    });
    let y = piso + ALTO_COTA - 1;
    for (const tramo of tramosDe(plano, lado)) {
      const a = X(tramo.desde), b = X(tramo.hasta);
      raya([[a, y], [b, y]], COTA, 0.22);
      for (const x of [a, b]) { raya([[x, y - 2], [x, y + 1]], COTA, 0.22); raya([[x - 0.9, y + 0.9], [x + 0.9, y - 0.9]], COTA, 0.3); }
      const rotulo = `${tramo.texto} · ${conUnidad(tramo.hasta - tramo.desde)}`;
      ctx.font = "700 2.9px Arial, sans-serif";
      const w = ctx.measureText(rotulo).width + 2;
      ctx.fillStyle = "#ffffff"; ctx.fillRect((a + b - w) / 2, y - 1.6, w, 3.2);
      escribir(rotulo, (a + b) / 2, y + 1, 2.9, COTA, true, "center");
      y += ALTO_COTA;
    }
    arriba = piso + tramosDe(plano, lado).length * ALTO_COTA + 4;
  }
  return hoja;
}
