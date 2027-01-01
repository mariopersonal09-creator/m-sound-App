import { uuid } from "./huella.ts";
import { esDBR12, fichaComercial } from "./stage-plot-marcas.ts";
import { leerCamaras, type CamarasPlano } from "./stage-plot-camaras.ts";
import { leerHoja, type AjustesHoja } from "./stage-plot-hoja.ts";
import { MAX_VATIOS, type AjustesEnergia } from "./stage-plot-energia.ts";
import { MAX_MARGEN_CABLE, MAX_PUERTO, soltarPatchSinCaja, type AjustesCableado, type AsignacionPatch } from "./stage-plot-cableado.ts";
import { MAX_COTAS, MIN_COTA, cotasEnArea, longitudCota, type CotaPlanta } from "./stage-plot-cotas.ts";
import { enTarima, formasPasarela, formasTarima, MAX_PASARELA, MAX_PASARELAS, MIN_PASARELA, recortarCuerpo, rectangulosPasarelas, type FormaTarima, type Pasarela, type Punto2, type Tarima } from "./stage-plot-tarima.ts";
import { aplicarPantalla, leerPantalla, type PantallaLed } from "./stage-plot-modulos.ts";
import { ALTURA_COLGADO_INICIAL, aplicarArreglo, arregloInicial, esRolPA, leerArreglo, rolesDe, type ArregloLineal, type RolPA } from "./stage-plot-line-array.ts";

export const tipos = {
  voz: { nombre: "Micrófono de voz con base", grupo: "microfonia", sigla: "MIC", color: "#72dce2" },
  bateria: { nombre: "Batería", grupo: "backline", sigla: "BAT", color: "#f7c46b" },
  guitarra: { nombre: "Guitarra", grupo: "backline", sigla: "GTR", color: "#f7c46b" },
  bajo: { nombre: "Bajo", grupo: "backline", sigla: "BJO", color: "#f7c46b" },
  vihuela: { nombre: "Vihuela", grupo: "backline", sigla: "VIH", color: "#f7c46b" },
  requinto: { nombre: "Requinto", grupo: "backline", sigla: "RQT", color: "#f7c46b" },
  banjo: { nombre: "Banjo", grupo: "backline", sigla: "BJO", color: "#f7c46b" },
  pianoCola: { nombre: "Piano de cola", grupo: "backline", sigla: "GPN", color: "#dbbc79" },
  teclado: { nombre: "Teclado", grupo: "backline", sigla: "KEY", color: "#f7c46b" },
  percusion: { nombre: "Percusión", grupo: "backline", sigla: "PRC", color: "#f7c46b" },
  bateriaCompacta: { nombre: "Batería electrónica compacta", grupo: "backline", sigla: "E4", color: "#f7c46b" },
  bateriaMalla: { nombre: "Batería electrónica de malla", grupo: "backline", sigla: "E5", color: "#f7c46b" },
  pad: { nombre: "Multipad de percusión", grupo: "backline", sigla: "PAD", color: "#f7c46b" },
  congas: { nombre: "Congas", grupo: "backline", sigla: "CON", color: "#f7c46b" },
  congasTres: { nombre: "Juego de tres congas", grupo: "backline", sigla: "C3", color: "#f7c46b" },
  timbales: { nombre: "Timbales", grupo: "backline", sigla: "TIM", color: "#f7c46b" },
  bongo: { nombre: "Bongó", grupo: "backline", sigla: "BON", color: "#f7c46b" },
  campana: { nombre: "Campana de percusión", grupo: "backline", sigla: "CAM", color: "#f7c46b" },
  cajaVallenata: { nombre: "Caja vallenata", grupo: "backline", sigla: "CV", color: "#f7c46b" },
  acordeon: { nombre: "Acordeón", grupo: "backline", sigla: "ACD", color: "#f7c46b" },
  guacharaca: { nombre: "Guacharaca", grupo: "backline", sigla: "GCH", color: "#f7c46b" },
  trompeta: { nombre: "Trompeta", grupo: "backline", sigla: "TPT", color: "#f7c46b" },
  trombon: { nombre: "Trombón", grupo: "backline", sigla: "TBN", color: "#f7c46b" },
  bombardino: { nombre: "Bombardino", grupo: "backline", sigla: "BDN", color: "#f7c46b" },
  saxofon: { nombre: "Saxofón", grupo: "backline", sigla: "SAX", color: "#f7c46b" },
  saxofonista: { nombre: "Saxofonista", grupo: "backline", sigla: "MUS", color: "#f7c46b" },
  violin: { nombre: "Violín", grupo: "backline", sigla: "VLN", color: "#f7c46b" },
  viola: { nombre: "Viola", grupo: "backline", sigla: "VLA", color: "#f7c46b" },
  violonchelo: { nombre: "Violonchelo", grupo: "backline", sigla: "VC", color: "#f7c46b" },
  contrabajo: { nombre: "Contrabajo", grupo: "backline", sigla: "CB", color: "#f7c46b" },
  guitarraClasica: { nombre: "Guitarra clásica", grupo: "backline", sigla: "GCL", color: "#f7c46b" },
  clarinete: { nombre: "Clarinete", grupo: "backline", sigla: "CL", color: "#f7c46b" },
  flauta: { nombre: "Flauta traversa", grupo: "backline", sigla: "FL", color: "#f7c46b" },
  monitor: { nombre: "Monitor", grupo: "audio", sigla: "MON", color: "#64d1ff" },
  pa: { nombre: "Caja PA", grupo: "audio", sigla: "PA", color: "#64d1ff" },
  lineArray: { nombre: "Line array", grupo: "audio", sigla: "LA", color: "#64d1ff" },
  di: { nombre: "Caja DI", grupo: "audio", sigla: "DI", color: "#64d1ff" },
  caja: { nombre: "Caja de escenario", grupo: "audio", sigla: "I/O", color: "#64d1ff" },
  inEar: { nombre: "Sistema in-ear", grupo: "audio", sigla: "IEM", color: "#64d1ff" },
  energia: { nombre: "Punto de energía", grupo: "montaje", sigla: "AC", color: "#a3daa3" },
  otro: { nombre: "Otro elemento", grupo: "montaje", sigla: "+", color: "#a3daa3" },
  sub: { nombre: "Subgrave", grupo: "audio", sigla: "SUB", color: "#64d1ff" },
  tarima: { nombre: "Tarima auxiliar", grupo: "montaje", sigla: "TAR", color: "#a3daa3" },
  led: { nombre: "Pantalla LED", grupo: "montaje", sigla: "LED", color: "#a6a6ff" },
  truss: { nombre: "Truss", grupo: "montaje", sigla: "TRS", color: "#a3daa3" },
  escalera: { nombre: "Escalera de tarima", grupo: "montaje", sigla: "ESC", color: "#a3daa3" },
  rampa: { nombre: "Rampa", grupo: "montaje", sigla: "RMP", color: "#a3daa3" },
  baranda: { nombre: "Baranda", grupo: "montaje", sigla: "BAR", color: "#a3daa3" },
  vallaPublico: { nombre: "Valla de público", grupo: "montaje", sigla: "VAL", color: "#a3daa3" },
  vallaPeatonal: { nombre: "Valla peatonal", grupo: "montaje", sigla: "VPT", color: "#a3daa3" },
  casaConsolas: { nombre: "Casa de consolas (FOH)", grupo: "montaje", sigla: "FOH", color: "#a3daa3" },
  carpa: { nombre: "Carpa", grupo: "montaje", sigla: "CRP", color: "#a3daa3" },
  carpaCerrada: { nombre: "Carpa cerrada", grupo: "montaje", sigla: "CCL", color: "#a3daa3" },
  camaraVideo: { nombre: "Cámara de video", grupo: "montaje", sigla: "CAM", color: "#a6a6ff" },
  switcher: { nombre: "Mezclador de video (switcher)", grupo: "montaje", sigla: "SWT", color: "#a6a6ff" },
  techoDosAguas: { nombre: "Techo a dos aguas", grupo: "montaje", sigla: "T2A", color: "#a3daa3" },
  techoArco: { nombre: "Techo en arco", grupo: "montaje", sigla: "TAC", color: "#a3daa3" },
  techoInclinado: { nombre: "Techo inclinado", grupo: "montaje", sigla: "TIN", color: "#a3daa3" },
  torreSonido: { nombre: "Torre para line array", grupo: "montaje", sigla: "TPA", color: "#a3daa3" },
  torreLuces: { nombre: "Torre elevadora de luces", grupo: "montaje", sigla: "ELV", color: "#a3daa3" },
  arcoEntrada: { nombre: "Arco de entrada", grupo: "montaje", sigla: "ARC", color: "#a3daa3" },
  marcoPantalla: { nombre: "Marco para pantalla", grupo: "montaje", sigla: "MRC", color: "#a3daa3" },
  micInstrumento: { nombre: "Micrófono de instrumento con jirafa", grupo: "microfonia", sigla: "JIR", color: "#72dce2" },
  micJirafaCorta: { nombre: "Micrófono con jirafa corta", grupo: "microfonia", sigla: "MIN", color: "#72dce2" },
  micAereo: { nombre: "Micrófono aéreo", grupo: "microfonia", sigla: "OH", color: "#72dce2" },
  micPinza: { nombre: "Micrófono de pinza", grupo: "microfonia", sigla: "CLP", color: "#72dce2" },
  micInalambrico: { nombre: "Micrófono inalámbrico de mano", grupo: "microfonia", sigla: "RF", color: "#72dce2" },
  luz: { nombre: "Luminaria", grupo: "iluminacion", sigla: "LUZ", color: "#b4a6ff" },
  parLed: { nombre: "PAR LED", grupo: "iluminacion", sigla: "PAR", color: "#b4a6ff" },
  beam: { nombre: "Cabeza móvil Beam", grupo: "iluminacion", sigla: "BEM", color: "#b4a6ff" },
  wash: { nombre: "Cabeza móvil Wash", grupo: "iluminacion", sigla: "WSH", color: "#b4a6ff" },
  blinder: { nombre: "Blinder de cuatro lámparas", grupo: "iluminacion", sigla: "BLD", color: "#b4a6ff" },
  barraLed: { nombre: "Barra LED", grupo: "iluminacion", sigla: "BAR", color: "#b4a6ff" },
  leko: { nombre: "Leko (elipsoidal)", grupo: "iluminacion", sigla: "LKO", color: "#b4a6ff" },
  seguidor: { nombre: "Seguidor", grupo: "iluminacion", sigla: "SEG", color: "#b4a6ff" },
  maquinaHumo: { nombre: "Máquina de humo", grupo: "iluminacion", sigla: "HUM", color: "#b4a6ff" },
  consolaLuces: { nombre: "Consola de luces", grupo: "iluminacion", sigla: "CLU", color: "#b4a6ff" },
  criojet: { nombre: "Criojet de CO2", grupo: "efectos", sigla: "CO2", color: "#ff9d7a" },
  lanzallamas: { nombre: "Lanzallamas", grupo: "efectos", sigla: "FGO", color: "#ff9d7a" },
  chispas: { nombre: "Máquina de chispas frías", grupo: "efectos", sigla: "CHF", color: "#ff9d7a" },
  venturi: { nombre: "Venturi de papel", grupo: "efectos", sigla: "VEN", color: "#ff9d7a" },
  canonConfeti: { nombre: "Cañón de confeti", grupo: "efectos", sigla: "CNF", color: "#ff9d7a" },
  pirotecnia: { nombre: "Pirotecnia", grupo: "efectos", sigla: "PIR", color: "#ff9d7a" },
  cilindroCO2: { nombre: "Cilindro de CO2", grupo: "efectos", sigla: "GAS", color: "#ff9d7a" },
  bombo: { nombre: "Bombo", grupo: "backline", sigla: "BD", color: "#f7c46b" },
  bomboAlto: { nombre: "Bombo con base alta", grupo: "backline", sigla: "BDA", color: "#f7c46b" },
  tom: { nombre: "Rack tom", grupo: "backline", sigla: "TOM", color: "#f7c46b" },
  tomPiso: { nombre: "Floor tom", grupo: "backline", sigla: "FT", color: "#f7c46b" },
  redoblante: { nombre: "Redoblante", grupo: "backline", sigla: "SD", color: "#f7c46b" },
  redoblanteAlto: { nombre: "Redoblante con base alta", grupo: "backline", sigla: "SDA", color: "#f7c46b" },
  timbalSolo: { nombre: "Timbal individual", grupo: "backline", sigla: "TIM", color: "#f7c46b" },
  platillo: { nombre: "Platillo", grupo: "backline", sigla: "CYM", color: "#f7c46b" },
  hiHat: { nombre: "Hi-hat", grupo: "backline", sigla: "HH", color: "#f7c46b" },
  cajon: { nombre: "Cajón peruano", grupo: "backline", sigla: "CAJ", color: "#f7c46b" },
  tamborAlegre: { nombre: "Tambor alegre", grupo: "backline", sigla: "ALE", color: "#f7c46b" },
  djembe: { nombre: "Djembe con base", grupo: "backline", sigla: "DJE", color: "#f7c46b" },
  cortinilla: { nombre: "Cortinilla con base", grupo: "backline", sigla: "COR", color: "#f7c46b" },
  toys: { nombre: "Percusión menor / toys", grupo: "backline", sigla: "TOY", color: "#f7c46b" },
  cabezoteBajo: { nombre: "Cabezote de bajo", grupo: "backline", sigla: "AMP", color: "#f7c46b" },
  gabineteBajo: { nombre: "Gabinete de bajo", grupo: "backline", sigla: "CAB", color: "#f7c46b" },
  ampliGuitarra: { nombre: "Amplificador de guitarra", grupo: "backline", sigla: "AMP", color: "#f7c46b" },
  basePlatillo: { nombre: "Soporte de platillo", grupo: "montaje", sigla: "CST", color: "#a3daa3" },
  baseRedoblante: { nombre: "Soporte de redoblante", grupo: "montaje", sigla: "SST", color: "#a3daa3" },
  soporteTom: { nombre: "Soporte para rack tom", grupo: "montaje", sigla: "TH", color: "#a3daa3" },
  pataTom: { nombre: "Pata para floor tom", grupo: "montaje", sigla: "FTL", color: "#a3daa3" },
  baseHiHat: { nombre: "Soporte de hi-hat", grupo: "montaje", sigla: "HST", color: "#a3daa3" },
  pedalBombo: { nombre: "Pedal de bombo", grupo: "montaje", sigla: "KPD", color: "#a3daa3" },
  sillaBateria: { nombre: "Silla de batería", grupo: "montaje", sigla: "SIL", color: "#a3daa3" },
  alfombra: { nombre: "Alfombra de batería", grupo: "montaje", sigla: "ALF", color: "#a3daa3" },
  pistaBaile: { nombre: "Pista de baile", grupo: "montaje", sigla: "PIS", color: "#a3daa3" },
  pedalSustain: { nombre: "Pedal sustain", grupo: "montaje", sigla: "SUS", color: "#a3daa3" },
  baseTeclado: { nombre: "Soporte para teclado", grupo: "montaje", sigla: "KST", color: "#a3daa3" },
  baseGuitarra: { nombre: "Soporte para guitarra", grupo: "montaje", sigla: "GST", color: "#a3daa3" },
  mesaPercusion: { nombre: "Mesa de percusión", grupo: "montaje", sigla: "MSA", color: "#a3daa3" },
  atril: { nombre: "Atril para partituras", grupo: "montaje", sigla: "ATR", color: "#a3daa3" },
  baseCongas: { nombre: "Soporte para congas", grupo: "montaje", sigla: "CNG", color: "#a3daa3" },
} as const;

