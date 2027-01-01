import { pliegueFuelle } from "./stage-plot-acordeon.ts";
import { claveDeRasgos, type Cabeza } from "./stage-plot-cabeza.ts";
import { pintarRostro } from "./stage-plot-cabeza-pintura.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, producto, restar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { pintarPanel } from "./stage-plot-gabinetes.ts";
import { barniz, pintarHerraje } from "./stage-plot-luteria.ts";
import { baldosa, detallePanel, muestra } from "./stage-plot-materiales.ts";
import { normalDeCara } from "./stage-plot-orden.ts";
import { imagen } from "./stage-plot-pantalla.ts";
import { pintarSuperficie, type DetallePanel } from "./stage-plot-paneles.ts";
import { muestraPiel } from "./stage-plot-piel.ts";
import { acabadoCorrea, confeccionar, coserCorrea, tejerSombrero } from "./stage-plot-vestuario.ts";

// Los paneles, herrajes y telas ya estaban dibujados para el pintor por caras.
// Aquí se dibujan una vez, de frente, y la tarjeta gráfica los aplica con perspectiva.

export interface Impreso {
  clave: string;
  repetir?: boolean;
  /** La superficie se ve por ambas caras. */
  doble?: boolean;
  /** Se llama una sola vez, al subir la textura. */
  lienzo: () => HTMLCanvasElement | HTMLImageElement | undefined;
}
type Par = readonly [number, number];
export interface Impresion { textura: Impreso; uv: readonly Par[] }

const catalogo = new Map<string, Impreso>();
export function impreso(clave: string, lienzo: Impreso["lienzo"], repetir = false, doble = false): Impreso {
  let t = catalogo.get(clave);
  if (!t) catalogo.set(clave, t = { clave, lienzo, repetir, doble });
  return t;
}

/** Una vuelta del alambre. Los niveles de textura promedian las estrías
 * cuando el instrumento se aleja y evitan destellos al mover la cámara. */
export function hiloEntorchado(){
  return impreso("entorchado",()=>{
    const lienzo=document.createElement("canvas");
    lienzo.width=lienzo.height=64;
    const ctx=lienzo.getContext("2d")!,g=ctx.createLinearGradient(0,0,0,64);
    g.addColorStop(0,"#686156");
    g.addColorStop(.14,"#aaa49b");
    g.addColorStop(.37,"#fefbf2");
    g.addColorStop(.61,"#dfd9ce");
    g.addColorStop(.84,"#b8b1a9");
    g.addColorStop(1,"#686156");
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    return lienzo;
  },true);
}

/** Dos alambres diagonales alternan por encima y por debajo. La luz del
 * cilindro se aplica después, sobre la rejilla completa. */
export function tejidoMicrofono(oscuro:boolean) {
  return impreso(oscuro ? "micro-grafito" : "micro-acero",()=>{
    const m=document.createElement("canvas");
    m.width=m.height=128;
    const ctx=m.getContext("2d")!;
    const imagen=ctx.createImageData(128,128);
    for(let y=0;y<128;y++) for(let x=0;x<128;x++){
      const a=(x+y)/32,b=(x-y)/32;
      const i=Math.round(a),j=Math.round(b);
      const alambre=(d:number,t:number)=>{
        const u=d/.195;
        if(Math.abs(u)>1) return 0;
        const curvatura=Math.sqrt(1-u*u);
        return (44+144*curvatura+57*Math.exp(-((u+.35)**2)*13))*(.76+.24*Math.cos(t*Math.PI));
      };
      const izq=alambre(a-i,b+i),der=alambre(b-j,a+j);
      const luz=(((i+j)&1 ? der||izq : izq||der)||22)*(oscuro ? .49 : 1);
      imagen.data.set([luz*.96,luz,luz*1.045,255],(y*128+x)*4);
    }
    ctx.putImageData(imagen,0,0);
    return m;
  },true);
}

