import { dibujar3d } from "./stage-plot-3d.ts";
import { camaraComun, camaraDe, type ClaveCamara } from "./stage-plot-camaras.ts";
import type { Camara, Vista3d } from "./stage-plot-espacio.ts";
import { doc, idiomaActual } from "./stage-plot-idioma.ts";
import { planoVisible, type Plano } from "./stage-plot-modelo.ts";
import type { EstadoVersion, Version } from "./stage-plot-versiones.ts";

/** Una de las opciones que ve el cliente. `version` falta cuando se presenta el plano que se está editando. */
export interface Opcion { plano: Plano; version?: Version }

/** Lo que el cliente ve del plano: el montaje, sin cables, retardos, canales, consumos ni notas de trabajo. */
export function planoParaCliente(plano: Plano): Plano {
  const { retardos: _retardos, cableado: _cableado, salidas: _salidas, energia: _energia, cotas: _cotas, rider: _rider, riderPropio: _riderPropio, canalesVacios: _canalesVacios, recinto: _recinto, textos: _textos, ...visible } = planoVisible(plano);
  return {
    ...visible, notas: "",
    elementos: visible.elementos.map(({ vatios: _vatios, circuito: _circuito, ...e }) => ({ ...e, notas: "", entradas: [] })),
  };
}

const estados: Record<EstadoVersion, "versionBorrador" | "versionEnviada" | "versionAprobada"> = { borrador: "versionBorrador", enviada: "versionEnviada", aprobada: "versionAprobada" };

/** Opción, revisión y fecha con las que se identifica cada imagen. */
export function identificarOpcion({ plano, version }: Opcion, letra: string, hoy = new Date()): { titulo: string; datos: string } {
  const fecha = new Intl.DateTimeFormat(idiomaActual() === "en" ? "en" : "es-CO", { day: "numeric", month: "short", year: "numeric" }).format(version ? new Date(version.fecha) : hoy);
  const nombre = version?.nombre ?? plano.nombre.trim();
  const revision = version ? [`${doc("numeroRevision")} ${version.numero}`, plano.hoja?.revision, doc(estados[version.estado])].filter(Boolean).join(" · ") : doc("sinVersion");
  return { titulo: [`${doc("opcion")} ${letra}`, nombre].filter(Boolean).join(" · "), datos: `${revision} · ${fecha}` };
}

const TINTA = "#14273a", TENUE = "#415974", LETRA = "Inter, 'Segoe UI', sans-serif";
/** Píxeles por milímetro de papel: unos 220 por pulgada. */
const DENSIDAD = 8.6;
const papeles = { a4: [277, 190], carta: [259.4, 195.9] } as const;

/** Horizontal con una opción y vertical con dos, para que cada imagen ocupe todo el ancho. */
export const orientacionPresentacion = (opciones: number) => opciones > 1 ? "portrait" : "landscape";

function dibujarOpcion(plano: Plano, vista: Vista3d, ancho: number, alto: number, haces: boolean, camaraFija?: Camara) {
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(ancho); lienzo.height = Math.round(alto);
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar la presentación.");
  ctx.scale(2, 2);
  dibujar3d(ctx, plano, vista, { ancho: lienzo.width / 2, alto: lienzo.height / 2, etiquetas: false, guias: false, haces, fotos: false, documento: true, limpia: true, camaraFija });
  return lienzo;
}

/** Una página por cámara. Con dos opciones, las dos van en la misma página y con la misma cámara. */
export function laminaCliente(opciones: readonly [Opcion, ...Opcion[]], clave: ClaveCamara, haces: boolean, papel: "a4" | "carta" = "a4"): HTMLCanvasElement {
  const [largo, corto] = papeles[papel], horizontal = opciones.length === 1;
  const hoja = document.createElement("canvas");
  hoja.width = Math.round((horizontal ? largo : corto) * DENSIDAD);
  // Un milímetro menos que el papel: así el navegador no abre una página en blanco.
  hoja.height = Math.floor(((horizontal ? corto : largo) - 1) * DENSIDAD);
  const ctx = hoja.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar la presentación.");
  const mm = (n: number) => n * DENSIDAD, letra = (peso: number, alto: number) => { ctx.font = `${peso} ${mm(alto)}px ${LETRA}`; };
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, hoja.width, hoja.height);
  const nombres = new Set(opciones.map(o => o.plano.nombre.trim()));
  const evento = nombres.size > 1 ? doc("comparacionOpciones") : opciones[0].plano.nombre.trim() || doc("montaje");
  const camara = doc(({ publico: "camaraPublico", lateral: "camaraLateral", detalle: "camaraDetalle" } as const)[clave]);
  letra(500, 4.2);
  const anchoCamara = ctx.measureText(camara).width;
  ctx.fillStyle = TENUE; ctx.textAlign = "right";
  ctx.fillText(camara, hoja.width, mm(7));
  ctx.textAlign = "left"; ctx.fillStyle = TINTA;
  letra(700, 6.4);
  ctx.fillText(evento, 0, mm(7), hoja.width - anchoCamara - mm(8));

  const arriba = mm(12), pie = mm(6), rotulo = mm(13), separacion = mm(5);
  const altoImagen = (hoja.height - arriba - pie - rotulo * opciones.length - separacion * (opciones.length - 1)) / opciones.length;
  const planos = opciones.map(o => planoParaCliente(o.plano)) as [Plano, ...Plano[]];
  // Con una opción se respeta el encuadre del editor; con dos, ambas usan la misma cámara.
  const vista = camaraDe(planos.find(p => p.camaras?.[clave]) ?? planos[0], clave);
  const camara3d = planos.length > 1 ? camaraComun(planos, clave, Math.round(hoja.width) / 2, Math.round(altoImagen) / 2) : undefined;
  opciones.forEach((opcion, i) => {
    const y = arriba + i * (altoImagen + rotulo + separacion);
    ctx.drawImage(dibujarOpcion(planos[i], vista, hoja.width, altoImagen, haces, camara3d), 0, y);
    const { titulo, datos } = identificarOpcion(opcion, String.fromCharCode(65 + i));
    ctx.fillStyle = TINTA; letra(700, 4.6);
    ctx.fillText(titulo, 0, y + altoImagen + mm(5.6), hoja.width);
    ctx.fillStyle = TENUE; letra(500, 3.6);
    ctx.fillText(datos, 0, y + altoImagen + mm(10.6), hoja.width);
  });
  ctx.fillStyle = TENUE; letra(500, 3);
  ctx.fillText(doc("avisoPresentacion"), 0, hoja.height - mm(1.2), hoja.width);
  return hoja;
}

/** Todas las páginas en una sola imagen, una debajo de otra. */
export function juntarLaminas(laminas: readonly HTMLCanvasElement[]): HTMLCanvasElement {
  const margen = 80, imagen = document.createElement("canvas");
  imagen.width = Math.max(...laminas.map(l => l.width)) + margen * 2;
  imagen.height = laminas.reduce((alto, l) => alto + l.height + margen, margen);
  const ctx = imagen.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar la presentación.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, imagen.width, imagen.height);
  let y = margen;
  for (const lamina of laminas) { ctx.drawImage(lamina, margen, y); y += lamina.height + margen; }
  return imagen;
}