export type Tipo = keyof typeof tipos;
/** Lo que se pone en el piso y se pisa: otros equipos pueden ir encima sin que cuente como cruce. */
export const sePisa = (tipo: Tipo) => tipo === "alfombra" || tipo === "pistaBaile";
/** Carpas y techos: cubren a otros, así que se quedan en el piso y no se suben a lo que tienen debajo. */
export const esCubierta = (tipo: Tipo) => ["carpa", "carpaCerrada", "casaConsolas", "techoDosAguas", "techoArco", "techoInclinado"].includes(tipo);
export type GrupoEquipo = (typeof tipos)[Tipo]["grupo"];
export const gruposEquipo: Record<GrupoEquipo, string> = {
  backline: "Instrumentos", microfonia: "Micrófonos", iluminacion: "Iluminación", efectos: "Efectos especiales", audio: "Audio y monitoreo", montaje: "Montaje y video",
};

const dimensiones: Record<Tipo, readonly [number, number, number]> = {
  voz: [0.53, 0.55, 1.7], bateria: [2, 1.6, 1.65], guitarra: [0.85, 0.65, 1.15], bajo: [0.88, 0.68, 1.28], vihuela: [0.85, 0.65, 1.15], requinto: [0.85, 0.65, 1.15], banjo: [0.85, 0.65, 1.15],
  pianoCola: [1.49, 1.86, 1.65], teclado: [1.45, 0.58, 1.05], percusion: [0.96, 0.54, 1.15], monitor: [0.59, 0.47, 0.31], pa: [0.55, 0.50, 1.32], lineArray: [0.70, 0.45, 1.80],
  di: [0.23, 0.30, 0.09], caja: [0.46, 0.37, 0.21], energia: [0.46, 0.25, 0.13], otro: [0.74, 0.68, 0.65],
  sub: [0.78, 0.65, 0.48], tarima: [2.5, 1.8, 0.30], led: [4.25, 0.18, 1.60], truss: [4.65, 0.33, 0.33], luz: [0.32, 0.32, 0.34],
  bateriaCompacta: [1.45, 1.25, 1.27], bateriaMalla: [1.95, 1.55, 1.55], pad: [0.69, 0.52, 1.11],
  congas: [0.88, 0.48, 1.1], congasTres: [1.14, 0.86, 1.1], timbales: [1.16, 0.63, 1.43], bongo: [0.62, 0.48, 1.0],
  campana: [0.19, 0.28, 0.15], cajaVallenata: [0.36, 0.36, 0.43],
  acordeon: [0.53, 0.24, 0.41], guacharaca: [0.13, 0.12, 0.57], trompeta: [0.31, 0.34, 0.63], trombon: [0.27, 1.08, 0.40], bombardino: [0.42, 0.36, 0.72],
  saxofon: [0.31, 0.25, 0.71], inEar: [0.31, 0.31, 0.25], micInstrumento: [0.48, 0.83, 1.05],
  saxofonista: [0.62, 0.74, 1.75],
  violin: [0.24, 0.28, 0.71], viola: [0.27, 0.30, 0.80], violonchelo: [0.46, 0.46, 1.32], contrabajo: [0.69, 0.62, 1.90],
  guitarraClasica: [0.38, 0.34, 1.04], clarinete: [0.12, 0.12, 0.70], flauta: [0.12, 0.12, 0.71],
  micJirafaCorta: [0.36, 0.62, 0.57], micAereo: [0.56, 0.96, 2.05],
  micPinza: [0.10, 0.14, 0.19], micInalambrico: [0.055, 0.055, 0.25],
  parLed: [0.29, 0.31, 0.36], beam: [0.43, 0.36, 0.55], wash: [0.45, 0.36, 0.48], blinder: [0.67, 0.25, 0.41], barraLed: [0.98, 0.15, 0.13],
  leko: [0.32, 0.68, 0.56], seguidor: [0.6, 1.3, 1.7], maquinaHumo: [0.35, 0.6, 0.26], consolaLuces: [1.2, 0.7, 1.1],
  bombo: [0.60, 0.49, 0.63], bomboAlto: [0.68, 0.53, 1.16], tom: [0.31, 0.31, 0.28], tomPiso: [0.43, 0.43, 0.71],
  redoblante: [0.38, 0.38, 0.63], redoblanteAlto: [0.43, 0.43, 0.99], timbalSolo: [0.42, 0.42, 1.10],
  platillo: [0.50, 0.50, 1.30], hiHat: [0.42, 0.46, 0.93], cajon: [0.32, 0.32, 0.49], tamborAlegre: [0.33, 0.33, 0.74], djembe: [0.44, 0.44, 0.98], cortinilla: [0.64, 0.40, 1.30], toys: [0.42, 0.28, 0.17],
  cabezoteBajo: [0.50, 0.37, 0.15], gabineteBajo: [0.66, 0.41, 1.22], ampliGuitarra: [0.64, 0.28, 0.55],
  basePlatillo: [0.55, 0.52, 1.35], baseRedoblante: [0.43, 0.49, 0.61], soporteTom: [0.15, 0.22, 0.37], pataTom: [0.05, 0.15, 0.57],
  baseHiHat: [0.45, 0.45, 0.90], pedalBombo: [0.22, 0.35, 0.38], sillaBateria: [0.47, 0.47, 0.61], alfombra: [2, 2, 0.03], pistaBaile: [5, 5, 0.04],
  pedalSustain: [0.095, 0.22, 0.055], baseTeclado: [1.04, 0.56, 0.94], baseGuitarra: [0.44, 0.46, 0.64],
  mesaPercusion: [0.66, 0.49, 0.92], atril: [0.52, 0.48, 1.35], baseCongas: [0.76, 0.57, 0.86],
  escalera: [1.0, 0.9, 0.6], rampa: [1.2, 2.4, 0.3], baranda: [2.0, 0.05, 1.1], vallaPublico: [1.035, 1.25, 1.186], vallaPeatonal: [2.3, 0.45, 1.1],
  criojet: [0.232, 0.196, 0.125], lanzallamas: [0.371, 0.33, 0.305], chispas: [0.2, 0.215, 0.285], venturi: [0.6, 0.8, 1.1], canonConfeti: [0.6, 0.8, 0.86],
  pirotecnia: [0.2, 0.2, 0.3], cilindroCO2: [0.23, 0.23, 1.5],
  casaConsolas: [3, 3, 2.8], carpa: [3, 3, 3], carpaCerrada: [3, 3, 3], camaraVideo: [1.1, 1.15, 1.75], switcher: [1.2, 0.7, 1.25], techoDosAguas: [8, 6, 5], techoArco: [8, 6, 5], techoInclinado: [8, 6, 5],
  torreSonido: [1.6, 2.2, 6], torreLuces: [1.5, 1.3, 3.5], arcoEntrada: [6, 0.35, 4], marcoPantalla: [4.85, 1, 3],
};

export interface MedidasElemento {
  z: number;
  giro: number;
  ancho: number;
  fondo: number;
  alto: number;
}

/** Con qué se para el micrófono de un canal. */
export const pies = { jirafa: "Jirafa", jirafaCorta: "Jirafa corta", recto: "Recto", mesa: "De mesa", pinza: "Pinza", ninguno: "Sin pie" } as const;
export type Pie = keyof typeof pies;
export const esPie = (valor: unknown): valor is Pie => typeof valor === "string" && Object.hasOwn(pies, valor);

export interface Entrada {
  canal: number;
  senal: string;
  microfono?: string;
  /** Sin este campo vale el que trae el propio micrófono del plano, si lo dice su nombre. */
  pie?: Pie;
  /** El canal necesita 48 V. Sin este campo no se ha pedido. */
  fantasma?: boolean;
  patch?: AsignacionPatch;
}

const pieDelTipo: Partial<Record<Tipo, Pie>> = { micInstrumento: "jirafa", micJirafaCorta: "jirafaCorta", micPinza: "pinza" };
/** El pie que ya trae el equipo: «Micrófono de instrumento con jirafa». */
export const pieDelElemento = (elemento: Pick<Elemento, "tipo">): Pie | undefined => pieDelTipo[elemento.tipo];

/** Correcciones locales sobre la digitación y la pose propias del instrumento.
 * Centímetros salvo complexión (%) y correcciones de manos y dedos (mm). */
export const limitesInterpretacion = {
  posicionTraste: [1, 7], pulsacion: [0, 3], fase: [0, 100], complexion: [-18, 22], avance: [-4, 6], margen: [0, 100],
  distancia: [2, 60], lateral: [-40, 40], altura: [-30, 30],
  izquierdaX: [-35, 35], izquierdaY: [-35, 35], izquierdaZ: [-35, 35],
  derechaX: [-35, 35], derechaY: [-35, 35], derechaZ: [-35, 35],
  izquierda0: [-15, 15], izquierda1: [-15, 15], izquierda2: [-15, 15], izquierda3: [-15, 15], izquierda4: [-15, 15],
  derecha0: [-15, 15], derecha1: [-15, 15], derecha2: [-15, 15], derecha3: [-15, 15], derecha4: [-15, 15],
} as const;
export type Ajuste = keyof typeof limitesInterpretacion;
export const puntosGuitarra = ["traste12", "roseta", "puente"] as const;
export type PuntoGuitarra = typeof puntosGuitarra[number];
export const tiposReferencia = ["guitarraClasica", "violin", "trompeta", "bateria", "voz"] as const;
export type TipoReferencia = typeof tiposReferencia[number];
export const admiteEnsayo = (tipo: Tipo): tipo is TipoReferencia => tiposReferencia.some(t => t === tipo);
export type Interpretacion = Partial<Record<Ajuste, number>> & { micro?: "boca" | "pecho" | "instrumento" | PuntoGuitarra };

function leerInterpretacion(valor: unknown, campo: string, tipo: Tipo): Interpretacion {
  const dato = registro(valor, campo + ": interpretación"), salida: Interpretacion = {};
  for (const k of Object.keys(limitesInterpretacion) as Ajuste[]) {
    const [min, max] = limitesInterpretacion[k];
    if (dato[k] !== undefined) salida[k] = numero(dato[k], campo + ": " + k, min, max, true);
  }
  if ((salida.posicionTraste !== undefined || salida.pulsacion !== undefined) && tipo !== "guitarraClasica") throw new Error(campo + ": digitación exclusiva de guitarra clásica.");
  if (salida.fase !== undefined && !admiteEnsayo(tipo)) throw new Error(campo + ": instrumento sin gesto de referencia.");
  if (tipo === "guitarraClasica" && puntosGuitarra.some(p => p === dato.micro)) {
    salida.micro = dato.micro as PuntoGuitarra;
  } else if (dato.micro !== undefined) {
    if (dato.micro !== "boca" && (tipo === "voz" || (dato.micro !== "pecho" && dato.micro !== "instrumento")))
      throw new Error(campo + ": referencia de micrófono no permitida.");
    salida.micro = dato.micro;
  }
  return salida;
}

export interface Musico {
  interpretacion?: Interpretacion;
  visible?: boolean;
  postura?: "pie" | "sentado";
  estatura?: number;
  apariencia?: Apariencia;
}

