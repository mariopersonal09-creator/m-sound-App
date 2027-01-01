// Nombres de canal para la consola: un archivo de texto neutro, sin inventar el formato propio de cada marca.

import { etiquetaElemento, listaCanales, pieDelElemento, tipos, type Plano } from "./stage-plot-modelo.ts";
import { idiomaActual, pieEnDocumento } from "./stage-plot-idioma.ts";

/** Lo que cabe en la pantalla de una consola común. */
export const LARGO_NOMBRE_CONSOLA = 12;

/** «Guitarra eléctrica 2» → «Guit elec 2»: recorta cada palabra por igual y conserva el final que distingue un canal de otro. */
export function nombreCorto(nombre: string, largo = LARGO_NOMBRE_CONSOLA): string {
  // Muchas consolas no muestran tildes ni eñes.
  const limpio = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim();
  if (limpio.length <= largo) return limpio;
  const palabras = limpio.split(" ");
  // La última suele decir cuál es («L», «2», «arriba»): se conserva y se recortan las otras.
  const ultima = palabras.length > 1 && palabras.at(-1)!.length <= 3 ? palabras.pop()! : "";
  const sitio = largo - (ultima ? ultima.length + 1 : 0);
  const cada = Math.max(2, Math.floor((sitio - (palabras.length - 1)) / palabras.length));
  let corto = palabras.map(p => p.slice(0, cada)).join(" ").slice(0, sitio).trim();
  if (palabras.length === 1) corto = palabras[0].slice(0, sitio);
  return ultima ? `${corto} ${ultima}` : corto;
}

/** Mezclas que piden un canal: «M1, M3». */
export const mezclasDelCanal = (plano: Plano, canal: number): string =>
  (plano.salidas ?? []).flatMap((s, i) => s.canales?.includes(canal) ? [`M${i + 1}`] : []).join(", ");

export function csvDeConsola(plano: Plano): string {
  const en = idiomaActual() === "en";
  const celda = (v: string | number) => typeof v === "number" ? String(v) : `"${(/^[=+\-@\t\r]/.test(v) ? "'" : "") + v.replaceAll('"', '""')}"`;
  const ocupados = new Map<number, (string | number)[]>();
  for (const { elemento, entrada } of listaCanales(plano)) {
    if (ocupados.has(entrada.canal)) continue;
    const nombre = entrada.senal.trim() || etiquetaElemento(elemento), pie = entrada.pie ?? pieDelElemento(elemento);
    ocupados.set(entrada.canal, [entrada.canal, nombreCorto(nombre), nombre, entrada.microfono ?? (tipos[elemento.tipo].grupo === "microfonia" ? elemento.modeloComercial ?? "" : ""), entrada.fantasma ? en ? "Yes" : "Sí" : "", pie ? pieEnDocumento(pie) : "", mezclasDelCanal(plano, entrada.canal)]);
  }
  const ultimo = Math.max(0, ...ocupados.keys(), ...plano.canalesVacios ?? []);
  const titulos = en ? ["Channel", "Short name", "Name", "Microphone", "48V", "Stand", "Mixes"] : ["Canal", "Nombre corto", "Nombre", "Micrófono", "48 V", "Pie", "Mezclas"];
  const filas = [titulos];
  // Los canales sin uso van en blanco para que cada renglón coincida con el de la consola.
  const cuerpo = Array.from({ length: ultimo }, (_, i) => ocupados.get(i + 1) ?? [i + 1, "", "", "", "", "", ""]);
  return "\ufeff" + [...filas, ...cuerpo].map(fila => fila.map(celda).join(";")).join("\r\n") + "\r\n";
}
