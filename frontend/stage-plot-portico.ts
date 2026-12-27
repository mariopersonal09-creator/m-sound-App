// Pórtico por medidas: dos torres y un travesaño que se comportan como una sola pieza.
// Funciones puras, sin DOM. Las medidas no se guardan aparte: salen de las tres piezas, así no pueden contradecirlas.
// Comprueba posiciones y espacio. No calcula cargas, anclajes ni estabilidad.

import { nombreDeGrupoLibre } from "./stage-plot-conjuntos.ts";
import { uuid } from "./huella.ts";
import { elementoNuevo, limitesPlano, MAX_ELEMENTOS, MAX_Z, piezasPortico, zDeApoyo, type Elemento, type PiezaPortico, type Plano } from "./stage-plot-modelo.ts";

const nombresDePieza: Record<PiezaPortico, string> = { torreIzquierda: "Torre izq.", torreDerecha: "Torre der.", travesano: "Travesaño" };

export interface MedidasPortico {
  /** De borde a borde de las torres; el travesaño las cubre completas. */
  anchoExterior: number;
  /** Desde el apoyo de las torres hasta la cara inferior del travesaño. */
  alturaLibre: number;
  /** Fondo del travesaño, en el sentido en que se camina bajo el pórtico. */
  profundidad: number;
  /** Alto de la sección del travesaño. */
  seccion: number;
  torreAncho: number;
  torreFondo: number;
}
export interface PedidoPortico extends MedidasPortico { x: number; y: number; giro: number }
export type CampoPortico = keyof PedidoPortico;
export interface ErrorPortico { campo: CampoPortico; mensaje: string }

export interface Portico { id: string; grupo: string; izquierda: Elemento; derecha: Elemento; travesano: Elemento }

export const medidasInicialesPortico: MedidasPortico = { anchoExterior: 5, alturaLibre: 3.5, profundidad: 0.3, seccion: 0.3, torreAncho: 0.3, torreFondo: 0.3 };

/** Rango de cada medida, en metros. Son límites del dibujo, no de un fabricante. */
export const rangosPortico: Record<keyof MedidasPortico, readonly [number, number, string]> = {
  anchoExterior: [1, 40, "El ancho exterior"],
  alturaLibre: [1, 20, "La altura libre"],
  profundidad: [0.15, 1.5, "La profundidad del truss"],
  seccion: [0.15, 1.5, "El alto de la sección"],
  torreAncho: [0.15, 1.5, "El ancho de la torre"],
  torreFondo: [0.15, 1.5, "El fondo de la torre"],
};
/** Paso mínimo entre las dos torres. */
export const PASO_MINIMO = 0.5;

const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6 + 0;
const vuelta = (grados: number) => ((grados % 360) + 360) % 360;
const m = (valor: number) => valor.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Punto del plano para (dx, dy) medidos en los ejes de una pieza girada. */
export function puntoGirado(centro: Pick<Elemento, "x" | "y" | "giro">, dx: number, dy: number): [number, number] {
  const a = centro.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [centro.x + dx * c - dy * s, centro.y + dx * s + dy * c];
}

const separacionDeTorres = (p: MedidasPortico) => (p.anchoExterior - p.torreAncho) / 2;

