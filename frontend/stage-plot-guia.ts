import { rectangulosPasarelas } from "./stage-plot-tarima.ts";
import { nombreRiderEnIngles } from "./stage-plot-backline.ts";
import { inventarioDelRider } from "./stage-plot-rider.ts";
import { cotaValida, type CotaPlanta } from "./stage-plot-cotas.ts";
import { filasDePatch } from "./stage-plot-cableado.ts";
import { altoColgado, puedeColgar, soporteDe } from "./stage-plot-colgado.ts";
import { equiposSinConsumo } from "./stage-plot-energia.ts";
import { laminaElevaciones, parejaDePA, sobreElPiso } from "./stage-plot-elevacion.ts";
import { distribuirHoja, referenciasHoja } from "./stage-plot-hoja.ts";
import { doc, etiquetaDocumento, idiomaActual, traducirNombre } from "./stage-plot-idioma.ts";
import { laminasPlanta } from "./stage-plot-lamina.ts";
import { conNumerosDelDocumento, conUnidad } from "./stage-plot-lienzo.ts";
import { repartoDeCajas } from "./stage-plot-line-array.ts";
import { esCubierta, inventarioPlano, leerPlano, listaCanales, NOMBRE_MODULO_LED, tipos, type Elemento, type GrupoEquipo, type Plano } from "./stage-plot-modelo.ts";
import { repartoDeModulos } from "./stage-plot-modulos.ts";
import { identificarOpcion, type Opcion } from "./stage-plot-presentacion.ts";
import { paresEncimados, revisarPlano } from "./stage-plot-revision.ts";
import type { Version } from "./stage-plot-versiones.ts";

const t = (es: string, en: string) => idiomaActual() === "en" ? en : es;
const numero = (valor: number) => new Intl.NumberFormat(idiomaActual() === "en" ? "en" : "es-CO", { maximumFractionDigits: 2 }).format(valor);

export type GrupoCargue = GrupoEquipo | "canales" | "cables" | "respaldo";
export interface FilaCargue { grupo: GrupoCargue; cantidad: number; nombre: string; detalle: string; referencias: string }

const nombresGrupo = (): Record<GrupoCargue, string> => ({
  backline: traducirNombre("Instrumentos"), microfonia: traducirNombre("Micrófonos"), iluminacion: traducirNombre("Iluminación"), efectos: traducirNombre("Efectos especiales"),
  audio: traducirNombre("Audio y monitoreo"), montaje: traducirNombre("Montaje y video"),
  canales: t("Micrófonos y cajas directas de la lista de canales", "Microphones and DIs from the input list"),
  cables: t("Cables de señal del patch", "Signal cables from the patch"), respaldo: t("Respaldo que pide el rider", "Spares required by the rider"),
});

function porMedida(elementos: readonly Elemento[], medida: (e: Elemento) => string): string {
  const cuenta = new Map<string, number>();
  for (const e of elementos) cuenta.set(medida(e), (cuenta.get(medida(e)) ?? 0) + 1);
  return [...cuenta].map(([texto, n]) => `${n} ${t("de", "×")} ${texto}`).join(" · ");
}

function detalleDe({ tipo, elementos, arreglos, pantallas }: ReturnType<typeof inventarioPlano>[number]["modelos"][number]): string {
  if (arreglos.length) return repartoDeCajas(arreglos, idiomaActual());
  if (pantallas.length) return repartoDeModulos(pantallas, idiomaActual());
  if (tipo === "truss") return porMedida(elementos, e => conUnidad(Math.max(e.ancho, e.fondo, e.alto)));
  if (tipo === "tarima" || tipo === "alfombra" || tipo === "pistaBaile" || esCubierta(tipo) || tipo === "rampa" || tipo === "vallaPublico" || tipo === "vallaPeatonal") return porMedida(elementos, e => `${conUnidad(e.ancho)} × ${conUnidad(e.fondo)}`);
  if (tipo === "led") return porMedida(elementos, e => `${conUnidad(e.ancho)} × ${conUnidad(e.alto)}`);
  const modelo = elementos[0].modeloComercial, nombres = [...new Set(elementos.map(e => e.etiqueta.trim()).filter(n => n && n !== modelo && n !== tipos[tipo].nombre))];
  return nombres.join(" · ");
}

