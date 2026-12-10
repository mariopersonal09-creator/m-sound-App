// Visor 3D acústico. Abre un .msound.json y dibuja en canvas 2D, con la proyección propia de
// core/visor3d_geometria.ts, la escena que arma core/visor3d_escena.ts. Esta página NO calcula:
// los niveles, las posiciones, la cámara, el rayo del cursor y los colores salen de core/.

import { leerEscenario } from "../core/escenario.ts";
import type { Punto3D } from "../core/geometria.ts";
import { NOMBRE_MODO } from "../core/interferencia.ts";
import { describirEspectro } from "../core/motor_arreglo.ts";
import { NOMBRE_ESCALA, NOMBRE_ORIGEN, type Procedencia } from "../core/resultado.ts";
import { puntoDelPlano } from "../core/corte.ts";
import { prepararVisor, type EscenaVisor, type NombreVariante, type Visor } from "../core/visor3d_escena.ts";
import {
  acercar, baseCamara, camaraInicial, caraVisible, celdaEnPunto, celdasCorte, celdasPlanta, centroDe, colorDeNivel,
  escalonesLeyenda, orbitar, ordenarPorProfundidad, prismaCaja, prismaElemento, proyectar, puntaOrientacion,
  rayoAlPlano, type BaseCamara, type Camara, type Cara, type Celda, type Lienzo,
} from "../core/visor3d_geometria.ts";
import { leerArchivoElegido } from "./escenario_archivo.ts";

// ---------- utilidades ----------

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number, d: number) =>
  (Number(n.toFixed(d)) === 0 ? 0 : n).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtDb = (n: number) => (Number.isFinite(n) ? `${fmt(n, 1)} dB` : n === -Infinity ? "nulo total" : "sin dato");

function el(tag: string, texto?: string, clase?: string): HTMLElement {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function lista(items: string[], clase?: string): HTMLElement {
  const ul = el("ul", undefined, clase);
  for (const t of items) ul.append(el("li", t));
  return ul;
}

function bloqueProcedencia(p: Procedencia, titulo: string): HTMLElement {
  const d = el("details", undefined, "procedencia") as HTMLDetailsElement;
  d.append(el("summary", titulo));
  const cab = el("p");
  cab.append(el("span", NOMBRE_ORIGEN[p.origen], "insignia"), el("span", NOMBRE_ESCALA[p.escala], "insignia"));
  d.append(cab, lista(p.supuestos));
  return d;
}

// ---------- colores de dibujo (identidad M-Sound) ----------

const C = {
  fondo: "#0d1520", rejilla: "#1a2531", rejillaFuerte: "#26364a", ejeX: "#0077ff", ejeY: "#00b4ff", ejeZ: "#9aa6b8",
  cajaFrente: "#0077ff", cajaLado: "#13253b", cajaBorde: "#4da3ff", elemFrente: "#00b4ff", elemLado: "#10202f",
  flecha: "#00b4ff", receptor: "#e6e9f2", texto: "#e6e9f2", tenue: "#9aa6b8", resalte: "#ffffff",
};

// ---------- estado ----------

let visor: Visor | undefined;
let variante: NombreVariante = "A";
let camara: Camara | undefined;
let camaraBase: Camara | undefined;
let lienzo: Lienzo = { ancho: 1, alto: 1 };
let cursor: { x: number; y: number } | undefined;
let pendiente = false;
let celdasDe: { escena: EscenaVisor; planta: Celda[]; corte: Celda[] } | undefined;

const lienzoEl = $<HTMLCanvasElement>("v-lienzo");
const ctx = lienzoEl.getContext("2d")!;
const emergente = $("v-emergente");

const escenaActual = (): EscenaVisor | undefined => (visor ? (variante === "B" && visor.B ? visor.B : visor.A) : undefined);

function celdasActuales(s: EscenaVisor) {
  if (celdasDe?.escena !== s) {
    celdasDe = {
      escena: s,
      planta: s.planta ? celdasPlanta(s.planta.xs, s.planta.ys, s.planta.niveles, s.planta.malla.paso, s.planta.malla.alturaOido) : [],
      corte: s.corte ? celdasCorte(s.corte.us, s.corte.zs, s.corte.niveles, s.corte.malla.paso, (u, z) => puntoDelPlano(s.corte!.malla, u, z)) : [],
    };
  }
  return celdasDe;
}

const pedirDibujo = () => {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => { pendiente = false; dibujar(); });
};

