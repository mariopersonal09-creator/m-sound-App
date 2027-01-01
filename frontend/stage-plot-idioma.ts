import { etiquetaElemento, gruposEquipo, NOMBRE_MODULO_LED, nombreReferencia, pies, tipos, type Elemento, type Pie, type Tipo, type TipoSalida, type ModoSalida } from "./stage-plot-modelo.ts";
import { conParal } from "./stage-plot-marcas.ts";

/** Idioma del documento que se exporta o imprime. La pantalla de trabajo siempre está en español. */
export type Idioma = "es" | "en";

let actual: Idioma = "es";
export const idiomaActual = () => actual;
export function usarIdioma(idioma: Idioma) { actual = idioma; }

const es = {
  montaje: "Montaje", fecha: "Fecha", revision: "Versión", contacto: "Contacto", leyenda: "Leyenda de equipos", escalaHoja: "Escala", ajustada: "Ajustada", lamina: "Lámina",
  patch: "Patch de cableado", cajaEscenario: "Caja de escenario", puerto: "Puerto", longitudCable: "Longitud (m)", margenCable: "Margen por cable",
  unidades:"Unidades", instrumento:"Instrumento", microfonoODi:"Micrófono o caja directa", respaldo:"Respaldo", autor:"Autor", licencia:"Licencia", rider:"Rider", canalVacio:"Vacío", porDefinir:"Por definir",
  retardos:"Retardos de altavoces", referencia:"Referencia", grupo:"Grupo", temperatura:"Temperatura", margen:"Margen",
  distancia:"Distancia (m)", retardo:"Retardo (ms)", energia:"Energía por circuito", circuito:"Circuito", consumo:"Consumo (W)", corriente:"Corriente (A)", usoBreaker:"Uso del breaker", equipos:"Equipos", sinCircuito:"Sin circuito", cargaAlta:"Sobre el 80 %", cargaExcedida:"Supera el breaker", avisoEnergia:"Estimación con los consumos escritos a mano. No reemplaza la revisión de un electricista.", avisoRetardo:"Estimación geométrica entre cajas. Verifica el ajuste con medición acústica en el sitio.",
  tarimaRedondeada:"esquinas redondeadas", tarimaOvalada:"ovalada", tarimaRombo:"rombo", tarimaOctagonal:"octagonal", tarimaAvance:"avance",
  publico:"público", lados:"lados", ladoIzquierdo:"izquierda", ladoDerecho:"derecha", atras:"atrás", adelante:"adelante", publicoFrontal:"frontal", publicoLateral:"lateral", publicoAlrededor:"alrededor (360°)", publicoEsquina:"de frente y a la", publicoTresLados:"por tres lados", publicoDosCostados:"a ambos costados", dePie:"de pie", sentado:"sentado", mesas:"en mesas", pasillo:"pasillo", preferencial:"preferencial", personas:"personas", hasta:"hasta", fueraDeCuadro:"sigue fuera del cuadro", escucha:"Escucha", distanciaEscucha:"Distancia a la escucha (m)",
  avisoEscucha:"Estimación geométrica para ese punto de escucha, sin sumar latencias electrónicas. Verifica el ajuste con medición acústica en el sitio.",
  fondo: "FONDO",
  frente: "FRENTE · PÚBLICO",
  frenteSolo: "FRENTE",
  izquierda: "IZQ.",
  derecha: "DER.",
  tarima: "Tarima",
  alturaZ: "Z · Altura sobre la tarima",
  sobreTarima: "sobre tarima",
  comparacionOpciones: "Comparación de opciones", opcion: "Opción", numeroRevision: "Revisión", sinVersion: "Sin guardar como versión", versionBorrador: "Borrador", versionEnviada: "Enviada", versionAprobada: "Aprobada",
  camaraPublico: "Vista del público", camaraLateral: "Vista lateral", camaraDetalle: "Detalle",
  avisoPresentacion: "Imagen ilustrativa del montaje. Las medidas y conexiones van en los planos técnicos.",
  tituloPlano: "Plano de escenario",
  planoEnPlanta: "Plano de escenario en planta", plantaAudio: "Planta de escenario · audio", plantaLuces: "Planta de escenario · luces", plantaEfectos: "Planta de escenario · efectos especiales", plantaControl: "Planta de escenario · control y cámaras", fueraDelDibujo: "Fuera del dibujo", sinRotulo: "Sin rótulo", filaFrente: "al frente", filaCentro: "al centro", filaFondo: "al fondo", orientacionHoja: "Arriba: fondo · Abajo: público", plantaMusicos: "Planta · músicos e instrumentos", plantaEntradas: "Planta · micrófonos y cajas directas", plantaMonitores: "Planta · monitores, PA y montaje", delanteDeTarima: "delante de la tarima",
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
  pie: "Pie", fantasma: "48 V", si: "Sí",
  notas: "Notas",
  canalesRepetidos: "Canales repetidos",
  salidas: "Salidas y mezclas de monitor", canalesPorMezcla: "Qué lleva cada mezcla", canalesDeMezcla: "Canales",
  horarios: "Horarios", repertorio: "Repertorio", hospitalidad: "Hospitalidad",
  mezcla: "Mezcla", salidaConsola: "Salida de consola",
  nombre: "Nombre",
  tipo: "Tipo",
  equipo: "Equipo",
  destino: "Destino",
  equipoYDestino: "Equipo y destino",
  notasMontaje: "Notas de montaje",
  sinSenal: "sin señal",
  cuna: "Cuña",
  estereo: "estéreo", mono: "mono",
  inear: "In-ear",
  sidefill: "Sidefill",
  drumfill: "Drum fill", principal: "PA principal", subs: "Subgraves", frontfill: "Front fill", outfill: "Out fill", delay: "Delay",
  sistemaPA: "Sistema de PA", rolPA: "Rol", detallePA: "Modelo o arreglo",
  esquemaPACorto: "PA: esquema, no predicción acústica ni plano de rigging",
  avisoEsquemaPA: "Sistema de PA: esquema de ubicación, no es una predicción acústica ni un plano de rigging. Ángulos, cargas y puntos de colgado según el manual del fabricante.",
  otro: "Otro",
  areaDesde: "Área recortada desde",
  inventarioCompleto: "Inventario del montaje completo",
  canalesCompleto: "Canales del montaje completo",
  capasOcultas: "Todas las capas de equipos están ocultas",
  choque: "CHOQUE",
  baseZ: "Z: base del equipo desde la tarima",
  posicionReal: "● Posición real del equipo, cuando su símbolo se separa para verlo",
} as const;