/** Todo lo que sube al camión según el plano completo, aunque haya capas ocultas. No agrega nada que el plano no diga. */
export function listaDeCargue(plano: Plano): FilaCargue[] {
  return conNumerosDelDocumento(() => listaDeCargueSinFormato(plano));
}
function listaDeCargueSinFormato(plano: Plano): FilaCargue[] {
  const letras = new Map(referenciasHoja(plano, plano).map(({ equipo, letra }) => [equipo.id, letra]));
  const filas: FilaCargue[] = inventarioPlano(plano).flatMap(({ grupo, modelos }) => modelos.map(modelo => ({
    grupo, cantidad: modelo.unidades, nombre: modelo.nombre === NOMBRE_MODULO_LED ? t(NOMBRE_MODULO_LED, "LED screen module") : traducirNombre(modelo.nombre),
    detalle: detalleDe(modelo), referencias: modelo.elementos.map(e => letras.get(e.id)).join(", "),
  })));
  const soportes = plano.elementos.filter(e => e.alturaSoporte);
  if (soportes.length) filas.push({ grupo: "audio", cantidad: soportes.length, nombre: t("Paral para caja", "Speaker stand"),
    detalle: porMedida(soportes, e => conUnidad(e.alturaSoporte!)), referencias: soportes.map(e => letras.get(e.id)).join(", ") });
  const deCanales = new Map<string, { nombre: string; canales: number[] }>();
  for (const { elemento, entrada } of listaCanales(plano)) {
    const nombre = entrada.microfono?.trim();
    if (!nombre || tipos[elemento.tipo].grupo === "microfonia") continue;
    const clave = nombre.toLocaleLowerCase("es"), fila = deCanales.get(clave) ?? { nombre, canales: [] };
    fila.canales.push(entrada.canal);
    deCanales.set(clave, fila);
  }
  for (const { nombre, canales } of deCanales.values()) filas.push({ grupo: "canales", cantidad: canales.length, nombre, detalle: `CH ${canales.join(", ")}`, referencias: "" });
  const cables = new Map<number, number[]>();
  for (const { entrada, metros } of filasDePatch(plano)) {
    const largo = Math.ceil(metros - 1e-6);
    cables.set(largo, [...(cables.get(largo) ?? []), entrada.canal]);
  }
  for (const [largo, canales] of [...cables].sort(([a], [b]) => a - b)) filas.push({ grupo: "cables", cantidad: canales.length,
    nombre: t(`Cable de ${largo} m o más`, `Cable, ${largo} m or longer`), detalle: `CH ${canales.sort((a, b) => a - b).join(", ")}`, referencias: "" });
  for (const { nombre, reserva } of inventarioDelRider(plano)?.equipos ?? []) if (reserva)
    filas.push({ grupo: "respaldo", cantidad: reserva, nombre: t(nombre, nombreRiderEnIngles(nombre) ?? traducirNombre(nombre)), detalle: "", referencias: "" });
  return filas;
}

export interface CambioCargue { nombre: string; antes: number; ahora: number }
/** Diferencias de cantidad entre dos listas de cargue. */
export function cambiosDeCargue(antes: readonly FilaCargue[], ahora: readonly FilaCargue[]): CambioCargue[] {
  const sumar = (filas: readonly FilaCargue[]) => {
    const suma = new Map<string, CambioCargue & { cantidad: number }>();
    for (const f of filas) {
      const clave = `${f.grupo}|${f.nombre}`, previo = suma.get(clave);
      if (previo) previo.cantidad += f.cantidad; else suma.set(clave, { nombre: f.nombre, antes: 0, ahora: 0, cantidad: f.cantidad });
    }
    return suma;
  };
  const a = sumar(antes), b = sumar(ahora);
  return [...new Set([...b.keys(), ...a.keys()])].map(clave => ({ nombre: (b.get(clave) ?? a.get(clave))!.nombre, antes: a.get(clave)?.cantidad ?? 0, ahora: b.get(clave)?.cantidad ?? 0 }))
    .filter(c => c.antes !== c.ahora);
}