// ---------- dibujo ----------

function trazar(b: BaseCamara, ps: Punto3D[]): boolean {
  const qs = ps.map(p => proyectar(b, lienzo, p));
  if (qs.some(q => !q.visible)) return false;
  ctx.beginPath();
  qs.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  return true;
}

function linea(b: BaseCamara, a: Punto3D, c: Punto3D, color: string, ancho = 1): void {
  const p = proyectar(b, lienzo, a), q = proyectar(b, lienzo, c);
  if (!p.visible || !q.visible) return;
  ctx.strokeStyle = color; ctx.lineWidth = ancho;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
}

function texto(b: BaseCamara, p: Punto3D, t: string, color = C.texto, dx = 8, dy = -8): void {
  const q = proyectar(b, lienzo, p);
  if (!q.visible) return;
  ctx.font = "12px Inter, 'Segoe UI', system-ui, sans-serif";
  ctx.lineWidth = 3; ctx.strokeStyle = C.fondo; ctx.strokeText(t, q.x + dx, q.y + dy);
  ctx.fillStyle = color; ctx.fillText(t, q.x + dx, q.y + dy);
}

/** Rejilla del suelo (z = 0) cada 1 m, con una línea más fuerte cada 5 m, y los ejes en el origen. */
function suelo(b: BaseCamara): void {
  if (!visor) return;
  const { min, max } = visor.encuadre;
  const x0 = Math.floor(min.x) - 2, x1 = Math.ceil(max.x) + 2, y0 = Math.floor(Math.min(min.y, 0)) - 2, y1 = Math.ceil(max.y) + 2;
  for (let x = x0; x <= x1; x++) linea(b, { x, y: y0, z: 0 }, { x, y: y1, z: 0 }, x % 5 === 0 ? C.rejillaFuerte : C.rejilla);
  for (let y = y0; y <= y1; y++) linea(b, { x: x0, y, z: 0 }, { x: x1, y, z: 0 }, y % 5 === 0 ? C.rejillaFuerte : C.rejilla);
  const o = { x: 0, y: 0, z: 0 };
  linea(b, o, { x: 2, y: 0, z: 0 }, C.ejeX, 2); texto(b, { x: 2, y: 0, z: 0 }, "+x", C.ejeX, 4, 4);
  linea(b, o, { x: 0, y: 2, z: 0 }, C.ejeY, 2); texto(b, { x: 0, y: 2, z: 0 }, "+y público", C.ejeY, 4, 4);
  linea(b, o, { x: 0, y: 0, z: 2 }, C.ejeZ, 2); texto(b, { x: 0, y: 0, z: 2 }, "+z", C.ejeZ, 4, 0);
}

type Pieza =
  | { tipo: "cara"; cara: Cara; relleno: string; borde: string; centro: Punto3D }
  | { tipo: "celda"; celda: Celda; centro: Punto3D };

