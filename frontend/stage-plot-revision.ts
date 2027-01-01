// Revisión del plano (asistente, fase 1): controles con reglas fijas, sin IA.
// Cada control mira datos del plano (posición, giro, tipo, canales, patch, consumo) y devuelve hallazgos con su
// gravedad, los equipos implicados y, cuando existe, una corrección que no puede empeorar nada.
// Los límites son provisionales ("práctica común") hasta que llegue la lista de revisión con fuentes
// (Documentos del proyecto/Asistente/datos/revision.csv, prompt C3).

import { analizarPlano, nombreDe } from "./banco3d-analisis.ts";
import { filasDePatch } from "./stage-plot-cableado.ts";
import { colgar, excesoDelTramo, separacionDeGancho, soporteDe } from "./stage-plot-colgado.ts";
import { esLuz, lucesDe, lucesQueSeTocan, porDondeChoca, repartirLuces, textoDeLado } from "./stage-plot-sitio.ts";
import { desnivelDeTorres, editarPortico, estaArmado, piezasDe, porticoDe, porticosDe } from "./stage-plot-portico.ts";
import { cargasPorCircuito, equiposSinConsumo } from "./stage-plot-energia.ts";
import { montajeMusico, piezasLocales } from "./stage-plot-equipo.ts";
import { ubicacionMusico } from "./stage-plot-poses.ts";
import { coronillaNeutra } from "./stage-plot-humano.ts";
import { giroZ, type Vector } from "./stage-plot-espacio.ts";
import type { RolPA } from "./stage-plot-line-array.ts";
import { inventarioDelRider } from "./stage-plot-rider.ts";
import { sePisa, esBateria, espacioQueTapaPublico, formaDePublico, listaCanales, MAX_CANAL, MAX_PUBLICO, pisoEn, posturaDeMusico, sobreTablero, tipos, tiposSalida, zDeApoyo, type Elemento, type Plano, type Salida, type Tipo, type TipoSalida } from "./stage-plot-modelo.ts";

export type Gravedad = "alta" | "media" | "baja";

export interface Hallazgo {
  control: string;
  gravedad: Gravedad;
  mensaje: string;
  /** Equipos implicados; el primero es al que lleva «Ir al equipo». */
  elementos: string[];
  correccion?: { texto: string; aplicar: (plano: Plano) => void };
}

const controlesDeCanales = new Set(["canal-repetido", "canal-sin-fuente", "microfono-sin-canal"]);
/** Se corrige en los canales del equipo, no en su posición. */
export const esHallazgoDeCanales = (hallazgo: Hallazgo) => controlesDeCanales.has(hallazgo.control);

const controlesDeFaltantes = new Set(["sin-caja-escenario", "canales-sin-puerto", "consumo-sin-anotar", "sin-publico", "rider-incompleto"]);
/** Un dato que falta por completar, no un error de lo que ya está en el plano. */
export const esDatoFaltante = (hallazgo: Hallazgo) => controlesDeFaltantes.has(hallazgo.control);

/** Límites provisionales; se reemplazan por los de revision.csv cuando estén verificados. */
export const LIMITES = {
  /** Distancia máxima de un monitor de piso a su músico, en metros. */
  alcanceMonitor: 2.6,
  /** Medio ángulo del cono que cubre un monitor de piso, en grados. */
  conoMonitor: 60,
  /** Distancia máxima de un in-ear a su músico, en metros. */
  alcanceInEar: 3,
  /** Diferencia máxima entre las posiciones espejo de dos cajas de PA, en metros. */
  simetriaPA: 0.5,
  /** Distancia por delante del PA a partir de la cual un micrófono de voz queda frente a la caja, en metros. */
  delanteDelPA: 0.3,
  /** Distancia lateral máxima entre un micrófono de voz y una caja de PA para considerar el riesgo, en metros. */
  ladoDelPA: 3,
  /** Hasta dónde delante de la tarima una caja sigue siendo del PA principal y no un refuerzo, en metros. */
  adelantoPA: 3,
  /** Cable más largo que se acepta entre un equipo y la caja de escenario, en metros. */
  cableLargo: 25,
  /** Cuánto puede salir un equipo de la tarima antes de avisar, en metros. */
  fueraDeTarima: 0.05,
} as const;

const orden: Record<Gravedad, number> = { alta: 0, media: 1, baja: 2 };
const microfonos = new Set<Tipo>(["voz", "micInstrumento", "micJirafaCorta", "micAereo", "micPinza", "micInalambrico"]);
const voces = new Set<Tipo>(["voz", "micInalambrico"]);
/** Instrumentos que alguien toca aunque el plano no dibuje su figura. */
const tocados = new Set<Tipo>(["cajaVallenata", "guacharaca", "timbales", "bongo", "congasTres", "trombon", "cajon",
  "tamborAlegre", "djembe", "percusion", "pad", "saxofon", "timbalSolo", "violin", "viola", "violonchelo", "contrabajo", "guitarraClasica",
  "clarinete", "flauta", "bombardino"]);

