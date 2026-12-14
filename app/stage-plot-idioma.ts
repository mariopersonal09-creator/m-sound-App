import { etiquetaElemento, gruposEquipo, musicoVisible, nombreReferencia, tipos, type Elemento, type Tipo, type TipoSalida } from "./stage-plot-modelo.ts";
import { conParal } from "./stage-plot-marcas.ts";

/** Idioma del documento que se exporta o imprime. La pantalla de trabajo siempre está en español. */
export type Idioma = "es" | "en";

let actual: Idioma = "es";
export const idiomaActual = () => actual;
export function usarIdioma(idioma: Idioma) { actual = idioma; }

const es = {
  montaje: "Montaje", fecha: "Fecha", revision: "Versión", contacto: "Contacto", leyenda: "Leyenda de equipos", escalaHoja: "Escala", ajustada: "Ajustada", lamina: "Lámina",
  patch: "Patch de cableado", cajaEscenario: "Caja de escenario", puerto: "Puerto", longitudCable: "Longitud (m)", margenCable: "Margen por cable",
  colocado:"Colocado", paraMontar:"Para montar", respaldo:"Respaldo", autor:"Autor", licencia:"Licencia", rider:"Rider",
  retardos:"Retardos de altavoces", referencia:"Referencia", grupo:"Grupo", temperatura:"Temperatura", margen:"Margen",
  distancia:"Distancia (m)", retardo:"Retardo (ms)", energia:"Energía por circuito", circuito:"Circuito", consumo:"Consumo (W)", corriente:"Corriente (A)", usoBreaker:"Uso del breaker", equipos:"Equipos", sinCircuito:"Sin circuito", cargaAlta:"Sobre el 80 %", cargaExcedida:"Supera el breaker", avisoEnergia:"Estimación con los consumos escritos a mano. No reemplaza la revisión de un electricista.", avisoRetardo:"Estimación geométrica entre cajas. Verifica el ajuste con medición acústica en el sitio.",
  fondo: "FONDO",
  frente: "FRENTE · PÚBLICO",
  izquierda: "IZQ.",
  derecha: "DER.",
  tarima: "Tarima",
  alturaZ: "Z · Altura sobre la tarima",
  sobreTarima: "sobre tarima",
  sobrePiso: "sobre el piso",
  sinTarima: "sin tarima",
  lugar: "Lugar",
  riderTecnico: "Rider técnico",
  vistaPublico: "Vista 3D desde el público",
  vistaTresCuartos: "Vista 3D en diagonal (3/4)",
  sinSalidas: "El plano no tiene mezclas de monitor ni salidas definidas. Agrégalas en «Salidas» antes de enviar el rider.",
  tituloPlano: "Plano de escenario",
  planoEnPlanta: "Plano de escenario en planta",
  planoDeFrente: "Plano de escenario visto de frente",
  capasVisibles: "Capas visibles",
  ninguna: "Ninguna",
  creditosFotos: "Créditos fotográficos",
  creditosFotosPie: "Créditos fotográficos · Wikimedia Commons · Fotos de referencia",
  inventario: "Instrumentos y equipos en el escenario",
  canales: "Lista de canales",
  pagina: "Página",
  canal: "Canal",
  senal: "Señal",
  elemento: "Elemento",
  microfono: "Micrófono",
  notas: "Notas",
  canalesRepetidos: "Canales repetidos",
  salidas: "Salidas y mezclas de monitor",
  mezcla: "Mezcla",
  nombre: "Nombre",
  tipo: "Tipo",
  equipo: "Equipo",
  destino: "Destino",
  equipoYDestino: "Equipo y destino",
  notasMontaje: "Notas de montaje",
  sinSenal: "sin señal",
  principal: "Mezcla principal",
  cuna: "Cuña",
  inear: "In-ear",
  sidefill: "Sidefill",
  otro: "Otro",
  areaDesde: "Área recortada desde",
  inventarioCompleto: "Inventario del montaje completo",
  canalesCompleto: "Canales del montaje completo",
  capasOcultas: "Todas las capas de equipos están ocultas",
} as const;