/** Errores que se ven sin mirar el plano: medidas vacías, fuera de rango o que no arman un pórtico. */
export function errorDeMedidas(p: PedidoPortico): ErrorPortico | undefined {
  for (const campo of Object.keys(rangosPortico) as (keyof MedidasPortico)[]) {
    const [minimo, maximo, nombre] = rangosPortico[campo];
    if (!Number.isFinite(p[campo]) || p[campo] < minimo || p[campo] > maximo)
      return { campo, mensaje: `${nombre} debe estar entre ${m(minimo)} y ${m(maximo)} m.` };
  }
  for (const [campo, nombre] of [["x", "La posición X"], ["y", "La posición Y"], ["giro", "El giro"]] as const)
    if (!Number.isFinite(p[campo])) return { campo, mensaje: `${nombre} debe ser un número.` };
  const paso = p.anchoExterior - 2 * p.torreAncho;
  if (paso < PASO_MINIMO - 1e-9)
    return { campo: "anchoExterior", mensaje: `Con torres de ${m(p.torreAncho)} m, el ancho exterior debe ser de al menos ${m(2 * p.torreAncho + PASO_MINIMO)} m.` };
  // El modelo de truss se dibuja de pie cuando es más alto que ancho; por debajo de esto dejaría de verse como torre.
  if (p.alturaLibre <= p.torreAncho) return { campo: "alturaLibre", mensaje: "La altura libre debe ser mayor que el ancho de la torre." };
  if (p.seccion > p.anchoExterior) return { campo: "seccion", mensaje: "El alto de la sección no puede superar el ancho exterior." };
  return undefined;
}

/** Alturas del apoyo bajo la base de una torre: el centro y las esquinas, metidas 5 mm para no contar el filo. */
function nivelesBajoTorre(plano: Plano, torre: Elemento): number[] {
  const w = torre.ancho / 2 - 0.005, h = torre.fondo / 2 - 0.005;
  return [[0, 0], [-w, -h], [w, -h], [w, h], [-w, h]].map(([dx, dy]) => {
    const [x, y] = puntoGirado(torre, dx, dy);
    return zDeApoyo(plano, { ...torre, x, y });
  });
}
const nivelDeTorre = (plano: Plano, torre: Elemento) => Math.max(...nivelesBajoTorre(plano, torre));
const parejo = (niveles: number[]) => Math.max(...niveles) - Math.min(...niveles) < 1e-6;

/** Las tres piezas en su sitio con la base en `base`, sobre los elementos que se entregan (conserva su ID, notas y demás). */
function situar(p: PedidoPortico, base: number, { izquierda, derecha, travesano }: Pick<Portico, "izquierda" | "derecha" | "travesano">) {
  const eje = { x: p.x, y: p.y, giro: p.giro }, d = separacionDeTorres(p), giro = p.giro;
  const torre = (e: Elemento, lado: number): Elemento => {
    const [x, y] = puntoGirado(eje, lado * d, 0);
    return { ...e, x: redondear(x), y: redondear(y), z: redondear(base), giro, ancho: p.torreAncho, fondo: p.torreFondo, alto: p.alturaLibre };
  };
  return {
    izquierda: torre(izquierda, -1), derecha: torre(derecha, 1),
    travesano: { ...travesano, x: redondear(p.x), y: redondear(p.y), z: redondear(base + p.alturaLibre), giro,
      ancho: p.anchoExterior, fondo: p.profundidad, alto: p.seccion } as Elemento,
  };
}

