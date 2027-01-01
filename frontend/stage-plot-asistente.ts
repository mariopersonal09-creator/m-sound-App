import { elementoBackline, listasBackline } from "./stage-plot-backline.ts";
import { catalogoComercial, luzDeCatalogo, medidasDeFabricante, nombreComercial } from "./stage-plot-marcas.ts";
import { coordenada, elementoNuevo, esRiderBackline, esCubierta, ladosConPublico, limitesPlano, MAX_ALREDEDOR, MAX_ELEMENTOS, MAX_PUBLICO, posturaDeMusico, tipos, type Elemento, type Plano, type RiderBackline, type Tipo } from "./stage-plot-modelo.ts";
import { limitesMontaje } from "./stage-plot-equipo.ts";
import { giroHacia } from "./stage-plot-video.ts";
import { boquillasDe, esEfecto } from "./stage-plot-efectos.ts";
import { modulosDeValla, SECCION_VALLA } from "./stage-plot-estructuras.ts";
import { errorDePantalla, type PantallaLed } from "./stage-plot-modulos.ts";

interface Equipo {
  tipo: Tipo;
  nombre: string;
  crear: () => Elemento;
  rider?: RiderBackline;
  motor?: boolean;
}
interface Pedido {
  equipo: Equipo;
  cantidad: number;
  horizontal: number;
  profundidad: number;
  aLosLados: boolean;
  giro: number; delante?: number;
  /** Una fila de vallas sin medida cubre todo el frente de la tarima. */
  filaEntera?: boolean;
  /** Pedido con «en la tarima»: no sale hacia el público. */
  enTarima?: boolean;
}

export class EquipoSinCatalogo extends Error {}

const limpiar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const plurales: Record<string, string> = { luces: "luz", voces: "voz", monitores: "monitor", amplificadores: "amplificador",
  acordeones: "acordeon", cajones: "cajon", saxofones: "saxofon", timbales: "timbal", moviles: "movil", inalambricos: "inalambrico",
  trombones: "trombon", atriles: "atril", whas: "wash", crahs: "crash",
  subwoofers: "subwoofer", risers: "riser", fills: "fill", sidefills: "sidefill", ears: "ear", seguidores: "seguidor", laterales: "lateral", centrales: "central",
  paneles: "panel", tenores: "tenor" };
function clave(texto: string) {
  return limpiar(texto).replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).map(p => plurales[p] ?? p.replace(/([aeiou])s$/, "$1")).join("");
}
const alias: Partial<Record<Tipo, string[]>> = {
  bombardino: ["eufonio"], voz: ["voz", "micrófono", "micro", "mic", "micrófono vocal", "micrófono de voz", "micrófono para voz", "micrófono para la voz", "micrófono para coros"],
  micInalambrico: ["micrófono inalámbrico"], micAereo: ["overhead"], micInstrumento: ["micrófono de instrumento"],
  micPinza: ["micrófono de clip"], bateria: ["batería acústica"], bateriaMalla: ["batería electrónica", "batería eléctrica"],
  pad: ["pad", "multipad"], bajo: ["bajo eléctrico"], guitarra: ["guitarra eléctrica"], teclado: ["piano", "piano eléctrico"],
  luz: ["luz", "foco"], parLed: ["luz PAR LED", "luz PAR"], beam: ["beam", "luz beam"], wash: ["wash", "luz wash"], monitor: ["monitor de piso", "retorno", "cuña"],
  leko: ["leko", "elipsoidal"], seguidor: ["seguidor de luz"], maquinaHumo: ["máquina de humo", "máquina humo", "hazer", "hazer pro", "haze", "máquina de haze"], consolaLuces: ["consola de luces", "consola de iluminación"],
  pa: ["PA", "altavoz", "parlante"], di: ["DI", "caja directa"], sub: ["subwoofer"], inEar: ["in ear", "in ears", "sistema de in ear"],
  violin: ["violín"], violonchelo: ["chelo", "cello"], contrabajo: ["contrabajo acústico"], guitarraClasica: ["guitarra acústica", "guitarra española"],
  pistaBaile: ["pista"], flauta: ["flauta"], congas: ["conga", "par de congas", "set de congas"], saxofon: ["saxo"], tarima: ["tarima", "riser", "sobretarima"], cajon: ["cajón"], atril: ["atril"], cabezoteBajo: ["amplificador de bajo"], djembe: ["djembe", "djembé", "yembé"], cortinilla: ["cortinilla", "chimes", "bar chimes"],
  saxofonista: ["músico", "músico de saxo", "músico con saxo"],
  led: ["pantalla", "panel de video", "panel LED"], tom: ["tom"], redoblante: ["caja de batería"], campana: ["campana", "juego de campanas"], alfombra: ["alfombra", "alfombra negra", "alfonbra", "alfonbra negra", "tapete", "tapete antideslizante"],
  baseHiHat: ["base hi-hat", "base de hi-hat", "base para hi-hat"], sillaBateria: ["sillín", "sillín de batería"],
  gabineteBajo: ["planta de bajo"], baseTeclado: ["soporte de teclado", "soporte de teclado doble", "soporte para teclado doble"],
  baseCongas: ["soporte doble para congas", "lp290b soporte doble para congas", "soporte de congas"], basePlatillo: ["base de platillo", "bases de platillos", "base para platillo"],
  casaConsolas: ["house mix", "foh"], camaraVideo: ["cámara"], switcher: ["switcher", "mezclador de video", "consola de video", "mixer de video"],
  tomPiso: ["tom de piso", "tom floor", "tom piso"],
  blinder: ["mini bruto", "mini brutos", "minibruto"], escalera: ["escalera", "escaleras"],
};
const indice = new Map<string, Equipo[]>();
function registrar(equipo: Equipo, nombres: string[]) {
  for (const k of new Set(nombres.map(clave).filter(Boolean))) indice.set(k, [...indice.get(k) ?? [], equipo]);
}
for (const tipo of Object.keys(tipos) as Tipo[]) {
  const nombre = tipos[tipo].nombre;
  registrar({ tipo, nombre, crear: () => elementoNuevo(tipo, 0, 0) }, [nombre, ...alias[tipo] ?? []]);
}
// Un side fill no tiene figura propia: es una caja PA con su nombre.
registrar({ tipo: "pa", nombre: "Side fill", crear: () => ({ ...elementoNuevo("pa", 0, 0), etiqueta: "Side fill" }) }, ["side fill", "sidefill"]);
// Lo que un rider nombra distinto y no tiene figura propia entra con la figura más parecida y su nombre.
const conNombre: [Tipo, string, string[]][] = [
  ["guacharaca", "Güira", ["güira", "guira"]], ["voz", "Coro", ["coro"]],
  ["platillo", "Crash", ["crash", "platillo crash"]], ["platillo", "China", ["china", "chaina", "platillo china"]],
  ["platillo", "Ride", ["ride", "platillo ride"]], ["platillo", "Splash", ["splash", "platillo splash"]],
  ["sub", "Sub side fill", ["sub side fill", "subs side fill", "sub de side fill", "subs de side fill", "subwoofer side fill", "subwoofer de side fill"]],
  ["otro", "Consola de monitores", ["consola de monitores", "consola monitores"]], ["otro", "Consola de sonido", ["consola de sonido", "consola de audio", "consola de sala"]],
  ["micInstrumento", "Ambiente", ["micrófono de ambiente", "micrófono ambiente", "mic de ambiente", "mic ambiente"]],
  ["maquinaHumo", "Humo bajo", ["humo bajo", "máquina humo bajo", "máquina de humo bajo"]],
  ["energia", "Regleta", ["regleta", "multitoma"]], ["gabineteBajo", "Equipo de bajo", ["equipo de bajo"]], ["gabineteBajo", "Equipo de bajo Ampeg", ["equipo de bajo ampeg"]],
  ["pa", "Front fill", ["front fill", "frontfill", "cabina front"]], ["parLed", "Opti Par", ["opti par", "opti pares"]],
  ["barraLed", "Estrobo", ["estrobo", "strober", "strobe", "estrobos"]],
  ["guitarraClasica", "Guitarra electroacústica", ["guitarra electroacústica"]],
  ["guitarraClasica", "Guitarra acústica Taylor", ["taylor", "guitarra taylor", "guitarra acústica taylor", "guitarra electroacústica taylor"]],
  ["guitarraClasica", "Guitarra acústica Martin", ["guitarra martin", "guitarra acústica martin", "guitarra electroacústica martin"]],
  ["ampliGuitarra", "Roland JC-120", ["amplificador roland jc 120", "roland jc 120"]],
  ["otro", "Silla", ["silla"]], ["otro", "Banquillo de piano", ["banquillo", "banquillo de piano", "banquillo para piano", "banquillo para el piano"]],
  ["trompeta", "Flicorno", ["flicorno", "fliscorno"]], ["trombon", "Trombón bajo", ["trombón bajo"]],
  ["saxofon", "Saxofón barítono", ["saxofón barítono", "saxo barítono"]], ["monitor", "Drum fill", ["drum fill", "drumfill"]],
  ["wash", "Cabeza móvil", ["cabeza móvil"]],
  ["wash", "", ["móvil wash", "móvil led wash", "móvil wash led"]], ["beam", "", ["móvil beam"]],
  ["tom", "", ["tom con base alta"]], ["led", "", ["pantalla de led", "pantalla lateral", "pantalla de led lateral", "pantalla lateral de led"]],
];
for (const [tipo, etiqueta, nombres] of conNombre)
  registrar({ tipo, nombre: etiqueta || tipos[tipo].nombre, crear: () => ({ ...elementoNuevo(tipo, 0, 0), ...(etiqueta ? { etiqueta } : {}) }) }, nombres);