const en: Record<keyof typeof es, string> = {
  montaje: "Production", fecha: "Date", revision: "Revision", contacto: "Contact", leyenda: "Equipment key", escalaHoja: "Scale", ajustada: "Fit", lamina: "Sheet",
  patch: "Cable patch", cajaEscenario: "Stage box", puerto: "Port", longitudCable: "Length (m)", margenCable: "Allowance per cable",
  energia:"Power by circuit", circuito:"Circuit", consumo:"Load (W)", corriente:"Current (A)", usoBreaker:"Breaker use", equipos:"Devices", sinCircuito:"No circuit", cargaAlta:"Above 80%", cargaExcedida:"Exceeds breaker", avisoEnergia:"Estimate from hand-entered loads. It does not replace an electrician's review.",
  colocado:"Placed", paraMontar:"Required", respaldo:"Spare", autor:"Author", licencia:"License", rider:"Technical rider",
  retardos:"Loudspeaker delays", referencia:"Reference", grupo:"Group", temperatura:"Temperature", margen:"Offset",
  distancia:"Distance (m)", retardo:"Delay (ms)", avisoRetardo:"Geometric estimate between loudspeakers. Verify alignment by acoustic measurement on site.",
  fondo: "UPSTAGE",
  frente: "FRONT · AUDIENCE",
  izquierda: "AUDIENCE LEFT",
  derecha: "AUDIENCE RIGHT",
  tarima: "Stage deck",
  alturaZ: "Z · Height above stage deck",
  sobreTarima: "above stage deck",
  sobrePiso: "above the floor",
  sinTarima: "no stage deck",
  lugar: "Venue",
  riderTecnico: "Technical rider",
  vistaPublico: "3D view from the audience",
  vistaTresCuartos: "3D view, three-quarter angle",
  sinSalidas: "This plot has no monitor mixes or outputs yet. Add them under Outputs before sending the rider.",
  tituloPlano: "Stage plot",
  planoEnPlanta: "Stage plot, plan view",
  planoDeFrente: "Stage plot, front view",
  capasVisibles: "Visible layers",
  ninguna: "None",
  creditosFotos: "Photo credits",
  creditosFotosPie: "Photo credits · Wikimedia Commons · Reference photos",
  inventario: "Instruments and equipment on stage",
  canales: "Input list",
  pagina: "Page",
  canal: "Ch",
  senal: "Source",
  elemento: "Item",
  microfono: "Mic",
  notas: "Notes",
  canalesRepetidos: "Duplicate channels",
  salidas: "Outputs and monitor mixes",
  mezcla: "Mix",
  nombre: "Name",
  tipo: "Type",
  equipo: "Device",
  destino: "Destination",
  equipoYDestino: "Device and destination",
  notasMontaje: "Stage notes",
  sinSenal: "no source",
  principal: "Main mix",
  cuna: "Wedge",
  inear: "In-ear",
  sidefill: "Sidefill",
  otro: "Other",
  areaDesde: "Cropped area from",
  inventarioCompleto: "Inventory of the whole setup",
  canalesCompleto: "Input list of the whole setup",
  capasOcultas: "All equipment layers are hidden",
};

export type ClaveTexto = keyof typeof es;

/** Texto del documento en el idioma elegido. */
export const doc = (clave: ClaveTexto): string => (actual === "en" ? en[clave] : es[clave]);
/** Texto de la pantalla de trabajo, siempre en español. */
export const pantalla = (clave: ClaveTexto): string => es[clave];
/** Texto de la pantalla o del documento según donde se dibuje. */
export const texto = (clave: ClaveTexto, enDocumento: boolean): string => (enDocumento ? doc(clave) : pantalla(clave));

export function tipoDeSalida(tipo: TipoSalida, enDocumento = true): string {
  return texto(tipo, enDocumento);
}

