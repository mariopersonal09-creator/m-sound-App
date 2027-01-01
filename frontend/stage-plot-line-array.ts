/**
 * Line array y roles de los sistemas de PA y monitoreo.
 *
 * La geometría es un esquema para ubicar el arreglo en el plano: une las cajas por la arista frontal y abre
 * el ángulo hacia atrás, como la mayoría de los herrajes de colgado. No predice cobertura ni sirve como plano
 * de rigging: los ángulos permitidos, las cargas y los puntos de colgado salen del manual del fabricante.
 */

export const AVISO_ESQUEMA_PA = "Esquema de ubicación: no es una predicción acústica ni un plano de rigging. Ángulos, cargas y puntos de colgado según el manual del fabricante y la persona responsable del rigging.";

export const montajesArreglo = { volado: "Volado (colgado)", apilado: "Apilado (sobre el piso o los subs)" } as const;
export type MontajeArreglo = keyof typeof montajesArreglo;

export interface MedidasCaja {
  ancho: number;
  alto: number;
  fondo: number;
}

export interface ArregloLineal {
  montaje: MontajeArreglo;
  cajas: number;
  /** Medidas de una caja, en metros. */
  caja: MedidasCaja;
  /** Ángulo entre cada caja y la siguiente, en grados (cajas − 1 valores). */
  angulos: number[];
  /** Inclinación de la primera caja (la de arriba si es volado, la de abajo si es apilado). Positiva apunta hacia abajo. */
  inclinacion: number;
}

export const MIN_CAJAS_ARREGLO = 1;
export const MAX_CAJAS_ARREGLO = 24;
export const MAX_ANGULO_ENTRE_CAJAS = 15;
export const MAX_INCLINACION = 20;
/** Alto del marco de colgar (bumper) dibujado sobre la primera caja; no hace parte del alto del arreglo. */
export const altoDelMarco = (caja: Pick<MedidasCaja, "alto">) => Math.min(0.06, caja.alto * 0.2);

/** Borde superior de un arreglo volado nuevo, sobre el piso de la tarima. */
export const ALTURA_COLGADO_INICIAL = 6;
/** Caja genérica de 2 × 10″: medidas típicas, no de un modelo. */
export const cajaGenerica: MedidasCaja = { ancho: 0.70, alto: 0.30, fondo: 0.45 };

export function arregloInicial(montaje: MontajeArreglo = "volado", cajas = 6, caja: MedidasCaja = cajaGenerica): ArregloLineal {
  const n = Math.max(MIN_CAJAS_ARREGLO, Math.min(MAX_CAJAS_ARREGLO, Math.floor(cajas)));
  // Curva en J: las cajas de arriba casi rectas para el fondo del público, las de abajo más abiertas para el frente.
  const angulos = Array.from({ length: n - 1 }, (_, i) => Math.min(10, 1 + i * 1.5));
  return { montaje, cajas: n, caja: { ...caja }, angulos: montaje === "volado" ? angulos : angulos.map(() => 2), inclinacion: montaje === "volado" ? 0 : -2 };
}

export function clonarArreglo(arreglo: ArregloLineal): ArregloLineal {
  return { ...arreglo, caja: { ...arreglo.caja }, angulos: [...arreglo.angulos] };
}

/** Ajusta la lista de ángulos a la cantidad de cajas: conserva los que había y repite el último para las nuevas. */
export function conCajas(arreglo: ArregloLineal, cajas: number): ArregloLineal {
  const n = Math.max(MIN_CAJAS_ARREGLO, Math.min(MAX_CAJAS_ARREGLO, Math.floor(cajas)));
  const ultimo = arreglo.angulos.at(-1) ?? 2;
  const angulos = Array.from({ length: n - 1 }, (_, i) => arreglo.angulos[i] ?? ultimo);
  return { ...clonarArreglo(arreglo), cajas: n, angulos };
}

type Punto = readonly [number, number];

export interface CajaDelArreglo {
  /** Esquinas de perfil en ejes locales del equipo: [y, z], con −y hacia el público y z desde la base del arreglo. */
  frenteArriba: Punto;
  frenteAbajo: Punto;
  fondoArriba: Punto;
  fondoAbajo: Punto;
  /** Inclinación de la caja en grados, positiva hacia abajo. */
  inclinacion: number;
}

export interface GeometriaArreglo {
  cajas: CajaDelArreglo[];
  /** Huella en planta y altura total del arreglo, en metros. */
  ancho: number;
  fondo: number;
  alto: number;
  /** Ángulo total abierto entre la primera y la última caja. */
  apertura: number;
}

const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6 + 0;

