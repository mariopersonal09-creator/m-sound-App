import { medidasIniciales, type Elemento } from "./stage-plot-modelo.ts";
import { sumar, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { figuraHumana, tramo, type PoseHumana } from "./stage-plot-humano.ts";

type Variante = NonNullable<Elemento["saxo"]>;
const boquilla: Vector = [0, -.109, 1.575];


// El instrumento se ancla por la punta de su boquilla. Ambas manos usan la misma
// transformación que las llaves, incluso cuando cambia el largo del tenor.
export function puntoDelSaxo([x, y, z]: Vector, saxo: Variante): Vector {
  const factor = saxo === "tenor" ? 1.23 : 1;
  const dx = (x + .35) * .32 * factor, dy = (y + .11) * .29 * factor, dz = (z - .95) * .73 * factor;
  return sumar(boquilla, [-.82 * dx + .57 * dy + .09 * dz, -.57 * dx - .82 * dy + .24 * dz, dz]);
}

export function figuraSaxofonista(e: Elemento, instrumento: Pieza[]) {
  const saxo = e.saxo ?? "alto";
  const contactos = [.70, .44].map(z => puntoDelSaxo([-.128,-.062,z], saxo));
  const brazos = [1, -1].map((lado, i) => ({
    mano: sumar(contactos[i], [lado*.018,-.013,.006]),
    muñeca: sumar(contactos[i], [lado > 0 ? .088 : -.060,lado > 0 ? -.025 : .056,.021]),
    codo: [lado*(lado > 0 ? .238 : .229),-.062,lado > 0 ? 1.185 : 1.115],
  })) as PoseHumana["brazos"];
  const persona = figuraHumana({ origen: [0,0], escala: [1,1,1], brazos, apariencia: e.musico?.apariencia });
  // La correa toca cuerpo e instrumento adrede.
  const ojal = puntoDelSaxo([-.13,.04,.61],saxo);
  const correa = [-1,1].map(lado => tramo([lado*.05,-.027,1.488],ojal,.009,.007,"#24272a"));
  const base = medidasIniciales("saxofonista");
  const escalar = ([x,y,z]: Vector): Vector => [x * e.ancho / base.ancho, y * e.fondo / base.fondo, z * e.alto / base.alto];
  const escalarPieza = (p: Pieza): Pieza => ({ ...p, vertices: p.vertices.map(escalar) });
  return {
    cuerpo: persona.cuerpo.map(escalarPieza), manos: persona.manos.map(escalarPieza), correa: correa.map(escalarPieza),
    instrumento: instrumento.map(p => ({ ...p, vertices: p.vertices.map(v => escalar(puntoDelSaxo(v,saxo))) })),
    coronilla: escalar(persona.coronilla), boca: escalar(persona.boca), boquilla: escalar(boquilla),
    manosCentro: brazos.map(b => escalar(b.mano)), contactos: contactos.map(escalar), asiento: [], baquetas: [], puntas: undefined,
  };
}
