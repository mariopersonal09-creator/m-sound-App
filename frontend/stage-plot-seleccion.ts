import type { Punto2d } from "./stage-plot-camara-2d.ts";
import { limitesMontaje } from "./stage-plot-equipo.ts";
import { nombreDeGrupoLibre } from "./stage-plot-colocacion.ts";
import { cimaDe, limitesPlano, MAX_ELEMENTOS, MAX_Z, pisoEn, recortarTexto, tipos, zDeApoyo, zSobreTarima, type Elemento, type PiezaPortico, type Plano } from "./stage-plot-modelo.ts";
import { colgadosDe, colgar, conColgados, soporteCercano, soporteDe } from "./stage-plot-colgado.ts";
import { parejaDe, unirPareja } from "./stage-plot-pareja.ts";
import { asentarPorticos, piezasDe, porticoDe, porticosDe } from "./stage-plot-portico.ts";
import { uuid } from "./huella.ts";
import { cargaDeTarima, nivelDeTarima, type Postura } from "./stage-plot-movimiento.ts";
import { clonarArreglo } from "./stage-plot-line-array.ts";

export type Alineacion = "izquierda" | "centro" | "derecha" | "frente" | "fondo";
export type Eje = "x" | "y";

/** Cierra la selección por grupo y, cuando se mueven equipos, por carga de tarima y por lo que cuelga de las estructuras. */
export function bloqueDeSeleccion(plano: Plano, ids: ReadonlySet<string>, incluirCarga = true): Elemento[] {
  const pendientes = plano.elementos.filter(e => ids.has(e.id));
  const vistos = new Set(pendientes);
  for (const elemento of pendientes) {
    const vecinos = incluirCarga ? cargaDeTarima(plano, elemento) : [];
    if (elemento.grupo) vecinos.push(...plano.elementos.filter(otro => otro.grupo === elemento.grupo));
    for (const vecino of vecinos) {
      if (vistos.has(vecino)) continue;
      vistos.add(vecino);
      pendientes.push(vecino);
    }
  }
  // Lo colgado acompaña a su estructura sin arrastrar al resto de su propio grupo.
  if (incluirCarga) for (const elemento of pendientes) for (const colgado of colgadosDe(plano, elemento)) vistos.add(colgado);
  return plano.elementos.filter(e => vistos.has(e));
}

/** Las selecciones que comparten un equipo se mueven como una sola unidad. */
export function unidadesDeSeleccion(plano: Plano, ids: ReadonlySet<string>): Elemento[][] {
  let unidades: Set<Elemento>[] = [];
  for (const id of ids) {
    if (unidades.some(unidad => [...unidad].some(elemento => elemento.id === id))) continue;
    const nueva = new Set(bloqueDeSeleccion(plano, new Set([id])));
    if (!nueva.size) continue;
    const unidas = unidades.filter(unidad => [...unidad].some(e => nueva.has(e)));
    for (const unidad of unidas) for (const elemento of unidad) nueva.add(elemento);
    unidades = [...unidades.filter(unidad => !unidas.includes(unidad)), nueva];
  }
  return unidades.map(unidad => [...unidad]);
}

export function limitesDeHuella(e: Elemento, eje: Eje, mostrarMusicos = true): [number, number] {
  if (e.musico || e.tipo === "saxofonista") {
    const { min, max } = limitesMontaje(e, e.giro, mostrarMusicos);
    const i = eje === "x" ? 0 : 1;
    return [e[eje] + min[i], e[eje] + max[i]];
  }
  const rad = e.giro * Math.PI / 180;
  const cos = Math.abs(Math.cos(rad)), sen = Math.abs(Math.sin(rad));
  const radio = eje === "x" ? (cos * e.ancho + sen * e.fondo) / 2 : (sen * e.ancho + cos * e.fondo) / 2;
  return [e[eje] - radio, e[eje] + radio];
}

function recorrido(plano: Plano, equipos: Elemento[], eje: Eje): [number, number] {
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const [inicial, borde] = eje === "x" ? [x0, x1] : [y0, y1];
  let desde = -Infinity, hasta = Infinity;
  for (const equipo of equipos) {
const [inicio, fin] = limitesDeHuella(equipo, eje, plano.mostrarMusicos);
    // Un plano antiguo puede tener la huella fuera. Se permite corregirla sin agrandar el desborde.
    desde = Math.max(desde, Math.min(0, inicial - inicio));
    hasta = Math.min(hasta, Math.max(0, borde - fin));
  }
  return [desde, hasta];
}

const acotar = (valor: number, [desde, hasta]: [number, number]) => Math.max(desde, Math.min(hasta, valor));
const precision = 1e-6;
const desplazar = (valor: number, delta: number) => delta === 0 ? valor : valor + delta;

