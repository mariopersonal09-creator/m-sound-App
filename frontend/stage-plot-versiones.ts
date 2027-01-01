import { nombresFormaTarima, nombresPieza } from "./stage-plot-tarima.ts";
import { uuid } from "./huella.ts";
import { densidadDePublico, etiquetaElemento, formaDePublico, formasConLado, leerPlano, tieneMusico, modosSalida, pies, tiposSalida, type Elemento, type Plano } from "./stage-plot-modelo.ts";

export const estadosVersion = { borrador: "Borrador", enviada: "Enviada", aprobada: "Aprobada" } as const;
export type EstadoVersion = keyof typeof estadosVersion;

export const CLAVE_VERSIONES = "msound:stage-plot:versiones";
export const MAX_VERSIONES = 20;

/** Copia del plano en un momento dado, con el estado en que se encontraba (borrador, enviada al cliente o aprobada). */
export interface Version {
  id: string;
  nombre: string;
  estado: EstadoVersion;
  fecha: string;
  contenido: string;
  /** Número de revisión con el que se identifica ante el cliente. Se asigna al guardar y no cambia. */
  numero: number;
}

export function esEstadoVersion(valor: unknown): valor is EstadoVersion {
  return typeof valor === "string" && Object.hasOwn(estadosVersion, valor);
}

export function crearVersion(plano: Plano, nombre: string, estado: EstadoVersion = "borrador", ahora = new Date(), anteriores: readonly Version[] = []): Version {
  return { id: uuid(), nombre: nombre.trim().slice(0, 60) || "Sin nombre", estado, fecha: ahora.toISOString(), contenido: JSON.stringify(plano),
    numero: Math.max(0, ...anteriores.map(v => v.numero)) + 1 };
}

/** Lee la lista guardada. Ignora lo que no sea una versión válida y lo que ya no se pueda abrir como plano. */
export function leerVersiones(texto: string | null): Version[] {
  if (!texto) return [];
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { return []; }
  if (!Array.isArray(datos)) return [];
  const versiones: (Omit<Version, "numero"> & { numero?: number })[] = [];
  for (const dato of datos.slice(0, MAX_VERSIONES)) {
    if (typeof dato !== "object" || dato === null) continue;
    const { id, nombre, estado, fecha, contenido, numero } = dato as Record<string, unknown>;
    if (typeof id !== "string" || typeof nombre !== "string" || !esEstadoVersion(estado) || typeof fecha !== "string" || typeof contenido !== "string") continue;
    if (Number.isNaN(Date.parse(fecha))) continue;
    try { leerPlano(contenido); } catch { continue; }
    versiones.push({ id, nombre: nombre.slice(0, 60), estado, fecha, contenido, ...(Number.isInteger(numero) && (numero as number) > 0 ? { numero: numero as number } : {}) });
  }
  // Las guardadas antes de numerar las revisiones toman su número según la fecha.
  let ultimo = 0;
  for (const version of [...versiones].sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha))) {
    version.numero ??= ultimo + 1;
    ultimo = Math.max(ultimo, version.numero);
  }
  return versiones as Version[];
}

const numeros = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const n = (valor: number) => numeros.format(valor);