/** Nombres en inglés de cada tipo de equipo. El tipo `Record<Tipo, string>` obliga a traducir los tipos nuevos. */
export const tiposEnIngles: Record<Tipo, string> = {
  voz: "Vocal microphone with stand", bateria: "Drum kit", guitarra: "Guitar", bajo: "Bass", teclado: "Keyboard", percusion: "Percussion",
  bateriaCompacta: "Compact electronic drum kit", bateriaMalla: "Mesh electronic drum kit", pad: "Percussion multipad", congas: "Congas",
  congasTres: "Three-conga set", timbales: "Timbales", bongo: "Bongos", campana: "Percussion bell", cajaVallenata: "Caja vallenata",
  acordeon: "Accordion", guacharaca: "Guacharaca", trompeta: "Trumpet", trombon: "Trombone", saxofon: "Saxophone", monitor: "Monitor wedge",
  saxofonista: "Saxophonist",
  pa: "PA speaker", di: "DI box", caja: "Stage box", inEar: "In-ear system", energia: "Power point", otro: "Other item", sub: "Subwoofer",
  tarima: "Auxiliary riser", led: "LED screen", truss: "Truss", micInstrumento: "Instrument microphone with boom",
  micJirafaCorta: "Microphone with short boom", micAereo: "Overhead microphone", micPinza: "Clip-on microphone",
  micInalambrico: "Wireless handheld microphone", luz: "Light fixture", parLed: "LED PAR", beam: "Moving head Beam", wash: "Moving head Wash",
  blinder: "Four-lamp blinder", barraLed: "LED bar", bombo: "Kick drum", bomboAlto: "Kick drum with high stand", tom: "Rack tom",
  tomPiso: "Floor tom", redoblante: "Snare drum", redoblanteAlto: "Snare drum with high stand", timbalSolo: "Single timbale",
  platillo: "Cymbal", hiHat: "Hi-hat", cajon: "Cajón", tamborAlegre: "Tambor alegre", toys: "Small percussion / toys",
  cabezoteBajo: "Bass amp head", gabineteBajo: "Bass cabinet", ampliGuitarra: "Guitar amplifier", basePlatillo: "Cymbal stand",
  baseRedoblante: "Snare stand", soporteTom: "Rack tom mount", pataTom: "Floor tom leg", baseHiHat: "Hi-hat stand", pedalBombo: "Kick pedal",
  sillaBateria: "Drum throne", alfombra: "Drum rug", pedalSustain: "Sustain pedal", baseTeclado: "Keyboard stand", baseGuitarra: "Guitar stand",
  mesaPercusion: "Percussion table", atril: "Music stand", baseCongas: "Conga stand",
};

export const gruposEnIngles: Record<keyof typeof gruposEquipo, string> = {
  backline: "Instruments", microfonia: "Microphones", iluminacion: "Lighting", audio: "Audio and monitoring", montaje: "Staging and video",
};

const nombreEnIngles = new Map<string, string>([
  ...(Object.keys(tipos) as Tipo[]).map(tipo => [tipos[tipo].nombre, tiposEnIngles[tipo]] as const),
  ...(Object.keys(gruposEquipo) as (keyof typeof gruposEquipo)[]).map(grupo => [gruposEquipo[grupo], gruposEnIngles[grupo]] as const),
]);

/** Traduce el nombre de un tipo o de una categoría del catálogo. Lo demás (marcas, modelos, nombres escritos a mano) queda igual. */
export function traducirNombre(nombre: string, enDocumento = true): string {
  return enDocumento && actual === "en" ? nombreEnIngles.get(nombre) ?? nombre : nombre;
}

/** Nombre del elemento para el documento. Si todavía tiene el nombre por defecto del catálogo, sale en el idioma elegido. */
export function etiquetaDocumento(elemento: Elemento, modeloPrimero = false, mostrarMusicos = true): string {
  const nombre = etiquetaElemento(elemento, modeloPrimero);
  const rotulo = traducirNombre(nombre) + (elemento.tipo === "saxofonista" ? " · " + (elemento.saxo ?? "alto") : "");
  if (musicoVisible(elemento, mostrarMusicos)) return rotulo + (actual === "en" ? " · with musician" : " · con músico");
  if (elemento.tipo === "saxofonista") return rotulo;
  return conParal(traducirNombre(nombre), elemento, actual);
}

/** El nombre de uso precede al modelo aunque la etiqueta sea el modelo mismo. */
export function nombreEnListaDeCanales(elemento: Elemento, idioma: Idioma): string {
  const modelo = nombreReferencia(elemento).trim();
  const etiqueta = elemento.etiqueta.trim();
  const principal = etiqueta && etiqueta !== modelo ? etiqueta : tipos[elemento.tipo].nombre;
  const nombre = idioma === "en" ? nombreEnIngles.get(principal) ?? principal : principal;
  return conParal(modelo && modelo !== principal && modelo !== nombre ? `${nombre} · ${modelo}` : nombre, elemento, idioma);
}
