/** Lista de canales escrita o pegada como viene en un rider: «1 Bass AKG D112 …», una línea por canal. */
import { analizarPlano } from "./banco3d-analisis.ts";
import { catalogoComercial, nombreComercial } from "./stage-plot-marcas.ts";
import { elementoNuevo, MAX_CANAL, MAX_ELEMENTOS, MAX_ENTRADAS, MAX_ETIQUETA, posturaDeMusico, recortarTexto, sePisa, tipos, type Elemento, type Pie, type Plano, type Tipo } from "./stage-plot-modelo.ts";
import { porDondeChoca } from "./stage-plot-sitio.ts";

export interface LineaDeCanal { canal: number; senal: string; microfono: string; atril: string; fantasma?: boolean }
export interface ResultadoDeLista {
  /** Equipos que hay que sumar al plano; los canales que ya existían se cambian en el mismo plano. */
  nuevos: Elemento[];
  creados: number;
  actualizados: number;
  ignoradas: string[];
}

const limpiar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const marcaDeMicro = /\b(?:DI|SM ?\d+|Beta ?\d+[A-Z]?|AKG ?\w*|Shure|Sennheiser|Sen ?\d{3}|MD ?\d{3}|e ?\d{3}|D ?6000|DPA|ULXD\d?|D ?112|D22|KM ?\d+|Audix|Neumann|Radial|BSS|Whirlwind|Telefunken|beyer\w*|TG ?D ?\d+\w?|C ?414|P ?170|Proveemos|Condensador|Mini ?jack)\b/i;
const atriles = /\b(?:short boom|tall boom|straight|boom|jirafa corta|jirafa alta|jirafa|base recta|n\/a)(?![\p{L}])/iu;
const lugar = /\s*\b(?:FOH|floor|\p{L}+ riser)\s*$/iu;

const pideFantasma = /(?:\b(sin|no)\s+)?(?:\+|\b)(?:48 ?v|phantom(?: power)?|fantasma)\b\.?/i;
/** «Short boom» → jirafa corta. Lo que no se reconoce queda sin decir. */
export function pieDeLista(texto: string): Pie | undefined {
  const t = limpiar(texto);
  return /^\s*(?:n\/a|none|sin pie|sin base|ninguno)\s*$/.test(t) ? "ninguno" : /short|corta/.test(t) ? "jirafaCorta" : /boom|jirafa/.test(t) ? "jirafa"
    : /straight|rect[ao]/.test(t) ? "recto" : /pinza|clip|claw|clamp/.test(t) ? "pinza" : /mesa|desk|table/.test(t) ? "mesa" : undefined;
}

/** Lee las líneas que empiezan por un número de canal; las demás (encabezados, notas) se devuelven aparte. */
export function leerLineas(texto: string): { lineas: LineaDeCanal[]; ignoradas: string[] } {
  const lineas: LineaDeCanal[] = [], ignoradas: string[] = [];
  for (const cruda of texto.split(/\r?\n/)) {
    if (!cruda.trim()) continue;
    const m = /^\s*(?:ch\.?\s*)?(\d{1,3})(?:\s*[.):|;,\t-]\s*|\s+)(.+?)\s*$/i.exec(cruda);
    const canal = m ? Number(m[1]) : 0;
    if (!m || canal < 1 || canal > MAX_CANAL) { ignoradas.push(cruda.trim()); continue; }
    // «D.I» y «D.J» son la caja directa.
    const voltaje = pideFantasma.exec(m[2]);
    let columnas = m[2].replace(pideFantasma, " ").trim().replace(/\bD\.[IJ]\b\.?/gi, "DI").split(/\s*[\t|;,]\s*|\s{2,}/).filter(Boolean);
    if (columnas.length === 1) {
      // Al copiar de un PDF las columnas llegan pegadas: el micrófono empieza en su marca y el atril en su nombre.
      const resto = columnas[0], micro = marcaDeMicro.exec(resto);
      const corte = micro && micro.index > 0 ? micro.index : resto.length;
      const despues = resto.slice(corte), atril = atriles.exec(despues);
      columnas = [resto.slice(0, corte).trim(), (atril ? despues.slice(0, atril.index) : despues.replace(lugar, "")).trim(), atril?.[0] ?? ""];
    }
    let [senal, microfono = "", atril = ""] = columnas;
    // «Bajo | | Boom»: sin micrófono, la casilla que sigue es el pie.
    if (!atril && !/^n\/a$/i.test(microfono) && atriles.exec(microfono)?.[0].length === microfono.length) [microfono, atril] = ["", microfono];
    if (!senal) { ignoradas.push(cruda.trim()); continue; }
    lineas.push({ canal, senal: recortarTexto(senal, MAX_ETIQUETA), microfono: /^n\/a$/i.test(microfono) ? "" : microfono, atril, ...(voltaje && !voltaje[1] ? { fantasma: true } : {}) });
  }
  return { lineas, ignoradas };
}

