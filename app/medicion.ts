// Página de medición (Etapa 6). Graba (o simula) tomas, las procesa con core/captura.ts, arma la
// sesión con core/medicion.ts y compara con un escenario. No calcula nada por su cuenta.

import { makeSweep, sweepBand } from "../core/barrido.ts";
import { nivelDbfs, procesarToma, type TomaProcesada } from "../core/captura.ts";
import { leerEscenario, type Escenario, type FuentePuntualEscenario } from "../core/escenario.ts";
import { compararLlegadas, escribirMedicion, type Medicion, type Toma } from "../core/medicion.ts";
import { aplicarLatencias, estimarLatencias } from "../core/latencia_medida.ts";
import { escribirEscenario } from "../core/escenario.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../core/resultado.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";
import { escribirWav } from "../core/wav_multicanal.ts";
import { descargarTexto, leerArchivoElegido, nombreSeguro } from "./escenario_archivo.ts";
import { escuchar, grabacionSimulada, grabar, listarEntradas, type Grabacion } from "./medicion_audio.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const num = (id: string) => $<HTMLInputElement>(id).valueAsNumber;
/** s → «12,345 ms»; un valor que redondea a cero se muestra sin signo (no «−0,000»). */
const ms = (s: number) => { const v = Math.abs(s) < 5e-7 ? 0 : s; return `${(v * 1000).toFixed(3).replace(".", ",")} ms`; };
const db = (x: number) => (Number.isFinite(x) ? `${x.toFixed(1).replace(".", ",")} dBFS` : "silencio");
const URL_WORKLET = "./dist/app/captura_worklet.js";
const color = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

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
    fila.forEach((celda, k) => { const td = el(k === 0 ? "th" : "td"); td.append(celda); f.append(td); });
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
  const texto = error instanceof ErrorDeEntrada ? error.message
    : error instanceof DOMException && error.name === "NotAllowedError" ? "No hay permiso para usar el micrófono. Acéptalo en el aviso del navegador."
    : `Error: ${(error as Error).message}`;
  const p = el("p", texto, "error");
  p.setAttribute("role", "alert");
  return p;
}

