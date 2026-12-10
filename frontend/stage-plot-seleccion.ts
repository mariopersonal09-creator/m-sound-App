import type { Punto2d } from "./stage-plot-camara-2d.ts";
import { limitesMontaje } from "./stage-plot-equipo.ts";
import { nombreDeGrupoLibre } from "./stage-plot-colocacion.ts";
import { MAX_ELEMENTOS, MAX_Z, zSobreTarima, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { cargaDeTarima, type Postura } from "./stage-plot-movimiento.ts";

export type Alineacion = "izquierda" | "centro" | "derecha" | "frente" | "fondo";
export type Eje = "x" | "y";

/** Cierra la selección por grupo y, cuando se mueven equipos, por carga de tarima. */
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
  const borde = eje === "x" ? plano.ancho : plano.fondo;
  let desde = -Infinity, hasta = Infinity;
  for (const equipo of equipos) {
const [inicio, fin] = limitesDeHuella(equipo, eje, plano.mostrarMusicos);
    // Un plano antiguo puede tener la huella fuera. Se permite corregirla sin agrandar el desborde.
    desde = Math.max(desde, Math.min(0, -inicio));
    hasta = Math.min(hasta, Math.max(0, borde - fin));
  }
  return [desde, hasta];
}

const acotar = (valor: number, [desde, hasta]: [number, number]) => Math.max(desde, Math.min(hasta, valor));
const precision = 1e-6;
const desplazar = (valor: number, delta: number) => delta === 0 ? valor : valor + delta;

function posturasTrasMover(plano: Plano, cambios: { equipos: Elemento[]; delta: Punto2d }[]): Postura[] {
  const movidos = new Map<string, Elemento>();
  const carga = new Set<string>();
  for (const { equipos, delta: [dx, dy] } of cambios) {
    if (dx === 0 && dy === 0) continue;
    const ids = new Set(equipos.map(e => e.id));
    for (const equipo of equipos) {
      movidos.set(equipo.id, { ...equipo, x: desplazar(equipo.x, dx), y: desplazar(equipo.y, dy) });
      for (const apoyado of cargaDeTarima(plano, equipo)) if (ids.has(apoyado.id)) carga.add(apoyado.id);
    }
  }
  const destino = { ...plano, elementos: plano.elementos.map(e => movidos.get(e.id) ?? e) };
  return [...movidos.values()].map(({ id, x, y, z, giro }) => {
    const apoyo = carga.has(id) ? undefined : zSobreTarima(destino, movidos.get(id)!);
    return { id, x, y, z: apoyo !== undefined && apoyo <= MAX_Z ? apoyo : z, giro };
  });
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
    return grupo ? { ...equipo, grupo } : equipo;
  });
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
  const grupos = new Map<string, string>();
  for (const { grupo } of equipos) {
    if (!grupo || grupos.has(grupo)) continue;
    const ocupados = [...plano.elementos, ...[...grupos.values()].map(nombre => ({ ...equipos[0], grupo: nombre }))];
    grupos.set(grupo, nombreDeGrupoLibre({ ...plano, elementos: ocupados }, `${grupo.slice(0, 26)} · copia`));
  }
  const copia = equipos.map((equipo, i) => ({ ...equipo, id: ids[i], x: desplazar(equipo.x, dx), y: desplazar(equipo.y, dy),
    ...(equipo.grupo ? { grupo: grupos.get(equipo.grupo) } : {}), entradas: [] }));
  const destino = { ...plano, elementos: [...plano.elementos, ...copia] };
  const cargas = new Set(equipos.flatMap(e => cargaDeTarima(plano, e).map(apoyado => apoyado.id)));
  return copia.map((equipo, i) => {
    const apoyo = cargas.has(equipos[i].id) ? undefined : zSobreTarima(destino, equipo);
    return apoyo !== undefined && apoyo <= MAX_Z ? { ...equipo, z: apoyo } : equipo;
  });
}

export function eliminarSeleccion(plano: Plano, ids: ReadonlySet<string>): Elemento[] {
  const cargas = new Set(plano.elementos.filter(e => ids.has(e.id)).flatMap(e => cargaDeTarima(plano, e)));
  const restantes = plano.elementos.filter(e => !ids.has(e.id));
  const destino = { ...plano, elementos: restantes };
  return restantes.map(equipo => {
    if (!cargas.has(equipo)) return equipo;
    const z = zSobreTarima(destino, { ...equipo, z: 0 }) ?? 0;
    return { ...equipo, z: z <= MAX_Z ? z : equipo.z };
  });
}