/** Rasgos del músico. Lo que falta usa el valor inicial, que reproduce la figura de siempre. */
export const tonosPiel = { clara: "#e3c2a5", trigueña: "#c99c7a", media: "#b59a84", morena: "#8a5c40", oscura: "#5a3a28" } as const;
export const coloresCabello = { negro: "#1e1b1a", castaño: "#4a3428", "castaño claro": "#7a5636", rubio: "#c6a05e", canoso: "#b8b5ae", rojizo: "#86391f" } as const;
export const estilosCabello = ["corto", "rapado", "ondulado", "rizado", "rizos definidos", "afro", "trenzas", "largo", "recogido", "cola alta", "sin cabello"] as const;
export const expresiones = ["automática", "serena", "concentrada", "sonriente"] as const;
export const formasRostro = ["ovalado", "redondo", "cuadrado", "fino"] as const;
/** Rasgos del rostro. El primero de cada lista es el de siempre. */
export const narices = ["romana", "fina", "ancha", "aguileña", "respingada"] as const;
/** Pelo de la cara. Solo se dibuja en la silueta de hombre. */
export const barbas = ["sin barba", "bigote", "candado", "barba corta"] as const;
export const formasLabios = ["medios", "finos", "gruesos"] as const;
export const formasOjos = ["almendrados", "redondos", "rasgados", "caídos"] as const;
export const gorros = ["ninguno", "gorra", "sombrero vueltiao", "sombrero de ala", "boina"] as const;
export const siluetas = ["hombre", "mujer"] as const;
/** Paleta fija de zapatos. */
export const coloresZapatos = { negro: "#141516", grafito: "#26292d", café: "#5b3a24", miel: "#9a6a3a", blanco: "#e6e3dc", crema: "#efe9dc", dorado: "#c9a34a", rojo: "#8e1f24" } as const;
/** Falda: la parte de abajo toma el color del pantalón. Vestido: toda la prenda toma el color de la camisa. */
export const prendas = ["pantalón", "falda", "vestido"] as const;
/** Corte de la parte de arriba: camisa remangada por fuera, camiseta, camisa de manga larga por dentro, guayabera, chaleco sobre camisa, chaqueta abierta sobre camiseta o traje: saco abierto con camisa oscura del mismo tono. */
export const cortes = ["camisa", "camiseta", "elegante", "guayabera", "chaleco", "chaqueta", "traje", "traje y camisa blanca"] as const;
/** Saco con solapas, de camisa oscura o blanca. */
export const esTraje = (corte: string) => corte === "traje" || corte === "traje y camisa blanca";
/** Dibujo de la tela de arriba. */
export const telas = ["lisa", "rayas", "cuadros", "flores"] as const;
export type Corte = typeof cortes[number];
export type Apariencia = {
  silueta?: typeof siluetas[number];
  piel?: keyof typeof tonosPiel;
  cabello?: typeof estilosCabello[number];
  expresion?: typeof expresiones[number];
  rostro?: typeof formasRostro[number];
  nariz?: typeof narices[number];
  labios?: typeof formasLabios[number];
  ojos?: typeof formasOjos[number];
  barba?: typeof barbas[number];
  colorCabello?: keyof typeof coloresCabello;
  gorro?: typeof gorros[number];
  gafas?: boolean;
  prenda?: typeof prendas[number];
  corte?: Corte;
  tela?: typeof telas[number];
  camisa?: string;
  pantalon?: string;
  zapatos?: string;
};
export const aparienciaInicial: Required<Apariencia> = {
  expresion: "automática", rostro: "ovalado", nariz: "romana", labios: "medios", ojos: "almendrados", barba: "sin barba",
  silueta: "hombre", piel: "media", cabello: "corto", colorCabello: "castaño", gorro: "ninguno", gafas: false,
  // Tonos claros: se separan del fondo y de la tarima, que son oscuros.
  prenda: "pantalón", corte: "camisa", tela: "lisa", camisa: "#8ea3b0", pantalon: "#8d8577", zapatos: "#26292d",
};
/** Diseños listos: elegir uno llena todos los campos y después se puede cambiar cualquiera. */
type Vestuario = { nombre: string; apariencia: Apariencia };
/** Ninguno va de negro: con el fondo y la tarima oscuros, camisa y pantalón necesitan contrastar al menos 2 a 1. */
const vestuarios: Vestuario[] = [
  { nombre: "Vallenato", apariencia: { corte: "guayabera", silueta: "hombre", piel: "trigueña", cabello: "corto", colorCabello: "negro", barba: "bigote", gorro: "sombrero vueltiao", gafas: false, prenda: "pantalón", camisa: "#f2f0ea", pantalon: "#b8a98a", zapatos: "#9a6a3a" } },
  { nombre: "Jazz", apariencia: { corte: "chaleco", silueta: "hombre", piel: "oscura", cabello: "sin cabello", colorCabello: "negro", barba: "candado", labios: "gruesos", gorro: "boina", gafas: true, prenda: "pantalón", camisa: "#dcd6c8", pantalon: "#929dac", zapatos: "#5b3a24" } },
  { nombre: "Rock", apariencia: { corte: "chaqueta", silueta: "hombre", piel: "clara", cabello: "ondulado", colorCabello: "castaño", rostro: "fino", barba: "barba corta", gorro: "ninguno", gafas: false, prenda: "pantalón", camisa: "#ada189", pantalon: "#8395ad", zapatos: "#e6e3dc" } },
  { nombre: "Salsa", apariencia: { corte: "elegante", silueta: "hombre", piel: "morena", cabello: "corto", colorCabello: "negro", rostro: "redondo", gorro: "sombrero de ala", gafas: false, prenda: "pantalón", camisa: "#c0483f", pantalon: "#efe9dc", zapatos: "#efe9dc" } },
  { nombre: "Gala", apariencia: { corte: "chaleco", silueta: "hombre", piel: "media", cabello: "corto", colorCabello: "canoso", rostro: "cuadrado", gorro: "ninguno", gafas: true, prenda: "pantalón", camisa: "#f2f0ea", pantalon: "#8c8fa0", zapatos: "#26292d" } },
  { nombre: "Casual", apariencia: { corte: "camiseta", tela: "rayas", silueta: "hombre", piel: "trigueña", cabello: "corto", colorCabello: "castaño claro", gorro: "gorra", gafas: false, prenda: "pantalón", camisa: "#7a9a86", pantalon: "#8597ad", zapatos: "#e6e3dc" } },
  { nombre: "Vallenato (mujer)", apariencia: { corte: "guayabera", silueta: "mujer", piel: "trigueña", cabello: "largo", colorCabello: "negro", gorro: "sombrero vueltiao", gafas: false, prenda: "falda", camisa: "#f2f0ea", pantalon: "#d9584d", zapatos: "#9a6a3a" } },
  { nombre: "Jazz (mujer)", apariencia: { corte: "elegante", silueta: "mujer", piel: "oscura", cabello: "recogido", colorCabello: "negro", labios: "gruesos", gorro: "ninguno", gafas: true, prenda: "vestido", camisa: "#96608a", pantalon: "#8d8577", zapatos: "#efe9dc" } },
  { nombre: "Rock (mujer)", apariencia: { corte: "chaqueta", silueta: "mujer", piel: "clara", cabello: "largo", colorCabello: "rojizo", rostro: "fino", gorro: "ninguno", gafas: false, prenda: "pantalón", camisa: "#bb9184", pantalon: "#8395ad", zapatos: "#e6e3dc" } },
  { nombre: "Salsa (mujer)", apariencia: { corte: "elegante", tela: "flores", silueta: "mujer", piel: "morena", cabello: "rizos definidos", colorCabello: "castaño", gorro: "ninguno", gafas: false, prenda: "vestido", camisa: "#d0563f", pantalon: "#8d8577", zapatos: "#c9a34a" } },
  { nombre: "Gala (mujer)", apariencia: { corte: "elegante", silueta: "mujer", piel: "media", cabello: "recogido", colorCabello: "castaño", gorro: "ninguno", gafas: false, prenda: "vestido", camisa: "#6386a6", pantalon: "#8d8577", zapatos: "#c9a34a" } },
  { nombre: "Casual (mujer)", apariencia: { corte: "camiseta", silueta: "mujer", piel: "clara", cabello: "cola alta", colorCabello: "rubio", rostro: "redondo", gorro: "ninguno", gafas: true, prenda: "pantalón", camisa: "#c7963a", pantalon: "#8597ad", zapatos: "#e6e3dc" } },
  // El de la guitarra acústica: sus colores son los del músico modelado de pie.
  { nombre: "Acústico", apariencia: { corte: "camisa", silueta: "hombre", piel: "clara", cabello: "corto", colorCabello: "castaño", gorro: "ninguno", gafas: false, prenda: "pantalón", camisa: "#dad0bd", pantalon: "#76859a", zapatos: "#5b3a24" } },
];
export const disenosMusico = vestuarios.map(({nombre,apariencia})=>({nombre,apariencia:{...aparienciaInicial,...apariencia}}));
/** Combinaciones que recorre la tecla U, en orden: la inicial y los diseños listos. */
export const aparienciasRapidas: Required<Apariencia>[] = [aparienciaInicial, ...disenosMusico.map(d => d.apariencia)];
/** El vestido es de una pieza: va sin botones ni cuello de camisa. */
export const corteDe = (a: Apariencia): Corte => a.prenda === "vestido" ? "camiseta" : a.corte ?? "camisa";
export const aparienciaCompleta = (a?: Apariencia): Required<Apariencia> => ({ ...aparienciaInicial, ...a });
const colorHex = /^#[0-9a-f]{6}$/i;

/** Vihuela, requinto y banjo son instrumentos propios: cambian la caja y se tocan con la postura de la guitarra. */
export const comoGuitarra = <E extends { tipo: Tipo }>(e: E): E => e.tipo === "vihuela" || e.tipo === "requinto" || e.tipo === "banjo" ? { ...e, tipo: "guitarra" } : e;

/** Batería acústica o electrónica: el músico va sentado detrás del kit. */
export const esBateria = (tipo: Tipo) => tipo === "bateria" || tipo === "bateriaMalla" || tipo === "bateriaCompacta";

export function posturaDeMusico(tipo: Tipo): "pie" | "sentado" | "ambas" | undefined {
  switch (tipo) {
    case "bateria": case "bateriaMalla": case "bateriaCompacta": case "cajaVallenata": case "tamborAlegre": case "cajon":
    case "pianoCola": case "violonchelo": case "guitarraClasica": return "sentado";
    case "congas": case "congasTres": case "percusion": case "bongo": case "teclado": return "ambas";
    case "guitarra": case "vihuela": case "requinto": case "banjo": case "bajo": case "acordeon": case "trompeta": case "saxofonista": case "voz":
    case "trombon": case "saxofon": case "guacharaca": case "campana": case "toys": case "timbales": case "pad":
    case "violin": case "viola": case "contrabajo": case "clarinete": case "flauta": case "bombardino": return "pie";
  }
}

/** Acústica de cuerdas de metal: la Taylor, la Martin o una electroacústica sin modelo. La clásica de nailon no cuenta. */
export const esAcusticaDeMetal = (e: { tipo: Tipo; modeloComercial?: string; etiqueta?: string }) =>
  e.tipo === "guitarraClasica" && (/^(Taylor|Martin) /.test(e.modeloComercial ?? "") || !e.modeloComercial && /electroac[uú]stic|\b(taylor|martin)\b/i.test(e.etiqueta ?? ""));
/** Posturas de un elemento concreto: la acústica de metal se toca de pie o sentado; la clásica, siempre sentado. */
export const posturasDe = (e: Parameters<typeof esAcusticaDeMetal>[0]) => esAcusticaDeMetal(e) ? "ambas" as const : posturaDeMusico(e.tipo);
/** De pie y con correa, salvo que se pida sentado o se esté ensayando un gesto de la guitarra clásica. */
export const acusticaDePie = (e: Elemento) => esAcusticaDeMetal(e) && e.musico?.postura !== "sentado" && e.musico?.interpretacion?.fase === undefined;

/** Los saxofonistas y las voces con SM58 traen músico si el plano no tiene una preferencia. */
export function tieneMusico(e: Elemento): boolean {
  return e.musico?.visible ?? (e.tipo === "saxofonista" || e.musico !== undefined
    || (e.tipo === "voz" && e.modeloComercial === "Shure SM58"));
}

/** Instrumentos, amplificadores y músicos: lo que se nombra cuando no caben todos los equipos. */
export const esPrincipal = (e: Elemento) => tipos[e.tipo].grupo === "backline" || tieneMusico(e);

export function musicoVisible(e: Elemento, mostrarMusicos = true): boolean {
  return mostrarMusicos && tieneMusico(e);
}

/** Instrumentos de `stage-plot-orquesta.ts`: cuerdas, guitarra clásica y maderas. */
export const instrumentosOrquesta = ["violin", "viola", "violonchelo", "contrabajo", "guitarraClasica", "clarinete", "flauta", "bombardino"] as const satisfies readonly Tipo[];
export type InstrumentoOrquesta = typeof instrumentosOrquesta[number];
export const esDeOrquesta = (tipo: Tipo): tipo is InstrumentoOrquesta => (instrumentosOrquesta as readonly Tipo[]).includes(tipo);

export const estaturaInicial = 1.75;
export const estaturaMinima = 1.2;
export const estaturaMaxima = 2.2;

export const piezasPortico = ["torreIzquierda", "torreDerecha", "travesano"] as const;
/** Lo que un cubo suma al pórtico de adelante: el de atrás y las dos vigas que los unen. */
export const piezasDeAtras = ["torreIzquierdaAtras", "torreDerechaAtras", "travesanoAtras", "lateralIzquierdo", "lateralDerecho"] as const;
/** Refuerzos opcionales: una torre al centro del pórtico o una viga a la mitad del techo del cubo. */
export const piezasIntermedias = ["torreCentro", "travesanoMedio"] as const;
export type PiezaPortico = typeof piezasPortico[number] | typeof piezasDeAtras[number] | typeof piezasIntermedias[number];

export interface Elemento extends MedidasElemento {
  id: string;
  tipo: Tipo;
  etiqueta: string;
  foto?: string;
  fotoPlanta?: string;
  referencia?: string;
  modeloComercial?: string;
  saxo?: "alto" | "tenor";
  musico?: Musico;
  alturaSoporte?: number;
  /** Nombre del grupo: los miembros de un mismo grupo se mueven juntos. */
  grupo?: string;
  /** Consumo declarado por quien arma el plano, en vatios. */
  vatios?: number;
  /** Nombre del circuito eléctrico al que se conecta. */
  circuito?: string;
  /** Papel del equipo en el sistema: PA principal, front fill, delay, cuña… */
  rol?: RolPA;
  /** Cajas y ángulos de un line array. Su huella y su alto salen de aquí. */
  arreglo?: ArregloLineal;
  /** Módulos de una pantalla LED. Su ancho y su alto salen de aquí; sin este campo, las medidas son libres. */
  pantalla?: PantallaLed;
  /** Pieza de un pórtico (3) o de un cubo (8) hecho por medidas: todas comparten el mismo `id`. Solo en un truss. */
  estructura?: { id: string; pieza: PiezaPortico };
  /** ID del truss o travesaño del que cuelga. La posición sigue siendo absoluta. */
  colgadoDe?: string;
  /** ID del line array del otro lado. Vale solo si el otro también apunta a este. */
  parejaDe?: string;
  x: number;
  y: number;
  notas: string;
  entradas: Entrada[];
}