/** Error de sitio: una torre a medio apoyar, bases a distinto nivel, falta de espacio o exceso de altura. */
export function errorDeSitio(plano: Plano, p: PedidoPortico, propias: ReadonlySet<string> = new Set()): ErrorPortico | undefined {
  const sinPropias = { ...plano, elementos: plano.elementos.filter(e => !propias.has(e.id)) };
  const vacia = elementoNuevo("truss", 0, 0);
  const piezas = situar(p, 0, { izquierda: vacia, derecha: vacia, travesano: vacia });
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const esquinas = Object.values(piezas).flatMap(e => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => puntoGirado(e, i * e.ancho / 2, j * e.fondo / 2)));
  const xs = esquinas.map(q => q[0]), ys = esquinas.map(q => q[1]);
  const sobra = ([[x0 - Math.min(...xs), "la izquierda", "x"], [Math.max(...xs) - x1, "la derecha", "x"], [y0 - Math.min(...ys), "el frente", "y"], [Math.max(...ys) - y1, "el fondo", "y"]] as const)
    .filter(([exceso]) => exceso > 1e-4);
  if (sobra.length) {
    const partes = sobra.map(([exceso, lado]) => `${m(Math.max(0.01, exceso))} m por ${lado}`).join(" y ");
    const enX = Math.max(...xs) - Math.min(...xs) > x1 - x0 + 1e-4;
    return { campo: enX && sobra[0][2] === "x" ? "anchoExterior" : sobra[0][2],
      mensaje: `Falta espacio: el pórtico se sale ${partes}. Muévelo, reduce el ancho o amplía «Alrededor de la tarima».` };
  }
  const niveles = [nivelesBajoTorre(sinPropias, piezas.izquierda), nivelesBajoTorre(sinPropias, piezas.derecha)];
  for (const [i, nombre] of [[0, "izquierda"], [1, "derecha"]] as const) if (!parejo(niveles[i]))
    return { campo: "x", mensaje: `La base de la torre ${nombre} queda parte en un nivel y parte en otro (${m(Math.max(...niveles[i]) - Math.min(...niveles[i]))} m de diferencia). Mueve el pórtico para que apoye completa.` };
  const [a, b] = [niveles[0][0], niveles[1][0]];
  if (Math.abs(a - b) > 1e-6) return { campo: "x",
    mensaje: `Las torres quedan en pisos distintos: la izquierda en Z ${m(a)} m y la derecha en Z ${m(b)} m. Reubica el conjunto para que las dos apoyen al mismo nivel.` };
  if (a + p.alturaLibre > MAX_Z) return { campo: "alturaLibre", mensaje: `El travesaño pasaría de la altura máxima del plano (${MAX_Z} m).` };
  return undefined;
}

export const errorDePortico = (plano: Plano, p: PedidoPortico, propias?: ReadonlySet<string>) => errorDeMedidas(p) ?? errorDeSitio(plano, p, propias);