const vuelta = (g: number) => ((g % 360) + 360) % 360;
const distancia = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Hacia dónde mira un equipo en planta: con giro 0 mira al público (−y). */
const mirada = (giro: number): [number, number] => { const [x, y] = giroZ([0, -1, 0], giro); return [x, y]; };
/** Giro con el que un equipo en `desde` mira hacia `hacia`. */
export const giroHacia = (desde: [number, number], hacia: [number, number]) =>
  Math.round(vuelta(Math.atan2(hacia[0] - desde[0], -(hacia[1] - desde[1])) * 180 / Math.PI));

function angulo(desde: [number, number], giro: number, hacia: [number, number]) {
  const [mx, my] = mirada(giro);
  const dx = hacia[0] - desde[0], dy = hacia[1] - desde[1];
  const largo = Math.hypot(dx, dy) || 1;
  return Math.acos(Math.max(-1, Math.min(1, (mx * dx + my * dy) / largo))) * 180 / Math.PI;
}

interface Persona { elemento: Elemento; punto: [number, number] }

/** Dónde está la persona que usa el equipo: su cabeza si hay figura; si no, detrás del instrumento. */
function personaDe(e: Elemento): Persona | undefined {
  if (voces.has(e.tipo)) return { elemento: e, punto: [e.x, e.y] };
  if (posturaDeMusico(e.tipo)) {
    // Para orientar una cuña importa la coronilla en postura neutra.
    // Evitar reconstruir el rostro, las manos y los brazos para hallar ese punto.
    if(e.tipo!=="saxofon" && e.tipo!=="saxofonista" && !esBateria(e.tipo)){
      const {s,y}=ubicacionMusico(e,()=>piezasLocales(e,false,false));
      const [dx,dy]=giroZ([coronillaNeutra[0]*s,y+coronillaNeutra[1]*s,0],e.giro);
      return {elemento:e,punto:[e.x+dx,e.y+dy]};
    }
    const montaje = montajeMusico({ ...e, musico: { ...e.musico, visible: true } });
    if (montaje?.coronilla) {
      const [x, y] = giroZ(montaje.coronilla as Vector, e.giro);
      return { elemento: e, punto: [e.x + x, e.y + y] };
    }
  }
  if (posturaDeMusico(e.tipo) || tocados.has(e.tipo)) {
    const [x, y] = giroZ([0, e.fondo / 2 + 0.3, 0], e.giro);
    return { elemento: e, punto: [e.x + x, e.y + y] };
  }
  return undefined;
}

/** Reúne a las personas: un cantante junto a su instrumento cuenta como la misma persona. */
function personas(plano: Plano): Persona[] {
  const todas = plano.elementos.flatMap(e => personaDe(e) ?? []);
  const instrumentos = todas.filter(p => !voces.has(p.elemento.tipo));
  return todas.filter(p => !voces.has(p.elemento.tipo) || !instrumentos.some(i => distancia(i.punto, p.punto) < 0.9));
}

const rolDeSalida: Partial<Record<TipoSalida, RolPA>> = {
  cuna: "cuna", inear: "inEar", sidefill: "sideFill", drumfill: "drumFill", principal: "principal", subs: "subs", frontfill: "frontFill", outfill: "outFill", delay: "delay",
};

/** Papel del altavoz en el sistema: el rol escrito en el equipo o, si no tiene, el de la mezcla que lo alimenta. */
function papelDe(plano: Plano, e: Elemento): RolPA | undefined {
  const salida = e.rol ? undefined : plano.salidas?.find(s => s.elementoId === e.id);
  return e.rol ?? (salida && rolDeSalida[salida.tipo]);
}

/** Cajas que suenan hacia el público. Los subgraves van aparte. */
const cajasPA = new Set<Tipo>(["pa", "lineArray"]);
const papelesDeMonitoreo = new Set<RolPA | undefined>(["sideFill", "drumFill", "cuna"]);

const nombre = (e: Elemento) => `«${nombreDe(e)}»`;

/** Altavoces que puede alimentar cada tipo de mezcla. «Otro» admite cualquier equipo de audio. */
const altavocesDeMezcla: Record<TipoSalida, ReadonlySet<Tipo> | undefined> = {
  cuna: new Set<Tipo>(["monitor"]), inear: new Set<Tipo>(["inEar"]), sidefill: new Set<Tipo>(["monitor", "pa", "sub", "lineArray"]),
  drumfill: new Set<Tipo>(["monitor", "pa", "sub"]), principal: new Set<Tipo>(["pa", "lineArray"]), subs: new Set<Tipo>(["sub"]),
  frontfill: new Set<Tipo>(["pa", "monitor"]), outfill: new Set<Tipo>(["pa", "lineArray"]), delay: new Set<Tipo>(["pa", "lineArray"]), otro: undefined,
};
const queEsperaLaMezcla: Record<TipoSalida, string> = {
  cuna: "un monitor de piso", inear: "un sistema in-ear", sidefill: "un monitor o una caja PA", drumfill: "un monitor, una caja PA o un subgrave",
  principal: "una caja PA o un line array", subs: "un subgrave", frontfill: "una caja PA o un monitor", outfill: "una caja PA o un line array",
  delay: "una caja PA o un line array", otro: "un equipo de audio",
};