const deReserva = /\b(?:spare|reserva|repuesto)\b/;
const sinEspacios = (texto: string) => limpiar(texto).replace(/[^a-z0-9]/g, "");
/** «Shure BETA 57A» se reconoce como «beta57»; «AKG D112 MkII», como «d112». */
const microfonos = catalogoComercial.filter(f => tipos[f.tipo].grupo === "microfonia").map(f => {
  const nombre = nombreComercial(f);
  const modelo = nombre.replace(/^(?:Shure|AKG|Sennheiser|DPA|Telefunken|beyerdynamic)\s+/i, "").replace(/(?:\s+(?:MkII|silver)|-II)$/i, "").replace(/(\d)A$/, "$1");
  return { nombre, clave: sinEspacios(modelo) };
});
// En un rider el inalámbrico se nombra por el sistema o por la cápsula: «D6000», «ULXD4 B58».
microfonos.push({ nombre: "Sennheiser SKM 6000", clave: "d6000" }, { nombre: "Shure BETA 58A", clave: "b58" },
  { nombre: "AKG C414 XLS", clave: "c414" });
/** El primero que nombre la casilla: en «SM58 / D-112» vale el SM58. */
export function microfonoDeCatalogo(texto: string): string | undefined {
  const clave = sinEspacios(texto);
  return microfonos.map(m => ({ ...m, en: clave.indexOf(m.clave) })).filter(m => m.en >= 0).sort((a, b) => a.en - b.en)[0]?.nombre;
}

/** Un set completo: dentro van redoblante, toms y hi hat cuando no están puestos por separado. */
const sets: Tipo[] = ["bateria", "bateriaMalla", "bateriaCompacta"];
/** Dónde se para cada micrófono de un set, en metros a los lados de su centro: así no se corren todos hacia uno. */
const alrededorDelSet = [0, -.45, .45, -.9, .9];

const instrumentos: [RegExp, Tipo[]][] = [
  [/\b(?:bass|bajo)\b/, ["gabineteBajo", "bajo"]], [/\b(?:piano|key|keys|synth|synthe|teclado)\b/, ["teclado"]],
  [/conga|tumbadora/, ["congas", "congasTres"]], [/timbal/, ["timbales"]], [/bongo/, ["bongo"]], [/campana|cowbell|\bbell\b/, ["campana"]],
  [/snare|redoblante/, ["redoblante", "redoblanteAlto", ...sets]], [/^caja\b/, ["cajaVallenata"]], [/floor ?tom/, ["tomPiso", ...sets]], [/\btom\b/, ["tom", ...sets]], [/\btoys?\b/, ["toys"]], [/trumpet|trompeta/, ["trompeta"]], [/bombardino|eufonio|euphonium/, ["bombardino", "trompeta"]], [/banjo/, ["banjo"]],
  [/t-? ?bone|tr?ombon/, ["trombon"]], [/\bsax/, ["saxofon", "saxofonista"]], [/kick|bombon?\b/, ["bombo", "bomboAlto", "bateria"]],
  [/requinto/, ["requinto", "ampliGuitarra", "guitarra"]], [/vihuela/, ["vihuela", "guitarra"]], [/guitar|\bgtr/, ["ampliGuitarra", "guitarra"]], [/hi ?-?hat|\bhh\b/, ["hiHat", ...sets]], [/acorde?on/, ["acordeon"]], [/caja vallenata/, ["cajaVallenata"]], [/guacharaca|guira/, ["guacharaca"]],
  // Un overhead sin nombre de pieza va sobre la batería o, si el set está por piezas, sobre ellas.
  [/\b(?:oh ?[lr]?|over ?hea[dt])\b/, ["bateria", "bateriaMalla", "bateriaCompacta", "timbales", "bombo", "bomboAlto"]],
];

