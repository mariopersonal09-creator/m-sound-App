// Página del asistente (Etapa 5B). Solo muestra: entender la pregunta, ejecutar la orden,
// analizar, redactar y verificar los hace el backend (compartido/servicios/asistente.ts). Sin IA.

import "./version-nueva.ts";
import type { Analisis } from "../.contrato/compartido/core/asistente_analisis";
import type { LlegadaFila, Orden, RespuestaAsistente } from "../.contrato/compartido/core/asistente_orden";
import type { Escenario } from "../.contrato/compartido/core/escenario";
import type { Medicion } from "../.contrato/compartido/core/medicion";
import type { Procedencia } from "../.contrato/compartido/core/resultado";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN } from "../compartido/etiquetas.ts";
import { mensajeDeError, servicio } from "./servidor.ts";
import { descargarTexto, leerArchivoElegido, nombreSeguro } from "./escenario_archivo.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** s → «12,345 ms» (solo formato para mostrar). */
const ms = (s: number) => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;
const fmtHz = (f: number) => (f >= 1000 ? `${(f / 1000).toFixed(1).replace(".", ",")} kHz` : `${Math.round(f)} Hz`);
const cambio = (s: number) => `${s > 0 ? "+" : ""}${ms(s)}`;
const ORIGEN = { motor: "motor", escenario: "escenario", asistente: "asistente" } as const;