export const ridersBackline = ["pipe", "folclor", "samuel", "country", "elder", "charanga"] as const;
export type RiderBackline = typeof ridersBackline[number];

export function esRiderBackline(valor: unknown): valor is RiderBackline {
  return ridersBackline.some(rider => rider === valor);
}

export const tiposSalida = {
  cuna: "Cuña", inear: "In-ear", sidefill: "Sidefill", drumfill: "Drum fill",
  principal: "PA principal", subs: "Subgraves", frontfill: "Front fill", outfill: "Out fill", delay: "Delay", otro: "Otro",
} as const;
export type TipoSalida = keyof typeof tiposSalida;

export const modosSalida = { estereo: "Estéreo", mono: "Mono" } as const;
export type ModoSalida = keyof typeof modosSalida;
export function esModoSalida(valor: unknown): valor is ModoSalida {
  return typeof valor === "string" && Object.hasOwn(modosSalida, valor);
}

/** Salidas de consola de cada mezcla, en orden: la estéreo gasta dos («3–4»). Así cuadra con un rider que las numera por separado. */
export function salidasDeConsola(salidas: readonly Pick<Salida, "modo">[]): string[] {
  let siguiente = 1;
  return salidas.map(({ modo }) => {
    const n = siguiente;
    siguiente += modo === "estereo" ? 2 : 1;
    return modo === "estereo" ? `${n}–${n + 1}` : String(n);
  });
}

export const seccionesRider = ["backline", "microfonia", "audio", "luces", "video", "montaje"] as const;
export type SeccionRider = typeof seccionesRider[number];
export interface EquipoRider {
  nombre: string;
  seccion: SeccionRider;
  tipo: Tipo;
  cantidad: number;
  /** De repuesto: se lleva, pero no se monta. */
  reserva?: boolean;
  notas?: string;
}
/** Rider escrito en la app. Reemplaza a la lista incorporada: un plano tiene uno o el otro. */
export interface RiderPropio { nombre: string; equipos: EquipoRider[] }
export const MAX_EQUIPOS_RIDER = 200;
export const MAX_CANTIDAD_RIDER = 999;

/** Una mezcla de monitoreo o una salida de la consola. Su número es su posición en la lista. */
export interface Salida {
  id: string;
  nombre: string;
  tipo: TipoSalida;
  /** Estéreo o mono, como lo pide el rider. Sin él, no se ha dicho. */
  modo?: ModoSalida;
  destino: string;
  /** Equipo del escenario al que va la mezcla (la cuña, el in-ear o el instrumento del músico), si se eligió uno. */
  elementoId?: string;
  /** Canales que lleva la mezcla, en orden. Sin ellos, no se ha dicho. */
  canales?: number[];
  notas: string;
}

export const MAX_SALIDAS = 24;

export function salidaNueva(numero: number): Salida {
  return { id: uuid(), nombre: `Mon ${numero}`, tipo: "cuna", destino: "", notas: "" };
}

export function esTipoSalida(valor: unknown): valor is TipoSalida {
  return typeof valor === "string" && Object.hasOwn(tiposSalida, valor);
}

/** Al cambiar el número de un canal, las mezclas que lo llevan siguen a la misma señal. Se llama después del cambio. */
export function moverCanalEnMezclas(plano: Plano, antes: number, ahora: number): void {
  // Si otra entrada sigue en el número anterior, no se sabe a cuál de las dos se refería la mezcla.
  if (antes === ahora || plano.elementos.some(e => e.entradas.some(x => x.canal === antes))) return;
  for (const salida of plano.salidas ?? []) if (salida.canales?.includes(antes))
    salida.canales = [...new Set(salida.canales.map(c => c === antes ? ahora : c))].sort((a, b) => a - b);
}

/** Plano o foto del recinto puesto a escala debajo de la planta. `x` y `y` son el centro de la imagen, en metros del plano. */
export interface Recinto { imagen: string; x: number; y: number; ancho: number; giro: number; opacidad: number }
export const MAX_RECINTO = 180000;

/** Textos del documento que no son de montaje. */
export const textosDocumento = ["horarios", "repertorio", "hospitalidad"] as const;
export type TextoDocumento = typeof textosDocumento[number];
export const MAX_TEXTO_DOCUMENTO = 2500;

/** Rectángulo del escenario que se imprime o exporta en planta. Sus medidas están en metros desde la esquina frontal izquierda. */
export interface AreaImpresion {
  x: number;
  y: number;
  ancho: number;
  fondo: number;
}

export const AREA_MINIMA = 1;

/** Un área sirve si mide al menos 1 m por lado y cabe entera en el escenario. */
export function areaValida(area: AreaImpresion, plano: Pick<Plano, "ancho" | "fondo">): boolean {
  const margen = 1e-6;
  return [area.x, area.y, area.ancho, area.fondo].every(Number.isFinite) && area.x >= 0 && area.y >= 0
    && area.ancho >= AREA_MINIMA - margen && area.fondo >= AREA_MINIMA - margen
    && area.x + area.ancho <= plano.ancho + margen && area.y + area.fondo <= plano.fondo + margen;
}

/**
 * Plano que se dibuja al imprimir: si hay un área de impresión, solo trae lo que queda dentro y con las coordenadas contadas desde la esquina del área.
 * Conserva `areaImpresion` para poder indicar de dónde sale el recorte.
 */
export function recortarPlano(plano: Plano): Plano {
  const area = plano.areaImpresion;
  if (!area) return plano;
  const margen = 1e-6;
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
  return {
    ...plano,
    publico: undefined, formaPublico: undefined, ladoPublico: undefined, anchoPublico: undefined,
    tipoPublico: undefined, densidadPublico: undefined, pasilloPublico: undefined, preferencial: undefined,
    ladoIzquierdo: undefined, ladoDerecho: undefined, atras: undefined, adelante: undefined,
    pasarelas: undefined,
    // Si el área es la tarima completa, conserva su forma; si es una parte, queda el trozo que cae dentro.
    ...(plano.forma && !(area.x <= margen && area.y <= margen && area.ancho >= plano.ancho - margen && area.fondo >= plano.fondo - margen)
      ? { forma: undefined, contornoTarima: recortarCuerpo(plano, area) } : {}),
    ancho: area.ancho,
    fondo: area.fondo,
    ...(plano.cotas ? { cotas: cotasEnArea(plano.cotas, area) } : {}),
    ...(plano.recinto ? { recinto: { ...plano.recinto, x: redondear(plano.recinto.x - area.x), y: redondear(plano.recinto.y - area.y) } } : {}),
    elementos: plano.elementos
      .filter(elemento => elemento.x >= area.x - margen && elemento.x <= area.x + area.ancho + margen && elemento.y >= area.y - margen && elemento.y <= area.y + area.fondo + margen)
      .map(elemento => ({ ...elemento, x: redondear(elemento.x - area.x), y: redondear(elemento.y - area.y) })),
  };
}

export interface AjustesRetardo {
  referencia: string;
  grupo: string;
  temperatura: number;
  margenMs: number;
  /** Punto de escucha, en los ejes del plano. Sin él, el retardo es una estimación entre cajas. */
  escucha?: PuntoEscucha;
}

/** X y Y como en el plano (Y negativa hacia el público); Z desde el piso de la tarima, que también puede ser negativa. */
export interface PuntoEscucha {
  x: number;
  y: number;
  z: number;
}

export interface Plano {
  hoja?: AjustesHoja;
  /** Vistas guardadas para presentar el montaje. Sin este campo se usan las sugeridas. */
  camaras?: CamarasPlano;
  formato: "msound-stage-plot";
  version: 3;
  nombre: string;
  ancho: number;
  fondo: number;
  alturaEscenario: number;
  /** Forma del cuerpo de la tarima, inscrita en su ancho y su fondo. Sin este campo es rectangular. */
  forma?: Exclude<FormaTarima, "rectangular">;
  /** Avances, pasarelas y plataformas que salen hacia el público, a la altura de la tarima. */
  pasarelas?: Pasarela[];
  /** Cuerpo recortado por el área de impresión. Solo lo pone `recortarPlano`; no se guarda. */
  contornoTarima?: Punto2[];
  /**
   * Hasta dónde llega el público, en metros desde el borde de la tarima. Sin este campo no hay zona de público.
   * En la forma frontal queda delante (Y negativa); en la lateral, a un costado; alrededor, por los cuatro lados.
   */
  publico?: number;
  /**
   * Sin este campo el público es frontal. "lateral" es una escena de costado; "alrededor", una escena central (360°);
   * "tresLados", una tarima que entra en el público; "esquina", público de frente y a un costado; "dosCostados", a ambos lados.
   */
  formaPublico?: Exclude<FormaPublico, "frontal">;
  /** Costado del público lateral o en esquina, visto desde el público de frente. Sin este campo, la derecha. */
  ladoPublico?: Lado;
  /** Ancho del bloque de público frontal, lateral o a dos costados, centrado en la tarima. Sin este campo ocupa todo el plano. */
  anchoPublico?: number;
  /** Cómo está el público. Sin este campo no se estima el aforo. */
  tipoPublico?: TipoPublico;
  /** Personas por metro cuadrado. Sin este campo vale la de referencia del tipo. */
  densidadPublico?: number;
  /** Ancho del pasillo que sale del centro de la tarima y parte en dos cada bloque de público. */
  pasilloPublico?: number;
  /** Metros de zona preferencial, desde donde empieza el público. */
  preferencial?: number;
  /** Metros libres a la izquierda de la tarima, donde X es negativa. Los planos de la versión 2 traían un solo `lados` para ambos. */
  ladoIzquierdo?: number;
  /** Metros libres a la derecha de la tarima, donde X pasa del ancho. */
  ladoDerecho?: number;
  /** Metros libres detrás de la tarima, donde Y pasa del fondo. */
  atras?: number;
  /** Metros libres entre la tarima y el público: subs, front fills o vallas. Comparte piso con la zona de público; el plano llega hasta la mayor de las dos. */
  adelante?: number;
  rejilla: boolean;
  notas: string;
  rider?: RiderBackline;
  riderPropio?: RiderPropio;
  /** Canales que el rider deja sin uso, en orden. Salen en la lista y no se reparten solos. */
  canalesVacios?: number[];
  capas?: GrupoEquipo[];
  salidas?: Salida[];
  retardos?: AjustesRetardo;
  energia?: AjustesEnergia;
  areaImpresion?: AreaImpresion;
  cotas?: CotaPlanta[];
  ocultarCotas?: boolean;
  mostrarMusicos?: boolean;
  cableado?: AjustesCableado;
  /** Logo del artista o la empresa, para el documento. */
  logo?: string;
  recinto?: Recinto;
  textos?: Partial<Record<TextoDocumento, string>>;
  elementos: Elemento[];
}

export const MAX_ELEMENTOS = 250;
export const MAX_ENTRADAS = 32;
export const MAX_CANAL = 999;
export const MAX_ETIQUETA = 70;
export const PASO_REJILLA = 0.25;
export const CLAVE_PLANO = "msound:stage-plot:v1";
export const MAX_Z = 40;
export const MAX_PUBLICO = 100;
/** Tope de los metros libres a los lados, atrás y adelante de la tarima. */
export const MAX_ALREDEDOR = 50;
/** La altura de la tarima llega a 3 m: la escucha puede quedar hasta ese punto por debajo de su piso. */
export const MIN_Z_ESCUCHA = -3;

export const MAX_ANCHO_PUBLICO = 200;
export type Lado = "izquierda" | "derecha";
export type FormaPublico = "frontal" | "lateral" | "alrededor" | "tresLados" | "esquina" | "dosCostados";
export const formasPublico: readonly FormaPublico[] = ["frontal", "lateral", "esquina", "tresLados", "dosCostados", "alrededor"];
/** Formas en las que se elige el costado y formas cuyo bloque puede ser más angosto que el plano. */
export const formasConLado: readonly FormaPublico[] = ["lateral", "esquina"];
export const formasConAncho: readonly FormaPublico[] = ["frontal", "lateral", "dosCostados"];

/** Personas por metro cuadrado de referencia para planear. No es un aforo autorizado: ese lo fija la autoridad del sitio. */
export const densidades = { dePie: 2, sentado: 1, mesas: 0.6 } as const;
export type TipoPublico = keyof typeof densidades;
export const esTipoPublico = (valor: unknown): valor is TipoPublico => typeof valor === "string" && Object.hasOwn(densidades, valor);
export const MIN_DENSIDAD = 0.1, MAX_DENSIDAD = 6, MAX_PASILLO = 20;
export const formaDePublico = (plano: Pick<Plano, "formaPublico">): FormaPublico => plano.formaPublico ?? "frontal";

export type Zonas = Pick<Plano, "publico" | "formaPublico" | "ladoPublico" | "anchoPublico" | "tipoPublico" | "densidadPublico" | "pasilloPublico" | "preferencial" | "ladoIzquierdo" | "ladoDerecho" | "atras" | "adelante">;
type Contorno = Zonas & Tarima;
/** Rectángulo en los ejes del plano: X de izquierda a derecha, Y desde el frente (negativa hacia el público) hacia el fondo. */
export type Rectangulo = { x0: number; x1: number; y0: number; y1: number };

// La misma precisión con que se guardan las posiciones: 6,1 + 0,1 no debe dejar el borde en 6,199999999999999.
const redondeo = (n: number) => Math.round(n * 1e6) / 1e6 + 0; // + 0 deja un 0 donde quedaría −0.
const rectangulo = (x0: number, x1: number, y0: number, y1: number): Rectangulo =>
  ({ x0: redondeo(x0), x1: redondeo(x1), y0: redondeo(y0), y1: redondeo(y1) });