/**
 * Cómo encaja un equipo como destino de una mezcla: «altavoz» si es el aparato que la reproduce,
 * «musico» si es el instrumento o la voz de quien la recibe. Cualquier otro equipo no encaja.
 */
export function encajeDeMezcla(tipo: TipoSalida, e: Elemento): "altavoz" | "musico" | undefined {
  const permitidos = altavocesDeMezcla[tipo];
  if (permitidos ? permitidos.has(e.tipo) : tipos[e.tipo].grupo === "audio") return "altavoz";
  if (voces.has(e.tipo) || posturaDeMusico(e.tipo) || tocados.has(e.tipo)) return "musico";
  return undefined;
}

/** Mezclas que piden un canal que no está en la lista: se renumeró, se quitó o se escribió mal. */
function revisarCanalesDeMezclas(plano: Plano): Hallazgo[] {
  const hay = new Set(plano.elementos.flatMap(e => e.entradas.map(x => x.canal)));
  return (plano.salidas ?? []).flatMap((salida, indice): Hallazgo[] => {
    const faltan = (salida.canales ?? []).filter(c => !hay.has(c));
    if (!faltan.length) return [];
    const uno = faltan.length === 1;
    return [{
      control: "mezcla-canal-inexistente", gravedad: "media",
      mensaje: `La mezcla «${salida.nombre.trim() || `Mezcla ${indice + 1}`}» lleva ${uno ? "el canal" : "los canales"} ${faltan.join(", ")}, que no ${uno ? "está" : "están"} en la lista.`,
      elementos: salida.elementoId ? [salida.elementoId] : [],
      correccion: {
        texto: uno ? "Quitarlo de la mezcla" : "Quitarlos de la mezcla",
        aplicar: p => {
          const s = p.salidas?.find(x => x.id === salida.id), quedan = s?.canales?.filter(c => !faltan.includes(c));
          if (s) { if (quedan?.length) s.canales = quedan; else delete s.canales; }
        },
      },
    }];
  });
}

/** Mezclas vinculadas a un equipo que no puede reproducirlas ni es de un músico. */
function revisarMezclas(plano: Plano): Hallazgo[] {
  return (plano.salidas ?? []).flatMap((salida: Salida, indice): Hallazgo[] => {
    const e = salida.elementoId ? plano.elementos.find(x => x.id === salida.elementoId) : undefined;
    if (!e || encajeDeMezcla(salida.tipo, e)) return [];
    const mezcla = `«${salida.nombre.trim() || `Mezcla ${indice + 1}`}» (${tiposSalida[salida.tipo]})`;
    return [{
      control: "mezcla-equipo-incompatible", gravedad: "media",
      mensaje: `La mezcla ${mezcla} va a ${nombre(e)}, que no es ${queEsperaLaMezcla[salida.tipo]} ni el instrumento o la voz de un músico.`,
      elementos: [e.id],
      correccion: {
        texto: "Quitar el equipo de la mezcla",
        aplicar: p => { const s = p.salidas?.find(x => x.id === salida.id); if (s) delete s.elementoId; },
      },
    }];
  });
}

