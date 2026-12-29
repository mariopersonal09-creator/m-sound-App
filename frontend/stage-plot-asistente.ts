import { elementoBackline, listasBackline } from "./stage-plot-backline.ts";
import { catalogoComercial, nombreComercial } from "./stage-plot-marcas.ts";
import { coordenada, elementoNuevo, esRiderBackline, MAX_ELEMENTOS, posturaDeMusico, tipos, type Elemento, type Plano, type RiderBackline, type Tipo } from "./stage-plot-modelo.ts";
import { limitesMontaje } from "./stage-plot-equipo.ts";

interface Equipo {
  tipo: Tipo;
  nombre: string;
  crear: () => Elemento;
  rider?: RiderBackline;
}
interface Pedido {
  equipo: Equipo;
  cantidad: number;
  horizontal: number;
  profundidad: number;
  aLosLados: boolean;
  giro: number;
}

export class EquipoSinCatalogo extends Error {}

const limpiar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const plurales: Record<string, string> = { luces: "luz", voces: "voz", monitores: "monitor", amplificadores: "amplificador",
  acordeones: "acordeon", cajones: "cajon", saxofones: "saxofon", timbales: "timbal", moviles: "movil", inalambricos: "inalambrico" };
function clave(texto: string) {
  return limpiar(texto).replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).map(p => plurales[p] ?? p.replace(/([aeiou])s$/, "$1")).join("");
}
const alias: Partial<Record<Tipo, string[]>> = {
  voz: ["micrófono", "micro", "mic", "micrófono vocal", "micrófono de voz", "micrófono para voz", "micrófono para la voz", "micrófono para coros"],
  micInalambrico: ["micrófono inalámbrico"], micAereo: ["overhead"], micInstrumento: ["micrófono de instrumento"],
  micPinza: ["micrófono de clip"], bateria: ["batería acústica"], bateriaMalla: ["batería electrónica", "batería eléctrica"],
  pad: ["pad", "multipad"], bajo: ["bajo eléctrico"], guitarra: ["guitarra eléctrica"], teclado: ["piano", "piano eléctrico"],
  luz: ["luz", "foco"], parLed: ["luz PAR LED", "luz PAR"], beam: ["beam", "luz beam"], wash: ["wash", "luz wash"], monitor: ["monitor de piso", "retorno", "cuña"],
  pa: ["PA", "altavoz", "parlante"], di: ["DI", "caja directa"], sub: ["subwoofer"], inEar: ["in ear", "in ears"],
  violin: ["violín"], violonchelo: ["chelo", "cello"], contrabajo: ["contrabajo acústico"], guitarraClasica: ["guitarra acústica", "guitarra española"],
  pistaBaile: ["pista"], flauta: ["flauta"], congas: ["conga", "par de congas"], saxofon: ["saxo"], tarima: ["tarima", "riser"], cajon: ["cajón"], djembe: ["djembe", "djembé", "yembé"], cortinilla: ["cortinilla", "chimes", "bar chimes"],
  saxofonista: ["músico", "músico de saxo", "músico con saxo"],
  led: ["pantalla"], tom: ["tom"], tomPiso: ["tom de piso"], redoblante: ["caja de batería"], campana: ["campana"],
};
const indice = new Map<string, Equipo[]>();
function registrar(equipo: Equipo, nombres: string[]) {
  for (const k of new Set(nombres.map(clave).filter(Boolean))) indice.set(k, [...indice.get(k) ?? [], equipo]);
}
for (const tipo of Object.keys(tipos) as Tipo[]) {
  const nombre = tipos[tipo].nombre;
  registrar({ tipo, nombre, crear: () => elementoNuevo(tipo, 0, 0) }, [nombre, ...alias[tipo] ?? []]);
}
for (const saxo of ["alto", "tenor"] as const) {
  const nombre = "Saxofonista con saxo " + saxo;
  registrar({ tipo: "saxofonista", nombre, crear: () => ({ ...elementoNuevo("saxofonista", 0, 0), saxo }) },
    [nombre, "saxofonista " + saxo, "saxofonista con saxofón " + saxo, "músico con saxo " + saxo, "músico con saxofón " + saxo]);
}
for (const ficha of catalogoComercial) {
  const nombre = nombreComercial(ficha);
  const equipo = { tipo: ficha.tipo, nombre, crear: () => ({ ...elementoNuevo(ficha.tipo, 0, 0), modeloComercial: nombre }) };
  const referencias = [nombre, ficha.modelo, ...ficha.modelo.match(/\bPAC112V\b/g) ?? []];
  const descripciones = [tipos[ficha.tipo].nombre, ...alias[ficha.tipo] ?? []];
  registrar(equipo, [...referencias, ...descripciones.flatMap(tipo => referencias.map(ref => tipo + " " + ref))]);
}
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
  const porMarca = /^(?:(.+?)\s+)?(shure|sennheiser|akg|roland|yamaha|hohner|dw|ampeg|lp|sabian|fender)$/.exec(nombre);
  if (porMarca) {
    const familia = porMarca[1] ? consulta(porMarca[1]) : undefined;
    if (familia || !porMarca[1]) {
      const opciones = new Map<string, Equipo>();
      for (const lista of indice.values()) for (const e of lista) {
        const coincideTipo = !familia || e.tipo === familia.tipo ||
          (familia.tipo === "voz" && tipos[e.tipo].grupo === "microfonia") ||
          (familia.tipo === "bateria" && ["bateriaMalla", "bateriaCompacta"].includes(e.tipo));
        if (coincideTipo && limpiar(e.nombre).split(/[^a-z0-9]+/).includes(porMarca[2]) &&
          (!opciones.has(e.nombre) || (rider && e.rider === rider))) opciones.set(e.nombre, e);
      }
      const propias = [...opciones.values()].filter(e => rider && e.rider === rider);
      if (propias.length === 1) return propias[0];
      if (opciones.size === 1) return [...opciones.values()][0];
      if (opciones.size > 1) throw new Error("Especifica la referencia. Por ejemplo, " + [...opciones.keys()].slice(0, 4).join(", ") + ".");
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

function interpretarParte(parte: string, personalizados: string[], rider?: RiderBackline, original?: string): Pedido | undefined {
  let texto = parte.replace(/\b(?:en el|al|del)\s+(?:escenario|stage plot|plano)\b/g, " ").trim().replace(prefijo, "").trim();
  let giro = 0;
  texto = texto.replace(/\s+(?:(?:girad[oa]s?|orientad[oa]s?)\s+(?:a\s+)?|con\s+(?:un\s+)?giro\s+de\s+|a\s+)([+-]?\d+)\s*(?:°|grados?\b)/g, (_, valor: string) => {
    giro = Number(valor);
    if (Math.abs(giro) > 360) throw new Error("Usa una orientación entre −360° y 360°.");
    return " ";
  }).trim();
  const aLosLados = /\b(?:a (?:ambos|los dos|los) lados|(?:un[oa] )?a cada lado)\b/.test(texto);
  texto = texto.replace(/\b(?:a (?:ambos|los dos|los) lados|(?:un[oa] )?a cada lado)\b/g, " ");
  let horizontal = 0.5, profundidad = 0.5;
  texto = texto.replace(/\b(?:(?:a|en|hacia|por)\s+(?:la\s+|el\s+)?|(?:al|del)\s+)?(?:(?:lado|parte|mano)\s+)?(?:de\s+)?(izquierd[ao]|derech[ao]|centro|medio|fondo|atras|frente|adelante|delante|frontal|trasera)\b/g, (_, sitio: string) => {
    if (sitio.startsWith("izquierd")) horizontal = 0.18;
    if (sitio.startsWith("derech")) horizontal = 0.82;
    if (["fondo", "atras", "trasera"].includes(sitio)) profundidad = 0.82;
    if (["frente", "adelante", "delante", "frontal"].includes(sitio)) profundidad = 0.18;
    return " ";
  }).trim().replace(/^(?:y\s+)|(?:\s+y)$/, "").trim().replace(prefijo, "");
  let cantidad = 1;
  const inicial = cantidadInicial.exec(texto);
  const final = /\s+[x×]\s*(\d+)$/.exec(texto);
  if (inicial) { cantidad = numeros[inicial[1]] ?? Number(inicial[1]); texto = texto.slice(inicial[0].length); }
  else if (final) { cantidad = Number(final[1]); texto = texto.slice(0, final.index); }
  texto = texto.trim();
  const nombresDeMusicos: Record<string, string> = { guitarrista: "guitarra", bajista: "bajo", tecladista: "teclado",
    baterista: "bateria", acordeonista: "acordeon", conguero: "congas", conguera: "congas", trompetista: "trompeta",
    percusionista: "percusion", timbalero: "timbales", timbalera: "timbales", bongosero: "bongo", bongosera: "bongo",
    cajero: "caja vallenata", cajera: "caja vallenata", tamborero: "tambor alegre", tamborera: "tambor alegre",
    cajonero: "cajon", cajonera: "cajon", trombonista: "trombon", guacharaquero: "guacharaca", guacharaquera: "guacharaca",
    violinista: "violin", violista: "viola", violonchelista: "violonchelo", chelista: "violonchelo", contrabajista: "contrabajo",
    clarinetista: "clarinete", flautista: "flauta" };
  const instrumentoDeMusico = nombresDeMusicos[texto.replace(/s$/, "")];
  const conMusico = Boolean(instrumentoDeMusico) || /\s+con\s+(?:un(?:a)?\s+)?music[oa]\s*$/.test(texto);
  if (conMusico) texto = instrumentoDeMusico || texto.replace(/\s+con\s+(?:un(?:a)?\s+)?music[oa]\s*$/, "");
  const personalizado = /^personalizado(\d+)$/.exec(texto);
  let equipo = buscar(texto, rider);
  if (personalizado) {
    const etiqueta = personalizados[Number(personalizado[1])];
    if (etiqueta) equipo = buscar(limpiar(etiqueta), rider) ?? { tipo: "otro", nombre: etiqueta, crear: () => ({ ...elementoNuevo("otro", 0, 0), etiqueta }) };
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
  if (conMusico) {
    if (!posturaDeMusico(equipo.tipo)) throw new Error("Este tipo no admite mostrar músico: " + equipo.nombre + ".");
    const original = equipo;
    equipo = { ...original, nombre: original.nombre + " · con músico", crear: () => ({ ...original.crear(), musico: {} }) };
  }
  if (!Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > MAX_ELEMENTOS)
    throw new Error(`Usa una cantidad entre 1 y ${MAX_ELEMENTOS} para ${equipo.nombre}.`);
  return { equipo, cantidad: aLosLados && !inicial && !final ? 2 : cantidad, horizontal, profundidad, aLosLados, giro };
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
  const montaje = huella(elemento), huellas = ocupados.map(huella);
  const objetivoX = pedido.aLosLados ? ancho * (unidad % 2 ? 0.82 : 0.18) :
    ancho * pedido.horizontal + (unidad - (pedido.cantidad - 1) / 2) * Math.min(montaje.ancho + 0.25, ancho * 0.65 / pedido.cantidad);
  const objetivoY = fondo * pedido.profundidad;
  const posicion = (v: number, limite: number, dimension: number) => {
    const margen = Math.min(limite / 2, dimension / 2);
    return Math.max(margen, Math.min(limite - margen, coordenada(v, limite, plano.rejilla)));
  };
  let mejor = Infinity;
  for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) {
    const x = posicion(objetivoX + i * ancho / 12, ancho, montaje.ancho);
    const y = posicion(objetivoY + j * fondo / 10, fondo, montaje.fondo);
    let costo = Math.hypot((x - objetivoX) / ancho, (y - objetivoY) / fondo);
    for (const e of huellas) {
      const dx = (e.ancho + montaje.ancho) / 2 + 0.08 - Math.abs(e.x - x);
      const dy = (e.fondo + montaje.fondo) / 2 + 0.08 - Math.abs(e.y - y);
      if (dx > 0 && dy > 0) costo += 3 + dx * dy;
    }
    if (costo < mejor) { mejor = costo; elemento.x = x; elemento.y = y; }
  }
}

export function prepararAdiciones(instruccion: string, plano: Plano, admitirPersonalizados = false, aceptarParcial = false) {
  const pendientes: string[] = [];
  if (instruccion.length > 1000) throw new Error("Divide el pedido en instrucciones de hasta 1000 caracteres.");
  const personalizados: string[] = [];
  const texto = limpiar(instruccion.replace(/["“«]([^"”»]+)["”»]/g, (_, s: string) => {
    const etiqueta = s.trim();
    if (!etiqueta || etiqueta.length > 70) throw new Error("El nombre personalizado debe tener entre 1 y 70 caracteres.");
    personalizados.push(etiqueta);
    return " personalizado" + (personalizados.length - 1) + " ";
  })).replace(/,\s*(un[oa] a cada lado)\b/g, " $1").replace(/\bpor favor\b/g, " ").replace(/[¡!¿?]/g, "").trim();
  const pedidos: Pedido[] = [];
  function leer(parte: string) {
    const pedido = interpretarParte(parte, personalizados, plano.rider);
    if (pedido) { pedidos.push(pedido); return; }
    // Probar la referencia completa antes de separar nombres como «congas LP Classic 11¾″ y 12½″».
    const cortes = [...parte.matchAll(/\s+(?:y|mas|con(?=\s+(?:un|una|dos|tres|\d+)\b))\s+|\s*\+\s*/g)];
    for (const corte of cortes.reverse()) {
      const primero = interpretarParte(parte.slice(0, corte.index), personalizados, plano.rider);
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
  for (const parte of texto.split(/;|\n|,(?!\d)|(?<!\d),|\.(?!\d)/).filter(p => p.trim())) leer(parte.trim());
  if (!pedidos.length && !pendientes.length) throw new Error("Escribe qué quieres agregar al escenario.");
  const total = pedidos.reduce((n, p) => n + p.cantidad, 0);
  if (plano.elementos.length + total > MAX_ELEMENTOS)
    throw new Error(`El pedido tiene ${total} elementos y quedan ${MAX_ELEMENTOS - plano.elementos.length} espacios en el plano.`);
  const elementos: Elemento[] = [];
  const ocupados = [...plano.elementos];
  for (const pedido of pedidos) for (let i = 0; i < pedido.cantidad; i++) {
    const elemento = pedido.equipo.crear();
    elemento.giro = pedido.giro;
    ubicar(elemento, pedido, i, plano, ocupados);
    ocupados.push(elemento);
    elementos.push(elemento);
  }
  return { elementos, pendientes, resumen: pedidos.map(p => `${p.cantidad} × ${p.equipo.nombre}${p.giro ? " a " + p.giro + "°" : ""}`).join(", ") };
}