// «Voz líder» nombra a quien canta; «voz», solo el micrófono.
registrar({ tipo: "voz", nombre: "Voz líder", crear: () => ({ ...elementoNuevo("voz", 0, 0), etiqueta: "Voz líder", musico: {} }) },
  ["voz líder", "voz principal", "líder", "cantante líder", "cantante principal", "lead vocal"]);
for (const saxo of ["alto", "tenor"] as const) {
  const nombre = "Saxofonista con saxo " + saxo;
  registrar({ tipo: "saxofonista", nombre, crear: () => ({ ...elementoNuevo("saxofonista", 0, 0), saxo }) },
    [nombre, "saxofón " + saxo, "saxo " + saxo, "saxofonista " + saxo, "saxofonista con saxofón " + saxo, "músico con saxo " + saxo, "músico con saxofón " + saxo]);
}
for (const ficha of catalogoComercial) {
  const nombre = nombreComercial(ficha);
  const equipo = { tipo: ficha.tipo, nombre, crear: () => ({ ...elementoNuevo(ficha.tipo, 0, 0), ...(tipos[ficha.tipo].grupo === "iluminacion" ? { ...medidasDeFabricante[nombre], etiqueta: nombre } : {}), modeloComercial: nombre }) };
  const referencias = [nombre, ficha.modelo, ...ficha.modelo.match(/\bPAC112V\b/g) ?? []];
  const descripciones = [tipos[ficha.tipo].nombre, ...alias[ficha.tipo] ?? [], ...ficha.tipo === "guitarraClasica" ? ["guitarra electroacústica"] : []];
  registrar(equipo, [...referencias, ...descripciones.flatMap(tipo => referencias.map(ref => tipo + " " + ref))]);
}
registrar(indice.get(clave("Fender Stratocaster"))![0], ["strato", "strat", "guitarra strato", "guitarra strat", "guitarra eléctrica strato", "fender strato", "fender strat"]);
for (const rider of Object.keys(listasBackline).filter(esRiderBackline)) for (const ficha of listasBackline[rider].equipos) {
  if (ficha.reserva) continue;
  const nombres = [ficha.nombre];
  const marca = /\b(Yamaha|DW|Ampeg|Fender|Sabian|LP)\b/i.exec(ficha.nombre);
  if (marca) {
    nombres.push(ficha.nombre.slice(marca.index));
    const modelo = ficha.nombre.slice(marca.index + marca[0].length).trim();
    if (modelo && !/^(?:para|de|con)\b/i.test(modelo)) nombres.push(modelo);
  }
  if (ficha.modelo === "yamaha") nombres.push("Yamaha Live Custom", "Yamaha Live Custom Oak");
  if (ficha.modelo === "lp290b") nombres.push("congas LP Classic con LP290B");
  registrar({ tipo: ficha.tipo, nombre: ficha.nombre, rider, crear: () => elementoBackline(rider, ficha, 0, 0) }, nombres);
}

const numeros: Record<string, number> = { un: 1, uno: 1, una: 1, unos: 1, unas: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
  ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, veinte: 20 };
const cantidadInicial = new RegExp("^(" + Object.keys(numeros).join("|") + "|[0-9]+)(?:\\s*[x×]\\s*|\\s+)", "i");
const prefijo = /^(?:(?:por favor|necesito|quiero|quisiera|me gustaria|que|me|tambien|haya|agrega(?:r|me|s)?|anade(?:me)?|anadir|anadas|agregues|coloca(?:r|me)?|coloques|pon(?:er|me)?|pongas|incluy[ea]|ubica|monta|el|la|los|las)\s+)+/;
const tipoPrevio = /^(microfonos?|micros?|mics?|baterias?|teclados?|trompetas?|guitarras?|bajos?|acordeones?|acordeon|congas?|pads?|multipads?)\s+/;

function buscar(nombre: string, rider?: RiderBackline) {
  const consulta = (s: string) => {
    const opciones = indice.get(clave(s)) ?? [];
    return opciones.find(e => rider && e.rider === rider) ?? opciones.find(e => !e.rider) ?? opciones[0];
  };
  const porMarca = /^(?:(.+?)\s+)?(shure|sennheiser|akg|dpa|telefunken|roland|yamaha|hohner|dw|ampeg|lp|sabian|fender)$/.exec(nombre);
  if (porMarca) {
    const familia = porMarca[1] ? consulta(porMarca[1]) : undefined;
    // Un rider escribe «crash Sabian» sin más: entra el platillo con su nombre, sin pedir la referencia.
    if ((familia || !porMarca[1]) && !PLATILLOS.has(familia?.nombre ?? "")) {
      const opciones = new Map<string, Equipo>();
      for (const lista of indice.values()) for (const e of lista) {
        const coincideTipo = !familia || e.tipo === familia.tipo ||
          (familia.tipo === "voz" && tipos[e.tipo].grupo === "microfonia") ||
          (familia.tipo === "bateria" && ["bateriaMalla", "bateriaCompacta"].includes(e.tipo));
        if (coincideTipo && limpiar(e.nombre).split(/[^a-z0-9]+/).includes(porMarca[2]) &&
          (!opciones.has(clave(e.nombre)) || (rider && e.rider === rider))) opciones.set(clave(e.nombre), e);
      }
      const propias = [...opciones.values()].filter(e => rider && e.rider === rider);
      if (propias.length === 1) return propias[0];
      if (opciones.size === 1) return [...opciones.values()][0];
      // Si lo escrito es el nombre completo de una de ellas, no hay duda.
      if (opciones.size > 1 && !consulta(nombre)) throw new Error("Especifica la referencia. Por ejemplo, " + [...opciones.values()].slice(0, 4).map(e => e.nombre).join(", ") + ".");
    }
  }
  const exacto = consulta(nombre);
  if (exacto) return exacto;
  const pref = tipoPrevio.exec(nombre);
  if (!pref) return;
  const modelo = consulta(nombre.slice(pref[0].length));
  const familia = consulta(pref[1]);
  if (modelo && familia && (modelo.tipo === familia.tipo ||
    (familia.tipo === "voz" && tipos[modelo.tipo].grupo === "microfonia") ||
    (familia.tipo === "bateria" && ["bateriaCompacta", "bateriaMalla"].includes(modelo.tipo)))) return modelo;
}

const marcas = "(?:lp ?\\d+(?:\\/\\d+)?[a-z]?|lp|yamaha|yamaya|dw|mapex|sabian|zildjian|ampeg|hercules|meyer(?: sound)?|radial(?: j ?\\d+)?|grand ?ma ?\\d?)";
const pulgadas = "\\d+\\s*(?:''|’’|″|”|\"|'|’|pulgadas\\b)";
const soloAdornos = new RegExp(`^(?:(?:${marcas}(?![a-z0-9])|${pulgadas})\\s*)+$`);
/** Quita tamaños, marcas y calificativos: «timbal LP14/15» → «timbal». No corta si detrás viene otro equipo. */
function sinAdornos(texto: string): string {
  const sinTamano = texto.replace(new RegExp(pulgadas, "g"), " ").replace(/\s+/g, " ").trim();
  const corte = new RegExp(`\\s+(?:${marcas}|estereo|negr[oa]|frontales|originales|central|centrales|de \\d+(?:[.,]\\d+)? de ancho|de \\d+x\\d+|de \\d+ bombillas?)(?![a-z0-9])`).exec(sinTamano);
  if (!corte) return sinTamano;
  return /\s(?:y|mas|con(?=\s+(?:un|una|dos|tres|\d)))\s|\+/.test(sinTamano.slice(corte.index)) ? sinTamano : sinTamano.slice(0, corte.index);
}

