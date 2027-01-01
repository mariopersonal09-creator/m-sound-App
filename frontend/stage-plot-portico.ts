// Pórtico por medidas: dos torres y un travesaño que se comportan como una sola pieza. Con fondo es un cubo: dos pórticos
// iguales, adelante y atrás, unidos arriba por dos vigas laterales (cuatro torres y marco de techo).
// Funciones puras, sin DOM. Las medidas no se guardan aparte: salen de las piezas, así no pueden contradecirlas.
// Comprueba posiciones y espacio. No calcula cargas, anclajes ni estabilidad.

import { nombreDeGrupoLibre } from "./stage-plot-conjuntos.ts";
import { uuid } from "./huella.ts";
import { elementoNuevo, limitesPlano, MAX_ELEMENTOS, MAX_Z, piezasDeAtras, piezasIntermedias, piezasPortico, zDeApoyo, type Elemento, type PiezaPortico, type Plano } from "./stage-plot-modelo.ts";

const nombresDePieza: Record<PiezaPortico, string> = { torreIzquierda: "Torre izq.", torreDerecha: "Torre der.", travesano: "Travesaño",
  torreIzquierdaAtras: "Torre atrás izq.", torreDerechaAtras: "Torre atrás der.", travesanoAtras: "Viga de atrás", lateralIzquierdo: "Viga lateral izq.", lateralDerecho: "Viga lateral der.", torreCentro: "Torre central", travesanoMedio: "Viga del medio" };
const nombresDeAdelante: Partial<Record<PiezaPortico, string>> = { torreIzquierda: "Torre adelante izq.", torreDerecha: "Torre adelante der.", travesano: "Viga de adelante" };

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
  /** Solo en un cubo: de la cara de adelante a la de atrás de las torres. */
  fondoExterior?: number;
  /** Refuerzo: en un pórtico, una tercera torre al centro; en un cubo, una viga a la mitad del techo. */
  intermedia?: boolean;
}
export interface PedidoPortico extends MedidasPortico { x: number; y: number; giro: number }
/** Los campos que se escriben como número; el refuerzo lo decide el tipo elegido. */
export type CampoPortico = Exclude<keyof PedidoPortico, "intermedia">;
type MedidaNumerica = Exclude<keyof MedidasPortico, "intermedia">;
export interface ErrorPortico { campo: CampoPortico; mensaje: string }

/** Marco de atrás y vigas laterales de un cubo. */
export interface MarcoDeAtras { izquierda: Elemento; derecha: Elemento; travesano: Elemento; lateralIzquierdo: Elemento; lateralDerecho: Elemento }
interface Piezas { izquierda: Elemento; derecha: Elemento; travesano: Elemento; atras?: MarcoDeAtras; centro?: Elemento; medio?: Elemento }
export interface Portico extends Piezas { id: string; grupo: string }
/** Todas las piezas, siempre en el mismo orden. */
export const piezasDe = ({ izquierda, derecha, travesano, atras, centro, medio }: Piezas): Elemento[] =>
  [izquierda, derecha, travesano, ...(atras ? [atras.izquierda, atras.derecha, atras.travesano, atras.lateralIzquierdo, atras.lateralDerecho] : []),
    ...(centro ? [centro] : []), ...(medio ? [medio] : [])];
const torresDe = ({ izquierda, derecha, atras, centro }: Piezas) => [izquierda, derecha, ...(atras ? [atras.izquierda, atras.derecha] : []), ...(centro ? [centro] : [])];

export const medidasInicialesPortico: MedidasPortico = { anchoExterior: 5, alturaLibre: 3.5, profundidad: 0.3, seccion: 0.3, torreAncho: 0.3, torreFondo: 0.3 };
/** Cubo que abraza la tarima: las torres quedan en sus esquinas. */
export const medidasInicialesCubo = (plano: Pick<Plano, "ancho" | "fondo">): MedidasPortico => {
  const lado = (largo: number) => Math.max(1.5, Math.min(12, Math.floor(largo * 2 + 1e-6) / 2));
  return { ...medidasInicialesPortico, anchoExterior: lado(plano.ancho), fondoExterior: lado(plano.fondo), alturaLibre: 4 };
};