const envolvente = (rects: Rectangulo[]): Rectangulo => rectangulo(Math.min(...rects.map(r => r.x0)), Math.max(...rects.map(r => r.x1)),
  Math.min(...rects.map(r => r.y0)), Math.max(...rects.map(r => r.y1)));
const tieneArea = (r: Rectangulo) => r.x1 - r.x0 > 1e-6 && r.y1 - r.y0 > 1e-6;

/** La tarima más el espacio libre que la rodea (atrás, adelante y cada lado). Sin espacio coincide con la tarima. */
export function rectanguloAlrededor({ ancho, fondo, ladoIzquierdo = 0, ladoDerecho = 0, atras = 0, adelante = 0 }: Contorno): Rectangulo {
  return rectangulo(-ladoIzquierdo, ancho + ladoDerecho, -adelante, fondo + atras);
}

/**
 * Bloques de la zona de público. El público empieza donde termina el espacio alrededor y llega hasta `publico` metros del borde de la tarima.
 * Frontal: delante, del ancho del plano o de `anchoPublico` centrado. Lateral: a un costado, del fondo del plano o de `anchoPublico` centrado.
 * A dos costados: los dos laterales. En las demás formas, un anillo sin los lados que no tienen público. Los bloques no se pisan
 * y el primero es el principal: el de delante o, si no hay, el primero de los costados.
 */
export function rectangulosPublico(plano: Contorno): Rectangulo[] {
  const alcance = plano.publico ?? 0;
  if (!alcance) return [];
  const base = rectanguloAlrededor(plano);
  return bloquesHasta(plano, rectangulo(Math.min(base.x0, -alcance), Math.max(base.x1, plano.ancho + alcance),
    Math.min(base.y0, -alcance), Math.max(base.y1, plano.fondo + alcance)));
}

/** Lados de la tarima que tienen público. */
export function ladosConPublico(plano: Pick<Plano, "formaPublico" | "ladoPublico">) {
  const forma = formaDePublico(plano), unLado = forma === "lateral" || forma === "esquina", ambos = ["alrededor", "tresLados", "dosCostados"].includes(forma);
  return {
    delante: forma !== "lateral" && forma !== "dosCostados",
    izquierda: ambos || unLado && plano.ladoPublico === "izquierda",
    derecha: ambos || unLado && plano.ladoPublico !== "izquierda",
    detras: forma === "alrededor",
  };
}
/** El público queda solo a los costados: el frente de la tarima no le da la cara. */
export const publicoALosLados = (plano: Pick<Plano, "formaPublico" | "ladoPublico">) => !ladosConPublico(plano).delante;

function bloquesHasta(plano: Contorno, borde: Rectangulo): Rectangulo[] {
  const base = rectanguloAlrededor(plano), lados = ladosConPublico(plano);
  const { ancho, fondo } = plano;
  const anchoPublico = formasConAncho.includes(formaDePublico(plano)) ? plano.anchoPublico : undefined;
  const [bx0, bx1] = lados.delante && anchoPublico ? [ancho / 2 - anchoPublico / 2, ancho / 2 + anchoPublico / 2] : [base.x0, base.x1];
  const [by0, by1] = !lados.delante && anchoPublico ? [fondo / 2 - anchoPublico / 2, fondo / 2 + anchoPublico / 2] : [base.y0, base.y1];
  const x0 = lados.izquierda ? borde.x0 : bx0, x1 = lados.derecha ? borde.x1 : bx1;
  return [
    ...(lados.delante ? [rectangulo(x0, x1, borde.y0, base.y0)] : []),
    ...(lados.detras ? [rectangulo(x0, x1, base.y1, borde.y1)] : []),
    ...(lados.izquierda ? [rectangulo(borde.x0, base.x0, by0, by1)] : []),
    ...(lados.derecha ? [rectangulo(base.x1, borde.x1, by0, by1)] : []),
  ].filter(tieneArea);
}

/** Parte los bloques con el pasillo que sale del centro de la tarima. */
function sinPasillo(plano: Contorno, bloques: Rectangulo[]): Rectangulo[] {
  const medio = (plano.pasilloPublico ?? 0) / 2;
  if (!medio) return bloques;
  const base = rectanguloAlrededor(plano), cx = plano.ancho / 2, cy = plano.fondo / 2;
  return bloques.flatMap(b => b.y1 <= base.y0 || b.y0 >= base.y1
    ? [rectangulo(b.x0, Math.min(b.x1, cx - medio), b.y0, b.y1), rectangulo(Math.max(b.x0, cx + medio), b.x1, b.y0, b.y1)]
    : [rectangulo(b.x0, b.x1, b.y0, Math.min(b.y1, cy - medio)), rectangulo(b.x0, b.x1, Math.max(b.y0, cy + medio), b.y1)]).filter(tieneArea);
}

/** Donde de verdad se ubica la gente: la zona de público sin el pasillo. */
export const bloquesDeGente = (plano: Contorno) => sinPasillo(plano, rectangulosPublico(plano));

/** Franja preferencial, pegada al comienzo del público y sin el pasillo. */
export function bloquesPreferenciales(plano: Contorno): Rectangulo[] {
  const largo = plano.preferencial ?? 0;
  if (!largo || !rectangulosPublico(plano).length) return [];
  const base = rectanguloAlrededor(plano), alcance = plano.publico ?? 0;
  const borde = rectangulo(Math.max(base.x0 - largo, Math.min(base.x0, -alcance)), Math.min(base.x1 + largo, Math.max(base.x1, plano.ancho + alcance)),
    Math.max(base.y0 - largo, Math.min(base.y0, -alcance)), Math.min(base.y1 + largo, Math.max(base.y1, plano.fondo + alcance)));
  return sinPasillo(plano, bloquesHasta(plano, borde));
}

export const densidadDePublico = (plano: Zonas) => plano.tipoPublico ? plano.densidadPublico ?? densidades[plano.tipoPublico] : 0;

type ConPistas = Contorno & Partial<Pick<Plano, "elementos">>;
/** Donde va la gente, sin las pistas de baile ni las pasarelas. Una pista girada aparta el rectángulo que la contiene. */
export function bloquesSinPista(plano: ConPistas): Rectangulo[] {
  let bloques = bloquesDeGente(plano);
  const ocupan = [...(plano.elementos ?? []).filter(e => e.tipo === "pistaBaile"),
    ...rectangulosPasarelas(plano).map(r => ({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, giro: 0, ancho: r.x1 - r.x0, fondo: r.y1 - r.y0 }))];
  for (const { x, y, giro, ancho, fondo } of ocupan) {
    const a = giro * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = (c * ancho + s * fondo) / 2, h = (s * ancho + c * fondo) / 2;
    bloques = bloques.flatMap(r => {
      const x0 = Math.max(r.x0, x - w), x1 = Math.min(r.x1, x + w), y0 = Math.max(r.y0, y - h), y1 = Math.min(r.y1, y + h);
      if (x1 - x0 < 1e-6 || y1 - y0 < 1e-6) return [r];
      return [{ ...r, y1: y0 }, { ...r, y0: y1 }, { x0: r.x0, x1: x0, y0, y1 }, { x0: x1, x1: r.x1, y0, y1 }].filter(q => q.x1 - q.x0 > 1e-6 && q.y1 - q.y0 > 1e-6);
    });
  }
  return bloques;
}

/** Personas que caben en la zona según su área y su densidad. Descuenta la pista de baile, pero no consola, torres ni otros equipos. */
export function aforoEstimado(plano: ConPistas): number {
  const area = bloquesSinPista(plano).reduce((suma, r) => suma + (r.x1 - r.x0) * (r.y1 - r.y0), 0);
  return Math.floor(area * densidadDePublico(plano) + 1e-6);
}

/**
 * Metros que ocupa el espacio alrededor cuando no deja sitio al público (o a alguno de los lados que lo tienen).
 * El público se mide desde la tarima, así que debe llegar más allá de esa medida. Sin problema devuelve 0.
 */
export function espacioQueTapaPublico(plano: Contorno): number {
  if (!plano.publico) return 0;
  const { ladoIzquierdo = 0, ladoDerecho = 0, atras = 0, adelante = 0 } = plano;
  const lados = ladosConPublico(plano);
  const ocupado = Math.max(lados.izquierda ? ladoIzquierdo : 0, lados.derecha ? ladoDerecho : 0, lados.detras ? atras : 0, lados.delante ? adelante : 0);
  return plano.publico <= ocupado ? ocupado : 0;
}

/** Extremos del plano: la tarima más las zonas que la rodean. Sin zonas coinciden con la tarima. */
export function limitesPlano(plano: Contorno): Rectangulo {
  return envolvente([rectanguloAlrededor(plano), ...rectangulosPasarelas(plano), ...rectangulosPublico(plano)]);
}

/** Metros que el plano se extiende delante de la tarima. */
export const largoAlFrente = (plano: Contorno) => -limitesPlano(plano).y0;

/** Franja de público que entra en el encuadre: lo bastante para leer que ahí empieza, sin achicar la tarima. */
export const franjaPublico = (base: Rectangulo) => Math.min(4, Math.max(1, 0.15 * Math.max(base.x1 - base.x0, base.y1 - base.y0)));

/** La valla que separa al público de la tarima es parte del montaje: siempre entra en el cuadro. */
export const esVallaDelFrente = (e: Pick<Elemento, "tipo" | "y">) => (e.tipo === "vallaPublico" || e.tipo === "vallaPeatonal") && e.y < 0 && e.y > -6;

/**
 * Lo que debe verse al encuadrar: la tarima, el espacio alrededor y una franja del público; el resto del público puede quedar fuera del cuadro.
 * En pantalla se llega a él desplazando la vista. En los documentos (`conEquipos`) también entran los equipos que estén en el público,
 * como una torre de delay o la mesa de FOH, para que el papel no los pierda.
 */
export function limitesEncuadre(plano: Contorno & Partial<Pick<Plano, "elementos">>, conEquipos = false): Rectangulo {
  const base = rectanguloAlrededor(plano), franja = franjaPublico(base);
  // Delante de una pasarela hace falta más sitio: ahí van el rótulo del frente y el del público.
  const avance = Math.min(0, ...rectangulosPasarelas(plano).map(r => r.y0)), delante = avance < 0 ? Math.min(base.y0 - franja, avance - Math.max(3, franja)) : base.y0 - franja;
  // Basta la franja del bloque principal (el de delante en el anillo): las demás repetirían lo mismo y achicarían la tarima.
  // Con público a dos costados se ven los dos: con uno solo parecería lateral.
  const recortes = rectangulosPublico(plano).slice(0, formaDePublico(plano) === "dosCostados" ? 2 : 1).map(r => rectangulo(Math.max(r.x0, base.x0 - franja), Math.min(r.x1, base.x1 + franja),
    Math.max(r.y0, delante), Math.min(r.y1, base.y1 + franja))).filter(tieneArea);
  const limites = limitesPlano(plano);
  const equipos = (plano.elementos ?? []).filter(e => conEquipos || esVallaDelFrente(e)).map(e => {
    // La huella girada, no el lado mayor: una valla de 16 m no ocupa 16 m de fondo.
    const giro = (e.giro ?? 0) * Math.PI / 180, c = Math.abs(Math.cos(giro)), s = Math.abs(Math.sin(giro));
    const dx = (e.ancho * c + e.fondo * s) / 2, dy = (e.ancho * s + e.fondo * c) / 2;
    return rectangulo(Math.max(limites.x0, e.x - dx), Math.min(limites.x1, e.x + dx), Math.max(limites.y0, e.y - dy), Math.min(limites.y1, e.y + dy));
  });
  return envolvente([base, ...rectangulosPasarelas(plano), ...recortes, ...equipos]);
}

export function cabeEnPlano(plano: Contorno, x: number, y: number): boolean {
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

/** El plano tiene sitio fuera de la tarima: zonas, el hueco que deja una forma no rectangular o los lados de una pasarela. */
export const tieneZonas = ({ publico, ladoIzquierdo, ladoDerecho, atras, adelante, forma, pasarelas }: Zonas & Pick<Plano, "forma" | "pasarelas">) =>
  Boolean(publico || ladoIzquierdo || ladoDerecho || atras || adelante || forma || pasarelas?.length);

/** Dice si el punto cae en la zona de público (no en la tarima ni en el espacio que la rodea). */
export const enPublico = (plano: Contorno, x: number, y: number) => rectangulosPublico(plano).some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);

/** Metros delante de la tarima desde los que un equipo ya está entre el público. */
const EN_EL_PUBLICO = 4;

/** En la vista de frente impresa, lo que está entre el público (house mix, torres de retardo) taparía la tarima. */
export function sinLoQueTapaDeFrente<P extends { elementos: Elemento[] }>(plano: P): P {
  return { ...plano, elementos: plano.elementos.filter(e => e.y > -EN_EL_PUBLICO) };
}

/** Un punto del borde cuenta como parte de la tarima. */
export const enEscenario = (plano: Tarima, x: number, y: number): boolean => enTarima(plano, x, y);

/** Z del piso en ese punto: 0 sobre la tarima; alrededor, el piso del recinto, que queda por debajo. */
export function pisoEn(plano: Tarima & Pick<Plano, "alturaEscenario">, x: number, y: number): number {
  return enEscenario(plano, x, y) ? 0 : 0 - plano.alturaEscenario;
}
export const MAX_FOTO = 22000;

/** Recorta a `maximo` caracteres sin partir un emoji: medio emoji impide guardar el plano en la cuenta. */
export function recortarTexto(texto: string, maximo: number): string {
  if (texto.length <= maximo) return texto;
  let fin = maximo;
  const ultimo = texto.charCodeAt(fin - 1);
  if (ultimo >= 0xd800 && ultimo <= 0xdbff) fin--;
  return texto.slice(0, fin);
}