/** «D.I», «DI 2» o «DI1» dentro del nombre del canal: es la señal de una caja directa. */
const dichaDirecta = /\s*(?:D\.[IJ]\.?|\bDI(?![a-záéíóú]))\s*/i;
/** La casilla del micrófono también la nombra: «DI», «caja directa» o el modelo de la caja. */
const cajaDirecta = /\bDI\b|caja directa|\bradial\b|\bwhirlwind\b/i;

/** Quien canta: voz líder, coros y sus nombres en inglés, con el número que lleven. «Lead» solo cuenta si no nombra un instrumento. */
const deVoz = /\b(?:vocal(?:es)?|voz|voces|vox|coros?|coristas?|cantantes?|bgv)\b/;
const deLider = /\b(?:lead|lider|principal)\b/;
const deCoro = /\b(?:coros?|coristas?|bgv)\b/;
const palabrasDeVoz = /\b(?:vocal(?:es)?|voz|voces|vox|coros?|coristas?|cantantes?|bgv|lead|lider|principal)\b(?:\s*\d+\b)?/g;

/**
 * La persona del plano a la que le toca un canal de voz. «Coro 2 Requinto 1» es del primer requintista; «Líder», del
 * cantante que aún no tiene canal. Si no hay nadie, devuelve undefined y se pone un micrófono nuevo.
 */
function quienCanta(nombre: string, plano: Plano, ocupados: Map<string, number>): Elemento | undefined {
  const libre = (e: Elemento) => e.entradas.length + (ocupados.get(e.id) ?? 0) < MAX_ENTRADAS;
  const resto = nombre.replace(palabrasDeVoz, " ").replace(/[^a-z0-9]+/g, " ").trim();
  if (resto) {
    const personas = plano.elementos.filter(e => posturaDeMusico(e.tipo) && libre(e));
    const llamado = personas.find(e => limpiar(e.etiqueta).replace(/[^a-z0-9]+/g, " ").trim() === resto);
    if (llamado) return llamado;
    const familia = instrumentos.find(([patron]) => patron.test(resto))?.[1].filter(t => posturaDeMusico(t));
    const deFamilia = familia?.map(t => personas.filter(e => e.tipo === t)).find(l => l.length);
    return deFamilia?.[Number(/\d+/.exec(resto)?.[0] ?? 1) - 1];
  }
  const voces = plano.elementos.filter(e => e.tipo === "voz" && !e.entradas.length && !ocupados.has(e.id));
  const llamada = voces.find(e => limpiar(e.etiqueta) === nombre.trim());
  if (llamada) return llamada;
  const coro = (e: Elemento) => deCoro.test(limpiar(e.etiqueta));
  // Un coro no le quita el canal a un cantante con nombre propio.
  if (deCoro.test(nombre)) return voces.find(e => coro(e) || e.etiqueta === tipos.voz.nombre);
  return voces.filter(e => !coro(e)).sort((a, b) => a.y - b.y)[0];
}

const acotar = (valor: number, maximo: number) => Math.round(Math.min(maximo - .2, Math.max(.2, valor)) * 1000) / 1000;

