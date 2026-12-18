import type { Punto2d } from "./stage-plot-camara-2d.ts";
import type { Elemento, Entrada, Plano } from "./stage-plot-modelo.ts";

export interface AsignacionPatch { cajaId: string; puerto: number }
export interface AjustesCableado { margenM: number; visible: boolean }
export const MAX_PUERTO = 999;
export const MAX_MARGEN_CABLE = 100;
export const ajustesCableado = (plano: Plano): AjustesCableado => plano.cableado ?? { margenM: 1, visible: false };

export function puertoDisponible(plano: Plano, cajaId: string, entrada: Entrada, pedido?: number) {
  const ocupados = new Set(plano.elementos.flatMap(e => e.entradas)
    .filter(otra => otra !== entrada && otra.patch?.cajaId === cajaId).map(otra => otra.patch!.puerto));
  if (pedido !== undefined) return Number.isInteger(pedido) && pedido >= 1 && pedido <= MAX_PUERTO && !ocupados.has(pedido) ? pedido : undefined;
  for (let puerto = 1; puerto <= MAX_PUERTO; puerto++) if (!ocupados.has(puerto)) return puerto;
}

/** Suelta referencias a cajas eliminadas sin cambiar las entradas ni sus canales. */
export function soltarPatchSinCaja(elementos: Elemento[]): Elemento[] {
  const cajas = new Set(elementos.filter(e => e.tipo === "caja").map(e => e.id));
  return elementos.map(elemento => {
    const faltaCaja = (entrada: Entrada) => entrada.patch && (!cajas.has(entrada.patch.cajaId) || entrada.patch.cajaId === elemento.id);
    if (!elemento.entradas.some(faltaCaja)) return elemento;
    return { ...elemento, entradas: elemento.entradas.map(entrada => {
      if (!faltaCaja(entrada)) return entrada;
      const { patch, ...resto } = entrada;
      return resto;
    }) };
  });
}

export function longitudDeCable(origen: Elemento, caja: Elemento, margen: number) {
  return Math.abs(origen.x - caja.x) + Math.abs(origen.y - caja.y) + Math.abs(origen.z - caja.z) + margen;
}

export function filasDePatch(plano: Plano) {
  const cajas = new Map(plano.elementos.filter(e => e.tipo === "caja").map(e => [e.id, e]));
  const orden = new Map([...cajas.keys()].map((id, i) => [id, i]));
  const { margenM } = ajustesCableado(plano);
  return plano.elementos.flatMap(equipo => equipo.entradas.flatMap(entrada => {
    const patch = entrada.patch;
    const caja = patch && cajas.get(patch.cajaId);
    return caja && patch ? [{ equipo, entrada, caja, puerto: patch.puerto, metros: longitudDeCable(equipo, caja, margenM) }] : [];
  })).sort((a, b) => orden.get(a.caja.id)! - orden.get(b.caja.id)! || a.puerto - b.puerto);
}

function rangosDeCanales(valores: number[]) {
  const canales = [...new Set(valores)].sort((a, b) => a - b);
  const rangos: [number, number][] = [];
  for (const canal of canales) {
    const ultimo = rangos.at(-1);
    if (ultimo && ultimo[1] + 1 === canal) ultimo[1] = canal;
    else rangos.push([canal, canal]);
  }
  return rangos.map(([a, b]) => a === b ? String(a) : a === b - 1 ? `${a}·${b}` : `${a}–${b}`).join("·");
}

/** Junta canales con los mismos extremos. Los quiebres se separan por puerto sin alargar el recorrido. */
export function rutasDeCableado(plano: Plano) {
  const porCaja = new Map<string, Map<string, ReturnType<typeof filasDePatch>>>();
  for (const fila of filasDePatch(plano)) {
    const destinos = porCaja.get(fila.caja.id) ?? new Map<string, ReturnType<typeof filasDePatch>>();
    porCaja.set(fila.caja.id, destinos);
    const rutas = destinos.get(fila.equipo.id) ?? [];
    destinos.set(fila.equipo.id, rutas);
    rutas.push(fila);
  }
  return [...porCaja.values()].flatMap((destinos, color) => [...destinos.values()].map((filas, i) => {
    const { equipo, caja } = filas[0];
    const fraccion = 0.25 + 0.5 * (i + 1) / (destinos.size + 1);
    const x = equipo.x + (caja.x - equipo.x) * fraccion;
    const y = equipo.y + (caja.y - equipo.y) * fraccion;
    const a: Punto2d = [equipo.x, equipo.y], b: Punto2d = [caja.x, caja.y];
    const puntos: Punto2d[] = Math.abs(equipo.x - caja.x) >= Math.abs(equipo.y - caja.y)
      ? [a, [x, equipo.y], [x, caja.y], b] : [a, [equipo.x, y], [caja.x, y], b];
    return { equipo, caja, puertos: filas.map(f=>f.puerto), puntos, canales: rangosDeCanales(filas.map(({ entrada }) => entrada.canal)), color };
  }));
}