export function esFotoLocal(foto: unknown, maximo = MAX_FOTO): foto is string {
  return typeof foto === "string" && foto.length <= maximo && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(foto);
}

export function medidasIniciales(tipo: Tipo): MedidasElemento {
  const [ancho, fondo, alto] = dimensiones[tipo];
  return { z: 0, giro: 0, ancho, fondo, alto };
}

export function planoNuevo(): Plano {
  return { formato: "msound-stage-plot", version: 3, nombre: "", ancho: 10, fondo: 6, alturaEscenario: 0.65, rejilla: true, notas: "", elementos: [] };
}

export function elementoNuevo(tipo: Tipo, x: number, y: number): Elemento {
  const elemento: Elemento = { id: uuid(), tipo, etiqueta: tipos[tipo].nombre, x, y, ...medidasIniciales(tipo), notas: "", entradas: [] };
  if (tipo === "lineArray") {
    aplicarArreglo(Object.assign(elemento, { arreglo: arregloInicial() }));
    elemento.z = Math.round((ALTURA_COLGADO_INICIAL - elemento.alto) * 1e6) / 1e6;
  }
  return elemento;
}

export function planoEjemplo(): Plano {
  const plano = planoNuevo();
  plano.nombre = "Ejemplo · montaje de banda";
  plano.notas = "Ubicar un monitor al frente de la voz. Confirmar tomas de energía junto al teclado.";
  const bateria = elementoNuevo("bateria", 5, 4.75);
  bateria.entradas = [{ canal: 1, senal: "Bombo" }, { canal: 2, senal: "Redoblante" }, { canal: 3, senal: "Overhead" }];
  const bajo = elementoNuevo("bajo", 7.5, 3.75);
  bajo.entradas = [{ canal: 4, senal: "Bajo DI" }];
  const teclado = elementoNuevo("teclado", 2, 3.75);
  teclado.entradas = [{ canal: 5, senal: "Teclado L" }, { canal: 6, senal: "Teclado R" }];
  const voz = elementoNuevo("voz", 5, 2.25);
  voz.etiqueta = "Voz principal";
  voz.entradas = [{ canal: 7, senal: voz.etiqueta }];
  plano.elementos = [bateria, bajo, teclado, voz, elementoNuevo("monitor", 5, 0.75), elementoNuevo("energia", 1, 4.75)];
  return plano;
}

export function planoDemostracion3d(): Plano {
  const plano = planoEjemplo();
  plano.nombre = "Montaje de banda · ejemplo";
  plano.notas = "Montaje de ejemplo con batería electrónica de malla en una tarima de 30 cm. Confirmar el patch y las tomas de energía con producción.";
  plano.fondo = 6.5;
  const [bateria, bajo, teclado, voz, monitor] = plano.elementos;
  Object.assign(bateria, medidasIniciales("bateriaMalla"), {
    tipo: "bateriaMalla", etiqueta: "Batería electrónica", modeloComercial: "Roland TD-17KVX2", z: 0.30,
    entradas: [{ canal: 1, senal: "Batería L" }, { canal: 2, senal: "Batería R" }],
  });
  for (const elemento of [bajo, teclado, voz]) for (const entrada of elemento.entradas) entrada.canal--;
  bajo.giro = -14;
  bajo.modeloComercial = "Yamaha TRBX304";
  teclado.giro = 12;
  voz.y = 1.75;
  voz.modeloComercial = "Shure SM58";
  monitor.giro = 180;
  const incluir = (tipo: Tipo, x: number, y: number, cambios: Partial<MedidasElemento> = {}) => {
    const elemento = { ...elementoNuevo(tipo, x, y), ...cambios };
    plano.elementos.push(elemento);
    return elemento;
  };
  incluir("tarima", bateria.x, bateria.y, { ancho: 2.45, fondo: 1.75 });
  // Pórtico: el truss superior se apoya sobre las dos torres (3,05 m) y las cubre de borde a borde. Las luces
  // cuelgan bajo el truss y la pantalla, de 4 m, queda entre las torres y por debajo de las luces.
  incluir("truss", 2.73, 6.2, { ancho: 0.30, alto: 3.05 }).etiqueta = "Torre izq.";
  incluir("truss", 7.27, 6.2, { ancho: 0.30, alto: 3.05 }).etiqueta = "Torre der.";
  incluir("truss", 5, 6.2, { ancho: 4.84, z: 3.055 }).etiqueta = "Truss superior";
  incluir("led", 5, 6.1, { ancho: 4.0, z: 0.88 });
  incluir("beam", 3.22, 6.04, { z: 2.53, giro: 14 }).etiqueta = "Beam izq.";
  incluir("beam", 6.78, 6.04, { z: 2.53, giro: -14 }).etiqueta = "Beam der.";
  incluir("barraLed", 5, 5.98, { z: 2.915 });
  const microGuitarra = incluir("micInstrumento", 8.82, 2.72, { giro: -48 });
  microGuitarra.etiqueta = "Micrófono de guitarra";
  microGuitarra.modeloComercial = "Sennheiser e 609 silver";
  incluir("inEar", 2.9, 2.7).etiqueta = "In-ear de teclado";
  const guitarra = incluir("guitarra", 8.2, 2.25, { giro: -20 });
  guitarra.modeloComercial = "Yamaha Pacifica PAC112V";
  guitarra.entradas = [{ canal: 7, senal: "Guitarra", microfono: "Sennheiser e 609 silver" }];
  for (const [posicion, lado] of [[0.68, "izq."], [9.32, "der."]] as const) {
    incluir("sub", posicion, 0.85).etiqueta = `Sub ${lado}`;
    incluir("pa", posicion, 0.85, { z: 0.48 }).etiqueta = `PA ${lado}`;
  }
  return plano;
}

export function coordenada(valor: number, maximo: number, ajustar: boolean, minimo = 0): number {
  const paso = ajustar ? PASO_REJILLA : 0.01;
  const redondeado = Math.round(Math.round(valor / paso) * paso * 100) / 100;
  // Sumar cero evita el −0 al redondear junto al borde frontal.
  return Math.max(minimo, Math.min(maximo, redondeado)) + 0;
}

export function nombreReferencia(elemento: Elemento) {
  if (elemento.modeloComercial) return elemento.modeloComercial;
  const [lista, ...partes] = elemento.referencia?.split("/") ?? [];
  return esRiderBackline(lista) ? partes.join("/") : "";
}

export function etiquetaElemento(elemento: Elemento, modeloPrimero = false): string {
  const nombre = elemento.etiqueta.trim();
  const modelo = nombreReferencia(elemento);
  if (modelo && nombre && nombre !== modelo && nombre !== tipos[elemento.tipo].nombre)
    return modeloPrimero ? `${modelo} · ${nombre}` : `${nombre} · ${modelo}`;
  return modelo || nombre || tipos[elemento.tipo].nombre;
}

export function alturaMontada(elemento: Elemento) {
  return elemento.alto + (elemento.alturaSoporte ?? 0);
}

export function capaVisible(plano: Plano, grupo: GrupoEquipo) {
  return plano.capas === undefined || plano.capas.includes(grupo);
}

export function planoVisible(plano: Plano): Plano {
  return plano.capas === undefined ? plano : {
    ...plano, elementos: plano.elementos.filter(elemento => capaVisible(plano, tipos[elemento.tipo].grupo)),
  };
}

/**
 * Gira `elemento` hasta `grados`. Si pertenece a un grupo, gira a todos los miembros ese mismo ángulo alrededor del centro del grupo.
 * Devuelve false, sin cambiar nada, si algún miembro quedaría fuera del escenario.
 */
export function girarGrupo(plano: Plano, elemento: Elemento, grados: number): boolean {
  const miembros = elemento.grupo ? plano.elementos.filter(otro => otro.grupo === elemento.grupo) : [elemento];
  if (miembros.length < 2) {
    elemento.giro = grados;
    return true;
  }
  const delta = grados - elemento.giro;
  const angulo = delta * Math.PI / 180;
  const cx = miembros.reduce((suma, miembro) => suma + miembro.x, 0) / miembros.length;
  const cy = miembros.reduce((suma, miembro) => suma + miembro.y, 0) / miembros.length;
  const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
  const nuevos = miembros.map(miembro => {
    const dx = miembro.x - cx, dy = miembro.y - cy;
    return [redondear(cx + dx * Math.cos(angulo) - dy * Math.sin(angulo)), redondear(cy + dx * Math.sin(angulo) + dy * Math.cos(angulo))] as const;
  });
  if (nuevos.some(([x, y]) => !cabeEnPlano(plano, x, y))) return false;
  miembros.forEach((miembro, i) => {
    [miembro.x, miembro.y] = nuevos[i];
    miembro.giro = miembro === elemento ? grados : ((miembro.giro + delta) % 360 + 360) % 360;
  });
  return true;
}

export const cimaDe = (tarima: Elemento) => Math.round((tarima.z + tarima.alto) * 1e6) / 1e6 + 0;

/** Z con la que `elemento` queda apoyado donde está: la cima de la tarima auxiliar más alta bajo él o el piso. Una tarima siempre va al piso. */
/** Alto de la sobretarima que trae la casa de consolas, en metros. */
export const BASE_CASA = 0.15;
const pisoPropio = (e: Elemento) => e.tipo === "tarima" ? cimaDe(e) : e.tipo === "casaConsolas" ? e.z + BASE_CASA : undefined;

export function zDeApoyo(plano: Plano, elemento: Elemento): number {
  let z = pisoEn(plano, elemento.x, elemento.y);
  if (elemento.tipo === "tarima" || esCubierta(elemento.tipo)) return z;
  for (const tarima of plano.elementos) {
    const cima = tarima.id === elemento.id ? undefined : pisoPropio(tarima);
    if (cima !== undefined && cima <= MAX_Z && sobreTablero(tarima, elemento.x, elemento.y)) z = Math.max(z, cima);
  }
  return z;
}

/**
 * Z nueva de `elemento` según lo que tiene debajo: una tarima auxiliar, el piso del escenario o el piso que lo rodea.
 * Devuelve undefined si no hay nada que cambiar, o si la Z se puso a mano (no es la de ningún piso ni la cima de una tarima), para no pisarla.
 */
export function zSobreTarima(plano: Plano, elemento: Elemento): number | undefined {
  const niveles = [0, 0 - plano.alturaEscenario];
  if (elemento.tipo !== "tarima") for (const otro of plano.elementos) if (otro !== elemento && pisoPropio(otro) !== undefined) niveles.push(pisoPropio(otro)!);
  const bajoElPiso = elemento.z < pisoEn(plano, elemento.x, elemento.y);
  if (!bajoElPiso && !niveles.some(nivel => Math.abs(nivel - elemento.z) < 1e-6)) return undefined;
  const nueva = zDeApoyo(plano, elemento);
  return Math.abs(nueva - elemento.z) < 1e-6 ? undefined : nueva;
}

export function sobreTablero(t: Elemento, x: number, y: number, margen = 1e-6) {
  const a = t.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const dx = x - t.x, dy = y - t.y;
  return Math.abs(dx*c + dy*s) <= t.ancho/2 + margen && Math.abs(dy*c - dx*s) <= t.fondo/2 + margen;
}

export function listaCanales(plano: Plano) {
  return plano.elementos.flatMap(elemento => elemento.entradas.map(entrada => ({ elemento, entrada })))
    .sort((a, b) => a.entrada.canal - b.entrada.canal);
}

export const NOMBRE_MODULO_LED = "Módulo de pantalla LED";

export function inventarioPlano(plano: Plano) {
  const porTipo = new Map<string, Elemento[]>();
  for (const elemento of plano.elementos) {
    const clave = [elemento.tipo, elemento.modeloComercial || elemento.referencia || "", esDBR12(elemento) ? elemento.alturaSoporte : "",
      // Sin modelo, dos cajas de distinto tamaño no son la misma referencia.
      elemento.arreglo && !elemento.modeloComercial ? Object.values(elemento.arreglo.caja).join("×") : "",
      elemento.pantalla ? Object.values(elemento.pantalla.modulo).join("×") : ""].join("|");
    const lista = porTipo.get(clave);
    if (lista) lista.push(elemento);
    else porTipo.set(clave, [elemento]);
  }
  const modelos = [...porTipo.values()].map(elementos => {
    const { tipo } = elementos[0];
    // Un line array se carga por cajas y una pantalla por módulos: el conjunto no se cuenta además de sus piezas.
    const arreglos = elementos.flatMap(e => e.arreglo ? [e.arreglo] : []), pantallas = elementos.flatMap(e => e.pantalla ? [e.pantalla] : []);
    const nombre = nombreReferencia(elementos[0]) || (pantallas.length ? NOMBRE_MODULO_LED : tipos[tipo].nombre);
    const unidades = arreglos.length ? arreglos.reduce((suma, a) => suma + a.cajas, 0)
      : pantallas.length ? pantallas.reduce((suma, p) => suma + p.columnas * p.filas, 0) : elementos.length;
    return { tipo, ...tipos[tipo], nombre, elementos, unidades, arreglos, pantallas };
  });
  modelos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es-CO"));
  return (Object.entries(gruposEquipo) as [GrupoEquipo, string][]).flatMap(([grupo, nombre]) => {
    const elementos = modelos.filter(modelo => modelo.grupo === grupo);
    return elementos.length ? [{ grupo, nombre, modelos: elementos, cantidad: elementos.reduce((suma, modelo) => suma + modelo.unidades, 0) }] : [];
  });
}

export function numeroDisponible(plano: Plano): number | undefined {
  const ocupados = new Set([...listaCanales(plano).map(({ entrada }) => entrada.canal), ...plano.canalesVacios ?? []]);
  for (let canal = 1; canal <= MAX_CANAL; canal++) {
    if (!ocupados.has(canal)) return canal;
  }
  return undefined;
}

