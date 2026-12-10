// Asistente (Etapa 5B): supuestos, cuánto pesa cada uno y qué medición lo resolvería.
//
// Todo es cálculo determinista, no opinión:
// - SENSIBILIDAD: se vuelve a ejecutar la misma orden con una entrada perturbada y se mide
//   cuánto cambian el retardo añadido y las separaciones. Cotas por defecto (decisión D7,
//   editables): c ±1,2 m/s (unos ±2 °C) y ±0,05 m en cada posición, una a la vez y en x, y, z.
// - Lo que no tiene cota (latencia propia, fase, polaridad) se dice así; no se inventa un número.
// - NULO IDEAL entre dos llegadas de igual amplitud: f = 1/(2·Δt) (primer nulo, sección 9 de
//   formulas.md). Es un modelo: queda «pendiente de medición». No se clasifica como eco
//   (decisión D6: falta una fuente para ese umbral).

import { ejecutarOrden } from "./asistente_ejecutor.ts";
import { TOLERANCIA, UMBRAL_INVESTIGACION, type Orden, type RespuestaAsistente } from "./asistente_orden.ts";
import { copiarEscenario, type Escenario, type FuentePuntualEscenario } from "./escenario.ts";
import { exigirNoNegativo } from "./validacion.ts";

export type OrigenSupuesto = "motor" | "escenario" | "asistente";

export interface Supuesto {
  texto: string;
  origen: OrigenSupuesto;
}

export interface Sensibilidad {
  supuesto: string;
  perturbacion: string;
  /** Mayor cambio del retardo añadido a alguna caja (s); null si no se puede acotar. */
  efectoAjuste: number | null;
  /** Mayor cambio de la separación en B en algún receptor (s); null si no se puede acotar. */
  efectoSeparacion: number | null;
  /** El efecto pasa de 0,5 ms; null si no se puede acotar. */
  superaUmbral: boolean | null;
}

export interface Medicion {
  incertidumbre: string;
  medicion: string;
  referencia: string;
}

export interface NuloIdeal {
  receptorId: string;
  /** s */
  separacion: number;
  /** Hz; null si no hay dos llegadas separadas (empate) o si hay más de dos cajas. */
  frecuencia: number | null;
  nota: string;
}

export interface Analisis {
  supuestos: Supuesto[];
  sensibilidad: Sensibilidad[];
  /** Ordenadas: primero lo que no se puede acotar, luego lo que pasa de 0,5 ms, luego el resto. */
  mediciones: Medicion[];
  nulos: NuloIdeal[];
}

export interface Cotas {
  /** m/s */
  velocidad: number;
  /** m */
  posicion: number;
}

export const COTAS_DEFECTO: Cotas = { velocidad: 1.2, posicion: 0.05 };

/** Número con coma decimal, como se escribe en Colombia. */
const es = (x: number) => String(x).replace(".", ",");

/** Tabla fija supuesto → medición (con su referencia en el proyecto). */
export const MEDICIONES: Readonly<Record<"latencia" | "posiciones" | "velocidad" | "nulo" | "polaridad", Medicion>> = Object.freeze({
  latencia: {
    incertidumbre: "Latencia propia de cada caja (o la diferencia entre ellas)",
    medicion: "Medir cada caja sola en el mismo punto, con referencia temporal común, y restar las primeras llegadas.",
    referencia: "impulsoConReferenciaComun (Etapa 2) y docs/ensayo_dbr12/hoja_de_campo.md",
  },
  posiciones: {
    incertidumbre: "Posiciones de las cajas y de los receptores",
    medicion: "Medir x, y, z con cinta o medidor láser hasta el centro acústico, en los ejes del proyecto.",
    referencia: "docs/ensayo_dbr12_p2.md, «Datos que faltan»",
  },
  velocidad: {
    incertidumbre: "Velocidad del sonido",
    medicion: "Medir la temperatura del aire en el lugar; c ≈ 331,3 + 0,606·T.",
    referencia: "core/onda.ts (velocidadSonidoPorTemperatura)",
  },
  nulo: {
    incertidumbre: "Nulo predicho entre las cajas",
    medicion: "Tomas A, B y A+B con referencia común, cortadas antes de la primera reflexión, y comparación por bandas.",
    referencia: "core/comparacion.ts (compararPorBandas) y docs/ensayo_dbr12_p2.md",
  },
  polaridad: {
    incertidumbre: "Polaridad y fase propia de cada caja",
    medicion: "Comparar el signo del primer pico de cada caja sola, con la misma referencia temporal.",
    referencia: "docs/ensayo_dbr12/preguntas_abiertas.md",
  },
});