export type TemaPendiente = "montaje" | "equipos" | "energia" | "canales" | "documento";
export interface Pendiente { tema: TemaPendiente; texto: string }
const sinModeloImporta = (e: Elemento) => !e.modeloComercial && (["pa", "lineArray", "sub", "monitor", "inEar", "led", "caja", "di"].includes(e.tipo) || tipos[e.tipo].grupo === "iluminacion");

/** Lo que falta confirmar. Solo señala datos ausentes o avisos del plano; no los completa. */
export function pendientesDeGuia(plano: Plano): Pendiente[] {
  const lista: Pendiente[] = [], nombre = (e: Elemento) => etiquetaDocumento(e);
  const agrega = (tema: TemaPendiente, texto: string) => lista.push({ tema, texto });
  const nombrar = (elementos: readonly Elemento[]) => {
    const cuenta = new Map<string, number>();
    for (const e of elementos) cuenta.set(nombre(e), (cuenta.get(nombre(e)) ?? 0) + 1);
    return [...cuenta].map(([n, veces]) => veces > 1 ? `${n} ×${veces}` : n).join(", ");
  };
  const avisos = revisarPlano(plano).filter(h => h.gravedad !== "baja" && h.control !== "microfono-sin-canal");
  if (idiomaActual() === "en") { if (avisos.length) agrega("montaje", `${avisos.length} layout warning(s) to review in M-Sound.`); }
  else for (const aviso of avisos) agrega("montaje", aviso.mensaje);
  const colgados = plano.elementos.filter(e => e.tipo === "truss" || e.colgadoDe || e.arreglo?.montaje === "volado");
  if (colgados.length) agrega("montaje", t("Estructuras y equipos colgados: cargas, puntos de colgado, anclaje y lastre, con la persona responsable del rigging y los manuales.",
    "Structures and flown equipment: loads, pick points, anchoring and ballast, with the responsible rigger and the manuals."));
  // En el aire, sin colgar de una estructura ni descansar sobre otro equipo: el plano no dice qué lo sostiene.
  const sinApoyo = plano.elementos.filter(e => puedeColgar(e) && e.z > 0.05 && !soporteDe(plano, e) && !plano.elementos.some(o => o !== e
    && Math.abs(o.z + o.alto - e.z) <= 0.05 && Math.hypot(o.x - e.x, o.y - e.y) <= Math.max(o.ancho, o.fondo) / 2));
  if (sinApoyo.length) agrega("montaje", `${t("Qué sostiene a estos equipos, que en el plano no cuelgan de nada", "What holds these items, not attached to anything on the plot")}: ${nombrar(sinApoyo)}.`);
  const sinModelo = plano.elementos.filter(sinModeloImporta);
  if (sinModelo.length) agrega("equipos", `${t("Marca y modelo", "Make and model")}: ${nombrar(sinModelo)}.`);
  const truss = plano.elementos.filter(e => e.tipo === "truss");
  if (truss.length) agrega("equipos", t("Truss: marca y modelo, tramos comerciales, conectores, bases y pasadores que arman cada largo.", "Truss: make and model, stock sections, connectors, bases and pins that make up each length."));
  const libres = plano.elementos.filter(e => e.tipo === "led" && !e.pantalla);
  if (libres.length) agrega("equipos", `${t("Módulos que forman la pantalla", "Modules that make up the screen")}: ${nombrar(libres)}.`);
  for (const { nombre: pedido, rider, colocados } of inventarioDelRider(plano)?.equipos ?? []) if (colocados < rider)
    agrega("equipos", `Rider: ${t(pedido, nombreRiderEnIngles(pedido) ?? traducirNombre(pedido))}, ${colocados} ${t("de", "of")} ${rider} ${t("en el plano", "on the plot")}.`);
  const sinConsumo = equiposSinConsumo(plano);
  if (sinConsumo.length) agrega("energia", `${t("Consumo sin anotar", "Load not entered")}: ${nombrar(sinConsumo)}.`);
  const sinCircuito = plano.elementos.filter(e => e.vatios && !e.circuito);
  if (sinCircuito.length) agrega("energia", `${t("Circuito sin asignar", "No circuit assigned")}: ${nombrar(sinCircuito)}.`);
  const canales = listaCanales(plano), ch = (filas: typeof canales) => `CH ${filas.map(f => f.entrada.canal).join(", ")}`;
  const sinCanal = plano.elementos.filter(e => tipos[e.tipo].grupo === "microfonia" && !e.entradas.length);
  if (sinCanal.length) agrega("canales", `${t("Micrófonos sin canal", "Microphones without a channel")}: ${nombrar(sinCanal)}.`);
  const sinSenal = canales.filter(({ entrada }) => !entrada.senal.trim());
  if (sinSenal.length) agrega("canales", `${t("Canales sin nombre de señal", "Channels without a source name")}: ${ch(sinSenal)}.`);
  const sinMicro = canales.filter(({ elemento, entrada }) => !entrada.microfono?.trim() && tipos[elemento.tipo].grupo !== "microfonia" && elemento.tipo !== "di");
  if (sinMicro.length) agrega("canales", `${t("Micrófono o caja directa por definir", "Microphone or DI to be defined")}: ${ch(sinMicro)}.`);
  if (plano.elementos.some(e => e.tipo === "caja")) {
    const sinPatch = canales.filter(({ entrada }) => !entrada.patch);
    if (sinPatch.length) agrega("canales", `${t("Canales sin puerto en la caja de escenario", "Channels without a stage box port")}: ${ch(sinPatch)}.`);
  } else if (canales.length) agrega("canales", t("Caja de escenario y puertos: el plano no tiene ninguna.", "Stage box and ports: none on the plot."));
  const sinDestino = (plano.salidas ?? []).filter(s => !s.elementoId && !s.destino.trim());
  if (sinDestino.length) agrega("canales", `${t("Mezclas sin equipo ni destino", "Mixes without a device or destination")}: ${sinDestino.map(s => s.nombre).join(", ")}.`);
  const faltan = [!plano.nombre.trim() && t("nombre del montaje", "production name"), !plano.hoja?.fecha && t("fecha del evento", "event date"), !plano.hoja?.contacto && t("contacto", "contact")].filter(Boolean);
  if (faltan.length) agrega("documento", `${t("Datos de la hoja", "Sheet details")}: ${faltan.join(", ")}.`);
  return lista;
}