function datosDeCaptacion({ microfono, pie, fantasma }: Elemento["entradas"][number]) {
  const datos = [microfono?.trim(), pie && `pie: ${pies[pie].toLowerCase()}`, fantasma && "48 V"].filter(Boolean);
  return datos.length ? ` (${datos.join(", ")})` : "";
}
function resumenEntradas(elemento: Elemento) {
  return elemento.entradas.map(entrada => `${entrada.canal} ${entrada.senal.trim() || "sin señal"}${datosDeCaptacion(entrada)}`).join(", ") || "sin canales";
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Nombre legible de los campos que no tienen una frase propia, para que ningún cambio pase como «Sin cambios». */
const camposElemento: Record<string, string> = {
  tipo: "tipo de equipo", referencia: "referencia del catálogo", saxo: "tipo de saxofón", foto: "foto", fotoPlanta: "foto desde arriba",
  estructura: "unión de la estructura", colgadoDe: "estructura de la que cuelga", parejaDe: "line array del otro lado", pantalla: "módulos de la pantalla",
};
const camposPlano: Record<string, string> = {
  rejilla: "ajuste a la rejilla", hoja: "hoja de impresión", capas: "capas visibles", areaImpresion: "área de impresión",
  camaras: "cámaras de presentación", cotas: "cotas", ocultarCotas: "visibilidad de las cotas", cableado: "cableado y stage box",
  logo: "logo", recinto: "plano del recinto", textos: "horarios, repertorio u hospitalidad",
};
const tratadosElemento = new Set(["id", "x", "y", "z", "giro", "ancho", "fondo", "alto", "etiqueta", "modeloComercial", "entradas", "grupo", "vatios", "circuito", "notas", "musico", "alturaSoporte"]);
const tratadosPlano = new Set(["formato", "version", "nombre", "ancho", "fondo", "alturaEscenario", "forma", "pasarelas", "publico", "formaPublico", "ladoPublico", "anchoPublico", "tipoPublico", "densidadPublico", "pasilloPublico", "preferencial", "ladoIzquierdo", "ladoDerecho", "atras", "adelante", "elementos", "salidas", "energia", "retardos", "notas", "rider", "riderPropio", "canalesVacios", "mostrarMusicos"]);

function otrosCampos(anterior: object, actual: object, tratados: Set<string>, nombres: Record<string, string>): string[] {
  const a = anterior as Record<string, unknown>, b = actual as Record<string, unknown>;
  const claves = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(clave => !tratados.has(clave) && !igual(a[clave], b[clave]));
  return claves.map(clave => nombres[clave] ?? clave);
}

function describirMusico(e: Elemento) {
  if (!tieneMusico(e)) return "sin músico";
  const partes = ["con músico"];
  if (e.musico?.postura) partes.push(e.musico.postura === "sentado" ? "sentado" : "de pie");
  if (e.musico?.estatura) partes.push(`${n(e.musico.estatura)} m`);
  return partes.join(", ");
}

/** Describe en frases cortas lo que cambió entre dos versiones del plano. Devuelve una lista vacía si son iguales en lo que importa. */
export function compararPlanos(anterior: Plano, actual: Plano): string[] {
  const cambios: string[] = [];
  if (anterior.nombre !== actual.nombre) cambios.push(`Nombre del montaje: «${anterior.nombre}» → «${actual.nombre}».`);
  if (anterior.ancho !== actual.ancho || anterior.fondo !== actual.fondo || anterior.alturaEscenario !== actual.alturaEscenario) {
    cambios.push(`Escenario: ${n(anterior.ancho)} × ${n(anterior.fondo)} m, tarima ${n(anterior.alturaEscenario)} m → ${n(actual.ancho)} × ${n(actual.fondo)} m, tarima ${n(actual.alturaEscenario)} m.`);
  }
  const formaTarima = (p: Plano) => nombresFormaTarima[p.forma ?? "rectangular"].toLowerCase();
  if (formaTarima(anterior) !== formaTarima(actual)) cambios.push(`Forma de la tarima: ${formaTarima(anterior)} → ${formaTarima(actual)}.`);
  const avances = (p: Plano) => p.pasarelas?.map(({ forma, ancho, largo, desde, x }) => `${nombresPieza[forma].toLowerCase()} de ${n(ancho)} × ${n(largo)} m en X ${n(x)}${desde ? `, a ${n(desde)} m del frente` : ""}`).join("; ") || "ninguna";
  if (avances(anterior) !== avances(actual)) cambios.push(`Pasarelas: ${avances(anterior)} → ${avances(actual)}.`);
  if ((anterior.publico ?? 0) !== (actual.publico ?? 0)) cambios.push(`Zona de público: ${n(anterior.publico ?? 0)} m → ${n(actual.publico ?? 0)} m.`);
  const nombresForma = { frontal: "frontal", lateral: "lateral", alrededor: "alrededor", esquina: "de frente y a la", tresLados: "por tres lados", dosCostados: "a ambos costados" };
  const forma = (p: Plano) => nombresForma[formaDePublico(p)] + (formasConLado.includes(formaDePublico(p)) ? ` ${p.ladoPublico === "izquierda" ? "izquierda" : "derecha"}` : "");
  if (forma(anterior) !== forma(actual)) cambios.push(`Forma del público: ${forma(anterior)} → ${forma(actual)}.`);
  if ((anterior.anchoPublico ?? 0) !== (actual.anchoPublico ?? 0))
    cambios.push(`Ancho del público: ${anterior.anchoPublico ? n(anterior.anchoPublico) + " m" : "todo el plano"} → ${actual.anchoPublico ? n(actual.anchoPublico) + " m" : "todo el plano"}.`);
  const tipoDePublico = (p: Plano) => p.tipoPublico ? `${{ dePie: "de pie", sentado: "sentado", mesas: "en mesas" }[p.tipoPublico]} (${n(densidadDePublico(p))} personas/m²)` : "sin definir";
  if (tipoDePublico(anterior) !== tipoDePublico(actual)) cambios.push(`Tipo de público: ${tipoDePublico(anterior)} → ${tipoDePublico(actual)}.`);
  if ((anterior.pasilloPublico ?? 0) !== (actual.pasilloPublico ?? 0)) cambios.push(`Pasillo del público: ${n(anterior.pasilloPublico ?? 0)} m → ${n(actual.pasilloPublico ?? 0)} m.`);
  if ((anterior.preferencial ?? 0) !== (actual.preferencial ?? 0)) cambios.push(`Zona preferencial: ${n(anterior.preferencial ?? 0)} m → ${n(actual.preferencial ?? 0)} m.`);
  if ((anterior.ladoIzquierdo ?? 0) !== (actual.ladoIzquierdo ?? 0)) cambios.push(`Espacio a la izquierda: ${n(anterior.ladoIzquierdo ?? 0)} m → ${n(actual.ladoIzquierdo ?? 0)} m.`);
  if ((anterior.ladoDerecho ?? 0) !== (actual.ladoDerecho ?? 0)) cambios.push(`Espacio a la derecha: ${n(anterior.ladoDerecho ?? 0)} m → ${n(actual.ladoDerecho ?? 0)} m.`);
  if ((anterior.atras ?? 0) !== (actual.atras ?? 0)) cambios.push(`Espacio de atrás: ${n(anterior.atras ?? 0)} m → ${n(actual.atras ?? 0)} m.`);
  if ((anterior.adelante ?? 0) !== (actual.adelante ?? 0)) cambios.push(`Espacio de adelante: ${n(anterior.adelante ?? 0)} m → ${n(actual.adelante ?? 0)} m.`);
  const antes = new Map(anterior.elementos.map(elemento => [elemento.id, elemento]));
  const ahora = new Map(actual.elementos.map(elemento => [elemento.id, elemento]));
  for (const [id, elemento] of ahora) if (!antes.has(id)) cambios.push(`Añadido: ${etiquetaElemento(elemento)}.`);
  for (const [id, elemento] of antes) if (!ahora.has(id)) cambios.push(`Quitado: ${etiquetaElemento(elemento)}.`);
  for (const [id, nuevo] of ahora) {
    const viejo = antes.get(id);
    if (!viejo) continue;
    const nombre = etiquetaElemento(nuevo);
    if (viejo.x !== nuevo.x || viejo.y !== nuevo.y || viejo.z !== nuevo.z) {
      cambios.push(`Movido: ${nombre} de (${n(viejo.x)}; ${n(viejo.y)}; Z ${n(viejo.z)}) a (${n(nuevo.x)}; ${n(nuevo.y)}; Z ${n(nuevo.z)}) m.`);
    }
    if (viejo.giro !== nuevo.giro) cambios.push(`Giro de ${nombre}: ${n(viejo.giro)}° → ${n(nuevo.giro)}°.`);
    if (viejo.etiqueta !== nuevo.etiqueta || viejo.modeloComercial !== nuevo.modeloComercial) cambios.push(`Cambió el nombre o modelo de ${etiquetaElemento(viejo)} a ${nombre}.`);
    if (resumenEntradas(viejo) !== resumenEntradas(nuevo)) cambios.push(`Canales de ${nombre}: ${resumenEntradas(viejo)} → ${resumenEntradas(nuevo)}.`);
    if ((viejo.grupo ?? "") !== (nuevo.grupo ?? "")) cambios.push(`Grupo de ${nombre}: ${viejo.grupo || "ninguno"} → ${nuevo.grupo || "ninguno"}.`);
    if ((viejo.vatios ?? 0) !== (nuevo.vatios ?? 0) || (viejo.circuito ?? "") !== (nuevo.circuito ?? "")) {
      const describir = (e: Elemento) => `${n(e.vatios ?? 0)} W en ${e.circuito || "sin circuito"}`;
      cambios.push(`Energía de ${nombre}: ${describir(viejo)} → ${describir(nuevo)}.`);
    }
    if (viejo.notas.trim() !== nuevo.notas.trim()) cambios.push(`Notas de ${nombre} modificadas.`);
    if (viejo.ancho !== nuevo.ancho || viejo.fondo !== nuevo.fondo || viejo.alto !== nuevo.alto) {
      cambios.push(`Medidas de ${nombre}: ${n(viejo.ancho)} × ${n(viejo.fondo)} × ${n(viejo.alto)} m → ${n(nuevo.ancho)} × ${n(nuevo.fondo)} × ${n(nuevo.alto)} m.`);
    }
    if ((viejo.alturaSoporte ?? 0) !== (nuevo.alturaSoporte ?? 0)) cambios.push(`Altura del soporte de ${nombre}: ${viejo.alturaSoporte ? `${n(viejo.alturaSoporte)} m` : "sin soporte"} → ${nuevo.alturaSoporte ? `${n(nuevo.alturaSoporte)} m` : "sin soporte"}.`);
    if (describirMusico(viejo) !== describirMusico(nuevo)) cambios.push(`Músico de ${nombre}: ${describirMusico(viejo)} → ${describirMusico(nuevo)}.`);
    else if (!igual(viejo.musico?.interpretacion, nuevo.musico?.interpretacion)) cambios.push(`Interpretación o espacio del músico de ${nombre} modificados.`);
    else if (!igual(viejo.musico, nuevo.musico)) cambios.push(`Apariencia del músico de ${nombre} modificada.`);
    if (!igual(viejo.entradas.map(e => e.patch), nuevo.entradas.map(e => e.patch))) cambios.push(`Patch de ${nombre} modificado.`);
    const otros = otrosCampos(viejo, nuevo, tratadosElemento, camposElemento);
    if (otros.length) cambios.push(`Otros ajustes de ${nombre}: ${otros.join(", ")}.`);
  }
  if ((anterior.mostrarMusicos ?? true) !== (actual.mostrarMusicos ?? true)) {
    cambios.push(`Músicos en el plano: ${anterior.mostrarMusicos === false ? "ocultos" : "visibles"} → ${actual.mostrarMusicos === false ? "ocultos" : "visibles"}.`);
  }
  const textoSalidas = ({ salidas = [], elementos }: Plano) => salidas.map(salida => {
    const equipo = elementos.find(elemento => elemento.id === salida.elementoId);
    return `${salida.nombre} (${tiposSalida[salida.tipo]}${salida.modo ? " " + modosSalida[salida.modo].toLowerCase() : ""}, ${salida.destino || "sin destino"}${salida.canales?.length ? `, canales ${salida.canales.join(", ")}` : ""}${equipo ? `, equipo ${etiquetaElemento(equipo)}` : ""})`;
  }).join("; ") || "ninguna";
  if (textoSalidas(anterior) !== textoSalidas(actual)) cambios.push(`Salidas de monitor: ${textoSalidas(anterior)} → ${textoSalidas(actual)}.`);
  if (JSON.stringify(anterior.energia ?? null) !== JSON.stringify(actual.energia ?? null)) cambios.push("Ajustes de energía (voltaje o breaker) modificados.");
  if (JSON.stringify(anterior.retardos ?? null) !== JSON.stringify(actual.retardos ?? null)) cambios.push("Ajustes de retardos modificados.");
  if (anterior.notas.trim() !== actual.notas.trim()) cambios.push("Notas de montaje modificadas.");
  const nombreRider = (p: Plano) => p.riderPropio ? `«${p.riderPropio.nombre.trim() || "Rider"}» (propio)` : p.rider ?? "ninguno";
  if (nombreRider(anterior) !== nombreRider(actual)) cambios.push(`Rider: ${nombreRider(anterior)} → ${nombreRider(actual)}.`);
  if (anterior.riderPropio && actual.riderPropio && !igual(anterior.riderPropio.equipos, actual.riderPropio.equipos)) {
    const cuenta = (p: Plano) => new Map(p.riderPropio!.equipos.map(e => [`${e.nombre}${e.reserva ? " (respaldo)" : ""}`, e.cantidad] as const));
    const a = cuenta(anterior), b = cuenta(actual);
    const detalle = [...new Set([...a.keys(), ...b.keys()])].filter(n => a.get(n) !== b.get(n)).map(n => `${n} ${a.get(n) ?? 0} → ${b.get(n) ?? 0}`);
    cambios.push(`Equipos del rider: ${detalle.join("; ") || "sección, tipo, orden o notas modificados"}.`);
  }
  if (!igual(anterior.canalesVacios, actual.canalesVacios)) cambios.push(`Canales vacíos: ${anterior.canalesVacios?.join(", ") ?? "ninguno"} → ${actual.canalesVacios?.join(", ") ?? "ninguno"}.`);
  const otros = otrosCampos(anterior, actual, tratadosPlano, camposPlano);
  if (otros.length) cambios.push(`Otros ajustes del plano: ${otros.join(", ")}.`);
  return cambios;
}