/**
 * Z de los equipos tras moverlos: las tarimas van al piso del lugar, su carga sube o baja con ellas y el resto se apoya en lo que tenga debajo.
 * `cargas` relaciona cada tarima con los equipos que lleva.
 */
function alturasTrasMover(destino: Plano, movidos: Elemento[], cargas: ReadonlyMap<string, string[]>): Map<string, number> {
  const cimas = new Map<string, number>(), cargados = new Set<string>(), alturas = new Map<string, number>();
  const tarimas = new Map<string, Elemento>();
  for (const tarima of movidos) {
    if (tarima.tipo !== "tarima") continue;
    const ids = cargas.get(tarima.id) ?? [];
    const z = nivelDeTarima(destino, tarima, movidos.filter(e => ids.includes(e.id)), zSobreTarima(destino, tarima) ?? tarima.z);
    for (const id of ids) {
      cargados.add(id);
      if (z !== tarima.z) cimas.set(id, Math.max(cimas.get(id) ?? -Infinity, cimaDe({ ...tarima, z })));
    }
    alturas.set(tarima.id, z);
    tarimas.set(tarima.id, { ...tarima, z });
  }
  const asentado = { ...destino, elementos: destino.elementos.map(e => tarimas.get(e.id) ?? e) };
  for (const equipo of movidos) {
    if (equipo.tipo === "tarima") continue;
    if (soporteDe(destino, equipo)) { alturas.set(equipo.id, equipo.z); continue; }
    const cima = cimas.get(equipo.id);
    const z = !cargados.has(equipo.id) ? zSobreTarima(asentado, equipo) : cima === undefined ? undefined : Math.max(cima, zDeApoyo(asentado, equipo));
    alturas.set(equipo.id, z !== undefined && z <= MAX_Z ? z : equipo.z);
  }
  const final = { ...destino, elementos: destino.elementos.map(e => ({ ...e, z: alturas.get(e.id) ?? e.z })) };
  const ids = new Set(movidos.map(e => e.id));
  asentarPorticos(final, final.elementos.filter(e => ids.has(e.id)));
  for (const e of final.elementos) if (ids.has(e.id)) alturas.set(e.id, e.z);
  for (const equipo of movidos) {
    const soporte = movidos.find(e => e.id === equipo.colgadoDe);
    if (!soporte || !soporteDe(destino, equipo)) continue;
    const z = Math.round((equipo.z + alturas.get(soporte.id)! - soporte.z) * 1e6) / 1e6;
    alturas.set(equipo.id, Math.min(MAX_Z, Math.max(pisoEn(destino, equipo.x, equipo.y), z)));
  }
  return alturas;
}

function posturasTrasMover(plano: Plano, cambios: { equipos: Elemento[]; delta: Punto2d }[]): Postura[] {
  const movidos = new Map<string, Elemento>();
  const carga = new Map<string, string[]>();
  for (const { equipos, delta: [dx, dy] } of cambios) {
    if (dx === 0 && dy === 0) continue;
    const ids = new Set(equipos.map(e => e.id));
    for (const equipo of equipos) {
      movidos.set(equipo.id, { ...equipo, x: desplazar(equipo.x, dx), y: desplazar(equipo.y, dy) });
      carga.set(equipo.id, cargaDeTarima(plano, equipo).map(e => e.id).filter(id => ids.has(id)));
    }
  }
  const destino = { ...plano, elementos: plano.elementos.map(e => movidos.get(e.id) ?? e) };
  const alturas = alturasTrasMover(destino, [...movidos.values()], carga);
  return [...movidos.values()].map(({ id, x, y, giro }) => ({ id, x, y, z: alturas.get(id)!, giro }));
}

export function moverSeleccion(plano: Plano, ids: ReadonlySet<string>, [dx, dy]: Punto2d): Postura[] {
  const equipos = bloqueDeSeleccion(plano, ids);
  return posturasTrasMover(plano, [{ equipos, delta: [acotar(dx, recorrido(plano, equipos, "x")), acotar(dy, recorrido(plano, equipos, "y"))] }]);
}