/** Perfil del arreglo. En planta su centro queda en (0, 0); en alto empieza en z = 0. */
export function geometriaArreglo(arreglo: ArregloLineal): GeometriaArreglo {
  const { caja, montaje } = arreglo;
  const signo = montaje === "volado" ? 1 : -1;
  const inclinaciones: number[] = [];
  for (let i = 0, t = arreglo.inclinacion; i < arreglo.cajas; i++) {
    if (i > 0) t += signo * (arreglo.angulos[i - 1] ?? 0);
    inclinaciones.push(t);
  }
  const rad = (grados: number) => grados * Math.PI / 180;
  // u avanza hacia el público, w hacia arriba. eje(t) apunta adonde mira una caja inclinada t grados y alto(t) es su «arriba».
  const eje = (t: number): Punto => [Math.cos(rad(t)), -Math.sin(rad(t))];
  const alto = (t: number): Punto => [Math.sin(rad(t)), Math.cos(rad(t))];
  const mover = (p: Punto, v: Punto, k: number): Punto => [p[0] + v[0] * k, p[1] + v[1] * k];
  const crudas: { fa: Punto; fb: Punto; ba: Punto; bb: Punto; t: number }[] = [];
  let punto: Punto = [0, 0];
  inclinaciones.forEach((t, i) => {
    // Volado: se baja desde la arista frontal superior. Apilado: se sube desde la arista frontal inferior.
    const fa = montaje === "volado" ? punto : mover(punto, alto(t), caja.alto);
    const fb = montaje === "volado" ? mover(punto, alto(t), -caja.alto) : punto;
    // Las cajas giran sobre la arista frontal; cada costado sigue la bisectriz con la vecina (gabinete en cuña),
    // así dos cajas comparten la unión y no se cruzan por detrás.
    const vecina = (j: number) => inclinaciones[j] === undefined ? t : (t + inclinaciones[j]) / 2;
    const [arriba, abajo] = montaje === "volado" ? [vecina(i - 1), vecina(i + 1)] : [vecina(i + 1), vecina(i - 1)];
    const atras = (p: Punto, costado: number) => mover(p, eje(costado), -caja.fondo / Math.cos(rad(costado - t)));
    crudas.push({ fa, fb, ba: atras(fa, arriba), bb: atras(fb, abajo), t });
    punto = montaje === "volado" ? fb : fa;
  });
  const todos = crudas.flatMap(c => [c.fa, c.fb, c.ba, c.bb]);
  const uMin = Math.min(...todos.map(p => p[0])), uMax = Math.max(...todos.map(p => p[0]));
  const wMin = Math.min(...todos.map(p => p[1])), wMax = Math.max(...todos.map(p => p[1]));
  const centro = (uMin + uMax) / 2;
  const local = ([u, w]: Punto): Punto => [redondear(centro - u), redondear(w - wMin)];
  return {
    cajas: crudas.map(c => ({ frenteArriba: local(c.fa), frenteAbajo: local(c.fb), fondoArriba: local(c.ba), fondoAbajo: local(c.bb), inclinacion: redondear(c.t) })),
    ancho: caja.ancho, fondo: redondear(uMax - uMin), alto: redondear(wMax - wMin),
    apertura: redondear(arreglo.angulos.slice(0, arreglo.cajas - 1).reduce((suma, a) => suma + a, 0)),
  };
}

/** Pone en el equipo la huella y la altura que resultan del arreglo. */
export function aplicarArreglo<T extends { ancho: number; fondo: number; alto: number; arreglo?: ArregloLineal }>(elemento: T): T {
  if (!elemento.arreglo) return elemento;
  const { ancho, fondo, alto } = geometriaArreglo(elemento.arreglo);
  return Object.assign(elemento, { ancho, fondo, alto });
}

/** Lee los ángulos escritos a mano: separados por espacios, punto y coma o barra; admite coma decimal. */
export function leerAngulos(texto: string, cantidad: number): number[] {
  const partes = texto.trim().split(/[\s;/|]+/).filter(Boolean);
  if (partes.length !== cantidad) throw new Error(cantidad ? `Escribe ${cantidad} ángulo${cantidad === 1 ? "" : "s"}, uno por cada unión entre cajas.` : "Una sola caja no lleva ángulos.");
  return partes.map(parte => {
    const valor = Number(parte.replace(",", ".").replace(/°$/, ""));
    if (!Number.isFinite(valor) || valor < 0 || valor > MAX_ANGULO_ENTRE_CAJAS) throw new Error(`Cada ángulo debe estar entre 0° y ${MAX_ANGULO_ENTRE_CAJAS}°.`);
    return Math.round(valor * 100) / 100;
  });
}

export const textoAngulos = (angulos: readonly number[]) => angulos.map(a => a.toLocaleString("es-CO", { maximumFractionDigits: 2 })).join(" ");

