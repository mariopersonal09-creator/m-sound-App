import { cabeEnPlano, cimaDe, coordenada, enEscenario, girarGrupo, limitesPlano, MAX_Z, MIN_Z_ESCUCHA, PASO_REJILLA, pisoEn, sobreTablero, tieneZonas, zDeApoyo, zSobreTarima, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { colgadosDe, conColgados, soporteDe } from "./stage-plot-colgado.ts";
import { asentarPorticos, piezasDe, porticoDe, porticosDe } from "./stage-plot-portico.ts";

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

/**
 * Z de una tarima que se quiere dejar en `z`. Si pisa el borde del escenario y parte de su carga quedaría por debajo de ese piso,
 * la tarima se apoya sobre el escenario: así la carga no se entierra ni se separa de ella.
 */
export function nivelDeTarima(plano: Plano, tarima: Elemento, carga: readonly Elemento[], z: number): number {
  return carga.some(e => z + tarima.alto < pisoEn(plano, e.x, e.y) - 1e-9) ? Math.max(0, z) : z;
}

/** Capturar antes del cambio para no confundir la carga con alturas manuales. */
export function editarTarima(plano: Plano, t: Elemento, eje: "z" | "ancho" | "fondo" | "alto" | "giro", valor: number): boolean {
  return conColgados(plano, () => editarTarimaSola(plano, t, eje, valor));
}
function editarTarimaSola(plano: Plano, t: Elemento, eje: "z" | "ancho" | "fondo" | "alto" | "giro", valor: number): boolean {
  const carga = cargaDeTarima(plano, t);
  const anterior = t[eje];
  t[eje] = valor;
  if (eje === "z" || eje === "alto") t.z = nivelDeTarima(plano, t, carga, t.z);
  if (carga.length && t.z + t.alto > MAX_Z + 1e-6) {
    t[eje] = anterior;
    return false;
  }
  // Al subir o bajar, la carga va con su tarima aunque esté justo en el filo. Al angostarla o girarla, lo que deja de estar encima baja.
  for (const e of carga) e.z = eje === "z" ? Math.max(zDeApoyo(plano, e), cimaDe(t)) : zDeApoyo(plano, e);
  asentarPorticos(plano, carga);
  return true;
}

/** El grupo del elemento, lo que cargan sus tarimas y lo que cuelga de sus estructuras, sin repetir. Un pórtico va siempre completo. */
const arrastradosPor = (plano: Plano, elemento: Elemento) => {
  const miembros = miembrosDe(plano, elemento);
  const base = new Set([...miembros, ...miembros.flatMap(miembro => cargaDeTarima(plano, miembro))]);
  for (const portico of porticosDe(plano, [...base])) for (const pieza of piezasDe(portico)) base.add(pieza);
  return [...new Set([...base, ...[...base].flatMap(pieza => colgadosDe(plano, pieza))])];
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
  if (nuevos.some(([x, y]) => !cabeEnPlano(plano, x, y))) return false;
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
  const { x0: izquierda, x1: derecha, y0: frente, y1: fondo } = limitesPlano(plano);
  for (const otro of otros) {
    dx = Math.max(izquierda - otro.x, Math.min(derecha - otro.x, dx));
    dy = Math.max(frente - otro.y, Math.min(fondo - otro.y, dy));
  }
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
  elemento.x = redondear(x0 + dx);
  elemento.y = redondear(y0 + dy);
  for (const otro of otros) {
    otro.x = redondear(otro.x + dx);
    otro.y = redondear(otro.y + dy);
  }
}

/** Al mover un equipo sobre una tarima auxiliar se apoya en su cima; al sacarlo vuelve al piso del lugar. Una tarima lleva su carga al cambiar de piso. */
export function apoyarEnTarimas(plano: Plano, elemento: Elemento, miembros = miembrosDe(plano, elemento)): void {
  conColgados(plano, () => apoyarMiembros(plano, miembros));
}
function apoyarMiembros(plano: Plano, miembros: Elemento[]): void {
  for (const tarima of miembros) if (tarima.tipo === "tarima") {
    const z = nivelDeTarima(plano, tarima, cargaDeTarima(plano, tarima), zSobreTarima(plano, tarima) ?? tarima.z);
    if (z !== tarima.z) editarTarima(plano, tarima, "z", z);
  }
  for (const miembro of miembros) {
    if (porticoDe(plano, miembro) || soporteDe(plano, miembro)) continue;
    const z = miembro.tipo === "tarima" ? undefined : zSobreTarima(plano, miembro);
    if (z !== undefined) miembro.z = z;
  }
  asentarPorticos(plano, miembros);
}

/**
 * Cambia las medidas del escenario o de sus zonas con `cambiar` y deja el plano válido: lo que queda fuera pasa al borde,
 * y lo que cambia de piso (o pisaba uno que cambió de altura) vuelve a quedar apoyado. Devuelve cuántos equipos movió al borde.
 */
export function redimensionar(plano: Plano, cambiar: () => void): number {
  return conColgados(plano, () => redimensionarPiezas(plano, cambiar));
}
function redimensionarPiezas(plano: Plano, cambiar: () => void): number {
  const alturaPrevia = plano.alturaEscenario;
  const previos = plano.elementos.map(e => ({ e, dentro: enEscenario(plano, e.x, e.y), apoyado: Math.abs(zDeApoyo(plano, e) - e.z) < 1e-6 }));
  cambiar();
  for (const pieza of plano.pasarelas ?? []) pieza.x = Math.min(pieza.x, plano.ancho);
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  let movidos = 0;
  // Un pórtico pasa entero al borde, con el mismo desplazamiento para todas sus piezas.
  for (const portico of porticosDe(plano)) {
    const piezas = piezasDe(portico);
    const paso = (valores: number[], minimo: number, maximo: number) =>
      Math.max(0, minimo - Math.min(...valores)) || Math.min(0, maximo - Math.max(...valores));
    const dx = paso(piezas.map(e => e.x), x0, x1), dy = paso(piezas.map(e => e.y), y0, y1);
    if (!dx && !dy) continue;
    if (piezas.every(e => cabeEnPlano(plano, e.x + dx, e.y + dy))) movidos += piezas.length;
    for (const e of piezas) { e.x = Math.round((e.x + dx) * 1e6) / 1e6; e.y = Math.round((e.y + dy) * 1e6) / 1e6; }
  }
  for (const { e } of previos) {
    if (!cabeEnPlano(plano, e.x, e.y)) movidos++;
    e.x = Math.max(x0, Math.min(x1, e.x));
    e.y = Math.max(y0, Math.min(y1, e.y));
  }
  const cambioAltura = plano.alturaEscenario !== alturaPrevia;
  // Quien escucha desde el piso del recinto conserva su altura sobre él.
  const escucha = plano.retardos?.escucha;
  if (cambioAltura && escucha && !enEscenario(plano, escucha.x, escucha.y)) {
    const z = Math.round((escucha.z + alturaPrevia - plano.alturaEscenario) * 1e6) / 1e6;
    escucha.z = Math.max(MIN_Z_ESCUCHA, Math.min(MAX_Z, z));
  }
  let tarimaMovida = false;
  // Las tarimas van primero: de ellas depende la altura de lo que cargan.
  for (const esTarima of [true, false]) for (const { e, dentro, apoyado } of previos) {
    if ((e.tipo === "tarima") !== esTarima || porticoDe(plano, e) || soporteDe(plano, e)) continue;
    const ahora = enEscenario(plano, e.x, e.y), piso = pisoEn(plano, e.x, e.y);
    const cambia = dentro !== ahora || (cambioAltura && !ahora) || (tarimaMovida && !esTarima);
    const z = apoyado && cambia ? zDeApoyo(plano, e) : Math.max(piso, e.z);
    if (z === e.z) continue;
    e.z = z;
    if (esTarima) tarimaMovida = true;
  }
  asentarPorticos(plano);
  return movidos;
}

/** Altura sobre la cima de una tarima dentro de la cual un equipo se pega a ella al arrastrarlo en la vista de frente, en metros. */
export const IMAN_TARIMA = 0.2;

/**
 * Un paso del arrastre en 3D. `destino` es lo que pide el puntero y `zInicial` la altura que tenía el equipo al empezar.
 * Si el puntero no cambia la altura (arrastre horizontal), la Z la deciden las tarimas; si la cambia (vista de frente), manda el puntero.
 */
export function arrastrarEn3d(plano: Plano, elemento: Elemento, [px, py, pz]: readonly [number, number, number], zInicial: number): void {
  conColgados(plano, () => arrastrarPiezas(plano, elemento, [px, py, pz], zInicial));
}
function arrastrarPiezas(plano: Plano, elemento: Elemento, [px, py, pz]: readonly [number, number, number], zInicial: number): void {
  const [x0, y0] = [elemento.x, elemento.y];
  const { x0: izquierda, x1, y0: frente, y1 } = limitesPlano(plano);
  if (Math.abs(px - elemento.x) > 1e-8) elemento.x = coordenada(px, x1, plano.rejilla, izquierda);
  if (Math.abs(py - elemento.y) > 1e-8) elemento.y = coordenada(py, y1, plano.rejilla, frente);
  moverEnGrupo(plano, elemento, x0, y0);
  // La altura de un pórtico la dan sus apoyos y sus medidas: el arrastre solo lo desplaza.
  if (porticoDe(plano, elemento)) {
    apoyarEnTarimas(plano, elemento);
    return;
  }
  // Un temblor vertical menor que medio paso de rejilla no cuenta como cambio de altura.
  const tolerancia = plano.rejilla ? PASO_REJILLA / 2 : 0.01;
  const piso = pisoEn(plano, elemento.x, elemento.y);
  const horizontal = Math.abs(pz - zInicial) < tolerancia;
  const companeros = miembrosDe(plano, elemento).filter(otro => otro !== elemento);
  if (elemento.tipo === "tarima") {
    editarTarima(plano, elemento, "z", horizontal ? zSobreTarima(plano, { ...elemento, z: zInicial }) ?? zInicial : coordenada(pz, MAX_Z, plano.rejilla, piso));
    if (tieneZonas(plano)) apoyarEnTarimas(plano, elemento, companeros);
    return;
  }
  if (horizontal) {
    // Si va sobre una tarima de su grupo, la altura la da ella, que pudo cambiar de piso durante el gesto.
    if (!tieneZonas(plano) || !companeros.some(otro => cargaDeTarima(plano, otro).includes(elemento))) elemento.z = zInicial;
    apoyarEnTarimas(plano, elemento);
  } else {
    elemento.z = coordenada(pz, MAX_Z, plano.rejilla, piso);
    // Imán: soltar un equipo dentro de una tarima, o apenas por encima, lo deja apoyado en su cima.
    const cima = zDeApoyo(plano, elemento);
    // Se mira lo que pide el puntero y lo ya ajustado: el redondeo a la rejilla no debe sacar al equipo del imán.
    if (cima > piso && Math.min(pz, elemento.z) <= cima + IMAN_TARIMA + 1e-9) elemento.z = cima;
    if (tieneZonas(plano)) apoyarEnTarimas(plano, elemento, companeros);
  }
}
