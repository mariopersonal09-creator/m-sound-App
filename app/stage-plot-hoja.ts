import type { Plano } from "./stage-plot-modelo.ts";

export interface AjustesHoja {
  fecha?: string;
  revision?: string;
  contacto?: string;
  papel?: "a4" | "carta";
  orientacion?: "vertical" | "horizontal";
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
  for (const [campo, limite] of [["fecha", 10], ["revision", 60], ["contacto", 120]] as const) {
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

/** Milímetros útiles, descontados los márgenes de impresión de 10 mm por lado. */
export function distribuirHoja(plano: Pick<Plano, "ancho" | "fondo" | "elementos" | "hoja">) {
  const hoja = plano.hoja ?? {};
  const [corto, largo] = hoja.papel === "carta" ? [215.9, 279.4] : [210, 297];
  const horizontal = hoja.orientacion === "horizontal";
  const ancho = (horizontal ? largo : corto) - 20;
  const alto = (horizontal ? corto : largo) - 20;
  const columnas = horizontal ? 3 : 2;
  const cabecera = 34, pie = 9, fila = 11, tituloLeyenda = 8;
  const anchoUtil = ancho - 20, altoUtil = alto - cabecera - pie - 19;
  const fija = hoja.escala === "50" || hoja.escala === "100" ? Number(hoja.escala) : undefined;
  const filasDeseadas = Math.min(4, Math.ceil(plano.elementos.length / columnas));
  const reserva = fija ? altoUtil - plano.fondo * 1000 / fija : altoUtil * 0.38;
  const filas = Math.max(0, Math.min(filasDeseadas, Math.floor((reserva - tituloLeyenda) / fila)));
  const altoGrafico = alto - cabecera - pie - (filas ? tituloLeyenda + filas * fila : 0);
  const mmPorMetro = fija ? 1000 / fija : Math.min(anchoUtil / plano.ancho, (altoGrafico - 19) / plano.fondo);
  const cabe = plano.ancho * mmPorMetro <= anchoUtil + 1e-6 && plano.fondo * mmPorMetro <= altoGrafico - 19 + 1e-6;
  const primera = filas * columnas;
  const porAnexo = Math.floor((alto - cabecera - pie - tituloLeyenda) / fila) * columnas;
  const paginas = 1 + Math.ceil(Math.max(0, plano.elementos.length - primera) / porAnexo);
  return { ancho, alto, cabecera, pie, fila, columnas, altoGrafico, mmPorMetro, cabe, primera, porAnexo, paginas };
}

/** La referencia se conserva al ocultar una capa o imprimir un recorte del mismo montaje. */
export function referenciasHoja(completo: Plano, visible: Plano) {
  const numeros = new Map(completo.elementos.map((equipo, i) => [equipo.id, i + 1]));
  return visible.elementos.map(equipo => ({ equipo, numero: numeros.get(equipo.id)! }));
}