/** Distribuye el espacio libre entre huellas contiguas y conserva los dos extremos. */
export function ordenarSeleccion(plano: Plano, ids: ReadonlySet<string>, orden: Alineacion | Eje): Postura[] | undefined {
  const distribuir = orden === "x" || orden === "y";
  const eje = orden === "y" || orden === "frente" || orden === "fondo" ? "y" : "x";
  const unidades = unidadesDeSeleccion(plano, ids).map(equipos => {
    const bordes = equipos.map(equipo => limitesDeHuella(equipo, eje, plano.mostrarMusicos));
    return { equipos, inicio: Math.min(...bordes.map(([inicio]) => inicio)), fin: Math.max(...bordes.map(([, fin]) => fin)) };
  }).sort((a, b) => (a.inicio + a.fin) - (b.inicio + b.fin));
  if (unidades.length < (distribuir ? 3 : 2)) return;
  const inicio = distribuir ? unidades[0].inicio : Math.min(...unidades.map(unidad => unidad.inicio));
  const fin = distribuir ? unidades.at(-1)!.fin : Math.max(...unidades.map(unidad => unidad.fin));
  const hueco = (fin - inicio - unidades.reduce((suma, u) => suma + (u.fin - u.inicio), 0)) / (unidades.length - 1);
  if (distribuir && hueco < -precision) return;
  let siguiente = inicio;
  const cambios = unidades.map(unidad => {
    let pedido = inicio - unidad.inicio;
    if (distribuir) {
      pedido = siguiente - unidad.inicio;
      siguiente += unidad.fin - unidad.inicio + Math.max(0, hueco);
    } else if (orden === "derecha" || orden === "fondo") pedido = fin - unidad.fin;
    else if (orden === "centro") pedido = (inicio + fin - unidad.inicio - unidad.fin) / 2;
    const delta = acotar(pedido, recorrido(plano, unidad.equipos, eje));
    const paso = Math.abs(delta) <= precision ? 0 : delta;
    return { equipos: unidad.equipos, valido: Math.abs(pedido - delta) <= precision, delta: (eje === "x" ? [paso, 0] : [0, paso]) as Punto2d };
  });
  if (cambios.some(cambio => !cambio.valido)) return;
  return posturasTrasMover(plano, cambios);
}

export function agruparSeleccion(plano: Plano, ids: ReadonlySet<string>, grupo?: string): Elemento[] {
  return plano.elementos.map(elemento => {
    if (!ids.has(elemento.id)) return elemento;
    const { grupo: anterior, ...equipo } = elemento;
    if (grupo) return { ...equipo, grupo };
    delete equipo.estructura; // Sin grupo, las piezas de un pórtico quedan sueltas.
    return equipo;
  });
}

/** Copias en el mismo sitio, con sus grupos, pórticos y estructuras propios. */
function duplicarSinMover(plano: Plano, equipos: Elemento[], ids: string[]): Elemento[] {
  const grupos = new Map<string, string>();
  for (const { grupo } of equipos) {
    if (!grupo || grupos.has(grupo)) continue;
    const ocupados = [...plano.elementos, ...[...grupos.values()].map(nombre => ({ ...equipos[0], grupo: nombre }))];
    grupos.set(grupo, nombreDeGrupoLibre({ ...plano, elementos: ocupados }, `${recortarTexto(grupo, 26)} · copia`));
  }
  const idDeCopia = new Map(equipos.map((equipo, i) => [equipo.id, ids[i]]));
  const idDePortico = new Map(porticosDe(plano, equipos).filter(p => piezasDe(p).every(e => idDeCopia.has(e.id))).map(p => [p.id, uuid()]));
  // La copia de un pórtico es otro pórtico, y lo que cuelga queda en la estructura copiada, nunca en la original.
  const relaciones = ({ estructura, colgadoDe, parejaDe, ...equipo }: Elemento): Elemento => {
    const id = estructura && idDePortico.get(estructura.id), soporte = colgadoDe && idDeCopia.get(colgadoDe), pareja = parejaDe && idDeCopia.get(parejaDe);
    return { ...equipo, ...(id ? { estructura: { ...estructura, id } } : {}), ...(soporte ? { colgadoDe: soporte } : {}), ...(pareja ? { parejaDe: pareja } : {}) };
  };
  return equipos.map((equipo, i) => ({ ...relaciones(equipo), id: ids[i],
    ...(equipo.grupo ? { grupo: grupos.get(equipo.grupo) } : {}), ...(equipo.arreglo ? { arreglo: clonarArreglo(equipo.arreglo) } : {}), entradas: [] }));
}

/** Duplica el montaje físico con IDs nuevos y sin asignar sus copias al patch de entradas original. */
export function duplicarSeleccion(plano: Plano, equipos: Elemento[], ids: string[]): Elemento[] | undefined {
  if (!equipos.length || ids.length !== equipos.length || plano.elementos.length + equipos.length > MAX_ELEMENTOS) return;
  const rangoX = recorrido(plano, equipos, "x"), rangoY = recorrido(plano, equipos, "y");
  const pasos = [[0.75, -0.75], [0.75, 0.75], [-0.75, -0.75], [-0.75, 0.75]];
  const desplazamiento = pasos.map(([dx, dy]) => [acotar(dx, rangoX), acotar(dy, rangoY)] as const)
    .sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0];
  if (Math.hypot(...desplazamiento) < precision) return;
  const [dx, dy] = desplazamiento;
  const copia = duplicarSinMover(plano, equipos, ids).map(equipo => ({ ...equipo, x: desplazar(equipo.x, dx), y: desplazar(equipo.y, dy) }));
  const destino = { ...plano, elementos: [...plano.elementos, ...copia] };
  const idDeCopia = new Map(equipos.map((equipo, i) => [equipo.id, ids[i]]));
  const cargas = new Map(equipos.map(tarima =>
    [idDeCopia.get(tarima.id)!, cargaDeTarima(plano, tarima).flatMap(e => idDeCopia.get(e.id) ?? [])]));
  const alturas = alturasTrasMover(destino, copia, cargas);
  return copia.map(equipo => ({ ...equipo, z: alturas.get(equipo.id)! }));
}

