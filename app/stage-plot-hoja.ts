import type { Vista3d } from "./stage-plot-espacio.ts";
import type { Elemento, Entrada, Plano } from "./stage-plot-modelo.ts";

type Orientacion = "vertical" | "horizontal";
type PlanoDeHoja = Pick<Plano, "ancho" | "fondo" | "elementos" | "hoja">;

export interface AjustesHoja {
  fecha?: string;
  revision?: string;
  contacto?: string;
  lugar?: string;
  papel?: "a4" | "carta";
  orientacion?: Orientacion;
  escala?: "ajustada" | "50" | "100";
}

export function leerHoja(valor: unknown): AjustesHoja {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error("La configuración de la hoja no es válida.");
  const dato = valor as Record<string, unknown>;
  const hoja: AjustesHoja = {};
  for (const [campo, opciones] of [["papel", ["a4", "carta"]], ["orientacion", ["vertical", "horizontal"]], ["escala", ["ajustada", "50", "100"]]] as const) {
    if (dato[campo] === undefined) continue;
    if (!opciones.some(opcion => opcion === dato[campo])) throw new Error(`Opción de hoja inválida en ${campo}.`);
    Object.assign(hoja, { [campo]: dato[campo] });
  }
  for (const [campo, limite] of [["fecha", 10], ["revision", 60], ["contacto", 120], ["lugar", 120]] as const) {
    const texto = dato[campo];
    if (texto === undefined || texto === "") continue;
    if (typeof texto !== "string" || texto.length > limite || Array.from(texto).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127))
      throw new Error(`Texto inválido en ${campo} de la hoja.`);
    hoja[campo] = texto.trim();
  }
  if (hoja.fecha) {
    const fecha = new Date(hoja.fecha + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hoja.fecha) || !Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== hoja.fecha)
      throw new Error("La fecha de la hoja no es válida.");
  }
  return hoja;
}

function maquetarHoja(plano: PlanoDeHoja, orientacion: Orientacion) {
  const hoja = plano.hoja ?? {};
  const [corto, largo] = hoja.papel === "carta" ? [215.9, 279.4] : [210, 297];
  const horizontal = orientacion === "horizontal";
  const ancho = (horizontal ? largo : corto) - 20;
  const alto = (horizontal ? corto : largo) - 20;
  const columnas = horizontal ? 3 : 2;
  const cabecera = 34, pie = 9, fila = 11, tituloLeyenda = 8, margenAncho = 20, margenAlto = 19;
  const altoCuerpo = alto - cabecera - pie;
  const fija = hoja.escala === "50" || hoja.escala === "100" ? 1000 / Number(hoja.escala) : undefined;
  const cantidad = plano.elementos.length;

  function grafico(anchoGrafico: number, altoGrafico: number) {
    const maxima = Math.min((anchoGrafico - margenAncho) / plano.ancho, (altoGrafico - margenAlto) / plano.fondo);
    const mmPorMetro = fija ?? maxima;
    return { anchoGrafico, altoGrafico, mmPorMetro, cabe: mmPorMetro <= maxima + 1e-8 };
  }

  const altoUtil = altoCuerpo - margenAlto;
  const filasDeseadas = Math.min(4, Math.ceil(cantidad / columnas));
  const reserva = fija ? altoUtil - plano.fondo * fija : altoUtil * 0.38;
  const filas = Math.max(0, Math.min(filasDeseadas, Math.floor((reserva - tituloLeyenda) / fila)));
  const altoGrafico = altoCuerpo - (filas ? tituloLeyenda + filas * fila : 0);
  let dibujo = grafico(ancho, altoGrafico);
  let leyenda = { x: 0, y: cabecera + altoGrafico, ancho, columnas, capacidad: filas * columnas };

  if (horizontal && cantidad) {
    const anchoLeyenda = 75, separacion = 6;
    const lateral = grafico(ancho - anchoLeyenda - separacion, altoCuerpo);
    const capacidad = Math.floor((altoCuerpo - tituloLeyenda) / fila);
    if (lateral.cabe && (!dibujo.cabe || lateral.mmPorMetro > dibujo.mmPorMetro
      || (lateral.mmPorMetro === dibujo.mmPorMetro && Math.min(capacidad, cantidad) > Math.min(leyenda.capacidad, cantidad)))) {
      dibujo = lateral;
      leyenda = { x: ancho - anchoLeyenda, y: cabecera, ancho: anchoLeyenda, columnas: 1, capacidad };
    }
  }

  const primera = Math.min(leyenda.capacidad, cantidad);
  const porAnexo = Math.floor((altoCuerpo - tituloLeyenda) / fila) * columnas;
  const paginas = 1 + Math.ceil((cantidad - primera) / porAnexo);
  return { orientacion, ancho, alto, cabecera, pie, fila, tituloLeyenda, columnas, leyenda, primera, porAnexo, paginas, ...dibujo };
}