function descargarBinario(nombre: string, datos: ArrayBuffer, tipo: string): void {
  const url = URL.createObjectURL(new Blob([datos], { type: tipo }));
  const a = document.createElement("a");
  a.href = url; a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- estado ----------

let escenario: Escenario | undefined;
interface TomaEnMemoria { toma: Toma; grabacion: Grabacion; procesada: TomaProcesada; simulada: boolean }
const tomas: TomaEnMemoria[] = [];

const modo = () => $<HTMLSelectElement>("m-modo").value as "simulado" | "real";

interface Senal { rate: number; barrido: Float32Array; espera: number; reproduccion: Float32Array; banda: ReturnType<typeof sweepBand> }

function leerSenal(): Senal {
  const rate = num("m-rate"), duracion = num("m-duracion"), nivel = num("m-nivel"), esperaS = num("m-espera");
  if (!(Number.isInteger(rate) && rate >= 8000 && rate <= 192000)) throw new ErrorDeEntrada("Frecuencia", "Frecuencia de muestreo (Hz): un entero entre 8000 y 192000.");
  if (!(duracion >= 0.5 && duracion <= 20)) throw new ErrorDeEntrada("Duración", "Duración del barrido (s): entre 0,5 y 20.");
  if (!(nivel <= 0 && nivel >= -80)) throw new ErrorDeEntrada("Nivel", "Nivel del barrido (dBFS): entre −80 y 0.");
  if (!(esperaS >= 0.05 && esperaS <= 2)) throw new ErrorDeEntrada("Espera", "Espera antes del barrido (s): entre 0,05 y 2.");
  const banda = sweepBand(rate);
  const barrido = makeSweep(rate, duracion, nivel, banda);
  const espera = Math.round(rate * esperaS);
  const reproduccion = new Float32Array(espera + barrido.length);
  reproduccion.set(barrido, espera);
  return { rate, barrido, espera, reproduccion, banda };
}

function canales(): { mic: number; lazo: number | null } {
  const mic = Number($<HTMLSelectElement>("m-canal-mic").value);
  const v = $<HTMLSelectElement>("m-canal-lazo").value;
  const lazo = v === "" ? null : Number(v);
  if (lazo === mic) throw new ErrorDeEntrada("Canales", "Canales: el micrófono y el lazo no pueden ser el mismo canal.");
  return { mic, lazo };
}

// ---------- escenario ----------

function prepararPuntosYCajas(): void {
  const selector = $<HTMLSelectElement>("m-punto"), cajas = $("m-cajas");
  if (!escenario) {
    selector.replaceChildren(Object.assign(el("option", "(sin escenario)") as HTMLOptionElement, { value: "" }));
    return;
  }
  selector.replaceChildren(
    Object.assign(el("option", "(otro punto, sin receptor)") as HTMLOptionElement, { value: "" }),
    ...escenario.receptores.map(r => Object.assign(el("option", r.nombre) as HTMLOptionElement, { value: r.id })),
  );
  if (escenario.receptores.length) selector.value = escenario.receptores[0].id;
  $<HTMLInputElement>("m-punto-nombre").value = escenario.receptores[0]?.nombre ?? "P1";
  const fuentes = escenario.variantes.A.fuentes.filter((f): f is FuentePuntualEscenario => f.tipo === "puntual");
  cajas.replaceChildren(el("legend", "Cajas que suenan"), ...fuentes.map((f, k) => {
    const etiqueta = el("label", undefined, "casilla");
    const casilla = Object.assign(document.createElement("input"), { type: "checkbox", value: f.id, checked: k === 0 });
    etiqueta.append(casilla, ` ${f.nombre}`);
    return etiqueta;
  }));
  $<HTMLInputElement>("m-cajas-texto").value = fuentes[0]?.id ?? "";
  $("m-cajas-texto").closest("label")!.hidden = true;
}

function cajasActivas(): string[] {
  if (escenario) return [...document.querySelectorAll<HTMLInputElement>("#m-cajas input:checked")].map(c => c.value);
  return $<HTMLInputElement>("m-cajas-texto").value.split(",").map(s => s.trim()).filter(Boolean);
}

// ---------- simulación con la geometría del escenario ----------

function simular(s: Senal, receptorId: string, activas: string[]): Grabacion {
  const DSP = 0.002; // latencia propia simulada de cada caja (s)
  let llegadas: [number, number][] = [[Math.round(s.rate * (3.43 / 343 + DSP)), 0.3]];
  const receptor = escenario?.receptores.find(r => r.id === receptorId);
  if (escenario && receptor) {
    const c = escenario.ambiente.velocidadSonido;
    llegadas = escenario.variantes.A.fuentes
      .filter((f): f is FuentePuntualEscenario => f.tipo === "puntual" && activas.includes(f.id))
      .map(f => {
        const r = Math.hypot(f.posicion.x - receptor.posicion.x, f.posicion.y - receptor.posicion.y, f.posicion.z - receptor.posicion.z);
        return [Math.round(s.rate * (r / c + f.retardo + DSP)), Math.min(0.5, 1 / Math.max(r, 1))] as [number, number];
      });
  }
  const latencia = 300 + 17 * tomas.length; // latencia de interfaz que cambia en cada toma: el lazo la cancela
  return grabacionSimulada(s.reproduccion, s.rate, 0.8, { latencia, llegadas, ruido: 2e-5, semilla: tomas.length + 1 });
}

// ---------- impulso ----------

let ultimaProcesada: TomaProcesada | undefined;

function dibujarImpulso(p: TomaProcesada): void {
  ultimaProcesada = p;
  const canvas = $<HTMLCanvasElement>("m-impulso");
  const ancho = canvas.clientWidth, alto = 260, dpr = window.devicePixelRatio || 1;
  canvas.style.height = `${alto}px`;
  canvas.width = Math.round(ancho * dpr); canvas.height = Math.round(alto * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, ancho, alto);
  const m = { izq: 44, der: 12, arr: 12, aba: 28 };
  const tMax = Math.max(0.02, Math.min(p.impulso.length / p.rate, p.llegada + 0.03));
  const n = Math.min(p.impulso.length, Math.round(tMax * p.rate));
  let pico = 0;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(p.impulso[i]));
  const px = (t: number) => m.izq + (t / tMax) * (ancho - m.izq - m.der);
  const py = (v: number) => m.arr + (0.5 - (pico ? v / pico : 0) / 2) * (alto - m.arr - m.aba);
  ctx.font = "12px Inter, 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = color("--tenue"); ctx.strokeStyle = "#1c2734"; ctx.lineWidth = 1;
  const paso = tMax > 0.05 ? 0.01 : 0.005;
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (let t = 0; t <= tMax + 1e-9; t += paso) {
    ctx.beginPath(); ctx.moveTo(px(t), m.arr); ctx.lineTo(px(t), alto - m.aba); ctx.stroke();
    ctx.fillText(`${Math.round(t * 1000)} ms`, px(t), alto - m.aba + 6);
  }
  ctx.strokeStyle = color("--cian"); ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < n; i++) (i ? ctx.lineTo(px(i / p.rate), py(p.impulso[i])) : ctx.moveTo(px(0), py(p.impulso[0])));
  ctx.stroke();
  // primera llegada
  ctx.strokeStyle = color("--aviso"); ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px(p.llegada), m.arr); ctx.lineTo(px(p.llegada), alto - m.aba); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color("--texto"); ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText(`primera llegada ${ms(p.llegada)}`, Math.min(px(p.llegada) + 6, ancho - 170), m.arr + 2);
  canvas.setAttribute("aria-label", `Impulso de la última toma. Primera llegada en ${ms(p.llegada)}${p.conLazo ? " respecto al lazo" : " (sin lazo)"}.`);
}