/** Las luces que un rider pide por marca y modelo entran con la figura de su clase y el nombre escrito. */
const lucesPorModelo: [Tipo, string][] = [
  ["beam", "(?:mega)?pointe|sharpy"], ["wash", "mac ?101|mac aura|led ?wash|spiider"], ["parLed", "six ?par"],
  ["blinder", "(?:cuepix )?blinder"], ["barraLed", "atomic"], ["maquinaHumo", "zr ?-?44"],
];
const marcasDeLuz = "(?:(?:robe|robin|martin|jem|elation|clay ?paky)\\s+)*";

/** El texto tal como se escribió, con sus tildes y mayúsculas. */
function comoSeEscribio(texto: string, fuente: string) {
  const pos = limpiar(fuente).indexOf(texto);
  return pos < 0 ? texto : fuente.slice(pos, pos + texto.length);
}

/** Cómo nombran los riders cada efecto. Lo que sigue (gas, colores, duración, carga) queda en las notas. */
const efectosDeRider: [Tipo, RegExp][] = [
  ["cilindroCO2", /^(?:cilindros?|pipetas?|botellas?|tanques?|balas?)\b(?=.*\bco2\b)/],
  ["criojet", /^(?:cr[iy]o ?jets?|co2 ?jets?|jets? de co2|chorros? de co2)\b/],
  ["lanzallamas", /^(?:lanza ?llamas?|flame ?maniati?cs?|flame ?maniacs?|flame ?(?:jet|thrower|projector)s?|maquinas? de fuego)\b/],
  ["chispas", /^(?:spark ?ul(?:ar|a)s?|(?:maquinas? de )?chispas?(?: frias?)?|chisperos?|cold sparks?|pirotecnia fria)\b/],
  ["canonConfeti", /^canon(?:es)? (?:de )?(?:streamers?|confett?i|serpentinas?|papel(?: metalizado)?)\b/],
  ["venturi", /^(?:ventur(?:i|y)(?:e?s)?|sopladora?s? de papel|maquinas? de (?:papel|confett?i))\b/],
  ["pirotecnia", /^(?:gerbs?|minas?|comets?|cometas? de polvora|cascadas?|volcan(?:es)?|fuentes? de polvora|polvora|pirotecnia)\b/],
];
const nombreDePirotecnia: [RegExp, string][] = [[/^gerb/, "Gerb"], [/^mina/, "Mina"], [/^comet/, "Comet"], [/^cascada/, "Cascada"], [/^volcan/, "Volcán"]];
function leerEfecto(texto: string, fuente: string): Equipo | undefined {
  for (const [tipo, patron] of efectosDeRider) {
    const m = patron.exec(texto);
    if (!m) continue;
    const resto = texto.slice(m[0].length).trim();
    // «Criojet y 2 monitores» son dos equipos: aquí solo entra lo que describe al efecto.
    if (/(?:^|\s)(?:y|mas)\s|\+/.test(resto)) return;
    const base = elementoNuevo(tipo, 0, 0), dobles = /^dobles?\b/.test(resto), chorros = /\bde (\d+) (?:chorros|bocas|salidas|cabezas)\b/.exec(resto);
    const bocas = chorros ? Math.min(12, Number(chorros[1])) : dobles ? 2 : 1;
    const ancho = +(base.ancho * Math.max(1, bocas)).toFixed(3), varias = bocas > 1 && boquillasDe({ tipo, ancho }) === bocas;
    const propio = nombreDePirotecnia.find(([r]) => tipo === "pirotecnia" && r.test(texto))?.[1] ?? tipos[tipo].nombre;
    // Una mina roja de 30 m y una verde de 15 m son cargas distintas: la pirotecnia conserva lo que dice el rider.
    const carga = tipo === "pirotecnia" && resto ? comoSeEscribio(texto, fuente).split(/\s+/).slice(1).join(" ").replace(/[()]/g, "").replace(/\bmetros\b/gi, "m").replace(/\bsegundos?\b/gi, "s").trim().slice(0, 40) : "";
    const nombre = carga ? `${propio} ${carga}` : varias ? `${propio} ${bocas === 2 ? "doble" : `de ${bocas} bocas`}` : propio;
    return { tipo, nombre, crear: () => ({ ...elementoNuevo(tipo, 0, 0), ...(varias ? { ancho } : {}), ...(nombre === tipos[tipo].nombre ? {} : { etiqueta: nombre }),
      ...(resto ? { notas: ("Rider: " + comoSeEscribio(texto, fuente)).slice(0, 240) } : {}) }) };
  }
}

/** Carpas, cámaras y mezclador de video como los escribe un rider. Lo que describe al equipo queda en las notas. */
function leerVideoYCarpa(texto: string, fuente: string): Equipo | undefined {
  const casa = /^(?:carpas?\b.*\b(?:house ?mix|foh|consolas?|control)\b|(?:house ?mix|foh)\s+con\s+(?:su\s+)?carpa\b|(?:sobre ?)?tarimas?\s+(?:para|de|del)\s+(?:el\s+)?(?:house ?mix|foh)\b.*\bcarpa\b)/;
  const cerrada = /^(?:areas?\s+de\s+trabajo\s+con\s+(?:su\s+)?)?carpas?\b.*(?:\b(?:en)?cerrad[ao]s?\b|\bencerramiento\b|\bcon\s+paredes\b)/;
  const camara = /^camaras?\b(?!\s+(?:de\s+(?:humo|frio|gas)|fotografica|web|termica|negra))/, mezclador = /^(?:switchers?|(?:mezclador(?:a|es)?|consolas?|mixers?)\s+de\s+video|video\s?(?:switcher|mixer)s?)\b/;
  const par = ([["casaConsolas", casa], ["carpaCerrada", cerrada], ["camaraVideo", camara], ["switcher", mezclador]] as const).find(([, r]) => r.test(texto));
  if (!par) return;
  const [tipo, patron] = par, resto = texto.slice(patron.exec(texto)![0].length).trim();
  // «Cámara y switcher» son dos equipos; «con 4 canales y una entrada SDI» describe a uno.
  const suelto = resto.replace(/\bcon\s+(?:un\s+)?(?:minimo\s+|al menos\s+)?(?:de\s+)?(?:\d+|dos|tres|cuatro|seis|ocho)\s+(?:canales|entradas|salidas)\b.*$/, "");
  if (/(?:^|\s)(?:y|mas)\s|\+/.test(suelto)) return;
  return { tipo, nombre: tipos[tipo].nombre, crear: () => ({ ...elementoNuevo(tipo, 0, 0), ...(resto ? { notas: ("Rider: " + comoSeEscribio(texto, fuente)).slice(0, 240) } : {}) }) };
}

const CASA_A = 20, CAMARA_CENTRAL_A = 12, CAMARA_LATERAL_A = 6;
/** Hasta dónde puede ir algo entre el público sin agrandar el que ya se dibujó. */
const dentroDelPublico = (plano: Plano, distancia: number, fondo: number) =>
  ladosConPublico(plano).delante && plano.publico && plano.publico > 6 ? Math.min(distancia, plano.publico - fondo / 2) : distancia;