/** ¿El equipo queda ahí sin cruzarse con otro, entero sobre su tarima y sin meterse en una? */
function cabe(plano: Plano, e: Elemento, otros: Elemento[]): boolean {
  const cerca = otros.filter(o => o.tipo === "tarima" || (!sePisa(o.tipo) && o.tipo !== "micPinza" && porDondeChoca(e, o)));
  const { cruces, avisos } = analizarPlano({ ...plano, elementos: [e, ...cerca] });
  return !cruces.some(c => c.a === e.id || c.b === e.id) && !avisos.some(a => a.elemento === e.id);
}

/** Deja el equipo en el sitio libre más cercano al que le tocaba, a su misma altura. Si no hay en 2,4 m, lo deja donde estaba. */
function apartar(plano: Plano, e: Elemento, otros: Elemento[]): void {
  const { x, y } = e;
  for (let radio = 0; radio <= 2.4; radio += .15) {
    const pasos = radio ? 16 : 1;
    for (let i = 0; i < pasos; i++) {
      // Primero hacia el público y luego alrededor, alternando los dos lados.
      const giro = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2 * Math.PI / pasos;
      e.x = acotar(x + radio * Math.sin(giro), plano.ancho);
      e.y = acotar(y - radio * Math.cos(giro), plano.fondo);
      if (cabe(plano, e, otros)) return;
    }
  }
  e.x = x;
  e.y = y;
}

/**
 * Pone la lista en el plano: cambia la señal y el micrófono de los canales que ya existen y crea la captación de los que
 * faltan, junto a su instrumento si está. Lanza un error sin tocar nada si la lista no se puede aplicar entera.
 */