function dibujar(): void {
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = C.fondo;
  ctx.fillRect(0, 0, lienzo.ancho, lienzo.alto);
  const s = escenaActual();
  if (!visor || !s || !camara) return;
  const b = baseCamara(camara);
  const ref = visor.referencia;
  const verMapa = $<HTMLInputElement>("v-mapa").checked, verCorte = $<HTMLInputElement>("v-corte").checked;
  const verNombres = $<HTMLInputElement>("v-nombres").checked;
  const { planta, corte } = celdasActuales(s);

  suelo(b);

  // Audiencia: todas las celdas están en el mismo plano horizontal, se pintan primero.
  if (verMapa && ref !== undefined) {
    for (const c of planta) {
      if (!trazar(b, c.esquinas)) continue;
      ctx.fillStyle = colorDeNivel(c.nivel, ref);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6;
      ctx.fill(); ctx.stroke();
    }
  }
  if (s.planta) {
    const m = s.planta.malla, z = m.alturaOido;
    if (trazar(b, [{ x: m.xMin, y: m.yMin, z }, { x: m.xMax, y: m.yMin, z }, { x: m.xMax, y: m.yMax, z }, { x: m.xMin, y: m.yMax, z }])) {
      ctx.strokeStyle = C.tenue; ctx.lineWidth = 1; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (verNombres) texto(b, { x: m.xMin, y: m.yMax, z }, s.planta.zonaNombre, C.tenue);
  }

  // Cajas, elementos y corte: se ordenan juntos de lo más lejano a lo más cercano.
  const piezas: Pieza[] = [];
  for (const caja of s.cajas) {
    prismaCaja(caja.posicion, caja.orientacion).forEach((cara, k) => {
      if (caraVisible(b, cara)) piezas.push({ tipo: "cara", cara, relleno: k === 0 && caja.orientacion ? C.cajaFrente : C.cajaLado, borde: C.cajaBorde, centro: centroDe(cara.esquinas) });
    });
  }
  for (const e of s.elementos) {
    prismaElemento(e).forEach((cara, k) => {
      if (caraVisible(b, cara)) piezas.push({ tipo: "cara", cara, relleno: k === 0 ? C.elemFrente : C.elemLado, borde: C.cajaBorde, centro: centroDe(cara.esquinas) });
    });
  }
  if (verCorte && ref !== undefined) for (const c of corte) piezas.push({ tipo: "celda", celda: c, centro: c.centro });
  for (const p of ordenarPorProfundidad(b, piezas, x => x.centro)) {
    if (p.tipo === "cara") {
      if (!trazar(b, p.cara.esquinas)) continue;
      ctx.fillStyle = p.relleno; ctx.fill();
      ctx.strokeStyle = p.borde; ctx.lineWidth = 1; ctx.stroke();
    } else {
      if (!trazar(b, p.celda.esquinas)) continue;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = colorDeNivel(p.celda.nivel, ref!);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6;
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Flechas de orientación, nombres y receptores, siempre encima.
  for (const caja of s.cajas) {
    if (caja.orientacion) {
      const punta = puntaOrientacion(caja.posicion, caja.orientacion, 1.5);
      linea(b, caja.posicion, punta, C.flecha, 2);
      const q = proyectar(b, lienzo, punta);
      if (q.visible) { ctx.fillStyle = C.flecha; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, 2 * Math.PI); ctx.fill(); }
    }
    linea(b, caja.posicion, { ...caja.posicion, z: 0 }, C.rejillaFuerte);
    if (verNombres) texto(b, caja.posicion, caja.nombre);
  }
  const arreglos = new Map<string, Punto3D>();
  for (const e of s.elementos) if (!arreglos.has(e.arregloId)) arreglos.set(e.arregloId, e.aristaSuperior);
  for (const [id, p] of arreglos) {
    linea(b, p, { ...p, z: 0 }, C.rejillaFuerte);
    if (verNombres) texto(b, p, s.elementos.find(e => e.arregloId === id)!.arregloNombre);
  }
  for (const r of s.receptores) {
    linea(b, r.posicion, { ...r.posicion, z: 0 }, C.tenue);
    const q = proyectar(b, lienzo, r.posicion);
    if (!q.visible) continue;
    ctx.fillStyle = C.receptor; ctx.strokeStyle = C.fondo; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    if (verNombres) texto(b, r.posicion, r.nombre);
  }

  dibujarCursor(b, s, ref);
}

/** Dato emergente: la celda de la audiencia bajo el cursor o el receptor más cercano. */
function dibujarCursor(b: BaseCamara, s: EscenaVisor, ref: number | undefined): void {
  emergente.hidden = true;
  if (!cursor) return;
  for (const c of s.cajas) {
    const q = proyectar(b, lienzo, c.posicion);
    if (q.visible && Math.hypot(q.x - cursor.x, q.y - cursor.y) <= 12) {
      mostrarEmergente(`${c.nombre} · retardo ${fmt(c.retardo * 1000, 3)} ms · (${fmt(c.posicion.x, 2)}; ${fmt(c.posicion.y, 2)}; ${fmt(c.posicion.z, 2)}) m`);
      return;
    }
  }
  for (const r of s.receptores) {
    const q = proyectar(b, lienzo, r.posicion);
    if (q.visible && Math.hypot(q.x - cursor.x, q.y - cursor.y) <= 10) {
      mostrarEmergente(`${r.nombre} · (${fmt(r.posicion.x, 2)}; ${fmt(r.posicion.y, 2)}; ${fmt(r.posicion.z, 2)}) m`);
      return;
    }
  }
  if (!s.planta || !$<HTMLInputElement>("v-mapa").checked) return;
  const m = s.planta.malla;
  const p = rayoAlPlano(b, lienzo, cursor.x, cursor.y, m.alturaOido);
  if (!p) return;
  const c = celdaEnPunto(s.planta.xs, s.planta.ys, s.planta.niveles, m.paso, p.x, p.y);
  if (!c) return;
  const h = m.paso / 2, z = m.alturaOido;
  if (trazar(b, [{ x: c.x - h, y: c.y - h, z }, { x: c.x + h, y: c.y - h, z }, { x: c.x + h, y: c.y + h, z }, { x: c.x - h, y: c.y + h, z }])) {
    ctx.strokeStyle = C.resalte; ctx.lineWidth = 2; ctx.stroke();
  }
  const bajo = ref !== undefined && Number.isFinite(c.nivel) ? ` (${fmt(c.nivel - ref, 1)} dB desde la referencia)` : "";
  mostrarEmergente(`${variante} · x = ${fmt(c.x, 2)} m, y = ${fmt(c.y, 2)} m · ${fmtDb(c.nivel)}${bajo}`);
}

function mostrarEmergente(t: string): void {
  if (!cursor) return;
  emergente.textContent = t;
  emergente.hidden = false;
  const ancho = emergente.offsetWidth, alto = emergente.offsetHeight;
  const x = Math.min(Math.max(0, cursor.x + 14), Math.max(0, lienzo.ancho - ancho));
  const y = cursor.y - alto - 12 < 0 ? cursor.y + 16 : cursor.y - alto - 12;
  emergente.style.left = `${x}px`;
  emergente.style.top = `${y}px`;
}

// ---------- tamaño del lienzo ----------

function ajustarTamano(): void {
  const r = lienzoEl.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  lienzo = { ancho: Math.max(1, r.width), alto: Math.max(1, r.height) };
  lienzoEl.width = Math.round(lienzo.ancho * dpr);
  lienzoEl.height = Math.round(lienzo.alto * dpr);
  pedirDibujo();
}
new ResizeObserver(ajustarTamano).observe(lienzoEl);

// ---------- interacción ----------

const punteros = new Map<number, { x: number; y: number }>();
let inicioToque: { x: number; y: number; movido: boolean } | undefined;
const limites = () => ({ minima: 0.5, maxima: (camaraBase?.distancia ?? 50) * 4 });
const posEnLienzo = (e: PointerEvent | WheelEvent) => {
  const r = lienzoEl.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

lienzoEl.addEventListener("pointerdown", e => {
  if (!camara) return;
  lienzoEl.setPointerCapture(e.pointerId);
  const p = posEnLienzo(e);
  punteros.set(e.pointerId, p);
  inicioToque = punteros.size === 1 ? { ...p, movido: false } : undefined;
  lienzoEl.classList.add("arrastrando");
});

lienzoEl.addEventListener("pointermove", e => {
  const p = posEnLienzo(e);
  const antes = punteros.get(e.pointerId);
  if (!camara || !antes) {
    if (e.pointerType === "mouse") { cursor = p; pedirDibujo(); }
    return;
  }
  if (punteros.size === 1) {
    const dx = p.x - antes.x, dy = p.y - antes.y;
    if (inicioToque && Math.hypot(p.x - inicioToque.x, p.y - inicioToque.y) > 4) inicioToque.movido = true;
    if (!inicioToque || inicioToque.movido) camara = orbitar(camara, -dx * 0.008, dy * 0.006);
    cursor = e.pointerType === "mouse" ? p : undefined;
  } else if (punteros.size === 2) {
    const [a, b] = [...punteros.values()];
    const otro = [...punteros.entries()].find(([id]) => id !== e.pointerId)![1];
    const dAntes = Math.hypot(a.x - b.x, a.y - b.y), dAhora = Math.hypot(p.x - otro.x, p.y - otro.y);
    if (dAntes > 0 && dAhora > 0) {
      const { minima, maxima } = limites();
      camara = acercar(camara, dAntes / dAhora, minima, maxima);
    }
    cursor = undefined;
  }
  punteros.set(e.pointerId, p);
  pedirDibujo();
});

function soltar(e: PointerEvent): void {
  const toque = inicioToque;
  punteros.delete(e.pointerId);
  if (!punteros.size) lienzoEl.classList.remove("arrastrando");
  // Un toque sin arrastre muestra el dato del punto tocado (en el móvil no hay «pasar el cursor»).
  if (e.type === "pointerup" && e.pointerType !== "mouse" && toque && !toque.movido) cursor = posEnLienzo(e);
  inicioToque = undefined;
  pedirDibujo();
}
lienzoEl.addEventListener("pointerup", soltar);
lienzoEl.addEventListener("pointercancel", soltar);
lienzoEl.addEventListener("pointerleave", e => {
  if (e.pointerType === "mouse" && !punteros.size) { cursor = undefined; pedirDibujo(); }
});

lienzoEl.addEventListener("wheel", e => {
  if (!camara) return;
  e.preventDefault();
  const { minima, maxima } = limites();
  camara = acercar(camara, Math.exp(Math.max(-1, Math.min(1, e.deltaY * 0.0015))), minima, maxima);
  cursor = posEnLienzo(e);
  pedirDibujo();
}, { passive: false });

lienzoEl.addEventListener("keydown", e => {
  if (!camara) return;
  const { minima, maxima } = limites();
  const acciones: Record<string, () => Camara> = {
    ArrowLeft: () => orbitar(camara!, 0.08, 0), ArrowRight: () => orbitar(camara!, -0.08, 0),
    ArrowUp: () => orbitar(camara!, 0, 0.06), ArrowDown: () => orbitar(camara!, 0, -0.06),
    "+": () => acercar(camara!, 0.85, minima, maxima), "=": () => acercar(camara!, 0.85, minima, maxima),
    "-": () => acercar(camara!, 1 / 0.85, minima, maxima),
  };
  const accion = acciones[e.key];
  if (!accion) return;
  e.preventDefault();
  camara = accion();
  pedirDibujo();
});

// ---------- controles ----------

function elegirVariante(v: NombreVariante): void {
  if (v === "B" && !visor?.B) return;
  variante = v;
  $("v-a").setAttribute("aria-pressed", String(v === "A"));
  $("v-b").setAttribute("aria-pressed", String(v === "B"));
  mostrarInfo();
  pedirDibujo();
}
$("v-a").addEventListener("click", () => elegirVariante("A"));
$("v-b").addEventListener("click", () => elegirVariante("B"));
for (const id of ["v-mapa", "v-corte", "v-nombres"]) $(id).addEventListener("change", pedirDibujo);
/** Encuadra todo el escenario en el lienzo actual. */
function vistaInicial(): void {
  if (!visor) return;
  camaraBase = camaraInicial(visor.encuadre.min, visor.encuadre.max, lienzo);
  camara = { ...camaraBase, objetivo: { ...camaraBase.objetivo } };
  pedirDibujo();
}
$("v-inicial").addEventListener("click", vistaInicial);

// ---------- textos ----------

function mostrarLeyenda(): void {
  const caja = $("v-leyenda");
  caja.replaceChildren();
  if (!visor || visor.referencia === undefined) return;
  const ley = el("div", undefined, "leyenda");
  ley.setAttribute("aria-label", "Leyenda de colores");
  for (const e of escalonesLeyenda(visor.referencia)) {
    const it = el("span", undefined, "leyenda-item"), muestra = el("span", undefined, "muestra");
    muestra.style.background = e.color;
    const t = e.hasta === Infinity ? `≥ ${fmt(e.desde, 0)} dB`
      : e.desde === -Infinity ? `< ${fmt(e.hasta, 0)} dB o nulo total`
        : `${fmt(e.hasta, 0)} a ${fmt(e.desde, 0)} dB`;
    it.append(muestra, el("span", t));
    ley.append(it);
  }
  caja.append(ley);
}

function mostrarInfo(): void {
  const caja = $("v-info");
  caja.replaceChildren();
  const s = escenaActual();
  if (!visor || !s) return;
  const k = visor.condiciones;
  caja.append(el("h3", `Variante ${s.variante}: ${s.nombre}`));
  const cifras = el("div", undefined, "cifras");
  const cifra = (nombre: string, valor: string) => { const d = el("div"); d.append(el("span", nombre), el("strong", valor)); cifras.append(d); };
  cifra("Cajas puntuales", String(s.cajas.length));
  cifra("Elementos de arreglo", String(s.elementos.length));
  cifra("Receptores", String(s.receptores.length));
  if (s.planta) { cifra("Máximo en la audiencia", fmtDb(s.planta.maximo)); cifra("Mínimo en la audiencia", fmtDb(s.planta.minimo)); }
  caja.append(cifras);
  if (k && visor.referencia !== undefined) {
    caja.append(el("p", `Mapa a ${fmt(k.malla.alturaOido, 2)} m de altura de oído en «${k.zonaNombre}», paso ${fmt(k.malla.paso, 2)} m. ${describirEspectro(k.espectro).replace(/\.$/, "")}. Suma: ${NOMBRE_MODO[k.modo].toLowerCase()}. Los colores de A${visor.B ? ", de B" : ""} y del corte se miden desde el nivel más alto en la audiencia${visor.B ? " entre A y B" : ""}: ${fmtDb(visor.referencia)}.`, "sub"));
  }
  caja.append(el("p", "Las cajas puntuales se dibujan como símbolos de tamaño fijo (el escenario no trae su tamaño); la cara azul es el frente. En los arreglos, la altura de cada elemento es la del escenario o su perfil; el ancho y el fondo son simbólicos.", "sub"));
  const avisos = [...visor.avisos, ...s.avisos];
  if (avisos.length) caja.append(lista(avisos, "aviso"));
  if (s.planta) caja.append(bloqueProcedencia(s.planta.procedencia, "Procedencia del mapa"));
  if (s.corte) caja.append(bloqueProcedencia(s.corte.procedencia, "Procedencia del corte"));
}

// ---------- abrir ----------

$<HTMLInputElement>("v-abrir").addEventListener("change", async e => {
  const estado = $("v-estado");
  const archivo = await leerArchivoElegido(e.target as HTMLInputElement);
  if (!archivo) return;
  estado.replaceChildren(el("p", `Calculando «${archivo.nombre}»…`, "sub"));
  // Deja que el navegador pinte el mensaje antes del cálculo.
  await new Promise(r => setTimeout(r, 20));
  try {
    const l = leerEscenario(archivo.texto);
    if (!l.escenario) {
      estado.replaceChildren(el("p", `No se pudo abrir «${archivo.nombre}»:`, "error"), lista(l.errores));
      return;
    }
    visor = prepararVisor(l.escenario);
    celdasDe = undefined;
    cursor = undefined;
    const p = el("p");
    p.append(el("strong", visor.nombre), document.createTextNode(` · ${archivo.nombre}`));
    estado.replaceChildren(p, ...(visor.descripcion ? [el("p", visor.descripcion, "sub")] : []), ...(l.migradoDesde !== undefined ? [el("p", `El archivo estaba en la versión ${l.migradoDesde} del formato; se leyó con la migración.`, "aviso")] : []));
    $<HTMLButtonElement>("v-b").disabled = !visor.B;
    $("v-sec-vista").hidden = false;
    elegirVariante("A");
    mostrarLeyenda();
    ajustarTamano();
    vistaInicial();
  } catch (error) {
    estado.replaceChildren(el("p", error instanceof Error ? error.message : String(error), "error"));
  }
});