/** Rango de cada medida, en metros. Son límites del dibujo, no de un fabricante. */
export const rangosPortico: Record<MedidaNumerica, readonly [number, number, string]> = {
  anchoExterior: [1, 40, "El ancho exterior"],
  alturaLibre: [1, 20, "La altura libre"],
  profundidad: [0.15, 1.5, "La profundidad del truss"],
  seccion: [0.15, 1.5, "El alto de la sección"],
  torreAncho: [0.15, 1.5, "El ancho de la torre"],
  torreFondo: [0.15, 1.5, "El fondo de la torre"],
  fondoExterior: [1, 40, "El fondo exterior"],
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
  for (const campo of Object.keys(rangosPortico) as MedidaNumerica[]) {
    const [minimo, maximo, nombre] = rangosPortico[campo];
    const valor = p[campo];
    if (campo === "fondoExterior" && valor === undefined) continue;
    if (valor === undefined || !Number.isFinite(valor) || valor < minimo || valor > maximo)
      return { campo, mensaje: `${nombre} debe estar entre ${m(minimo)} y ${m(maximo)} m.` };
  }
  for (const [campo, nombre] of [["x", "La posición X"], ["y", "La posición Y"], ["giro", "El giro"]] as const)
    if (!Number.isFinite(p[campo])) return { campo, mensaje: `${nombre} debe ser un número.` };
  const central = Boolean(p.intermedia) && p.fondoExterior === undefined;
  const minimoAncho = central ? 3 * p.torreAncho + 2 * PASO_MINIMO : 2 * p.torreAncho + PASO_MINIMO;
  if (p.anchoExterior < minimoAncho - 1e-9)
    return { campo: "anchoExterior", mensaje: `Con torres de ${m(p.torreAncho)} m, el ancho exterior debe ser de al menos ${m(minimoAncho)} m.` };
  // El modelo de truss se dibuja de pie cuando es más alto que ancho; por debajo de esto dejaría de verse como torre.
  if (p.alturaLibre <= p.torreAncho) return { campo: "alturaLibre", mensaje: "La altura libre debe ser mayor que el ancho de la torre." };
  if (p.fondoExterior !== undefined) {
    // Las vigas laterales van entre las de adelante y las de atrás, y deben quedar tendidas.
    const minimo = Math.max(2 * p.torreFondo + PASO_MINIMO, p.torreFondo + p.profundidad + Math.max(PASO_MINIMO, p.seccion));
    if (p.fondoExterior < minimo - 1e-9) return { campo: "fondoExterior", mensaje: `Con estas torres y vigas, el fondo exterior debe ser de al menos ${m(minimo)} m.` };
    if (p.alturaLibre <= p.torreFondo) return { campo: "alturaLibre", mensaje: "La altura libre debe ser mayor que el fondo de la torre." };
  }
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

/** Las piezas en su sitio con la base en `base`, sobre los elementos que se entregan (conserva su ID, notas y demás). */
function situar(p: PedidoPortico, base: number, { izquierda, derecha, travesano, atras, centro, medio }: Piezas): Piezas {
  const eje = { x: p.x, y: p.y, giro: p.giro }, d = separacionDeTorres(p), giro = p.giro;
  // En un pórtico plano todo va sobre su eje; en un cubo, medio fondo hacia adelante y hacia atrás.
  const f = atras && p.fondoExterior !== undefined ? (p.fondoExterior - p.torreFondo) / 2 : 0;
  const torre = (e: Elemento, lado: number, dy: number): Elemento => {
    const [x, y] = puntoGirado(eje, lado * d, dy);
    return { ...e, x: redondear(x), y: redondear(y), z: redondear(base), giro, ancho: p.torreAncho, fondo: p.torreFondo, alto: p.alturaLibre };
  };
  const viga = (e: Elemento, dx: number, dy: number, ancho: number, cruzada = false): Elemento => {
    const [x, y] = puntoGirado(eje, dx, dy);
    return { ...e, x: redondear(x), y: redondear(y), z: redondear(base + p.alturaLibre), giro: cruzada ? vuelta(giro + 90) : giro, ancho: redondear(ancho), fondo: p.profundidad, alto: p.seccion };
  };
  const lateral = 2 * f - p.profundidad;
  return {
    izquierda: torre(izquierda, -1, -f), derecha: torre(derecha, 1, -f), travesano: viga(travesano, 0, -f, p.anchoExterior),
    ...(atras ? { atras: { izquierda: torre(atras.izquierda, -1, f), derecha: torre(atras.derecha, 1, f), travesano: viga(atras.travesano, 0, f, p.anchoExterior),
      lateralIzquierdo: viga(atras.lateralIzquierdo, -d, 0, lateral, true), lateralDerecho: viga(atras.lateralDerecho, d, 0, lateral, true) } } : {}),
    ...(centro ? { centro: torre(centro, 0, -f) } : {}),
    // Va entre las dos vigas laterales.
    ...(medio ? { medio: viga(medio, 0, 0, 2 * d - p.profundidad) } : {}),
  };
}

/** Nombre con que se ve cada tipo de estructura en la app. */
export const nombreDeEstructura = (conTecho: boolean) => conTecho ? "Estructura con techo" : "Estructura de frente";

/** Error de sitio: una torre a medio apoyar, bases a distinto nivel, falta de espacio o exceso de altura. */
export function errorDeSitio(plano: Plano, p: PedidoPortico, propias: ReadonlySet<string> = new Set()): ErrorPortico | undefined {
  const sinPropias = { ...plano, elementos: plano.elementos.filter(e => !propias.has(e.id)) };
  const vacia = elementoNuevo("truss", 0, 0), cubo = p.fondoExterior !== undefined, nombre = "la estructura";
  const piezas = situar(p, 0, { izquierda: vacia, derecha: vacia, travesano: vacia,
    ...(cubo ? { atras: { izquierda: vacia, derecha: vacia, travesano: vacia, lateralIzquierdo: vacia, lateralDerecho: vacia } } : {}),
    ...(p.intermedia ? cubo ? { medio: vacia } : { centro: vacia } : {}) });
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const esquinas = piezasDe(piezas).flatMap(e => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => puntoGirado(e, i * e.ancho / 2, j * e.fondo / 2)));
  const xs = esquinas.map(q => q[0]), ys = esquinas.map(q => q[1]);
  const sobra = ([[x0 - Math.min(...xs), "la izquierda", "x"], [Math.max(...xs) - x1, "la derecha", "x"], [y0 - Math.min(...ys), "el frente", "y"], [Math.max(...ys) - y1, "el fondo", "y"]] as const)
    .filter(([exceso]) => exceso > 1e-4);
  if (sobra.length) {
    const partes = sobra.map(([exceso, lado]) => `${m(Math.max(0.01, exceso))} m por ${lado}`).join(" y ");
    const enX = Math.max(...xs) - Math.min(...xs) > x1 - x0 + 1e-4;
    return { campo: enX && sobra[0][2] === "x" ? "anchoExterior" : sobra[0][2],
      mensaje: `Falta espacio: ${nombre} se sale ${partes}. Muévela, reduce ${cubo ? "sus medidas" : "el ancho"} o amplía «Alrededor».` };
  }
  const niveles = torresDe(piezas).map(torre => nivelesBajoTorre(sinPropias, torre));
  const nombres = cubo ? ["izquierda de adelante", "derecha de adelante", "izquierda de atrás", "derecha de atrás"] : ["izquierda", "derecha", ...(p.intermedia ? ["central"] : [])];
  for (const [i, cual] of nombres.entries()) if (!parejo(niveles[i]))
    return { campo: "x", mensaje: `La base de la torre ${cual} queda parte en un nivel y parte en otro (${m(Math.max(...niveles[i]) - Math.min(...niveles[i]))} m de diferencia). Mueve ${nombre}${cubo ? " o cambia sus medidas" : ""} para que apoye completa.` };
  const a = niveles[0][0], otra = niveles.findIndex(n => Math.abs(n[0] - a) > 1e-6);
  if (otra > 0) return { campo: "x",
    mensaje: `Las torres quedan en pisos distintos: la ${nombres[0]} en Z ${m(a)} m y la ${nombres[otra]} en Z ${m(niveles[otra][0])} m. Reubica el conjunto para que ${nombres.length > 2 ? "todas" : "las dos"} apoyen al mismo nivel.` };
  if (a + p.alturaLibre > MAX_Z) return { campo: "alturaLibre", mensaje: `${cubo ? "El techo" : "El travesaño"} pasaría de la altura máxima del plano (${MAX_Z} m).` };
  return undefined;
}