function revisarCanales(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  const porCanal = new Map<number, Elemento[]>();
  for (const e of plano.elementos) for (const entrada of e.entradas) porCanal.set(entrada.canal, [...(porCanal.get(entrada.canal) ?? []), e]);
  const ocupados = (plano.canalesVacios ?? []).filter(canal => porCanal.has(canal));
  if (ocupados.length) hallazgos.push({
    control: "canal-vacio-usado", gravedad: "media",
    mensaje: `${ocupados.length === 1 ? `El canal ${ocupados[0]} figura vacío` : `Los canales ${ocupados.join(", ")} figuran vacíos`} en el rider, pero el plano ${ocupados.length === 1 ? "lo" : "los"} usa.`,
    elementos: [...new Set(ocupados.flatMap(canal => porCanal.get(canal)!.map(e => e.id)))],
    correccion: { texto: "Quitar de los canales vacíos", aplicar: p => {
      const quedan = (p.canalesVacios ?? []).filter(canal => !ocupados.includes(canal));
      if (quedan.length) p.canalesVacios = quedan; else delete p.canalesVacios;
    } },
  });
  for (const [canal, equipos] of [...porCanal].sort((a, b) => a[0] - b[0])) {
    if (equipos.length < 2) continue;
    hallazgos.push({
      control: "canal-repetido", gravedad: "alta",
      mensaje: `El canal ${canal} está en ${equipos.length} entradas: ${[...new Set(equipos.map(nombre))].join(", ")}.`,
      elementos: [...new Set(equipos.map(e => e.id))],
      correccion: {
        texto: "Pasar las repetidas a canales libres",
        aplicar: p => {
          const usados = new Set([...p.elementos.flatMap(e => e.entradas.map(x => x.canal)), ...p.canalesVacios ?? []]);
          let siguiente = 1;
          let primera = true;
          for (const e of p.elementos) for (const entrada of e.entradas) {
            if (entrada.canal !== canal) continue;
            if (primera) { primera = false; continue; }
            while (usados.has(siguiente) && siguiente <= MAX_CANAL) siguiente++;
            if (siguiente > MAX_CANAL) return;
            entrada.canal = siguiente;
            usados.add(siguiente);
          }
        },
      },
    });
  }
  for (const e of plano.elementos) {
    if (e.entradas.some(x => !x.senal.trim()))
      hallazgos.push({ control: "canal-sin-fuente", gravedad: "baja", mensaje: `${nombre(e)} tiene un canal sin nombre de señal.`, elementos: [e.id] });
    if (microfonos.has(e.tipo) && !e.entradas.length && !canalEnInstrumentoVecino(plano, e))
      hallazgos.push({ control: "microfono-sin-canal", gravedad: "media", mensaje: `${nombre(e)} no tiene canal asignado.`, elementos: [e.id] });
  }
  return hallazgos;
}

/** Un micrófono sin canal propio puede llevar el canal en el instrumento que capta (por ejemplo, el de la guitarra). */
function canalEnInstrumentoVecino(plano: Plano, mic: Elemento) {
  return plano.elementos.some(o => o !== mic && !microfonos.has(o.tipo) && o.entradas.length > 0
    && Math.hypot(o.x - mic.x, o.y - mic.y) <= 1.5);
}

function revisarMonitores(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  const gente = personas(plano);
  // Un side fill o drum fill monitorea aunque sea una caja PA o un line array; un monitor usado de front fill suena para el público.
  const monitores = plano.elementos.filter(e => e.tipo === "monitor" ? papelDe(plano, e) !== "frontFill" : cajasPA.has(e.tipo) && papelesDeMonitoreo.has(papelDe(plano, e)));
  const inEars = plano.elementos.filter(e => e.tipo === "inEar");
  const laterales = new Set(monitores.filter(e => papelDe(plano, e) === "sideFill").map(e => e.id));
  if (!gente.length) return hallazgos;
  if (!monitores.length && !inEars.length) {
    return [{ control: "sin-monitores", gravedad: "media", mensaje: `El plano tiene ${gente.length} ${gente.length === 1 ? "músico" : "músicos"} y ningún monitor ni in-ear.`, elementos: [gente[0].elemento.id] }];
  }
  // Un in-ear vinculado al músico lo cubre aunque el plano no dibuje la petaca. Una cuña o un sidefill tienen que estar en el escenario.
  const vinculados = new Set((plano.salidas ?? []).flatMap(s => s.tipo === "inear" && s.elementoId ? [s.elementoId] : []));
  const cubre = (m: Elemento, p: Persona) => distancia([m.x, m.y], p.punto) <= LIMITES.alcanceMonitor
    && angulo([m.x, m.y], m.giro, p.punto) <= LIMITES.conoMonitor;

  for (const p of gente) {
    const con = monitores.some(m => laterales.has(m.id) || cubre(m, p))
      || inEars.some(i => distancia([i.x, i.y], p.punto) <= LIMITES.alcanceInEar)
      || vinculados.has(p.elemento.id);
    if (!con) hallazgos.push({ control: "musico-sin-monitor", gravedad: "media", mensaje: `${nombre(p.elemento)} no tiene un monitor que lo apunte ni un in-ear cerca.`, elementos: [p.elemento.id] });
  }
  for (const m of monitores) {
    if (laterales.has(m.id) || gente.some(p => cubre(m, p))) continue;
    const cercana = gente.map(p => ({ p, d: distancia([m.x, m.y], p.punto) })).filter(x => x.d <= LIMITES.alcanceMonitor + 0.5).sort((a, b) => a.d - b.d)[0];
    if (!cercana) {
      hallazgos.push({ control: "monitor-sin-musico", gravedad: "baja", mensaje: `${nombre(m)} no tiene ningún músico cerca.`, elementos: [m.id] });
      continue;
    }
    const giro = giroHacia([m.x, m.y], cercana.p.punto);
    hallazgos.push({
      control: "monitor-no-apunta", gravedad: "media",
      mensaje: `${nombre(m)} no apunta a ${nombre(cercana.p.elemento)}.`,
      elementos: [m.id, cercana.p.elemento.id],
      correccion: { texto: `Girarlo hacia ${nombre(cercana.p.elemento)} (${giro}°)`, aplicar: p => { const e = p.elementos.find(x => x.id === m.id); if (e) e.giro = giro; } },
    });
  }
  return hallazgos;
}

