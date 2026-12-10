// Vista en planta del mapa de una caja. Solo dibuja: el cálculo está en core/mapa.ts.
//
// Color: escala SECUENCIAL de un solo tono (azul de la marca), en escalones de 3 dB por
// debajo del punto más fuerte del público. Sobre fondo oscuro, más nivel = más claro.
// Lo que queda por debajo del último escalón va en gris neutro.

import { anchoCobertura } from "../core/cobertura.ts";
import { gradosARadianes as rad } from "../core/fase.ts";
import { mapaUnaCaja, porcentajeEnRango, type Mapa } from "../core/mapa.ts";
import { polarGaussiana, polarOmnidireccional } from "../core/polar.ts";
import type { Procedencia } from "../core/resultado.ts";
import { ErrorDeEntrada } from "../core/validacion.ts";

/** De más nivel (claro) a menos nivel (oscuro). Un tono, luminosidad monótona. */
const RAMPA = ["#d6ebff", "#a6d2ff", "#72b6ff", "#3d97ff", "#0f78f0", "#0a5fc2", "#0a4891", "#0b3263"];
const BAJO_RANGO = "#1a222d";
const ESCALON_DB = 3;

export interface Contexto {
  valor: (id: string) => number;
  fmt: (n: number, decimales: number) => string;
  el: (tag: string, texto?: string, clase?: string) => HTMLElement;
  pintar: (id: string, calcular: () => HTMLElement[]) => void;
  bloqueProcedencia: (p: Procedencia) => HTMLElement;
  tabla: (cabecera: string[], filas: (string | HTMLElement)[][]) => HTMLElement;
}

let ultimo: { mapa: Mapa; caja: { x: number; y: number; azimut: number } } | undefined;

function colorDe(nivel: number, maximo: number): string {
  if (!Number.isFinite(nivel)) return BAJO_RANGO;
  const escalon = Math.floor((maximo - nivel) / ESCALON_DB);
  return escalon < RAMPA.length ? RAMPA[Math.max(0, escalon)] : BAJO_RANGO;
}

function dibujar(canvas: HTMLCanvasElement): void {
  if (!ultimo) return;
  const { mapa, caja } = ultimo;
  const { xs, ys } = mapa;
  const paso = xs.length > 1 ? xs[1] - xs[0] : ys.length > 1 ? ys[1] - ys[0] : 1;
  const ancho = canvas.clientWidth;
  // El dibujo abarca la malla y también la caja (que suele estar fuera del público).
  const x0 = Math.min(xs[0] - paso / 2, caja.x - 1), x1 = Math.max(xs[xs.length - 1] + paso / 2, caja.x + 1);
  const y0 = Math.min(ys[0] - paso / 2, caja.y - 1), y1 = Math.max(ys[ys.length - 1] + paso / 2, caja.y + 1);
  const metrosX = x1 - x0, metrosY = y1 - y0;
  const ALTO_MAXIMO = 520;
  // px por metro, igual en x e y; limitado para que el mapa quepa en pantalla.
  const escala = Math.min((ancho - 48) / metrosX, (ALTO_MAXIMO - 34) / metrosY);
  const libre = ancho - 48 - metrosX * escala; // espacio sobrante: centra el dibujo
  const margen = { izq: 40 + libre / 2, der: 8 + libre / 2, arr: 8, aba: 26 };
  const alto = Math.round(metrosY * escala + margen.arr + margen.aba);
  canvas.style.height = `${alto}px`;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(ancho * dpr);
  canvas.height = Math.round(alto * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, ancho, alto);
  const px = (x: number) => margen.izq + (x - x0) * escala;
  const py = (y: number) => margen.arr + (y - y0) * escala; // y crece hacia abajo (hacia el fondo)

  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      ctx.fillStyle = colorDe(mapa.niveles[j * xs.length + i], mapa.maximo);
      ctx.fillRect(px(xs[i]) - (paso * escala) / 2, py(ys[j]) - (paso * escala) / 2, paso * escala + 0.5, paso * escala + 0.5);
    }
  }

  // Ejes: marcas cada 5 m, texto en tono secundario.
  ctx.fillStyle = "#9aa6b8";
  ctx.strokeStyle = "rgba(230,233,242,0.12)";
  ctx.font = "11px Inter, Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  for (let x = Math.ceil(x0 / 5) * 5; x <= x1; x += 5) {
    ctx.beginPath(); ctx.moveTo(px(x), margen.arr); ctx.lineTo(px(x), alto - margen.aba); ctx.stroke();
    ctx.fillText(`${x} m`, px(x), alto - 8);
  }
  ctx.textAlign = "right";
  for (let y = Math.ceil(y0 / 5) * 5; y <= y1; y += 5) {
    ctx.beginPath(); ctx.moveTo(margen.izq, py(y)); ctx.lineTo(ancho - margen.der, py(y)); ctx.stroke();
    ctx.fillText(`${y} m`, margen.izq - 4, py(y) + 4);
  }

  // Caja y su eje (si está dentro del dibujo).
  const cx = px(caja.x), cy = py(caja.y);
  ctx.strokeStyle = "#e6e9f2";
  ctx.fillStyle = "#e6e9f2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(caja.azimut) * 40, cy + Math.cos(caja.azimut) * 40);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 2 * Math.PI); ctx.fill();
  ctx.lineWidth = 1;

  // Guarda la transformación para el dato emergente.
  canvas.dataset.escala = String(escala);
  canvas.dataset.origenX = String(x0);
  canvas.dataset.origenY = String(y0);
  canvas.dataset.mallaX = String(xs[0] - paso / 2);
  canvas.dataset.mallaY = String(ys[0] - paso / 2);
  canvas.dataset.izq = String(margen.izq);
  canvas.dataset.arr = String(margen.arr);
  canvas.dataset.paso = String(paso);
}