// ---------- sesión ----------

function sesion(): Medicion {
  const s = leerSenal(), c = canales();
  const temp = num("m-temp");
  const texto = (id: string) => $<HTMLInputElement>(id).value.trim();
  return {
    formato: "msound-medicion", version: 1,
    id: nombreSeguro(texto("m-nombre") || "sesion", ""), nombre: texto("m-nombre") || "Sesión",
    fecha: new Date().toISOString(),
    ...(escenario ? { escenarioId: escenario.id } : {}),
    condiciones: {
      ...(Number.isFinite(temp) ? { temperaturaC: temp } : {}),
      ...(texto("m-preset") ? { preset: texto("m-preset") } : {}),
      ...(texto("m-ganancia") ? { ganancia: texto("m-ganancia") } : {}),
      ...(texto("m-notas") ? { notas: texto("m-notas") } : {}),
    },
    captura: {
      rate: s.rate, duracionBarrido: num("m-duracion"), nivelBarridoDbfs: num("m-nivel"), espera: num("m-espera"),
      banda: { low: s.banda.low, high: s.banda.high }, umbralLlegada: num("m-umbral"),
      canalMicrofono: c.mic, canalLazo: c.lazo,
      ...(modo() === "real" && $<HTMLSelectElement>("m-entrada").selectedOptions[0] ? { dispositivo: $<HTMLSelectElement>("m-entrada").selectedOptions[0].text } : {}),
    },
    tomas: tomas.map(t => t.toma),
  };
}

function pintarTomas(): void {
  $<HTMLButtonElement>("m-guardar").disabled = tomas.length === 0;
  $<HTMLButtonElement>("m-comparar").disabled = tomas.length === 0 || !escenario;
  $<HTMLButtonElement>("m-latencias").disabled = tomas.length === 0 || !escenario;
  $<HTMLButtonElement>("m-llevar").disabled = tomas.length === 0 || !escenario;
  if (!tomas.length) { $("m-tomas").replaceChildren(el("p", "Todavía no hay tomas.", "sub")); return; }
  $("m-tomas").replaceChildren(tabla(["Toma", "Punto", "Cajas", "Llegada", "Lazo", "Avisos", "WAV"], tomas.map(t => {
    const boton = el("button", "Descargar") as HTMLButtonElement;
    boton.type = "button";
    boton.addEventListener("click", () => descargarBinario(t.toma.archivoWav, escribirWav(t.grabacion.canales, t.grabacion.rate), "audio/wav"));
    const nombre = el("span", t.toma.id);
    if (t.simulada) nombre.append(el("span", "simulada", "simulado"));
    return [nombre, t.toma.punto.nombre, t.toma.cajasActivas.join(", "), ms(t.toma.llegada),
      t.toma.conLazo ? `sí (${ms(t.toma.latenciaLazo!)})` : "no", t.toma.avisos.length ? t.toma.avisos.join(" ") : "—", boton];
  })));
}

