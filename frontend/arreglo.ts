// Página del arreglo vertical (Etapa 4). Solo lee campos, llama al núcleo y dibuja.
// Ningún cálculo físico vive aquí: están en core/arreglo.ts, core/elemento.ts,
// core/motor_arreglo.ts, core/corte.ts y core/uniformidad.ts, con pruebas.
// La interfaz muestra grados; el núcleo usa radianes.

import { ubicarElementos, type ConfiguracionArreglo, type ElementoUbicado } from "../core/arreglo.ts";
import { bandasTercioOctava, type Excitacion } from "../core/bandas.ts";
import { corteVertical, perfilFrenteFondo, type Corte, type Perfil } from "../core/corte.ts";
import { directividadLinea } from "../core/elemento.ts";
import { gradosARadianes as rad } from "../core/fase.ts";
import { NOMBRE_MODO, type ModoSuma } from "../core/interferencia.ts";
import type { Malla } from "../core/mapa.ts";
import type { Espectro } from "../core/mapa_multi.ts";
import { fuentesDeArreglo, mapaArreglo, type FuenteArreglo, type MapaArreglo } from "../core/motor_arreglo.ts";
import { polarGaussiana } from "../core/polar.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../core/resultado.ts";
import { compararMapas, type ComparacionAB, type Rango } from "../core/uniformidad.ts";
import { ErrorDeEntrada, exigirFinito, exigirPositivo } from "../core/validacion.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const num = (id: string) => $<HTMLInputElement>(id).valueAsNumber;
const sel = (id: string) => $<HTMLSelectElement>(id).value;
const fmt = (n: number, d: number) =>
  (Number(n.toFixed(d)) === 0 ? 0 : n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
/** −∞ es un nulo total; NaN es «no hay dato» (por ejemplo, el mínimo de un mapa todo en nulo). */
const fmtDb = (n: number, d = 1) => (Number.isFinite(n) ? `${fmt(n, d)} dB` : n === -Infinity ? "nulo total" : "—");
/** Dispersión P90 − P10: +∞ si más del 10 % del área está en nulo total; NaN si todo está en nulo. */
const fmtDispersion = (n: number) => (Number.isFinite(n) ? `${fmt(n, 1)} dB` : n === Infinity ? "∞ (más del 10 % en nulo)" : "—");
const fmtDif = (n: number, unidad = "dB") => (Number.isFinite(n) ? `${n > 0 ? "+" : ""}${fmt(n, 1)} ${unidad}` : "—");
const fmtHz = (f: number) => (f >= 1000 ? `${fmt(f / 1000, f >= 10000 ? 0 : 1)} kHz` : `${fmt(f, 0)} Hz`);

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

function mensajeDe(error: unknown): HTMLElement {
  const mensaje = error instanceof ErrorDeEntrada ? error.message : `Error inesperado: ${(error as Error).message}`;
  const p = el("p", mensaje, "error");
  p.setAttribute("role", "alert");
  return p;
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

const color = (variable: string) => getComputedStyle(document.documentElement).getPropertyValue(variable).trim();

function prepararLienzo(canvas: HTMLCanvasElement, alto: number): CanvasRenderingContext2D {
  const ancho = canvas.clientWidth, dpr = window.devicePixelRatio || 1;
  canvas.style.height = `${alto}px`;
  canvas.width = Math.round(ancho * dpr);
  canvas.height = Math.round(alto * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, ancho, alto);
  return ctx;
}

const FUENTE = "12px Inter, 'Segoe UI', system-ui, sans-serif";

/**
 * Rellena una celda montándola 1 px sobre la siguiente: con pantallas escaladas (devicePixelRatio)
 * los bordes no caen en píxeles enteros y, sin ese margen, aparece una rejilla fina entre celdas.
 */
function celda(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}

/** Misma rampa validada que los mapas anteriores: un tono, luminosidad monótona, escalones de 3 dB. */
const RAMPA = ["#d6ebff", "#a6d2ff", "#72b6ff", "#3d97ff", "#0f78f0", "#0a5fc2", "#0a4891", "#0b3263"];
const BAJO_RANGO = "#1a222d";
const ESCALON_DB = 3;
const colorDe = (nivel: number, referencia: number) => {
  if (!Number.isFinite(nivel)) return BAJO_RANGO;
  const k = Math.floor((referencia - nivel) / ESCALON_DB);
  return k < RAMPA.length ? RAMPA[Math.max(0, k)] : BAJO_RANGO;
};

function leyendaRampa(referencia: number, nota: string): HTMLElement {
  const caja = el("div", undefined, "leyenda");
  caja.setAttribute("aria-label", "Leyenda de colores");
  const item = (fondo: string, texto: string) => {
    const it = el("span", undefined, "leyenda-item"), muestra = el("span", undefined, "muestra");
    muestra.style.background = fondo;
    it.append(muestra, el("span", texto));
    caja.append(it);
  };
  RAMPA.forEach((c, k) => item(c, k === 0
    ? `≥ ${fmt(referencia - ESCALON_DB, 0)} dB`
    : `${fmt(referencia - ESCALON_DB * k, 0)} a ${fmt(referencia - ESCALON_DB * (k + 1), 0)} dB`));
  item(BAJO_RANGO, `< ${fmt(referencia - ESCALON_DB * RAMPA.length, 0)} dB o nulo total`);
  caja.append(el("span", nota, "leyenda-item"));
  return caja;
}

// ---------- lectura de la escena ----------

/** «0 1 2,5» → [0, 1, 2.5] (grados). Separadores: espacios o punto y coma. */
function leerAngulos(texto: string, campo: string): number[] {
  const partes = texto.trim() ? texto.trim().split(/[\s;]+/) : [];
  return partes.map((p, k) => {
    const v = Number(p.replace(",", "."));
    if (!Number.isFinite(v)) throw new ErrorDeEntrada(campo, `${campo}: «${p}» (ángulo ${k + 1}) no es un número.`);
    return v;
  });
}

interface Escena {
  cfg: Record<"A" | "B", ConfiguracionArreglo>;
  elementos: Record<"A" | "B", ElementoUbicado[]>;
  fuentes: Record<"A" | "B", FuenteArreglo[]>;
  malla: Malla;
  espectro: Espectro;
  modo: ModoSuma;
  rango: Rango;
  c: number;
}

function leerEscena(): Escena {
  const h = num("a-h");
  // En la página se escribe en grados: se valida aquí para que el mensaje hable de grados, no de radianes.
  const aperturaH = exigirPositivo(num("a-ah"), "Apertura horizontal (°)");
  const directividad = directividadLinea(h, polarGaussiana(1000, rad(aperturaH), rad(40)));
  const opciones = { directividad, nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };
  const cfg = {} as Escena["cfg"], elementos = {} as Escena["elementos"], fuentes = {} as Escena["fuentes"];
  for (const fila of document.querySelectorAll<HTMLTableRowElement>("#a-config tbody tr")) {
    const nombre = fila.dataset.arreglo as "A" | "B";
    const campo = (k: string) => fila.querySelector(`[data-k="${k}"]`) as HTMLInputElement;
    const angulos = leerAngulos(campo("angulos").value, `Arreglo ${nombre}: ángulos`);
    const z = exigirFinito(campo("z").valueAsNumber, `Arreglo ${nombre}: altura de colgado (m)`);
    const inclinacion = exigirFinito(campo("incl").valueAsNumber, `Arreglo ${nombre}: inclinación del 1.er elemento (°)`);
    cfg[nombre] = {
      nombre, colgado: { x: 0, y: 0, z }, azimut: 0,
      inclinacionSuperior: rad(inclinacion), angulos: angulos.map(rad),
      altura: h, retrocesoCentro: num("a-ret"),
    };
    (fila.querySelector('[data-k="n"]') as HTMLElement).textContent = String(angulos.length + 1);
    elementos[nombre] = ubicarElementos(cfg[nombre]);
    fuentes[nombre] = fuentesDeArreglo(cfg[nombre], opciones);
  }
  const banda = bandasTercioOctava(125, 8000)[Number(sel("a-banda"))];
  return {
    cfg, elementos, fuentes,
    malla: { xMin: num("a-xmin"), xMax: num("a-xmax"), yMin: num("a-ymin"), yMax: num("a-ymax"), paso: num("a-paso"), alturaOido: num("a-oido") },
    espectro: { tipo: "banda", banda, excitacion: sel("a-exc") as Excitacion },
    modo: sel("a-modo") as ModoSuma,
    rango: { minimo: num("a-rmin"), maximo: num("a-rmax") },
    c: num("a-c"),
  };
}

// ---------- estado ----------

let escena: Escena | undefined;
let comparacion: (ComparacionAB & { mapaA: MapaArreglo; mapaB: MapaArreglo }) | undefined;
let perfiles: Record<"A" | "B", Perfil> | undefined;
let corte: { corte: Corte; referencia: number; nombre: "A" | "B" } | undefined;

// ---------- comparación A/B ----------

function bloqueComparacion(): HTMLElement[] {
  const r = comparacion!;
  const filas: string[][] = [
    ["P10 (el 10 % más bajo)", fmtDb(r.a.p10), fmtDb(r.b.p10), fmtDif(r.diferencia.p10)],
    ["P50 (mediana)", fmtDb(r.a.p50), fmtDb(r.b.p50), fmtDif(r.b.p50 - r.a.p50)],
    ["P90", fmtDb(r.a.p90), fmtDb(r.b.p90), fmtDif(r.diferencia.p90)],
    ["Dispersión P90 − P10 (menos = más uniforme)", fmtDispersion(r.a.dispersion), fmtDispersion(r.b.dispersion), fmtDif(r.diferencia.dispersion)],
    ["Nivel mínimo", fmtDb(r.a.minimo), fmtDb(r.b.minimo), fmtDif(r.diferencia.minimo)],
    ["Nivel máximo", fmtDb(r.a.maximo), fmtDb(r.b.maximo), fmtDif(r.b.maximo - r.a.maximo)],
    [`Área en el rango (${fmt(r.a.rango.minimo, 0)} a ${fmt(r.a.rango.maximo, 0)} dB)`, `${fmt(r.a.porcentajeEnRango, 1)} %`, `${fmt(r.b.porcentajeEnRango, 1)} %`, fmtDif(r.diferencia.porcentajeEnRango, "puntos")],
    ["Área en nulo total", `${fmt(r.a.porcentajeNulos, 1)} %`, `${fmt(r.b.porcentajeNulos, 1)} %`, fmtDif(r.b.porcentajeNulos - r.a.porcentajeNulos, "puntos")],
  ];
  const comparable = Number.isFinite(r.diferencia.dispersion);
  const masUniforme = r.diferencia.dispersion < 0 ? "B" : r.diferencia.dispersion > 0 ? "A" : "ninguno";
  const resumen = el("div", undefined, "resultado");
  resumen.append(el("p", !comparable
    ? "No se puede comparar la dispersión: en A o en B hay demasiada área en nulo total."
    : masUniforme === "ninguno"
    ? "A y B tienen la misma dispersión."
    : `${masUniforme} es más uniforme: ${fmt(Math.abs(r.diferencia.dispersion), 1)} dB menos de P90 − P10. Su nivel mínimo es ${fmtDif(masUniforme === "B" ? r.diferencia.minimo : -r.diferencia.minimo)} respecto al otro.`, "grande"));
  resumen.append(tabla(["Dato (ponderado por área)", "A", "B", "B − A"], filas));
  return [
    resumen,
    el("h3", "Condiciones iguales para A y B, y cómo se calcula"), bloqueProcedencia(r.procedencia.comparacion),
    el("h3", "Supuestos del modelo"), bloqueProcedencia(r.procedencia.a),
  ];
}

// ---------- perfil del frente al fondo ----------

function dibujarPerfil(marca?: number): void {
  if (!perfiles) return;
  const canvas = $<HTMLCanvasElement>("a-perfil");
  const alto = 300, ancho = canvas.clientWidth;
  const ctx = prepararLienzo(canvas, alto);
  const m = { izq: 46, der: 34, arr: 12, aba: 30 };
  const { A, B } = perfiles;
  const d = A.distancias;
  const finitos = [...A.niveles, ...B.niveles].filter(Number.isFinite);
  const yMax = Math.ceil((Math.max(...finitos) + 1) / 5) * 5;
  const yMin = Math.min(yMax - 20, Math.floor((Math.min(...finitos) - 1) / 5) * 5);
  const px = (u: number) => m.izq + ((u - d[0]) / (d[d.length - 1] - d[0])) * (ancho - m.izq - m.der);
  const py = (db: number) => m.arr + ((yMax - Math.max(yMin, Number.isFinite(db) ? db : yMin)) / (yMax - yMin)) * (alto - m.arr - m.aba);
  Object.assign(canvas.dataset, { izq: m.izq, der: m.der });

  ctx.font = FUENTE; ctx.fillStyle = color("--tenue"); ctx.strokeStyle = "#1c2734"; ctx.lineWidth = 1;
  const pasoDb = yMax - yMin > 30 ? 10 : 5;
  for (let db = yMax; db >= yMin; db -= pasoDb) {
    ctx.beginPath(); ctx.moveTo(m.izq, py(db)); ctx.lineTo(ancho - m.der, py(db)); ctx.stroke();
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillText(`${db}`, m.izq - 6, py(db));
  }
  const pasoM = d[d.length - 1] - d[0] > 40 ? 10 : 5;
  for (let u = Math.ceil(d[0] / pasoM) * pasoM; u <= d[d.length - 1]; u += pasoM) {
    ctx.beginPath(); ctx.moveTo(px(u), m.arr); ctx.lineTo(px(u), alto - m.aba); ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(`${u} m`, px(u), alto - m.aba + 6);
  }
  ctx.save(); ctx.translate(12, m.arr + (alto - m.arr - m.aba) / 2); ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("dB", 0, 0); ctx.restore();

  const trazar = (p: Perfil, variable: string, discontinua: boolean) => {
    ctx.strokeStyle = color(variable); ctx.lineWidth = 2; ctx.lineJoin = "round";
    ctx.setLineDash(discontinua ? [6, 4] : []);
    ctx.beginPath();
    p.distancias.forEach((u, i) => (i ? ctx.lineTo(px(u), py(p.niveles[i])) : ctx.moveTo(px(u), py(p.niveles[i]))));
    ctx.stroke(); ctx.setLineDash([]);
  };
  trazar(B, "--serie-b", true);
  trazar(A, "--serie-a", false);

  // etiquetas directas al final, en tinta
  const n = d.length - 1;
  let ya = py(A.niveles[n]), yb = py(B.niveles[n]);
  if (Math.abs(ya - yb) < 15) { const medio = (ya + yb) / 2; ya = medio - 8; yb = medio + 8; }
  ctx.fillStyle = color("--texto"); ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("A", ancho - m.der + 8, ya);
  ctx.fillText("B", ancho - m.der + 8, yb);

  if (marca !== undefined) {
    ctx.strokeStyle = color("--tenue"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px(d[marca]), m.arr); ctx.lineTo(px(d[marca]), alto - m.aba); ctx.stroke();
  }
}

function iniciarEmergentePerfil(): void {
  const canvas = $<HTMLCanvasElement>("a-perfil"), emergente = $("a-perfil-emergente");
  canvas.addEventListener("pointermove", evento => {
    if (!perfiles) return;
    const rect = canvas.getBoundingClientRect();
    const izq = Number(canvas.dataset.izq), der = Number(canvas.dataset.der);
    const t = (evento.clientX - rect.left - izq) / (rect.width - izq - der);
    if (t < 0 || t > 1) { emergente.hidden = true; dibujarPerfil(); return; }
    const d = perfiles.A.distancias;
    const i = Math.round(t * (d.length - 1));
    dibujarPerfil(i);
    emergente.textContent = `${fmt(d[i], 1)} m · A ${fmtDb(perfiles.A.niveles[i])} · B ${fmtDb(perfiles.B.niveles[i])}`;
    emergente.hidden = false;
    emergente.style.left = `${Math.max(0, Math.min(evento.clientX - rect.left + 12, rect.width - 260))}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; dibujarPerfil(); });
}

// ---------- corte vertical ----------

let geometriaCorte = { u0: 0, z1: 0, escala: 1, izq: 0, arr: 0 };

function dibujarCorte(): void {
  if (!corte || !escena) return;
  const canvas = $<HTMLCanvasElement>("a-corte");
  const { us, zs, niveles } = corte.corte;
  const paso = us.length > 1 ? us[1] - us[0] : 1;
  const u0 = us[0] - paso / 2, u1 = us[us.length - 1] + paso / 2;
  const z0 = zs[0] - paso / 2, z1 = zs[zs.length - 1] + paso / 2;
  const ancho = canvas.clientWidth;
  // margen: 44 px a la izquierda para las alturas y 20 px a la derecha para la última distancia
  const escala = Math.min((ancho - 64) / (u1 - u0), (420 - 40) / (z1 - z0));
  const izq = 44 + (ancho - 64 - (u1 - u0) * escala) / 2, arr = 8;
  const alto = Math.round((z1 - z0) * escala + 40);
  const ctx = prepararLienzo(canvas, alto);
  geometriaCorte = { u0, z1, escala, izq, arr };
  const px = (u: number) => izq + (u - u0) * escala, pz = (z: number) => arr + (z1 - z) * escala;

  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < us.length; i++) {
      ctx.fillStyle = colorDe(niveles[j * us.length + i], corte.referencia);
      celda(ctx, px(us[i] - paso / 2), pz(zs[j] + paso / 2), px(us[i] + paso / 2), pz(zs[j] - paso / 2));
    }
  }
  ctx.font = FUENTE; ctx.fillStyle = color("--tenue"); ctx.strokeStyle = "rgba(230,233,242,0.12)"; ctx.lineWidth = 1;
  const pasoM = u1 - u0 > 40 ? 10 : 5;
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (let u = Math.ceil(u0 / pasoM) * pasoM; u <= u1; u += pasoM) ctx.fillText(`${u} m`, px(u), alto - 26);
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let z = Math.ceil(z0 / 2) * 2; z <= z1; z += 2) ctx.fillText(`${z} m`, izq - 4, pz(z));

  // audiencia a la altura de oído
  const { malla } = escena;
  ctx.strokeStyle = color("--aviso"); ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px(malla.yMin), pz(malla.alturaOido)); ctx.lineTo(px(malla.yMax), pz(malla.alturaOido)); ctx.stroke();
  ctx.setLineDash([]);

  // cara frontal de cada elemento, con un trazo de superficie para separarla del mapa
  for (const e of escena.elementos[corte.nombre]) {
    for (const [ancho_, tono] of [[5, "#0b0f14"], [2.5, color("--texto")]] as const) {
      ctx.strokeStyle = tono; ctx.lineWidth = ancho_;
      ctx.beginPath(); ctx.moveTo(px(e.aristaSuperior.y), pz(e.aristaSuperior.z)); ctx.lineTo(px(e.aristaInferior.y), pz(e.aristaInferior.z)); ctx.stroke();
    }
  }
  ctx.lineWidth = 1;
}

function calcularCorte(): HTMLElement[] {
  if (!escena || !perfiles) return [];
  const nombre = sel("a-ver-corte") as "A" | "B";
  const fuentes = escena.fuentes[nombre];
  const zArriba = Math.max(...escena.elementos[nombre].map(e => e.aristaSuperior.z));
  const uAtras = Math.min(...escena.elementos[nombre].map(e => Math.min(e.aristaSuperior.y, e.aristaInferior.y, e.centro.y)));
  const uMax = escena.malla.yMax;
  const pasoInicial = Math.max(0.05, Math.ceil((uMax / 160) * 20) / 20);
  // El paso del corte lo elige la página. Si el cálculo pasa del límite de trabajo (muchos
  // elementos en una banda aguda), se duplica el paso hasta 4 veces y se avisa. Cada vez que
  // se duplica, el trabajo baja a la cuarta parte.
  let paso = pasoInicial, c: Corte | undefined;
  for (let intento = 0; !c; intento++) {
    try {
      c = corteVertical(fuentes, {
        origen: { x: 0, y: 0 }, azimut: 0, uMin: Math.floor(uAtras - 1), uMax, zMin: Math.min(0, escena.malla.alturaOido - 1), zMax: Math.ceil(zArriba + 2), paso,
      }, escena.espectro, escena.modo, escena.c, PRESUPUESTO_ETAPA);
    } catch (error) {
      if (!(error instanceof ErrorDeEntrada) || error.campo !== "Corte" || intento >= 4) throw error;
      paso *= 2;
    }
  }
  const referencia = Math.max(...perfiles[nombre].niveles.filter(Number.isFinite));
  corte = { corte: c, referencia, nombre };
  dibujarCorte();
  $("a-corte").setAttribute("aria-label",
    `Corte vertical del arreglo ${nombre}. Colores referidos al nivel más alto en la audiencia, ${fmt(referencia, 1)} dB.`);
  return [
    leyendaRampa(referencia, "▮ elementos · ┅ audiencia"),
    el("p", `Colores referidos al nivel más alto del perfil de ${nombre} en la audiencia (${fmtDb(referencia)}). Cerca del arreglo el nivel es mayor y se ve en el tono más claro. Paso del corte: ${fmt(paso, 2)} m${paso > pasoInicial ? ` (aumentado desde ${fmt(pasoInicial, 2)} m para no pasar el límite de trabajo)` : ""}. A pocos metros del arreglo el modelo de campo lejano es solo aproximado.`, "sub"),
    bloqueProcedencia(c.procedencia),
  ];
}

function iniciarEmergenteCorte(): void {
  const canvas = $<HTMLCanvasElement>("a-corte"), emergente = $("a-corte-emergente");
  canvas.addEventListener("pointermove", evento => {
    if (!corte) return;
    const { u0, z1, escala, izq, arr } = geometriaCorte;
    const rect = canvas.getBoundingClientRect();
    const u = u0 + (evento.clientX - rect.left - izq) / escala, z = z1 - (evento.clientY - rect.top - arr) / escala;
    const { us, zs, niveles } = corte.corte;
    const paso = us.length > 1 ? us[1] - us[0] : 1;
    const i = Math.round((u - us[0]) / paso), j = Math.round((z - zs[0]) / paso);
    if (i < 0 || j < 0 || i >= us.length || j >= zs.length) { emergente.hidden = true; return; }
    const n = niveles[j * us.length + i];
    emergente.textContent = `${fmt(us[i], 2)} m adelante · ${fmt(zs[j], 2)} m de altura · ${Number.isNaN(n) ? "sin dato" : fmtDb(n)}`;
    emergente.hidden = false;
    emergente.style.left = `${Math.max(0, Math.min(evento.clientX - rect.left + 12, rect.width - 290))}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; });
}

// ---------- mapa en planta ----------

let planta: { mapa: MapaArreglo; referencia: number } | undefined;
let geometriaPlanta = { x0: 0, y0: 0, escala: 1, izq: 0, arr: 0 };

function dibujarPlanta(): void {
  if (!planta) return;
  const canvas = $<HTMLCanvasElement>("a-planta");
  const { xs, ys, niveles } = planta.mapa;
  const paso = xs.length > 1 ? xs[1] - xs[0] : 1;
  const x0 = Math.min(xs[0] - paso / 2, -1), x1 = Math.max(xs[xs.length - 1] + paso / 2, 1);
  const y0 = Math.min(ys[0] - paso / 2, -1), y1 = ys[ys.length - 1] + paso / 2;
  const ancho = canvas.clientWidth;
  const escala = Math.min((ancho - 48) / (x1 - x0), (520 - 34) / (y1 - y0));
  const izq = 40 + (ancho - 48 - (x1 - x0) * escala) / 2, arr = 8;
  const alto = Math.round((y1 - y0) * escala + 34);
  const ctx = prepararLienzo(canvas, alto);
  geometriaPlanta = { x0, y0, escala, izq, arr };
  const px = (x: number) => izq + (x - x0) * escala, py = (y: number) => arr + (y - y0) * escala;
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      ctx.fillStyle = colorDe(niveles[j * xs.length + i], planta.referencia);
      celda(ctx, px(xs[i] - paso / 2), py(ys[j] - paso / 2), px(xs[i] + paso / 2), py(ys[j] + paso / 2));
    }
  }
  ctx.font = FUENTE; ctx.fillStyle = color("--tenue"); ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.fillText(`x (m): ${fmt(x0, 0)} a ${fmt(x1, 0)}`, izq + (x1 - x0) * escala / 2, alto - 20);
  ctx.save(); ctx.translate(14, arr + (y1 - y0) * escala / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText("y (m) → fondo", 0, -6); ctx.restore();
  // arreglo en (0, 0) con anillo de superficie
  ctx.beginPath(); ctx.arc(px(0), py(0), 7, 0, 2 * Math.PI);
  ctx.fillStyle = color("--texto"); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#0b0f14"; ctx.stroke();
}

function calcularPlanta(): HTMLElement[] {
  if (!comparacion) return [];
  const nombre = sel("a-ver-planta") as "A" | "B";
  const mapa = nombre === "A" ? comparacion.mapaA : comparacion.mapaB;
  // Misma referencia de color para A y B: el mayor de los dos máximos, para poder compararlos a la vista.
  const referencia = Math.max(comparacion.mapaA.maximo, comparacion.mapaB.maximo);
  planta = { mapa, referencia };
  dibujarPlanta();
  $("a-planta").setAttribute("aria-label",
    `Mapa en planta del arreglo ${nombre}. Máximo ${fmt(mapa.maximo, 1)} dB y mínimo ${fmt(mapa.minimo, 1)} dB.`);
  return [
    leyendaRampa(referencia, "● arreglo"),
    el("p", "A y B usan la misma escala de color (referida al mayor de sus dos máximos), así se pueden comparar a la vista.", "sub"),
  ];
}

function iniciarEmergentePlanta(): void {
  const canvas = $<HTMLCanvasElement>("a-planta"), emergente = $("a-planta-emergente");
  canvas.addEventListener("pointermove", evento => {
    if (!planta) return;
    const { x0, y0, escala, izq, arr } = geometriaPlanta;
    const rect = canvas.getBoundingClientRect();
    const x = x0 + (evento.clientX - rect.left - izq) / escala, y = y0 + (evento.clientY - rect.top - arr) / escala;
    const { xs, ys, niveles } = planta.mapa;
    const paso = xs.length > 1 ? xs[1] - xs[0] : 1;
    const i = Math.round((x - xs[0]) / paso), j = Math.round((y - ys[0]) / paso);
    if (i < 0 || j < 0 || i >= xs.length || j >= ys.length) { emergente.hidden = true; return; }
    const n = niveles[j * xs.length + i];
    emergente.textContent = `x ${fmt(xs[i], 2)} m · y ${fmt(ys[j], 2)} m · ${Number.isNaN(n) ? "sin dato" : fmtDb(n)}`;
    emergente.hidden = false;
    emergente.style.left = `${Math.max(0, Math.min(evento.clientX - rect.left + 12, rect.width - 220))}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; });
}

// ---------- cálculo general ----------

const SALIDAS = ["a-ab-salida", "a-perfil-salida", "a-corte-salida", "a-planta-salida"];

function limpiarGraficos(): void {
  escena = undefined; comparacion = undefined; perfiles = undefined; corte = undefined; planta = undefined;
  for (const id of ["a-perfil", "a-corte", "a-planta"]) {
    const canvas = $<HTMLCanvasElement>(id);
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
  }
}

/**
 * Límite de trabajo de cada etapa en esta página: 10 millones de evaluaciones. Medido en Node,
 * eso es de 1 a 2 s (unos 5 a 11 millones por segundo). El núcleo admite hasta 60 millones,
 * pero con eso la página se congelaría varios segundos. La solución de fondo sería un Web Worker.
 */
const PRESUPUESTO_ETAPA = 10_000_000;

/** Número del cálculo en curso: si cambias un dato a mitad de camino, el cálculo viejo se abandona. */
let generacion = 0;
/** Devuelve el control al navegador un momento, para que la página no se congele entre etapas. */
const ceder = () => new Promise<void>(resolver => setTimeout(resolver, 0));

/**
 * Calcula por etapas (mapa A, mapa B, perfiles, planta y corte) y cede el turno entre una y
 * otra: la página sigue respondiendo mientras tanto. Si llega un cambio nuevo, este cálculo se
 * abandona. Todo sigue en el hilo principal: cada etapa, por separado, puede tardar algunas
 * décimas de segundo con arreglos grandes.
 */
async function calcularTodo(): Promise<void> {
  const mia = ++generacion;
  const vigente = () => mia === generacion;
  const estado = $("a-config-salida");
  estado.replaceChildren(el("p", "Calculando…", "sub"));
  try {
    const e = leerEscena();
    await ceder(); if (!vigente()) return;
    const mapaA = mapaArreglo(e.fuentes.A, e.malla, e.espectro, e.modo, e.c, PRESUPUESTO_ETAPA);
    await ceder(); if (!vigente()) return;
    const mapaB = mapaArreglo(e.fuentes.B, e.malla, e.espectro, e.modo, e.c, PRESUPUESTO_ETAPA);
    await ceder(); if (!vigente()) return;
    const linea = { origen: { x: 0, y: 0 }, azimut: 0, desde: e.malla.yMin, hasta: e.malla.yMax, paso: Math.min(0.25, e.malla.paso), alturaOido: e.malla.alturaOido };
    const nuevos = {
      A: perfilFrenteFondo(e.fuentes.A, linea, e.espectro, e.modo, e.c, PRESUPUESTO_ETAPA),
      B: perfilFrenteFondo(e.fuentes.B, linea, e.espectro, e.modo, e.c, PRESUPUESTO_ETAPA),
    };
    if (!vigente()) return;
    comparacion = { ...compararMapas(mapaA, mapaB, e.rango), mapaA, mapaB };
    perfiles = nuevos;
    escena = e;
    estado.replaceChildren(el("p",
      `A: ${e.elementos.A.length} elementos, B: ${e.elementos.B.length}. Banda ${fmtHz(e.espectro.tipo === "banda" ? e.espectro.banda.centro : 0)}, suma ${NOMBRE_MODO[e.modo].toLowerCase()}.`, "sub"));
  } catch (error) {
    if (!vigente()) return;
    limpiarGraficos();
    estado.replaceChildren(mensajeDe(error));
    for (const id of SALIDAS) $(id).replaceChildren();
    return;
  }
  $("a-ab-salida").replaceChildren(...bloqueComparacion());
  dibujarPerfil();
  $("a-perfil").setAttribute("aria-label",
    `Perfil del frente al fondo. Fondo menos frente: A ${fmtDif(-perfiles.A.caidaFrenteFondo)}, B ${fmtDif(-perfiles.B.caidaFrenteFondo)}.`);
  $("a-perfil-salida").replaceChildren(tabla(["Dato", "A", "B"], [
    ["Nivel al frente", fmtDb(perfiles.A.niveles[0]), fmtDb(perfiles.B.niveles[0])],
    ["Nivel al fondo", fmtDb(perfiles.A.niveles[perfiles.A.niveles.length - 1]), fmtDb(perfiles.B.niveles[perfiles.B.niveles.length - 1])],
    ["Fondo − frente (+ = más fuerte al fondo)", fmtDif(-perfiles.A.caidaFrenteFondo), fmtDif(-perfiles.B.caidaFrenteFondo)],
  ]));
  recalcularVista("a-planta-salida", calcularPlanta);
  await ceder(); if (!vigente()) return;
  recalcularVista("a-corte-salida", calcularCorte);
}

function recalcularVista(id: string, calcular: () => HTMLElement[]): void {
  try {
    $(id).replaceChildren(...calcular());
  } catch (error) {
    $(id).replaceChildren(mensajeDe(error));
  }
}

let pendiente: number | undefined;
/** Espera a que dejes de escribir (150 ms) antes de recalcular todo. */
function programar(): void {
  if (pendiente !== undefined) clearTimeout(pendiente);
  pendiente = window.setTimeout(() => { pendiente = undefined; void calcularTodo(); }, 150);
}

// ---------- arranque ----------

const selectorBanda = $<HTMLSelectElement>("a-banda");
bandasTercioOctava(125, 8000).forEach((b, k) => {
  const opcion = el("option", `${fmtHz(b.centro)} (${fmtHz(b.inferior)}–${fmtHz(b.superior)})`) as HTMLOptionElement;
  opcion.value = String(k);
  if (Math.abs(b.centro - 1995.26) < 1) opcion.selected = true;
  selectorBanda.append(opcion);
});

document.querySelectorAll("#a-config input").forEach(e => e.addEventListener("input", programar));
for (const id of ["a-h", "a-ret", "a-ah", "a-c", "a-modo", "a-banda", "a-exc", "a-xmin", "a-xmax", "a-ymin", "a-ymax", "a-paso", "a-oido", "a-rmin", "a-rmax"]) {
  $(id).addEventListener("input", programar);
}
$("a-ver-corte").addEventListener("input", () => recalcularVista("a-corte-salida", calcularCorte));
$("a-ver-planta").addEventListener("input", () => recalcularVista("a-planta-salida", calcularPlanta));
window.addEventListener("resize", () => { dibujarPerfil(); dibujarCorte(); dibujarPlanta(); });
iniciarEmergentePerfil();
iniciarEmergenteCorte();
iniciarEmergentePlanta();
void calcularTodo();
