// Página de interferencias (Etapa 3). Solo lee campos, llama al núcleo y dibuja.
// Ningún cálculo físico vive aquí: están en core/interferencia.ts, core/bandas.ts y
// core/mapa_multi.ts, con pruebas. La interfaz muestra ms y grados; el núcleo usa s y rad.

import { bandasTercioOctava, bandaTercio, type Excitacion } from "../core/bandas.ts";
import { gradosARadianes as rad } from "../core/fase.ts";
import {
  curvaEnPunto, frecuenciasLogaritmicas, nivelEnBanda, nulosIdeales, sumaEnPunto,
  type FuenteCoherente, type ModoSuma,
} from "../core/interferencia.ts";
import { porcentajeEnRango } from "../core/mapa.ts";
import { mapaVariasCajas, type Espectro, type MapaVarias } from "../core/mapa_multi.ts";
import { polarGaussiana, polarOmnidireccional } from "../core/polar.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../core/resultado.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const num = (id: string) => $<HTMLInputElement>(id).valueAsNumber;
const sel = (id: string) => $<HTMLSelectElement>(id).value;
const fmt = (n: number, d: number) =>
  (Number(n.toFixed(d)) === 0 ? 0 : n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtDb = (n: number, d = 1) => (Number.isFinite(n) ? `${fmt(n, d)} dB` : "nulo total");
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

function pintar(id: string, calcular: () => HTMLElement[]): boolean {
  try {
    $(id).replaceChildren(...calcular());
    return true;
  } catch (error) {
    const mensaje = error instanceof ErrorDeEntrada ? error.message : `Error inesperado: ${(error as Error).message}`;
    const p = el("p", mensaje, "error");
    p.setAttribute("role", "alert");
    $(id).replaceChildren(p);
    return false;
  }
}

function tabla(cabecera: string[], filas: string[][]): HTMLElement {
  const contenedor = el("div", undefined, "tabla-desplazable");
  const t = el("table"), thead = el("thead"), tr = el("tr"), tbody = el("tbody");
  for (const c of cabecera) tr.append(el("th", c));
  thead.append(tr);
  for (const fila of filas) {
    const f = el("tr");
    for (const celda of fila) f.append(el("td", celda));
    tbody.append(f);
  }
  t.append(thead, tbody);
  contenedor.append(t);
  return contenedor;
}

const color = (variable: string) => getComputedStyle(document.documentElement).getPropertyValue(variable).trim();

/** Prepara un canvas nítido en pantallas de alta densidad y devuelve su contexto. */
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

// ---------- escena ----------

function leerFuentes(): FuenteCoherente[] {
  const frecuenciaPolar = 1000; // la polar sintética no depende de la frecuencia; se rotula 1 kHz
  const polar = sel("i-polar") === "omni"
    ? polarOmnidireccional(frecuenciaPolar)
    : polarGaussiana(frecuenciaPolar, rad(num("i-ah")), rad(num("i-av")));
  return [...document.querySelectorAll<HTMLTableRowElement>("#i-cajas tbody tr")].map(fila => {
    const v = (k: string) => (fila.querySelector(`[data-k="${k}"]`) as HTMLInputElement).valueAsNumber;
    return {
      nombre: fila.dataset.caja!,
      posicion: { x: v("x"), y: v("y"), z: v("z") },
      orientacion: { azimut: rad(v("az")), elevacion: rad(v("el")) },
      polar, nivelEje: v("nivel"), distanciaReferencia: 1, escala: "relativa" as const,
      retardo: v("ret") / 1000, fasePropia: rad(v("fase")),
      polaridadInvertida: (fila.querySelector('[data-k="pol"]') as HTMLInputElement).checked,
    };
  });
}

const leerReceptor = () => ({ x: num("i-rx"), y: num("i-ry"), z: num("i-rz") });

// ---------- receptor: curva por frecuencia ----------

const F_MIN = 20, F_MAX = 20000, RANGO_DB = 60;
let curvas: { fs: Float64Array; coh: Float64Array; inc: Float64Array } | undefined;

function dibujarCurva(): void {
  const canvas = $<HTMLCanvasElement>("i-curva");
  if (!curvas) return;
  const alto = 320, ancho = canvas.clientWidth;
  const ctx = prepararLienzo(canvas, alto);
  const m = { izq: 46, der: 86, arr: 10, aba: 28 };
  const maximoFinito = Math.max(...[...curvas.coh, ...curvas.inc].filter(Number.isFinite));
  const yMax = Math.ceil((maximoFinito + 1) / 10) * 10, yMin = yMax - RANGO_DB;
  const px = (f: number) => m.izq + (Math.log10(f / F_MIN) / Math.log10(F_MAX / F_MIN)) * (ancho - m.izq - m.der);
  const py = (db: number) => m.arr + ((yMax - Math.max(yMin, Number.isFinite(db) ? db : yMin)) / RANGO_DB) * (alto - m.arr - m.aba);
  Object.assign(canvas.dataset, { izq: m.izq, der: m.der });

  // rejilla y ejes, recesivos
  ctx.font = "12px Inter, 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = color("--tenue");
  ctx.strokeStyle = "#1c2734";
  ctx.lineWidth = 1;
  for (let db = yMin; db <= yMax; db += 10) {
    ctx.beginPath(); ctx.moveTo(m.izq, py(db)); ctx.lineTo(ancho - m.der, py(db)); ctx.stroke();
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText(`${db}`, m.izq - 6, py(db));
  }
  // En pantallas angostas, menos marcas para que las etiquetas no se encimen.
  const marcas = ancho - m.izq - m.der < 480 ? [100, 1000, 10000] : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
  for (const f of marcas) {
    ctx.beginPath(); ctx.moveTo(px(f), m.arr); ctx.lineTo(px(f), alto - m.aba); ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillText(fmtHz(f), px(f), alto - m.aba + 6);
  }
  ctx.save(); ctx.translate(12, m.arr + (alto - m.arr - m.aba) / 2); ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("dB", 0, 0); ctx.restore();

  const trazar = (niveles: Float64Array, variable: string, discontinua: boolean) => {
    ctx.strokeStyle = color(variable);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.setLineDash(discontinua ? [6, 4] : []);
    ctx.beginPath();
    curvas!.fs.forEach((f, i) => (i ? ctx.lineTo(px(f), py(niveles[i])) : ctx.moveTo(px(f), py(niveles[i]))));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  trazar(curvas.inc, "--serie-incoherente", true);
  trazar(curvas.coh, "--serie-coherente", false);

  // etiquetas directas al final de cada serie (texto en tinta, no en el color de la serie)
  const ultimo = curvas.fs.length - 1;
  let yCoh = py(curvas.coh[ultimo]), yInc = py(curvas.inc[ultimo]);
  if (Math.abs(yCoh - yInc) < 15) { const medio = (yCoh + yInc) / 2; yCoh = medio - 8; yInc = medio + 8; }
  ctx.fillStyle = color("--texto"); ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("Coherente", ancho - m.der + 8, yCoh);
  ctx.fillText("Incoherente", ancho - m.der + 8, yInc);
}

function calcularReceptor(): void {
  pintar("i-receptor-salida", () => {
    const fuentes = leerFuentes(), receptor = leerReceptor(), c = num("i-c");
    const fs = frecuenciasLogaritmicas(F_MIN, F_MAX, 192);
    const coh = curvaEnPunto(fuentes, receptor, fs, "coherente", c);
    const inc = curvaEnPunto(fuentes, receptor, fs, "incoherente", c);
    curvas = { fs, coh: coh.niveles, inc: inc.niveles };
    dibujarCurva();

    const s = sumaEnPunto(fuentes, receptor, 1000, "coherente", c);
    const [a, b] = s.porCaja;
    const dt = b.llegada - a.llegada;
    const desfase = (fuentes[1].fasePropia + (fuentes[1].polaridadInvertida ? Math.PI : 0))
      - (fuentes[0].fasePropia + (fuentes[0].polaridadInvertida ? Math.PI : 0));
    const nulos = nulosIdeales(dt, 2000, desfase);
    const difNivel = a.nivel - b.nivel;
    const textoNulos = nulos.enTodas
      ? "En contrafase en todas las frecuencias."
      : nulos.frecuencias.length
        ? nulos.frecuencias.slice(0, 6).map(fmtHz).join(", ") + (nulos.frecuencias.length > 6 ? "…" : "")
        : "Ninguno por debajo de 2 kHz.";

    const resumen = el("div", undefined, "resultado");
    resumen.append(el("p", `Δt = t(B) − t(A) = ${fmt(dt * 1000, 3)} ms`, "grande"));
    resumen.append(tabla(["Dato", "Valor"], [
      ["Llegada de A / B", `${fmt(a.llegada * 1000, 3)} ms / ${fmt(b.llegada * 1000, 3)} ms`],
      ["Distancia de A / B", `${fmt(a.distancia, 2)} m / ${fmt(b.distancia, 2)} m`],
      ["Nivel de A sola / B sola", `${fmtDb(a.nivel)} / ${fmtDb(b.nivel)} (diferencia ${fmt(Math.abs(difNivel), 1)} dB)`],
      [Math.abs(difNivel) < 0.05 ? "Nulos ideales hasta 2 kHz" : "Mínimos del peine hasta 2 kHz", textoNulos],
      ...(Math.abs(difNivel) >= 0.05 && !nulos.enTodas
        ? [["Profundidad de esos mínimos", `${fmt(20 * Math.log10(Math.abs(1 - 10 ** (-Math.abs(difNivel) / 20)) / (1 + 10 ** (-Math.abs(difNivel) / 20))), 1)} dB respecto al máximo del peine`]]
        : []),
    ]));

    const excitacion = sel("i-exc") as Excitacion;
    const filas = bandasTercioOctava(63, 8000).map(banda => {
      const nc = nivelEnBanda(fuentes, receptor, banda, "coherente", excitacion, c).nivel;
      const ni = nivelEnBanda(fuentes, receptor, banda, "incoherente", excitacion, c).nivel;
      return [fmtHz(banda.centro), fmtDb(nc), fmtDb(ni), Number.isFinite(nc) ? `${fmt(nc - ni, 1)} dB` : "—"];
    });
    const tituloBandas = el("h3", "Por tercio de octava");
    const tablaBandas = tabla(["Centro (exacto)", "Coherente", "Incoherente", "Coherente − incoherente"], filas);
    const p: Procedencia = {
      ...coh.procedencia,
      supuestos: [...coh.procedencia.supuestos,
        `Bandas: se resuelve cada frecuencia y se promedia la energía con ${excitacion === "rosa" ? "ruido rosa" : "ruido blanco"} (lo eliges tú).`],
    };
    return [resumen, tituloBandas, tablaBandas, bloqueProcedencia(p)];
  });
}

// dato emergente de la curva: cruz vertical + valores de las dos series
function iniciarEmergenteCurva(): void {
  const canvas = $<HTMLCanvasElement>("i-curva"), emergente = $("i-curva-emergente");
  canvas.addEventListener("pointermove", evento => {
    if (!curvas) return;
    const rect = canvas.getBoundingClientRect();
    const izq = Number(canvas.dataset.izq), der = Number(canvas.dataset.der);
    const t = (evento.clientX - rect.left - izq) / (rect.width - izq - der);
    if (t < 0 || t > 1) { emergente.hidden = true; dibujarCurva(); return; }
    const f = F_MIN * (F_MAX / F_MIN) ** t;
    let i = 0;
    while (i < curvas.fs.length - 1 && curvas.fs[i + 1] <= f) i++;
    if (i < curvas.fs.length - 1 && f / curvas.fs[i] > curvas.fs[i + 1] / f) i++;
    dibujarCurva();
    const ctx = canvas.getContext("2d")!;
    const x = izq + (Math.log10(curvas.fs[i] / F_MIN) / Math.log10(F_MAX / F_MIN)) * (rect.width - izq - der);
    ctx.strokeStyle = color("--tenue"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, rect.height - 28); ctx.stroke();
    emergente.textContent = `${fmtHz(curvas.fs[i])} · coherente ${fmtDb(curvas.coh[i])} · incoherente ${fmtDb(curvas.inc[i])}`;
    emergente.hidden = false;
    emergente.style.left = `${Math.max(0, Math.min(evento.clientX - rect.left + 12, rect.width - 330))}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; dibujarCurva(); });
}

// ---------- mapa de dos cajas ----------

/** Misma rampa validada que el mapa de una caja (un tono, luminosidad monótona). */
const RAMPA = ["#d6ebff", "#a6d2ff", "#72b6ff", "#3d97ff", "#0f78f0", "#0a5fc2", "#0a4891", "#0b3263"];
const BAJO_RANGO = "#1a222d";
const ESCALON_DB = 3;
let ultimoMapa: { mapa: MapaVarias; cajas: { nombre: string; x: number; y: number }[]; receptor: { x: number; y: number } } | undefined;
let geometriaMapa = { x0: 0, y0: 0, escala: 1, izq: 0, arr: 0 };

const colorDe = (nivel: number, maximo: number) => {
  if (!Number.isFinite(nivel)) return BAJO_RANGO;
  const k = Math.floor((maximo - nivel) / ESCALON_DB);
  return k < RAMPA.length ? RAMPA[Math.max(0, k)] : BAJO_RANGO;
};

function dibujarMapa(): void {
  if (!ultimoMapa) return;
  const canvas = $<HTMLCanvasElement>("i-mapa");
  const { mapa, cajas, receptor } = ultimoMapa;
  const { xs, ys } = mapa;
  const paso = xs.length > 1 ? xs[1] - xs[0] : 1;
  const puntos = [...cajas, receptor];
  const x0 = Math.min(xs[0] - paso / 2, ...puntos.map(p => p.x - 1)), x1 = Math.max(xs[xs.length - 1] + paso / 2, ...puntos.map(p => p.x + 1));
  const y0 = Math.min(ys[0] - paso / 2, ...puntos.map(p => p.y - 1)), y1 = Math.max(ys[ys.length - 1] + paso / 2, ...puntos.map(p => p.y + 1));
  const ancho = canvas.clientWidth;
  const escala = Math.min((ancho - 48) / (x1 - x0), (520 - 34) / (y1 - y0));
  const libre = ancho - 48 - (x1 - x0) * escala;
  const izq = 40 + libre / 2, arr = 8;
  const alto = Math.round((y1 - y0) * escala + 34);
  const ctx = prepararLienzo(canvas, alto);
  geometriaMapa = { x0, y0, escala, izq, arr };
  const px = (x: number) => izq + (x - x0) * escala, py = (y: number) => arr + (y - y0) * escala;

  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      ctx.fillStyle = colorDe(mapa.niveles[j * xs.length + i], mapa.maximo);
      ctx.fillRect(px(xs[i] - paso / 2), py(ys[j] - paso / 2), Math.ceil(paso * escala), Math.ceil(paso * escala));
    }
  }
  // ejes recesivos
  ctx.fillStyle = color("--tenue"); ctx.font = "12px Inter, 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.fillText(`x (m): ${fmt(x0, 0)} a ${fmt(x1, 0)}`, izq + (x1 - x0) * escala / 2, alto - 20);
  ctx.save(); ctx.translate(14, arr + (y1 - y0) * escala / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText("y (m) → fondo", 0, -6); ctx.restore();
  // cajas y receptor, con anillo de superficie para separarlos del mapa
  for (const c of cajas) {
    ctx.beginPath(); ctx.arc(px(c.x), py(c.y), 7, 0, 2 * Math.PI);
    ctx.fillStyle = color("--texto"); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#0b0f14"; ctx.stroke();
    ctx.fillStyle = "#0b0f14"; ctx.textBaseline = "middle"; ctx.font = "bold 10px Inter, system-ui, sans-serif";
    ctx.fillText(c.nombre, px(c.x), py(c.y) + 0.5);
  }
  ctx.beginPath(); ctx.arc(px(receptor.x), py(receptor.y), 6, 0, 2 * Math.PI);
  ctx.lineWidth = 2; ctx.strokeStyle = "#0b0f14"; ctx.stroke();
  ctx.beginPath(); ctx.arc(px(receptor.x), py(receptor.y), 4.5, 0, 2 * Math.PI);
  ctx.strokeStyle = color("--aviso"); ctx.stroke();
}

function leyendaMapa(maximo: number): HTMLElement {
  const caja = el("div", undefined, "leyenda");
  caja.setAttribute("aria-label", "Leyenda del mapa");
  const item = (fondo: string, texto: string) => {
    const it = el("span", undefined, "leyenda-item"), muestra = el("span", undefined, "muestra");
    muestra.style.background = fondo;
    it.append(muestra, el("span", texto));
    caja.append(it);
  };
  RAMPA.forEach((c, k) => item(c, `${fmt(maximo - ESCALON_DB * k, 0)} a ${fmt(maximo - ESCALON_DB * (k + 1), 0)} dB`));
  item(BAJO_RANGO, `< ${fmt(maximo - ESCALON_DB * RAMPA.length, 0)} dB o nulo total`);
  const receptor = el("span", "◯ receptor · ● cajas", "leyenda-item");
  caja.append(receptor);
  return caja;
}

function calcularMapa(): void {
  pintar("i-mapa-salida", () => {
    const fuentes = leerFuentes(), receptor = leerReceptor(), c = num("i-c");
    const modo = sel("i-modo") as ModoSuma;
    const f = num("i-f");
    const banda = { ...bandaTercio(0) };
    if (sel("i-esp") === "banda") {
      if (!(f > 0)) throw new ErrorDeEntrada("Frecuencia (Hz)", "Frecuencia (Hz): debe ser mayor que 0.");
      Object.assign(banda, { centro: f, inferior: f * 10 ** (-1 / 20), superior: f * 10 ** (1 / 20) });
    }
    const espectro: Espectro = sel("i-esp") === "banda"
      ? { tipo: "banda", banda, excitacion: sel("i-exc") as Excitacion }
      : { tipo: "frecuencia", frecuencia: f };
    const mapa = mapaVariasCajas(fuentes, {
      xMin: num("i-xmin"), xMax: num("i-xmax"), yMin: num("i-ymin"), yMax: num("i-ymax"),
      paso: num("i-paso"), alturaOido: num("i-oido"),
    }, espectro, modo, c);
    const tolerancia = num("i-tol");
    if (!(tolerancia >= 0)) throw new ErrorDeEntrada("Tolerancia (dB)", "Tolerancia (dB): debe ser 0 o mayor.");
    const cobertura = porcentajeEnRango(mapa, mapa.maximo - tolerancia, mapa.maximo);
    ultimoMapa = {
      mapa, receptor: { x: receptor.x, y: receptor.y },
      cajas: fuentes.map(fu => ({ nombre: fu.nombre, x: fu.posicion.x, y: fu.posicion.y })),
    };
    dibujarMapa();
    $("i-mapa").setAttribute("aria-label",
      `Mapa de nivel de dos cajas, suma ${modo}. Máximo ${fmt(mapa.maximo, 1)} dB, mínimo ${fmt(mapa.minimo, 1)} dB. ` +
      `${fmt(cobertura.porcentaje, 1)} % del público dentro de ${fmt(tolerancia, 1)} dB del punto más fuerte.`);
    const resumen = el("div", undefined, "resultado");
    resumen.append(el("p", `${fmt(cobertura.porcentaje, 1)} % del público está a ${fmt(tolerancia, 1)} dB o menos del punto más fuerte`, "grande"));
    resumen.append(tabla(["Dato", "Valor"], [
      ["Suma", modo === "coherente" ? "Coherente (misma señal)" : "Incoherente (señales independientes)"],
      ["Espectro", espectro.tipo === "frecuencia" ? fmtHz(f) : `Tercio centrado en ${fmtHz(f)} (${fmtHz(banda.inferior)}–${fmtHz(banda.superior)})`],
      ["Nivel máximo / mínimo", `${fmtDb(mapa.maximo)} / ${fmtDb(mapa.minimo)}`],
      ["Diferencia máximo − mínimo", `${fmt(mapa.maximo - mapa.minimo, 1)} dB`],
      ["Puntos de la malla", `${cobertura.validos} (${mapa.xs.length} × ${mapa.ys.length})`],
    ]));
    return [leyendaMapa(mapa.maximo), resumen, bloqueProcedencia(mapa.procedencia)];
  });
}

function iniciarEmergenteMapa(): void {
  const canvas = $<HTMLCanvasElement>("i-mapa"), emergente = $("i-mapa-emergente");
  canvas.addEventListener("pointermove", evento => {
    if (!ultimoMapa) return;
    const { x0, y0, escala, izq, arr } = geometriaMapa;
    const rect = canvas.getBoundingClientRect();
    const x = x0 + (evento.clientX - rect.left - izq) / escala, y = y0 + (evento.clientY - rect.top - arr) / escala;
    const { xs, ys, niveles } = ultimoMapa.mapa;
    const paso = xs.length > 1 ? xs[1] - xs[0] : 1;
    const i = Math.floor((x - (xs[0] - paso / 2)) / paso), j = Math.floor((y - (ys[0] - paso / 2)) / paso);
    if (i < 0 || j < 0 || i >= xs.length || j >= ys.length) { emergente.hidden = true; return; }
    const n = niveles[j * xs.length + i];
    emergente.textContent = `x ${fmt(xs[i], 2)} m · y ${fmt(ys[j], 2)} m · ${Number.isNaN(n) ? "sin dato" : fmtDb(n)}`;
    emergente.hidden = false;
    emergente.style.left = `${Math.max(0, Math.min(evento.clientX - rect.left + 12, rect.width - 220))}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; });
}

// ---------- arranque ----------

function todo(): void { calcularReceptor(); calcularMapa(); }

document.querySelectorAll("#i-cajas input, #i-c, #i-polar, #i-ah, #i-av").forEach(e => e.addEventListener("input", todo));
for (const id of ["i-rx", "i-ry", "i-rz", "i-exc"]) $(id).addEventListener("input", todo);
for (const id of ["i-modo", "i-esp", "i-f", "i-xmin", "i-xmax", "i-ymin", "i-ymax", "i-paso", "i-oido", "i-tol"]) {
  $(id).addEventListener("input", calcularMapa);
}
window.addEventListener("resize", () => { dibujarCurva(); dibujarMapa(); });
iniciarEmergenteCurva();
iniciarEmergenteMapa();
todo();