const enElControl = (e: Elemento) => (e.tipo === "casaConsolas" || e.tipo === "consolaLuces") && e.y < -4;
/** Corre el equipo hacia los lados, lo menos posible, hasta que no pise a otro. */
function correrALibre(e: Elemento, x: number, y: number, plano: Plano, ocupados: readonly Elemento[]) {
  const libre = (cx: number) => ocupados.every(o => Math.abs(o.x - cx) >= (o.ancho + e.ancho) / 2 + 0.1 || Math.abs(o.y - y) >= (o.fondo + e.fondo) / 2 + 0.1);
  const { x0, x1 } = limitesPlano(plano);
  for (let i = 0; i <= 120; i++) {
    const cx = +(x + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.25).toFixed(3);
    if (cx >= x0 + e.ancho / 2 && cx <= x1 - e.ancho / 2 && libre(cx)) { e.x = cx; e.y = y; return; }
  }
  e.x = x; e.y = y;
}
/** Las cámaras van entre el público y miran a la tarima: una central, junto al control, y las demás a los lados. El switcher, al lado de la consola de luces o de la casa de consolas. */
function ubicarVideo(e: Elemento, pedido: Pedido, unidad: number, plano: Plano, ocupados: readonly Elemento[]) {
  const control = ocupados.find(o => o.tipo === "consolaLuces" && enElControl(o)) ?? ocupados.find(enElControl);
  if (e.tipo !== "camaraVideo") {
    if (control) correrALibre(e, control.x + (control.ancho + e.ancho) / 2 + 0.25, control.y, plano, ocupados);
    return;
  }
  const central = pedido.delante ?? (control ? -control.y : dentroDelPublico(plano, CAMARA_CENTRAL_A, e.fondo));
  const lateral = pedido.delante ?? Math.min(CAMARA_LATERAL_A, +(central * 0.6).toFixed(2));
  const lado = pedido.horizontal < 0.5 ? -1 : pedido.horizontal > 0.5 ? 1 : 0, puesto = pedido.aLosLados || pedido.cantidad === 2 ? unidad + 1 : unidad;
  const { ancho } = plano, aUnLado = (s: number) => s < 0 ? ancho * 0.08 : ancho * 0.92;
  // Un pedido con más de tres pone el resto en el foso, contra la tarima.
  if (pedido.profundidad < 0.5 && !lado || puesto > 2)
    correrALibre(e, ancho * (puesto > 2 ? (puesto - 2) / (pedido.cantidad - 2) : (unidad + 1) / (pedido.cantidad + 1)), -1.1, plano, ocupados);
  else if (lado || puesto) correrALibre(e, aUnLado(lado || (puesto === 1 ? -1 : 1)), -lateral, plano, ocupados);
  else correrALibre(e, ancho / 2, -central, plano, ocupados);
  e.giro = pedido.giro || giroHacia(e.x, e.y, [ancho / 2, plano.fondo * 0.35]);
}

const VALLA_A = 2;
/** «Vallas frente a tarima a dos metros», «valla de 16 m», «barricada tipo mojo»: va delante de la tarima, hacia el público. */
function leerValla(texto: string, unidades = 0) {
  const largoAntes = /^(\d+(?:[.,]\d+)?)\s*(?:metros?|mts?|m)\s+(?:de\s+)?(?=vallas?\b|barricadas?\b)/.exec(texto);
  const frase = largoAntes ? texto.slice(largoAntes[0].length) : texto;
  const m = /^(?:(?:muro|barrera)s? de contencion(?: o (?:vallas?|barricadas?))?|vallas?|barricadas?)\b/.exec(frase);
  if (!m) return;
  let resto = frase.slice(m[0].length);
  if (/(?:^|\s)(?:y|mas)\s|\+/.test(resto)) return;
  const tipo: Tipo = /\b(?:peatonal(?:es)?|cerramiento|perimetral(?:es)?|policia|separador[ae]?s?)\b/.test(resto) ? "vallaPeatonal" : "vallaPublico";
  const decimal = (s: string) => numeros[s] ?? Number(s.replace(",", "."));
  const aDistancia = new RegExp(`\\ba\\s+(?:una distancia de\\s+)?(\\d+(?:[.,]\\d+)?|${Object.keys(numeros).join("|")})\\s*(?:metros?|mts?|m)\\b`).exec(resto);
  if (aDistancia) resto = resto.replace(aDistancia[0], " ");
  // «de 1,20 m de altura» no es el largo.
  const altura = /\bde\s+(\d+(?:[.,]\d+)?)\s*(?:metros?|mts?|m)\s+de\s+alt(?:o|ura)\b/.exec(resto);
  if (altura) resto = resto.replace(altura[0], " ");
  const largo = /\bde\s+(\d+(?:[.,]\d+)?)\s*(?:metros?|mts?|m)\b/.exec(resto);
  const pedido = largoAntes?.[1] ?? largo?.[1], delante = aDistancia ? decimal(aDistancia[1]) : VALLA_A, alto = altura ? decimal(altura[1]) : undefined;
  if (pedido !== undefined && !(decimal(pedido) >= 1 && decimal(pedido) <= 30)) throw new Error("Usa vallas de 1 a 30 m de largo.");
  if (!(delante >= 0 && delante <= 30)) throw new Error("Usa vallas a 30 m o menos de la tarima.");
  if (alto !== undefined && !(alto >= .5 && alto <= 3)) throw new Error("Usa vallas de 0,5 a 3 m de alto.");
  const seccion = tipo === "vallaPublico" ? SECCION_VALLA : 2.3;
  // Varias vallas pedidas por número van unidas: son una sola fila con esas secciones.
  if (unidades * seccion > 30) throw new Error(`Usa filas de hasta ${Math.floor(30 / seccion)} vallas.`);
  const ancho = pedido !== undefined ? decimal(pedido) : unidades > 1 ? +(unidades * seccion).toFixed(3) : undefined;
  const secciones = ancho === undefined ? 1 : tipo === "vallaPublico" ? modulosDeValla(ancho) : Math.max(1, Math.round(ancho / seccion));
  const equipo: Equipo = { tipo, nombre: tipos[tipo].nombre + (ancho ? ` de ${String(+ancho.toFixed(1)).replace(".", ",")} m` : ""),
    crear: () => ({ ...elementoNuevo(tipo, 0, 0), ...(alto ? { alto } : {}), ...(ancho ? { ancho, notas: `${secciones} ${secciones === 1 ? "sección" : "secciones"}.` } : {}) }) };
  return { equipo, delante, filaEntera: !unidades && ancho === undefined };
}

const sitioDePuente: [RegExp, string, number][] = [[/front|frente/, "de frente", 0.05], [/cenital|centr|medio/, "cenital", 0.5], [/back|contra|fondo|atras|traser/, "de fondo", 0.95]];
const ALTURA_DE_PUENTE = 6;
/** «Puente de front de 12 mts»: un truss en alto. Devuelve también en qué parte del fondo va. */
function leerPuente(texto: string) {
  const m = /^(?:puentes?|truss|vigas?)(?:\s+de\s+(?:luces|truss))?(?:\s+(?:de\s+|del\s+|al\s+)?(front(?:al)?|frente|cenital|central|centro|medio|back|contra|fondo|atras|traser[oa]))?(?:\s+de)?\s+(\d+(?:[.,]\d+)?)\s*(?:metros?|mts?|m)$/.exec(texto);
  if (!m) return;
  const ancho = Number(m[2].replace(",", "."));
  if (!(ancho >= 1 && ancho <= 30)) throw new Error("Usa puentes de 1 a 30 m de largo.");
  const sitio = m[1] ? sitioDePuente.find(([r]) => r.test(m[1])) : undefined;
  const nombre = sitio ? "Puente " + sitio[1] : "Puente";
  const equipo: Equipo = { tipo: "truss", nombre: `${nombre} de ${m[2].replace(".", ",")} m`,
    crear: () => ({ ...elementoNuevo("truss", 0, 0), etiqueta: nombre, ancho, z: ALTURA_DE_PUENTE, notas: `Altura supuesta: ${ALTURA_DE_PUENTE} m.` }) };
  return { equipo, profundidad: sitio?.[2] ?? 0.5 };
}