export const errorDePortico = (plano: Plano, p: PedidoPortico, propias?: ReadonlySet<string>) => errorDeMedidas(p) ?? errorDeSitio(plano, p, propias);

/** Crea las piezas agrupadas (tres, u ocho si el pedido trae fondo, más una con refuerzo), sin agregarlas al plano. Lanza el mensaje del error si el pedido no se puede armar. */
export function crearPortico(plano: Plano, p: PedidoPortico): Elemento[] {
  const error = errorDePortico(plano, p);
  if (error) throw new Error(error.mensaje);
  const cubo = p.fondoExterior !== undefined;
  if (plano.elementos.length + (cubo ? 8 : 3) + (p.intermedia ? 1 : 0) > MAX_ELEMENTOS) throw new Error(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`);
  const id = uuid(), grupo = nombreDeGrupoLibre(plano, nombreDeEstructura(cubo));
  const nueva = (pieza: PiezaPortico): Elemento => ({ ...elementoNuevo("truss", 0, 0), etiqueta: (cubo && nombresDeAdelante[pieza]) || nombresDePieza[pieza], grupo, estructura: { id, pieza } });
  const vacias: Piezas = { izquierda: nueva("torreIzquierda"), derecha: nueva("torreDerecha"), travesano: nueva("travesano"),
    ...(cubo ? { atras: { izquierda: nueva("torreIzquierdaAtras"), derecha: nueva("torreDerechaAtras"), travesano: nueva("travesanoAtras"),
      lateralIzquierdo: nueva("lateralIzquierdo"), lateralDerecho: nueva("lateralDerecho") } } : {}),
    ...(p.intermedia ? cubo ? { medio: nueva("travesanoMedio") } : { centro: nueva("torreCentro") } : {}) };
  const base = nivelDeTorre(plano, situar(p, 0, vacias).izquierda);
  return piezasDe(situar({ ...p, giro: vuelta(p.giro) }, base, vacias));
}

/** El pórtico al que pertenece la pieza, o el cubo, si sigue completo: una pieza de cada clase y todas en el mismo grupo. */
export function porticoDe(plano: Pick<Plano, "elementos">, elemento: Elemento | undefined): Portico | undefined {
  const id = elemento?.estructura?.id;
  if (!id || !elemento.grupo) return undefined;
  const piezas = plano.elementos.filter(e => e.estructura?.id === id);
  const [centro, medio] = piezasIntermedias.map(pieza => piezas.find(e => e.estructura!.pieza === pieza));
  const base = piezas.length - (centro ? 1 : 0) - (medio ? 1 : 0);
  const cubo = base === piezasPortico.length + piezasDeAtras.length;
  if ((!cubo && base !== piezasPortico.length) || (cubo ? centro : medio) || piezas.some(e => e.grupo !== elemento.grupo)) return undefined;
  const [izquierda, derecha, travesano] = piezasPortico.map(pieza => piezas.find(e => e.estructura!.pieza === pieza));
  if (!izquierda || !derecha || !travesano) return undefined;
  const portico = { id, grupo: elemento.grupo, izquierda, derecha, travesano, ...(centro ? { centro } : {}), ...(medio ? { medio } : {}) };
  if (!cubo) return portico;
  const [atrasIzquierda, atrasDerecha, atrasTravesano, lateralIzquierdo, lateralDerecho] = piezasDeAtras.map(pieza => piezas.find(e => e.estructura!.pieza === pieza));
  return atrasIzquierda && atrasDerecha && atrasTravesano && lateralIzquierdo && lateralDerecho
    ? { ...portico, atras: { izquierda: atrasIzquierda, derecha: atrasDerecha, travesano: atrasTravesano, lateralIzquierdo, lateralDerecho } } : undefined;
}

/** Largo de la viga que queda entre las torres, que es donde se puede colgar. */
export function tramoLibre(portico: Portico, viga: Elemento): number {
  const { atras, izquierda, travesano } = portico;
  if (viga === travesano || viga === atras?.travesano) return viga.ancho - 2 * izquierda.ancho;
  if (viga === portico.medio) return viga.ancho;
  if (atras && (viga === atras.lateralIzquierdo || viga === atras.lateralDerecho)) return Math.min(viga.ancho, medidasDePortico(portico).fondoExterior! - 2 * izquierda.fondo);
  return viga.ancho;
}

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

export function medidasDePortico({ izquierda, travesano, atras, centro, medio }: Portico): PedidoPortico {
  const medidas = { anchoExterior: travesano.ancho, alturaLibre: izquierda.alto, profundidad: travesano.fondo, seccion: travesano.alto,
    torreAncho: izquierda.ancho, torreFondo: izquierda.fondo, x: travesano.x, y: travesano.y, giro: travesano.giro, ...(centro || medio ? { intermedia: true } : {}) };
  if (!atras) return medidas;
  const { x, y } = atras.travesano;
  return { ...medidas, x: redondear((travesano.x + x) / 2), y: redondear((travesano.y + y) / 2),
    fondoExterior: Math.round((Math.hypot(x - travesano.x, y - travesano.y) + izquierda.fondo) * 1e4) / 1e4 };
}

/** Falso si a alguna pieza la cambiaron por su cuenta y ya no arman el pórtico. */
export function estaArmado(portico: Portico): boolean {
  const esperado = situar(medidasDePortico(portico), portico.izquierda.z, portico);
  const cerca = (a: number, b: number) => Math.abs(a - b) <= 0.002;
  const piezas = piezasDe(portico);
  return piezasDe(esperado).every((b, i) => {
    const a = piezas[i];
    const giro = vuelta(a.giro - b.giro + 180) - 180;
    return (["x", "y", "z", "ancho", "fondo", "alto"] as const).every(eje => cerca(a[eje], b[eje])) && Math.abs(giro) < 0.01;
  });
}

/** Metros de diferencia entre los apoyos de las torres: con algo más que cero, una queda en el aire. */
export function desnivelDeTorres(plano: Plano, portico: Portico): number {
  const niveles = torresDe(portico).flatMap(torre => nivelesBajoTorre(plano, torre));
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
  const puestas = piezasDe(nuevas);
  piezasDe(portico).forEach((pieza, i) => Object.assign(pieza, puestas[i]));
  return undefined;
}

/** Deja las piezas sueltas donde están: sin grupo y sin la relación de pórtico. */
export function separarPortico(plano: Plano, portico: Portico): Elemento[] {
  const ids = new Set(piezasDe(portico).map(e => e.id));
  return plano.elementos.map(e => {
    if (!ids.has(e.id)) return e;
    const { grupo: _grupo, estructura: _estructura, ...suelta } = e;
    return suelta;
  });
}

/**
 * Deja los pórticos y cubos que toca el cambio con sus torres al nivel del apoyo más alto y el travesaño encima. Así ninguna pieza
 * queda enterrada ni se separa de las otras; si los apoyos quedan distintos, la revisión lo avisa.
 */
export function asentarPorticos(plano: Plano, afectados: readonly Elemento[] = plano.elementos): void {
  for (const portico of porticosDe(plano, afectados)) {
    const torres = torresDe(portico), alto = portico.izquierda.alto, nivel = Math.max(...torres.map(torre => nivelDeTorre(plano, torre)));
    const base = nivel + alto <= MAX_Z ? nivel : redondear(portico.travesano.z - alto);
    for (const pieza of piezasDe(portico)) pieza.z = torres.includes(pieza) ? base : redondear(base + alto);
  }
}
