// Asistente (Etapa 5B): convierte una pregunta escrita en una ORDEN con reglas fijas, sin IA
// (decisión D1, opción a). Ver docs/asistente.md.
//
// Reglas (en este orden):
// 1. Se normaliza el texto: minúsculas, sin tildes, solo letras y números separados por espacios.
// 2. Se buscan los receptores del escenario por su nombre o su ID, como palabras completas.
// 3. Acción «alinear_en» si aparece una palabra que empieza por «aline», «iguala» o «sincroniz».
//    El receptor OBJETIVO es el que se nombra DESPUÉS de esa palabra; los demás nombrados se
//    destacan en la tabla. «¿Qué pasa al frente y al fondo si alineo las cajas en el centro?»
//    → alinear en «centro», destacando «frente» y «fondo».
// 4. Acción «evaluar_ab» si aparece «compar», «evalu» o «reproduc» junto con «a y b», «ab»,
//    «variante» o «variantes».
// 5. Si no hay acción, si no hay objetivo o si hay más de uno, NO se adivina: se pide escoger en
//    el menú y se dice por qué. Un punto que no es un receptor tampoco se adivina (decisión D4).

import type { Orden } from "./asistente_orden.ts";

export type Interpretacion =
  | { tipo: "orden"; orden: Orden }
  | { tipo: "menu"; motivo: string };

/** Minúsculas, sin tildes ni signos; palabras separadas por un espacio. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9ñ]+/g, " ").trim();
}

interface Mencion { receptorId: string; posicion: number }

function menciones(palabras: string[], receptores: { id: string; nombre: string }[]): Mencion[] {
  const encontradas: Mencion[] = [];
  for (const r of receptores) {
    const frases = [...new Set([normalizar(r.nombre), normalizar(r.id)])].filter(Boolean).map(f => f.split(" "));
    for (const frase of frases) {
      for (let i = 0; i + frase.length <= palabras.length; i++) {
        if (frase.every((p, k) => palabras[i + k] === p)) encontradas.push({ receptorId: r.id, posicion: i });
      }
    }
  }
  return encontradas.sort((a, b) => a.posicion - b.posicion);
}

const unicos = (lista: string[]) => [...new Set(lista)];

/** Interpreta la pregunta. Nunca lanza: si no entiende, pide el menú y explica por qué. */
export function interpretar(texto: string, receptores: { id: string; nombre: string }[]): Interpretacion {
  const palabras = normalizar(texto ?? "").split(" ").filter(Boolean);
  if (palabras.length === 0) return { tipo: "menu", motivo: "La pregunta está vacía." };
  const nombrados = menciones(palabras, receptores);
  const nombre = (id: string) => receptores.find(r => r.id === id)?.nombre ?? id;

  const verbo = palabras.findIndex(p => p.startsWith("aline") || p.startsWith("iguala") || p.startsWith("sincroniz"));
  if (verbo >= 0) {
    const despues = unicos(nombrados.filter(m => m.posicion > verbo).map(m => m.receptorId));
    if (despues.length === 0) {
      return { tipo: "menu", motivo: "Entendí «alinear», pero no encontré en qué receptor. Escógelo en el menú." };
    }
    if (despues.length > 1) {
      return { tipo: "menu", motivo: `Entendí «alinear», pero nombraste varios receptores después: ${despues.map(nombre).join(", ")}. Escoge uno en el menú.` };
    }
    const receptorId = despues[0];
    const destacar = unicos(nombrados.map(m => m.receptorId)).filter(id => id !== receptorId);
    return { tipo: "orden", orden: { accion: "alinear_en", receptorId, ...(destacar.length ? { destacar } : {}), origen: "texto", texto } };
  }

  const pideComparar = palabras.some(p => p.startsWith("compar") || p.startsWith("evalu") || p.startsWith("reproduc"));
  const unido = ` ${palabras.join(" ")} `;
  const nombraAB = unido.includes(" a y b ") || palabras.includes("ab") || palabras.some(p => p.startsWith("variante"));
  if (pideComparar && nombraAB) {
    const destacar = unicos(nombrados.map(m => m.receptorId));
    return { tipo: "orden", orden: { accion: "evaluar_ab", ...(destacar.length ? { destacar } : {}), origen: "texto", texto } };
  }

  return { tipo: "menu", motivo: "No reconozco la acción. Puedo «alinear en» un receptor o «comparar A y B». Escoge en el menú." };
}