/** Coordenadas planas de una cara vista de frente: x hacia el segundo vértice, y hacia abajo. */
function desplegar(v: readonly Vector[]) {
  const n = normalDeCara(v[0], v[1], v[2]);
  if (!n) return;
  const u = unidad(restar(v[1], v[0])), w = cruz(n, u);
  const puntos = v.map((p): [number, number] => { const d = restar(p, v[0]); return [producto(d, u), -producto(d, w)]; });
  const x0 = Math.min(...puntos.map(p => p[0])), y0 = Math.min(...puntos.map(p => p[1]));
  const ancho = Math.max(...puntos.map(p => p[0])) - x0, alto = Math.max(...puntos.map(p => p[1])) - y0;
  if (ancho < 1e-6 || alto < 1e-6) return;
  return { uv: puntos.map(([x, y]) => [(x - x0) / ancho, (y - y0) / alto] as const), ancho, alto };
}

/** Dibuja la cara a tamaño fijo. Dos caras de igual forma comparten la textura. */
function hornear(tipo: string, v: readonly Vector[], lado: number, pintar: (ctx: CanvasRenderingContext2D, contorno: Vector[]) => void): Impresion | undefined {
  const plano = desplegar(v);
  if (!plano) return;
  const escala = lado / Math.max(plano.ancho, plano.alto);
  const w = Math.max(16, Math.round(plano.ancho * escala / 8) * 8), h = Math.max(16, Math.round(plano.alto * escala / 8) * 8);
  const forma = v.length === 4 ? "" : plano.uv.map(p => p.map(x => x.toFixed(2)).join()).join(";");
  return { uv: plano.uv, textura: impreso(`${tipo}|${w}×${h}|${v.length}|${forma}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    if (ctx) pintar(ctx, plano.uv.map(([x, y]): Vector => [x * w, y * h, 1]));
    return c;
  }) };
}

/** Texturas dibujadas sobre una cara concreta. `plano` numera las caras de la caja redondeada del acordeón. */
export function panelDeCara(p: Pieza, v: Vector[], cara: number[], plano?: number): Impresion | undefined {
  const disco = v.length >= 8;
  if (p.moduloLed !== undefined) {
    const x = p.moduloLed % 12, y = 4 - Math.floor(p.moduloLed / 12), [x0, y0, x1, y1] = p.zonaLed ?? [x / 12, y / 5, (x + 1) / 12, (y + 1) / 5];
    if (v.length !== 4) return;
    // El orden de los vértices es el de `proyectarModulo`: derecha, izquierda, abajo izquierda, abajo derecha.
    return { textura: PANTALLA, uv: ([[1, 0], [0, 0], [0, 1], [1, 1]] as const).map(([a, b]) => [a ? x1 : x0, b ? y1 : y0] as const) };
  }
  if (p.tejidoSombrero && v.length === 4) {
    const zona = p.tejidoSombrero, vuelta = Math.floor(cara[0] / 32), motivo = zona === "copa" && (vuelta === 4 || vuelta === 6);
    return { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], textura: impreso(`sombrero|${zona}|${motivo}`, () => {
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const ctx = c.getContext("2d");
      if (ctx) tejerSombrero(ctx, [[0, 0, 1], [96, 0, 1], [96, 96, 1], [0, 96, 1]], zona, motivo ? 128 : 0);
      return c;
    }) };
  }
  if (p.superficie) {
    let tipo: DetallePanel | undefined;
    const s = p.superficie, frontal = s === "agudos" || s === "bajos" || s === "inEar";
    if (plano !== undefined) tipo = plano === 2 ? s : plano >= 4 ? "tapaRoja" : "costado";
    else if (s === "nacar" || s === "plato") { if (disco && cara[0] === p.ladosCilindro) tipo = s; }
    else if (frontal ? cara[0] === 0 && cara[1] === 1 : cara[0] === 4 && cara[1] === 5) tipo = s;
    if (s === "inEar" && cara[0] === 4 && cara[1] === 5) tipo = "ventilas";
    if (tipo) return hornear(tipo, v, disco ? 128 : tipo === "marfil" || tipo === "ebano" ? 96 : tipo === "pad" ? 160 : 1024, (ctx, k) => pintarSuperficie(ctx, k, tipo));
  }
  if (p.panel3d) return hornear("panel-" + p.panel3d, v, p.panel3d === "esquina" ? 64 : 384, (ctx, k) => pintarPanel(ctx, k, p.panel3d));
  if (p.herraje && p.herraje !== "puenteMadera" && cara[0] === 0 && cara[1] === 1) return hornear("herraje-" + p.herraje, v, 320, (ctx, k) => pintarHerraje(ctx, k, p.herraje!));
  if (disco && p.mandoInstrumento && cara[0] === p.ladosCilindro) return hornear("perilla", v, 96, (ctx, k) => detallePanel(ctx, "perilla", k));
  if (disco && p.frente && p.frente !== "rejilla" && p.frente !== "tejido" && (!p.ladosCilindro || cara[0] === p.ladosCilindro))
    return hornear(p.frente, v, p.frente === "respiradero" ? 160 : 96, (ctx, k) => detallePanel(ctx, p.frente, k));
  if (v.length === 4 && (p.correaMusico === "banda" || p.correaMusico === "ribete")) {
    const rgb = [1, 3, 5].map(i => parseInt(p.color.slice(i, i + 2), 16)), tipo = p.correaMusico;
    return { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], textura: impreso(`correa|${tipo}|${p.color}`, () => {
      const c = document.createElement("canvas"), k: Vector[] = [[0, 0, 1], [128, 0, 1], [128, 64, 1], [0, 64, 1]];
      c.width = 128; c.height = 64;
      const ctx = c.getContext("2d");
      if (!ctx) return c;
      ctx.fillStyle = acabadoCorrea(ctx, tipo, k, rgb) ?? p.color;
      ctx.fillRect(0, 0, 128, 64);
      if (tipo === "banda") coserCorrea(ctx, k);
      return c;
    }) };
  }
  if (p.fuelle && v.length === 4) {
    const saliente = Math.floor(cara[0] / 4) % 2 === 1;
    return { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], textura: impreso(`fuelle|${saliente}`, () => {
      const c = document.createElement("canvas");
      c.width = 16; c.height = 64;
      const ctx = c.getContext("2d");
      if (!ctx) return c;
      ctx.fillStyle = pliegueFuelle(ctx, [[0, 0, 1], [16, 0, 1], [16, 64, 1], [0, 64, 1]], saliente) ?? p.color;
      ctx.fillRect(0, 0, 16, 64);
      return c;
    }) };
  }
}

/** Tapa de guitarra y bajo: el dibujo del barniz viaja con tres vértices ancla. */
export function texturaDeTapa(p: Pieza, v: Vector[], cara: number[]): Impresion | undefined {
  if (!p.tapa || cara[0] < 4 * p.caras[0].length) return;
  const [[a, x, y], [b, u, w], [c, s, t]] = p.tapa.anclas, origen = p.vertices[a];
  const e = restar(p.vertices[b], origen), f = restar(p.vertices[c], origen), normal = cruz(e, f), area = producto(normal, normal);
  if (area < 1e-14) return;
  const { bajo, modelo } = p.tapa, laca = p.material === "laca";
  return { textura: impreso(`tapa|${bajo}|${laca}|${p.color}|${modelo ?? ""}`, () => barniz(bajo, laca, p.color, false, modelo)), uv: v.map(q => {
    const d = restar(q, origen), i = producto(normal, cruz(d, f)) / area, j = producto(normal, cruz(e, d)) / area;
    return [(x + i * (u - x) + j * (s - x)) / 768, (y + i * (w - y) + j * (t - y)) / 768] as const;
  }) };
}

/** Veta, trama y grano, repetidos a escala real. */
export function texturaDeMaterial(p: Pieza, v: Vector[], cara: number[]): Impresion | undefined {
  const m = p.material, normal = normalDeCara(v[0], v[1], v[2]);
  if (!normal) return;
  const tramar = (tipo: "tela" | "metal" | "pintura", metros: number): Impresion => {
    const u = Math.abs(normal[2]) > .8 ? [1, 0, 0] as Vector : unidad(cruz([0, 0, 1], normal)), w = cruz(normal, u);
    return { textura: impreso(`trama|${tipo}`, () => baldosa(tipo), true), uv: v.map(q => [producto(q, u) / metros, -producto(q, w) / metros] as const) };
  };
  if (p.frente === "rejilla") return tramar("metal", .034);
  if (p.frente === "tejido") return tramar("tela", .03);
  if (p.pintura) return tramar("pintura", .06);
  // La muestra de laca trae reflejos pintados para el dibujo por caras; aquí el brillo lo calcula la luz real.
  if (!m || m === "cromo" || m === "cuerda" || m === "laca") return;
  const textura = impreso(`material|${m}`, () => muestra(m), true);
  if (m === "madera" || p.canaLabrada) {
    const [i, j] = p.ejeVeta ?? [0, p.ladosCilindro ?? p.anilloSuave ?? 4], a = p.vertices[i], b = p.vertices[j];
    if (!a || !b) return;
    const largo = Math.hypot(...restar(b, a));
    if (largo < 1e-5) return;
    const eje = unidad(restar(b, a)), escala = Math.max(.12, Math.min(.6, largo)), n = p.ladosCilindro ?? p.anilloSuave;
    if (n && v.length === 4) {
      const radio = Math.hypot(...restar(p.vertices[0], p.vertices[n / 2])) / 2, vuelta = Math.max(1, Math.round(2 * Math.PI * radio / (escala * .54)));
      const col = cara[0] % n;
      return { textura, uv: v.map((q, k) => [(cara[k] % n < col && col - cara[k] % n > 1 ? cara[k] % n + n : cara[k] % n) / n * vuelta, producto(restar(q, a), eje) / escala] as const) };
    }
    const lado = cruz(normal, eje), l = Math.hypot(...lado);
    if (l < .3) return;
    return { textura, uv: v.map(q => [producto(restar(q, a), lado) / l / (escala * .54), producto(restar(q, a), eje) / escala] as const) };
  }
  if (m === "goma" ? v.length !== 4 : v.length < 8) return;
  const plano = desplegar(v);
  return plano && { textura, uv: plano.uv };
}

export function texturaDePiel(p: Pieza): Impreso | undefined {
  if (!p.anilloSuave || !(p.yema || p.unionMuneca || p.acabado === "pelo" || p.acabado === "rostro")) return;
  const zona = p.acabado === "rostro" ? "rostro" : p.acabado === "pelo" ? p.texturaCabello ?? "cabello" : p.pulgar ? "pulgar" : p.yema ? "dedo"
    : p.unionMuneca === "inicio" ? "palma" : "brazo";
  return impreso(`piel|${zona}`, () => muestraPiel(zona), true);
}

export const rostroImpreso = (c: Cabeza, fina: boolean) => impreso(`rostro|${fina}|${claveDeRasgos(c)}`, () => pintarRostro(c, fina));
export const cabelloImpreso = (zona: "cabello" | "rizado" | "ondulado" | "rapado") => impreso(`piel|${zona}`, () => muestraPiel(zona), true);
export const pecheraImpresa = () => impreso("pechera", confeccionar);
/** La pantalla cambia entre apagada y encendida sin rehacer la malla. */
export const PANTALLA = impreso("pantalla|apagada", () => imagen(false));
export const PANTALLA_ENCENDIDA = impreso("pantalla|encendida", () => imagen(true));
