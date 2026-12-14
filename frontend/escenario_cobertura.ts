import type { Escenario } from "../compartido/core/escenario.ts";
import { mapaLocal } from "../compartido/core/escenario_mapa.ts";
import { colorDeNivel, escalonesLeyenda } from "../compartido/core/visor3d_geometria.ts";

type Mapa = ReturnType<typeof mapaLocal>;
const seccion = document.getElementById("e-mapa")!;
const salida = document.getElementById("e-cobertura")!;
const variante = document.getElementById("e-variante") as HTMLSelectElement;
const frecuencia = document.getElementById("e-hz") as HTMLInputElement;
const modo = document.getElementById("e-modo") as HTMLSelectElement;
const espectro = document.getElementById("e-espectro") as HTMLSelectElement;
const boton = document.getElementById("e-calcular") as HTMLButtonElement;
let solicitud: AbortController | undefined;

function limpiar() {
  solicitud?.abort();
  solicitud = undefined;
  boton.disabled = false;
  salida.replaceChildren();
}
for (const control of [frecuencia, variante, modo, espectro]) control.addEventListener("input", limpiar);

export function prepararCobertura(e: Escenario) {
  limpiar();
  const a = e.analisis;
  seccion.hidden = true;
  if (a.tipo === "retardo" || !a.espectro || !a.zonaAudienciaId) return;
  seccion.hidden = false;
  variante.replaceChildren(new Option(e.variantes.A.nombre, "A"));
  if (e.variantes.B) variante.add(new Option(e.variantes.B.nombre, "B"));
  frecuencia.valueAsNumber = a.espectro.tipo === "banda" ? a.espectro.banda.centro : a.espectro.frecuencia;
  espectro.value = a.espectro.tipo === "banda" ? a.espectro.excitacion : "frecuencia";
  modo.value = a.modoSuma!;
  boton.onclick = () => calcular(e);
}

async function obtener(e: Escenario, cual: "A" | "B", signal: AbortSignal) {
  if (["127.0.0.1", "localhost"].includes(location.hostname)) {
    const respuesta = await fetch("/api/v1/mapas?variante=" + cual, {
      method: "POST", body: JSON.stringify(e), headers: { "Content-Type": "application/json" },
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), redirect: "error",
    }).catch(() => undefined);
    signal.throwIfAborted();
    if (respuesta?.ok) return { mapa: await respuesta.json() as Mapa, origen: "servidor Python" };
    if (respuesta && ![404, 405, 413, 501, 503].includes(respuesta.status)) {
      throw new Error((await respuesta.json()).errores.join(" "));
    }
  }
  return { mapa: mapaLocal(e, cual), origen: "navegador" };
}

async function calcular(original: Escenario) {
  limpiar();
  if (!frecuencia.reportValidity() || !frecuencia.value) return;
  const e = structuredClone(original);
  const centro = frecuencia.valueAsNumber;
  const previo = original.analisis.espectro;
  const banda = previo?.tipo === "banda" && previo.banda.centro === centro ? previo.banda :
    { centro, inferior: centro / 10 ** 0.05, superior: centro * 10 ** 0.05 };
  e.analisis.espectro = espectro.value === "frecuencia" ? { tipo: "frecuencia", frecuencia: centro } :
    { tipo: "banda", banda, excitacion: espectro.value === "rosa" ? "rosa" : "blanca" };
  e.analisis.modoSuma = modo.value as "coherente" | "incoherente";
  const controlador = new AbortController();
  solicitud = controlador;
  boton.disabled = true;
  salida.textContent = "Calculando cobertura…";
  try {
    const { mapa, origen } = await obtener(e, variante.value as "A" | "B", controlador.signal);
    if (!controlador.signal.aborted) dibujar(mapa, origen);
  } catch (error) {
    if (!controlador.signal.aborted) salida.textContent = (error as Error).message;
  } finally {
    if (solicitud === controlador) boton.disabled = false;
  }
}

function dibujar(mapa: Mapa, origen: string) {
  const { xs, ys, niveles } = mapa;
  const validos = niveles.filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (!validos.length) {
    salida.textContent = "Sin niveles finitos. Nulos totales: " + niveles.filter(n => n === "nulo").length +
      ". Puntos sin dato: " + niveles.filter(n => n === null).length + ".";
    return;
  }
  const maximo = Math.max(...validos);
  const unidad = mapa.escala === "calibrada" ? "dB SPL" : "dB relativos";
  const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  const resumen = document.createElement("p");
  const rango = mapa.espectro?.tipo === "banda"
    ? fmt(mapa.espectro.banda.inferior) + "–" + fmt(mapa.espectro.banda.superior) + " Hz · ruido " +
      (mapa.espectro.excitacion === "rosa" ? "rosa" : "blanco")
    : fmt(mapa.frecuencia) + " Hz";
  resumen.textContent = [origen, rango, mapa.modo, niveles.length + " puntos",
    fmt(Math.min(...validos)) + " a " + fmt(maximo) + " " + unidad].join(" · ");
  const lienzo = document.createElement("canvas");
  lienzo.width = xs.length;
  lienzo.height = ys.length;
  lienzo.style.cssText = "display:block;width:min(100%,520px);height:auto;image-rendering:pixelated";
  const contexto = lienzo.getContext("2d")!;
  niveles.forEach((n, i) => {
    contexto.fillStyle = n === null ? "#a6acb6" : n === "nulo" ? "#000" : colorDeNivel(n, maximo);
    contexto.fillRect(i % xs.length, Math.floor(i / xs.length), 1, 1);
  });
  const ejes = document.createElement("p");
  ejes.textContent = "X de " + fmt(xs[0]) + " a " + fmt(xs.at(-1)!) + " m · Y de " +
    fmt(ys[0]) + " a " + fmt(ys.at(-1)!) + " m · Gris claro sin dato · Negro nulo total";
  lienzo.setAttribute("aria-label", resumen.textContent + ". " + ejes.textContent);
  const leyenda = document.createElement("div");
  for (const tramo of escalonesLeyenda(maximo)) {
    const texto = document.createElement("span");
    texto.style.cssText = "display:inline-block;margin:4px 8px 4px 0;font-size:13px;border-top:8px solid " + tramo.color;
    texto.textContent = Number.isFinite(tramo.desde) ? "≥ " + fmt(tramo.desde) : "< " + fmt(tramo.hasta);
    leyenda.append(texto);
  }
  salida.replaceChildren(resumen, lienzo, ejes, leyenda);
}
