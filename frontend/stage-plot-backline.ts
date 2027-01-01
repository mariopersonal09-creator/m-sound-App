import { elementoNuevo, type Elemento, type Plano, type RiderBackline, type Tipo } from "./stage-plot-modelo.ts";

export interface ReferenciaBackline {
  nombre: string;
  tipo: Tipo;
  cantidad: number;
  medidas?: readonly [ancho: number, fondo: number, alto: number];
  reserva?: boolean;
  incluye?: readonly (readonly [nombre: string, cantidad: number])[];
  modelo?: "yamaha" | "dw" | "montage" | "lp290b";
  casco?: readonly [diametro: number, profundidad: number];
  alturaSoporte?: number;
  notaMedidas?: string;
}

const item = (nombre: string, tipo: Tipo, cantidad = 1, opciones: Omit<ReferenciaBackline, "nombre" | "tipo" | "cantidad"> = {}): ReferenciaBackline =>
  ({ nombre, tipo, cantidad, ...opciones });

const pulgadas = (valor: number) => valor * 0.0254;
const casco = (diametro: number, profundidad: number) => [pulgadas(diametro), pulgadas(profundidad)] as const;
const tomsYamaha = [casco(10, 7), casco(12, 8), casco(16, 15)] as const;
const tomsDW = [casco(10, 8), casco(12, 9), casco(16, 14)] as const;

export const cascosBateria = {
  yamaha: [casco(22, 18), ...tomsYamaha, casco(14, 5.5)],
  dw: [casco(22, 18), ...tomsDW, casco(14, 5.5)],
} as const;

/** Huella y altura de cada kit completo, con pedal, hi-hat y platillos. */
export const medidasKit = { yamaha: [2.05, 1.85, 1.15], dw: [2, 1.6, 1.05] } as const;

const platillo = (nombre: string, diametro: number, hiHat = false) => item(nombre, hiHat ? "hiHat" : "platillo", 1, {
  casco: casco(diametro, 0), alturaSoporte: hiHat ? 0.95 : 1.25,
  incluye: [[hiHat ? "Soporte de hi-hat con clutch" : "Soporte para platillo", 1]],
  notaMedidas: "Diámetro según el rider. Apertura y altura del soporte ajustables.",
});

const piezasPipe = ['Bombo de batería 22″', 'Rack tom 10″', 'Rack tom 12″', 'Floor tom 16″', 'Redoblante 14″'] as const;
const platillosPipe = ['Sabian AAX Ride 20″', 'Sabian AAX Crash 18″', 'Sabian AAX Crash 16″', 'Sabian AAX Hi-hats 14″', 'Sabian AAX China 18″', 'Sabian AAX Splash 10″'] as const;
const piezasCountry = ['Bombo DW Design 22 × 18″', 'Tom DW Design 10″', 'Tom DW Design 12″', 'Floor tom DW Design 16″', 'Redoblante DW Design 14 × 5,5″'] as const;

