// Vistas de cerca del documento: el escenario por zonas, con la posición exacta de cada equipo para quien monta y quien hace el patch.

import { dibujar3d } from "./stage-plot-3d.ts";
import { ubicarRotulo, type CajaRotulo } from "./stage-plot-acabado-3d.ts";
import { cajaDeElementos } from "./stage-plot-camaras.ts";
import type { Caja3d, ModoCamara } from "./stage-plot-espacio.ts";
import { doc, idiomaActual, traducirNombre } from "./stage-plot-idioma.ts";
import { conNumerosDelDocumento, conUnidad, rotuloFrente, trazarTarima } from "./stage-plot-lienzo.ts";
import { bordeTarima, rectangulosPasarelas } from "./stage-plot-tarima.ts";
import { sinLoQueTapaDeFrente, alturaMontada, enEscenario, esPrincipal, musicoVisible, planoVisible, sePisa, tieneMusico, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { dibujarSimbolo, esEstructura, tamanoDeSimbolo } from "./stage-plot-planta.ts";
import { colorDePlano } from "./stage-plot-simbolos.ts";
import { canalesDeHoja } from "./stage-plot-hoja.ts";
import { dibujarLogo, dibujarRecinto, imagenLista } from "./stage-plot-imagenes.ts";

const t = (es: string, en: string) => idiomaActual() === "en" ? en : es;

/** Un grupo de instrumentos vecinos con sus micrófonos, cajas directas, monitores y tomas. */
export interface ZonaDeCerca { principales: Elemento[]; equipos: Elemento[] }

/** Lo que se ve de cerca: equipos apoyados en la tarima. Estructuras, pantallas, luces y pisos no. */
const vaDeCerca = (plano: Plano, e: Elemento) =>
  enEscenario(plano, e.x, e.y) && !esEstructura(e.tipo) && !sePisa(e.tipo) && tipos[e.tipo].grupo !== "iluminacion" && e.tipo !== "lineArray" && e.z < 2.5;
const distancia = (a: Elemento, b: Elemento) => Math.hypot(a.x - b.x, a.y - b.y);
/** Un accesorio pertenece al instrumento más cercano hasta esta distancia, en metros. */
const ALCANCE = 1.7;
const MAX_ZONAS = 6;

/** Reparte el escenario en zonas que caben en una vista de cerca. Van del frente al fondo y de izquierda a derecha. */
export function zonasDeCerca(plano: Plano): ZonaDeCerca[] {
  const cercanos = plano.elementos.filter(e => vaDeCerca(plano, e)), principales = cercanos.filter(esPrincipal);
  const sueltas: ZonaDeCerca[] = principales.map(p => ({ principales: [p], equipos: [p] }));
  for (const e of cercanos) {
    if (esPrincipal(e)) continue;
    let mejor: ZonaDeCerca | undefined, menor = ALCANCE;
    for (const zona of sueltas) {
      const d = distancia(e, zona.principales[0]);
      if (d <= menor) { menor = d; mejor = zona; }
    }
    mejor?.equipos.push(e);
  }
  const medida = (equipos: Elemento[]) => {
    const xs = equipos.map(e => e.x), ys = equipos.map(e => e.y);
    return { ancho: Math.max(...xs) - Math.min(...xs), fondo: Math.max(...ys) - Math.min(...ys), x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
  };
  let zonas = sueltas;
  // Con montajes muy grandes las zonas crecen para que el documento no se vuelva interminable.
  for (let holgura = 1; ; holgura *= 1.25) {
    for (;;) {
      let pareja: [number, number] | undefined, menor = Infinity;
      for (let i = 0; i < zonas.length; i++) for (let j = i + 1; j < zonas.length; j++) {
        const juntos = [...zonas[i].equipos, ...zonas[j].equipos], m = medida(juntos);
        if (zonas[i].principales.length + zonas[j].principales.length > 7 * holgura || m.ancho > 4.6 * holgura || m.fondo > 3 * holgura) continue;
        const a = medida(zonas[i].equipos), b = medida(zonas[j].equipos), d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < menor) { menor = d; pareja = [i, j]; }
      }
      if (!pareja) break;
      const [i, j] = pareja;
      const unida = { principales: [...zonas[i].principales, ...zonas[j].principales], equipos: [...zonas[i].equipos, ...zonas[j].equipos] };
      zonas = [...zonas.filter((_, k) => k !== i && k !== j), unida];
    }
    if (zonas.length <= MAX_ZONAS) break;
  }
  const orden = new Map(plano.elementos.map((e, i) => [e.id, i]));
  const enOrden = (lista: Elemento[]) => lista.sort((a, b) => orden.get(a.id)! - orden.get(b.id)!);
  const franja = (z: ZonaDeCerca) => Math.floor(medida(z.equipos).y / Math.max(1, plano.fondo / 3));
  return zonas.map(z => ({ principales: enOrden(z.principales), equipos: enOrden(z.equipos) }))
    .sort((a, b) => franja(a) - franja(b) || medida(a.equipos).x - medida(b.equipos).x);
}

/** Distancia al centro de la tarima, vista desde el público. */
export function desdeElCentro(plano: Plano, x: number): string {
  const d = x - plano.ancho / 2;
  return Math.abs(d) < 0.005 ? t("Centro", "Centre") : `${conUnidad(Math.abs(d))} ${d < 0 ? t("izq.", "left") : t("der.", "right")}`;
}

/** El nombre que le puso la persona; si es largo o es un modelo, el del instrumento. */
export const nombreCorto = (e: Elemento) => {
  const propio = e.etiqueta.trim();
  return traducirNombre(propio && propio.length <= 24 ? propio : tipos[e.tipo].nombre);
};
function tituloDeZona({ principales }: ZonaDeCerca): string {
  const nombres = [...new Set(principales.map(nombreCorto))];
  return nombres.length > 5 ? `${nombres.slice(0, 4).join(", ")} ${t("y", "and")} ${nombres.length - 4} ${t("más", "more")}` : nombres.join(", ");
}

/** Dónde va cada instrumento de la zona. */
export const posicionesDeZona = (plano: Plano, zona: ZonaDeCerca) => zona.principales.map(p => ({
  nombre: nombreCorto(p), lugar: `${desdeElCentro(plano, p.x)} · ${conUnidad(p.y)} ${t("desde el frente", "from front")}`,
}));

/** Los canales de la zona con el nombre de su señal: «14 Bajo · 15 Key L». No se reparten por instrumento, porque el plano no lo dice. */
export const canalesDeZona = (zona: ZonaDeCerca) => zona.equipos.flatMap(e => e.entradas).sort((a, b) => a.canal - b.canal)
  .map(({ canal, senal }) => `${canal} ${senal}`.trim()).join(" · ");

const DENSIDAD = 2, LETRA = "Arial, sans-serif", TINTA = "#152f40";
function lienzoDe(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho * DENSIDAD; lienzo.height = alto * DENSIDAD;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar las vistas de cerca.");
  ctx.scale(DENSIDAD, DENSIDAD);
  return [lienzo, ctx];
}

/** Los equipos de la zona con sus pisos y practicables: sin ellos quedarían en el aire. */
function soloLaZona(plano: Plano, equipos: Elemento[]) {
  const ids = new Set(equipos.map(e => e.id));
  return plano.elementos.filter(e => ids.has(e.id) || e.tipo === "tarima" || e.tipo === "alfombra");
}

/** Escena 3D limpia, con el nombre de cada instrumento cuando se piden rótulos. */
function escena(plano: Plano, equipos: Elemento[] | undefined, enfoque: Caja3d | undefined, azimut: number, elevacion: number, rotulados: Elemento[], ancho: number, alto: number, modo: ModoCamara = "perspectiva") {
  const [lienzo, ctx] = lienzoDe(ancho, alto);
  lienzo.className = "escena-cerca";
  const { cableado: _cableado, retardos: _retardos, publico: _publico, ...resto } = plano;
  const completo: Plano = { ...resto, elementos: equipos ? soloLaZona(plano, equipos) : plano.elementos };
  const visible = modo === "frente" ? sinLoQueTapaDeFrente(completo) : completo;
  const { camara } = dibujar3d(ctx, visible, { modo, azimut, elevacion, zoom: modo === "frente" ? 1 : 1.15, ...(enfoque ? { enfoque } : {}) },
    { ancho, alto, etiquetas: false, guias: false, haces: false, fotos: false, documento: true, limpia: true });
  const ocupadas: CajaRotulo[] = [];
  const puntos = rotulados.flatMap(e => {
    const persona = musicoVisible(e, plano.mostrarMusicos ?? true);
    const punto = camara.proyectar([e.x, e.y, e.z + Math.max(alturaMontada(e), persona ? 1.8 : 0)]);
    if (!punto) return [];
    const cabeza = persona && camara.proyectar([e.x, e.y, e.z + (e.musico?.postura === "sentado" ? 1.35 : 1.8)]);
    // La cara del músico queda libre.
    if (cabeza) ocupadas.push({ x: cabeza[0] - 26, y: cabeza[1] - 6, ancho: 52, alto: 56 });
    return [{ punto, letra: nombreCorto(e) }];
  });
  const placas: (() => void)[] = [];
  ctx.font = `700 15px ${LETRA}`;
  for (const { punto: [x, y], letra } of puntos) {
    const w = ctx.measureText(letra).width + 14, caja = ubicarRotulo([x, y], { ancho: w, alto: 22 }, { ancho, alto: alto + 14, arriba: 4 }, ocupadas);
    if (!caja) continue;
    ocupadas.push(caja);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(Math.max(caja.x, Math.min(caja.x + w, x)), Math.max(caja.y, Math.min(caja.y + 22, y)));
    ctx.stroke();
    placas.push(() => {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(caja.x, caja.y, w, 22);
      ctx.fillStyle = TINTA; ctx.textAlign = "center"; ctx.fillText(letra, caja.x + w / 2, caja.y + 16);
    });
  }
  for (const placa of placas) placa();
  return lienzo;
}

/** Lo que rodea la tarima hasta esta distancia entra en la vista general y en la planta. */
const ALREDEDOR = 6;
function cajaDelMontaje(plano: Plano): Caja3d {
  const cerca = plano.elementos.filter(e => e.x > -ALREDEDOR && e.x < plano.ancho + ALREDEDOR && e.y > -ALREDEDOR && e.y < plano.fondo + ALREDEDOR && e.tipo !== "pistaBaile");
  const caja = cajaDeElementos(cerca, plano.mostrarMusicos ?? true);
  const piezas = rectangulosPasarelas(plano);
  return {
    min: [Math.min(0, caja?.min[0] ?? 0, ...piezas.map(r => r.x0)), Math.min(0, caja?.min[1] ?? 0, ...piezas.map(r => r.y0)), Math.min(-plano.alturaEscenario, caja?.min[2] ?? 0)],
    max: [Math.max(plano.ancho, caja?.max[0] ?? 0, ...piezas.map(r => r.x1)), Math.max(plano.fondo, caja?.max[1] ?? 0), Math.max(0, caja?.max[2] ?? 0)],
  };
}

/** Lo que lleva nombre en la planta. Micrófonos, cajas directas, tomas y luces se reconocen por su dibujo. */
const conNombre = (e: Elemento) => esPrincipal(e) || ["monitor", "pa", "sub", "lineArray", "led", "caja"].includes(e.tipo);

/** Planta a escala, con cada equipo en su tamaño y sitio reales y con nombres en vez de letras. */
function plantaConNombres(plano: Plano, ancho: number, alto: number) {
  const [lienzo, ctx] = lienzoDe(ancho, alto), { min, max } = cajaDelMontaje(plano), musicos = plano.mostrarMusicos ?? true;
  const izq = 54, pie = 62, w = ancho - izq - 14, h = alto - pie - 26;
  const escala = Math.min(w / (max[0] - min[0]), h / (max[1] - min[1]));
  const px = (x: number) => izq + w / 2 + (x - (min[0] + max[0]) / 2) * escala, py = (y: number) => 26 + h / 2 - (y - (min[1] + max[1]) / 2) * escala;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, ancho, alto);
  ctx.fillStyle = "#f1f5f9"; ctx.beginPath(); trazarTarima(ctx, plano, px, py); ctx.fill();
  dibujarRecinto(ctx, plano, px, py, escala);
  ctx.strokeStyle = "#d5dee7"; ctx.lineWidth = 1;
  const linea = (x0: number, y0: number, x1: number, y1: number) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const piezas = rectangulosPasarelas(plano), x0 = Math.min(0, ...piezas.map(r => r.x0)), x1 = Math.max(plano.ancho, ...piezas.map(r => r.x1)), y0 = Math.min(0, ...piezas.map(r => r.y0));
  ctx.save();
  ctx.beginPath(); trazarTarima(ctx, plano, px, py); ctx.clip();
  for (let n = Math.ceil(y0) + 1; n < plano.fondo; n++) linea(px(x0), py(n), px(x1), py(n));
  for (let n = Math.ceil(x0 - plano.ancho / 2); n < x1 - plano.ancho / 2; n++) linea(px(plano.ancho / 2 + n), py(y0), px(plano.ancho / 2 + n), py(plano.fondo));
  ctx.restore();
  ctx.strokeStyle = TINTA; ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (const frontal of [false, true]) {
    if (frontal) ctx.lineWidth = 4;
    for (const { a, b, frente } of bordeTarima(plano)) if (frente === frontal) linea(px(a[0]), py(a[1]), px(b[0]), py(b[1]));
  }
  ctx.lineCap = "butt";

  const capa = (e: Elemento) => e.tipo === "tarima" || sePisa(e.tipo) ? 0 : esEstructura(e.tipo) ? 1 : 2;
  const dibujados = plano.elementos.filter(e => e.x >= min[0] && e.x <= max[0] && e.y >= min[1] && e.y <= max[1] && e.tipo !== "pistaBaile")
    .sort((a, b) => capa(a) - capa(b) || a.z - b.z);
  // La franja izquierda queda para la medida de fondo.
  const ocupadas: CajaRotulo[] = [{ x: 0, y: 0, ancho: 46, alto }];
  for (const e of dibujados) {
    const [sw, sh] = tamanoDeSimbolo(e, escala, 9, Infinity, musicos), giro = -e.giro * Math.PI / 180;
    ctx.save(); ctx.translate(px(e.x), py(e.y)); ctx.rotate(giro);
    dibujarSimbolo(ctx, e, sw, sh, { color: colorDePlano(e.tipo, true), impreso: true }, musicos);
    ctx.restore();
    const c = Math.abs(Math.cos(giro)), s = Math.abs(Math.sin(giro)), cajaW = sw * c + sh * s, cajaH = sw * s + sh * c;
    if (!esEstructura(e.tipo) && !sePisa(e.tipo)) ocupadas.push({ x: px(e.x) - cajaW / 2, y: py(e.y) - cajaH / 2, ancho: cajaW, alto: cajaH });
  }

  // Las piezas agrupadas (torres, subgraves) llevan un solo rótulo con el nombre del grupo.
  const rotulos: { nombre: string; x: number; y: number }[] = [], grupos = new Set<string>();
  const lista = puestos(plano), dePuesto = new Set(lista.flatMap(p => p.piezas));
  for (const p of lista) if (Number.isFinite(p.x)) rotulos.push({ nombre: `${p.numero}  ${traducirNombre(p.nombre)}`, x: p.x, y: p.y });
  const conCanales = (nombre: string, equipos: Elemento[]) => [nombre, canalesDeHoja(equipos.flatMap(e => e.entradas))].filter(Boolean).join(" · ");
  // Las mezclas y la corriente van primero: si falta sitio, son lo último que se puede perder.
  for (const e of dibujados) {
    if (e.tipo === "monitor") {
      const mezclas = (plano.salidas ?? []).flatMap((s, i) => s.elementoId === e.id ? [`M${i + 1}`] : []);
      rotulos.push({ nombre: mezclas.join(" · ") || nombreCorto(e), x: e.x, y: e.y });
    } else if (e.tipo === "energia") rotulos.push({ nombre: t("Corriente", "Power") + (e.circuito ? ` ${e.circuito}` : ""), x: e.x, y: e.y });
  }
  // El PA se rotula en cada torre: un solo nombre para el par quedaría en medio de la tarima. De arriba abajo, una vez por sitio.
  const torres = new Set<string>(), esPA = (e: Elemento) => e.tipo === "pa" || e.tipo === "sub" || e.tipo === "lineArray";
  for (const e of [...dibujados].reverse()) {
    const sitio = `${Math.round(e.x * 2)}:${Math.round(e.y * 2)}`;
    if (!esPA(e) || torres.has(sitio)) continue;
    torres.add(sitio);
    rotulos.push({ nombre: e.tipo === "sub" ? "Sub" : "PA", x: e.x, y: e.y });
  }
  for (const e of dibujados) {
    if (e.tipo === "monitor" || e.tipo === "energia" || esPA(e) || dePuesto.has(e.id)) continue;
    if (e.grupo) {
      if (grupos.has(e.grupo)) continue;
      grupos.add(e.grupo);
      const suyos = dibujados.filter(o => o.grupo === e.grupo && o.tipo !== "monitor" && o.tipo !== "energia");
      rotulos.push({ nombre: conCanales(traducirNombre(e.grupo), suyos), x: suyos.reduce((s, o) => s + o.x, 0) / suyos.length, y: suyos.reduce((s, o) => s + o.y, 0) / suyos.length });
    } else if (conNombre(e)) rotulos.push({ nombre: conCanales(nombreCorto(e), [e]), x: e.x, y: e.y });
  }
  ctx.font = `700 13px ${LETRA}`;
  const placas: (() => void)[] = [];
  for (const { nombre, x, y } of rotulos) {
    const ancla = [px(x), py(y)] as const, anchoTexto = ctx.measureText(nombre).width + 8;
    const caja = ubicarRotulo(ancla, { ancho: anchoTexto, alto: 18 }, { ancho, alto: alto - pie + 34, arriba: 4 }, ocupadas);
    if (!caja) continue;
    ocupadas.push(caja);
    ctx.strokeStyle = "#5b7083"; ctx.lineWidth = 1;
    linea(...ancla, Math.max(caja.x, Math.min(caja.x + anchoTexto, ancla[0])), Math.max(caja.y, Math.min(caja.y + 18, ancla[1])));
    placas.push(() => {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(caja.x, caja.y, anchoTexto, 18);
      ctx.strokeStyle = "#a6b7bb"; ctx.strokeRect(caja.x + .5, caja.y + .5, anchoTexto - 1, 17);
      ctx.fillStyle = TINTA; ctx.textAlign = "center"; ctx.fillText(nombre, caja.x + anchoTexto / 2, caja.y + 13.5);
    });
  }
  for (const placa of placas) placa();

  // Ancho y fondo de la tarima, y hacia dónde queda el público.
  ctx.fillStyle = ctx.strokeStyle = TINTA; ctx.lineWidth = 1; ctx.textAlign = "center"; ctx.font = `13px ${LETRA}`;
  const base = alto - 40;
  linea(px(0), base, px(plano.ancho), base);
  for (const x of [px(0), px(plano.ancho)]) linea(x, base - 5, x, base + 5);
  const fondo = 34;
  linea(fondo, py(0), fondo, py(plano.fondo));
  for (const y of [py(0), py(plano.fondo)]) linea(fondo - 5, y, fondo + 5, y);
  ctx.fillText(`${conUnidad(plano.ancho)} ${t("de ancho", "wide")}`, px(plano.ancho / 2), base + 16);
  ctx.save(); ctx.translate(fondo - 9, py(plano.fondo / 2)); ctx.rotate(-Math.PI / 2); ctx.fillText(`${conUnidad(plano.fondo)} ${t("de fondo", "deep")}`, 0, 0); ctx.restore();
  if (y0 < 0) {
    linea(fondo, py(0), fondo, py(y0)); linea(fondo - 5, py(y0), fondo + 5, py(y0));
    ctx.save(); ctx.translate(fondo - 9, py(y0 / 2)); ctx.rotate(-Math.PI / 2); ctx.fillText(`${conUnidad(-y0)} ${t("de avance", "thrust")}`, 0, 0); ctx.restore();
  }
  ctx.font = `700 14px ${LETRA}`; ctx.fillText(rotuloFrente(plano, true), px(plano.ancho / 2), alto - 6);
  ctx.fillText(t("FONDO", "UPSTAGE"), px(plano.ancho / 2), 16);
  return lienzo;
}

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto = "", clase = ""): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  if (texto) elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}
function figura(lienzo: HTMLCanvasElement, pie: string) {
  const f = nodo("figure");
  lienzo.setAttribute("role", "img"); lienzo.setAttribute("aria-label", pie);
  f.append(lienzo);
  if (pie) f.append(nodo("figcaption", pie));
  return f;
}
/** Páginas del documento: el escenario completo y una por zona. La tabla con todas las medidas está en la guía técnica. */
/** Un renglón del documento: un músico (o lo que quedó sin músico) con sus canales y sus mezclas. */
export interface Puesto { numero: number; nombre: string; x: number; y: number; canales: number[]; mezclas: string[]; piezas: string[] }
/** El mismo número identifica al músico en la planta y en la tabla. Se numera por el primer canal. */
export function puestos(plano: Plano): Puesto[] {
  const porClave = new Map<string, Omit<Puesto, "numero">>();
  const claveDe = (e: Elemento) => e.grupo ?? e.id;
  const puesto = (e: Elemento) => {
    const titulares = plano.elementos.filter(o => claveDe(o) === claveDe(e) && tieneMusico(o));
    const titular = titulares.sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
    const clave = titular?.id ?? claveDe(e);
    let p = porClave.get(clave);
    if (!p) {
      const base = titular ?? e;
      const nombre = titular ? nombreCorto(titular) : e.entradas[0]?.senal || nombreCorto(e);
      porClave.set(clave, p = { nombre, x: base.x, y: base.y, canales: [], mezclas: [], piezas: [] });
    }
    return p;
  };
  for (const e of plano.elementos) if (tieneMusico(e)) puesto(e);
  for (const e of plano.elementos) if (e.entradas.length) puesto(e).canales.push(...e.entradas.map(c => c.canal));
  (plano.salidas ?? []).forEach((salida, i) => {
    const e = plano.elementos.find(o => o.id === salida.elementoId);
    if (e) puesto(e).mezclas.push(`M${i + 1}`);
    else porClave.set(`mezcla-${i}`, { nombre: salida.nombre || `M${i + 1}`, x: NaN, y: NaN, canales: [], mezclas: [`M${i + 1}`], piezas: [] });
  });
  for (const e of plano.elementos) {
    // Amplificadores, cajas directas y soportes del grupo no llevan rótulo aparte.
    if (e.tipo === "monitor" || e.tipo === "energia") continue;
    for (const [clave, p] of porClave) {
      const titular = plano.elementos.find(o => o.id === clave);
      if (clave === claveDe(e) || (titular && claveDe(titular) === claveDe(e))) { p.piezas.push(e.id); break; }
    }
  }
  const lista = [...porClave.values()].sort((a, b) => Math.min(...a.canales, 999) - Math.min(...b.canales, 999) || b.y - a.y || a.x - b.x);
  const veces = new Map<string, number>(), puestas = new Map<string, number>();
  for (const p of lista) veces.set(p.nombre, (veces.get(p.nombre) ?? 0) + 1);
  return lista.map((p, i) => {
    if (veces.get(p.nombre)! < 2) return { ...p, numero: i + 1 };
    const n = (puestas.get(p.nombre) ?? 0) + 1;
    puestas.set(p.nombre, n);
    return { ...p, numero: i + 1, nombre: `${p.nombre} ${n}` };
  });
}