const PLATILLOS: ReadonlySet<string> = new Set(["Crash", "China", "Ride", "Splash"]);
const deBateria: ReadonlySet<Tipo> = new Set<Tipo>(["bombo", "redoblante", "tom", "tomPiso", "platillo", "hiHat"]);
/** Lo que un rider escribe con número de pieza, medida, base, destinatario o marca de luz. */
function comoEnUnRider(texto: string, fuente: string, rider?: RiderBackline): Equipo | undefined {
  const con = (base: Equipo, etiqueta: string, notas = ""): Equipo =>
    ({ ...base, nombre: etiqueta, crear: () => ({ ...base.crear(), etiqueta, ...(notas ? { notas } : {}) }) });
  for (const [tipo, modelos] of lucesPorModelo) {
    const m = new RegExp(`^(?:${marcasDeLuz})(?:${modelos})(?:\\s+(?:ip|ww|cw|led|bsw|xb|\\d)[a-z0-9]*){0,2}$`).exec(texto);
    if (!m) continue;
    // Si está en el catálogo, entra con sus medidas de fábrica: de ellas depende cuántas caben en un truss.
    const modelo = luzDeCatalogo(texto);
    return con({ tipo, nombre: texto, crear: () => ({ ...elementoNuevo(tipo, 0, 0), ...(modelo ? { ...medidasDeFabricante[modelo], modeloComercial: modelo } : {}) }) }, comoSeEscribio(texto, fuente));
  }
  const motor = /^motor(?:es)?(?:\s+de\s+(\d+(?:[.,]\d+)?)\s*(?:toneladas?|ton|t))?$/.exec(texto);
  if (motor) {
    const etiqueta = motor[1] ? `Motor ${motor[1].replace(".", ",")} t` : "Motor";
    return { tipo: "otro", nombre: etiqueta, motor: true, crear: () => ({ ...elementoNuevo("otro", 0, 0), etiqueta, ancho: 0.35, fondo: 0.25, alto: 0.6 }) };
  }
  // «Monitores para el líder»
  const para = /^(monitor(?:es)?(?: de piso)?|cunas?|retornos?|in ears?)\s+(?:para|de)\s+(?:el |la |los |las )?([a-z][a-z ]{1,29})$/.exec(texto);
  if (para && !/\s(?:y|con|mas)\s/.test(para[2])) {
    const base = buscar(para[1], rider);
    if (base) return con(base, `${base.tipo === "inEar" ? "In-ear" : "Monitor"} ${comoSeEscribio(para[2], fuente)}`);
  }
  const medida = new RegExp(`(?:\\bde\\s+)?(\\d+(?:[.,]\\d+)?)\\s*(?:''|’’|″|”|"|'|’|pulgadas\\b)`).exec(texto);
  const base = /\s+con\s+(?:su\s+)?(?:stand|base|soporte)$/;
  let pieza = (medida ? texto.replace(medida[0], " ") : texto).replace(/\s+/g, " ").trim();
  const conBase = base.test(pieza);
  pieza = pieza.replace(base, "");
  const numero = /^tom\s+([1-9])$/.exec(pieza);
  if (numero) pieza = "tom";
  if (!medida && !conBase && !numero) return;
  const equipo = buscar(pieza, rider);
  if (!equipo || !deBateria.has(equipo.tipo)) return;
  return con(equipo, [numero ? "Tom " + numero[1] : equipo.nombre, medida ? medida[1].replace(".", ",") + "″" : ""].filter(Boolean).join(" "),
    conBase ? "Rider: con base." : "");
}

/** «9,60 x 4,80», con alto opcional: «… x 60 cm». */
const medidasDeTarima = /(?:\bde\s+)?(\d+(?:[.,]\d+)?)\s*(?:(?:metros|mts?|m)\b\s*)?(?:de\s+ancho\s*)?(?:x|×|\bpor\b)\s*(\d+(?:[.,]\d+)?)(?:\s*(?:metros|mts?|m)\b)?(?:\s*de\s+(?:alto|fondo)\b)?(?:\s*(?:x|×|\bpor\b)\s*(\d+(?:[.,]\d+)?)(?:\s*(cm|metros|mts?|m)\b)?)?/;

/** Los módulos que dan justo la medida escrita, lo más cerca posible de 50 cm. Sin ellos la app la cambiaría por la de catálogo. */
function modulosPara(ancho: number, alto: number): PantallaLed | undefined {
  for (const lado of [0.5, 1, 1.5, 2]) {
    const columnas = Math.max(1, Math.round(ancho / lado)), filas = Math.max(1, Math.round(alto / lado));
    const pantalla = { columnas, filas, modulo: { ancho: +(ancho / columnas).toFixed(4), alto: +(alto / filas).toFixed(4) } };
    if (!errorDePantalla(pantalla)) return pantalla;
  }
}

/** Separa las medidas de una tarima para que sus números no se lean como cantidad ni como nombre. */
function leerMedidas(texto: string) {
  // En una pantalla los dos números son ancho y alto.
  const pantalla = /\bpantallas?\b/.test(texto) ? medidasDeTarima.exec(texto) : null;
  if (pantalla) {
    const [ancho, alto] = [pantalla[1], pantalla[2]].map(s => Number(s.replace(",", ".")));
    if (!(ancho >= .5 && ancho <= 30 && alto >= .5 && alto <= 15)) throw new Error("Usa pantallas de 0,5 a 30 m de ancho y de 0,5 a 15 m de alto.");
    return { texto: texto.slice(0, pantalla.index) + " " + texto.slice(pantalla.index + pantalla[0].length), medidas: { ancho, alto } };
  }
  const esAlfombra = /\b(?:tapete|alfombra|alfonbra)s?\b/.test(texto);
  if (esAlfombra) texto = texto.replace(/\s+para\s+(?:la\s+)?bateria\b/, " ");
  const esTarima = esAlfombra || /\b(?:riser|sobretarima|tarima|carpa|house mix|foh)s?\b/.test(texto);
  // «10,80 por 2,40 mts a 1 mt de alto»
  if (esTarima) texto = texto.replace(/\ba\s+(\d+(?:[.,]\d+)?)\s*(cm|metros?|mts?|m)\s+de\s+alto\b/, (_, v: string, u: string) => `x ${v} ${u === "cm" ? "cm" : "m"}`);
  // «2,40 x 4,80 a 0,50»: el alto, al final.
  // En una carpa, «a 30 metros» es la distancia a la tarima.
  if (esTarima && !/\b(?:carpas?|house mix|foh)\b/.test(texto)) texto = texto.replace(/(x\s*\d+(?:[.,]\d+)?(?:\s*(?:metros|mts?|m))?)\s+a\s+(?:(\d+(?:[.,]\d+)?)\s*(cm|metros?|mts?|m)|([0-2][.,]\d+))$/,
    (_, antes: string, v: string | undefined, u: string, decimal: string) => `${antes} x ${v ?? decimal} ${u === "cm" ? "cm" : "m"}`);
  const m = esTarima ? medidasDeTarima.exec(texto) : null;
  if (!m) return { texto };
  const numero = (s: string) => Number(s.replace(",", "."));
  const [ancho, fondo] = [numero(m[1]), numero(m[2])];
  // En un rider el alto suele venir en centímetros y sin unidad: «9,60 x 4,80 x 60».
  const alto = m[3] === undefined ? undefined : numero(m[3]) / (m[4] === "cm" || (!m[4] && numero(m[3]) > 3) ? 100 : 1);
  if (![ancho, fondo].every(v => v >= 0.3 && v <= 30) || (alto !== undefined && !(alto >= 0.05 && alto <= 3)))
    throw new Error("Usa tarimas de 0,3 a 30 m por lado y de 5 cm a 3 m de alto.");
  return { texto: texto.slice(0, m.index) + " " + texto.slice(m.index + m[0].length), medidas: { ancho, fondo, ...(alto === undefined ? {} : { alto }) } };
}