// ---------- eventos ----------

const entradaEscenario = $<HTMLInputElement>("m-escenario");
entradaEscenario.addEventListener("change", async () => {
  const archivo = await leerArchivoElegido(entradaEscenario);
  entradaEscenario.value = "";
  if (!archivo) return;
  const l = leerEscenario(archivo.texto);
  if (!l.escenario || l.escenario.analisis.tipo === "arreglo") {
    $("m-escenario-estado").replaceChildren(mensajeDe(new ErrorDeEntrada("Escenario",
      l.escenario ? "Escenario: para medir llegadas hace falta un escenario de cajas puntuales (retardos o interferencias)." : `Escenario: ${l.errores.slice(0, 5).join(" ")}`)));
    return;
  }
  escenario = l.escenario;
  $("m-escenario-estado").replaceChildren(el("p", `Abierto: «${escenario.nombre}». Receptores: ${escenario.receptores.map(r => r.nombre).join(", ")}.`, "grande"));
  prepararPuntosYCajas();
  pintarTomas();
});

$("m-punto").addEventListener("input", () => {
  const r = escenario?.receptores.find(x => x.id === $<HTMLSelectElement>("m-punto").value);
  if (r) $<HTMLInputElement>("m-punto-nombre").value = r.nombre;
});

$("m-modo").addEventListener("input", () => {
  $<HTMLSelectElement>("m-entrada").disabled = modo() !== "real";
  $("m-equipo-salida").replaceChildren(el("p", modo() === "real"
    ? "Modo real: conecta el micrófono a un canal y el lazo (copia de la señal que va a la caja) al otro."
    : "Modo simulado: las tomas se inventan con la geometría del escenario. Sirve para aprender el flujo, NO es una medición.", "sub"));
});

$("m-listar").addEventListener("click", async () => {
  try {
    const entradas = await listarEntradas();
    $<HTMLSelectElement>("m-entrada").replaceChildren(
      Object.assign(el("option", "Predeterminada") as HTMLOptionElement, { value: "" }),
      ...entradas.map(e => Object.assign(el("option", e.nombre) as HTMLOptionElement, { value: e.id })),
    );
    $("m-equipo-salida").replaceChildren(el("p", `Entradas encontradas: ${entradas.length}.`, "sub"));
  } catch (e) {
    $("m-equipo-salida").replaceChildren(mensajeDe(e));
  }
});

$("m-medidor").addEventListener("click", async () => {
  const salida = $("m-equipo-salida");
  try {
    const s = leerSenal();
    salida.replaceChildren(el("p", "Escuchando 1 s…", "sub"));
    const g = modo() === "real"
      ? await escuchar($<HTMLSelectElement>("m-entrada").value || undefined, s.rate, 1, URL_WORKLET)
      : grabacionSimulada(new Float32Array(10), s.rate, 1, { latencia: 0, llegadas: [], ruido: 2e-4, semilla: 1 });
    const medidor = el("div", undefined, "medidor");
    g.canales.forEach((canal, i) => {
      const n = nivelDbfs(canal);
      const barra = el("div", undefined, "barra"), relleno = el("span", undefined, n.pico > -6 ? "alto" : undefined);
      relleno.style.width = `${Math.max(0, Math.min(100, ((n.pico + 80) / 80) * 100))}%`;
      barra.append(relleno);
      medidor.append(el("span", `Canal ${i + 1}: pico ${db(n.pico)}, eficaz ${db(n.rms)}`), barra);
    });
    salida.replaceChildren(
      el("p", `El navegador entregó ${g.canalesRecibidos} canal(es).${g.canalesRecibidos < 2 ? " Sin un segundo canal no hay lazo: los tiempos no servirán para comparar tomas." : ""}`, g.canalesRecibidos < 2 ? "aviso" : "sub"),
      medidor,
    );
  } catch (e) {
    salida.replaceChildren(mensajeDe(e));
  }
});