/** Para la pantalla y las luces: por qué lado se cruzan y cuánto. */
function dondeSeCruzan(a: Elemento, b: Elemento): string {
  const base = [a, b].find(e => e.tipo === "led") ?? [a, b].find(esLuz), otro = base === a ? b : a;
  const choque = base && porDondeChoca(base, otro);
  return choque ? ` ${nombre(otro)} entra ${choque.metros.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m ${textoDeLado(choque.lado)} en ${nombre(base)}.` : "";
}

function revisarEspacio(plano: Plano): Hallazgo[] {
  const informe = analizarPlano(plano);
  const porId = new Map(plano.elementos.map(e => [e.id, e]));
  const hallazgos: Hallazgo[] = [];
  // Las alturas libres pueden ser deliberadas. Advertir sin modificar planos existentes.
  for (const e of plano.elementos) {
    if (e.z <= pisoEn(plano, e.x, e.y) || !["sub", "monitor", "teclado", "bateria", "bateriaMalla", "bateriaCompacta"].includes(e.tipo)) continue;
    const debajo = plano.elementos.filter(t => t !== e && sobreTablero(t, e.x, e.y) && t.z < e.z);
    if (!debajo.some(t => t.tipo === "tarima")) continue;
    const cima = Math.max(...debajo.map(t => t.z + t.alto));
    if (e.z > cima + .003) hallazgos.push({ control: "revisar-apoyo", gravedad: "media",
      mensaje: `${nombre(e)} queda ${Math.round((e.z-cima)*1000)} mm por encima del apoyo. Confirma la altura Z o el soporte.`, elementos: [e.id] });
  }
  for (const c of informe.internos) {
    hallazgos.push({ control: "cruce-interno", gravedad: "media",
      mensaje: `En ${nombre(porId.get(c.a)!)} el cuerpo del músico se cruza con el instrumento o el asiento. Revisa la postura y las medidas en 3D.`,
      elementos: [c.a] });
  }
  for (const c of informe.cruces) {
    const a = porId.get(c.a)!, b = porId.get(c.b)!;
    // Un micrófono de pinza va sujeto a su instrumento a propósito.
    if (a.tipo === "micPinza" || b.tipo === "micPinza") continue;
    if (sePisa(a.tipo) || sePisa(b.tipo)) continue;
    hallazgos.push({ control: "equipos-encimados", gravedad: "alta", mensaje: `${nombre(a)} y ${nombre(b)} ocupan el mismo espacio.${dondeSeCruzan(a, b)}`, elementos: [a.id, b.id] });
  }
  for (const aviso of informe.avisos) {
    const e = porId.get(aviso.elemento)!;
    if (aviso.apoyoParcial) hallazgos.push({ control: "apoyo-parcial", gravedad: "alta", mensaje: `${nombre(e)} ${aviso.texto}.`, elementos: [e.id] });
    if (aviso.exceso !== undefined && aviso.exceso > LIMITES.fueraDeTarima + 1e-9)
      hallazgos.push({ control: "fuera-de-tarima", gravedad: "alta", mensaje: `${nombre(e)} sale ${Number((aviso.exceso * 100).toFixed(1)).toLocaleString("es-CO")} cm de la ${aviso.borde}.`, elementos: [e.id] });
    if (aviso.choque !== undefined && aviso.choque > LIMITES.fueraDeTarima + 1e-9)
      hallazgos.push({ control: "choca-con-tarima", gravedad: "alta", mensaje: `${nombre(e)} está en el piso y se mete ${Number((aviso.choque * 100).toFixed(1)).toLocaleString("es-CO")} cm en la tarima.`, elementos: [e.id] });
  }
  return hallazgos;
}

const soloDeUnLado = (cajas: Elemento[], lado: string): Hallazgo => ({ control: "pa-asimetrico", gravedad: "media",
  mensaje: `El PA está solo ${lado}: ${cajas.map(nombre).join(", ")}. Si faltó el otro lado, usa «Duplicar al lado opuesto».`, elementos: cajas.map(e => e.id) });