export const listasBackline = {
  pipe: {
    nombre: "Banda completa con batería",
    equipos: [
      item("Yamaha Live Custom Oak · 5 piezas", "bateria", 1, {
        modelo: "yamaha", medidas: medidasKit.yamaha,
        incluye: [...piezasPipe.map(nombre => [nombre, 1] as const), ["Soporte para redoblante", 1], ["Tom holder para rack tom", 2], ["Pata para floor tom", 3],
          ["Pedal DW para bombo", 1], ["Soporte de hi-hat con clutch", 1], ["Soporte para platillo", 5], ...platillosPipe.map(nombre => [nombre, 1] as const)],
        notaMedidas: "Cascos según catálogo Yamaha Live Custom. Bombo ilustrado de 22 × 18″. Huella del kit aproximada.",
      }),
      item(piezasPipe[0], "bombo", 1, { casco: cascosBateria.yamaha[0], notaMedidas: "Rider de 22″. Profundidad de 18″ usada como referencia de catálogo." }),
      item(piezasPipe[1], "tom", 1, { casco: tomsYamaha[0] }), item(piezasPipe[2], "tom", 1, { casco: tomsYamaha[1] }),
      item(piezasPipe[3], "tomPiso", 1, { casco: tomsYamaha[2], alturaSoporte: 0.27, incluye: [["Pata para floor tom", 3]] }),
      item(piezasPipe[4], "redoblante", 1, { casco: cascosBateria.yamaha[4], alturaSoporte: 0.58, incluye: [["Soporte para redoblante", 1]] }),
      item('Redoblante 14″ de respaldo', "redoblante", 1, { reserva: true }),
      item("Soporte para platillo", "basePlatillo", 6), item("Soporte para redoblante", "baseRedoblante", 2),
      item("Tom holder para rack tom", "soporteTom", 2), item("Pata para floor tom", "pataTom", 3),
      item("Soporte de hi-hat con clutch", "baseHiHat"), item("Pedal DW para bombo", "pedalBombo", 2),
      item("Silla de batería DW 5000", "sillaBateria", 2), item("Alfombra antideslizante de 2 × 2 m", "alfombra", 1, { medidas: [2, 2, 0.03] }),
      platillo('Sabian AAX Ride 20″', 20), platillo('Sabian AAX Crash 18″', 18), platillo('Sabian AAX Crash 16″', 16),
      platillo('Sabian AAX Hi-hats 14″', 14, true), platillo('Sabian AAX China 18″', 18), platillo('Sabian AAX Splash 10″', 10),
      item("Cabezote Ampeg SVT-4 PRO", "cabezoteBajo", 1, { medidas: [0.483, 0.394, 0.142], notaMedidas: "Medidas con patas y orejas de rack, según Ampeg." }),
      item("Cabina Ampeg 8×10", "gabineteBajo", 1, { medidas: [0.660, 0.407, 1.219], notaMedidas: "Referencia dimensional SVT-810E/AV. El rider especifica Ampeg 8×10." }),
      item("Yamaha MONTAGE 8", "teclado", 1, {
        modelo: "montage", medidas: [1.45, 0.56, 0.17], alturaSoporte: 0.84,
        incluye: [["Soporte doble en X para teclado", 1], ["Pedal sustain", 1]],
        notaMedidas: "Teclado de 145 × 46 × 17 cm según ficha web Yamaha. El fondo del montaje incluye la base y el pedal.",
      }), item("Pedal sustain", "pedalSustain"), item("Soporte doble en X para teclado", "baseTeclado"),
      item("Soporte para guitarra", "baseGuitarra", 6), item("Mesa de percusión LP", "mesaPercusion", 2), item("Atril para partituras", "atril", 2),
    ],
  },
  folclor: {
    nombre: "Percusión folclórica",
    equipos: [
      item("Cajón peruano", "cajon"), item("Tambor alegre", "tamborAlegre"), item("Caja vallenata", "cajaVallenata"),
      item("Set de toys", "toys"), item("Mesa de percusión", "mesaPercusion"), item("Soporte de platillo con jirafa", "basePlatillo", 2),
      item("Pedal de bombo", "pedalBombo"), item("Soporte de redoblante", "baseRedoblante"),
    ],
  },
  samuel: {
    nombre: "Percusión tropical de pie",
    equipos: [
      item("Congas LP Classic con parche sintético", "congas"), item("Timbales LP Tito Puente", "timbales"),
      item("Bombo con base alta", "bomboAlto", 1, { medidas: [0.60, 0.50, 0.56], alturaSoporte: 0.48, notaMedidas: "Altura de apoyo inicial editable. El rider no especifica cotas." }),
      item("Redoblante con base alta", "redoblanteAlto", 1, { medidas: [0.46, 0.46, 0.14], alturaSoporte: 0.90, notaMedidas: "Altura de apoyo inicial editable. El rider no especifica cotas." }),
    ],
  },
  country: {
    nombre: "Banda con batería y congas",
    equipos: [
      item("Batería DW Design Series", "bateria", 1, {
        modelo: "dw", medidas: medidasKit.dw,
        incluye: [...piezasCountry.map(nombre => [nombre, 1] as const), ["Soporte de redoblante", 1],
          ["Pedal de bombo", 1], ["Soporte de hi-hat", 1], ["Soporte boom para platillos", 2], ["Set de platillos Sabian B8", 1]],
        notaMedidas: "Bombo y redoblante según el rider. Profundidad de toms según DW. Platillos de 14, 16 y 20″, porque el rider no da medidas. Huella del kit aproximada.",
      }),
      item(piezasCountry[0], "bombo", 1, { casco: cascosBateria.dw[0] }), item(piezasCountry[1], "tom", 1, { casco: tomsDW[0] }),
      item(piezasCountry[2], "tom", 1, { casco: tomsDW[1] }), item(piezasCountry[3], "tomPiso", 1, { casco: tomsDW[2], alturaSoporte: 0.27 }),
      item(piezasCountry[4], "redoblante", 1, { casco: cascosBateria.dw[4], alturaSoporte: 0.58, incluye: [["Soporte de redoblante", 1]] }),
      item("Timbal hi LP", "timbalSolo"), item("Soporte de redoblante", "baseRedoblante", 2), item("Soporte de hi-hat", "baseHiHat"),
      item("Pedal de bombo", "pedalBombo"), item("Soporte boom para platillos", "basePlatillo", 5), item("Silla de batería", "sillaBateria"),
      item("Alfombra negra de batería", "alfombra"), item("Set de platillos Sabian B8", "platillo"),
      item('Congas LP Classic 11¾″ y 12½″', "congas", 1, {
        modelo: "lp290b", medidas: [0.82, 0.60, 0.762], alturaSoporte: 0.20,
        incluye: [["Soporte para congas LP290B", 1]],
        notaMedidas: "Cuerpos de 76,2 cm según LP. La altura de apoyo y la huella abierta son ajustables.",
      }), item("Soporte para congas LP290B", "baseCongas"),
      item("Amplificador Fender Hot Rod DeVille", "ampliGuitarra"), item("Soporte para guitarra", "baseGuitarra"),
    ],
  },
  elder: {
    nombre: "Banda con percusión ampliada",
    equipos: [
      item("Par de congas LP Giovanni Hidalgo con base de árbol", "congas"),
      item("Djembe con base", "djembe", 1, { notaMedidas: "Parche de 13″ a 98 cm del piso como referencia. El rider no especifica cotas." }),
      item("Bongó con base", "bongo"), item("Mesa de percusión con toys", "mesaPercusion"),
      item("Cortinilla con base", "cortinilla", 1, { notaMedidas: "Barra de 64 cm a 1,30 m del piso como referencia. El rider no especifica cotas." }),
      item("Timbales LP Tito Puente con campanas", "timbales"),
      item('Tom de aire 10″', "tom", 1, { casco: tomsYamaha[0], notaMedidas: "Diámetro según el rider. Profundidad de 7″ usada como referencia." }),
      item('Tom de aire 12″', "tom", 1, { casco: tomsYamaha[1], notaMedidas: "Diámetro según el rider. Profundidad de 8″ usada como referencia." }),
      item("Stand para toms de aire", "soporteTom"),
      item('Bombo 22″', "bombo", 1, { casco: casco(22, 18), incluye: [["Pedal de bombo", 1]], notaMedidas: "Rider de 22″. Profundidad de 18″ usada como referencia." }),
      item("Pedal de bombo", "pedalBombo"),
      item("Redoblante con base alta", "redoblanteAlto", 1, { medidas: [0.46, 0.46, 0.14], alturaSoporte: 0.90, notaMedidas: "Altura de apoyo inicial editable. El rider no especifica cotas." }),
      item("Soporte para platillo", "basePlatillo", 2), { ...platillo('Crash 16″', 16), cantidad: 2 },
      item("Cabezote Ampeg", "cabezoteBajo", 1, { notaMedidas: "El rider no especifica modelo. Medidas genéricas." }),
      item("Cabina Ampeg 4×10", "gabineteBajo", 1, { medidas: [0.610, 0.483, 0.762], notaMedidas: "Referencia dimensional SVT-410HLF. El rider especifica Ampeg 4×10." }),
      item("Amplificador Fender DeVille", "ampliGuitarra"),
      item("Yamaha MONTAGE 7", "teclado", 1, {
        medidas: [1.244, 0.56, 1.05], incluye: [["Base doble para teclado", 1]],
        notaMedidas: "Teclado de 124,4 × 39,6 × 13,1 cm según Yamaha. El fondo y la altura del montaje incluyen la base.",
      }), item("Base doble para teclado", "baseTeclado"),
      item("Soporte para guitarra", "baseGuitarra", 2), item("Mesa de percusión", "mesaPercusion", 4),
    ],
  },
  charanga: {
    nombre: "Orquesta tropical",
    equipos: [
      item('Congas LP Classic, Galaxy o Giovanni 11¾″ y 12½″', "congas", 1, { incluye: [["Stand LP de ruedas o poteras", 1]] }),
      item("Stand LP de ruedas o poteras", "baseCongas"),
      item("Mesa de percusión LP, LP Aspire o similar", "mesaPercusion"), item("Silla de batería tipo moto ajustable", "sillaBateria"),
      item("Bongó LP Generation II, Galaxy o similar", "bongo"), item('Timbales LP Giovanni Prestige 15″ y 16″', "timbales"),
      item("Stand de platillo boom o normal", "basePlatillo"),
      { ...platillo('Crash/ride 18″ Sabian AA, AAX o HHX, Zildjian K o Avedis, o similar', 18), incluye: [["Stand de platillo boom o normal", 1]] },
      item('Bombo 18″', "bombo", 1, { casco: casco(18, 14), notaMedidas: "Rider de 18″. Profundidad de 14″ usada como referencia. El rider no pide pedal." }),
      item("Alfombra para el bombo", "alfombra"),
      item("Yamaha MONTAGE 8, Nord Stage o Nord Piano", "teclado", 1, {
        modelo: "montage", medidas: [1.45, 0.56, 0.17], alturaSoporte: 0.84,
        notaMedidas: "Dibujo y medidas del Yamaha MONTAGE 8. El fondo del montaje incluye una base, que el rider no pide.",
      }),
      item("Cabezote de bajo Ampeg, Fender, Aguilar o Hartke", "cabezoteBajo", 1, { notaMedidas: "El rider no especifica modelo. Medidas genéricas." }),
      item("Cabina de bajo 8×10", "gabineteBajo", 1, { medidas: [0.660, 0.407, 1.219], notaMedidas: "Referencia dimensional Ampeg SVT-810E/AV. El rider especifica 8×10." }),
    ],
  },
} satisfies Record<RiderBackline, { nombre: string; equipos: ReferenciaBackline[] }>;

