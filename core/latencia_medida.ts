// Latencia propia de cada caja, medida. Etapa 7.
//
// En una toma con lazo y una sola caja sonando, la llegada medida es: recorrido + procesado (DSP)
// de la caja. Restando la llegada geométrica del motor (r/c + τ) queda la «latencia aparente»
// (core/medicion.ts). Aquí se juntan las latencias aparentes de cada caja:
//   estimación = promedio;  incertidumbre = desviación estándar (n − 1);  n = número de tomas.
// Avisos (umbrales PROVISIONALES, a revisar con la prueba piloto):
//   - menos de 2 tomas: no hay con qué estimar la dispersión;
//   - dispersión de más de 0,1 ms: revisar posiciones, temperatura o la toma;
//   - promedio negativo: imposible físicamente; casi siempre son posiciones mal medidas.

import { copiarEscenario, exigirEscenario, type Escenario, type FuentePuntualEscenario } from "./escenario.ts";
import { compararLlegadas, type Medicion } from "./medicion.ts";
import { ErrorDeEntrada } from "./validacion.ts";

/** Dispersión a partir de la cual se pide revisar (s). Provisional. */
export const DISPERSION_MAXIMA = 0.0001;

export interface EstimacionLatencia {
  cajaId: string;
  /** Promedio de las latencias aparentes (s). */
  latencia: number;
  /** Desviación estándar (s); null con una sola toma. */
  incertidumbre: number | null;
  n: number;
  /** Puntos (receptores) donde se midió. */
  puntos: string[];
  minimo: number;
  maximo: number;
  avisos: string[];
}

export interface EstimacionLatencias {
  porCaja: EstimacionLatencia[];
  /** Tomas que no sirvieron y por qué (las mismas reglas de compararLlegadas). */
  omitidas: { tomaId: string; motivo: string }[];
}

const ms = (s: number) => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;

/** Estima la latencia propia de cada caja de la variante con las tomas de la sesión. */
export function estimarLatencias(m: Medicion, e: Escenario, cual: "A" | "B" = "A"): EstimacionLatencias {
  const r = compararLlegadas(m, e, cual);
  const grupos = new Map<string, typeof r.llegadas>();
  for (const x of r.llegadas) {
    if (!grupos.has(x.cajaId)) grupos.set(x.cajaId, []);
    grupos.get(x.cajaId)!.push(x);
  }
  const orden = e.variantes[cual]!.fuentes.map(f => f.id);
  const porCaja = [...grupos.entries()]
    .sort(([a], [b]) => orden.indexOf(a) - orden.indexOf(b))
    .map(([cajaId, xs]) => {
      const valores = xs.map(x => x.latenciaAparente);
      const n = valores.length;
      const latencia = valores.reduce((s, v) => s + v, 0) / n;
      const incertidumbre = n >= 2 ? Math.sqrt(valores.reduce((s, v) => s + (v - latencia) ** 2, 0) / (n - 1)) : null;
      const avisos: string[] = [];
      if (n < 2) avisos.push("Una sola toma: no se puede estimar la dispersión. Repite la toma o mide en otro punto.");
      if (incertidumbre !== null && incertidumbre > DISPERSION_MAXIMA) {
        avisos.push(`La dispersión (${ms(incertidumbre)}) pasa de 0,1 ms: revisa posiciones, temperatura o las tomas.`);
      }
      if (latencia < 0) avisos.push("La latencia sale negativa, algo imposible: casi siempre son posiciones mal medidas.");
      return {
        cajaId, latencia, incertidumbre, n, puntos: [...new Set(xs.map(x => x.punto))],
        minimo: Math.min(...valores), maximo: Math.max(...valores), avisos,
      };
    });
  return { porCaja, omitidas: r.omitidas };
}

/**
 * Devuelve un escenario NUEVO con la latencia propia medida de cada caja (en A y en B, por ID).
 * Rechaza latencias negativas: hay que revisar las posiciones antes de usarlas.
 */
export function aplicarLatencias(e: Escenario, est: EstimacionLatencias, nombreSesion: string): Escenario {
  exigirEscenario(e);
  if (!est.porCaja.length) throw new ErrorDeEntrada("Latencias", "Latencias: ninguna caja tiene tomas válidas para estimar su latencia.");
  for (const x of est.porCaja) {
    if (x.latencia < 0) {
      throw new ErrorDeEntrada("Latencias", `Latencias: la caja «${x.cajaId}» da ${ms(x.latencia)}, un valor negativo. Revisa las posiciones antes de llevarla al escenario.`);
    }
  }
  const nuevo = copiarEscenario(e);
  for (const v of [nuevo.variantes.A, nuevo.variantes.B]) {
    for (const f of v?.fuentes ?? []) {
      const x = est.porCaja.find(c => c.cajaId === f.id);
      if (!x || f.tipo !== "puntual") continue;
      const p = f as FuentePuntualEscenario;
      p.latenciaPropia = x.latencia;
      p.origenLatencia = "medicion";
      if (x.incertidumbre !== null) p.incertidumbreLatencia = x.incertidumbre;
      else delete p.incertidumbreLatencia;
    }
  }
  const texto = `Latencia propia medida en la sesión «${nombreSesion}»: ${est.porCaja.map(x => `${x.cajaId} ${ms(x.latencia)}${x.incertidumbre !== null ? ` ± ${ms(x.incertidumbre)}` : ""} (n = ${x.n})`).join("; ")}.`;
  nuevo.procedencia = {
    ...nuevo.procedencia,
    supuestos: [...nuevo.procedencia.supuestos.filter(s => !s.startsWith("Latencia propia medida en la sesión")), texto],
    referenciaTemporalComun: true,
  };
  return exigirEscenario(nuevo);
}
