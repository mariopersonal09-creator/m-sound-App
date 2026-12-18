import { coordenada, girarGrupo, MAX_Z, PASO_REJILLA, sobreTablero, zSobreTarima, type Elemento, type Plano } from "./stage-plot-modelo.ts";

/** Posición y giro de un elemento en un momento dado, para poder deshacer un arrastre cancelado. */
export interface Postura {
  id: string;
  x: number;
  y: number;
  z: number;
  giro: number;
}

const miembrosDe = (plano: Plano, elemento: Elemento) =>
  elemento.grupo ? plano.elementos.filter(otro => otro.grupo === elemento.grupo) : [elemento];

/** Equipos apoyados sobre una tarima: su Z es la cima y su centro cae dentro de ella (contando el giro). */
export function cargaDeTarima(plano: Plano, tarima: Elemento): Elemento[] {
  if (tarima.tipo !== "tarima") return [];
  const cima = tarima.z + tarima.alto;
  return plano.elementos.filter(elemento => {
    if (elemento === tarima || elemento.tipo === "tarima" || Math.abs(elemento.z - cima) > 1e-6) return false;
    return sobreTablero(tarima, elemento.x, elemento.y);
  });
}

/** Capturar antes del cambio para no confundir la carga con alturas manuales. */
export function editarTarima(plano: Plano, t: Elemento, eje: "z" | "ancho" | "fondo" | "alto" | "giro", valor: number): boolean {
  const carga = cargaDeTarima(plano, t);
  const anterior = t[eje];
  t[eje] = valor;
  if (carga.length && t.z + t.alto > MAX_Z + 1e-6) {
    t[eje] = anterior;
    return false;
  }
  for (const e of carga) e.z = zSobreTarima(plano, { ...e, z: 0 }) ?? 0;
  return true;
}

/** El grupo del elemento más lo que cargan las tarimas que haya en él, sin repetir. */
const arrastradosPor = (plano: Plano, elemento: Elemento) => {
  const miembros = miembrosDe(plano, elemento);
  return [...new Set([...miembros, ...miembros.flatMap(miembro => cargaDeTarima(plano, miembro))])];
};

/**
 * Gira el elemento (y su grupo) hasta `grados`, llevando lo que carguen sus tarimas.
 * El centro de giro es el del grupo, o el de la tarima si está sola. Devuelve false, sin cambiar nada, si algo quedaría fuera del escenario.
 */
export function girarConCarga(plano: Plano, elemento: Elemento, grados: number): boolean {
  const miembros = miembrosDe(plano, elemento);
  const todos = arrastradosPor(plano, elemento);
  if (todos.length === miembros.length) return girarGrupo(plano, elemento, grados);
  const delta = grados - elemento.giro;
  const angulo = delta * Math.PI / 180;
  const cx = miembros.reduce((suma, miembro) => suma + miembro.x, 0) / miembros.length;
  const cy = miembros.reduce((suma, miembro) => suma + miembro.y, 0) / miembros.length;
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
  const nuevos = todos.map(otro => {
    const dx = otro.x - cx, dy = otro.y - cy;
    return [redondear(cx + dx * Math.cos(angulo) - dy * Math.sin(angulo)), redondear(cy + dx * Math.sin(angulo) + dy * Math.cos(angulo))] as const;
  });
  if (nuevos.some(([x, y]) => x < 0 || x > plano.ancho || y < 0 || y > plano.fondo)) return false;
  todos.forEach((otro, i) => {
    [otro.x, otro.y] = nuevos[i];
    otro.giro = otro === elemento ? grados : ((otro.giro + delta) % 360 + 360) % 360;
  });
  return true;
}

/** Guarda cómo está el elemento (y su grupo) antes de moverlo. */
export function capturarPosturas(plano: Plano, elemento: Elemento): Postura[] {
  return arrastradosPor(plano, elemento).map(({ id, x, y, z, giro }) => ({ id, x, y, z, giro }));
}

