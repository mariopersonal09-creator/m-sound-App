// Montaje de ejemplo de una orquesta tropical, hecho a partir de un rider técnico (páginas 1.2 a 1.4, 2 y 3).
//
// Del rider salen los equipos, los canales, las mezclas y las tomas. El dibujo del stage plot no trae medidas: su piso está hecho de
// módulos en proporción 2,44 × 1,22 m, y con esa rejilla se sacaron la tarima (5 × 7 módulos), el practicable (3 × 2) y las posiciones.
// Lo que el rider no define (cantidad de cajas, subgraves, estructuras y zona de público) es una propuesta y lo dicen sus notas.

import { elementoBackline, listasBackline } from "./stage-plot-backline.ts";
import { personas, ropa } from "./stage-plot-conjuntos.ts";
import { colgar } from "./stage-plot-colgado.ts";
import { aplicarArreglo, arregloInicial, type RolPA } from "./stage-plot-line-array.ts";
import { aplicarPantalla } from "./stage-plot-modulos.ts";
import { crearPortico, medidasInicialesPortico } from "./stage-plot-portico.ts";
import { elementoNuevo, planoNuevo, salidaNueva, zDeApoyo, type Apariencia, type Elemento, type Entrada, type Plano, type Tipo, type TipoSalida } from "./stage-plot-modelo.ts";

const ANCHO = 12.2, FONDO = 8.54, ALTURA = 1.2, CENTRO = ANCHO / 2;
const PROPUESTA = "Propuesta: el rider no lo define. Confirmar con producción.";

type Vestido = readonly [persona: Apariencia, ropa: readonly [camisa: string, pantalon: string]];
const musico = ([persona, [camisa, pantalon]]: Vestido, postura?: "pie" | "sentado"): Partial<Elemento> =>
  ({ musico: { visible: true, ...(postura ? { postura } : {}), apariencia: { ...persona, camisa, pantalon } } });

