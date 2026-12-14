import type { Escenario } from "./escenario.ts";
import { fuentesArreglo, fuentesInterferencia } from "./escenario_motor.ts";
import { mapaArreglo } from "./motor_arreglo.ts";
import { puntosDeMalla } from "./mapa.ts";
import { mapaVariasCajas } from "./mapa_multi.ts";
import { ErrorDeEntrada } from "./validacion.ts";

export function prepararMapa(e: Escenario, variante: "A" | "B") {
  const { zonaAudienciaId, espectro, modoSuma, tipo } = e.analisis;
  const zona = e.audiencia.find(z => z.id === zonaAudienciaId);
  if (tipo === "retardo" || !zona || !espectro || !modoSuma) {
    throw new ErrorDeEntrada("Mapa", "Elige interferencia o arreglo con zona de público y espectro.");
  }
  const { xs, ys } = puntosDeMalla(zona.malla);
  const origen = tipo === "arreglo"
    ? { tipo, fuentes: fuentesArreglo(e, variante) } as const
    : { tipo, fuentes: fuentesInterferencia(e, variante) } as const;
  const cantidad = origen.fuentes.length;
  if (cantidad > 64 || xs.length * ys.length > 40000 || xs.length * ys.length * cantidad > 250000) {
    throw new ErrorDeEntrada("Mapa", "Reduce el número de cajas o aumenta el paso de la malla.");
  }
  return {
    ...origen, malla: zona.malla, espectro, modo: modoSuma, velocidad: e.ambiente.velocidadSonido,
    xs: Array.from(xs), ys: Array.from(ys),
    escala: origen.fuentes.every(f => f.escala === "calibrada") ? "calibrada" : "relativa",
  };
}

export function mapaLocal(e: Escenario, variante: "A" | "B") {
  const datos = prepararMapa(e, variante);
  const { malla, espectro, modo, velocidad, xs, ys, escala } = datos;
  const mapa = datos.tipo === "arreglo"
    ? mapaArreglo(datos.fuentes, malla, espectro, modo, velocidad)
    : mapaVariasCajas(datos.fuentes, malla, espectro, modo, velocidad);
  const niveles = Array.from(mapa.niveles, n => Number.isNaN(n) ? null : n === -Infinity ? "nulo" as const : n);
  return { xs, ys, niveles, escala, frecuencia: mapa.frecuencia, modo, espectro };
}