function revisarPA(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  const pa = plano.elementos.filter(e => cajasPA.has(e.tipo) && !papelesDeMonitoreo.has(papelDe(plano, e)));
  const forma = plano.publico ? formaDePublico(plano) : "frontal", lateral = forma === "lateral";
  // Ejes vistos desde el público: `ancho` corre de un lado al otro del PA y `hacia` crece en dirección al público.
  const ancho = (e: Elemento) => lateral ? e.y : e.x, largo = lateral ? plano.fondo : plano.ancho;
  const hacia = (e: Elemento) => !lateral ? -e.y : plano.ladoPublico === "izquierda" ? -e.x : e.x - plano.ancho;
  // Solo el PA principal debe ser simétrico: los refuerzos con rol y los que están dentro del público no cuentan, pero sí en el riesgo de realimentación.
  const principal = pa.filter(e => [undefined, "principal"].includes(papelDe(plano, e)) && hacia(e) <= LIMITES.adelantoPA);
  // En una escena central, en esquina o con público a ambos costados no hay un eje único que deba quedar en espejo.
  if (principal.length >= 2 && !["alrededor", "esquina", "dosCostados"].includes(forma)) {
    const [ladoA, ladoB] = lateral ? ["hacia el frente", "hacia el fondo"] : ["a la izquierda", "a la derecha"];
    const orden = (a: Elemento, b: Elemento) => hacia(b) - hacia(a);
    const primeros = principal.filter(e => ancho(e) < largo / 2).sort(orden), segundos = principal.filter(e => ancho(e) > largo / 2).sort(orden);
    if (!primeros.length !== !segundos.length) hallazgos.push(soloDeUnLado(principal, primeros.length ? ladoA : ladoB));
    else if (primeros.length !== segundos.length) {
      hallazgos.push({ control: "pa-asimetrico", gravedad: "baja", mensaje: `El PA tiene ${primeros.length} ${primeros.length === 1 ? "caja" : "cajas"} ${ladoA} y ${segundos.length} ${ladoB}.`, elementos: principal.map(e => e.id) });
    } else {
      const espejo = (a: Elemento, b: Elemento) => a.tipo === b.tipo && Math.abs(ancho(a) - (largo - ancho(b))) <= LIMITES.simetriaPA && Math.abs(hacia(a) - hacia(b)) <= LIMITES.simetriaPA;
      const libres = [...segundos];
      const sinPar = primeros.filter(a => {
        const i = libres.findIndex(b => espejo(a, b));
        if (i >= 0) libres.splice(i, 1);
        return i < 0;
      });
      sinPar.forEach((a, i) => hallazgos.push({ control: "pa-asimetrico", gravedad: "baja", mensaje: `${nombre(a)} y ${nombre(libres[i])} no quedan en posiciones espejo.`, elementos: [a.id, libres[i].id] }));
    }
  }
  // Una sola caja en el centro es válida; corrida hacia un costado suele ser un lado que faltó copiar.
  if (principal.length === 1 && !["alrededor", "esquina", "dosCostados"].includes(forma) && Math.abs(ancho(principal[0]) - largo / 2) > largo / 4)
    hallazgos.push(soloDeUnLado(principal, ancho(principal[0]) < largo / 2 ? (lateral ? "hacia el frente" : "a la izquierda") : lateral ? "hacia el fondo" : "a la derecha"));
  for (const mic of plano.elementos.filter(e => voces.has(e.tipo))) {
    // Delante es hacia donde mira la caja, no siempre el frente de la tarima: el PA de un público lateral va girado.
    const caja = pa.find(c => {
      const [mx, my] = mirada(c.giro), dx = mic.x - c.x, dy = mic.y - c.y;
      return dx * mx + dy * my > c.fondo / 2 + LIMITES.delanteDelPA && Math.abs(dx * my - dy * mx) <= LIMITES.ladoDelPA;
    });
    if (caja) hallazgos.push({ control: "voz-delante-del-pa", gravedad: "alta", mensaje: `${nombre(mic)} está delante de ${nombre(caja)}: riesgo de realimentación.`, elementos: [mic.id, caja.id] });
  }
  return hallazgos;
}