function leerApariencia(valor: unknown, campo: string): Apariencia {
  const dato = registro(valor, campo + ": apariencia del músico");
  const salida: Apariencia = {};
  const lista = (clave: keyof Apariencia, opciones: readonly string[], nombre: string) => {
    const v = dato[clave];
    if (v === undefined) return;
    if (typeof v !== "string" || !opciones.includes(v)) throw new Error(`${campo}: ${nombre} del músico no reconocido.`);
    (salida as Record<string, string>)[clave] = v;
  };
  lista("piel", Object.keys(tonosPiel), "tono de piel");
  lista("cabello", estilosCabello, "cabello");
  lista("expresion", expresiones, "expresión");
  lista("rostro", formasRostro, "rostro");
  lista("nariz", narices, "nariz");
  lista("labios", formasLabios, "labios");
  lista("ojos", formasOjos, "ojos");
  lista("barba", barbas, "barba");
  lista("colorCabello", Object.keys(coloresCabello), "color de cabello");
  lista("gorro", gorros, "gorro");
  lista("silueta", siluetas, "silueta");
  lista("prenda", prendas, "prenda");
  lista("corte", cortes, "corte de la camisa");
  lista("tela", telas, "tela");
  if (dato.gafas !== undefined) {
    if (typeof dato.gafas !== "boolean") throw new Error(`${campo}: gafas del músico no válidas.`);
    salida.gafas = dato.gafas;
  }
  if (dato.zapatos !== undefined) {
    if (typeof dato.zapatos !== "string" || !(Object.values(coloresZapatos) as string[]).includes(dato.zapatos.toLowerCase()))
      throw new Error(`${campo}: color de zapatos del músico no reconocido.`);
    salida.zapatos = dato.zapatos.toLowerCase();
  }
  for (const [clave, nombre] of [["camisa", "color de camisa"], ["pantalon", "color de pantalón"]] as const) {
    const v = dato[clave];
    if (v === undefined) continue;
    if (typeof v !== "string" || !colorHex.test(v)) throw new Error(`${campo}: ${nombre} del músico no válido.`);
    salida[clave] = v.toLowerCase();
  }
  return salida;
}

function registro(valor: unknown, campo: string): Record<string, unknown> {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) throw new Error(`${campo} debe ser un objeto.`);
  return valor as Record<string, unknown>;
}

function texto(valor: unknown, campo: string, maximo: number): string {
  if (typeof valor !== "string" || valor.length > maximo) throw new Error(`${campo} debe tener hasta ${maximo} caracteres.`);
  return valor;
}

function numero(valor: unknown, campo: string, minimo: number, maximo: number, entero = false): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < minimo || valor > maximo || (entero && !Number.isInteger(valor))) {
    throw new Error(`${campo} debe ser un número ${entero ? "entero " : ""}entre ${minimo} y ${maximo}.`);
  }
  return valor;
}

function lista(valor: unknown, campo: string, maximo: number): unknown[] {
  if (!Array.isArray(valor) || valor.length > maximo) throw new Error(`${campo} debe ser una lista de máximo ${maximo} registros.`);
  return valor;
}

function booleano(valor: unknown, campo: string): boolean {
  if (typeof valor !== "boolean") throw new Error(`${campo} debe estar activado o desactivado.`);
  return valor;
}

function leerRiderPropio(valor: unknown): RiderPropio {
  const base = registro(valor, "El rider");
  return {
    nombre: texto(base.nombre, "El nombre del rider", 120),
    equipos: lista(base.equipos, "Los equipos del rider", MAX_EQUIPOS_RIDER).map((dato, indice) => {
      const campo = `Equipo ${indice + 1} del rider`;
      const equipo = registro(dato, campo);
      const nombre = texto(equipo.nombre, `${campo}: el nombre`, 120);
      if (!nombre.trim()) throw new Error(`${campo}: falta el nombre.`);
      const seccion = seccionesRider.find(s => s === equipo.seccion);
      if (!seccion) throw new Error(`${campo}: sección desconocida.`);
      if (typeof equipo.tipo !== "string" || !Object.hasOwn(tipos, equipo.tipo)) throw new Error(`${campo}: tipo de equipo desconocido.`);
      if (equipo.reserva !== undefined && typeof equipo.reserva !== "boolean") throw new Error(`${campo}: el respaldo debe estar activado o desactivado.`);
      const notas = texto(equipo.notas ?? "", `${campo}: las notas`, 240);
      return { nombre, seccion, tipo: equipo.tipo as Tipo, cantidad: numero(equipo.cantidad, `${campo}: la cantidad`, 1, MAX_CANTIDAD_RIDER, true),
        ...(equipo.reserva ? { reserva: true } : {}), ...(notas ? { notas } : {}) };
    }),
  };
}