/** Crea las tres piezas agrupadas, sin agregarlas al plano. Lanza el mensaje del error si el pedido no se puede armar. */
export function crearPortico(plano: Plano, p: PedidoPortico): Elemento[] {
  const error = errorDePortico(plano, p);
  if (error) throw new Error(error.mensaje);
  if (plano.elementos.length + 3 > MAX_ELEMENTOS) throw new Error(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`);
  const id = uuid(), grupo = nombreDeGrupoLibre(plano, "Pórtico");
  const nueva = (pieza: PiezaPortico): Elemento => ({ ...elementoNuevo("truss", 0, 0), etiqueta: nombresDePieza[pieza], grupo, estructura: { id, pieza } });
  const vacias = { izquierda: nueva("torreIzquierda"), derecha: nueva("torreDerecha"), travesano: nueva("travesano") };
  const base = nivelDeTorre(plano, situar(p, 0, vacias).izquierda);
  const { izquierda, derecha, travesano } = situar({ ...p, giro: vuelta(p.giro) }, base, vacias);
  return [izquierda, derecha, travesano];
}

/** El pórtico al que pertenece la pieza, si sigue completo: una pieza de cada clase y las tres en el mismo grupo. */
export function porticoDe(plano: Pick<Plano, "elementos">, elemento: Elemento | undefined): Portico | undefined {
  const id = elemento?.estructura?.id;
  if (!id || !elemento.grupo) return undefined;
  const piezas = plano.elementos.filter(e => e.estructura?.id === id);
  if (piezas.length !== 3 || piezas.some(e => e.grupo !== elemento.grupo)) return undefined;
  const [izquierda, derecha, travesano] = piezasPortico.map(pieza => piezas.find(e => e.estructura!.pieza === pieza));
  return izquierda && derecha && travesano ? { id, grupo: elemento.grupo, izquierda, derecha, travesano } : undefined;
}

export const piezasDe = (p: Portico): Elemento[] => [p.izquierda, p.derecha, p.travesano];

/** Pórticos completos del plano. */
export function porticosDe(plano: Pick<Plano, "elementos">, entre: readonly Elemento[] = plano.elementos): Portico[] {
  const vistos = new Map<string, Portico>();
  for (const e of entre) {
    if (!e.estructura || vistos.has(e.estructura.id)) continue;
    const portico = porticoDe(plano, e);
    if (portico) vistos.set(portico.id, portico);
  }
  return [...vistos.values()];
}

export function medidasDePortico({ izquierda, travesano }: Portico): PedidoPortico {
  return { anchoExterior: travesano.ancho, alturaLibre: izquierda.alto, profundidad: travesano.fondo, seccion: travesano.alto,
    torreAncho: izquierda.ancho, torreFondo: izquierda.fondo, x: travesano.x, y: travesano.y, giro: travesano.giro };
}

/** Falso si a alguna pieza la cambiaron por su cuenta y ya no arman el pórtico. */
export function estaArmado(portico: Portico): boolean {
  const esperado = situar(medidasDePortico(portico), portico.izquierda.z, portico);
  const cerca = (a: number, b: number) => Math.abs(a - b) <= 0.002;
  return (["izquierda", "derecha", "travesano"] as const).every(clave => {
    const a = portico[clave], b = esperado[clave];
    const giro = vuelta(a.giro - b.giro + 180) - 180;
    return (["x", "y", "z", "ancho", "fondo", "alto"] as const).every(eje => cerca(a[eje], b[eje])) && Math.abs(giro) < 0.01;
  });
}

/** Metros de diferencia entre los apoyos de las dos torres: con algo más que cero, una queda en el aire. */
export function desnivelDeTorres(plano: Plano, portico: Portico): number {
  const niveles = [portico.izquierda, portico.derecha].flatMap(torre => nivelesBajoTorre(plano, torre));
  return Math.max(...niveles) - Math.min(...niveles);
}

/**
 * Cambia medidas, ubicación o giro conservando las piezas (ID, notas, etiquetas). Devuelve el error sin tocar nada,
 * o undefined si quedó aplicado. Lo colgado lo acomoda quien llama, porque necesita el travesaño de antes.
 */
export function editarPortico(plano: Plano, portico: Portico, cambios: Partial<PedidoPortico>): ErrorPortico | undefined {
  const pedido = { ...medidasDePortico(portico), ...cambios };
  const propias = new Set(piezasDe(portico).map(e => e.id));
  const error = errorDePortico(plano, pedido, propias);
  if (error) return error;
  const sinPropias = { ...plano, elementos: plano.elementos.filter(e => !propias.has(e.id)) };
  const base = nivelDeTorre(sinPropias, situar(pedido, 0, portico).izquierda);
  const nuevas = situar({ ...pedido, giro: vuelta(pedido.giro) }, base, portico);
  for (const clave of ["izquierda", "derecha", "travesano"] as const) Object.assign(portico[clave], nuevas[clave]);
  return undefined;
}

/** Deja las tres piezas sueltas donde están: sin grupo y sin la relación de pórtico. */
export function separarPortico(plano: Plano, portico: Portico): Elemento[] {
  const ids = new Set(piezasDe(portico).map(e => e.id));
  return plano.elementos.map(e => {
    if (!ids.has(e.id)) return e;
    const { grupo: _grupo, estructura: _estructura, ...suelta } = e;
    return suelta;
  });
}

/**
 * Deja los pórticos que toca el cambio con sus dos torres al nivel del apoyo más alto y el travesaño encima. Así ninguna pieza
 * queda enterrada ni se separa de las otras; si los apoyos quedan distintos, la revisión lo avisa.
 */
export function asentarPorticos(plano: Plano, afectados: readonly Elemento[] = plano.elementos): void {
  for (const { izquierda, derecha, travesano } of porticosDe(plano, afectados)) {
    const nivel = Math.max(nivelDeTorre(plano, izquierda), nivelDeTorre(plano, derecha));
    const base = nivel + izquierda.alto <= MAX_Z ? nivel : redondear(travesano.z - izquierda.alto);
    izquierda.z = derecha.z = base;
    travesano.z = redondear(base + izquierda.alto);
  }
}