/** Pórticos y equipos colgados: posición y uniones. No dice nada sobre cargas ni estabilidad. */
function revisarEstructuras(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  const cm = (m: number) => `${Math.max(1, Math.round(m * 100))} cm`;
  const incompletos = new Set<string>();
  for (const e of plano.elementos) {
    const id = e.estructura?.id;
    if (!id || incompletos.has(id) || porticoDe(plano, e)) continue;
    incompletos.add(id);
    hallazgos.push({ control: "portico-incompleto", gravedad: "media",
      mensaje: `${nombre(e)} es de una estructura a la que le faltan piezas o que quedó repartida en varios grupos.`,
      elementos: plano.elementos.filter(o => o.estructura?.id === id).map(o => o.id),
      correccion: { texto: "Dejar sus piezas sueltas", aplicar: p => { for (const o of p.elementos) if (o.estructura?.id === id) delete o.estructura; } } });
  }
  for (const portico of porticosDe(plano)) {
    const elementos = [portico.travesano, ...piezasDe(portico).filter(e => e !== portico.travesano)].map(e => e.id);
    if (!estaArmado(portico)) {
      const cabe = !editarPortico(structuredClone(plano), structuredClone(portico), {});
      hallazgos.push({ control: "portico-desarmado", gravedad: "media", mensaje: `Las piezas de «${portico.grupo}» no coinciden: ${portico.atras ? "las vigas no quedan sobre las cuatro torres" : "el travesaño no queda sobre las dos torres"}.`, elementos,
        ...(cabe ? { correccion: { texto: portico.atras ? "Volver a armarlo con las medidas de adelante" : "Volver a armarlo con las medidas del travesaño", aplicar: (p: Plano) => {
          const vigente = porticoDe(p, p.elementos.find(e => e.id === portico.travesano.id));
          if (vigente) editarPortico(p, vigente, {});
        } } } : {}) });
    }
    const desnivel = desnivelDeTorres(plano, portico);
    if (desnivel > 0.001) hallazgos.push({ control: "portico-desnivel", gravedad: "alta",
      mensaje: `«${portico.grupo}» no apoya parejo: bajo sus torres hay ${cm(desnivel)} de diferencia de nivel. Muévelo para que ${portico.atras ? "las cuatro" : "las dos"} queden completas en el mismo piso.`, elementos });
  }
  for (const { a, b, soporte, metros } of lucesQueSeTocan(plano)) {
    const cabe = !repartirLuces(structuredClone(plano), soporte);
    hallazgos.push({ control: "luces-se-tocan", gravedad: "media", elementos: [a.id, b.id, soporte.id],
      mensaje: metros > 0.01 ? `${nombre(a)} y ${nombre(b)} se pisan ${cm(metros)} en ${nombre(soporte)}.` : `${nombre(a)} y ${nombre(b)} se tocan en ${nombre(soporte)}.`,
      ...(cabe ? { correccion: { texto: `Repartir las ${lucesDe(plano, soporte).length} luces`, aplicar: (p: Plano) => {
        const base = p.elementos.find(e => e.id === soporte.id);
        if (base) repartirLuces(p, base);
      } } } : {}) });
  }
  for (const e of plano.elementos) {
    if (!e.colgadoDe) continue;
    const soporte = soporteDe(plano, e);
    if (!soporte) {
      hallazgos.push({ control: "colgado-sin-soporte", gravedad: "alta", mensaje: `${nombre(e)} estaba colgado de una estructura que ya no está en el plano o que quedó de pie.`, elementos: [e.id],
        correccion: { texto: "Quitar la unión y apoyarlo en el piso", aplicar: p => {
          const equipo = p.elementos.find(o => o.id === e.id);
          if (equipo) { delete equipo.colgadoDe; equipo.z = zDeApoyo(p, equipo); }
        } } });
      continue;
    }
    const cabe = !colgar(plano, { ...e }, soporte);
    const volver = (texto: string) => cabe ? { correccion: { texto, aplicar: (p: Plano) => {
      const equipo = p.elementos.find(o => o.id === e.id), base = equipo && soporteDe(p, equipo);
      if (equipo && base) colgar(p, equipo, base);
    } } } : {};
    const exceso = excesoDelTramo(plano, soporte, e);
    const separado = separacionDeGancho(soporte, e);
    if (exceso > 0.01) hallazgos.push({ control: "colgado-fuera-del-tramo", gravedad: "media",
      mensaje: `${nombre(e)} se sale ${cm(exceso)} del tramo libre de ${nombre(soporte)}.`, elementos: [e.id, soporte.id], ...volver("Meterlo en el tramo libre") });
    else if (separado > 0.01) hallazgos.push({ control: "colgado-separado", gravedad: "media",
      mensaje: `${nombre(e)} quedó a ${cm(separado)} de ${nombre(soporte)}, de donde cuelga.`, elementos: [e.id, soporte.id], ...volver("Volver a pegarlo a la estructura") });
  }
  return hallazgos;
}

/** El espacio alrededor puede ocupar toda la zona de público y borrarla del plano. */
function revisarPublico(plano: Plano): Hallazgo[] {
  const ocupado = espacioQueTapaPublico(plano);
  if (!ocupado) return [];
  const hasta = Math.min(MAX_PUBLICO, ocupado + 10);
  return [{
    control: "publico-sin-sitio", gravedad: "media", elementos: [],
    mensaje: `El público llega a ${plano.publico!.toLocaleString("es-CO")} m de la tarima, pero el espacio alrededor ya ocupa ${ocupado.toLocaleString("es-CO")} m${!["frontal", "lateral"].includes(formaDePublico(plano)) ? " en algún lado" : ""}: ahí no queda público.`,
    correccion: { texto: `Llevar el público hasta ${hasta.toLocaleString("es-CO")} m`, aplicar: p => { p.publico = hasta; } },
  }];
}