function leyenda(c: Contexto, maximo: number): HTMLElement {
  const caja = c.el("div", undefined, "leyenda");
  caja.setAttribute("aria-label", "Leyenda del mapa");
  RAMPA.forEach((color, k) => {
    const item = c.el("span", undefined, "leyenda-item");
    const muestra = c.el("span", undefined, "muestra");
    muestra.style.background = color;
    item.append(muestra, c.el("span", `${c.fmt(maximo - ESCALON_DB * k, 0)} a ${c.fmt(maximo - ESCALON_DB * (k + 1), 0)} dB`));
    caja.append(item);
  });
  const resto = c.el("span", undefined, "leyenda-item");
  const muestra = c.el("span", undefined, "muestra");
  muestra.style.background = BAJO_RANGO;
  resto.append(muestra, c.el("span", `< ${c.fmt(maximo - ESCALON_DB * RAMPA.length, 0)} dB`));
  caja.append(resto);
  return caja;
}

export function iniciarMapa(c: Contexto): void {
  const canvas = document.getElementById("m-lienzo") as HTMLCanvasElement;
  const emergente = document.getElementById("m-emergente")!;

  const calcular = () => c.pintar("m-salida", () => {
    const tipo = (document.getElementById("m-polar") as HTMLSelectElement).value;
    const frecuencia = c.valor("m-f");
    const polar = tipo === "omni"
      ? polarOmnidireccional(frecuencia)
      : polarGaussiana(frecuencia, rad(c.valor("m-ah")), rad(c.valor("m-av")));
    const caja = {
      posicion: { x: c.valor("m-x"), y: c.valor("m-y"), z: c.valor("m-z") },
      orientacion: { azimut: rad(c.valor("m-az")), elevacion: rad(c.valor("m-el")) },
      nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const,
    };
    const mapa = mapaUnaCaja(caja, polar, {
      xMin: c.valor("m-xmin"), xMax: c.valor("m-xmax"), yMin: c.valor("m-ymin"), yMax: c.valor("m-ymax"),
      paso: c.valor("m-paso"), alturaOido: c.valor("m-oido"),
    });
    const tolerancia = c.valor("m-tol");
    if (!(tolerancia >= 0)) throw new ErrorDeEntrada("Tolerancia (dB)", "Tolerancia (dB): debe ser 0 o mayor.");
    const cobertura = porcentajeEnRango(mapa, mapa.maximo - tolerancia, mapa.maximo);
    ultimo = { mapa, caja: { x: caja.posicion.x, y: caja.posicion.y, azimut: caja.orientacion.azimut } };
    dibujar(canvas);
    canvas.setAttribute("aria-label",
      `Mapa de nivel relativo de una caja en planta. Máximo ${c.fmt(mapa.maximo, 1)} dB, mínimo ${c.fmt(mapa.minimo, 1)} dB. ` +
      `${c.fmt(cobertura.porcentaje, 1)} % del público dentro de ${c.fmt(tolerancia, 1)} dB del punto más fuerte.`);

    const resumen = c.el("div", undefined, "resultado");
    resumen.append(c.el("p", `${c.fmt(cobertura.porcentaje, 1)} % del público está a ${c.fmt(tolerancia, 1)} dB o menos del punto más fuerte`, "grande"));
    resumen.append(c.tabla(["Dato", "Valor"], [
      ["Nivel máximo en el público", `${c.fmt(mapa.maximo, 1)} dB (relativo a 0 dB a 1 m en el eje)`],
      ["Nivel mínimo en el público", `${c.fmt(mapa.minimo, 1)} dB`],
      ["Diferencia máximo − mínimo", `${c.fmt(mapa.maximo - mapa.minimo, 1)} dB`],
      ["Puntos de la malla", `${cobertura.validos} (${mapa.xs.length} × ${mapa.ys.length})`],
      ["Frecuencia", `${c.fmt(mapa.frecuencia, 0)} Hz`],
    ]));
    return [leyenda(c, mapa.maximo), resumen, c.bloqueProcedencia(mapa.procedencia)];
  });

  const calcularAncho = () => c.pintar("m-ancho-salida", () => {
    const w = anchoCobertura(c.valor("m-d"), rad(c.valor("m-theta")));
    return [c.el("p", `W = ${c.fmt(w, 2)} m`, "grande")];
  });

  for (const id of ["m-x", "m-y", "m-z", "m-az", "m-el", "m-polar", "m-f", "m-ah", "m-av",
    "m-xmin", "m-xmax", "m-ymin", "m-ymax", "m-paso", "m-oido", "m-tol"]) {
    document.getElementById(id)!.addEventListener("input", calcular);
  }
  for (const id of ["m-d", "m-theta"]) document.getElementById(id)!.addEventListener("input", calcularAncho);
  window.addEventListener("resize", () => dibujar(canvas));

  canvas.addEventListener("pointermove", evento => {
    if (!ultimo) return;
    const d = canvas.dataset;
    const escala = Number(d.escala), paso = Number(d.paso);
    const rect = canvas.getBoundingClientRect();
    const x = Number(d.origenX) + (evento.clientX - rect.left - Number(d.izq)) / escala;
    const y = Number(d.origenY) + (evento.clientY - rect.top - Number(d.arr)) / escala;
    const { xs, ys, niveles } = ultimo.mapa;
    const i = Math.floor((x - Number(d.mallaX)) / paso), j = Math.floor((y - Number(d.mallaY)) / paso);
    if (i < 0 || j < 0 || i >= xs.length || j >= ys.length) { emergente.hidden = true; return; }
    const nivel = niveles[j * xs.length + i];
    emergente.textContent = `x ${c.fmt(xs[i], 2)} m · y ${c.fmt(ys[j], 2)} m · ` +
      (Number.isFinite(nivel) ? `${c.fmt(nivel, 1)} dB` : "sin dato");
    emergente.hidden = false;
    emergente.style.left = `${Math.min(evento.clientX - rect.left + 12, rect.width - 200)}px`;
    emergente.style.top = `${evento.clientY - rect.top + 12}px`;
  });
  canvas.addEventListener("pointerleave", () => { emergente.hidden = true; });

  calcular();
  calcularAncho();
}