$("m-grabar").addEventListener("click", async () => {
  const salida = $("m-toma-salida"), boton = $<HTMLButtonElement>("m-grabar");
  boton.disabled = true;
  try {
    const s = leerSenal(), c = canales();
    const activas = cajasActivas();
    if (!activas.length) throw new ErrorDeEntrada("Cajas", "Cajas: marca al menos una caja que suene.");
    const receptorId = $<HTMLSelectElement>("m-punto").value;
    const nombrePunto = $<HTMLInputElement>("m-punto-nombre").value.trim() || "P1";
    salida.replaceChildren(el("p", modo() === "real" ? "Grabando… no hagas ruido." : "Simulando la toma…", "sub"));
    const simulada = modo() === "simulado";
    const g = simulada
      ? simular(s, receptorId, activas)
      : await grabar({ deviceId: $<HTMLSelectElement>("m-entrada").value || undefined, rate: s.rate, reproduccion: s.reproduccion, cola: 0.8, urlWorklet: URL_WORKLET });
    if (g.rate !== s.rate) throw new ErrorDeEntrada("Frecuencia", `Frecuencia: el navegador grabó a ${g.rate} Hz y no a ${s.rate} Hz. Usa ${g.rate} Hz.`);
    if (c.mic >= g.canales.length) throw new ErrorDeEntrada("Canales", `Canales: el navegador entregó ${g.canales.length} canal(es); no existe el canal ${c.mic + 1} del micrófono.`);
    const lazo = c.lazo !== null && c.lazo < g.canales.length ? g.canales[c.lazo] : null;
    const p = procesarToma(g.canales[c.mic], lazo, { rate: s.rate, barrido: s.barrido, espera: s.espera, banda: s.banda, umbralLlegada: num("m-umbral") });
    const id = `t${tomas.length + 1}`;
    const avisos = [...(simulada ? ["Toma SIMULADA: no es una medición."] : []),
      ...(c.lazo !== null && !lazo ? ["Se pidió lazo, pero el navegador no entregó ese canal."] : []), ...p.avisos];
    const toma: Toma = {
      id, punto: { nombre: nombrePunto, ...(receptorId ? { receptorId } : {}) }, cajasActivas: activas,
      archivoWav: `${simulada ? "simulada-" : ""}${nombreSeguro(`${id}-${nombrePunto}-${activas.join("+")}`, ".wav")}`,
      conLazo: p.conLazo, latenciaLazo: p.latenciaLazo, llegada: p.llegada, avisos, fecha: new Date().toISOString(),
    };
    tomas.push({ toma, grabacion: g, procesada: p, simulada });
    dibujarImpulso(p);
    salida.replaceChildren(
      el("p", `Toma ${id}: primera llegada ${ms(p.llegada)}${p.conLazo ? ` (latencia de la cadena cancelada: ${ms(p.latenciaLazo!)})` : " (sin lazo)"}.`, "grande"),
      ...avisos.map(a => el("p", a, "aviso")),
      bloqueProcedencia(p.procedencia),
    );
    pintarTomas();
  } catch (e) {
    salida.replaceChildren(mensajeDe(e));
  } finally {
    boton.disabled = false;
  }
});

$("m-guardar").addEventListener("click", () => {
  try {
    const m = sesion();
    descargarTexto(nombreSeguro(m.id, ".msound-medicion.json"), escribirMedicion(m));
  } catch (e) {
    $("m-comparacion").replaceChildren(mensajeDe(e));
  }
});