function interpretarParte(parte: string, personalizados: string[], rider?: RiderBackline, original?: string, fuente = parte): Pedido | undefined {
  let texto = parte.replace(/\b(?:en el|al|del)\s+(?:escenario|stage plot|plano)\b/g, " ").trim().replace(prefijo, "").trim();
  let giro = 0;
  const pitch = /\bpantallas?\b/.test(texto) ? /\s+(?:de\s+)?pitch\s+(\d+(?:[.,]\d+)?)\b/.exec(texto) : null;
  if (pitch) texto = texto.replace(pitch[0], " ");
  const leidas = leerMedidas(texto.replace(/\((?:riser|verificar)\)/g, " "));
  texto = leidas.texto.replace(/\s+/g, " ").trim();
  texto = texto.replace(/\s+(?:(?:girad[oa]s?|orientad[oa]s?)\s+(?:a\s+)?|con\s+(?:un\s+)?giro\s+de\s+|a\s+)([+-]?\d+)\s*(?:°|grados?\b)/g, (_, valor: string) => {
    giro = Number(valor);
    if (Math.abs(giro) > 360) throw new Error("Usa una orientación entre −360° y 360°.");
    return " ";
  }).trim();
  // «Carpa encerrada a los lados» dice dónde van las paredes, no cuántas son. «Áreas de trabajo», en plural, sí van a cada lado de la tarima.
  const enTarima = /\ben (?:el escenario|la tarima)\b/.test(parte);
  texto = texto.replace(/\b((?:en)?cerrad[ao]s?)\s+(?:a|por|en)\s+(?:los|ambos|los dos)\s+(?:lados|costados)\b/, "$1").replace(/^(areas de trabajo\b.*\bcarpa\b.*)$/, "$1 a cada lado");
  const aLosLados = /\b(?:a (?:ambos|los dos|los) lados|(?:un[oa] )?a cada lado)\b/.test(texto);
  texto = texto.replace(/\b(?:a (?:ambos|los dos|los) lados|(?:un[oa] )?a cada lado)\b/g, " ");
  let horizontal = 0.5, profundidad = 0.5;
  // El sitio de un puente es parte de su nombre: se lee antes que «al frente» o «al fondo».
  const cuantos = cantidadInicial.exec(texto), puente = leerPuente(cuantos ? texto.slice(cuantos[0].length).trim() : texto.trim());
  if (puente) return { equipo: puente.equipo, cantidad: cuantos ? numeros[cuantos[1]] ?? Number(cuantos[1]) : 1, horizontal, profundidad: puente.profundidad, aLosLados, giro };
  const sinCantidad = cuantos ? texto.slice(cuantos[0].length).trim() : texto.trim();
  // «10 metros de valla» empieza por el largo; «10 vallas», por la cantidad.
  const valla = leerValla(texto.trim()) ?? (cuantos ? leerValla(sinCantidad, numeros[cuantos[1]] ?? Number(cuantos[1])) : undefined);
  if (valla) return { equipo: valla.equipo, cantidad: 1,
    horizontal, profundidad, aLosLados: false, giro, delante: valla.delante, filaEntera: valla.filaEntera };
  texto = texto.replace(/\b(?:(?:a|en|hacia|por)\s+(?:la\s+|el\s+)?|(?:al|del)\s+)?(?:(?:lado|parte|mano)\s+)?(?:de\s+)?(izquierd[ao]|derech[ao]|centro|medio|fondo|atras|frente|adelante|delante|frontal|trasera)\b/g, (_, sitio: string) => {
    if (sitio.startsWith("izquierd")) horizontal = 0.18;
    if (sitio.startsWith("derech")) horizontal = 0.82;
    if (["fondo", "atras", "trasera"].includes(sitio)) profundidad = 0.82;
    if (["frente", "adelante", "delante", "frontal"].includes(sitio)) profundidad = 0.18;
    return " ";
  }).trim().replace(/^(?:y\s+)|(?:\s+y)$/, "").trim().replace(prefijo, "");
  // «a 25 metros» dice a qué distancia del escenario va el house mix.
  let delante: number | undefined;
  if (/\b(?:house mix|foh|camaras?)\b/.test(texto)) texto = texto.replace(/\s+a\s+(?:una distancia de\s+)?(\d+(?:[.,]\d+)?)\s*(?:metros|mts?|m)\b/, (_, v: string) => { delante = Number(v.replace(",", ".")); return ""; });
  // En un rider la batería trae las pulgadas sin comillas: «tom 1 de 12».
  let pulgada: string | undefined;
  texto = texto.replace(/\b(bombo|tom de piso|tom)(?:\s+[1-9])?\s+de\s+(\d{2})\b/, (_, pieza: string, n: string) => { pulgada = n; return pieza; });
  let cantidad = 1;
  const inicial = cantidadInicial.exec(texto);
  const final = /\s+[x×]\s*(\d+)$/.exec(texto);
  if (inicial) { cantidad = numeros[inicial[1]] ?? Number(inicial[1]); texto = texto.slice(inicial[0].length); }
  else if (final) { cantidad = Number(final[1]); texto = texto.slice(0, final.index); }
  texto = texto.trim();
  const nombresDeMusicos: Record<string, string> = { guitarrista: "guitarra", bajista: "bajo", tecladista: "teclado", vihuelista: "vihuela", vihuelero: "vihuela", requintista: "requinto",
    baterista: "bateria", acordeonista: "acordeon", conguero: "congas", conguera: "congas", trompetista: "trompeta",
    percusionista: "percusion", timbalero: "timbales", timbalera: "timbales", bongosero: "bongo", bongosera: "bongo",
    cajero: "caja vallenata", cajera: "caja vallenata", tamborero: "tambor alegre", tamborera: "tambor alegre",
    cajonero: "cajon", cajonera: "cajon", trombonista: "trombon", bombardinista: "bombardino", banjista: "banjo", guacharaquero: "guacharaca", guacharaquera: "guacharaca",
    violinista: "violin", violista: "viola", violonchelista: "violonchelo", chelista: "violonchelo", contrabajista: "contrabajo",
    clarinetista: "clarinete", flautista: "flauta", cantante: "voz", corista: "voz", coro: "coro" };
  const instrumentoDeMusico = nombresDeMusicos[texto.replace(/s$/, "")];
  const conMusico = Boolean(instrumentoDeMusico) || /\s+con\s+(?:un(?:a)?\s+)?music[oa]\s*$/.test(texto);
  if (conMusico) texto = instrumentoDeMusico || texto.replace(/\s+con\s+(?:un(?:a)?\s+)?music[oa]\s*$/, "");
  const personalizado = /^personalizado(\d+)$/.exec(texto);
  let equipo = buscar(texto, rider);
  if (personalizado) {
    const etiqueta = personalizados[Number(personalizado[1])];
    if (etiqueta) equipo = buscar(limpiar(etiqueta), rider) ?? { tipo: "otro", nombre: etiqueta, crear: () => ({ ...elementoNuevo("otro", 0, 0), etiqueta }) };
  }
  if (!equipo) equipo = leerVideoYCarpa(texto.replace(/\ben la tarima\b/, "").trim(), fuente) ?? leerEfecto(texto, fuente);
  // Sin sitio escrito, los efectos van en el borde del frente y los cilindros atrás.
  if (equipo && esEfecto(equipo) && profundidad === 0.5) profundidad = equipo.tipo === "cilindroCO2" ? 0.95 : 0.05;
  // El mezclador de video sin sitio ni puesto de control queda en una esquina del fondo, no entre los músicos.
  if (equipo?.tipo === "switcher" && horizontal === 0.5 && profundidad === 0.5) { horizontal = 0.92; profundidad = 0.92; }
  if (!equipo) equipo = comoEnUnRider(texto, fuente, rider);
  if (!equipo) {
    const base = sinAdornos(texto);
    const parecido = base && base !== texto ? buscar(base, rider) : undefined;
    // Lo que se quitó queda anotado. Un micrófono no se simplifica: su referencia importa.
    if (parecido && tipos[parecido.tipo].grupo !== "microfonia") {
      const detalle = texto;
      equipo = { ...parecido, crear: () => ({ ...parecido.crear(), notas: ("Rider: " + detalle).slice(0, 240) }) };
    }
  }
  if (!equipo && original !== undefined) {
    if (!texto || /^[\d+−-]|\b(?:quita|elimina|borra|mueve|gira|cambia|sin|no|excepto)\b/.test(texto))
      throw new Error("El asistente agrega equipos. Escribe el nombre y una cantidad positiva.");
    if (texto.length > 70) throw new Error("Usa un nombre de hasta 70 caracteres para el equipo personalizado.");
    const pos = limpiar(original).indexOf(texto);
    const etiqueta = pos < 0 ? texto : original.slice(pos, pos + texto.length);
    const tipo = buscar(texto.split(/\s+/)[0])?.tipo ?? "otro";
    equipo = { tipo, nombre: etiqueta, crear: () => ({ ...elementoNuevo(tipo, 0, 0), etiqueta }) };
  }
  if (!equipo) return;
  const medidas = leidas.medidas;
  if (medidas && (equipo.tipo === "tarima" || equipo.tipo === "alfombra" || equipo.tipo === "led" || esCubierta(equipo.tipo))) {
    // Junto a una carpa, un alto de menos de 2 m es el de su tarima.
    if (esCubierta(equipo.tipo) && medidas.alto !== undefined && medidas.alto < 2) delete medidas.alto;
    const base = equipo, enMetros = (v: number) => String(v).replace(".", ",");
    equipo = { ...base, nombre: `${base.nombre} de ${enMetros(medidas.ancho)} × ${enMetros("fondo" in medidas ? medidas.fondo : medidas.alto)} m`,
      crear: () => {
        const pantalla = base.tipo === "led" ? modulosPara(medidas.ancho, medidas.alto!) : undefined;
        return { ...base.crear(), ...medidas, ...(pantalla ? { pantalla } : {}) };
      } };
  }
  if (pitch) {
    const pantalla = equipo;
    equipo = { ...pantalla, crear: () => ({ ...pantalla.crear(), notas: `Pitch ${pitch[1]} mm.` }) };
  }
  if (pulgada) {
    const pieza = equipo, etiqueta = `${pieza.nombre} ${pulgada}″`;
    equipo = { ...pieza, nombre: etiqueta, crear: () => ({ ...pieza.crear(), etiqueta }) };
  }
  if (conMusico) {
    if (!posturaDeMusico(equipo.tipo)) throw new Error("Este tipo no admite mostrar músico: " + equipo.nombre + ".");
    const original = equipo;
    equipo = { ...original, nombre: original.nombre + " · con músico", crear: () => ({ ...original.crear(), musico: {} }) };
  }
  if (!Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > MAX_ELEMENTOS)
    throw new Error(`Usa una cantidad entre 1 y ${MAX_ELEMENTOS} para ${equipo.nombre}.`);
  return { equipo, cantidad: aLosLados && !inicial && !final ? 2 : cantidad, horizontal, profundidad, aLosLados, giro, delante, enTarima };
}