const cambios = (base: RespuestaAsistente, otra: RespuestaAsistente) => ({
  ajuste: Math.max(...base.ajustes.map((a, k) => Math.abs(otra.ajustes[k].anadido - a.anadido))),
  separacion: Math.max(...base.filas.map((f, k) => Math.abs(otra.filas[k].separacionDespues - f.separacionDespues))),
});

/** Ejecuta la orden con cada variante perturbada y se queda con el mayor efecto. */
function peorCaso(e: Escenario, orden: Orden, base: RespuestaAsistente, perturbar: ((copia: Escenario) => void)[]) {
  let ajuste = 0, separacion = 0;
  for (const p of perturbar) {
    const copia = copiarEscenario(e);
    p(copia);
    const c = cambios(base, ejecutarOrden(copia, orden).respuesta);
    ajuste = Math.max(ajuste, c.ajuste);
    separacion = Math.max(separacion, c.separacion);
  }
  return { ajuste, separacion };
}

/** Analiza la respuesta de una orden: supuestos, sensibilidad, mediciones sugeridas y nulos ideales. */
export function analizar(e: Escenario, orden: Orden, cotas: Cotas = COTAS_DEFECTO): Analisis {
  exigirNoNegativo(cotas.velocidad, "Cota de la velocidad del sonido (m/s)");
  exigirNoNegativo(cotas.posicion, "Cota de las posiciones (m)");
  const { escenario: B, respuesta } = ejecutarOrden(e, orden);

  // --- supuestos, sin repetir ---
  const vistos = new Set<string>();
  const supuestos: Supuesto[] = [];
  const anadir = (texto: string, origen: OrigenSupuesto) => { if (!vistos.has(texto)) { vistos.add(texto); supuestos.push({ texto, origen }); } };
  for (const s of e.procedencia.supuestos) anadir(s, "escenario");
  for (const s of respuesta.procedencia.supuestos) if (!e.procedencia.supuestos.includes(s)) anadir(s, "motor");
  if (orden.origen === "texto") {
    const r = e.receptores.find(x => x.id === orden.receptorId);
    anadir(`La pregunta se interpretó como «${orden.accion === "alinear_en" ? `alinear en ${r?.nombre ?? orden.receptorId}` : "comparar A y B"}».`, "asistente");
  }
  // Etapa 7: ¿todas las cajas tienen latencia propia MEDIDA con su incertidumbre?
  const puntuales = e.variantes.A.fuentes.filter((f): f is FuentePuntualEscenario => f.tipo === "puntual");
  const latenciasMedidas = puntuales.length > 0 && puntuales.every(f => f.origenLatencia === "medicion" && f.incertidumbreLatencia !== undefined);
  if (respuesta.base === "medicion") {
    const r = e.receptores.find(x => x.id === orden.receptorId);
    anadir(`El ajuste se calculó con las llegadas medidas en ${r?.nombre ?? orden.receptorId}, no con la geometría.`, "asistente");
  }
  if (!latenciasMedidas) anadir("Las cajas tienen la misma latencia propia (no está medida).", "asistente");

  // --- sensibilidad ---
  const c = e.ambiente.velocidadSonido;
  const sensC = peorCaso(e, orden, respuesta, [+1, -1].map(s => (x: Escenario) => {
    x.ambiente = { ...x.ambiente, velocidadSonido: c + s * cotas.velocidad, origenVelocidad: "fijada" };
    delete x.ambiente.temperaturaC;
  }));
  const moverPunto: ((x: Escenario) => void)[] = [];
  const ejes = ["x", "y", "z"] as const;
  for (const signo of [+1, -1]) for (const eje of ejes) {
    e.variantes.A.fuentes.forEach((_, k) => moverPunto.push(x => {
      for (const v of [x.variantes.A, x.variantes.B]) { const f = v?.fuentes[k]; if (f?.tipo === "puntual") f.posicion[eje] += signo * cotas.posicion; }
    }));
    e.receptores.forEach((_, k) => moverPunto.push(x => { x.receptores[k].posicion[eje] += signo * cotas.posicion; }));
  }
  const sensP = peorCaso(e, orden, respuesta, moverPunto);
  const fila = (supuesto: string, perturbacion: string, s: { ajuste: number; separacion: number }): Sensibilidad => ({
    supuesto, perturbacion, efectoAjuste: s.ajuste, efectoSeparacion: s.separacion,
    superaUmbral: Math.max(s.ajuste, s.separacion) > UMBRAL_INVESTIGACION,
  });
  const sinCota = (supuesto: string, perturbacion: string): Sensibilidad =>
    ({ supuesto, perturbacion, efectoAjuste: null, efectoSeparacion: null, superaUmbral: null });
  // Con latencias medidas: se mueve cada una ± su desviación, una caja a la vez.
  const sensL = latenciasMedidas
    ? peorCaso(e, orden, respuesta, [+1, -1].flatMap(s => puntuales.map(f => (x: Escenario) => {
      for (const v of [x.variantes.A, x.variantes.B]) {
        const g = v?.fuentes.find(y => y.id === f.id);
        if (g?.tipo === "puntual") g.latenciaPropia = Math.max(0, (g.latenciaPropia ?? 0) + s * (f.incertidumbreLatencia ?? 0));
      }
    })))
    : undefined;
  const sensibilidad: Sensibilidad[] = [
    fila(`Velocidad del sonido ${es(c)} m/s`, `±${es(cotas.velocidad)} m/s`, sensC),
    fila("Posición de cada caja y cada receptor", `±${es(cotas.posicion)} m en x, y o z, un punto a la vez`, sensP),
    sensL
      ? fila("Latencia propia medida de cada caja", "± su desviación medida, una caja a la vez", sensL)
      : sinCota("Latencia propia igual en todas las cajas", "Sin cota conocida: no se puede acotar"),
    sinCota("Fase propia y polaridad", "Sin dato: no cambia las llegadas, sí el nulo"),
  ];

  // --- mediciones, ordenadas por lo que más pesa ---
  const orden_ = [
    ...(latenciasMedidas ? [] : [MEDICIONES.latencia]), MEDICIONES.polaridad,
    ...(sensP.ajuste > UMBRAL_INVESTIGACION || sensP.separacion > UMBRAL_INVESTIGACION ? [MEDICIONES.posiciones] : []),
    ...(sensC.ajuste > UMBRAL_INVESTIGACION || sensC.separacion > UMBRAL_INVESTIGACION ? [MEDICIONES.velocidad] : []),
  ];
  const resto = [MEDICIONES.posiciones, MEDICIONES.velocidad, MEDICIONES.nulo, MEDICIONES.latencia].filter(m => !orden_.includes(m));
  const mediciones = [...orden_, ...resto];

  // --- nulos ideales en B ---
  const dosCajas = B.variantes.B!.fuentes.length === 2;
  const pendiente = e.procedencia.referenciaTemporalComun
    ? "Modelo ideal: igual amplitud y fase propia 0."
    : "Modelo ideal sin fase común medida: pendiente de medición.";
  const nulos = respuesta.filas.map(f => ({
    receptorId: f.receptorId, separacion: f.separacionDespues,
    frecuencia: dosCajas && f.separacionDespues > TOLERANCIA ? 1 / (2 * f.separacionDespues) : null,
    nota: !dosCajas ? "Con más de dos cajas no hay un único primer nulo." : f.separacionDespues <= TOLERANCIA ? "Llegan a la vez: no hay peine por tiempo." : pendiente,
  }));

  return { supuestos, sensibilidad, mediciones, nulos };
}