export function leerPlano(contenido: string): Plano {
  let datos: unknown;
  try {
    datos = JSON.parse(contenido);
  } catch {
    throw new Error("El archivo no contiene un JSON válido.");
  }

  const base = registro(datos, "El plano");
  if (base.formato !== "msound-stage-plot") throw new Error("El archivo no es un plano de escenario de M-Sound.");
  if (base.version !== 1 && base.version !== 2 && base.version !== 3) throw new Error("Esta edición de M-Sound admite planos de las versiones 1 a 3.");
  const anterior = base.version === 1;
  if (typeof base.rejilla !== "boolean") throw new Error("El ajuste a la rejilla debe estar activado o desactivado.");
  if (base.mostrarMusicos !== undefined && typeof base.mostrarMusicos !== "boolean")
    throw new Error("La opción Músicos del plano debe estar activada o desactivada.");
  const ancho = numero(base.ancho, "El ancho", 1, 100);
  const fondo = numero(base.fondo, "El fondo", 1, 100);
  const publico = base.publico === undefined ? 0 : numero(base.publico, "La zona de público", 0, MAX_PUBLICO);
  // Hasta la versión 2 el espacio a los lados era uno solo para ambos; si llega también por lado, manda el de cada lado.
  const lados = base.lados === undefined ? 0 : numero(base.lados, "El espacio a los lados", 0, MAX_ALREDEDOR);
  const ladoIzquierdo = base.ladoIzquierdo === undefined ? lados : numero(base.ladoIzquierdo, "El espacio a la izquierda", 0, MAX_ALREDEDOR);
  const ladoDerecho = base.ladoDerecho === undefined ? lados : numero(base.ladoDerecho, "El espacio a la derecha", 0, MAX_ALREDEDOR);
  const forma = base.formaPublico === undefined ? "frontal" : formasPublico.find(f => f === base.formaPublico);
  if (!forma) throw new Error("La forma de la zona de público no es válida en esta edición de M-Sound.");
  const formaPublico = forma === "frontal" ? undefined : forma;
  if (base.ladoPublico !== undefined && base.ladoPublico !== "izquierda" && base.ladoPublico !== "derecha")
    throw new Error("El lado del público debe ser izquierda o derecha.");
  const ladoPublico = formasConLado.includes(forma) && base.ladoPublico === "izquierda" ? "izquierda" as const : undefined;
  const anchoPublico = base.anchoPublico === undefined || !formasConAncho.includes(forma) ? 0 : numero(base.anchoPublico, "El ancho del público", 1, MAX_ANCHO_PUBLICO);
  if (base.tipoPublico !== undefined && !esTipoPublico(base.tipoPublico)) throw new Error("El tipo de público debe ser de pie, sentado o en mesas.");
  const tipoPublico = base.tipoPublico;
  const densidadPublico = base.densidadPublico === undefined || !tipoPublico ? 0 : numero(base.densidadPublico, "La densidad del público", MIN_DENSIDAD, MAX_DENSIDAD);
  const pasilloPublico = base.pasilloPublico === undefined ? 0 : numero(base.pasilloPublico, "El pasillo del público", 0, MAX_PASILLO);
  const preferencial = base.preferencial === undefined ? 0 : numero(base.preferencial, "La zona preferencial", 0, MAX_PUBLICO);
  const atras = base.atras === undefined ? 0 : numero(base.atras, "El espacio de atrás", 0, MAX_ALREDEDOR);
  const adelante = base.adelante === undefined ? 0 : numero(base.adelante, "El espacio de adelante", 0, MAX_ALREDEDOR);
  const alturaEscenario = anterior ? 0.65 : numero(base.alturaEscenario, "La altura de la tarima", 0, 3);
  const zonas: Zonas = { ...(publico ? { publico } : {}), ...(publico && formaPublico ? { formaPublico } : {}), ...(publico && ladoPublico ? { ladoPublico } : {}),
    ...(publico && anchoPublico ? { anchoPublico } : {}), ...(publico && tipoPublico ? { tipoPublico } : {}), ...(publico && densidadPublico ? { densidadPublico } : {}),
    ...(publico && pasilloPublico ? { pasilloPublico } : {}), ...(publico && preferencial ? { preferencial } : {}), ...(ladoIzquierdo ? { ladoIzquierdo } : {}), ...(ladoDerecho ? { ladoDerecho } : {}),
    ...(atras ? { atras } : {}), ...(adelante ? { adelante } : {}) };
  const formaTarima = base.forma === undefined ? "rectangular" : formasTarima.find(f => f === base.forma);
  if (!formaTarima) throw new Error("La forma de la tarima no es válida en esta edición de M-Sound.");
  const pasarelas = base.pasarelas === undefined ? [] : lista(base.pasarelas, "Las pasarelas", MAX_PASARELAS).map((dato, indice): Pasarela => {
    const campo = `Pasarela ${indice + 1}`, item = registro(dato, campo), clase = formasPasarela.find(f => f === item.forma);
    if (!clase) throw new Error(`${campo}: forma desconocida.`);
    const desde = item.desde === undefined ? 0 : numero(item.desde, `${campo}: la separación del frente`, 0, MAX_PASARELA);
    return { forma: clase, x: Math.min(ancho, numero(item.x, `${campo}: X`, 0, 100)), ancho: numero(item.ancho, `${campo}: el ancho`, MIN_PASARELA, MAX_PASARELA),
      largo: numero(item.largo, `${campo}: el largo`, MIN_PASARELA, MAX_PASARELA), ...(desde ? { desde } : {}) };
  });
  const tarima: Tarima = { ancho, fondo, ...(formaTarima === "rectangular" ? {} : { forma: formaTarima }), ...(pasarelas.length ? { pasarelas } : {}) };
  const { x0, x1, y0, y1 } = limitesPlano({ ...tarima, ...zonas });
  const ids = new Set<string>();
  const elementos = lista(base.elementos, "Los elementos", MAX_ELEMENTOS).map((dato, indice): Elemento => {
    const campo = `Elemento ${indice + 1}`;
    const item = registro(dato, campo);
    const id = texto(item.id, `${campo}: el ID`, 80);
    if (!id.trim() || ids.has(id)) throw new Error(`${campo}: el ID debe ser único y no puede estar vacío.`);
    ids.add(id);
    if (typeof item.tipo !== "string" || !Object.hasOwn(tipos, item.tipo)) throw new Error(`${campo}: tipo desconocido.`);
    const tipo = item.tipo as Tipo;
    let musico: Musico | undefined;
    if (item.musico !== undefined) {
      const permitida = posturaDeMusico(tipo);
      if (!permitida) throw new Error(`${campo}: este tipo no admite mostrar músico.`);
      const dato = registro(item.musico, campo + ": músico");
      const postura = dato.postura;
      if (postura !== undefined && ((postura !== "pie" && postura !== "sentado") || (permitida !== "ambas" && tipo !== "guitarraClasica" && postura !== permitida)))
        throw new Error(`${campo}: postura del músico no permitida para este instrumento.`);
      if (dato.visible !== undefined && typeof dato.visible !== "boolean")
        throw new Error(`${campo}: el interruptor del músico debe estar activado o desactivado.`);
      musico = {
        ...(dato.visible === undefined ? {} : { visible: dato.visible }),
        ...(postura === undefined ? {} : { postura }),
        ...(dato.interpretacion === undefined ? {} : { interpretacion: leerInterpretacion(dato.interpretacion, campo, tipo) }),
        ...(dato.estatura === undefined ? {} : { estatura: numero(dato.estatura, campo + ": la estatura del músico", estaturaMinima, estaturaMaxima) }),
        ...(dato.apariencia === undefined ? {} : { apariencia: leerApariencia(dato.apariencia, campo) }),
      };
    }
    if (item.saxo !== undefined && (tipo !== "saxofonista" || (item.saxo !== "alto" && item.saxo !== "tenor")))
      throw new Error(`${campo}: selecciona saxo alto o tenor para el saxofonista.`);
    if (item.modeloComercial !== undefined && fichaComercial(item.modeloComercial)?.tipo !== tipo)
      throw new Error(`${campo}: modelo comercial incompatible con el tipo de equipo.`);
    const x = numero(item.x, `${campo}: X`, x0, x1), y = numero(item.y, `${campo}: Y`, y0, y1);
    const medidas = anterior ? medidasIniciales(tipo) : {
      z: numero(item.z, `${campo}: Z`, pisoEn({ ...tarima, alturaEscenario }, x, y), MAX_Z),
      giro: numero(item.giro, `${campo}: el giro`, -360, 360),
      ancho: numero(item.ancho, `${campo}: el ancho`, 0.03, 100),
      fondo: numero(item.fondo, `${campo}: el fondo`, 0.03, 100),
      alto: numero(item.alto, `${campo}: el alto`, 0.03, 100),
    };
    if (tipo === "trompeta" && medidas.ancho === 0.24 && medidas.fondo === 0.63 && medidas.alto === 0.31) {
      [medidas.ancho, medidas.fondo, medidas.alto] = dimensiones.trompeta;
    }
    if (item.rol !== undefined && (!esRolPA(item.rol) || !rolesDe(tipo).includes(item.rol)))
      throw new Error(`${campo}: el rol no corresponde a este equipo.`);
    // El line array siempre trae su configuración; la huella y el alto se recalculan con ella.
    const arreglo = tipo === "lineArray" ? leerArreglo(item.arreglo, campo) : undefined;
    if (item.arreglo !== undefined && !arreglo) throw new Error(`${campo}: solo un line array lleva cajas y ángulos.`);
    if (arreglo) aplicarArreglo(Object.assign(medidas, { arreglo }));
    if (item.pantalla !== undefined && tipo !== "led") throw new Error(`${campo}: solo una pantalla LED lleva módulos.`);
    const pantalla = item.pantalla === undefined ? undefined : leerPantalla(item.pantalla, campo);
    if (pantalla) aplicarPantalla(Object.assign(medidas, { pantalla }));
    let estructura: Elemento["estructura"];
    if (item.estructura !== undefined) {
      const dato = registro(item.estructura, `${campo}: la estructura`);
      const pieza = [...piezasPortico, ...piezasDeAtras, ...piezasIntermedias].find(nombre => nombre === dato.pieza);
      if (tipo !== "truss" || !pieza) throw new Error(`${campo}: la pieza de la estructura no es válida.`);
      estructura = { id: texto(dato.id, `${campo}: el ID de la estructura`, 80), pieza };
    }
    if (item.foto !== undefined && !esFotoLocal(item.foto)) throw new Error(`${campo}: la foto debe ser un JPEG local de hasta ${MAX_FOTO} caracteres.`);
    if (item.fotoPlanta !== undefined && !esFotoLocal(item.fotoPlanta)) throw new Error(`${campo}: la foto de planta debe ser un JPEG local de hasta ${MAX_FOTO} caracteres.`);
    return {
      id,
      tipo,
      ...medidas,
      etiqueta: texto(item.etiqueta, `${campo}: la etiqueta`, MAX_ETIQUETA),
      ...(typeof item.modeloComercial === "string" ? { modeloComercial: item.modeloComercial } : {}),
      ...(item.saxo === "alto" || item.saxo === "tenor" ? { saxo: item.saxo } : {}),
      ...(esRolPA(item.rol) ? { rol: item.rol } : {}),
      ...(musico ? { musico } : {}),
      ...(esFotoLocal(item.foto) ? { foto: item.foto } : {}),
      ...(esFotoLocal(item.fotoPlanta) ? { fotoPlanta: item.fotoPlanta } : {}),
      ...(item.referencia === undefined ? {} : { referencia: texto(item.referencia, `${campo}: la referencia`, 100) }),
      ...(item.vatios === undefined ? {} : { vatios: numero(item.vatios, `${campo}: el consumo`, 0, MAX_VATIOS) }),
      ...(typeof item.circuito === "string" && item.circuito.trim() ? { circuito: texto(item.circuito.trim(), `${campo}: el circuito`, 20) } : {}),
      ...(typeof item.grupo === "string" && item.grupo.trim() ? { grupo: texto(item.grupo.trim(), `${campo}: el grupo`, 40) } : {}),
      ...(estructura?.id.trim() ? { estructura } : {}),
      ...(typeof item.colgadoDe === "string" && item.colgadoDe.trim() ? { colgadoDe: texto(item.colgadoDe, `${campo}: la estructura de la que cuelga`, 80) } : {}),
      ...(arreglo && typeof item.parejaDe === "string" && item.parejaDe.trim() ? { parejaDe: texto(item.parejaDe, `${campo}: el line array del otro lado`, 80) } : {}),
      ...(item.alturaSoporte === undefined ? {} : { alturaSoporte: numero(item.alturaSoporte, `${campo}: la altura del soporte`, 0.05, 3) }),
      x, y,
      notas: texto(item.notas, `${campo}: las notas`, 240),
      entradas: lista(item.entradas, `${campo}: las entradas`, MAX_ENTRADAS).map((dato, indiceEntrada) => {
        const entrada = registro(dato, `${campo}: entrada ${indiceEntrada + 1}`);
        const micro = fichaComercial(entrada.microfono);
        if (entrada.microfono !== undefined && (!micro || tipos[micro.tipo].grupo !== "microfonia"))
          throw new Error(`${campo}: modelo de micrófono desconocido en la entrada.`);
        const patch = entrada.patch === undefined ? undefined : registro(entrada.patch, `${campo}: el patch`);
        const asignacion = patch && { cajaId: texto(patch.cajaId, `${campo}: la caja de escenario`, 80),
          puerto: numero(patch.puerto, `${campo}: el puerto`, 1, MAX_PUERTO, true) };
        if (asignacion && !asignacion.cajaId.trim()) throw new Error(`${campo}: falta la caja de escenario.`);
        return { canal: numero(entrada.canal, `${campo}: el canal`, 1, MAX_CANAL, true), senal: texto(entrada.senal, `${campo}: la señal`, 70),
          ...(asignacion ? { patch: asignacion } : {}),
          ...(typeof entrada.microfono === "string" ? { microfono: entrada.microfono } : {}),
          ...(esPie(entrada.pie) ? { pie: entrada.pie } : {}),
          ...(entrada.fantasma === true ? { fantasma: true } : {}) };
      }),
    };
  });

  const conPatchVigente = soltarPatchSinCaja(elementos);
  const puertosPorCaja = new Map<string, Set<number>>();
  for (const equipo of conPatchVigente) for (const { patch } of equipo.entradas) {
    if (!patch) continue;
    const puertos = puertosPorCaja.get(patch.cajaId) ?? new Set<number>();
    if (puertos.has(patch.puerto)) throw new Error(`Patch duplicado: el puerto ${patch.puerto} ya está asignado en esa caja.`);
    puertos.add(patch.puerto);
    puertosPorCaja.set(patch.cajaId, puertos);
  }

  const cotas = base.cotas === undefined ? undefined : lista(base.cotas, "Las cotas", MAX_COTAS).map((valor, i): CotaPlanta => {
    const campo = `Cota ${i + 1}`;
    const dato = registro(valor, campo);
    const punto = (valor: unknown, nombre: string) => {
      const coordenadas = lista(valor, nombre, 2);
      return [numero(coordenadas[0], nombre + " X", x0, x1), numero(coordenadas[1], nombre + " Y", y0, y1)] as const;
    };
    const cota = { a: punto(dato.a, campo + " A"), b: punto(dato.b, campo + " B") };
    if (longitudCota(cota) < MIN_COTA - 1e-8) throw new Error(`${campo}: los puntos deben estar separados al menos 1 cm.`);
    return cota;
  });
  const ocultarCotas = base.ocultarCotas === undefined ? undefined : booleano(base.ocultarCotas, "Ocultar cotas");
  const ajusteCable = base.cableado === undefined ? undefined : registro(base.cableado, "El cableado");
  const cableado = ajusteCable && {
    margenM: numero(ajusteCable.margenM === undefined ? 1 : ajusteCable.margenM, "El margen de cable", 0, MAX_MARGEN_CABLE),
    visible: booleano(ajusteCable.visible === undefined ? false : ajusteCable.visible, "La capa Cableado"),
  };

  if (base.rider !== undefined && !esRiderBackline(base.rider)) throw new Error("Lista de backline desconocida.");
  const riderPropio = base.riderPropio === undefined ? undefined : leerRiderPropio(base.riderPropio);
  const canalesVacios = base.canalesVacios === undefined ? [] : [...new Set(lista(base.canalesVacios, "Los canales vacíos", MAX_CANAL)
    .map(canal => numero(canal, "El canal vacío", 1, MAX_CANAL, true)))].sort((a, b) => a - b);
  const capas = base.capas === undefined ? undefined : lista(base.capas, "Las capas", Object.keys(gruposEquipo).length).map(capa => {
    if (typeof capa !== "string" || !Object.hasOwn(gruposEquipo, capa)) throw new Error("Capa del escenario desconocida.");
    return capa as GrupoEquipo;
  });
  // Un área que ya no cabe (por ejemplo, tras achicar el escenario) se descarta en vez de impedir abrir el plano.
  let areaImpresion: AreaImpresion | undefined;
  if (base.areaImpresion !== undefined) {
    const dato = registro(base.areaImpresion, "El área de impresión");
    const candidata = { x: dato.x, y: dato.y, ancho: dato.ancho, fondo: dato.fondo } as AreaImpresion;
    if (areaValida(candidata, { ancho, fondo })) areaImpresion = candidata;
  }
  let retardos: AjustesRetardo | undefined;
  if (base.retardos !== undefined) {
    const r = registro(base.retardos, "Los retardos");
    if (Object.keys(r).some(k => !["referencia","grupo","temperatura","margenMs","escucha"].includes(k))) throw new Error("Propiedad de retardos desconocida.");
    const referencia = texto(r.referencia, "El PA de referencia", 80);
    const grupo = texto(r.grupo, "El grupo de retardos", 40);
    const temperatura = numero(r.temperatura, "La temperatura", -273.15, Number.MAX_VALUE);
    const margenMs = numero(r.margenMs, "El margen", 0, Number.MAX_VALUE);
    if (referencia && !elementos.some(e => e.id === referencia && ["pa","sub","monitor","lineArray"].includes(e.tipo))) throw new Error("Referencia de retardo inválida.");
    let escucha: PuntoEscucha | undefined;
    if (r.escucha !== undefined) {
      const punto = registro(r.escucha, "La escucha");
      escucha = { x: numero(punto.x, "La escucha: X", x0, x1), y: numero(punto.y, "La escucha: Y", y0, y1), z: numero(punto.z, "La escucha: Z", MIN_Z_ESCUCHA, MAX_Z) };
    }
    retardos = { referencia, grupo, temperatura, margenMs, ...(escucha ? { escucha } : {}) };
  }
  let energia: AjustesEnergia | undefined;
  if (base.energia !== undefined) {
    const dato = registro(base.energia, "La energía");
    energia = { voltaje: numero(dato.voltaje, "El voltaje", 90, 480), breaker: numero(dato.breaker, "El breaker", 1, 400) };
  }
  if (base.logo !== undefined && !esFotoLocal(base.logo)) throw new Error(`El logo debe ser un JPEG local de hasta ${MAX_FOTO} caracteres.`);
  let recinto: Recinto | undefined;
  if (base.recinto !== undefined) {
    const dato = registro(base.recinto, "El recinto");
    if (!esFotoLocal(dato.imagen, MAX_RECINTO)) throw new Error(`El plano del recinto debe ser un JPEG local de hasta ${MAX_RECINTO} caracteres.`);
    recinto = { imagen: dato.imagen, x: numero(dato.x, "El centro X del recinto", -500, 500), y: numero(dato.y, "El centro Y del recinto", -500, 500),
      ancho: numero(dato.ancho, "El ancho del recinto", 1, 500), giro: numero(dato.giro, "El giro del recinto", -360, 360), opacidad: numero(dato.opacidad, "La opacidad del recinto", 0.1, 1) };
  }
  const textos: NonNullable<Plano["textos"]> = {};
  if (base.textos !== undefined) {
    const dato = registro(base.textos, "Los textos del documento");
    for (const clave of textosDocumento) {
      const valor = dato[clave] === undefined ? "" : texto(dato[clave], `El texto de ${clave}`, MAX_TEXTO_DOCUMENTO);
      if (valor.trim()) textos[clave] = valor;
    }
  }
  const idsSalidas = new Set<string>();
  const salidas = base.salidas === undefined ? [] : lista(base.salidas, "Las salidas", MAX_SALIDAS).map((dato, indice): Salida => {
    const campo = `Salida ${indice + 1}`;
    const item = registro(dato, campo);
    const id = texto(item.id, `${campo}: el ID`, 80);
    if (!id.trim() || idsSalidas.has(id)) throw new Error(`${campo}: el ID debe ser único y no puede estar vacío.`);
    idsSalidas.add(id);
    if (!esTipoSalida(item.tipo)) throw new Error(`${campo}: tipo de salida desconocido.`);
    const vinculo = typeof item.elementoId === "string" && ids.has(item.elementoId) ? { elementoId: item.elementoId } : {};
    if (item.modo !== undefined && !esModoSalida(item.modo)) throw new Error(`${campo}: modo de mezcla desconocido.`);
    const canales = item.canales === undefined ? [] : [...new Set(lista(item.canales, `${campo}: los canales`, MAX_CANAL).map(c => numero(c, `${campo}: cada canal`, 1, MAX_CANAL, true)))].sort((a, b) => a - b);
    return { id, tipo: item.tipo, ...(item.modo ? { modo: item.modo } : {}), ...vinculo, ...(canales.length ? { canales } : {}), nombre: texto(item.nombre, `${campo}: el nombre`, 70), destino: texto(item.destino ?? "", `${campo}: el destino`, 70), notas: texto(item.notas ?? "", `${campo}: las notas`, 240) };
  });
  return {
    formato: base.formato, version: 3, nombre: texto(base.nombre, "El nombre", 120),
    ...(base.hoja === undefined ? {} : { hoja: leerHoja(base.hoja) }),
    ...(base.camaras === undefined ? {} : { camaras: leerCamaras(base.camaras) }),
    alturaEscenario,
    ...tarima, ...zonas, rejilla: base.rejilla, notas: texto(base.notas, "Las notas", 2500), elementos: conPatchVigente,
    ...(riderPropio ? { riderPropio } : esRiderBackline(base.rider) ? { rider: base.rider } : {}),
    ...(canalesVacios.length ? { canalesVacios } : {}),
    ...(capas === undefined ? {} : { capas: [...new Set(capas)] }),
    ...(salidas.length ? { salidas } : {}),
    ...(retardos ? { retardos } : {}),
    ...(energia ? { energia } : {}),
    ...(areaImpresion ? { areaImpresion } : {}),
    ...(cotas?.length ? { cotas } : {}),
    ...(ocultarCotas !== undefined ? { ocultarCotas } : {}),
    ...(base.mostrarMusicos === undefined ? {} : { mostrarMusicos: base.mostrarMusicos }),
    ...(cableado ? { cableado } : {}),
    ...(esFotoLocal(base.logo) ? { logo: base.logo } : {}),
    ...(recinto ? { recinto } : {}),
    ...(Object.keys(textos).length ? { textos } : {}),
  };
}