function revisarCableYEnergia(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  for (const fila of filasDePatch(plano)) {
    if (fila.metros <= LIMITES.cableLargo) continue;
    hallazgos.push({ control: "cable-largo", gravedad: "media", mensaje: `El cable de ${nombre(fila.equipo)} (canal ${fila.entrada.canal}) a ${nombre(fila.caja)} mide ${fila.metros.toFixed(1)} m.`, elementos: [fila.equipo.id, fila.caja.id] });
  }
  for (const c of cargasPorCircuito(plano)) {
    const ids = c.equipos.map(e => e.id);
    if (c.estado === "excedido") hallazgos.push({ control: "circuito-excedido", gravedad: "alta", mensaje: `El circuito ${c.circuito} pide ${Math.round(c.uso * 100)} % de su breaker.`, elementos: ids });
    else if (c.estado === "alto") hallazgos.push({ control: "circuito-alto", gravedad: "media", mensaje: `El circuito ${c.circuito} pasa del 80 % de su breaker (${Math.round(c.uso * 100)} %).`, elementos: ids });
    else if (c.estado === "sin-circuito") hallazgos.push({ control: "consumo-sin-circuito", gravedad: "baja", mensaje: c.equipos.length === 1 ? "1 equipo con consumo no tiene circuito asignado." : `${c.equipos.length} equipos con consumo no tienen circuito asignado.`, elementos: ids });
  }
  return hallazgos;
}

/** Lo que el plano todavía no dice. Va en gravedad baja: se avisa sin frenar la exportación. */
function revisarFaltantes(plano: Plano): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  const agrega = (control: string, mensaje: string, elementos: string[] = []) => hallazgos.push({ control, gravedad: "baja", mensaje, elementos });
  const canales = listaCanales(plano);
  if (canales.length && !plano.elementos.some(e => e.tipo === "caja"))
    agrega("sin-caja-escenario", "Falta la caja de escenario: hay canales, pero el plano no dice a dónde se conectan.");
  else {
    const sueltos = canales.filter(({ entrada }) => !entrada.patch);
    if (sueltos.length) agrega("canales-sin-puerto", `Sin puerto en la caja de escenario: ${sueltos.length === 1 ? "canal" : "canales"} ${sueltos.map(c => c.entrada.canal).join(", ")}.`, [sueltos[0].elemento.id]);
  }
  const sinConsumo = equiposSinConsumo(plano);
  if (sinConsumo.length) {
    const resto = sinConsumo.length - 3;
    agrega("consumo-sin-anotar", `Falta el consumo de ${sinConsumo.length} equipo${sinConsumo.length === 1 ? "" : "s"}: ${sinConsumo.slice(0, 3).map(nombre).join(", ")}${resto > 0 ? ` y ${resto} más` : ""}. Sin ese dato, la carga por circuito queda incompleta.`, sinConsumo.map(e => e.id));
  }
  const pendientes = (inventarioDelRider(plano)?.equipos ?? []).filter(e => e.colocados < e.rider);
  if (pendientes.length) {
    const resto = pendientes.length - 3;
    agrega("rider-incompleto", `Falta${pendientes.length === 1 ? "" : "n"} en el plano ${pendientes.length} equipo${pendientes.length === 1 ? "" : "s"} del rider: ${pendientes.slice(0, 3).map(e => `${e.nombre} (${e.colocados} de ${e.rider})`).join(", ")}${resto > 0 ? ` y ${resto} más` : ""}.`);
  }
  if (plano.elementos.length && !plano.publico)
    agrega("sin-publico", "Falta la zona de público. Actívala arriba, en las medidas del montaje.");
  return hallazgos;
}

export type ParEncimado = readonly [string, string];

/** Pares de equipos que ocupan el mismo espacio, para marcarlos en la planta. */
export const paresEncimados = (hallazgos: readonly Hallazgo[]): ParEncimado[] =>
  hallazgos.filter(h => h.control === "equipos-encimados").map(({ elementos: [a, b] }) => [a, b]);

/** Revisa el plano completo. No lo modifica. */
export function revisarPlano(plano: Plano): Hallazgo[] {
  return [...revisarCanales(plano), ...revisarEspacio(plano), ...revisarEstructuras(plano), ...revisarMonitores(plano), ...revisarMezclas(plano), ...revisarCanalesDeMezclas(plano), ...revisarPA(plano), ...revisarPublico(plano), ...revisarCableYEnergia(plano), ...revisarFaltantes(plano)]
    .sort((a, b) => orden[a.gravedad] - orden[b.gravedad]);
}

export function resumenRevision(hallazgos: Hallazgo[]) {
  if (!hallazgos.length) return "Sin avisos: no encontré problemas con estos controles.";
  const cuenta = (g: Gravedad) => hallazgos.filter(h => h.gravedad === g).length;
  const partes = ([["alta", "alto"], ["media", "medio"], ["baja", "bajo"]] as const)
    .filter(([g]) => cuenta(g)).map(([g, n]) => `${cuenta(g)} ${n}${cuenta(g) === 1 ? "" : "s"}`);
  return `${hallazgos.length} aviso${hallazgos.length === 1 ? "" : "s"}: ${partes.join(", ")}.`;
}