/** Medidas que se dibujan solas en la planta: tarima, distancia del centro a cada PA y largo de los truss. Se suman a las tuyas. */
export function cotasDeMontaje(plano: Plano): CotaPlanta[] {
  const cotas: CotaPlanta[] = [{ a: [0, 0], b: [plano.ancho, 0] }, { a: [0, 0], b: [0, plano.fondo] }];
  // De cada pieza del frente, su largo y su ancho; si va suelta, también lo que se separa de la tarima.
  for (const [i, { x0, x1, y0, y1 }] of rectangulosPasarelas(plano).entries()) {
    // El ancho va donde la pieza lo tiene de verdad, lejos del rótulo del frente.
    const medio = ["recta", "redonda"].includes(plano.pasarelas![i].forma) ? (y0 + y1) / 2 : y1;
    cotas.push({ a: [x1, y0], b: [x1, y1] }, { a: [x0, medio], b: [x1, medio] }, ...(y1 < 0 ? [{ a: [x0, y1], b: [x0, 0] } satisfies CotaPlanta] : []));
  }
  const pa = parejaDePA(plano);
  // Del centro a cada lado: así se marca en el piso, y el rótulo no tapa el ancho de la tarima.
  if (pa) for (const { x, y } of pa) cotas.push({ a: [plano.ancho / 2, y], b: [x, y] });
  for (const e of plano.elementos) if (e.tipo === "truss" && e.ancho > Math.max(1, e.alto)) {
    const a = e.giro * Math.PI / 180, dx = Math.cos(a) * e.ancho / 2, dy = Math.sin(a) * e.ancho / 2;
    cotas.push({ a: [e.x - dx, e.y - dy], b: [e.x + dx, e.y + dy] });
  }
  return [...plano.cotas ?? [], ...cotas].filter(cota => cotaValida(cota, plano));
}