/** Devuelve cada elemento exactamente a la postura capturada, sin recalcular recortes ni apoyos. */
export function restaurarPosturas(plano: Plano, posturas: Postura[]): void {
  for (const { id, ...postura } of posturas) {
    const elemento = plano.elementos.find(otro => otro.id === id);
    if (elemento) Object.assign(elemento, postura);
  }
}

/**
 * Mueve a los demás miembros del grupo, y lo que carguen las tarimas movidas, con el mismo desplazamiento que tuvo `elemento` desde (x0, y0).
 * Si alguno chocara con el borde, el desplazamiento se recorta para todos.
 */
export function moverEnGrupo(plano: Plano, elemento: Elemento, x0: number, y0: number): void {
  let dx = elemento.x - x0, dy = elemento.y - y0;
  // Lo que cargan las tarimas se mira donde estaban antes de este paso.
  const nuevaX = elemento.x, nuevaY = elemento.y;
  elemento.x = x0;
  elemento.y = y0;
  const otros = arrastradosPor(plano, elemento).filter(otro => otro !== elemento);
  elemento.x = nuevaX;
  elemento.y = nuevaY;
  if (!otros.length) return;
  for (const otro of otros) {
    dx = Math.max(-otro.x, Math.min(plano.ancho - otro.x, dx));
    dy = Math.max(-otro.y, Math.min(plano.fondo - otro.y, dy));
  }
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
  elemento.x = redondear(x0 + dx);
  elemento.y = redondear(y0 + dy);
  for (const otro of otros) {
    otro.x = redondear(otro.x + dx);
    otro.y = redondear(otro.y + dy);
  }
}

/** Al mover un equipo sobre una tarima auxiliar se apoya en su cima; al sacarlo vuelve al piso. */
export function apoyarEnTarimas(plano: Plano, elemento: Elemento): void {
  for (const miembro of miembrosDe(plano, elemento)) {
    const z = zSobreTarima(plano, miembro);
    if (z !== undefined) miembro.z = z;
  }
}

/** Altura sobre la cima de una tarima dentro de la cual un equipo se pega a ella al arrastrarlo en la vista de frente, en metros. */
export const IMAN_TARIMA = 0.2;

/**
 * Un paso del arrastre en 3D. `destino` es lo que pide el puntero y `zInicial` la altura que tenía el equipo al empezar.
 * Si el puntero no cambia la altura (arrastre horizontal), la Z la deciden las tarimas; si la cambia (vista de frente), manda el puntero.
 */
export function arrastrarEn3d(plano: Plano, elemento: Elemento, [px, py, pz]: readonly [number, number, number], zInicial: number): void {
  const [x0, y0] = [elemento.x, elemento.y];
  if (Math.abs(px - elemento.x) > 1e-8) elemento.x = coordenada(px, plano.ancho, plano.rejilla);
  if (Math.abs(py - elemento.y) > 1e-8) elemento.y = coordenada(py, plano.fondo, plano.rejilla);
  moverEnGrupo(plano, elemento, x0, y0);
  // Un temblor vertical menor que medio paso de rejilla no cuenta como cambio de altura.
  const tolerancia = plano.rejilla ? PASO_REJILLA / 2 : 0.01;
  if (elemento.tipo === "tarima") {
    editarTarima(plano, elemento, "z", Math.abs(pz - zInicial) < tolerancia ? zInicial : coordenada(pz, MAX_Z, plano.rejilla));
    return;
  }
  if (Math.abs(pz - zInicial) < tolerancia) {
    elemento.z = zInicial;
    apoyarEnTarimas(plano, elemento);
  } else {
    elemento.z = coordenada(pz, MAX_Z, plano.rejilla);
    // Imán: soltar un equipo dentro de una tarima, o apenas por encima, lo deja apoyado en su cima.
    const cima = zSobreTarima(plano, { ...elemento, z: 0 });
    // Se mira lo que pide el puntero y lo ya ajustado: el redondeo a la rejilla no debe sacar al equipo del imán.
    if (cima && Math.min(pz, elemento.z) <= cima + IMAN_TARIMA + 1e-9) elemento.z = cima;
  }
}