function ubicar(elemento: Elemento, pedido: Pedido, unidad: number, plano: Plano, ocupados: Elemento[]) {
  const { ancho, fondo } = plano;
  const huella = (e: Elemento) => {
    if (e.musico || e.tipo === "saxofonista") {
      const { min, max } = limitesMontaje(e, e.giro, plano.mostrarMusicos);
      return { x: e.x, y: e.y, ancho: 2*Math.max(-min[0],max[0]), fondo: 2*Math.max(-min[1],max[1]) };
    }
    const rad = e.giro * Math.PI / 180, c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    return { x: e.x, y: e.y, ancho: e.ancho * c + e.fondo * s, fondo: e.ancho * s + e.fondo * c };
  };
  // Lo que va en alto no le quita sitio a lo del piso.
  const alto = elemento.z >= 2.5;
  // Sobre una tarima se puede poner cualquier cosa; solo dos tarimas se estorban entre sí.
  const montaje = huella(elemento), huellas = ocupados.filter(e => e.z >= 2.5 === alto).filter(e => e.tipo !== "tarima" || elemento.tipo === "tarima").map(huella);
  const efecto = esEfecto(elemento) && elemento.tipo !== "cilindroCO2" && pedido.horizontal === 0.5;
  const objetivoX = efecto && !pedido.aLosLados ? ancho * (0.04 + 0.92 * (unidad + 0.5) / pedido.cantidad) : pedido.aLosLados ? ancho * (unidad % 2 ? 0.82 : 0.18) :
    ancho * pedido.horizontal + (unidad - (pedido.cantidad - 1) / 2) * Math.min(montaje.ancho + 0.25, ancho * 0.65 / pedido.cantidad);
  const objetivoY = fondo * pedido.profundidad;
  const posicion = (v: number, limite: number, dimension: number) => {
    const margen = Math.min(limite / 2, dimension / 2);
    return Math.max(margen, Math.min(limite - margen, coordenada(v, limite, plano.rejilla)));
  };
  let mejor = Infinity;
  const probar = (x: number, y: number, costo: number) => {
    for (const e of huellas) {
      const dx = (e.ancho + montaje.ancho) / 2 + 0.08 - Math.abs(e.x - x);
      const dy = (e.fondo + montaje.fondo) / 2 + 0.08 - Math.abs(e.y - y);
      if (dx > 0 && dy > 0) costo += 3 + dx * dy;
    }
    if (costo < mejor) { mejor = costo; elemento.x = x; elemento.y = y; }
  };
  // Un efecto es pequeño y va en el borde, no entre los músicos: busca hueco a lo largo del frente antes de entrar en la tarima.
  if (esEfecto(elemento) && elemento.tipo !== "cilindroCO2" && pedido.profundidad < 0.5) {
    const medio = montaje.ancho / 2, primera = montaje.fondo / 2 + 0.05;
    for (let y = primera; y <= Math.max(primera, Math.min(fondo - montaje.fondo / 2, primera + 3)); y += 0.15)
      for (let x = medio; x <= Math.max(medio, ancho - medio); x += 0.1) probar(+x.toFixed(2), +y.toFixed(2), Math.abs(x - objetivoX) / ancho + (y - primera) * 0.5);
    return;
  }
  for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) {
    const x = posicion(objetivoX + i * ancho / 12, ancho, montaje.ancho);
    const y = posicion(objetivoY + j * fondo / 10, fondo, montaje.fondo);
    probar(x, y, Math.hypot((x - objetivoX) / ancho, (y - objetivoY) / fondo));
  }
}

/** El plano debe llegar hasta lo que queda al costado de la tarima, como una carpa de trabajo. */
function ampliarALosLados(plano: Plano, elementos: readonly Elemento[]) {
  const { x0, x1 } = limitesPlano(plano), de = elementos.filter(e => e.x < x0 || e.x > x1 || (e.tipo === "carpaCerrada" && (e.x + e.ancho / 2 < 0 && e.x - e.ancho / 2 < x0 || e.x - e.ancho / 2 > plano.ancho && e.x + e.ancho / 2 > x1)));
  for (const e of de) {
    const falta = Math.min(MAX_ALREDEDOR, Math.ceil((e.x < 0 ? -e.x : e.x - plano.ancho) + e.ancho / 2));
    if (e.x < 0) plano.ladoIzquierdo = Math.max(plano.ladoIzquierdo ?? 0, falta); else plano.ladoDerecho = Math.max(plano.ladoDerecho ?? 0, falta);
  }
  return de.length > 0;
}

/** Un house mix o una valla van fuera de la tarima: el plano debe llegar hasta allá, o el archivo no volvería a abrir. */
export function ampliarAlFrente(plano: Plano, elementos: readonly Elemento[]) {
  const lados = ampliarALosLados(plano, elementos);
  const lejos = Math.max(0, ...elementos.map(e => -e.y + e.fondo / 2));
  if (!elementos.some(e => e.y < limitesPlano(plano).y0)) return lados;
  const hasta = Math.min(MAX_PUBLICO, Math.ceil(lejos));
  if (ladosConPublico(plano).delante) plano.publico = Math.max(plano.publico ?? 0, hasta); else {
    if (hasta > MAX_ALREDEDOR) throw new Error(`Con el público a los costados, el plano llega hasta ${MAX_ALREDEDOR} m delante de la tarima.`);
    plano.adelante = Math.max(plano.adelante ?? 0, hasta);
  }
  return true;
}