const en: Record<keyof typeof es, string> = {
  montaje: "Production", fecha: "Date", revision: "Revision", contacto: "Contact", leyenda: "Equipment key", escalaHoja: "Scale", ajustada: "Fit", lamina: "Sheet",
  patch: "Cable patch", cajaEscenario: "Stage box", puerto: "Port", longitudCable: "Length (m)", margenCable: "Allowance per cable",
  energia:"Power by circuit", circuito:"Circuit", consumo:"Load (W)", corriente:"Current (A)", usoBreaker:"Breaker use", equipos:"Devices", sinCircuito:"No circuit", cargaAlta:"Above 80%", cargaExcedida:"Exceeds breaker", avisoEnergia:"Estimate from hand-entered loads. It does not replace an electrician's review.",
  unidades:"Units", instrumento:"Instrument", microfonoODi:"Microphone or DI", respaldo:"Spare", autor:"Author", licencia:"License", rider:"Technical rider", canalVacio:"Empty", porDefinir:"To be defined",
  retardos:"Loudspeaker delays", referencia:"Reference", grupo:"Group", temperatura:"Temperature", margen:"Offset",
  distancia:"Distance (m)", retardo:"Delay (ms)", avisoRetardo:"Geometric estimate between loudspeakers. Verify alignment by acoustic measurement on site.",
  tarimaRedondeada:"rounded corners", tarimaOvalada:"oval", tarimaRombo:"diamond", tarimaOctagonal:"octagonal", tarimaAvance:"thrust",
  publico:"audience", lados:"sides", ladoIzquierdo:"audience left", ladoDerecho:"audience right", atras:"upstage", adelante:"front", publicoFrontal:"front", publicoLateral:"side", publicoAlrededor:"in the round (360°)", publicoEsquina:"front and", publicoTresLados:"on three sides", publicoDosCostados:"on both sides", dePie:"standing", sentado:"seated", mesas:"at tables", pasillo:"aisle", preferencial:"VIP area", personas:"people", hasta:"up to", fueraDeCuadro:"continues off frame", escucha:"Listener", distanciaEscucha:"Distance to listener (m)",
  avisoEscucha:"Geometric estimate for that listening point, electronic latency not included. Verify alignment by acoustic measurement on site.",
  fondo: "UPSTAGE",
  frente: "FRONT · AUDIENCE",
  frenteSolo: "FRONT",
  izquierda: "AUDIENCE LEFT",
  derecha: "AUDIENCE RIGHT",
  tarima: "Stage deck",
  alturaZ: "Z · Height above stage deck",
  sobreTarima: "above stage deck",
  comparacionOpciones: "Option comparison", opcion: "Option", numeroRevision: "Revision", sinVersion: "Not saved as a version", versionBorrador: "Draft", versionEnviada: "Sent", versionAprobada: "Approved",
  camaraPublico: "Audience view", camaraLateral: "Side view", camaraDetalle: "Detail",
  avisoPresentacion: "Illustrative image of the setup. Dimensions and connections are in the technical drawings.",
  tituloPlano: "Stage plot",
  planoEnPlanta: "Stage plot, plan view", plantaAudio: "Stage floor plan · audio", plantaLuces: "Stage floor plan · lighting", plantaEfectos: "Stage floor plan · special effects", plantaControl: "Stage floor plan · FOH and cameras", fueraDelDibujo: "Not drawn", sinRotulo: "Not labelled", filaFrente: "downstage", filaCentro: "center", filaFondo: "upstage", orientacionHoja: "Top: upstage · Bottom: audience", plantaMusicos: "Floor plan · musicians and instruments", plantaEntradas: "Floor plan · microphones and DI boxes", plantaMonitores: "Floor plan · monitors, PA and setup", delanteDeTarima: "in front of the stage",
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
  pie: "Stand", fantasma: "48V", si: "Yes",
  notas: "Notes",
  canalesRepetidos: "Duplicate channels",
  salidas: "Outputs and monitor mixes", canalesPorMezcla: "What goes in each mix", canalesDeMezcla: "Channels",
  horarios: "Schedule", repertorio: "Set list", hospitalidad: "Hospitality",
  mezcla: "Mix", salidaConsola: "Console output",
  nombre: "Name",
  tipo: "Type",
  equipo: "Device",
  destino: "Destination",
  equipoYDestino: "Device and destination",
  notasMontaje: "Stage notes",
  sinSenal: "no source",
  cuna: "Wedge",
  estereo: "stereo", mono: "mono",
  inear: "In-ear",
  sidefill: "Sidefill",
  drumfill: "Drum fill", principal: "Main PA", subs: "Subwoofers", frontfill: "Front fill", outfill: "Out fill", delay: "Delay",
  sistemaPA: "PA system", rolPA: "Role", detallePA: "Model or array",
  esquemaPACorto: "PA: sketch only, not an acoustic prediction or rigging plan",
  avisoEsquemaPA: "PA system: placement sketch only, not an acoustic prediction or a rigging plan. Angles, loads and pick points per the manufacturer's manual.",
  otro: "Other",
  areaDesde: "Cropped area from",
  inventarioCompleto: "Inventory of the whole setup",
  canalesCompleto: "Input list of the whole setup",
  capasOcultas: "All equipment layers are hidden",
  choque: "OVERLAP",
  baseZ: "Z: base of the item from the deck",
  posicionReal: "● Actual position, where a symbol is set apart to keep it visible",
};