const claveBackline = (rider: RiderBackline, equipo: ReferenciaBackline) => `${rider}/${equipo.nombre}`;
const referencias = new Map(Object.entries(listasBackline).flatMap(([rider, ficha]) =>
  ficha.equipos.map(equipo => [claveBackline(rider as RiderBackline, equipo), equipo] as const)));

export function referenciaDeEquipo(elemento: Elemento) {
  const referencia = elemento.referencia ? referencias.get(elemento.referencia) : undefined;
  return referencia?.tipo === elemento.tipo ? referencia : undefined;
}

export function elementoBackline(rider: RiderBackline, equipo: ReferenciaBackline, x: number, y: number): Elemento {
  const elemento = elementoNuevo(equipo.tipo, x, y);
  elemento.etiqueta = equipo.nombre;
  elemento.referencia = claveBackline(rider, equipo);
  if (equipo.medidas) [elemento.ancho, elemento.fondo, elemento.alto] = equipo.medidas;
  if (equipo.casco) {
    const [diametro, profundidad] = equipo.casco;
    if (equipo.tipo === "bombo") [elemento.ancho, elemento.fondo, elemento.alto] = [diametro, profundidad, diametro];
    else {
      elemento.ancho = elemento.fondo = Math.max(diametro, equipo.alturaSoporte ? 0.46 : diametro);
      if (equipo.tipo === "platillo") elemento.fondo += 0.15;
      elemento.alto = Math.max(0.03, profundidad);
    }
  }
  if (equipo.alturaSoporte !== undefined) elemento.alturaSoporte = equipo.alturaSoporte;
  return elemento;
}

