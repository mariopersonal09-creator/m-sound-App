// Rider propio: el que se escribe en la app y viaja dentro del plano. Lógica sin pantalla.
import { inventarioRider, listasBackline, referenciaDeEquipo } from "./stage-plot-backline.ts";
import { inventarioPlano, listaCanales, MAX_CANAL, MAX_ETIQUETA, nombreReferencia, seccionesRider, tipos,
  type Elemento, type Entrada, type EquipoRider, type Plano, type RiderBackline, type RiderPropio, type SeccionRider, type Tipo } from "./stage-plot-modelo.ts";

export const titulosSeccion: Record<SeccionRider, readonly [es: string, en: string]> = {
  backline: ["Backline", "Backline"], microfonia: ["Micrófonos", "Microphones"], audio: ["PA y monitoreo", "PA and monitoring"],
  luces: ["Luces", "Lighting"], video: ["Video", "Video"], montaje: ["Montaje y energía", "Staging and power"],
};

const montajePuro = new Set<Tipo>(["tarima", "truss", "energia", "pistaBaile", "escalera", "rampa", "baranda", "vallaPublico", "vallaPeatonal", "casaConsolas", "carpa", "carpaCerrada",
  "techoDosAguas", "techoArco", "techoInclinado", "torreSonido", "torreLuces", "arcoEntrada", "marcoPantalla"]);
/** Sección en la que se pide un tipo de equipo. Los soportes van con el backline, que es quien los trae. */
export function seccionDeTipo(tipo: Tipo): SeccionRider {
  const { grupo } = tipos[tipo];
  if (grupo === "iluminacion") return "luces";
  if (grupo === "audio" || grupo === "microfonia") return grupo;
  if (grupo === "efectos") return "montaje";
  if (tipo === "led" || tipo === "camaraVideo" || tipo === "switcher") return "video";
  return tipo === "otro" || montajePuro.has(tipo) ? "montaje" : "backline";
}

/** Tipos que se ofrecen en cada sección. «Otro» sirve en todas: consola, procesador, cámara, operador… */
export const tiposDeSeccion = (seccion: SeccionRider): Tipo[] =>
  [...(Object.keys(tipos) as Tipo[]).filter(tipo => tipo !== "otro" && seccionDeTipo(tipo) === seccion), "otro"];

const equipoDe = (nombre: string, tipo: Tipo, cantidad: number, reserva?: boolean): EquipoRider =>
  ({ nombre, seccion: seccionDeTipo(tipo), tipo, cantidad, ...(reserva ? { reserva } : {}) });

/** Copia editable de una lista de la app. */
export function copiarRider(lista: RiderBackline): RiderPropio {
  const { nombre, equipos } = listasBackline[lista];
  return { nombre, equipos: equipos.map(e => equipoDe(e.nombre, e.tipo, e.cantidad, "reserva" in e && e.reserva)) };
}

const unidades = (e: Elemento) => e.arreglo?.cajas ?? 1;

/** Rider que pide lo que ya está en el plano. Las pantallas se piden enteras y los line arrays por cajas. */
export function riderDelPlano(plano: Plano): RiderPropio {
  const equipos = inventarioPlano(plano).flatMap(grupo => grupo.modelos.map(({ tipo, elementos }) =>
    equipoDe(nombreReferencia(elementos[0]) || (elementos.length === 1 && elementos[0].etiqueta.trim()) || tipos[tipo].nombre, tipo,
      elementos.reduce((suma, e) => suma + unidades(e), 0))));
  return { nombre: plano.nombre.trim(), equipos };
}

/** Señal captada sin micrófono ni caja directa elegidos: la lista lo dice en vez de poner el instrumento en esa columna. */
export const faltaMicrofono = (elemento: Elemento, entrada: Entrada) =>
  !entrada.microfono?.trim() && tipos[elemento.tipo].grupo !== "microfonia" && elemento.tipo !== "di";

const clave = (nombre: string) => nombre.trim().toLocaleLowerCase("es");

export interface FilaRider { nombre: string; colocados: number; rider: number; reserva: number; seccion?: SeccionRider; notas?: string; tipo?: Tipo; porTipo?: boolean }