function numero(valor: unknown, campo: string, minimo: number, maximo: number, entero = false): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < minimo || valor > maximo || (entero && !Number.isInteger(valor)))
    throw new Error(`${campo} debe ser un número ${entero ? "entero " : ""}entre ${minimo} y ${maximo}.`);
  return valor;
}

/** Valida el arreglo de un plano guardado. */
export function leerArreglo(valor: unknown, campo: string): ArregloLineal {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) throw new Error(`${campo}: falta la configuración del line array.`);
  const dato = valor as Record<string, unknown>;
  if (dato.montaje !== "volado" && dato.montaje !== "apilado") throw new Error(`${campo}: el line array debe ser volado o apilado.`);
  const cajas = numero(dato.cajas, `${campo}: la cantidad de cajas`, MIN_CAJAS_ARREGLO, MAX_CAJAS_ARREGLO, true);
  if (typeof dato.caja !== "object" || dato.caja === null) throw new Error(`${campo}: faltan las medidas de la caja.`);
  const medidas = dato.caja as Record<string, unknown>;
  const caja = {
    ancho: numero(medidas.ancho, `${campo}: el ancho de la caja`, 0.1, 3),
    alto: numero(medidas.alto, `${campo}: el alto de la caja`, 0.05, 2),
    fondo: numero(medidas.fondo, `${campo}: el fondo de la caja`, 0.1, 2),
  };
  if (!Array.isArray(dato.angulos) || dato.angulos.length !== cajas - 1) throw new Error(`${campo}: el line array necesita un ángulo por cada unión entre cajas.`);
  const angulos = dato.angulos.map((a, i) => numero(a, `${campo}: el ángulo ${i + 1}`, 0, MAX_ANGULO_ENTRE_CAJAS));
  const inclinacion = numero(dato.inclinacion, `${campo}: la inclinación`, -MAX_INCLINACION, MAX_INCLINACION);
  return { montaje: dato.montaje, cajas, caja, angulos, inclinacion };
}

/** Papel de cada caja o equipo dentro del sistema. */
export const rolesPA = {
  principal: "PA principal",
  subs: "Subgraves",
  frontFill: "Front fill",
  outFill: "Out fill",
  delay: "Delay",
  sideFill: "Side fill",
  drumFill: "Drum fill",
  cuna: "Cuña",
  inEar: "In-ear",
} as const;
export type RolPA = keyof typeof rolesPA;

/** Roles que tienen sentido para cada tipo de equipo. */
export const rolesPorTipo = {
  pa: ["principal", "frontFill", "outFill", "delay", "sideFill", "drumFill"],
  lineArray: ["principal", "outFill", "delay", "sideFill"],
  sub: ["subs", "drumFill"],
  monitor: ["cuna", "sideFill", "drumFill", "frontFill"],
  inEar: ["inEar"],
} as const satisfies Record<string, readonly RolPA[]>;
export type TipoConRol = keyof typeof rolesPorTipo;

export const tieneRoles = (tipo: string): tipo is TipoConRol => Object.hasOwn(rolesPorTipo, tipo);
export const rolesDe = (tipo: string): readonly RolPA[] => tieneRoles(tipo) ? rolesPorTipo[tipo] : [];
export const esRolPA = (valor: unknown): valor is RolPA => typeof valor === "string" && Object.hasOwn(rolesPA, valor);

/** Rol nuevo para un equipo: si la etiqueta era el nombre del tipo o del rol anterior, pasa a ser el del rol. */
export function etiquetaConRol(etiqueta: string, nombresAutomaticos: readonly string[], rol: RolPA | undefined, nombreTipo: string): string {
  const automatica = !etiqueta.trim() || nombresAutomaticos.includes(etiqueta.trim());
  if (!automatica) return etiqueta;
  return rol ? rolesPA[rol] : nombreTipo;
}