const nombresRiderEnIngles: Record<string, string> = {
  "Yamaha Live Custom Oak · 5 piezas": "Yamaha Live Custom Oak · 5-piece kit",
  "Bombo de batería 22″": "22″ kick drum",
  "Redoblante 14″": "14″ snare drum",
  "Redoblante 14″ de respaldo": "Spare 14″ snare drum",
  "Soporte para platillo": "Cymbal stand",
  "Soporte para redoblante": "Snare stand",
  "Tom holder para rack tom": "Rack tom mount",
  "Pata para floor tom": "Floor tom leg",
  "Soporte de hi-hat con clutch": "Hi-hat stand with clutch",
  "Pedal DW para bombo": "DW kick pedal",
  "Silla de batería DW 5000": "DW 5000 drum throne",
  "Alfombra antideslizante de 2 × 2 m": "2 × 2 m non-slip drum rug",
  "Cabezote Ampeg SVT-4 PRO": "Ampeg SVT-4 PRO bass head",
  "Cabina Ampeg 8×10": "Ampeg 8×10 cabinet",
  "Soporte doble en X para teclado": "Double-X keyboard stand",
  "Mesa de percusión LP": "LP percussion table",
  "Set de toys": "Hand percussion set",
  "Soporte de platillo con jirafa": "Boom cymbal stand",
  "Congas LP Classic con parche sintético": "LP Classic congas with synthetic heads",
  "Timbales LP Tito Puente": "LP Tito Puente timbales",
  "Batería DW Design Series": "DW Design Series drum kit",
  "Bombo DW Design 22 × 18″": "DW Design 22 × 18″ kick drum",
  "Redoblante DW Design 14 × 5,5″": "DW Design 14 × 5.5″ snare drum",
  "Timbal hi LP": "LP high timbale",
  "Soporte boom para platillos": "Boom cymbal stand",
  "Alfombra negra de batería": "Black drum rug",
  "Set de platillos Sabian B8": "Sabian B8 cymbal set",
  "Congas LP Classic 11¾″ y 12½″": "LP Classic 11¾″ and 12½″ congas",
  "Soporte para congas LP290B": "LP290B conga stand",
  "Amplificador Fender Hot Rod DeVille": "Fender Hot Rod DeVille guitar amplifier",
  "Percusión folclórica": "Folk percussion",
  "Banda completa con batería": "Full band with drum kit",
  "Percusión tropical de pie": "Standing tropical percussion",
  "Banda con batería y congas": "Band with drums and congas",
  "Banda con percusión ampliada": "Band with extended percussion",
  "Orquesta tropical": "Tropical orchestra",
  "Par de congas LP Giovanni Hidalgo con base de árbol": "Pair of LP Giovanni Hidalgo congas with tree stand",
  "Djembe con base": "Djembe with stand",
  "Bongó con base": "Bongos with stand",
  "Mesa de percusión con toys": "Percussion table with hand percussion",
  "Cortinilla con base": "Bar chimes with stand",
  "Timbales LP Tito Puente con campanas": "LP Tito Puente timbales with cowbells",
  "Tom de aire 10″": "10″ rack tom",
  "Tom de aire 12″": "12″ rack tom",
  "Stand para toms de aire": "Rack tom stand",
  "Bombo 22″": "22″ bass drum",
  "Cabezote Ampeg": "Ampeg bass head",
  "Cabina Ampeg 4×10": "Ampeg 4×10 cabinet",
  "Amplificador Fender DeVille": "Fender DeVille guitar amplifier",
  "Base doble para teclado": "Two-tier keyboard stand",
  "Congas LP Classic, Galaxy o Giovanni 11¾″ y 12½″": "LP Classic, Galaxy or Giovanni 11¾″ and 12½″ congas",
  "Stand LP de ruedas o poteras": "LP conga stand with wheels or basket stands",
  "Mesa de percusión LP, LP Aspire o similar": "LP, LP Aspire or similar percussion table",
  "Silla de batería tipo moto ajustable": "Adjustable motorcycle-style drum throne",
  "Bongó LP Generation II, Galaxy o similar": "LP Generation II, Galaxy or similar bongos",
  "Timbales LP Giovanni Prestige 15″ y 16″": "LP Giovanni Prestige 15″ and 16″ timbales",
  "Stand de platillo boom o normal": "Boom or straight cymbal stand",
  "Crash/ride 18″ Sabian AA, AAX o HHX, Zildjian K o Avedis, o similar": "18″ crash/ride, Sabian AA, AAX or HHX, Zildjian K or Avedis, or similar",
  "Bombo 18″": "18″ bass drum",
  "Alfombra para el bombo": "Bass drum rug",
  "Yamaha MONTAGE 8, Nord Stage o Nord Piano": "Yamaha MONTAGE 8, Nord Stage or Nord Piano",
  "Cabezote de bajo Ampeg, Fender, Aguilar o Hartke": "Ampeg, Fender, Aguilar or Hartke bass head",
  "Cabina de bajo 8×10": "8×10 bass cabinet"
};