export type ClaveTexto = keyof typeof es;

/** Texto del documento en el idioma elegido. */
export const doc = (clave: ClaveTexto): string => (actual === "en" ? en[clave] : es[clave]);
/** Texto de la pantalla de trabajo, siempre en español. */
export const pantalla = (clave: ClaveTexto): string => es[clave];
/** Texto de la pantalla o del documento según donde se dibuje. */
export const texto = (clave: ClaveTexto, enDocumento: boolean): string => (enDocumento ? doc(clave) : pantalla(clave));

/** «In-ear · estéreo»; sin modo dicho, solo el tipo. */
export function tipoDeSalida(tipo: TipoSalida, enDocumento = true, modo?: ModoSalida): string {
  return texto(tipo, enDocumento) + (modo ? " · " + texto(modo, enDocumento) : "");
}

/** Nombres en inglés de cada tipo de equipo. El tipo `Record<Tipo, string>` obliga a traducir los tipos nuevos. */
export const tiposEnIngles: Record<Tipo, string> = {
  voz: "Vocal microphone with stand", bateria: "Drum kit", guitarra: "Guitar", bajo: "Bass", vihuela: "Vihuela", requinto: "Requinto", banjo: "Banjo", pianoCola: "Grand piano", teclado: "Keyboard", percusion: "Percussion",
  bateriaCompacta: "Compact electronic drum kit", bateriaMalla: "Mesh electronic drum kit", pad: "Percussion multipad", congas: "Congas",
  congasTres: "Three-conga set", timbales: "Timbales", bongo: "Bongos", campana: "Percussion bell", cajaVallenata: "Caja vallenata",
  acordeon: "Accordion", guacharaca: "Guacharaca", trompeta: "Trumpet", trombon: "Trombone", bombardino: "Euphonium", saxofon: "Saxophone", monitor: "Monitor wedge",
  saxofonista: "Saxophonist", violin: "Violin", viola: "Viola", violonchelo: "Cello", contrabajo: "Double bass", guitarraClasica: "Classical guitar", clarinete: "Clarinet", flauta: "Flute",
  pa: "PA speaker", lineArray: "Line array", di: "DI box", caja: "Stage box", inEar: "In-ear system", energia: "Power point", otro: "Other item", sub: "Subwoofer",
  tarima: "Auxiliary riser", led: "LED screen", truss: "Truss", escalera: "Stage stairs", rampa: "Ramp", baranda: "Guard rail", vallaPublico: "Crowd barrier", vallaPeatonal: "Pedestrian barrier",
  criojet: "CO2 jet", lanzallamas: "Flame projector", chispas: "Cold spark machine", venturi: "Confetti blower", canonConfeti: "Confetti cannon", pirotecnia: "Pyrotechnics", cilindroCO2: "CO2 cylinder",
  casaConsolas: "Front-of-house tent", carpa: "Canopy tent", carpaCerrada: "Enclosed tent", camaraVideo: "Video camera", switcher: "Video switcher", techoDosAguas: "Gable stage roof", techoArco: "Arched stage roof", techoInclinado: "Sloped stage roof",
  torreSonido: "Line array tower", torreLuces: "Lighting lift stand", arcoEntrada: "Entrance arch", marcoPantalla: "Screen frame", micInstrumento: "Instrument microphone with boom",
  micJirafaCorta: "Microphone with short boom", micAereo: "Overhead microphone", micPinza: "Clip-on microphone",
  micInalambrico: "Wireless handheld microphone", luz: "Light fixture", parLed: "LED PAR", beam: "Moving head Beam", wash: "Moving head Wash",
  blinder: "Four-lamp blinder", barraLed: "LED bar", leko: "Ellipsoidal spot", seguidor: "Followspot", maquinaHumo: "Smoke machine", consolaLuces: "Lighting console", bombo: "Kick drum", bomboAlto: "Kick drum with high stand", tom: "Rack tom",
  tomPiso: "Floor tom", redoblante: "Snare drum", redoblanteAlto: "Snare drum with high stand", timbalSolo: "Single timbale",
  platillo: "Cymbal", hiHat: "Hi-hat", cajon: "Cajón", tamborAlegre: "Tambor alegre", djembe: "Djembe with stand", cortinilla: "Bar chimes with stand", toys: "Small percussion / toys",
  cabezoteBajo: "Bass amp head", gabineteBajo: "Bass cabinet", ampliGuitarra: "Guitar amplifier", basePlatillo: "Cymbal stand",
  baseRedoblante: "Snare stand", soporteTom: "Rack tom mount", pataTom: "Floor tom leg", baseHiHat: "Hi-hat stand", pedalBombo: "Kick pedal",
  sillaBateria: "Drum throne", alfombra: "Drum rug", pistaBaile: "Dance floor", pedalSustain: "Sustain pedal", baseTeclado: "Keyboard stand", baseGuitarra: "Guitar stand",
  mesaPercusion: "Percussion table", atril: "Music stand", baseCongas: "Conga stand",
};

