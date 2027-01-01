// Espacio para la pantalla y las luces: con qué se cruza un equipo y por qué lado, y cómo repartir luces en lo que queda libre.
// Comprueba medidas dibujadas. No calcula cargas, anclajes ni el recorrido de una cabeza móvil.

import { uuid } from "./huella.ts";
import { analizarPlano } from "./banco3d-analisis.ts";
import { altoColgado, colgadosDe, colgar, esSoporte, enEjesDe, medioAncho, medioTramo } from "./stage-plot-colgado.ts";
import { aplicarPantalla, errorDePantalla, medidasPantalla, type PantallaLed } from "./stage-plot-modulos.ts";
import { puntoGirado } from "./stage-plot-portico.ts";
import { sePisa, etiquetaElemento, limitesPlano, MAX_ELEMENTOS, tieneZonas, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";

export const esLuz = (e: Elemento) => tipos[e.tipo].grupo === "iluminacion";
const nombre = (e: Elemento) => `«${e.etiqueta.trim() || etiquetaElemento(e)}»`;
const enMetros = (m: number) => `${m.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;
/** Para lo que falta: redondea hacia arriba, así alcanza con agregar lo que se lee. */
const falta = (m: number) => enMetros(Math.ceil(m * 100 - 1e-6) / 100);

export type Lado = "izquierda" | "derecha" | "arriba" | "abajo" | "delante" | "atrás";

/** Por qué lado entra `otro` en `e`, visto desde el frente de `e`, y cuánto. Nada si sus medidas no se cruzan. */
export function porDondeChoca(e: Elemento, otro: Elemento): { lado: Lado; metros: number } | undefined {
  const rango = (base: Elemento, o: Elemento) => {
    const [largo, costado] = enEjesDe(base, o.x, o.y), a = (o.giro - base.giro) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    const mx = (c * o.ancho + s * o.fondo) / 2, my = (s * o.ancho + c * o.fondo) / 2;
    return [largo - mx, largo + mx, costado - my, costado + my];
  };
  const [ax, bx, ay, by] = rango(e, otro), [cx, dx, cy, dy] = rango(otro, e);
  if (Math.min(otro.ancho / 2, dx) - Math.max(-otro.ancho / 2, cx) <= 1e-6 || Math.min(otro.fondo / 2, dy) - Math.max(-otro.fondo / 2, cy) <= 1e-6) return undefined;
  const entradas: [Lado, number][] = [
    ["izquierda", bx + e.ancho / 2], ["derecha", e.ancho / 2 - ax], ["delante", by + e.fondo / 2], ["atrás", e.fondo / 2 - ay],
    ["arriba", e.z + altoColgado(e) - otro.z], ["abajo", otro.z + altoColgado(otro) - e.z]];
  if (entradas.some(([, metros]) => metros <= 1e-6)) return undefined;
  // Una pantalla es muy delgada: antes que el fondo se nombra el borde que el otro equipo cruza. El fondo queda para lo que cae en plena cara.
  const largos = [bx - ax, bx - ax, 0, 0, altoColgado(otro), altoColgado(otro)];
  const bordes = entradas.filter(([, metros], i) => metros <= largos[i] + 1e-6);
  const [lado, metros] = (bordes.length ? bordes : entradas).reduce((a, b) => b[1] < a[1] ? b : a);
  return { lado, metros };
}
export const textoDeLado = (lado: Lado) => ({ izquierda: "por la izquierda", derecha: "por la derecha", arriba: "por arriba", abajo: "por abajo", delante: "por delante", atrás: "por atrás" })[lado];

/** Con qué se cruza el equipo y por dónde se sale, en frases. Usa las piezas dibujadas, como la revisión del plano. */
export function avisosDeSitio(plano: Plano, e: Elemento): string[] {
  const cerca = plano.elementos.filter(o => o !== e && o.id !== e.id && e.tipo !== "pistaBaile" && !sePisa(o.tipo) && o.tipo !== "micPinza" && porDondeChoca(e, o));
  const { cruces } = analizarPlano({ ...plano, elementos: [e, ...cerca] });
  const choques = cerca.filter(o => cruces.some(c => (c.a === e.id && c.b === o.id) || (c.b === e.id && c.a === o.id))).map(o => {
    const { lado, metros } = porDondeChoca(e, o)!;
    return `Se cruza ${falta(metros)} ${textoDeLado(lado)} con ${nombre(o)}.`;
  });
  const { x0, x1, y0, y1 } = tieneZonas(plano) ? limitesPlano(plano) : { x0: 0, x1: plano.ancho, y0: 0, y1: plano.fondo };
  const a = e.giro * Math.PI / 180, mx = (Math.abs(Math.cos(a)) * e.ancho + Math.abs(Math.sin(a)) * e.fondo) / 2, my = (Math.abs(Math.sin(a)) * e.ancho + Math.abs(Math.cos(a)) * e.fondo) / 2;
  const salidas = ([["la izquierda", x0 - e.x + mx], ["la derecha", e.x + mx - x1], ["el frente", y0 - e.y + my], ["el fondo", e.y + my - y1]] as const)
    .filter(([, m]) => m > 0.005).map(([lado, m]) => `Se sale ${falta(m)} por ${lado} del espacio del plano.`);
  return [...choques, ...salidas];
}

const deTramo = (plano: Plano, soporte: Elemento) => soporte.estructura ? `entre las torres de «${soporte.grupo ?? etiquetaElemento(soporte)}»` : `a lo largo de ${nombre(soporte)}`;

/**
 * Arma o cambia la pantalla por módulos. Suelta, crece desde su base y su centro; colgada, conserva la cara superior.
 * Si no cabe en su estructura no cambia nada y lanza dónde falta; si estorba a otros equipos, cambia y devuelve los avisos.
 */
export function cambiarPantalla(plano: Plano, e: Elemento, pantalla: PantallaLed): string[] {
  if (e.tipo !== "led") throw new Error("Solo una pantalla LED se arma por módulos.");
  const error = errorDePantalla(pantalla);
  if (error) throw new Error(error);
  const nueva: Elemento = { ...e, pantalla };
  aplicarPantalla(nueva);
  const soporte = plano.elementos.find(o => o.id === e.colgadoDe && esSoporte(o));
  if (soporte) {
    const sobra = 2 * (medioAncho(soporte, nueva) - medioTramo(plano, soporte));
    if (sobra > 1e-6) throw new Error(`Faltan ${falta(sobra)} de ancho ${deTramo(plano, soporte)}: hay ${enMetros(2 * medioTramo(plano, soporte))} y la pantalla mediría ${enMetros(nueva.ancho)}.`);
    const motivo = colgar(plano, nueva, soporte);
    if (motivo) throw new Error(motivo.startsWith("No cabe colgado") ? `${motivo} La pantalla mediría ${enMetros(nueva.alto)} de alto y llegaría al piso.` : motivo);
  }
  Object.assign(e, nueva);
  return avisosDeSitio(plano, e);
}

/** La pantalla con que nace una del catálogo: 8 × 3 módulos, o las columnas que quepan en la estructura. */
export function pantallaDeCatalogo(ancho = Infinity): PantallaLed {
  const modulo = { ancho: 0.5, alto: 0.5 };
  return { columnas: Math.max(1, Math.min(8, Math.floor(ancho / modulo.ancho + 1e-9))), filas: 3, modulo };
}
export const nombreDePantalla = (p: PantallaLed) => {
  const { ancho, alto } = medidasPantalla(p), total = p.columnas * p.filas;
  return `${total} módulo${total === 1 ? "" : "s"} · ${enMetros(ancho)} de ancho × ${enMetros(alto)} de alto`;
};

export const lucesDe = (plano: Pick<Plano, "elementos">, soporte: Elemento) => colgadosDe(plano, soporte).filter(esLuz);
const mismaLuz = (a: Elemento, b: Elemento) => a.tipo === b.tipo && a.modeloComercial === b.modeloComercial && a.referencia === b.referencia
  && a.ancho === b.ancho && a.fondo === b.fondo && a.alto === b.alto;
/** Luces como esta en la misma estructura, de izquierda a derecha. */
export const lucesIguales = (plano: Plano, soporte: Elemento, e: Elemento) =>
  lucesDe(plano, soporte).filter(o => mismaLuz(o, e)).sort((a, b) => enEjesDe(soporte, a.x, a.y)[0] - enEjesDe(soporte, b.x, b.y)[0]);

/** Tramos de la estructura que no ocupa nada más que luces, en metros desde su centro. */
export function tramosLibres(plano: Plano, soporte: Elemento): [number, number][] {
  const medio = medioTramo(plano, soporte);
  const fijos = colgadosDe(plano, soporte).filter(e => !esLuz(e)).map(e => { const l = enEjesDe(soporte, e.x, e.y)[0], m = medioAncho(soporte, e); return [l - m, l + m]; }).sort((a, b) => a[0] - b[0]);
  const libres: [number, number][] = [];
  let desde = -medio;
  for (const [a, b] of [...fijos, [medio, medio]]) {
    if (a - desde > 1e-6) libres.push([desde, Math.min(a, medio)]);
    desde = Math.max(desde, b);
  }
  return libres;
}

/** Espacio mínimo entre luces al repartirlas, en metros. Valor de uso, no una norma. */
export const HUECO_LUCES = 0.05;

/** Posición de cada luz, en orden, con el mayor espacio posible entre ellas. Nada si no caben con el espacio mínimo. */
function repartirEn(tramos: readonly (readonly [number, number])[], anchos: readonly number[]): number[] | undefined {
  const llenar = (hueco: number) => {
    const grupos: number[][] = [];
    let i = 0;
    for (const [a, b] of tramos) {
      const grupo: number[] = [];
      for (let uso = hueco; i < anchos.length && uso + anchos[i] + hueco <= b - a + 1e-9; i++) { grupo.push(i); uso += anchos[i] + hueco; }
      grupos.push(grupo);
    }
    return i === anchos.length ? grupos : undefined;
  };
  let grupos = llenar(HUECO_LUCES), menor = HUECO_LUCES, mayor = Math.max(0, ...tramos.map(([a, b]) => b - a));
  if (!grupos) return undefined;
  for (let paso = 0; paso < 40; paso++) {
    const prueba = (menor + mayor) / 2, posible = llenar(prueba);
    if (posible) { grupos = posible; menor = prueba; } else mayor = prueba;
  }
  return grupos.flatMap((grupo, t) => {
    const [a, b] = tramos[t], hueco = (b - a - grupo.reduce((s, i) => s + anchos[i], 0)) / (grupo.length + 1);
    let borde = a;
    return grupo.map(i => { const centro = borde + hueco + anchos[i] / 2; borde += hueco + anchos[i]; return centro; });
  });
}

function colocarLuces(plano: Plano, soporte: Elemento, luces: Elemento[]): string | undefined {
  const tramos = tramosLibres(plano, soporte), anchos = luces.map(e => 2 * medioAncho(soporte, e));
  const lugares = repartirEn(tramos, anchos);
  if (!lugares) {
    const libre = tramos.reduce((s, [a, b]) => s + b - a, 0), pide = anchos.reduce((s, a) => s + a + HUECO_LUCES, HUECO_LUCES);
    const otros = colgadosDe(plano, soporte).filter(e => !esLuz(e));
    const ocupa = otros.length ? ` porque ahí también cuelga ${otros.map(nombre).join(" y ")}` : "";
    return pide > libre ? `No caben ${luces.length} luces ${deTramo(plano, soporte)}: quedan ${enMetros(libre)} libres${ocupa} y harían falta ${falta(pide)}.`
      : `No caben ${luces.length} luces ${deTramo(plano, soporte)}: los ${enMetros(libre)} libres están repartidos en ${tramos.length} tramos cortos${ocupa}.`;
  }
  const { x0, x1, y0, y1 } = limitesPlano(plano), puntos = lugares.map(largo => puntoGirado(soporte, largo, 0));
  if (puntos.some(([x, y]) => x < x0 || x > x1 || y < y0 || y > y1)) return "Parte de la estructura queda fuera del espacio del plano.";
  luces.forEach((e, i) => { [e.x, e.y] = puntos[i].map(v => Math.round(v * 1e6) / 1e6 + 0); });
  return undefined;
}

/** Reparte solo las luces en lo que dejan libre la pantalla y el PA. Devuelve el motivo si no caben, sin cambiar nada. */
export function repartirLuces(plano: Plano, soporte: Elemento): string | undefined {
  const luces = lucesDe(plano, soporte).sort((a, b) => enEjesDe(soporte, a.x, a.y)[0] - enEjesDe(soporte, b.x, b.y)[0]);
  return luces.length ? colocarLuces(plano, soporte, luces) : "Cuelga primero una luz de esta estructura.";
}

/**
 * Deja `cantidad` luces como `e` en su estructura y las reparte. Las nuevas son copias sin canales; al bajar la cantidad
 * se quitan las del final y se conserva `e`. Lanza el motivo si no caben, sin cambiar nada.
 */
export function cantidadDeLuces(plano: Plano, soporte: Elemento, e: Elemento, cantidad: number): { nuevas: Elemento[]; quitadas: Elemento[] } {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("Escribe cuántas luces quieres, desde 1.");
  const iguales = lucesIguales(plano, soporte, e), diferencia = cantidad - iguales.length;
  if (plano.elementos.length + diferencia > MAX_ELEMENTOS) throw new Error(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`);
  const quitadas = diferencia < 0 ? iguales.filter(o => o !== e).slice(diferencia) : [];
  const nuevas = Array.from({ length: Math.max(0, diferencia) }, (): Elemento => ({ ...e, id: uuid(), entradas: [] }));
  const largo = (o: Elemento) => enEjesDe(soporte, o.x, o.y)[0];
  const quedan = lucesDe(plano, soporte).filter(o => !quitadas.includes(o)).sort((a, b) => largo(a) - largo(b));
  quedan.splice(quedan.indexOf(iguales.filter(o => !quitadas.includes(o)).at(-1)!) + 1, 0, ...nuevas);
  const motivo = colocarLuces(plano, soporte, quedan);
  if (motivo) throw new Error(motivo);
  plano.elementos = [...plano.elementos.filter(o => !quitadas.includes(o)), ...nuevas];
  return { nuevas, quitadas };
}

/** Pares de luces vecinas que se tocan o se pisan en la misma estructura. */
export function lucesQueSeTocan(plano: Plano): { a: Elemento; b: Elemento; soporte: Elemento; metros: number }[] {
  return plano.elementos.filter(s => s.tipo === "truss").flatMap(soporte => {
    const luces = lucesDe(plano, soporte).map(e => ({ e, l: enEjesDe(soporte, e.x, e.y)[0], m: medioAncho(soporte, e) })).sort((a, b) => a.l - b.l);
    return luces.slice(1).flatMap(({ e, l, m }, i) => {
      const previa = luces[i], metros = previa.l + previa.m - (l - m);
      return metros > -0.01 ? [{ a: previa.e, b: e, soporte, metros: Math.max(0, metros) }] : [];
    });
  });
}