export function nombreRiderEnIngles(nombre: string): string | undefined {
  return Object.hasOwn(nombresRiderEnIngles, nombre) ? nombresRiderEnIngles[nombre] : undefined;
}

export function inventarioRider(plano: Plano) {
  const rider = plano.rider;
  if (!rider) return undefined;
  const lista = listasBackline[rider];
  const colocados = new Map<string, number>();
  for (const elemento of plano.elementos) {
    const equipo = lista.equipos.find(item => !item.reserva && item.tipo === elemento.tipo && (
      elemento.referencia ? elemento.referencia === claveBackline(rider, item) : elemento.etiqueta === item.nombre));
    if (!equipo) continue;
    const anexos = elemento.referencia ? equipo.incluye ?? [] : [];
    for (const [nombre, cantidad] of [[equipo.nombre, 1] as const, ...anexos]) {
      colocados.set(nombre, (colocados.get(nombre) ?? 0) + cantidad);
    }
  }
  return {
    nombre: lista.nombre,
    equipos: lista.equipos.map(equipo => ({
      nombre: equipo.nombre, colocados: colocados.get(equipo.nombre) ?? 0,
      rider: equipo.reserva ? 0 : equipo.cantidad, reserva: equipo.reserva ? equipo.cantidad : 0,
    })),
  };
}