export function aplicarListaDeCanales(texto: string, plano: Plano): ResultadoDeLista {
  const { lineas, ignoradas } = leerLineas(texto);
  if (!lineas.length) throw new Error("No encontré canales. Escribe una línea por canal, empezando por su número: «1 Bombo Beta 52».");
  const repetido = lineas.find((l, i) => lineas.findIndex(o => o.canal === l.canal) !== i);
  if (repetido) throw new Error(`El canal ${repetido.canal} está dos veces en la lista.`);

  const existentes = new Map(plano.elementos.flatMap(e => e.entradas.map(x => [x.canal, x] as const)));
  const nuevos: Elemento[] = [], cambios: (() => void)[] = [], cargaDeCaja: Elemento["entradas"] = [];
  const vistos = new Map<Tipo, number>(), cantan = new Map<string, number>();
  let caja = plano.elementos.find(e => e.tipo === "caja"), sueltos = 0, creados = 0, actualizados = 0;

  const esDeVoz = (nombre: string) => deVoz.test(nombre) || (deLider.test(nombre) && !instrumentos.some(([patron]) => patron.test(nombre)));
  /** El micrófono de reserva es igual al que se pidió: el del instrumento que nombre o, si no, el de la voz líder. */
  function originalDeReserva(nombre: string) {
    const otras = lineas.map(l => ({ ...l, nombre: limpiar(l.senal) }))
      .filter(l => !deReserva.test(l.nombre) && !cajaDirecta.test(l.microfono) && !dichaDirecta.test(l.senal));
    const patron = instrumentos.find(([p]) => p.test(nombre))?.[0];
    const voces = otras.filter(l => esDeVoz(l.nombre));
    const original = (patron && otras.find(l => patron.test(l.nombre))) || voces.find(l => deLider.test(l.nombre)) || voces[0];
    if (!original) return;
    const esVoz = esDeVoz(original.nombre), dicho = microfonoDeCatalogo(original.microfono);
    return { original, esVoz, modelo: dicho ?? (!original.microfono || /proveemos/i.test(original.microfono) ? (esVoz ? "Shure SM58" : "Shure SM57") : undefined) };
  }

  for (const { canal, senal, microfono, atril, fantasma } of lineas) {
    const pie = pieDeLista(atril);
    const nombre = limpiar(senal), modelo = microfonoDeCatalogo(microfono);
    const anterior = existentes.get(canal);
    const entrada: Elemento["entradas"][number] = { canal, senal, ...(modelo ? { microfono: modelo } : {}), ...(pie ? { pie } : {}), ...(fantasma ? { fantasma } : {}) };
    // Los repetidos del mismo instrumento se reparten en orden: el segundo «T-Bone» va con el segundo trombón.
    const directa = cajaDirecta.test(microfono) || dichaDirecta.test(senal);
    // La caja directa va junto a quien toca; el micrófono, junto al amplificador.
    const nombrada = instrumentos.find(([patron]) => patron.test(nombre))?.[1];
    const esVoz = deVoz.test(nombre) || (deLider.test(nombre) && !nombrada);
    // «Coro 1 Vihuela» es una voz: no gasta el turno de la vihuela.
    const familia = esVoz ? undefined : nombrada;
    // Un plano viejo puede traer el banjo como guitarra con ese nombre.
    const banjo = /banjo/.test(nombre) ? plano.elementos.filter(e => /banjo/i.test(e.etiqueta)) : [];
    const iguales = banjo.length ? banjo
      : (directa && familia ? [...familia].reverse() : familia)?.map(tipo => plano.elementos.filter(e => e.tipo === tipo)).find(l => l.length);
    const turno = iguales ? vistos.get(iguales[0].tipo) ?? 0 : 0;
    if (iguales) vistos.set(iguales[0].tipo, turno + 1);
    if (anterior) { cambios.push(() => Object.assign(anterior, entrada)); actualizados++; continue; }
    creados++;
    // Un repuesto o un talkback sin más va a la caja de escenario; si dice que es un micrófono, se pone el micrófono.
    if (/\b(?:spare|tal(?:k ?)?back|reserva|repuesto)\b/.test(nombre) && !/\bmi[ck]\b|microfono/.test(nombre)) {
      if (!caja) { caja = elementoNuevo("caja", .5, acotar(plano.fondo / 2, plano.fondo)); caja.entradas = []; apartar(plano, caja, plano.elementos); nuevos.push(caja); }
      cargaDeCaja.push(entrada);
      continue;
    }
    const reserva = deReserva.test(nombre) && !modelo && !directa ? originalDeReserva(nombre) : undefined;
    const tipo: Tipo = esVoz || reserva?.esVoz ? "voz" : directa ? "di"
      : /\b(?:oh ?[lr]?|over ?hea[dt]|aereo)\b/.test(nombre) ? "micAereo" : /short|corta/i.test(atril) ? "micJirafaCorta" : "micInstrumento";
    // Sin micrófono dicho va el de uso corriente: SM58 en la voz y SM57 en el instrumento. La caja directa no lleva.
    // «Proveemos» dice quién lo trae, no cuál es: también va el corriente.
    if (reserva) { if (reserva.modelo) entrada.microfono = reserva.modelo; }
    else if ((!microfono || (!modelo && /proveemos/i.test(microfono))) && tipo !== "di") entrada.microfono = tipo === "voz" ? "Shure SM58" : "Shure SM57";
    const cantante = esVoz && !deReserva.test(nombre) ? quienCanta(nombre, plano, cantan) : undefined;
    if (cantante && cantante.tipo !== "voz") {
      // Quien toca y canta necesita su micrófono de voz: se para delante, sin otra persona en él.
      cantan.set(cantante.id, (cantan.get(cantante.id) ?? 0) + 1);
      const giro = cantante.giro * Math.PI / 180;
      const e = elementoNuevo("voz", acotar(cantante.x + .62 * Math.sin(giro), plano.ancho), acotar(cantante.y - .62 * Math.cos(giro), plano.fondo));
      Object.assign(e, { z: cantante.z, giro: cantante.giro, etiqueta: recortarTexto(senal, MAX_ETIQUETA), entradas: [entrada] });
      e.musico = { ...e.musico, visible: false };
      if (cantante.grupo) e.grupo = cantante.grupo;
      if (microfono && !modelo) e.notas = recortarTexto(`Rider: ${microfono}`, 240);
      apartar(plano, e, [...plano.elementos, ...nuevos]);
      nuevos.push(e);
      continue;
    }
    if (cantante) {
      cantan.set(cantante.id, (cantan.get(cantante.id) ?? 0) + 1);
      const nota = microfono && !modelo ? `CH ${canal}, rider: ${microfono}` : "";
      cambios.push(() => {
        cantante.entradas.push(entrada);
        if (nota) cantante.notas = recortarTexto([cantante.notas, nota].filter(Boolean).join(" · "), 240);
      });
      continue;
    }
    // Si un equipo se llama como el canal («Vihuela», «Requinto 2»), es ese; si no, van en orden.
    const propio = tipo === "voz" ? undefined : iguales && plano.elementos.find(o => tipos[o.tipo] && iguales.some(i => i.tipo === o.tipo) && limpiar(o.etiqueta) === limpiar(senal.replace(dichaDirecta, " ").trim()));
    const instrumento = tipo === "voz" ? undefined : propio ?? iguales?.[Math.min(turno, iguales.length - 1)];
    const e = elementoNuevo(tipo, 0, 0);
    if (instrumento && tipo !== "di" && sets.includes(instrumento.tipo)) {
      e.x = acotar(instrumento.x + alrededorDelSet[turno % alrededorDelSet.length], plano.ancho);
      e.y = acotar(instrumento.y - .75, plano.fondo);
      e.z = instrumento.z;
    } else if (instrumento) {
      const corrido = !propio && turno >= iguales!.length ? .35 * (turno - iguales!.length + 1) : 0;
      e.x = acotar(instrumento.x + corrido + (tipo === "di" ? .6 : 0), plano.ancho);
      e.y = acotar(instrumento.y - (tipo === "di" ? .2 : .75), plano.fondo);
      e.z = instrumento.z;
    } else {
      // Sin instrumento en el plano, quedan en fila cerca del frente para que se vean y se muevan.
      const porFila = Math.max(1, Math.floor(plano.ancho - 1));
      e.x = acotar(.8 + sueltos % porFila, plano.ancho);
      e.y = acotar((tipo === "voz" ? 1.2 : 2.2) + Math.floor(sueltos / porFila), plano.fondo);
      sueltos++;
    }
    const sinDirecta = senal.replace(dichaDirecta, " ").trim();
    e.etiqueta = recortarTexto(tipo === "voz" ? senal : tipo === "di" ? `DI ${sinDirecta}`.trim() : `Mic. ${senal}`, MAX_ETIQUETA);
    // Si es inalámbrico, se anota además el equipo que pide el rider.
    if (microfono && (!modelo || /ulxd|d ?6000/i.test(microfono))) e.notas = recortarTexto(`Rider: ${microfono}`, 240);
    if (reserva) e.notas = recortarTexto(`Reserva: igual al de «${reserva.original.senal}» (CH ${reserva.original.canal})${!reserva.modelo ? `, ${reserva.original.microfono}` : ""}.`, 240);
    e.entradas = [entrada];
    apartar(plano, e, [...plano.elementos, ...nuevos]);
    nuevos.push(e);
  }

  if (plano.elementos.length + nuevos.length > MAX_ELEMENTOS)
    throw new Error(`La lista necesita ${nuevos.length} equipos y quedan ${MAX_ELEMENTOS - plano.elementos.length} espacios en el plano.`);
  if (cargaDeCaja.length && caja!.entradas.length + cargaDeCaja.length > MAX_ENTRADAS)
    throw new Error(`La caja de escenario no admite más de ${MAX_ENTRADAS} entradas.`);
  for (const cambiar of cambios) cambiar();
  if (cargaDeCaja.length) caja!.entradas.push(...cargaDeCaja);
  const usados = new Set(lineas.map(l => l.canal));
  if (plano.canalesVacios) plano.canalesVacios = plano.canalesVacios.filter(c => !usados.has(c));
  return { nuevos, creados, actualizados, ignoradas };
}