export function eliminarSeleccion(plano: Plano, ids: ReadonlySet<string>): Elemento[] {
  const cargas = new Set(plano.elementos.filter(e => ids.has(e.id)).flatMap(e => cargaDeTarima(plano, e)));
  const restantes = plano.elementos.filter(e => !ids.has(e.id));
  const destino = { ...plano, elementos: restantes };
  const finales = restantes.map(equipo => {
    if (!cargas.has(equipo) || porticoDe(destino, equipo)) return { ...equipo };
    const z = zDeApoyo(destino, equipo);
    return { ...equipo, z: z <= MAX_Z ? z : equipo.z };
  });
  const final = { ...plano, elementos: finales };
  conColgados(final, () => asentarPorticos(final, finales.filter((_, i) => cargas.has(restantes[i]))));
  return finales;
}

const enEspejo: Partial<Record<PiezaPortico, PiezaPortico>> = { torreIzquierda: "torreDerecha", torreDerecha: "torreIzquierda",
  torreIzquierdaAtras: "torreDerechaAtras", torreDerechaAtras: "torreIzquierdaAtras", lateralIzquierdo: "lateralDerecho", lateralDerecho: "lateralIzquierdo" };
/**
 * Copia un montaje al otro lado del eje del escenario, con ID nuevos. Lo que cuelga queda en la estructura copiada o, si solo
 * se copia el equipo, en la que haya enfrente. Cada line array sin pareja queda unido a su copia como el otro lado.
 * Lanza el motivo cuando no se puede, sin cambiar nada.
 */
export function copiarEnEspejo(plano: Plano, equipos: Elemento[]): Elemento[] {
  if (!equipos.length) return [];
  if (plano.elementos.length + equipos.length > MAX_ELEMENTOS) throw new Error(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`);
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6 + 0;
  const { x0, x1 } = limitesPlano(plano);
  const ids = equipos.map(() => uuid()), copias = duplicarSinMover(plano, equipos, ids);
  equipos.forEach((equipo, i) => {
    const copia = copias[i];
    copia.x = redondear(plano.ancho - equipo.x);
    copia.giro = ((-equipo.giro % 360) + 360) % 360;
    copia.etiqueta = cambiarLado(equipo.etiqueta);
    if (copia.x < x0 - 1e-6 || copia.x > x1 + 1e-6) throw new Error("Al otro lado no hay espacio: amplía «Alrededor de la tarima».");
    // Visto en espejo, la torre izquierda es la derecha.
    if (copia.estructura) {
      copia.estructura = { ...copia.estructura, pieza: enEspejo[copia.estructura.pieza] ?? copia.estructura.pieza };
      // Una viga lateral va siempre a 90° del frente del cubo; el espejo la dejaría a 270°.
      if (copia.estructura.pieza.startsWith("lateral")) copia.giro = (copia.giro + 180) % 360;
    }
    if (plano.elementos.some(e => e.tipo === copia.tipo && Math.hypot(e.x - copia.x, e.y - copia.y, e.z - copia.z) < 0.1))
      throw new Error(`Ya hay un equipo igual al otro lado de ${equipo.etiqueta.trim() || tipos[equipo.tipo].nombre}.`);
  });
  const destino = { ...plano, elementos: [...plano.elementos, ...copias] };
  equipos.forEach((equipo, i) => {
    if (!soporteDe(plano, equipo) || copias[i].colgadoDe) return;
    const soporte = soporteCercano(destino, copias[i]);
    const motivo = soporte ? colgar(destino, copias[i], soporte) : "Al otro lado no hay una estructura a esa altura. Duplica primero la estructura.";
    if (motivo) throw new Error(motivo);
  });
  equipos.forEach((equipo, i) => { if (equipo.arreglo && !parejaDe(plano, equipo)) unirPareja(destino, equipo, copias[i]); });
  return copias;
}

const cambiarLado = (texto: string) => texto.replace(/\b(izquierd|derech)([oa]s?)\b|\b(izq|der)\b/gi, (hallado, lado?: string, final?: string) => {
  const otro = lado ? (/^i/i.test(lado) ? "derech" : "izquierd") + final : /^i/i.test(hallado) ? "der" : "izq";
  return /^[ID]/.test(hallado) ? otro[0].toUpperCase() + otro.slice(1) : otro;
});