function el(tag: string, texto?: string, clase?: string): HTMLElement {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function tabla(cabecera: string[], filas: (string | HTMLElement)[][]): HTMLElement {
  const contenedor = el("div", undefined, "tabla-desplazable");
  const t = el("table"), thead = el("thead"), tr = el("tr"), tbody = el("tbody");
  for (const c of cabecera) tr.append(el("th", c));
  thead.append(tr);
  for (const fila of filas) {
    const f = el("tr");
    fila.forEach((celda, k) => {
      const td = el(k === 0 ? "th" : "td");
      td.append(celda);
      f.append(td);
    });
    tbody.append(f);
  }
  t.append(thead, tbody);
  contenedor.append(t);
  return contenedor;
}

function bloqueProcedencia(p: Procedencia): HTMLElement {
  const caja = el("div", undefined, "procedencia");
  caja.append(el("span", NOMBRE_ORIGEN[p.origen], "insignia"), el("span", NOMBRE_ESCALA[p.escala], "insignia"));
  const lista = el("ul");
  for (const s of p.supuestos) lista.append(el("li", s));
  caja.append(lista);
  return caja;
}

function mensajeDe(error: unknown): HTMLElement {
  const texto = mensajeDeError(error);
  const p = el("p", texto, "error");
  p.setAttribute("role", "alert");
  return p;
}

// ---------- estado ----------

let actual: Escenario | undefined;
let nombreArchivo = "";
let cambiosSinGuardar = false;
let propuesta: Escenario | undefined;
let medicion: Medicion | undefined;

// ---------- respuesta ----------

const llegadas = (ls: LlegadaFila[]) => ls.map(l => `${l.nombre} ${ms(l.tiempo)}`).join(" · ");

function celdaReceptor(nombre: string, objetivo: boolean, destacado: boolean): HTMLElement {
  const c = el("span", nombre);
  if (objetivo) c.append(el("span", "objetivo", "etiqueta objetivo"));
  else if (destacado) c.append(el("span", "preguntado", "etiqueta"));
  return c;
}

function vistaRespuesta(r: RespuestaAsistente, a: Analisis, textos: string[]): HTMLElement[] {
  const nombreCaja = (id: string) => r.ajustes.find(x => x.fuenteId === id)?.nombre ?? id;
  const explicacion = el("div", undefined, "resultado explicacion");
  textos.forEach((p, k) => explicacion.append(el("p", p, k === 0 ? "grande" : undefined)));

  const filas = r.filas.map(f => {
    const nulo = a.nulos.find(n => n.receptorId === f.receptorId)!;
    const separacion = el("span", `${ms(f.separacionAntes)} → ${ms(f.separacionDespues)}`);
    if (f.superaUmbralDespues) separacion.append(el("span", "> 0,5 ms", "etiqueta revisar"));
    return [
      celdaReceptor(f.receptorNombre, f.objetivo, f.destacado),
      llegadas(f.llegadasAntes), llegadas(f.llegadasDespues), separacion, cambio(f.cambio),
      f.primeraDespues === null ? "Llegan a la vez" : nombreCaja(f.primeraDespues),
      nulo.frecuencia === null ? "—" : `${fmtHz(nulo.frecuencia)} (pendiente de medición)`,
    ];
  });

  const supuestos = el("ul", undefined, "supuestos");
  for (const s of a.supuestos) {
    const li = el("li", s.texto);
    li.append(el("span", ORIGEN[s.origen], "etiqueta"));
    supuestos.append(li);
  }
  const mediciones = el("ol");
  for (const m of a.mediciones) {
    const li = el("li");
    li.append(el("strong", `${m.incertidumbre}: `), m.medicion, el("span", ` (${m.referencia})`, "sub"));
    mediciones.append(li);
  }
  const efecto = (s: number | null) => (s === null ? "No se puede acotar" : ms(s));

  return [
    explicacion,
    el("h3", "Por receptor"),
    tabla(["Receptor", "Llegadas antes (A)", "Llegadas después (B)", "Separación", "Cambio", "Llega primero en B", "Nulo ideal en B"], filas),
    el("h3", "Retardo de cada caja"),
    tabla(["Caja", "Retardo inicial", "Añadido", "Total en B"], r.ajustes.map(x => [
      x.nombre, ms(x.inicial), x.recibeRetardo ? `+${ms(x.anadido)}` : "0,000 ms", ms(x.total),
    ])),
    ...(r.retardoComun > 0 ? [el("p", `Todas las cajas comparten ${ms(r.retardoComun)} de retardo: se podría quitar a todas sin cambiar las separaciones (no se cambia solo).`, "sub")] : []),
    el("h3", "Cuánto pesa cada supuesto"),
    tabla(["Supuesto", "Perturbación", "Efecto en el retardo añadido", "Efecto en las separaciones", "¿Pasa de 0,5 ms?"], a.sensibilidad.map(s => [
      s.supuesto, s.perturbacion, efecto(s.efectoAjuste), efecto(s.efectoSeparacion),
      s.superaUmbral === null ? "Desconocido" : s.superaUmbral ? "Sí" : "No",
    ])),
    el("h3", "Supuestos"),
    supuestos,
    el("h3", "Qué medición resolvería cada duda"),
    mediciones,
    bloqueProcedencia(r.procedencia),
  ];
}

let peticion = 0;

async function responder(orden: Orden): Promise<void> {
  if (!actual) return;
  const mia = ++peticion;
  $("s-sec-respuesta").hidden = false;
  try {
    const r = await servicio.asistente.responder({
      escenario: actual, orden, medicion,
      usarMedido: $<HTMLInputElement>("s-usar-medido").checked,
      cotas: { velocidad: $<HTMLInputElement>("s-cota-c").valueAsNumber, posicion: $<HTMLInputElement>("s-cota-p").valueAsNumber },
    });
    if (mia !== peticion) return;
    propuesta = r.propuesta;
    $("s-respuesta").replaceChildren(...(r.nota ? [el("p", r.nota, "aviso")] : []), ...vistaRespuesta(r.respuesta, r.analisis, r.explicacion));
    $("s-aceptar").hidden = !propuesta;
    $("s-descartar").hidden = !propuesta;
  } catch (e) {
    if (mia !== peticion) return;
    propuesta = undefined;
    $("s-respuesta").replaceChildren(mensajeDe(e));
    $("s-aceptar").hidden = true;
    $("s-descartar").hidden = true;
  }
}

/** La respuesta ya no corresponde a lo que se pregunta: se quita para que no se pueda aceptar. */
function retirarRespuesta(): void {
  propuesta = undefined;
  $("s-sec-respuesta").hidden = true;
}

// ---------- escenario ----------

function pintarEstado(extra?: HTMLElement): void {
  const partes: HTMLElement[] = [];
  if (actual) {
    partes.push(el("p", `Abierto: «${actual.nombre}»${nombreArchivo ? ` (${nombreArchivo})` : ""}. Receptores: ${actual.receptores.map(r => r.nombre).join(", ")}.`, "grande"));
    if (cambiosSinGuardar) partes.push(el("p", "Hay cambios sin guardar: usa «Guardar escenario» para descargarlos.", "aviso-cambios"));
  } else {
    partes.push(el("p", "Todavía no hay ningún escenario abierto.", "sub"));
  }
  if (extra) partes.push(extra);
  $("s-estado").replaceChildren(...partes);
  $<HTMLButtonElement>("s-guardar").disabled = !actual;
  $<HTMLButtonElement>("s-verificar").disabled = !actual;
}

function prepararMenu(e: Escenario): void {
  $<HTMLSelectElement>("s-receptor").replaceChildren(...e.receptores.map(r => {
    const o = el("option", r.nombre) as HTMLOptionElement;
    o.value = r.id;
    o.selected = r.id === e.analisis.receptorAlineacionId;
    return o;
  }));
  $<HTMLSelectElement>("s-accion").value = "alinear_en";
}

function abrirEscenario(e: Escenario, nombre: string): void {
  actual = e;
  nombreArchivo = nombre;
  cambiosSinGuardar = false;
  retirarRespuesta();
  $("s-sec-pregunta").hidden = false;
  $("s-interpretacion").replaceChildren();
  prepararMenu(e);
  pintarEstado();
}

// ---------- eventos ----------

const entrada = $<HTMLInputElement>("s-abrir");
entrada.addEventListener("change", async () => {
  const archivo = await leerArchivoElegido(entrada);
  entrada.value = "";
  if (!archivo) return;
  if (cambiosSinGuardar && !window.confirm("El escenario abierto tiene cambios sin guardar. ¿Abrir otro y descartarlos?")) return;
  let l: Awaited<ReturnType<typeof servicio.escenario.abrir>>;
  try {
    l = await servicio.escenario.abrir(archivo.texto);
  } catch (error) {
    pintarEstado(mensajeDe(error));
    return;
  }
  if (!l.escenario || l.escenario.analisis.tipo !== "retardo") {
    const caja = el("div", undefined, "error");
    caja.setAttribute("role", "alert");
    const errores = l.escenario ? [`analisis.tipo: el asistente trabaja con escenarios de retardos; este es de tipo «${l.escenario.analisis.tipo}».`] : l.errores;
    caja.append(el("p", `No se abrió «${archivo.nombre}».${actual ? ` Sigue abierto «${actual.nombre}».` : ""}`));
    const lista = el("ul", undefined, "lista-errores");
    for (const m of errores.slice(0, 30)) lista.append(el("li", m));
    caja.append(lista);
    pintarEstado(caja);
    return;
  }
  abrirEscenario(l.escenario, archivo.nombre);
});

$("s-preguntar").addEventListener("click", async () => {
  if (!actual) return;
  let i: Awaited<ReturnType<typeof servicio.asistente.interpretar>>;
  try {
    i = await servicio.asistente.interpretar($<HTMLInputElement>("s-texto").value, actual.receptores);
  } catch (error) {
    $("s-interpretacion").replaceChildren(mensajeDe(error));
    return;
  }
  if (i.tipo === "menu") {
    retirarRespuesta();
    const p = el("p", `${i.motivo}`, "aviso");
    $("s-interpretacion").replaceChildren(p);
    $("s-receptor").focus();
    return;
  }
  const r = actual.receptores.find(x => x.id === i.orden.receptorId);
  $("s-interpretacion").replaceChildren(el("p", `Entendí: ${i.orden.accion === "alinear_en" ? `alinear en ${r?.nombre}` : "comparar A y B"}. Es lo mismo que escogerlo en el menú.`, "sub"));
  if (i.orden.receptorId) $<HTMLSelectElement>("s-receptor").value = i.orden.receptorId;
  $<HTMLSelectElement>("s-accion").value = i.orden.accion;
  void responder(i.orden);
});
$("s-texto").addEventListener("keydown", evento => { if ((evento as KeyboardEvent).key === "Enter") $("s-preguntar").click(); });

for (const id of ["s-accion", "s-receptor", "s-cota-c", "s-cota-p", "s-usar-medido"]) $(id).addEventListener("input", () => {
  if ($("s-sec-respuesta").hidden) return;
  retirarRespuesta();
  $("s-interpretacion").replaceChildren(el("p", "Cambiaste la consulta. Pulsa «Calcular» para ver la nueva respuesta.", "aviso"));
});

$("s-calcular").addEventListener("click", () => {
  if (!actual) return;
  const accion = $<HTMLSelectElement>("s-accion").value as Orden["accion"];
  $("s-interpretacion").replaceChildren();
  void responder(accion === "alinear_en"
    ? { accion, receptorId: $<HTMLSelectElement>("s-receptor").value, origen: "menu" }
    : { accion, origen: "menu" });
});

$("s-aceptar").addEventListener("click", () => {
  if (!propuesta) return;
  actual = propuesta;
  propuesta = undefined;
  cambiosSinGuardar = true;
  $("s-aceptar").hidden = true;
  $("s-descartar").hidden = true;
  pintarEstado(el("p", "B quedó en el escenario, con la orden que la produjo. Guárdalo para conservarla.", "sub"));
});

$("s-descartar").addEventListener("click", () => {
  propuesta = undefined;
  $("s-respuesta").replaceChildren(el("p", "Propuesta descartada: el escenario no cambió.", "sub"));
  $("s-aceptar").hidden = true;
  $("s-descartar").hidden = true;
});

$("s-guardar").addEventListener("click", async () => {
  if (!actual) return;
  try {
    const nombre = nombreSeguro(actual.id);
    descargarTexto(nombre, await servicio.escenario.escribir(actual));
    cambiosSinGuardar = false;
    nombreArchivo = nombre;
    pintarEstado(el("p", `Se descargó «${nombre}». Lo encuentras en la carpeta de descargas del navegador.`, "sub"));
  } catch (e) {
    pintarEstado(mensajeDe(e));
  }
});

$("s-verificar").addEventListener("click", async () => {
  if (!actual) return;
  let v: Awaited<ReturnType<typeof servicio.asistente.verificar>>;
  try {
    v = await servicio.asistente.verificar(actual);
  } catch (error) {
    pintarEstado(mensajeDe(error));
    return;
  }
  const caja = el("div");
  caja.append(el("p", v.mensaje, v.estado === "coincide" ? "coincide" : v.estado === "no_coincide" ? "no-coincide" : "sub"));
  if (v.diferencias.length) {
    const lista = el("ul", undefined, "lista-errores");
    for (const d of v.diferencias) lista.append(el("li", d));
    caja.append(lista);
  }
  pintarEstado(caja);
});

const entradaMedicion = $<HTMLInputElement>("s-medicion");
entradaMedicion.addEventListener("change", async () => {
  const archivo = await leerArchivoElegido(entradaMedicion);
  entradaMedicion.value = "";
  if (!archivo) return;
  let l: Awaited<ReturnType<typeof servicio.asistente.leerMedicion>>;
  try {
    l = await servicio.asistente.leerMedicion(archivo.texto);
  } catch (error) {
    $("s-medicion-estado").replaceChildren(mensajeDe(error));
    return;
  }
  if (!l.medicion) {
    const p = el("p", `Medición: ${l.errores.slice(0, 5).join(" ")}`, "error");
    p.setAttribute("role", "alert");
    $("s-medicion-estado").replaceChildren(p);
    return;
  }
  medicion = l.medicion;
  retirarRespuesta();
  const conLazo = medicion.tomas.filter(t => t.conLazo).length;
  $("s-medicion-estado").replaceChildren(el("p", `Sesión «${medicion.nombre}»: ${medicion.tomas.length} toma(s), ${conLazo} con lazo.${medicion.tomas.some(t => t.avisos.some(a => a.includes("SIMULADA"))) ? " Contiene tomas SIMULADAS." : ""}`, "sub"));
});

window.addEventListener("beforeunload", evento => { if (cambiosSinGuardar) evento.preventDefault(); });
pintarEstado();
