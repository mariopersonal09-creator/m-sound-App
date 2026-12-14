// Interfaz de las calculadoras. Aquí solo se leen campos, se llama al núcleo (core/) y se
// muestran resultados. Ningún cálculo físico vive en este archivo: todos están probados
// en core/. La interfaz muestra ms y grados; el núcleo trabaja en s y rad.

import { diferenciaDeFase, gradosARadianes } from "../core/fase.ts";
import { longitudDeOnda, velocidadSonidoPorTemperatura } from "../core/onda.ts";
import { compararAntesDespues, type Fuente, type Receptor } from "../core/retardo.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../core/resultado.ts";
import { nivelADistancia, splDesdePresion } from "../core/spl.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";
import { iniciarMapa } from "./mapa_vista.ts";

// ---------- utilidades de interfaz ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const valor = (id: string) => $<HTMLInputElement>(id).valueAsNumber;
const fmt = (n: number, decimales: number) =>
  // Si el valor redondeado es 0, se muestra «0,00» y no «−0,00».
  (Number(n.toFixed(decimales)) === 0 ? 0 : n)
    .toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

/** Crea un elemento con texto (textContent: nunca se interpreta como HTML). */
function el(tag: string, texto?: string, clase?: string): HTMLElement {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function bloqueProcedencia(p: Procedencia): HTMLElement {
  const caja = el("div", undefined, "procedencia");
  caja.append(el("span", NOMBRE_ORIGEN[p.origen], "insignia"), el("span", NOMBRE_ESCALA[p.escala], "insignia"));
  const lista = el("ul");
  for (const s of p.supuestos) lista.append(el("li", s));
  caja.append(lista);
  return caja;
}

/** Ejecuta un cálculo y pinta su resultado o su error en el contenedor. */
function pintar(id: string, calcular: () => HTMLElement[]): void {
  const salida = $(id);
  try {
    salida.replaceChildren(...calcular());
  } catch (error) {
    const mensaje = error instanceof ErrorDeEntrada ? error.message : `Error inesperado: ${(error as Error).message}`;
    const p = el("p", mensaje, "error");
    p.setAttribute("role", "alert");
    salida.replaceChildren(p);
  }
}

function tabla(cabecera: string[], filas: (string | HTMLElement)[][]): HTMLElement {
  const contenedor = el("div", undefined, "tabla-desplazable");
  const t = el("table");
  const thead = el("thead");
  const tr = el("tr");
  for (const c of cabecera) tr.append(el("th", c));
  thead.append(tr);
  const tbody = el("tbody");
  for (const fila of filas) {
    const f = el("tr");
    for (const celda of fila) {
      const td = el("td");
      td.append(celda);
      f.append(td);
    }
    tbody.append(f);
  }
  t.append(thead, tbody);
  contenedor.append(t);
  return contenedor;
}

// ---------- retardo ----------

const FUENTES_PRUEBA = [
  { nombre: "Caja A", x: -10, y: 0, z: 0, retardoMs: 0 },
  { nombre: "Caja B", x: 13.43, y: 0, z: 0, retardoMs: 0 },
];
const RECEPTORES_PRUEBA = [
  { nombre: "R1", x: 0, y: 0, z: 0 },
  { nombre: "R2", x: 1.715, y: 0, z: 0 },
];

function filaEditable(tbody: HTMLElement, campos: [string, string, string | number][]): void {
  const tr = el("tr");
  for (const [clave, etiqueta, inicial] of campos) {
    const td = el("td");
    const input = document.createElement("input");
    input.dataset.clave = clave;
    input.setAttribute("aria-label", etiqueta);
    if (clave === "nombre") input.type = "text";
    else { input.type = "number"; input.step = "any"; }
    input.value = String(inicial);
    td.append(input);
    tr.append(td);
  }
  const td = el("td");
  const quitar = el("button", "Quitar", "quitar") as HTMLButtonElement;
  quitar.type = "button";
  quitar.addEventListener("click", () => { tr.remove(); actualizarSelector(); calcularRetardo(); });
  td.append(quitar);
  tr.append(td);
  tbody.append(tr);
}

function agregarFuente(f = { nombre: "", x: 0, y: 0, z: 0, retardoMs: 0 }): void {
  filaEditable($("tabla-fuentes").querySelector("tbody")!, [
    ["nombre", "Nombre de la caja", f.nombre], ["x", "x (m)", f.x], ["y", "y (m)", f.y],
    ["z", "z (m)", f.z], ["retardoMs", "Retardo actual (ms)", f.retardoMs],
  ]);
}

function agregarReceptor(r = { nombre: "", x: 0, y: 0, z: 0 }): void {
  filaEditable($("tabla-receptores").querySelector("tbody")!, [
    ["nombre", "Nombre del receptor", r.nombre], ["x", "x (m)", r.x], ["y", "y (m)", r.y], ["z", "z (m)", r.z],
  ]);
}

function leerFilas(idTabla: string): Record<string, string | number>[] {
  return [...$(idTabla).querySelectorAll("tbody tr")].map(tr => {
    const datos: Record<string, string | number> = {};
    for (const input of tr.querySelectorAll<HTMLInputElement>("input")) {
      datos[input.dataset.clave!] = input.type === "text" ? input.value.trim() : input.valueAsNumber;
    }
    return datos;
  });
}

function leerFuentes(): Fuente[] {
  return leerFilas("tabla-fuentes").map(d => ({
    nombre: String(d.nombre),
    posicion: { x: Number(d.x), y: Number(d.y), z: Number(d.z) },
    retardo: Number(d.retardoMs) / 1000, // ms → s
  }));
}

function leerReceptores(): Receptor[] {
  return leerFilas("tabla-receptores").map(d => ({
    nombre: String(d.nombre),
    posicion: { x: Number(d.x), y: Number(d.y), z: Number(d.z) },
  }));
}

function actualizarSelector(): void {
  const selector = $<HTMLSelectElement>("r-alinear");
  const previo = selector.value;
  const nombres = leerReceptores().map(r => r.nombre).filter(Boolean);
  selector.replaceChildren(...nombres.map(n => {
    const o = document.createElement("option");
    o.value = n; o.textContent = n;
    return o;
  }));
  if (nombres.includes(previo)) selector.value = previo;
}

function calcularRetardo(): void {
  pintar("r-salida", () => {
    const informe = compararAntesDespues(leerFuentes(), leerReceptores(), $<HTMLSelectElement>("r-alinear").value, valor("r-c"));
    const { alineacion } = informe;
    const ms = (s: number) => fmt(s * 1000, 3);

    const resumen = el("div", undefined, "resultado");
    const titular = alineacion.recibenRetardo.length === 0
      ? `En ${alineacion.receptor} todas las cajas ya llegan a la vez: no hace falta añadir retardo.`
      : `Para alinear en ${alineacion.receptor}, añade: ` + alineacion.ajustes
        .filter(a => a.ajuste > 0).map(a => `${a.fuente} +${ms(a.ajuste)} ms`).join(" · ");
    resumen.append(el("p", titular, "grande"));
    resumen.append(tabla(
      ["Caja", "Distancia (m)", "Llega a (ms)", "Retardo a añadir (ms)", "Retardo total (ms)"],
      alineacion.llegadas.map((l, i) => [
        l.fuente, fmt(l.distancia, 3), ms(l.tiempo), ms(alineacion.ajustes[i].ajuste),
        ms(informe.fuentesAjustadas[i].retardo ?? 0),
      ]),
    ));

    const comparacion = el("div", undefined, "resultado");
    comparacion.append(el("h3", "Efecto de ese ajuste en cada receptor"));
    comparacion.append(tabla(
      ["Receptor", "Separación antes (ms)", "Llega primero antes", "Separación después (ms)", "Llega primero después"],
      informe.receptores.map(c => {
        const despues = el("span", ms(c.despues.separacion), c.receptor === alineacion.receptor ? "destacado" : undefined);
        return [c.receptor, ms(c.antes.separacion), c.antes.separacion > 0 ? c.antes.primera : "—",
          despues, c.despues.separacion > 1e-12 ? c.despues.primera : "—"];
      }),
    ));
    comparacion.append(el("p",
      "Separación = diferencia entre la primera y la última llegada en ese punto. " +
      "Como umbral inicial de investigación, el briefing propone revisar diferencias superiores a 0,5 ms.", "sub"));
    return [resumen, comparacion, bloqueProcedencia(alineacion.procedencia)];
  });
}

// ---------- longitud de onda ----------

function calcularOnda(): void {
  pintar("o-salida", () => {
    const temperatura = valor("o-t");
    const usaTemperatura = Number.isFinite(temperatura);
    const velocidad = usaTemperatura ? velocidadSonidoPorTemperatura(temperatura) : undefined;
    const c = velocidad?.velocidad ?? valor("o-c");
    const r = longitudDeOnda(valor("o-f"), c);
    const caja = el("div", undefined, "resultado");
    caja.append(el("p", `λ = ${fmt(r.lambda, 4)} m`, "grande"));
    caja.append(el("p", `λ/2 = ${fmt(r.mediaLambda, 4)} m · λ/4 = ${fmt(r.cuartoLambda, 4)} m`));
    if (velocidad) caja.append(el("p", `Velocidad usada: ${fmt(velocidad.velocidad, 2)} m/s (desde ${fmt(temperatura, 1)} °C)`, "sub"));
    const supuestos = velocidad
      ? { ...r.procedencia, supuestos: [...velocidad.procedencia.supuestos, ...r.procedencia.supuestos] }
      : r.procedencia;
    return [caja, bloqueProcedencia(supuestos)];
  });
}

// ---------- fase ----------

function calcularFase(): void {
  pintar("f-salida", () => {
    const d = diferenciaDeFase({
      frecuencia: valor("f-f"),
      diferenciaTiempo: valor("f-dt") / 1000, // ms → s
      fase1: gradosARadianes(valor("f-p1")),
      fase2: gradosARadianes(valor("f-p2")),
      polaridadInvertida: $<HTMLInputElement>("f-pol").checked,
    });
    const caja = el("div", undefined, "resultado");
    caja.append(el("p", `Δφ envuelta = ${fmt(d.envueltaGrados, 2)}°`, "grande"));
    caja.append(el("p", `Fase del modelo (sin envolver) = ${fmt(d.modeloGrados, 2)}°`));
    if (d.vueltas !== 0) {
      caja.append(el("p", `La lectura envuelta oculta ${Math.abs(d.vueltas)} vuelta(s) completa(s): ` +
        "una medición de fase sola no distinguiría este retardo de otros.", "aviso"));
    }
    return [caja, bloqueProcedencia(d.procedencia)];
  });
}

// ---------- SPL ----------

function calcularSpl(): void {
  pintar("s-salida-p", () => {
    const r = splDesdePresion(valor("s-p"));
    const caja = el("div", undefined, "resultado");
    caja.append(el("p", `${fmt(r.nivel, 2)} dB SPL`, "grande"));
    return [caja, bloqueProcedencia(r.procedencia)];
  });
  pintar("s-salida-d", () => {
    const escala = $<HTMLSelectElement>("s-escala").value as "calibrada" | "relativa";
    const l0 = valor("s-l0");
    const r = nivelADistancia(l0, valor("s-r0"), valor("s-r"), escala);
    const unidad = escala === "calibrada" ? "dB SPL" : "dB (relativo)";
    const caja = el("div", undefined, "resultado");
    caja.append(el("p", `${fmt(r.nivel, 2)} ${unidad}`, "grande"));
    caja.append(el("p", `Cambio: ${fmt(r.nivel - l0, 2)} dB`));
    return [caja, bloqueProcedencia(r.procedencia)];
  });
}

// ---------- arranque ----------

FUENTES_PRUEBA.forEach(agregarFuente);
RECEPTORES_PRUEBA.forEach(agregarReceptor);
actualizarSelector();

$("mas-fuente").addEventListener("click", () => { agregarFuente(); calcularRetardo(); });
$("mas-receptor").addEventListener("click", () => { agregarReceptor(); actualizarSelector(); calcularRetardo(); });
for (const id of ["tabla-fuentes", "r-c", "r-alinear"]) $(id).addEventListener("input", calcularRetardo);
$("tabla-receptores").addEventListener("input", () => { actualizarSelector(); calcularRetardo(); });
for (const id of ["o-f", "o-c", "o-t"]) $(id).addEventListener("input", calcularOnda);
for (const id of ["f-f", "f-dt", "f-p1", "f-p2", "f-pol"]) $(id).addEventListener("input", calcularFase);
for (const id of ["s-p", "s-l0", "s-r0", "s-r", "s-escala"]) $(id).addEventListener("input", calcularSpl);

iniciarMapa({ valor, fmt, el, pintar, bloqueProcedencia, tabla });
calcularRetardo();
calcularOnda();
calcularFase();
calcularSpl();

async function prepararInicioLocal(): Promise<void> {
  const estado = $("estado-local");
  if (location.protocol === "file:") {
    estado.textContent = "Edición portátil · cálculo en este equipo";
    return;
  }
  if (!("serviceWorker" in navigator)) return;
  estado.textContent = "Guardando la aplicación para usarla sin conexión…";
  try {
    const registro = await navigator.serviceWorker.register("/sw.js");
    const instalando = registro.installing;
    if (instalando && !registro.active) {
      instalando.addEventListener("statechange", () => {
        if (instalando.state === "redundant") estado.textContent = "No se pudo guardar la aplicación. Vuelve a cargar la página.";
      });
    }
    await navigator.serviceWorker.ready;
    estado.textContent = "Lista para abrir sin conexión desde esta dirección en este navegador.";
  } catch {
    estado.textContent = navigator.serviceWorker.controller
      ? "Aplicación disponible sin conexión."
      : "Para abrir sin conexión, usa la edición portátil.";
  }
}
void prepararInicioLocal();