const mismo = (a: Plano, b: Plano) => JSON.stringify(a) === JSON.stringify(b);
/** El plano que se edita toma la identidad de una versión solo si es idéntico a ella. */
export function reconocerVersion(plano: Plano, versiones: readonly Version[]): Opcion {
  const actual = leerPlano(JSON.stringify(plano));
  const version = [...versiones].sort((a, b) => b.numero - a.numero).find(v => mismo(leerPlano(v.contenido), actual));
  return version ? { plano, version } : { plano };
}
/** La revisión con la que se compara: la inmediatamente anterior, o la última si el plano no está guardado. */
export function revisionAnterior(version: Version | undefined, versiones: readonly Version[]): Version | undefined {
  return [...versiones].filter(v => v !== version && (!version || v.numero < version.numero)).sort((a, b) => b.numero - a.numero)[0];
}

/** Revisión, estado y fecha. Sin versión lleva también la hora, para no confundir dos impresiones del mismo día. */
export function identificarGuia(opcion: Opcion, ahora = new Date()): string {
  const { datos } = identificarOpcion(opcion, "", ahora);
  const nombre = opcion.version?.nombre;
  const hora = opcion.version ? "" : ", " + new Intl.DateTimeFormat(idiomaActual() === "en" ? "en" : "es-CO", { hour: "numeric", minute: "2-digit" }).format(ahora);
  return [datos + hora, nombre].filter(Boolean).join(" · ");
}

export function cargueCsv(filas: readonly FilaCargue[], titulo: string, datos: string): string {
  // Un texto que empieza por =, +, - o @ lo leería la hoja de cálculo como fórmula.
  const celda = (v: string | number) => typeof v === "number" ? String(v) : `"${(/^[=+\-@\t\r]/.test(v) ? "'" : "") + v.replaceAll('"', '""')}"`;
  const grupos = nombresGrupo();
  return "\ufeff" + [[titulo], [datos], [t("Grupo", "Group"), t("Cantidad", "Qty"), t("Equipo", "Item"), t("Detalle", "Detail"), t("Ref. en planta", "Plan ref.")],
    ...filas.map(f => [grupos[f.grupo], f.cantidad, f.nombre, f.detalle, f.referencias])].map(fila => fila.map(celda).join(";")).join("\r\n") + "\r\n";
}

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto = "", clase = ""): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}
function tabla(nombre: string, encabezados: readonly string[], filas: readonly (readonly string[])[], clase: string): HTMLTableElement {
  const t = nodo("table", "", clase);
  t.setAttribute("aria-label", nombre);
  const fila = t.createTHead().insertRow();
  for (const texto of encabezados) { const th = nodo("th", texto); th.scope = "col"; fila.append(th); }
  const cuerpo = t.createTBody();
  for (const datos of filas) { const tr = cuerpo.insertRow(); for (const dato of datos) tr.insertCell().textContent = dato; }
  return t;
}
const papeles = { a4: [277, 190], carta: [259.4, 195.9] } as const;