$("m-comparar").addEventListener("click", () => {
  if (!escenario) return;
  try {
    const r = compararLlegadas(sesion(), escenario, "A");
    const nombreCaja = (id: string) => escenario!.variantes.A.fuentes.find(f => f.id === id)?.nombre ?? id;
    const partes: HTMLElement[] = [el("h3", "Llegada de cada caja sola")];
    partes.push(r.llegadas.length
      ? tabla(["Toma", "Punto", "Caja", "Medida", "Predicha (r/c + τ)", "Latencia aparente", "Predicha con latencia del escenario"], r.llegadas.map(x => [x.tomaId, x.punto, nombreCaja(x.cajaId), ms(x.medida), ms(x.predicha), ms(x.latenciaAparente), ms(x.predichaConLatencia)]))
      : el("p", "Ninguna toma con una sola caja, lazo y punto unido a un receptor.", "sub"));
    partes.push(el("h3", "Diferencia de llegada entre cajas (B − A)"));
    partes.push(r.diferencias.length
      ? tabla(["Punto", "Cajas", "Medida", "Predicha", "Error (medida − predicha)", "¿Pasa de 0,5 ms?"], r.diferencias.map(d => [
        d.punto, `${nombreCaja(d.cajaB)} − ${nombreCaja(d.cajaA)}`, ms(d.medida), ms(d.predicha), ms(d.error), d.superaUmbral ? "Sí: revisar" : "No",
      ]))
      : el("p", "Hace falta, en un mismo punto, una toma de cada caja sola.", "sub"));
    if (r.omitidas.length) {
      partes.push(el("h3", "Tomas que no se compararon"));
      const lista = el("ul");
      for (const o of r.omitidas) lista.append(el("li", `${o.tomaId}: ${o.motivo}`));
      partes.push(lista);
    }
    if (tomas.some(t => t.simulada)) partes.unshift(el("p", "Hay tomas SIMULADAS: esta comparación solo sirve para aprender el flujo.", "aviso"));
    $("m-comparacion").replaceChildren(...partes);
  } catch (e) {
    $("m-comparacion").replaceChildren(mensajeDe(e));
  }
});

// Si el lienzo cambia de ancho (ventana, giro del teléfono), se vuelve a dibujar la última toma.
let anchoPrevio = 0;
new ResizeObserver(() => {
  const ancho = $("m-impulso").clientWidth;
  if (ultimaProcesada && ancho !== anchoPrevio) { anchoPrevio = ancho; dibujarImpulso(ultimaProcesada); }
}).observe($("m-impulso"));

// ---------- Etapa 7: latencia propia medida ----------

$("m-latencias").addEventListener("click", () => {
  if (!escenario) return;
  const salida = $("m-latencias-salida");
  try {
    const est = estimarLatencias(sesion(), escenario, "A");
    const nombreCaja = (id: string) => escenario!.variantes.A.fuentes.find(f => f.id === id)?.nombre ?? id;
    const partes: HTMLElement[] = [el("h3", "Latencia propia de cada caja (procesado o DSP)")];
    partes.push(est.porCaja.length
      ? tabla(["Caja", "Latencia", "Dispersión", "Tomas", "Puntos", "Avisos"], est.porCaja.map(x => [
        nombreCaja(x.cajaId), ms(x.latencia), x.incertidumbre === null ? "—" : ms(x.incertidumbre), String(x.n), x.puntos.join(", "),
        x.avisos.length ? x.avisos.join(" ") : "—",
      ]))
      : el("p", "Ninguna toma sirve: hacen falta tomas con lazo, una sola caja sonando y el punto unido a un receptor.", "sub"));
    partes.push(el("p", "Es el promedio de las latencias aparentes de cada caja. El umbral de dispersión (0,1 ms) es provisional.", "sub"));
    if (tomas.some(t => t.simulada)) partes.unshift(el("p", "Hay tomas SIMULADAS: estas latencias no son de tus cajas.", "aviso"));
    salida.replaceChildren(...partes);
  } catch (e) {
    salida.replaceChildren(mensajeDe(e));
  }
});

$("m-llevar").addEventListener("click", () => {
  if (!escenario) return;
  const salida = $("m-latencias-salida");
  try {
    const s = sesion();
    const nuevo = aplicarLatencias(escenario, estimarLatencias(s, escenario, "A"), s.nombre);
    escenario = nuevo; // las comparaciones siguientes ya usan la latencia
    const nombre = nombreSeguro(nuevo.id);
    descargarTexto(nombre, escribirEscenario(nuevo));
    salida.replaceChildren(
      el("p", `Se descargó «${nombre}» con la latencia propia de cada caja. Ábrelo en el asistente o en la página del escenario.`, "grande"),
      ...(tomas.some(t => t.simulada) ? [el("p", "Ojo: salió de tomas SIMULADAS. No lo uses para tus cajas reales.", "aviso")] : []),
    );
  } catch (e) {
    salida.replaceChildren(mensajeDe(e));
  }
});

$("m-modo").dispatchEvent(new Event("input"));
pintarTomas();
