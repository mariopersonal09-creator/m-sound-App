// Servicios de los escenarios .msound.json (páginas Escenario, Asistente y Visor 3D): leer,
// escribir, reproducir sus cifras A/B y proponer una B alineada en un receptor.

import { escribirEscenario, leerEscenario, type Escenario } from "../core/escenario.ts";
import { alinearEscenario, fuentesInterferencia, reproducirArregloAB, reproducirRetardoAB } from "../core/escenario_motor.ts";
import { nivelEnBanda, sumaEnPunto, type ModoSuma } from "../core/interferencia.ts";
import type { Punto3D } from "../core/geometria.ts";

/** Lee el texto de un archivo: devuelve el escenario (migrado si era de una versión anterior) o la lista de errores. */
export const abrir = (texto: string) => leerEscenario(texto);

/** Texto del archivo .msound.json para descargar. */
export const escribir = (e: Escenario) => escribirEscenario(e);

/** Cifras A/B según el tipo de análisis del escenario. */
export function reproducir(e: Escenario) {
  if (e.analisis.tipo === "retardo") return { tipo: "retardo" as const, retardo: reproducirRetardoAB(e) };

  if (e.analisis.tipo === "interferencia") {
    const esp = e.analisis.espectro!, modo = e.analisis.modoSuma!, c = e.ambiente.velocidadSonido;
    const variantes = (["A", "B"] as const).filter(v => e.variantes[v]);
    const fuentes = Object.fromEntries(variantes.map(v => [v, fuentesInterferencia(e, v)]));
    const nivel = (v: "A" | "B", punto: Punto3D, m: ModoSuma) => (esp.tipo === "frecuencia"
      ? sumaEnPunto(fuentes[v], punto, esp.frecuencia, m, c)
      : nivelEnBanda(fuentes[v], punto, esp.banda, m, esp.excitacion, c));
    const filas = e.receptores.map(r => ({
      receptor: r.nombre,
      niveles: variantes.map(v => ({ variante: v, coherente: nivel(v, r.posicion, "coherente").nivel, incoherente: nivel(v, r.posicion, "incoherente").nivel })),
      diferencia: variantes.length === 2 ? nivel("B", r.posicion, modo).nivel - nivel("A", r.posicion, modo).nivel : undefined,
    }));
    const muestra = nivel("A", e.receptores[0].posicion, modo);
    return {
      tipo: "interferencia" as const, variantes, espectro: esp, modo, filas,
      procedencia: { ...muestra.procedencia, supuestos: [...muestra.procedencia.supuestos, ...e.procedencia.supuestos] },
    };
  }

  if (!e.variantes.B) return { tipo: "arreglo" as const, comparacion: undefined };
  return { tipo: "arreglo" as const, comparacion: reproducirArregloAB(e) };
}

/** Propone B: los retardos que alinean todas las cajas en el receptor elegido, y sus cifras. */
export function alinear(e: Escenario, receptorId: string) {
  const propuesta = alinearEscenario(e, receptorId, "menu");
  return { propuesta, retardo: reproducirRetardoAB(propuesta) };
}