/** Las páginas de la guía: planta acotada, elevaciones, ubicación, cargue y pendientes. */
export function construirGuia(opcion: Opcion, anterior?: Version): { paginas: HTMLElement[]; orientacionPlanta: "portrait" | "landscape"; pie: string } {
  return conNumerosDelDocumento(() => construirGuiaSinFormato(opcion, anterior));
}
function construirGuiaSinFormato(opcion: Opcion, anterior?: Version): { paginas: HTMLElement[]; orientacionPlanta: "portrait" | "landscape"; pie: string } {
  const { plano } = opcion, datos = identificarGuia(opcion), montaje = plano.nombre.trim() || doc("montaje");
  const avisos = paresEncimados(revisarPlano(plano));
  // La guía muestra el montaje entero, sin recortes ni capas ocultas, a la mayor escala que quepa.
  const { capas: _capas, areaImpresion: _area, ocultarCotas: _ocultas, ...resto } = plano;
  const completo: Plano = { ...resto, cotas: cotasDeMontaje(plano), hoja: { ...plano.hoja, escala: "ajustada", revision: datos } };
  const paginas: HTMLElement[] = [];
  const lienzo = (canvas: HTMLCanvasElement, clase: string, ancho: number, alto: number, nombre: string) => {
    const pagina = nodo("section", "", `pagina-guia ${clase}`);
    pagina.style.setProperty("--ancho-guia", `${ancho}mm`);
    pagina.style.setProperty("--alto-guia", `${alto}mm`);
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", nombre);
    pagina.append(canvas);
    paginas.push(pagina);
  };
  const hojaPlanta = distribuirHoja(completo);
  const [largo, corto] = papeles[plano.hoja?.papel ?? "a4"];
  for (const lamina of laminasPlanta(completo, false, avisos)) lienzo(lamina, "guia-planta", hojaPlanta.ancho, hojaPlanta.alto, t("Planta acotada", "Dimensioned plan"));
  const elevaciones = `${montaje} · ${t("Elevaciones", "Elevations")}`;
  lienzo(laminaElevaciones(completo, largo, corto - 1, elevaciones, datos), "guia-elevacion", largo, corto, elevaciones);

  const seccion = (titulo: string) => {
    const pagina = nodo("section", "", "pagina-guia guia-lista");
    pagina.append(nodo("h2", titulo), nodo("p", `${montaje} · ${datos}`, "guia-datos"));
    paginas.push(pagina);
    return pagina;
  };
  const ubicacion = seccion(t("Ubicación de equipos", "Equipment positions"));
  ubicacion.append(nodo("p", t("X se mide desde el centro de la tarima, visto desde el público. Y, desde el borde del frente hacia el fondo. Las alturas, desde el piso del lugar. X y Y son del centro del equipo.",
    "X is measured from stage centre, as seen from the audience. Y, from the front edge towards upstage. Heights, from the venue floor. X and Y refer to the centre of each item.")));
  const lateral = (x: number) => {
    const d = x - plano.ancho / 2;
    return Math.abs(d) < 0.005 ? t("Centro", "Centre") : `${conUnidad(Math.abs(d))} ${d < 0 ? t("izq.", "left") : t("der.", "right")}`;
  };
  // Dos estructuras pueden tener piezas con el mismo nombre: el grupo dice de cuál se trata.
  const nombre = (e: Elemento) => {
    const propio = etiquetaDocumento(e);
    return e.grupo && plano.elementos.some(o => o.grupo !== e.grupo && etiquetaDocumento(o) === propio) ? `${propio} (${e.grupo})` : propio;
  };
  ubicacion.append(tabla(t("Ubicación de equipos", "Equipment positions"),
    ["Ref.", doc("equipo"), "X", "Y", t("Base", "Bottom"), t("Arriba", "Top"), t("Giro", "Rotation"), t("Ancho × fondo", "Width × depth")],
    referenciasHoja(plano, plano).map(({ equipo: e, letra }) => [letra, nombre(e), lateral(e.x), conUnidad(e.y), conUnidad(sobreElPiso(plano, e.z)),
      conUnidad(sobreElPiso(plano, e.z + (e.arreglo?.montaje === "volado" ? altoColgado(e) : e.alto))), `${numero(e.giro)}°`, `${conUnidad(e.ancho)} × ${conUnidad(e.fondo)}`]), "guia-ubicacion"));

  const filas = listaDeCargue(plano), cargue = seccion(t("Lista de cargue", "Load list")), grupos = nombresGrupo();
  if (anterior) {
    const cambios = cambiosDeCargue(listaDeCargue(leerPlano(anterior.contenido)), filas), previa = `${t("la revisión", "revision")} ${anterior.numero}`;
    cargue.append(nodo("p", cambios.length ? `${t("Cambia frente a", "Changed from")} ${previa}: ${cambios.map(c => `${c.nombre}, ${c.antes} → ${c.ahora}`).join("; ")}.`
      : `${t("Mismas cantidades que", "Same quantities as")} ${previa}.`, "guia-cambios"));
  }
  if (!filas.length) cargue.append(nodo("p", t("El plano no tiene equipos.", "There is no equipment on the plot.")));
  for (const grupo of Object.keys(grupos) as GrupoCargue[]) {
    const propias = filas.filter(f => f.grupo === grupo);
    if (!propias.length) continue;
    cargue.append(nodo("h3", grupos[grupo]));
    if (grupo === "canales") cargue.append(nodo("p", t("Compara con los que ya aparecen dibujados en el plano para no cargarlos dos veces.", "Check against the ones already drawn on the plot so they are not loaded twice.")));
    cargue.append(tabla(grupos[grupo], [t("Cant.", "Qty"), doc("equipo"), t("Detalle", "Detail"), t("Ref. en planta", "Plan ref."), t("Sale", "Out"), t("Vuelve", "Back")],
      propias.map(f => [numero(f.cantidad), f.nombre, f.detalle, f.referencias, "☐", "☐"]), "guia-cargue"));
  }
  cargue.append(nodo("p", t("La lista sale solo de lo que hay en el plano. Consola, corriente, herramientas y consumibles se agregan aparte si no están dibujados.",
    "This list only includes what is on the plot. Console, power, tools and consumables must be added separately if they are not drawn.")));

  const pendientes = pendientesDeGuia(plano), confirmar = seccion(t("Pendientes por confirmar", "To be confirmed"));
  const temas: Record<TemaPendiente, string> = { montaje: t("Montaje", "Setup"), equipos: t("Equipos", "Equipment"), energia: t("Energía", "Power"), canales: t("Canales", "Channels"), documento: t("Documento", "Document") };
  if (pendientes.length) confirmar.append(tabla(t("Pendientes por confirmar", "To be confirmed"), ["", t("Tema", "Topic"), t("Qué falta", "What is missing"), t("Responsable", "Owner")],
    pendientes.map(p => ["☐", temas[p.tema], p.texto, ""]), "guia-pendientes"));
  else confirmar.append(nodo("p", t("El plano no tiene datos por confirmar.", "Nothing to confirm on the plot.")));
  if (plano.notas.trim()) confirmar.append(nodo("h3", doc("notasMontaje")), nodo("p", plano.notas.trim()));
  confirmar.append(nodo("p", t("Las medidas y los avisos son geométricos. No certifican la resistencia de estructuras, colgados ni anclajes.",
    "Dimensions and warnings are geometric. They do not certify the strength of structures, rigging or anchoring.")));
  return { paginas, orientacionPlanta: hojaPlanta.orientacion === "horizontal" ? "landscape" : "portrait", pie: `${montaje} · ${datos}` };
}