export function planoCharanga(): Plano {
  const plano = planoNuevo();
  Object.assign(plano, {
    nombre: "Orquesta tropical", ancho: ANCHO, fondo: FONDO, alturaEscenario: ALTURA, rider: "charanga", canalesVacios: [6, 7, 8, 21, 22],
    ladoIzquierdo: 4, ladoDerecho: 4, adelante: 2.5, publico: 22, tipoPublico: "dePie",
    notas: [
      "Montaje de ejemplo de una orquesta tropical. El rider no da medidas de tarima: 12,20 × 8,54 m y practicable de 7,32 × 2,44 × 0,60 m salen de los módulos de su dibujo.",
      "Canales 6, 7, 8, 21 y 22 vacíos en el rider. Mezcla 13 libre.",
      "PA, subgraves, estructuras y zona de público son una propuesta. El rider solo exige line array profesional, estéreo, con mínimo 110 dB en el público y 105 dB en lo más lejano.",
      "Tomas de 110 V con polo a tierra: 2 en piano, bajo, violín, keytar y flauta.",
      "L y R van vistos desde el público; el rider no aclara desde dónde los cuenta.",
      "Por confirmar: pedal del bombo, base del piano, redoblante, quién toca el güiro, y si son 1 o 2 monitores por lado en percusión.",
    ].join("\n"),
  } satisfies Partial<Plano>);

  /** `x` va desde el centro de la tarima, como en el dibujo; `y`, desde el borde del público. Se apoya en lo que tenga debajo. */
  const sumar = (e: Elemento, extra: Partial<Elemento> = {}) => {
    Object.assign(e, { z: zDeApoyo(plano, e) }, extra);
    plano.elementos.push(e);
    return e;
  };
  const poner = (tipo: Tipo, etiqueta: string, x: number, y: number, extra: Partial<Elemento> = {}) =>
    sumar(elementoNuevo(tipo, +(CENTRO + x).toFixed(3), y), { etiqueta, ...extra });
  const delRider = (nombre: string, x: number, y: number, extra: Partial<Elemento> = {}) => {
    const equipo = listasBackline.charanga.equipos.find(e => e.nombre === nombre);
    if (!equipo) throw new Error(`«${nombre}» no está en el backline de la orquesta tropical.`);
    return sumar(elementoBackline("charanga", equipo, +(CENTRO + x).toFixed(3), y), extra);
  };
  const canal = (numero: number, senal: string, microfono?: string): Entrada[] => [{ canal: numero, senal, ...(microfono ? { microfono } : {}) }];

  poner("tarima", "Practicable de percusión", 0, 6.1, { ancho: 7.32, fondo: 2.44, alto: 0.6 });

  // Percusión, sobre el practicable.
  delRider('Congas LP Classic, Galaxy o Giovanni 11¾″ y 12½″', -2.6, 5.75, musico([personas.conguero, ropa.crema]));
  poner("micInstrumento", "Mic. conga hi", -2.95, 5.18, { entradas: canal(9, "Conga hi", "Shure BETA 57A"), modeloComercial: "Shure BETA 57A" });
  poner("micInstrumento", "Mic. conga lo", -2.25, 5.18, { entradas: canal(10, "Conga lo", "Shure SM58") });
  delRider("Mesa de percusión LP, LP Aspire o similar", -0.95, 5.95);
  poner("micInstrumento", "Mic. güiro", -1.35, 5.3, { entradas: canal(13, "Güiro", "Shure SM57"), modeloComercial: "Shure SM57" });
  delRider("Bongó LP Generation II, Galaxy o similar", 0, 5.75, musico([personas.bongosero, ropa.celeste], "sentado"));
  delRider("Silla de batería tipo moto ajustable", -0.4, 6.9, { notas: "Para el bongosero." });
  poner("micInstrumento", "Mic. bongó", 0, 5.18, { entradas: canal(11, "Bongó", "Shure BETA 57A"), modeloComercial: "Shure BETA 57A" });
  poner("micInstrumento", "Mic. campana", -0.6, 5.25, { entradas: canal(12, "Campana", "Shure SM57"), modeloComercial: "Shure SM57" });
  delRider('Timbales LP Giovanni Prestige 15″ y 16″', 2.2, 5.85, musico([personas.timbalero, ropa.ladrillo]));
  poner("micInstrumento", "Mic. timbal hi", 1.95, 5.2, { entradas: canal(2, "Timbal hi", "Shure SM57"), modeloComercial: "Shure SM57" });
  poner("micInstrumento", "Mic. timbal lo", 2.45, 5.2, { entradas: canal(3, "Timbal lo", "Shure SM57"), modeloComercial: "Shure SM57" });
  poner("micInstrumento", "Mic. campana timbal", 3.1, 5.4, { giro: 40, entradas: canal(4, "Campana timbal", "Shure SM57"), modeloComercial: "Shure SM57" });
  poner("micAereo", "Aéreo timbal", 3.15, 6.35, { giro: 30, entradas: canal(5, "Aéreo timbal", "Shure SM81"), modeloComercial: "Shure SM81" });
  delRider("Alfombra para el bombo", 1.3, 5.95);
  delRider('Bombo 18″', 1.2, 5.85);
  poner("micJirafaCorta", "Mic. bombo", 1.2, 5.25, { entradas: canal(1, "Bombo", "Shure BETA 52A"), modeloComercial: "Shure BETA 52A" });
  delRider('Crash/ride 18″ Sabian AA, AAX o HHX, Zildjian K o Avedis, o similar', 1.5, 6.45);
  poner("redoblanteAlto", "Redoblante", 3.0, 6.0, { notas: "Sale en el dibujo del rider, pero no en su backline ni en su lista de canales. Confirmar." });
  poner("voz", "Talkback timbal", 2.3, 6.85, { giro: 0, entradas: canal(23, "Talkback timbal", "Shure SM58"), modeloComercial: "Shure SM58", musico: { visible: false } });

  // Línea del medio.
  delRider("Yamaha MONTAGE 8, Nord Stage o Nord Piano", -4.7, 2.6, { giro: 75, ...musico([personas.trompetista, ropa.lila], "pie") });
  poner("di", "DI piano", -4.2, 3.6, { entradas: [...canal(15, "Key L"), ...canal(16, "Key R")], notas: "Rider: caja directa pasiva, 2 canales." });
  poner("contrabajo", "Bajo", -3.5, 3.8, musico([personas.bajista, ropa.salvia]));
  const gabinete = delRider("Cabina de bajo 8×10", -4.5, 5.2);
  delRider("Cabezote de bajo Ampeg, Fender, Aguilar o Hartke", -4.5, 5.2, { z: gabinete.alto });
  poner("di", "DI bajo", -4.0, 4.6, { entradas: canal(14, "Bajo"), notas: "Rider: caja directa activa." });
  poner("violin", "Violín", -1.25, 3.75, musico([personas.violinista2, ropa.marfil]));
  poner("di", "DI violín", -0.75, 4.2, { entradas: canal(19, "Violín"), notas: "Rider: caja directa activa." });
  poner("guitarra", "Keytar", 1.2, 3.75, { ...musico([personas.guitarrista, ropa.arena]), referencia: "charanga/Keytar",
    notas: "Keytar del músico. La app todavía no tiene ese modelo y lo dibuja con la figura de la guitarra." });
  poner("di", "DI keytar", 1.7, 4.2, { entradas: canal(20, "Keytar"), notas: "Rider: caja directa pasiva." });
  poner("trompeta", "Trompeta y flauta", 3.9, 2.75, { giro: -12, ...musico([personas.saxofonista, ropa.cielo]) });
  poner("micInstrumento", "Mic. trompeta", 3.65, 1.95, { entradas: canal(18, "Trompeta", "Shure BETA 57A"), modeloComercial: "Shure BETA 57A" });
  poner("micInstrumento", "Mic. flauta", 3.05, 1.95, { entradas: canal(17, "Flauta", "Shure BETA 57A"), modeloComercial: "Shure BETA 57A" });
  poner("flauta", "Flauta", 4.5, 2.1, { musico: { visible: false }, notas: "En base de piso. La toca el trompetista." });

  // Voces.
  const voces = ([
    ["Voz 1", -1.95, [personas.trombonista, ropa.turquesa]],
    ["Voz 2", 0, [personas.cantante, ropa.blanco]],
    ["Voz 3", 1.95, [{ ...personas.violonchelista, cabello: "rizado", colorCabello: "castaño", barba: "sin barba", corte: "elegante" }, ropa.rosa]],
  ] as [string, number, Vestido][]).map(([nombre, x, vestido], i) =>
    ({ nombre, x, microfono: poner("voz", nombre, x, 1.35, { ...musico(vestido), entradas: canal(24 + i, nombre, "Shure BETA 58A"), modeloComercial: "Shure BETA 58A" }) }));

  // Monitoreo: cuñas, side fills, subgrave de percusión e in-ears.
  const conRol = (rol: RolPA) => ({ rol });
  const cunas = voces.map(v => poner("monitor", `Monitor ${v.nombre.toLowerCase()}`, v.x, 0.45, { giro: 180, ...conRol("cuna") }));
  const monitorVientos = poner("monitor", "Monitor flauta y trompeta", 3.6, 0.95, { giro: 180, ...conRol("cuna") });
  const dosPorLado = "El rider pide «2 monitor activo» en esta mezcla; su dibujo muestra uno por lado. Confirmar.";
  const percusionL = poner("monitor", "Monitor percusión L", -1.5, 6.85, { giro: -45, notas: dosPorLado, ...conRol("cuna") });
  const percusionR = poner("monitor", "Monitor percusión R", 0.85, 6.85, { giro: 45, notas: dosPorLado, ...conRol("cuna") });
  const sideR = poner("pa", "Side fill R", 5.7, 1.0, { giro: -110, notas: "Rider: 2 vías, rango completo.", ...conRol("sideFill") });
  const sideL = poner("pa", "Side fill L", -5.7, 1.0, { giro: 110, notas: "Rider: 2 vías, rango completo.", ...conRol("sideFill") });
  const subMonitor = poner("sub", "Sub de monitores 2×18″", 4.4, 5.6, { giro: -30, ancho: 1.1, fondo: 0.7, alto: 0.7, notas: "El rider no dice dónde va. Posición propuesta.", ...conRol("drumFill") });
  const petacas = voces.map((v, i) => poner("inEar", `In-ear ${v.nombre.toLowerCase()}`, v.x - 0.75, 2.6, { ...conRol("inEar"), notas: i ? "" : "Sistemas in-ear de las voces, mezclas 9 a 11." }));

  // Energía: cinco puntos con dos tomas cada uno.
  for (const [nombre, x, y] of [["piano", -5.5, 1.9], ["bajo", -5.3, 4.5], ["violín", -0.4, 4.6], ["keytar", 0.6, 4.6], ["flauta", 5.3, 2.6]] as const)
    poner("energia", `2 tomas 110 V · ${nombre}`, x, y, { notas: "110 V con polo a tierra, según el rider." });

  // Sonido de concierto: un line array por lado colgado de su pórtico, y dos subgraves apilados a cada lado, en el piso, delante de la tarima.
  const [arrayL, arrayR] = ([["izq.", -8.1], ["der.", 8.1]] as const).map(([lado, x]) => {
    const portico = crearPortico(plano, { ...medidasInicialesPortico, anchoExterior: 2.6, alturaLibre: 7.5, x: CENTRO + x, y: 0.3, giro: 0 });
    const grupo = `Torre de PA ${lado}`;
    for (const pieza of portico) Object.assign(pieza, { grupo, etiqueta: `${pieza.etiqueta} · PA ${lado}`, notas: PROPUESTA });
    plano.elementos.push(...portico);
    const arreglo = elementoNuevo("lineArray", CENTRO + x, 0.3);
    Object.assign(arreglo, { etiqueta: `PA ${lado}`, grupo, rol: "principal", arreglo: arregloInicial("volado", 8), notas: PROPUESTA });
    aplicarArreglo(arreglo);
    plano.elementos.push(arreglo);
    const motivo = colgar(plano, arreglo, portico[2], 0);
    if (motivo) throw new Error(motivo);
    return arreglo;
  });
  arrayL.parejaDe = arrayR.id;
  arrayR.parejaDe = arrayL.id;
  const subs = ([["izq.", -5.4], ["der.", 5.4]] as const).flatMap(([lado, x]) => [0, 1].map(i => poner("sub", `Sub ${lado} ${i + 1}`, x, -1.1,
    { z: +(i * 0.7 - ALTURA).toFixed(3), ancho: 1.1, fondo: 0.7, alto: 0.7, grupo: `2 subgraves ${lado}`, notas: PROPUESTA, ...conRol("subs") })));

  // Pantalla del dibujo, colgada de su pórtico detrás del practicable.
  const fondo = crearPortico(plano, { ...medidasInicialesPortico, anchoExterior: 6.8, alturaLibre: 5, x: CENTRO, y: 8.1, giro: 0 });
  for (const pieza of fondo) Object.assign(pieza, { grupo: "Pantalla de fondo", etiqueta: `${pieza.etiqueta} · pantalla`, notas: PROPUESTA });
  plano.elementos.push(...fondo);
  const pantalla = elementoNuevo("led", CENTRO, 8.1);
  Object.assign(pantalla, { etiqueta: "Pantalla LED", grupo: "Pantalla de fondo", pantalla: { columnas: 11, filas: 7, modulo: { ancho: 0.5, alto: 0.5 } },
    notas: "Sale en el dibujo del rider, sin medidas. Tamaño propuesto." });
  aplicarPantalla(pantalla);
  plano.elementos.push(pantalla);
  const motivo = colgar(plano, pantalla, fondo[2], 0);
  if (motivo) throw new Error(motivo);

  // Las 16 salidas del rider: el número de cada mezcla es su posición.
  const salidas: [nombre: string, tipo: TipoSalida, equipo?: Elemento, destino?: string, notas?: string][] = [
    ...voces.map((v, i) => [v.nombre, "cuna", cunas[i], "", "1 monitor activo"] as [string, TipoSalida, Elemento, string, string]),
    ["Side fill R", "sidefill", sideR, "", "2 vías, rango completo"], ["Side fill L", "sidefill", sideL, "", "2 vías, rango completo"],
    ["Percusión L", "cuna", percusionL, "", "Rider: 2 monitor activo"], ["Percusión R", "cuna", percusionR, "", "Rider: 2 monitor activo"],
    ["Sub monitores", "drumfill", subMonitor, "", "Cabina de bajo 2×18″ activa"],
    ...voces.map((v, i) => [`${v.nombre} in-ear`, "inear", petacas[i]] as [string, TipoSalida, Elemento]),
    ["Flauta / trompeta", "cuna", monitorVientos, "", "1 monitor activo"],
    ["Libre", "otro", undefined, "", "Vacía en el rider"],
    ["Sub PA (mono)", "subs", subs[0], "Los 4 subgraves, 2 por lado"], ["Main L (matriz 1)", "principal", arrayL], ["Main R (matriz 2)", "principal", arrayR],
  ];
  plano.salidas = salidas.map(([nombre, tipo, equipo, destino = "", notas = ""], i) =>
    ({ ...salidaNueva(i + 1), nombre, tipo, destino, notas, ...(equipo ? { elementoId: equipo.id } : {}) }));
  return plano;
}

/** Tarjeta de la pestaña Escenarios. */
export const montajeCharanga = {
  nombre: "Orquesta tropical",
  descripcion: "Rider completo: 11 músicos, 26 canales, 16 mezclas, line arrays en torres, bajos adelante y público. 12,2 × 8,54 m.",
  crear: planoCharanga,
};
