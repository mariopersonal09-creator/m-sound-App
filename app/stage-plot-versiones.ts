import { etiquetaElemento, leerPlano, tiposSalida, type Elemento, type Plano } from "./stage-plot-modelo.ts";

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
}

export function esEstadoVersion(valor: unknown): valor is EstadoVersion {
  return typeof valor === "string" && Object.hasOwn(estadosVersion, valor);
}

export function crearVersion(plano: Plano, nombre: string, estado: EstadoVersion = "borrador", ahora = new Date()): Version {
  return { id: crypto.randomUUID(), nombre: nombre.trim().slice(0, 60) || "Sin nombre", estado, fecha: ahora.toISOString(), contenido: JSON.stringify(plano) };
}

/** Lee la lista guardada. Ignora lo que no sea una versión válida y lo que ya no se pueda abrir como plano. */
export function leerVersiones(texto: string | null): Version[] {
  if (!texto) return [];
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { return []; }
  if (!Array.isArray(datos)) return [];
  const versiones: Version[] = [];
  for (const dato of datos.slice(0, MAX_VERSIONES)) {
    if (typeof dato !== "object" || dato === null) continue;
    const { id, nombre, estado, fecha, contenido } = dato as Record<string, unknown>;
    if (typeof id !== "string" || typeof nombre !== "string" || !esEstadoVersion(estado) || typeof fecha !== "string" || typeof contenido !== "string") continue;
    if (Number.isNaN(Date.parse(fecha))) continue;
    try { leerPlano(contenido); } catch { continue; }
    versiones.push({ id, nombre: nombre.slice(0, 60), estado, fecha, contenido });
  }
  return versiones;
}

const numeros = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const n = (valor: number) => numeros.format(valor);

function resumenEntradas(elemento: Elemento) {
  return elemento.entradas.map(entrada => `${entrada.canal} ${entrada.senal.trim() || "sin señal"}`).join(", ") || "sin canales";
}

/** Describe en frases cortas lo que cambió entre dos versiones del plano. Devuelve una lista vacía si son iguales en lo que importa. */
export function compararPlanos(anterior: Plano, actual: Plano): string[] {
  const cambios: string[] = [];
  if (anterior.nombre !== actual.nombre) cambios.push(`Nombre del montaje: «${anterior.nombre}» → «${actual.nombre}».`);
  if (anterior.ancho !== actual.ancho || anterior.fondo !== actual.fondo || anterior.alturaEscenario !== actual.alturaEscenario) {
    cambios.push(`Escenario: ${n(anterior.ancho)} × ${n(anterior.fondo)} m, tarima ${n(anterior.alturaEscenario)} m → ${n(actual.ancho)} × ${n(actual.fondo)} m, tarima ${n(actual.alturaEscenario)} m.`);
  }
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
  }
  const textoSalidas = ({ salidas = [], elementos }: Plano) => salidas.map(salida => {
    const equipo = elementos.find(elemento => elemento.id === salida.elementoId);
    return `${salida.nombre} (${tiposSalida[salida.tipo]}, ${salida.destino || "sin destino"}${equipo ? `, equipo ${etiquetaElemento(equipo)}` : ""})`;
  }).join("; ") || "ninguna";
  if (textoSalidas(anterior) !== textoSalidas(actual)) cambios.push(`Salidas de monitor: ${textoSalidas(anterior)} → ${textoSalidas(actual)}.`);
  if (JSON.stringify(anterior.energia ?? null) !== JSON.stringify(actual.energia ?? null)) cambios.push("Ajustes de energía (voltaje o breaker) modificados.");
  if (JSON.stringify(anterior.retardos ?? null) !== JSON.stringify(actual.retardos ?? null)) cambios.push("Ajustes de retardos modificados.");
  if (anterior.notas.trim() !== actual.notas.trim()) cambios.push("Notas de montaje modificadas.");
  if ((anterior.rider ?? "") !== (actual.rider ?? "")) cambios.push(`Rider: ${anterior.rider ?? "ninguno"} → ${actual.rider ?? "ninguno"}.`);
  return cambios;
}