/** Milímetros útiles, descontados los márgenes de impresión de 10 mm por lado. */
export function distribuirHoja(plano: PlanoDeHoja) {
  const explicita = plano.hoja?.orientacion;
  const orientacion = explicita ?? (plano.ancho > plano.fondo ? "horizontal" : "vertical");
  const preferida = maquetarHoja(plano, orientacion);
  if (preferida.cabe || explicita) return preferida;
  const alternativa = maquetarHoja(plano, orientacion === "horizontal" ? "vertical" : "horizontal");
  return alternativa.cabe ? alternativa : preferida;
}

function letraDeEquipo(posicion: number): string {
  let letra = "";
  for (let n = posicion + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letra = String.fromCharCode(65 + (n - 1) % 26) + letra;
  }
  return letra;
}

/** Los canales en la lámina se resumen; la lista de entradas conserva cada canal. */
export function canalesDeHoja(entradas: ReadonlyArray<Pick<Entrada, "canal">>): string {
  const canales = [...new Set(entradas.map(entrada => entrada.canal))].sort((a, b) => a - b);
  if (!canales.length) return "";
  if (canales.length === 1) return "CH " + canales[0];
  if (canales.every((canal, i) => canal === canales[0] + i)) return "CH " + canales[0] + "–" + canales.at(-1);
  const resumen = canales.slice(0, 2).join("·");
  return "CH " + resumen + (canales.length > 2 ? "+" + (canales.length - 2) : "");
}

export interface ReferenciaHoja {
  equipo: Elemento;
  letra: string;
}

/** La referencia se conserva al ocultar una capa o imprimir un recorte del mismo montaje. */
export function referenciasHoja(completo: Plano, visible: Plano): ReferenciaHoja[] {
  const referencias = new Map(completo.elementos.map((equipo, i) => [equipo.id, { equipo, letra: letraDeEquipo(i) }]));
  // El equipo original conserva la identidad que usa la caché de fotos propias.
  return visible.elementos.map(equipo => referencias.get(equipo.id)!);
}

/** Vistas fijas del rider: las mismas «publico» y «tres-cuartos-der» del banco 3D, para que la imagen sea repetible. */
export const vistasRider = {
  publico: { modo: "perspectiva", azimut: 0, elevacion: 18 * Math.PI / 180, zoom: 1 },
  tresCuartos: { modo: "perspectiva", azimut: 43 * Math.PI / 180, elevacion: 22 * Math.PI / 180, zoom: 1 },
} as const satisfies Record<string, Vista3d>;

export type DatoPortada = { clave: "fecha" | "lugar" | "contacto" | "revision"; valor: string };

/** Datos de la portada del rider: solo lo que escribió el usuario, en el orden fecha, lugar, contacto y versión. */
export function datosPortada(plano: Pick<Plano, "hoja">, idioma: "es" | "en"): DatoPortada[] {
  const hoja = plano.hoja ?? {};
  const datos: DatoPortada[] = [];
  if (hoja.fecha) {
    const formato = new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    datos.push({ clave: "fecha", valor: formato.format(new Date(hoja.fecha + "T00:00:00Z")) });
  }
  for (const clave of ["lugar", "contacto", "revision"] as const) {
    const valor = hoja[clave]?.trim();
    if (valor) datos.push({ clave, valor });
  }
  return datos;
}
