// Modo Simple: la misma página y el mismo plano, mostrando solo lo que termina en la hoja impresa.
// Esconder lo demás es cosa de stage-plot.css (body.modo-simple); cambiar de modo no toca el plano.

import { conjuntoPorId, conjuntos, conMicrofonos, crearConjunto } from "./stage-plot-conjuntos.ts";
import { elementoNuevo, tipos, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

const CLAVE_MODO = "msound:stage-plot:modo";
const OPCIONES: [grupo: string, opciones: [texto: string, clave: string][]][] = [
  ["Instrumentos", [
    ["Voz", "cantante"], ["Acordeón", "acordeonero"], ["Caja vallenata", "solo:cajaVallenata"], ["Guacharaca", "solo:guacharaca"], ["Batería", "baterista"],
    ["Bajo", "bajista"], ["Guitarra", "guitarrista"], ["Teclado", "tecladista"], ["Saxofón", "saxofonista"],
    ["Piano", "pianista"], ["Contrabajo", "contrabajista"],
  ]],
  // Cada botón agrega un solo músico; los «solo:» llegan con su micrófono o DI.
  ["Más instrumentos", [
    ["Trompeta", "solo:trompeta"], ["Trombón", "solo:trombon"], ["Bombardino", "solo:bombardino"], ["Banjo", "solo:banjo"], ["Flauta", "solo:flauta"], ["Clarinete", "solo:clarinete"],
    ["Violín", "solo:violin"], ["Viola", "solo:viola"], ["Violonchelo", "solo:violonchelo"], ["Guitarra clásica", "solo:guitarraClasica"], ["Congas", "solo:congas"],
    ["Timbales", "solo:timbales"], ["Bongó", "solo:bongo"], ["Cajón", "solo:cajon"], ["Tambor alegre", "solo:tamborAlegre"],
    ["Batería electrónica", "solo:bateriaMalla"], ["Multipad", "solo:pad"],
  ]],
  ["Equipos", [["Monitor", "monitor"], ["Corriente", "energia"], ["PA", "pa"]]],
];

export interface PuentePlano {
  plano(): Plano;
  seleccionado(): Elemento | undefined;
  elegir(id: string): void;
  quitar(ids: string[]): void;
  /** Sitio de la tarima que queda bajo el puntero. */
  puntoEnPlano(clientX: number, clientY: number): { x: number; y: number };
  insertar(elementos: Elemento[]): void;
  guardar(): void;
  repintar(): void;
}

const nodo = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const enModoSimple = () => document.body.classList.contains("modo-simple");

export function iniciarModoSimple(puente: PuentePlano) {
  const fecha = nodo<HTMLInputElement>("simple-fecha"), contacto = nodo<HTMLInputElement>("simple-contacto");

  function refrescar() {
    const plano = puente.plano();
    if (document.activeElement !== fecha) fecha.value = plano.hoja?.fecha ?? "";
    if (document.activeElement !== contacto) contacto.value = plano.hoja?.contacto ?? "";
    const elemento = puente.seleccionado();
    const mezclas = (plano.salidas ?? []).flatMap((s, i) => {
      const cuna = plano.elementos.find(e => e.id === s.elementoId);
      return cuna && elemento && (cuna.id === elemento.id || (elemento.grupo && cuna.grupo === elemento.grupo)) ? [`M${i + 1} ${s.nombre}`] : [];
    });
    nodo("simple-monitor").textContent = elemento ? `Monitor: ${mezclas.join(", ") || "sin monitor"}` : "";
    const musico = musicoElegido();
    acciones.hidden = !musico;
    // Con un músico elegido, «Quitar músico» reemplaza al botón que quita una sola pieza.
    document.body.classList.toggle("con-musico-elegido", !!musico);
    if (musico) botonMonitor.textContent = musico.monitores.length ? "Quitar monitor" : "Ponerle monitor";
  }

  /** El músico del elemento elegido: todas las piezas de su grupo y el conjunto del que salió. */
  function musicoElegido() {
    const elegido = puente.seleccionado();
    if (!elegido?.grupo) return undefined;
    const nombre = elegido.grupo.replace(/ \d+$/, "");
    const claves = OPCIONES.flatMap(([, opciones]) => opciones).map(([, clave]) => clave);
    const solo = claves.find(clave => clave.startsWith("solo:") && tipos[tipoSolo(clave)].nombre === nombre);
    const conjunto = claves.map(clave => conjuntoPorId(clave)).find(c => c?.nombre === nombre)
      ?? (solo ? { id: solo, piezas: [{ tipo: tipoSolo(solo), dx: 0, dy: 0 }] as NonNullable<ReturnType<typeof conjuntoPorId>>["piezas"] } : undefined);
    if (!conjunto) return undefined;
    const piezas = puente.plano().elementos.filter(e => e.grupo === elegido.grupo);
    return { conjunto, piezas, monitores: piezas.filter(e => e.tipo === "monitor") };
  }

  const boton = (texto: string, accion: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.addEventListener("click", accion);
    return b;
  };

  const botonMonitor = boton("Ponerle monitor", () => {
    const musico = musicoElegido();
    if (!musico) return;
    const [primero] = musico.piezas.filter(e => e.tipo !== "monitor");
    if (musico.monitores.length) {
      puente.quitar(musico.monitores.map(e => e.id));
    } else {
      const plano = puente.plano();
      const base = musico.conjunto.piezas[0], cuna = musico.conjunto.piezas.find(p => p.tipo === "monitor");
      const dentro = (v: number, max: number) => Math.min(max - .3, Math.max(.3, v));
      const monitor = elementoNuevo("monitor", dentro(primero.x + (cuna ? cuna.dx - base.dx : 0), plano.ancho), dentro(primero.y + (cuna ? cuna.dy - base.dy : -.75), plano.fondo));
      monitor.giro = cuna?.giro ?? 0;
      if (cuna?.etiqueta) monitor.etiqueta = cuna.etiqueta;
      monitor.grupo = primero.grupo;
      puente.insertar([monitor]);
      darMezclas([monitor]);
      puente.guardar();
    }
    puente.elegir(primero.id);
  });

  const acciones = document.createElement("div");
  acciones.className = "plot-acciones solo-simple";
  acciones.append(botonMonitor, boton("Poner otro al lado", () => {
    const musico = musicoElegido();
    if (!musico) return;
    const { x, y } = musico.piezas[0], { ancho } = puente.plano();
    agregar(musico.conjunto.id, { x: x + 1.2 < ancho - .5 ? x + 1.2 : x - 1.2, y });
  }), boton("Quitar músico", () => {
    const musico = musicoElegido();
    if (musico) puente.quitar(musico.piezas.map(e => e.id));
  }));
  nodo("simple-monitor").after(acciones);

  /** Cada cuña nueva queda con su mezcla, sin configurar nada. */
  function darMezclas(nuevos: Elemento[]) {
    const plano = puente.plano();
    for (const cuna of nuevos) {
      if (cuna.tipo !== "monitor" || !plano.elementos.includes(cuna)) continue;
      const salidas = plano.salidas ??= [];
      const nombre = cuna.etiqueta.replace(/^Monitor\s*/i, "") || "Mezcla";
      salidas.push({ id: crypto.randomUUID(), nombre: nombre[0].toUpperCase() + nombre.slice(1), tipo: "cuna", destino: "", elementoId: cuna.id, notas: "" });
    }
  }

  /** El sitio más despejado de la tarima, para que lo nuevo no caiga encima de lo que ya está. */
  function sitioLibre(plano: Plano) {
    const partes = [.5, .2, .8, .35, .65];
    const holgura = (x: number, y: number) => Math.min(Infinity, ...plano.elementos.map(e => Math.hypot(e.x - x, e.y - y)));
    return partes.flatMap(fx => partes.map(fy => ({ x: +(fx * plano.ancho).toFixed(2), y: +(fy * plano.fondo).toFixed(2) })))
      .reduce((mejor, p) => holgura(p.x, p.y) > holgura(mejor.x, mejor.y) ? p : mejor);
  }

  const tipoSolo = (clave: string) => clave.slice("solo:".length) as Tipo;

  function crearSolo(tipo: Tipo, plano: Plano, x: number, y: number) {
    const instrumento = elementoNuevo(tipo, x, y);
    // La misma persona y ropa que tiene ese músico en los conjuntos, para que no salgan todos iguales.
    const molde = conjuntos.flatMap(c => c.piezas).find(p => p.tipo === tipo && p.persona && p.ropa);
    instrumento.musico = molde
      ? { visible: true, apariencia: { ...molde.persona, camisa: molde.ropa![0], pantalon: molde.ropa![1] } }
      : { visible: true };
    return conMicrofonos([instrumento], plano);
  }

  function agregar(clave: string, sitio?: { x: number; y: number }) {
    const plano = puente.plano(), { x, y } = sitio ?? sitioLibre(plano);
    const conjunto = conjuntoPorId(clave);
    // El PA va por pares, a los dos lados del frente; lo demás, en el sitio libre.
    // El músico llega sin monitor: se le pone desde su ficha si lo necesita.
    const nuevos = conjunto ? crearConjunto(conjunto, plano, x, y).filter(e => e.tipo !== "monitor")
      : clave.startsWith("solo:") ? crearSolo(tipoSolo(clave), plano, x, y)
      : clave === "pa" ? [.5, plano.ancho - .5].map(lado => elementoNuevo("pa", lado, .5))
      : [elementoNuevo(clave as "monitor" | "energia", x, y)];
    puente.insertar(nuevos);
    darMezclas(nuevos);
    puente.guardar();
    // Queda elegido el músico, que es quien lleva el canal, y no su cuña.
    const principal = nuevos.find(e => e.tipo !== "alfombra") ?? nuevos[0];
    if (plano.elementos.includes(principal)) puente.elegir(principal.id);
  }

  // Cada instrumento se toca (cae en un sitio libre) o se arrastra hasta donde va.
  const TIPO = "application/x-msound-equipo";
  const ayuda = document.createElement("p");
  ayuda.className = "sub";
  ayuda.textContent = "Toque uno o arrástrelo al escenario.";
  nodo("simple-equipos").append(ayuda, ...OPCIONES.map(([grupo, opciones]) => {
    const titulo = document.createElement("summary");
    titulo.textContent = grupo;
    const botones = document.createElement("div");
    botones.append(...opciones.map(([texto, clave]) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = `+ ${texto}`;
      boton.draggable = true;
      boton.addEventListener("click", () => agregar(clave));
      boton.addEventListener("dragstart", e => { e.dataTransfer!.setData(TIPO, clave); e.dataTransfer!.effectAllowed = "copy"; });
      return boton;
    }));
    // Cerrado hasta que se presiona el título.
    const bloque = document.createElement("details");
    bloque.append(titulo, botones);
    return bloque;
  }));
  const lienzo = nodo("lienzo-plano");
  // Guía mientras se arrastra: una cruz y los metros del sitio donde va a caer.
  const guia = document.createElement("div");
  guia.className = "simple-guia solo-simple";
  guia.hidden = true;
  const medida = document.createElement("span");
  guia.append(medida);
  document.body.append(guia);
  const ocultarGuia = () => { guia.hidden = true; lienzo.classList.remove("recibiendo"); };
  document.addEventListener("dragend", ocultarGuia);
  lienzo.addEventListener("dragover", e => {
    if (!e.dataTransfer?.types.includes(TIPO)) return;
    e.preventDefault();
    lienzo.classList.add("recibiendo");
    const caja = lienzo.getBoundingClientRect(), { x, y } = puente.puntoEnPlano(e.clientX, e.clientY);
    Object.assign(guia.style, { left: `${caja.left}px`, top: `${caja.top}px`, width: `${caja.width}px`, height: `${caja.height}px` });
    guia.style.setProperty("--x", `${e.clientX - caja.left}px`);
    guia.style.setProperty("--y", `${e.clientY - caja.top}px`);
    const metros = (v: number) => v.toLocaleString("es-CO", { maximumFractionDigits: 1 });
    medida.textContent = `${metros(x)} m desde la izquierda · ${metros(y)} m del frente`;
    guia.hidden = false;
  });
  lienzo.addEventListener("dragleave", ocultarGuia);
  lienzo.addEventListener("drop", e => {
    ocultarGuia();
    const clave = e.dataTransfer?.getData(TIPO);
    if (!clave) return;
    e.preventDefault();
    agregar(clave, puente.puntoEnPlano(e.clientX, e.clientY));
  });

  for (const [campo, clave] of [[fecha, "fecha"], [contacto, "contacto"]] as const) campo.addEventListener("change", () => {
    const hoja = puente.plano().hoja ??= {};
    const valor = campo.value.trim();
    if (valor) hoja[clave] = valor; else delete hoja[clave];
    puente.guardar();
  });

  function ponerModo(simple: boolean) {
    document.body.classList.toggle("modo-simple", simple);
    nodo("modo-simple").setAttribute("aria-pressed", String(simple));
    nodo("modo-avanzado").setAttribute("aria-pressed", String(!simple));
    if (simple) {
      // En celular los ajustes vienen plegados; en Simple son pocos y van a la vista.
      nodo("ajustes-plano").classList.add("abierto");
      if (nodo("lienzo-plano").hidden) nodo("vista-planta").click();
    }
    refrescar();
    puente.repintar();
  }
  for (const [id, simple] of [["modo-simple", true], ["modo-avanzado", false]] as const) nodo(id).addEventListener("click", () => {
    try { localStorage.setItem(CLAVE_MODO, simple ? "simple" : "avanzado"); } catch { /* Sin almacenamiento, el modo dura lo que la página. */ }
    ponerModo(simple);
  });

  // El mismo botón arriba y al final de la secuencia.
  for (const id of ["simple-pdf", "simple-pdf-final"]) nodo(id).addEventListener("click", () => {
    const modo = nodo<HTMLSelectElement>("modo-exportar");
    modo.value = "vista";
    modo.dispatchEvent(new Event("change"));
    nodo("imprimir-plano").click();
  });

  let guardado = "";
  try { guardado = localStorage.getItem(CLAVE_MODO) ?? ""; } catch { /* Sin almacenamiento, abre en Simple. */ }
  ponerModo(guardado !== "avanzado");
  return { refrescar };
}
