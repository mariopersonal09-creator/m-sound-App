import type { Pieza } from "./stage-plot-equipo.ts";
import type { Juntas } from "./stage-plot-figura.ts";
import { escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { tramo } from "./stage-plot-humano.ts";
import type { Ajuste, Interpretacion } from "./stage-plot-modelo.ts";

/** Una sola corrección alimenta la figura de respaldo y las metas del esqueleto.
 * La manga no se desplaza. La influencia crece desde la muñeca hasta la palma. */
export function ajustarManos(j: Juntas, ajuste: Interpretacion) {
  for (const [i, lado] of (["izquierda", "derecha"] as const).entries()) {
    const palma: Vector = [ajuste[`${lado}X`] ?? 0, ajuste[`${lado}Y`] ?? 0, ajuste[`${lado}Z`] ?? 0];
    let numero = 0;
    for (const p of j.manos[i] ?? []) {
      const dedo = p.pulgar ? 0 : p.yema ? ++numero : undefined;
      const dz = dedo === undefined ? 0 : ajuste[`${lado}${dedo}` as Ajuste];
      if (!palma.some(Boolean) && !dz) continue;
      const n = p.anilloSuave ?? 10, ultimo = Math.max(1, p.vertices.length / n - 1);
      p.vertices = p.vertices.map((v,k) => {
        const t = Math.min(1, Math.hypot(...restar(v,j.muñecas[i])) / (.078 * j.s));
        const r = sumar(v, escalar(palma, t*t*(3-2*t) / 1000));
        const f = Math.min(1, Math.floor(k/n) / ultimo);
        r[2] += (dz ?? 0) * f*f*(3-2*f) / 1000;
        return r;
      });
    }
  }
}

export function objetivoMicro(j: Juntas, ajuste: Interpretacion, instrumento: Pieza[]) {
  const centro = ([a,b]: Vector[]) => escalar(sumar(a,b),.5);
  const punto = ajuste.micro;
  let objetivo = j.boca;
  if (punto === "traste12" || punto === "roseta" || punto === "puente") {
    if (!j.guitarra) throw new Error("Faltan las referencias de la guitarra.");
    objetivo = j.guitarra[punto];
  }
  if (ajuste.micro === "pecho") objetivo = sumar(centro(j.hombros), [0,-.10*j.s,-.10*j.s]);
  if (ajuste.micro === "instrumento") {
    // Pequeña zona del instrumento más próxima al centro de ambas manos.
    const referencia = centro(j.muñecas);
    let distancia = Infinity;
    for (const p of instrumento) for (const v of p.vertices) {
      const d = Math.hypot(...restar(v,referencia));
      if (d < distancia) { objetivo = v; distancia = d; }
    }
  }
  const capsula = sumar(objetivo, [(ajuste.lateral ?? 0)/100, -(ajuste.distancia ?? 10)/100, (ajuste.altura ?? 0)/100]);
  capsula[2] = Math.max(.08,capsula[2]);
  return { capsula, objetivo };
}


/** Jirafa visual solidaria con el puesto. Se dibuja también en planta. */
export function microDeReferencia(j: Juntas, ajuste: Interpretacion, instrumento: Pieza[]): Pieza[] {
  const { capsula, objetivo } = objetivoMicro(j,ajuste,instrumento);
  const eje = unidad(restar(capsula,objetivo));
  const mango = sumar(capsula,escalar(eje,.16)), clip = sumar(capsula,escalar(eje,.115));
  const base: Vector = [clip[0]+(clip[0] >= j.pelvis[0] ? .32 : -.32), clip[1]-.22, .035];
  const codo: Vector = [base[0],base[1],Math.max(.12,clip[2]-.22)];
  const metal = "#444d55";
  return [
    ...[0,2*Math.PI/3,4*Math.PI/3].map(a => tramo(base,sumar(base,[.18*Math.cos(a),.18*Math.sin(a),-.027]),.008,.008,metal)),
    tramo(base,codo,.012,.010,metal), tramo(codo,clip,.009,.008,metal),
    tramo(mango,capsula,.012,.018,"#292f36"),
    tramo(sumar(capsula,escalar(eje,.032)),capsula,.025,.023,"#a7b3bc"),
  ];
}