/** La hoja que se entrega: datos del evento y la planta desde arriba, legible en blanco y negro. */
function paginaDePlano(plano: Plano): HTMLElement {
  const p = nodo("section", "", "pagina-cerca pagina-plano"), { fecha, contacto, revision } = plano.hoja ?? {};
  p.append(nodo("h2", `${plano.nombre.trim() || doc("montaje")} · ${t("Plano de escenario", "Stage plot")}`));
  // Sin dato queda la raya, para llenarla a mano.
  const datos = [`${doc("fecha")}: ${fecha || "__________"}`, `${doc("contacto")}: ${contacto || "______________________"}`,
    `${t("Tarima", "Stage")}: ${conUnidad(plano.ancho)} × ${conUnidad(plano.fondo)} × ${conUnidad(plano.alturaEscenario)} ${t("de alto", "high")}`];
  if (revision) datos.push(`${doc("revision")}: ${revision}`);
  if (imagenLista(plano.logo)) {
    const [logo, ctx] = lienzoDe(360, 120);
    logo.className = "logo-documento";
    logo.setAttribute("aria-label", "Logo");
    dibujarLogo(ctx, plano, 360, 0, 360, 120);
    p.append(logo);
  }
  p.append(nodo("p", datos.join("   ·   ")), figura(plantaConNombres(plano, 1385, 860), ""));
  return p;
}
/** El PDF corto es solo la hoja del plano. Con `deCerca` se suman las vistas 3D y una página por grupo de músicos. */
export function paginasDeCerca(completo: Plano, deCerca: boolean): HTMLElement[] {
  return conNumerosDelDocumento(() => paginasDeCercaSinFormato(completo, deCerca));
}
function paginasDeCercaSinFormato(completo: Plano, deCerca: boolean): HTMLElement[] {
  const plano = planoVisible(completo), zonas = zonasDeCerca(plano);
  if (!zonas.length) return [];
  const conMusicos = plano.mostrarMusicos ?? true, paginas: HTMLElement[] = [];
  const pagina = (titulo: string) => {
    const p = nodo("section", "", "pagina-cerca");
    p.append(nodo("h2", titulo));
    paginas.push(p);
    return p;
  };
  paginas.push(paginaDePlano(plano));
  if (!deCerca) return paginas;
  const todos = plano.elementos.filter(e => vaDeCerca(plano, e)), caja = cajaDeElementos(todos, conMusicos)!;
  const montaje = plano.nombre.trim() || doc("montaje"), general = pagina(`${montaje} · ${t("Vista general", "General view")}`);
  general.append(nodo("p", `${t("Tarima", "Stage")}: ${conUnidad(plano.ancho)} ${t("de ancho", "wide")} × ${conUnidad(plano.fondo)} ${t("de fondo", "deep")} × ${conUnidad(plano.alturaEscenario)} ${t("de alto", "high")}`), figura(escena(plano, undefined, cajaDelMontaje(plano), .16, .34, plano.elementos.filter(tieneMusico), 1385, 810), ""));
  pagina(`${montaje} · ${t("Vista de frente", "Front view")}`).append(figura(escena(plano, undefined, cajaDelMontaje(plano), 0, 0, plano.elementos.filter(tieneMusico), 1385, 830, "frente"), ""));
  const generales = pagina(t("La banda desde cuatro lados", "The band from four sides")), rejilla = nodo("div", "", "cerca-vistas");
  for (const [azimut, elevacion, pie] of [
    [0, .42, t("Desde el público", "From the audience")], [Math.PI, .5, t("Desde atrás", "From behind")],
    [-.85, .42, t("Desde la izquierda del público", "From audience left")], [.85, .42, t("Desde la derecha del público", "From audience right")],
  ] as const) rejilla.append(figura(escena(plano, todos, caja, azimut, elevacion, [], 690, 400), pie));
  generales.append(rejilla);

  for (const zona of zonas) {
    const p = pagina(tituloDeZona(zona)), propia = cajaDeElementos(zona.equipos, conMusicos)!;
    const vistas = nodo("div", "", "cerca-zona"), lado = nodo("div"), tabla = nodo("table"), cabeza = tabla.createTHead().insertRow(), cuerpo = tabla.createTBody();
    lado.append(figura(escena(plano, zona.equipos, propia, Math.PI - .35, .55, [], 460, 306), t("Desde atrás", "From behind")),
      figura(escena(plano, zona.equipos, propia, 0, 1.45, [], 460, 306), t("Desde arriba", "From above")));
    vistas.append(figura(escena(plano, zona.equipos, propia, -.12, .3, zona.principales, 900, 640), t("De frente", "Front")), lado);
    for (const titulo of [doc("equipo"), t("Dónde va (desde el centro, visto por el público)", "Position (from centre, as seen by the audience)")]) {
      const th = nodo("th", titulo); th.scope = "col"; cabeza.append(th);
    }
    for (const { nombre, lugar } of posicionesDeZona(plano, zona)) {
      const fila = cuerpo.insertRow();
      for (const dato of [nombre, lugar]) fila.insertCell().textContent = dato;
    }
    p.append(vistas, tabla);
    const canales = canalesDeZona(zona);
    if (canales) {
      const linea = nodo("p"), rotulo = nodo("strong", t("Canales: ", "Channels: "));
      linea.append(rotulo, canales);
      p.append(linea);
    }
  }
  return paginas;
}

/** Cambia las escenas por JPEG: sin esto, el PDF de un montaje grande pasa de 20 MB. */
export async function aligerarPaginas(paginas: HTMLElement[]): Promise<HTMLElement[]> {
  await Promise.all(paginas.flatMap(p => [...p.querySelectorAll<HTMLCanvasElement>("canvas.escena-cerca")]).map(async lienzo => {
    const imagen = document.createElement("img");
    imagen.src = lienzo.toDataURL("image/jpeg", 0.88);
    imagen.alt = lienzo.getAttribute("aria-label") ?? "";
    await imagen.decode();
    lienzo.replaceWith(imagen);
  }));
  return paginas;
}