/** Cuenta lo colocado: primero por nombre y, lo que no coincide, por tipo de equipo. Lo de tipo «otro» solo cuenta por nombre. */
export function inventarioPropio(plano: Plano, rider: RiderPropio): { nombre: string; equipos: FilaRider[] } {
  const filas: FilaRider[] = rider.equipos.map(({ nombre, seccion, tipo, cantidad, reserva, notas }) =>
    ({ nombre, seccion, tipo, colocados: 0, rider: reserva ? 0 : cantidad, reserva: reserva ? cantidad : 0, ...(notas ? { notas } : {}) }));
  const vigentes = filas.filter(fila => !fila.reserva);
  const sueltos: Elemento[] = [];
  for (const e of plano.elementos) {
    const nombres = [nombreReferencia(e), e.etiqueta].filter(n => n.trim()).map(clave);
    const fila = vigentes.find(f => (f.tipo === e.tipo || f.tipo === "otro") && (nombres.includes(clave(f.nombre)) || nombres.includes(clave(f.nombre.slice(0, MAX_ETIQUETA)))));
    if (fila) fila.colocados += unidades(e); else sueltos.push(e);
    for (const [nombre, cantidad] of referenciaDeEquipo(e)?.incluye ?? []) {
      const anexo = vigentes.find(f => clave(f.nombre) === clave(nombre));
      if (anexo) anexo.colocados += cantidad;
    }
  }
  for (const e of sueltos) {
    if (e.tipo === "otro") continue;
    const mismas = vigentes.filter(f => f.tipo === e.tipo);
    const fila = mismas.find(f => f.colocados < f.rider) ?? mismas.at(-1);
    if (fila) { fila.colocados += unidades(e); fila.porTipo = true; }
  }
  return { nombre: rider.nombre.trim() || "Rider", equipos: seccionesRider.flatMap(seccion => filas.filter(f => f.seccion === seccion)) };
}

/** El rider del plano, sea propio o una lista de la app, con lo que ya está colocado. */
export function inventarioDelRider(plano: Plano): { nombre: string; equipos: FilaRider[] } | undefined {
  return plano.riderPropio ? inventarioPropio(plano, plano.riderPropio) : inventarioRider(plano);
}

/** Canales que el rider deja vacíos y que ningún equipo usa. */
export function canalesLibresDelRider(plano: Plano): number[] {
  const usados = new Set(listaCanales(plano).map(c => c.entrada.canal));
  return (plano.canalesVacios ?? []).filter(canal => !usados.has(canal));
}

/** Intercala los canales vacíos en unas filas ya ordenadas por canal. */
export function conCanalesVacios<T>(filas: readonly { canal: number; fila: T }[], vacios: readonly number[], crear: (canal: number) => T): T[] {
  return [...filas, ...vacios.map(canal => ({ canal, fila: crear(canal) }))].sort((a, b) => a.canal - b.canal).map(f => f.fila);
}

/** [6,7,8,21] → «6-8, 21». */
export function textoDeCanales(canales: readonly number[]): string {
  const tramos: [number, number][] = [];
  for (const canal of canales) {
    const ultimo = tramos.at(-1);
    if (ultimo && canal === ultimo[1] + 1) ultimo[1] = canal; else tramos.push([canal, canal]);
  }
  return tramos.map(([a, b]) => a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}-${b}`).join(", ");
}

/** «6-8, 21 y 22» → [6,7,8,21,22]. Lanza un mensaje para la persona si algo no se entiende. */
export function leerCanales(texto: string): number[] {
  const canales = new Set<number>();
  for (const parte of texto.split(/[,;]|\s+y\s+|\n/i).map(p => p.trim()).filter(Boolean)) {
    const tramo = /^(\d{1,3})(?:\s*(?:-|–|a)\s*(\d{1,3}))?$/.exec(parte);
    const desde = Number(tramo?.[1]), hasta = Number(tramo?.[2] ?? tramo?.[1]);
    if (!tramo || desde < 1 || hasta < desde || hasta > MAX_CANAL) throw new Error(`No entiendo «${parte}». Escribe los canales así: 6-8, 21, 22.`);
    for (let canal = desde; canal <= hasta; canal++) canales.add(canal);
  }
  return [...canales].sort((a, b) => a - b);
}

/** Cómo va cada equipo, en palabras: «Completo», «Faltan 2», «Sobra 1» o «Respaldo». */
export function estadoDeFila({ rider, colocados, reserva }: Pick<FilaRider, "rider" | "colocados" | "reserva">, ingles = false): string {
  const falta = rider - colocados, partes: string[] = [];
  if (rider) partes.push(falta > 0 ? ingles ? `${falta} missing` : `${falta === 1 ? "Falta" : "Faltan"} ${falta}`
    : falta < 0 ? ingles ? `${-falta} extra` : `${falta === -1 ? "Sobra" : "Sobran"} ${-falta}` : ingles ? "Complete" : "Completo");
  if (reserva) partes.push(rider ? ingles ? `${reserva} spare` : `${reserva} de respaldo` : ingles ? "Spare" : "Respaldo");
  return partes.join(" · ") || "—";
}