export const gruposEnIngles: Record<keyof typeof gruposEquipo, string> = {
  backline: "Instruments", microfonia: "Microphones", iluminacion: "Lighting", efectos: "Special effects", audio: "Audio and monitoring", montaje: "Staging and video",
};

const nombreEnIngles = new Map<string, string>([
  [NOMBRE_MODULO_LED, "LED screen module"],
  ...(Object.keys(tipos) as Tipo[]).map(tipo => [tipos[tipo].nombre, tiposEnIngles[tipo]] as const),
  ...(Object.keys(gruposEquipo) as (keyof typeof gruposEquipo)[]).map(grupo => [gruposEquipo[grupo], gruposEnIngles[grupo]] as const),
]);

/** Traduce el nombre de un tipo o de una categoría del catálogo. Lo demás (marcas, modelos, nombres escritos a mano) queda igual. */
export function traducirNombre(nombre: string, enDocumento = true): string {
  return enDocumento && actual === "en" ? nombreEnIngles.get(nombre) ?? nombre : nombre;
}

/** Nombre del elemento para el documento. Si todavía tiene el nombre por defecto del catálogo, sale en el idioma elegido.
 *  No dice si lleva músico: a quien recibe el plano impreso eso no le aporta. */
export function etiquetaDocumento(elemento: Elemento, modeloPrimero = false): string {
  const nombre = etiquetaElemento(elemento, modeloPrimero);
  const rotulo = traducirNombre(nombre) + (elemento.tipo === "saxofonista" ? " · " + (elemento.saxo ?? "alto") : "");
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

const standsEn: Record<Pie, string> = { jirafa: "Boom", jirafaCorta: "Short boom", recto: "Straight", mesa: "Desk", pinza: "Clip", ninguno: "None" };
/** El pie en el idioma del documento. */
export const pieEnDocumento = (pie: Pie): string => (actual === "en" ? standsEn[pie] : pies[pie]);