/** Palabras extra con que se encuentra cada tipo de equipo de PA en el catálogo. */
export const palabrasDeBusqueda: Partial<Record<string, string>> = {
  lineArray: "line array linearray arreglo lineal arreglo vertical volado colgado apilado sistema PA principal",
  pa: "sistema PA principal front fill out fill delay side fill drum fill altavoz cabina",
  sub: "subwoofer subs subgraves bajos sistema PA",
  monitor: "cuña wedge side fill drum fill monitoreo",
  truss: "estructura torre viga", escalera: "peldaños gradas acceso", rampa: "acceso carga", baranda: "barandilla pasamanos seguridad",
  vallaPublico: "valla antiavalancha barricada mojo público seguridad muro de contención", vallaPeatonal: "valla cerramiento policía perímetro separador",
  criojet: "co2 cryo jet criojet humo chorro efectos", lanzallamas: "fuego llama flame pirotecnia", chispas: "sparkular sparkula chispa fría fuente", venturi: "ventury papel metalizado confeti soplador co2",
  canonConfeti: "streamer serpentina papel disparo", pirotecnia: "pólvora mina gerb comet cascada volcán kraken", cilindroCO2: "pipeta botella tanque gas", casaConsolas: "foh control consola carpa operador house mix", carpaCerrada: "toldo lona área de trabajo encerrada", camaraVideo: "circuito cerrado trípode grabación transmisión", switcher: "mezclador de video circuito cerrado consola de video", carpa: "toldo techo lona",
  techoDosAguas: "cubierta techo lona escenario", techoArco: "cubierta domo curvo lona escenario", techoInclinado: "cubierta techo lona escenario",
  torreSonido: "torre pa volar colgar layher", torreLuces: "elevador paral trípode t par led", arcoEntrada: "portal ingreso truss curvo", marcoPantalla: "estructura led colgar pantalla",
  caja: "stage box stagebox snake medusa cajetín patch", di: "caja directa DI box activa pasiva inyección",
  energia: "toma corriente eléctrica enchufe 110 V 220 V",
  inEar: "in ear IEM monitoreo personal",
  violin: "cuerdas orquesta violinista cuarteto arco", viola: "cuerdas orquesta violista cuarteto arco",
  violonchelo: "chelo cello cuerdas orquesta violonchelista cuarteto arco", contrabajo: "cuerdas orquesta contrabajista bajo acústico arco pizzicato",
  guitarraClasica: "guitarra acústica española nylon cuerdas", clarinete: "vientos madera orquesta banda clarinetista",
  flauta: "vientos madera orquesta flautista traversa", bombardino: "eufonio euphonium vientos metal banda papayera vallenato bombardinista", banjo: "cuerdas cinco cuerdas folk country bluegrass",
};

/** Equipos de PA que llevan la nota de esquema en la lámina y en la hoja. */
export const esSistemaPA = (e: { tipo: string }) => e.tipo === "lineArray" || e.tipo === "pa" || e.tipo === "sub";

export const rolesPAEnIngles: Record<RolPA, string> = {
  principal: "Main PA", subs: "Subwoofers", frontFill: "Front fill", outFill: "Out fill", delay: "Delay",
  sideFill: "Side fill", drumFill: "Drum fill", cuna: "Wedge", inEar: "In-ear",
};

/** Cómo se reparten las cajas de un modelo en el inventario: «2 arreglos (6 + 4 cajas) · 2 marcos de colgar». */
export function repartoDeCajas(arreglos: readonly ArregloLineal[], idioma: "es" | "en" = "es"): string {
  if (!arreglos.length) return "";
  const es = idioma === "es", cajas = arreglos.reduce((suma, a) => suma + a.cajas, 0), marcos = arreglos.filter(a => a.montaje === "volado").length;
  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  return [`${plural(arreglos.length, es ? "arreglo" : "array", es ? "arreglos" : "arrays")} (${arreglos.map(a => a.cajas).join(" + ")} ${es ? (cajas === 1 ? "caja" : "cajas") : (cajas === 1 ? "box" : "boxes")})`,
    marcos ? plural(marcos, es ? "marco de colgar" : "flying frame", es ? "marcos de colgar" : "flying frames") : ""].filter(Boolean).join(" · ");
}

/** Una línea de texto con las cajas, el montaje, la altura y los ángulos del arreglo, para la hoja y la impresión. */
export function detalleArreglo(arreglo: ArregloLineal, z: number, alto: number, idioma: "es" | "en",
  medida = (metros: number) => `${metros.toLocaleString(idioma === "es" ? "es-CO" : "en", { maximumFractionDigits: 2 })} m`): string {
  const formato = new Intl.NumberFormat(idioma === "es" ? "es-CO" : "en", { maximumFractionDigits: 2 });
  const angulos = arreglo.angulos.map(a => formato.format(a)).join(" ");
  const es = idioma === "es";
  const partes = [
    `${arreglo.cajas} ${es ? (arreglo.cajas === 1 ? "caja" : "cajas") : (arreglo.cajas === 1 ? "box" : "boxes")}`,
    es ? (arreglo.montaje === "volado" ? "volado" : "apilado") : (arreglo.montaje === "volado" ? "flown" : "ground-stacked"),
    arreglo.montaje === "volado" ? `${es ? "borde superior" : "top edge"} ${medida(z + alto)}` : "",
    `${es ? "inclinación" : "tilt"} ${formato.format(arreglo.inclinacion)}°`,
    angulos ? `${es ? "ángulos" : "splay"} ${angulos}°` : "",
  ];
  return partes.filter(Boolean).join(" · ");
}