export function prepararAdiciones(instruccion: string, plano: Plano, admitirPersonalizados = false, aceptarParcial = false) {
  const pendientes: string[] = [];
  if (instruccion.length > 1000) throw new Error("Divide el pedido en instrucciones de hasta 1000 caracteres.");
  const personalizados: string[] = [];
  // En «Tom 1 10”» la comilla es la medida; solo cierra un nombre si antes se abrió uno.
  let abierta = false;
  const conPulgadas = instruccion.replace(/["“”]/g, (c, i: number, todo: string) => {
    if (!abierta && (c === "”" || /\d\s?$/.test(todo.slice(0, i)))) return "″";
    abierta = c === "“" || (c === "\"" && !abierta);
    return c;
  });
  const fuente = instruccion.normalize("NFC");
  const texto = limpiar(conPulgadas.replace(/["“«]([^"”»]+)["”»]/g, (_, s: string) => {
    const etiqueta = s.trim();
    if (!etiqueta || etiqueta.length > 70) throw new Error("El nombre personalizado debe tener entre 1 y 70 caracteres.");
    personalizados.push(etiqueta);
    return " personalizado" + (personalizados.length - 1) + " ";
  })).replace(/,\s*(un[oa] a cada lado)\b/g, " $1").replace(/\bpor favor\b/g, " ").replace(/\((\d+)\)\s*/g, "$1 ").replace(/[¡!¿?]/g, "")
    // Un side fill estéreo y las pantallas laterales son uno a cada lado; las cabinas front van al frente.
    .replace(/(?:\b(?:1|01|un)\s+)?\b(side ?fill)s?\s+estereo\b/g, "$1 a cada lado")
    .replace(/\b(pantallas?(?: de led| led)? laterales?)\b/g, "$1 a cada lado")
    .replace(/(^|[,;.\n]\s*)((?:2|02|dos)\s+mic(?:rofono)?s?(?: de)? ambiente)(?=\s*(?:[,;.\n]|$))/g, "$1$2 a cada lado al frente")
    .replace(/\b(consola (?:de )?monitores)(?=\s*(?:[,;.\n]|$))/g, "$1 a la izquierda")
    .replace(/(^|[,;.\n]\s*)((\d+\s+)?bombos?\b[^,;.\n]*?)\s+con\s+(?:su\s+)?pedal(?:es)?(?=\s*(?:[,;.\n]|$))/g, (_, a: string, bombo: string, n = "") => `${a}${bombo}, ${n}pedal de bombo`)
    // «4 botellas, cilindro o pipeta de CO2» y «4 lanzallamas, cada una con…» describen un solo equipo.
    .replace(/,\s*((?:cilindro|pipeta|botella|tanque)s?\s+o\s)/g, " o $1").replace(/,\s*(cada un[oa]\s+con)\b/g, " $1")
    .replace(/(^|[;.\n]\s*)(?:efectos(?: especiales)?|polvora|pirotecnia|vallas|barricadas)\s*:\s*(?=\S)/g, "$1")
    .replace(/\bcircuito cerrado\s+(?:de|con)\s+(?=(?:\d+|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho)\s+camaras?\b)/g, "")
    .replace(/\b(cabinas? front)\b/g, "$1 al frente").trim();
  const pedidos: Pedido[] = [];
  function leer(parte: string) {
    const pedido = interpretarParte(parte, personalizados, plano.rider, undefined, fuente);
    if (pedido) { pedidos.push(pedido); return; }
    // Probar la referencia completa antes de separar nombres como «congas LP Classic 11¾″ y 12½″».
    const cortes = [...parte.matchAll(/\s+(?:y|mas|con(?=\s+(?:un|una|dos|tres|\d+)\b))\s+|\s*\+\s*/g)];
    for (const corte of cortes.reverse()) {
      const primero = interpretarParte(parte.slice(0, corte.index), personalizados, plano.rider, undefined, fuente);
      if (primero) { pedidos.push(primero); leer(parte.slice(corte.index + corte[0].length)); return; }
    }
    if (cortes.length) {
      const corte = cortes[cortes.length - 1];
      leer(parte.slice(0, corte.index));
      leer(parte.slice(corte.index + corte[0].length));
      return;
    }
    const personalizado = interpretarParte(parte, personalizados, plano.rider, instruccion.normalize("NFC"));
    if (!personalizado) throw new Error("Escribe qué equipo quieres agregar.");
    if (!admitirPersonalizados && aceptarParcial) {
      // Conservar cantidad, ubicación y giro para que puedan corregirse o aceptarse después.
      const nombre = personalizado.equipo.nombre.replace(/ · con músico$/, "");
      pendientes.push(parte.replace(limpiar(nombre), () => nombre));
      return;
    }
    if (!admitirPersonalizados) throw new EquipoSinCatalogo(`«${personalizado.equipo.nombre}» no está en «Agregar equipos». Puedes corregir el pedido o usar modelos genéricos para los equipos sin referencia.`);
    pedidos.push(personalizado);
  }
  // «Bombo Yamaha DW, Mapex 22″»: las marcas o el tamaño sueltos tras una coma no son otro equipo.
  for (const parte of texto.split(/;|\n|,(?!\d)|(?<!\d),|\.(?!\d)/).filter(p => p.trim())) if (!soloAdornos.test(parte.trim())) leer(parte.trim());
  if (!pedidos.length && !pendientes.length) throw new Error("Escribe qué quieres agregar al escenario.");
  const total = pedidos.reduce((n, p) => n + p.cantidad, 0);
  if (plano.elementos.length + total > MAX_ELEMENTOS)
    throw new Error(`El pedido tiene ${total} elementos y quedan ${MAX_ELEMENTOS - plano.elementos.length} espacios en el plano.`);
  const elementos: Elemento[] = [];
  const ocupados = [...plano.elementos];
  /** Los motores van repartidos sobre los puentes en alto; si no hay, quedan en el piso. */
  function alPuente(motor: Elemento, i: number, total: number) {
    // Primero los puentes de este mismo pedido.
    const enAlto = (lista: Elemento[]) => lista.filter(e => e.tipo === "truss" && e.z >= 2.5 && e.ancho > e.alto);
    const pedidosAqui = enAlto(elementos), puentes = pedidosAqui.length ? pedidosAqui : enAlto(ocupados);
    if (!puentes.length) return;
    const p = puentes[i % puentes.length], orden = Math.floor(i / puentes.length);
    const enEste = Math.ceil((total - i % puentes.length) / puentes.length), lejos = ((orden + 0.5) / enEste - 0.5) * p.ancho, rad = p.giro * Math.PI / 180;
    Object.assign(motor, { x: +(p.x + lejos * Math.cos(rad)).toFixed(3), y: +(p.y + lejos * Math.sin(rad)).toFixed(3), z: +(p.z + p.alto).toFixed(3), giro: p.giro });
  }
  // Los motores se ubican al final: el puente puede estar escrito después.
  // También las cámaras y el switcher, que buscan el puesto de control.
  const turno = ({ equipo }: Pedido) => equipo.motor ? 3 : equipo.tipo === "camaraVideo" || equipo.tipo === "switcher" ? 2 : equipo.tipo === "casaConsolas" ? 0 : 1;
  pedidos.sort((a, b) => turno(a) - turno(b));
  for (const pedido of pedidos) for (let i = 0; i < pedido.cantidad; i++) {
    const elemento = pedido.equipo.crear();
    elemento.giro = pedido.giro;
    // Como en el modo Simple, cada instrumento llega con quien lo toca, antes de ubicarlo para reservarle sitio.
    // Un micrófono de voz solo trae cantante si se pide «cantante» o «corista».
    if (elemento.tipo !== "voz" && posturaDeMusico(elemento.tipo)) elemento.musico ??= {};
    ubicar(elemento, pedido, i, plano, ocupados);
    if (pedido.equipo.motor) alPuente(elemento, i, pedido.cantidad);
    if ((elemento.tipo === "camaraVideo" || elemento.tipo === "switcher" || elemento.tipo === "consolaLuces" && pedido.horizontal === 0.5 && pedido.profundidad === 0.5) && !pedido.enTarima) ubicarVideo(elemento, pedido, i, plano, ocupados);
    else if (elemento.tipo === "casaConsolas") correrALibre(elemento, plano.ancho * pedido.horizontal, -(pedido.delante ?? dentroDelPublico(plano, CASA_A, elemento.fondo)), plano, ocupados);
    else if (elemento.tipo === "carpaCerrada" && pedido.aLosLados) {
      // Área de trabajo: fuera de la tarima, a cada lado y abierta hacia ella.
      const s = i % 2 ? 1 : -1;
      const y = +(plano.fondo / 2).toFixed(2), medio = elemento.fondo / 2, borde = s < 0 ? 0 : plano.ancho;
      // Se corre hacia afuera hasta pasar torres, PA o pantallas que ya estén al costado.
      const pisa = (x: number) => ocupados.some(o => Math.abs(o.x - x) < (o.ancho + elemento.fondo) / 2 + 0.05 && Math.abs(o.y - y) < (o.fondo + elemento.ancho) / 2 + 0.05);
      let lejos = medio + 0.3;
      for (let x = lejos; x <= 15; x += 0.1) if (!pisa(borde + s * x)) { lejos = x; break; }
      Object.assign(elemento, { x: +(borde + s * lejos).toFixed(2), y, giro: pedido.giro || s * 90 });
    }
    else if (pedido.delante !== undefined) { elemento.x = plano.ancho * pedido.horizontal; elemento.y = -pedido.delante; }
    if (pedido.filaEntera) {
      const seccion = elemento.ancho, secciones = Math.max(1, Math.min(Math.floor(30 / seccion), Math.ceil(plano.ancho / seccion - 1e-6)));
      Object.assign(elemento, { ancho: +(secciones * seccion).toFixed(3), notas: `${secciones} secciones: todo el frente de la tarima.` });
    }
    if (elemento.tipo === "vallaPublico" || elemento.tipo === "vallaPeatonal") {
      // Los metros pedidos quedan libres entre la tarima y la valla.
      elemento.y = +(-(pedido.delante ?? VALLA_A) - elemento.fondo / 2).toFixed(3);
    }
    ocupados.push(elemento);
    elementos.push(elemento);
  }
  return { elementos, pendientes, resumen: pedidos.map(p => `${p.cantidad} × ${p.equipo.nombre}${p.giro ? " a " + p.giro + "°" : ""}`).join(", ") };
}
