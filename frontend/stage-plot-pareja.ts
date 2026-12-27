// Los dos lados de un PA: dos line arrays que se recuerdan entre sí (`parejaDe`) y se pueden editar juntos.
// La unión vale solo si es mutua. Abrir un plano nunca la crea: nace al duplicar al lado opuesto, al agregar un
// sistema de PA o cuando quien edita la elige.

import { colgar, soporteDe } from "./stage-plot-colgado.ts";
import { aplicarArreglo, clonarArreglo, type ArregloLineal } from "./stage-plot-line-array.ts";
import { pisoEn, type Elemento, type Plano } from "./stage-plot-modelo.ts";

type ConElementos = Pick<Plano, "elementos">;

export function parejaDe(plano: ConElementos, e: Elemento | undefined): Elemento | undefined {
  if (!e?.arreglo || !e.parejaDe) return undefined;
  return plano.elementos.find(otro => otro.id === e.parejaDe && otro !== e && otro.arreglo && otro.parejaDe === e.id);
}

export function separarPareja(plano: ConElementos, e: Elemento) {
  const otro = parejaDe(plano, e);
  if (otro) delete otro.parejaDe;
  delete e.parejaDe;
}

/** Une dos arreglos como lados del mismo PA y suelta la pareja que tuvieran antes. */
export function unirPareja(plano: ConElementos, a: Elemento, b: Elemento) {
  if (a === b || !a.arreglo || !b.arreglo) throw new Error("La pareja se forma con dos line arrays distintos.");
  separarPareja(plano, a);
  separarPareja(plano, b);
  a.parejaDe = b.id;
  b.parejaDe = a.id;
}

/** El arreglo y, si se pide y existe, su pareja. */
export function ladosDe(plano: ConElementos, e: Elemento, ambos: boolean): Elemento[] {
  const otro = ambos ? parejaDe(plano, e) : undefined;
  return otro ? [e, otro] : [e];
}

/** Aplica el mismo cambio a cada lado. Si uno no lo admite, todos quedan como estaban y se lanza el motivo. */
export function editarLados(lados: Elemento[], cambiar: (lado: Elemento) => string | undefined): string | undefined {
  const antes = lados.map(lado => ({ ...lado }));
  const avisos = new Set<string>();
  for (const lado of lados) {
    try {
      const aviso = cambiar(lado);
      if (aviso) avisos.add(aviso);
    } catch (fallo) {
      lados.forEach((e, i) => {
        for (const clave of Object.keys(e)) if (!(clave in antes[i])) delete (e as unknown as Record<string, unknown>)[clave];
        Object.assign(e, antes[i]);
      });
      const motivo = fallo instanceof Error ? fallo.message : "Revisa los datos del line array.";
      throw new Error(lados.length > 1 ? `${lado.etiqueta.trim() || "Un lado"}: ${motivo} No cambió ninguno de los dos lados.` : motivo);
    }
  }
  return [...avisos].join(" ") || undefined;
}

const enMetros = (valor: number) => valor.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Cambia el arreglo de un line array y recalcula su huella. Un volado conserva la altura de su borde superior; si no cabe, sube y devuelve el aviso. */
export function cambiarArreglo(plano: Plano, elemento: Elemento, arreglo: ArregloLineal): string | undefined {
  const borde = elemento.z + elemento.alto;
  const volado = elemento.arreglo?.montaje === "volado" && arreglo.montaje === "volado";
  elemento.arreglo = arreglo;
  aplicarArreglo(elemento);
  if (!volado) return undefined;
  const z = Math.round((borde - elemento.alto) * 1000) / 1000, piso = pisoEn(plano, elemento.x, elemento.y);
  elemento.z = Math.max(piso, z);
  if (z < piso) return `El arreglo mide ${enMetros(elemento.alto)} m y tocaba el piso: su borde superior subió a ${enMetros(piso + elemento.alto)} m.`;
  return undefined;
}

/** Cambia cajas, ángulos o medidas en cada lado. Lo colgado sigue pegado a su estructura; si no cabe, no cambia nada. */
export const editarArreglos = (plano: Plano, lados: Elemento[], cambio: (arreglo: ArregloLineal) => ArregloLineal) =>
  editarLados(lados, lado => {
    const aviso = cambiarArreglo(plano, lado, cambio(clonarArreglo(lado.arreglo!)));
    const soporte = soporteDe(plano, lado);
    if (!soporte) return aviso;
    const motivo = colgar(plano, lado, soporte);
    if (motivo) throw new Error(motivo);
    return undefined;
  });
