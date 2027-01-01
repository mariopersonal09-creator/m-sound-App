// Equipos colgados de una estructura. El plano guarda solo de qué pieza cuelga cada uno (`colgadoDe`); su posición sigue
// siendo absoluta. Abrir un plano nunca crea estas uniones: las decide quien edita.
// Comprueba posiciones y espacio. No calcula cargas ni puntos de anclaje.

import { ganchoDe } from "./stage-plot-estructuras.ts";
import { altoDelMarco } from "./stage-plot-line-array.ts";
import { porticoDe, puntoGirado, tramoLibre } from "./stage-plot-portico.ts";
import { limitesPlano, MAX_Z, pisoEn, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

const colgables = new Set<Tipo>(["lineArray", "beam", "wash", "parLed", "blinder", "luz", "barraLed", "leko", "led"]);
/** Un line array apilado va sobre el piso o los subgraves, así que no cuelga. */
export const puedeColgar = (e: Elemento) => colgables.has(e.tipo) && e.arreglo?.montaje !== "apilado";
/** Un truss tendido: el de pie es una torre y no recibe equipos colgados. */
export const esSoporte = (e: Elemento) => (e.tipo === "truss" && e.alto <= e.ancho) || Boolean(ganchoDe(e));
/** Altura de donde se enganchan los equipos: la cara de abajo del truss o de la viga de la torre. */
const zDeGancho = (s: Elemento) => s.z + (ganchoDe(s)?.bajo ?? 0);
/** El enganche a `largo` metros del centro, a lo largo de la estructura. La torre los lleva en el extremo de su brazo. */
const puntoDeGancho = (s: Elemento, largo: number) => puntoGirado(s, largo, -(ganchoDe(s)?.adelante ?? 0));

/** Cuánto quedó el equipo de su enganche, en alto o de costado. En una torre el gancho está arriba y adelante de su base. */
export function separacionDeGancho(soporte: Elemento, e: Elemento): number {
  const costado = enEjesDe(soporte, e.x, e.y)[1] + (ganchoDe(soporte)?.adelante ?? 0);
  return Math.max(Math.abs(zDeGancho(soporte) - e.z - altoColgado(e)), Math.abs(costado));
}

/** Desde la base del equipo hasta donde toca la estructura. Un line array suma su marco de colgar. */
export const altoColgado = (e: Elemento) => e.alto + (e.arreglo ? altoDelMarco(e.arreglo.caja) : 0);

/** Distancia vertical a la que un equipo suelto se pega a la estructura, en metros. */
export const IMAN_COLGADO = 0.6;
/** Cuánto puede quedar al costado del travesaño y seguir contando como debajo de él, en metros. */
const MARGEN_LATERAL = 0.35;

const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6 + 0;
const vuelta = (grados: number) => ((grados % 360) + 360) % 360;
type Pose = Pick<Elemento, "x" | "y" | "z" | "giro">;
const poseDe = ({ x, y, z, giro }: Elemento): Pose => ({ x, y, z, giro });

export function soporteDe(plano: Pick<Plano, "elementos">, e: Elemento): Elemento | undefined {
  const soporte = e.colgadoDe ? plano.elementos.find(otro => otro.id === e.colgadoDe) : undefined;
  return soporte && esSoporte(soporte) ? soporte : undefined;
}
/** La estructura con la que se trabaja al elegir un equipo: ella misma, la viga de adelante si es una torre, o de la que cuelga. */
export const soporteElegido = (plano: Pick<Plano, "elementos">, e: Elemento): Elemento | undefined =>
  esSoporte(e) ? e : porticoDe(plano, e)?.travesano ?? soporteDe(plano, e);
export const colgadosDe = (plano: Pick<Plano, "elementos">, soporte: Elemento): Elemento[] =>
  esSoporte(soporte) ? plano.elementos.filter(e => e.colgadoDe === soporte.id) : [];

/** Punto del plano en los ejes de la estructura: a lo largo y al costado. */
export function enEjesDe(soporte: Pick<Elemento, "x" | "y" | "giro">, x: number, y: number): [number, number] {
  return puntoGirado({ x: 0, y: 0, giro: -soporte.giro }, x - soporte.x, y - soporte.y);
}

/** Mitad del largo donde se puede colgar: en un pórtico, solo entre las torres. */
export function medioTramo(plano: Plano, soporte: Elemento): number {
  const portico = porticoDe(plano, soporte);
  return (portico ? tramoLibre(portico, soporte) : soporte.ancho) / 2;
}

/** Mitad de lo que tapa la torre central bajo el travesaño de un pórtico de tres torres: ahí no se cuelga. */
function medioCentral(plano: Plano, soporte: Elemento): number {
  const portico = porticoDe(plano, soporte);
  return portico?.centro && soporte === portico.travesano ? portico.centro.ancho / 2 : 0;
}

/** Mitad de lo que ocupa el equipo a lo largo de la estructura. */
export function medioAncho(soporte: Elemento, e: Elemento): number {
  const a = (e.giro - soporte.giro) * Math.PI / 180;
  return (Math.abs(Math.cos(a)) * e.ancho + Math.abs(Math.sin(a)) * e.fondo) / 2;
}

/** Cuánto se sale el equipo del tramo útil, en metros. */
export const excesoDelTramo = (plano: Plano, soporte: Elemento, e: Elemento) =>
  Math.max(0, Math.abs(enEjesDe(soporte, e.x, e.y)[0]) + medioAncho(soporte, e) - medioTramo(plano, soporte));

/**
 * Cuelga el equipo: lo centra bajo la estructura, con su cara superior pegada a la inferior de ella, a `largo` metros del centro
 * (o donde ya está). Devuelve el motivo si no cabe, sin cambiar nada.
 */
export function colgar(plano: Plano, e: Elemento, soporte: Elemento, largo = enEjesDe(soporte, e.x, e.y)[0]): string | undefined {
  if (!puedeColgar(e)) return "Este equipo no se cuelga de una estructura.";
  if (!esSoporte(soporte)) return "Solo se puede colgar de un truss tendido, del travesaño de una estructura, de una torre para line array o de un marco de pantalla.";
  const libre = medioTramo(plano, soporte) - medioAncho(soporte, e);
  if (libre < -1e-6) return "El equipo es más ancho que el tramo libre de la estructura.";
  let destino = Math.max(-libre, Math.min(libre, largo));
  const central = medioCentral(plano, soporte), junto = central ? central + medioAncho(soporte, e) : 0;
  if (junto && Math.abs(destino) < junto - 1e-6) {
    if (junto > libre + 1e-6) return "El equipo no cabe entre la torre central y la de un lado.";
    destino = destino < 0 ? -junto : junto;
  }
  const [x, y] = puntoDeGancho(soporte, destino);
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  if (x < x0 || x > x1 || y < y0 || y > y1) return "Ese punto de la estructura queda fuera del espacio del plano.";
  const z = redondear(zDeGancho(soporte) - altoColgado(e)), piso = pisoEn(plano, x, y);
  if (z < piso - 1e-6) return `No cabe colgado: le faltan ${(piso - z).toLocaleString("es-CO", { maximumFractionDigits: 2 })} m de altura.`;
  Object.assign(e, { x: redondear(x), y: redondear(y), z, colgadoDe: soporte.id });
  return undefined;
}

/** La estructura bajo la que está el equipo, con su cara superior a la altura de colgarse. */
export function soporteCercano(plano: Plano, e: Elemento): Elemento | undefined {
  if (!puedeColgar(e)) return undefined;
  const cima = e.z + altoColgado(e);
  return plano.elementos.filter(s => {
    if (!esSoporte(s) || Math.abs(zDeGancho(s) - cima) > IMAN_COLGADO) return false;
    const [largo, costado] = enEjesDe(s, e.x, e.y);
    return Math.abs(largo) <= s.ancho / 2 && Math.abs(costado + (ganchoDe(s)?.adelante ?? 0)) <= (ganchoDe(s) ? 0 : s.fondo / 2) + MARGEN_LATERAL;
  }).sort((a, b) => Math.abs(zDeGancho(a) - cima) - Math.abs(zDeGancho(b) - cima))[0];
}

/** Al soltar un equipo que se movió solo: se engancha a la estructura que tenga encima o se suelta de la que dejó atrás. */
export function acomodarAlSoltar(plano: Plano, e: Elemento): "colgado" | "suelto" | undefined {
  const soporte = soporteCercano(plano, e), antes = e.colgadoDe;
  if (soporte && !colgar(plano, e, soporte)) return antes === soporte.id ? undefined : "colgado";
  if (!antes) return undefined;
  delete e.colgadoDe;
  return "suelto";
}

/**
 * Tras mover un conjunto: lo colgado cuya estructura no se movió se reacomoda en ella o se suelta, y un equipo que se movió
 * solo se engancha a la estructura que tenga encima. Devuelve qué pasó con cada uno.
 */
export function acomodarMovidos(plano: Plano, movidos: readonly Elemento[]): { e: Elemento; paso: "colgado" | "suelto" }[] {
  return movidos.flatMap(e => {
    const soporte = soporteDe(plano, e);
    if (soporte ? movidos.includes(soporte) : movidos.length > 1) return [];
    const paso = acomodarAlSoltar(plano, e);
    return paso ? [{ e, paso }] : [];
  });
}

/** Ejecuta un cambio y lleva lo colgado con su estructura: mismo desplazamiento, misma subida y mismo giro. */
export function conColgados<T>(plano: Plano, cambiar: () => T): T {
  const previos = plano.elementos.flatMap(e => {
    const soporte = soporteDe(plano, e);
    return soporte ? [{ e, soporte, pose: poseDe(e), base: poseDe(soporte) }] : [];
  });
  const resultado = cambiar();
  if (!previos.length) return resultado;
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  for (const { e, soporte, pose, base } of previos) {
    if (e.colgadoDe !== soporte.id || (["x", "y", "z", "giro"] as const).every(eje => base[eje] === soporte[eje])) continue;
    const [x, y] = puntoGirado(soporte, ...enEjesDe(base, pose.x, pose.y));
    e.x = redondear(Math.max(x0, Math.min(x1, x)));
    e.y = redondear(Math.max(y0, Math.min(y1, y)));
    e.z = redondear(Math.min(MAX_Z, Math.max(pisoEn(plano, e.x, e.y), pose.z + soporte.z - base.z)));
    if (soporte.giro !== base.giro) e.giro = redondear(vuelta(pose.giro + soporte.giro - base.giro));
  }
  return resultado;
}

/** Reparte lo colgado con el mismo espacio libre entre equipos. Devuelve el motivo si no cabe, sin cambiar nada. */
export function repartirColgados(plano: Plano, soporte: Elemento): string | undefined {
  const equipos = colgadosDe(plano, soporte).map(e => ({ e, largo: enEjesDe(soporte, e.x, e.y)[0], medio: medioAncho(soporte, e) }))
    .sort((a, b) => a.largo - b.largo);
  if (equipos.length < 2) return "Cuelga al menos dos equipos para repartirlos.";
  if (medioCentral(plano, soporte)) return "Con una torre al centro no se reparte solo: acomoda los equipos a mano.";
  const medio = medioTramo(plano, soporte);
  const hueco = (2 * medio - equipos.reduce((suma, { medio }) => suma + 2 * medio, 0)) / (equipos.length + 1);
  if (hueco < 0) return "Los equipos colgados no caben uno al lado del otro en este tramo.";
  let borde = -medio;
  const destinos = equipos.map(({ e, medio }) => {
    const [x, y] = puntoDeGancho(soporte, borde + hueco + medio);
    borde += hueco + 2 * medio;
    return { e, x: redondear(x), y: redondear(y) };
  });
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  if (destinos.some(({ x, y }) => x < x0 || x > x1 || y < y0 || y > y1)) return "Parte de la estructura queda fuera del espacio del plano.";
  for (const { e, x, y } of destinos) Object.assign(e, { x, y });
  return undefined;
}

/** Sitio libre más cercano en la misma estructura para otra pieza igual, en metros desde su centro. */
export function huecoLibre(plano: Plano, soporte: Elemento, e: Elemento): number | undefined {
  const medio = medioAncho(soporte, e), libre = medioTramo(plano, soporte) - medio;
  const ocupados = colgadosDe(plano, soporte).map(o => [enEjesDe(soporte, o.x, o.y)[0], medioAncho(soporte, o)] as const);
  const central = medioCentral(plano, soporte);
  if (central) ocupados.push([0, central]);
  const origen = enEjesDe(soporte, e.x, e.y)[0];
  const candidatos = [origen, 0, ...ocupados.flatMap(([largo, otro]) => [largo + otro + medio + 0.05, largo - otro - medio - 0.05])];
  return candidatos.filter(c => Math.abs(c) <= libre + 1e-6 && ocupados.every(([largo, otro]) => Math.abs(c - largo) >= otro + medio + 0.05 - 1e-6))
    .sort((a, b) => Math.abs(a - origen) - Math.abs(b - origen))[0];
}

/**
 * Cuelga un equipo nuevo, que aún no está en el plano, en el sitio libre más cercano. Si los demás dejaron
 * huecos muy angostos pero todos caben, los reparte para hacerle lugar. Con un motivo, nada cambia.
 */
export function colgarConLugar(plano: Plano, soporte: Elemento, e: Elemento): { motivo?: string; repartidos?: boolean } {
  const largo = huecoLibre(plano, soporte, e);
  if (largo !== undefined) return { motivo: colgar(plano, e, soporte, largo) };
  const prueba = { ...plano, elementos: plano.elementos.map(o => o.colgadoDe === soporte.id ? { ...o } : o) };
  const nuevo = { ...e }, motivo = colgar(prueba, nuevo, soporte, 0);
  if (motivo) return { motivo };
  prueba.elementos.push(nuevo);
  if (repartirColgados(prueba, soporte)) return { motivo: "No queda espacio libre en la estructura." };
  for (const o of colgadosDe(plano, soporte)) {
    const { x, y } = prueba.elementos.find(p => p.id === o.id)!;
    Object.assign(o, { x, y });
  }
  Object.assign(e, nuevo);
  return { repartidos: true };
}
