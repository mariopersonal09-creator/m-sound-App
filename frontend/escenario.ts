// Página del escenario (Etapa 5A). Abre un .msound.json, muestra qué contiene, reproduce sus
// cifras A/B con el núcleo y lo guarda. No calcula nada por su cuenta: todo pasa por
// core/escenario.ts y core/escenario_motor.ts, que tienen pruebas.

import "./version-nueva.ts";
import { NOMBRE_EXCITACION } from "../compartido/core/bandas.ts";
import { escribirEscenario, leerEscenario, type Escenario } from "../compartido/core/escenario.ts";
import {
  alinearEscenario, fuentesInterferencia, reproducirArregloAB, reproducirRetardoAB, type ReproduccionRetardo,
} from "../compartido/core/escenario_motor.ts";
import { NOMBRE_MODO, nivelEnBanda, sumaEnPunto } from "../compartido/core/interferencia.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../compartido/core/resultado.ts";
import type { EvaluacionReceptor } from "../compartido/core/retardo.ts";
import { ErrorDeEntrada } from "../compartido/core/validacion.ts";
import { descargarTexto, leerArchivoElegido, nombreSeguro } from "./escenario_archivo.ts";
import ejemplo from "../escenarios/10m-frente-a-13-43m.msound.json" with { type: "json" };
import ocho from "../escenarios/ocho-cajas.msound.json" with { type: "json" };
import arreglo from "../escenarios/p3-recta-frente-a-j.msound.json" with { type: "json" };
import { prepararCobertura } from "./escenario_cobertura.ts";
import { sincronizacion } from "./escenario_proyectos.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number, d: number) =>
  (Number(n.toFixed(d)) === 0 ? 0 : n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtMs = (s: number) => `${fmt(s * 1000, 3)} ms`;
/** Por debajo de −150 dB el valor es un residuo numérico de una cancelación: se marca como nulo. */
const fmtDb = (n: number, d = 1) => (Number.isFinite(n)
  ? `${fmt(n, d)} dB${n < -150 ? " (prácticamente nulo)" : ""}`
  : n === -Infinity ? "nulo total" : "—");
const fmtDif = (n: number, unidad = "dB") => (Number.isFinite(n) ? `${n > 0 ? "+" : ""}${fmt(n, unidad === "ms" ? 3 : 1)} ${unidad}` : "—");
const fmtHz = (f: number) => (f >= 1000 ? `${fmt(f / 1000, f >= 10000 ? 0 : 1)} kHz` : `${fmt(f, 0)} Hz`);
const NOMBRE_TIPO = { retardo: "Retardos", interferencia: "Interferencias", arreglo: "Arreglo vertical" } as const;

function el(tag: string, texto?: string, clase?: string): HTMLElement {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function tabla(cabecera: string[], filas: string[][]): HTMLElement {
  const contenedor = el("div", undefined, "tabla-desplazable");
  const t = el("table"), thead = el("thead"), tr = el("tr"), tbody = el("tbody");
  for (const c of cabecera) tr.append(el("th", c));
  thead.append(tr);
  for (const fila of filas) {
    const f = el("tr");
    fila.forEach((celda, k) => f.append(el(k === 0 ? "th" : "td", celda)));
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
  const texto = error instanceof ErrorDeEntrada ? error.message : `Error inesperado: ${(error as Error).message}`;
  const p = el("p", texto, "error");
  p.setAttribute("role", "alert");
  return p;
}

/** Pinta el resultado de `calcular` en `id`; si falla, muestra el mensaje ahí mismo. */
function pintar(id: string, calcular: () => HTMLElement[]): void {
  try { $(id).replaceChildren(...calcular()); } catch (e) { $(id).replaceChildren(mensajeDe(e)); }
}

// ---------- estado ----------

let actual: Escenario | undefined;
let nombreArchivo = "";
let migradoDesde: number | undefined;
let cambiosSinGuardar = false;
let propuesta: Escenario | undefined;
let solicitud: AbortController | undefined;

// ---------- qué contiene ----------

function ficha(pares: [string, string][]): HTMLElement {
  const dl = el("dl", undefined, "ficha");
  for (const [k, v] of pares) {
    const d = el("div");
    d.append(el("dt", k), el("dd", v));
    dl.append(d);
  }
  return dl;
}

function contenido(e: Escenario): HTMLElement[] {
  const a = e.analisis;
  const variante = (cual: "A" | "B") => {
    const v = e.variantes[cual];
    return v ? `«${v.nombre}»: ${v.fuentes.map(f => f.nombre).join(", ")}` : "No tiene";
  };
  const pares: [string, string][] = [
    ["Nombre", e.nombre],
    ["ID", e.id],
    ["Formato", `${e.formato}, versión ${e.version}`],
    ["Modelo de cálculo", e.modeloCalculo],
    ["Análisis", NOMBRE_TIPO[a.tipo]],
    ["Velocidad del sonido", `${fmt(e.ambiente.velocidadSonido, 2)} m/s (${e.ambiente.origenVelocidad === "fijada" ? "fijada" : `estimada con ${fmt(e.ambiente.temperaturaC!, 1)} °C`})`],
    ["Receptores", e.receptores.length ? e.receptores.map(r => r.nombre).join(", ") : "Ninguno"],
    ["Zonas de audiencia", e.audiencia.length ? e.audiencia.map(z => z.nombre).join(", ") : "Ninguna"],
    ["Variante A", variante("A")],
    ["Variante B", variante("B")],
    ["Recursos", `${e.recursos.polares.length} polar(es), ${e.recursos.perfiles.length} perfil(es)`],
  ];
  if (a.espectro) {
    pares.push(["Espectro", a.espectro.tipo === "frecuencia"
      ? fmtHz(a.espectro.frecuencia)
      : `Banda ${fmtHz(a.espectro.banda.inferior)}–${fmtHz(a.espectro.banda.superior)}, ${NOMBRE_EXCITACION[a.espectro.excitacion]}`]);
  }
  if (a.modoSuma) pares.push(["Suma", NOMBRE_MODO[a.modoSuma]]);
  if (a.consulta) {
    const r = e.receptores.find(x => x.id === a.consulta!.receptorId);
    pares.push(["Consulta guardada", `${a.consulta.accion === "alinear_en" ? `Alinear en ${r?.nombre ?? a.consulta.receptorId}` : "Evaluar A/B"} (desde ${a.consulta.origen === "menu" ? "el menú" : "texto"})`]);
  }
  const salida: HTMLElement[] = [];
  if (e.descripcion) salida.push(el("p", e.descripcion, "aviso"));
  salida.push(ficha(pares));
  salida.push(el("h3", "Procedencia del escenario"));
  salida.push(bloqueProcedencia({
    origen: e.procedencia.origen, escala: e.procedencia.escala,
    supuestos: [
      ...e.procedencia.supuestos,
      e.procedencia.referenciaTemporalComun ? "Con referencia temporal común medida." : "Sin referencia temporal común medida.",
    ],
  }));
  return salida;
}

// ---------- reproducir A/B ----------

function llegadasTexto(ev: EvaluacionReceptor, nombres: Record<string, string>): string {
  return ev.llegadas.map(l => `${nombres[l.fuente] ?? l.fuente} ${fmtMs(l.tiempo)}`).join(" · ");
}

function tablaRetardo(r: ReproduccionRetardo): HTMLElement[] {
  const hayB = r.filas.some(f => f.despues);
  const primera = (ev: EvaluacionReceptor, empate: boolean) => (empate ? "Empate" : r.nombres[ev.primera] ?? ev.primera);
  const filas = r.filas.map(f => hayB
    ? [f.receptorNombre, llegadasTexto(f.antes, r.nombres), llegadasTexto(f.despues!, r.nombres),
      `${fmtMs(f.antes.separacion)} → ${fmtMs(f.despues!.separacion)}`, primera(f.despues!, f.empateDespues!)]
    : [f.receptorNombre, llegadasTexto(f.antes, r.nombres), fmtMs(f.antes.separacion), primera(f.antes, f.empateAntes)]);
  const cabecera = hayB
    ? ["Receptor", "Llegadas A", "Llegadas B", "Separación A → B", "Llega primero en B"]
    : ["Receptor", "Llegadas A", "Separación", "Llega primero"];
  const salida = [tabla(cabecera, filas)];
  if (hayB) {
    salida.push(el("h3", "Retardo de cada caja"));
    salida.push(tabla(["Caja", "Retardo en A", "Retardo en B", "Añadido (B − A)"], r.ajustes.map(a => [
      a.nombre,
      a.retardoA === undefined ? "No está" : fmtMs(a.retardoA),
      a.retardoB === undefined ? "No está" : fmtMs(a.retardoB),
      a.anadido === undefined ? "—" : fmtDif(a.anadido * 1000, "ms"),
    ])));
    const reciben = r.ajustes.filter(a => (a.anadido ?? 0) > 1e-12);
    salida.unshift(el("p", reciben.length
      ? `En B, ${reciben.map(a => `${a.nombre} tiene ${fmt(a.anadido! * 1000, 3)} ms más de retardo`).join(" y ")} que en A.`
      : "B no añade retardo a ninguna caja respecto a A.", "grande"));
  }
  salida.push(bloqueProcedencia(r.procedencia));
  return salida;
}

function reproduccion(e: Escenario): HTMLElement[] {
  if (e.analisis.tipo === "retardo") return tablaRetardo(reproducirRetardoAB(e));

  if (e.analisis.tipo === "interferencia") {
    const esp = e.analisis.espectro!, modo = e.analisis.modoSuma!, c = e.ambiente.velocidadSonido;
    const variantes = (["A", "B"] as const).filter(v => e.variantes[v]);
    const fuentes = Object.fromEntries(variantes.map(v => [v, fuentesInterferencia(e, v)]));
    const nivel = (v: "A" | "B", punto: { x: number; y: number; z: number }, m: typeof modo) => (esp.tipo === "frecuencia"
      ? sumaEnPunto(fuentes[v], punto, esp.frecuencia, m, c)
      : nivelEnBanda(fuentes[v], punto, esp.banda, m, esp.excitacion, c));
    const filas = e.receptores.map(r => {
      const celdas = variantes.flatMap(v => [fmtDb(nivel(v, r.posicion, "coherente").nivel), fmtDb(nivel(v, r.posicion, "incoherente").nivel)]);
      const dif = variantes.length === 2 ? [fmtDif(nivel("B", r.posicion, modo).nivel - nivel("A", r.posicion, modo).nivel)] : [];
      return [r.nombre, ...celdas, ...dif];
    });
    const cabecera = ["Receptor", ...variantes.flatMap(v => [`${v} coherente`, `${v} incoherente`]), ...(variantes.length === 2 ? [`B − A, suma ${modo}`] : [])];
    const muestra = nivel("A", e.receptores[0].posicion, modo);
    return [
      el("p", esp.tipo === "frecuencia" ? `Niveles a ${fmtHz(esp.frecuencia)}.` : `Niveles en la banda ${fmtHz(esp.banda.inferior)}–${fmtHz(esp.banda.superior)}.`, "sub"),
      tabla(cabecera, filas),
      bloqueProcedencia({ ...muestra.procedencia, supuestos: [...muestra.procedencia.supuestos, ...e.procedencia.supuestos] }),
    ];
  }

  // arreglo
  if (!e.variantes.B) return [el("p", "El escenario solo tiene la variante A: no hay nada que comparar.", "sub")];
  const r = reproducirArregloAB(e);
  const pct = (n: number) => `${fmt(n, 1)} %`;
  const disp = (n: number) => (Number.isFinite(n) ? `${fmt(n, 1)} dB` : n === Infinity ? "∞" : "—");
  return [
    tabla(["Dato (ponderado por área)", "A", "B", "B − A"], [
      ["P10", fmtDb(r.a.p10), fmtDb(r.b.p10), fmtDif(r.diferencia.p10)],
      ["P90", fmtDb(r.a.p90), fmtDb(r.b.p90), fmtDif(r.diferencia.p90)],
      ["Dispersión P90 − P10", disp(r.a.dispersion), disp(r.b.dispersion), fmtDif(r.diferencia.dispersion)],
      ["Nivel mínimo", fmtDb(r.a.minimo), fmtDb(r.b.minimo), fmtDif(r.diferencia.minimo)],
      [`Área en el rango (${fmt(r.a.rango.minimo, 0)} a ${fmt(r.a.rango.maximo, 0)} dB)`, pct(r.a.porcentajeEnRango), pct(r.b.porcentajeEnRango), fmtDif(r.diferencia.porcentajeEnRango, "puntos")],
    ]),
    bloqueProcedencia(r.procedencia.comparacion),
  ];
}

// ---------- proponer B ----------

function prepararAlinear(e: Escenario): void {
  limpiarPropuesta();
  const seccion = $("e-sec-alinear");
  seccion.hidden = e.analisis.tipo !== "retardo" || e.receptores.length === 0;
  if (seccion.hidden) return;
  const selector = $<HTMLSelectElement>("e-receptor");
  selector.replaceChildren(...e.receptores.map(r => {
    const o = el("option", r.nombre) as HTMLOptionElement;
    o.value = r.id;
    o.selected = r.id === e.analisis.receptorAlineacionId;
    return o;
  }));
}

function limpiarPropuesta(): void {
  solicitud?.abort();
  solicitud = undefined;
  $<HTMLButtonElement>("e-proponer").disabled = false;
  propuesta = undefined;
  $("e-propuesta").replaceChildren();
  $("e-aceptar").hidden = true;
  $("e-descartar").hidden = true;
}

// ---------- pintar todo ----------

function pintarEstado(extra?: HTMLElement): void {
  const partes: HTMLElement[] = [];
  if (actual) {
    partes.push(el("p", `Abierto: «${actual.nombre}»${nombreArchivo ? ` (${nombreArchivo})` : ""}.`, "grande"));
    if (migradoDesde !== undefined) partes.push(el("p", `Se abrió desde la versión ${migradoDesde} y se convirtió a la actual. Al guardar, se descarga una copia nueva.`, "aviso"));
    if (cambiosSinGuardar) partes.push(el("p", "Hay cambios sin guardar: usa «Guardar escenario» para descargarlos.", "aviso-cambios"));
  } else {
    partes.push(el("p", "Todavía no hay ningún escenario abierto.", "sub"));
  }
  if (extra) partes.push(extra);
  $("e-estado").replaceChildren(...partes);
  $<HTMLButtonElement>("e-guardar").disabled = !actual;
  $<HTMLButtonElement>("e-subir").disabled = !actual || proyectos.ocupado();
}

function pintarTodo(): void {
  pintarEstado();
  for (const id of ["e-sec-contenido", "e-sec-ab"]) $(id).hidden = !actual;
  if (!actual) { $("e-sec-alinear").hidden = true; return; }
  const e = actual;
  pintar("e-contenido", () => contenido(e));
  pintar("e-ab", () => reproduccion(e));
  prepararAlinear(e);
  prepararCobertura(e);
}

// ---------- eventos ----------

const entrada = $<HTMLInputElement>("e-abrir");
entrada.addEventListener("change", async () => {
  const archivo = await leerArchivoElegido(entrada);
  entrada.value = ""; // permite volver a elegir el mismo archivo
  if (!archivo) return;
  abrir(archivo);
});

$("e-ejemplo").addEventListener("click", () => abrir({ texto: JSON.stringify(ejemplo), nombre: "Ejemplo de retardos" }));
$("e-ocho").addEventListener("click", () => abrir({ texto: JSON.stringify(ocho), nombre: "Ocho cajas" }));
$("e-arreglo").addEventListener("click", () => abrir({ texto: JSON.stringify(arreglo), nombre: "Arreglo vertical" }));

const proyectos = sincronizacion(() => actual, abrir);

function abrir(archivo: { texto: string; nombre: string }, revision = 0): void {
  if (cambiosSinGuardar && !window.confirm("El escenario abierto tiene cambios sin guardar. ¿Abrir otro y descartarlos?")) return;
  const l = leerEscenario(archivo.texto);
  if (!l.escenario) {
    const caja = el("div", undefined, "error");
    caja.setAttribute("role", "alert");
    caja.append(el("p", `No se abrió «${archivo.nombre}»: ${l.errores.length === 1 ? "hay 1 problema" : `hay ${l.errores.length} problemas`}.${actual ? ` Sigue abierto «${actual.nombre}».` : ""}`));
    const lista = el("ul", undefined, "lista-errores");
    for (const m of l.errores.slice(0, 30)) lista.append(el("li", m));
    if (l.errores.length > 30) lista.append(el("li", `… y ${l.errores.length - 30} más.`));
    caja.append(lista);
    pintarEstado(caja);
    return;
  }
  actual = l.escenario;
  proyectos.cambiar(actual, revision);
  nombreArchivo = archivo.nombre;
  migradoDesde = l.migradoDesde;
  cambiosSinGuardar = migradoDesde !== undefined;
  pintarTodo();
}

$("e-guardar").addEventListener("click", () => {
  if (!actual) return;
  try {
    const nombre = nombreSeguro(actual.id);
    descargarTexto(nombre, escribirEscenario(actual));
    cambiosSinGuardar = false;
    migradoDesde = undefined;
    nombreArchivo = nombre;
    pintarEstado(el("p", `Se descargó «${nombre}». Lo encuentras en la carpeta de descargas del navegador.`, "sub"));
  } catch (e) {
    pintarEstado(mensajeDe(e));
  }
});

$("e-receptor").addEventListener("change", limpiarPropuesta);

async function proponer(e: Escenario, receptorId: string, signal: AbortSignal) {
  const local = () => {
    const propuesta = alinearEscenario(e, receptorId);
    return { propuesta, resultado: reproducirRetardoAB(propuesta), origen: "navegador" };
  };
  // Las copias estáticas fuera del equipo siguen funcionando sin enviar el archivo.
  if (!["127.0.0.1", "localhost"].includes(location.hostname)) return local();
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/v1/retardos/alinear?receptorId=${encodeURIComponent(receptorId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(e),
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      redirect: "error",
    });
  } catch (error) {
    if (signal.aborted) throw error;
    return local();
  }
  if ([404, 405, 413, 501, 503].includes(respuesta.status)) return local();
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new ErrorDeEntrada("Escenario", datos.errores.join(" "));
  const { propuesta, resultado }: { propuesta: Escenario; resultado: ReproduccionRetardo } = datos;
  return { propuesta, resultado, origen: datos.motor === "python" ? "servidor Python" : "servidor local" };
}

$("e-proponer").addEventListener("click", async () => {
  if (!actual) return;
  limpiarPropuesta();
  const controlador = new AbortController();
  solicitud = controlador;
  const boton = $<HTMLButtonElement>("e-proponer");
  boton.disabled = true;
  const receptorId = $<HTMLSelectElement>("e-receptor").value;
  const panel = $("e-propuesta");
  panel.textContent = "Calculando retardos…";
  try {
    const calculo = await proponer(actual, receptorId, controlador.signal);
    if (controlador.signal.aborted) return;
    panel.replaceChildren(el("h3", `Propuesta sin aplicar · cálculo en el ${calculo.origen}`), ...tablaRetardo(calculo.resultado));
    propuesta = calculo.propuesta;
    $("e-aceptar").hidden = false;
    $("e-descartar").hidden = false;
  } catch (error) {
    if (!controlador.signal.aborted) panel.replaceChildren(mensajeDe(error));
  } finally {
    if (solicitud === controlador) {
      solicitud = undefined;
      boton.disabled = false;
    }
  }
});

$("e-aceptar").addEventListener("click", () => {
  if (!propuesta) return;
  actual = propuesta;
  cambiosSinGuardar = true;
  pintarTodo();
});

$("e-descartar").addEventListener("click", limpiarPropuesta);

window.addEventListener("beforeunload", evento => {
  if (cambiosSinGuardar) evento.preventDefault();
});

pintarTodo();
