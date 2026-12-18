import { medidasIniciales, type Elemento } from "./stage-plot-modelo.ts";
import { sumar, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { puntoHombro, figuraHumana, tramo, type PoseHumana } from "./stage-plot-humano.ts";
import { inclinarTorso, posturaEscena } from "./stage-plot-postura.ts";
import { opcionesCodo } from "./stage-plot-poses.ts";

type Variante = NonNullable<Elemento["saxo"]>;
const boquilla: Vector = [0, -.109, 1.575];

// Eje del tubo en coordenadas del instrumento, a la altura z (de [-.17,.04,.82] a [-.13,.04,.27]).
const ejeDelTubo = (z: number) => [-.13 - (z - .27) / .55 * .04, .04];

// Las llaves y los dedos van en la cara del tubo opuesta a la boquilla: con el saxo en las
// manos esa cara mira al público, no al pecho del músico.
export function alFrenteDelTubo([x, y, z]: Vector): Vector {
  const [cx, cy] = ejeDelTubo(z);
  return [2 * cx - x, 2 * cy - y, z];
}

// Giro de la culata y el pabellón alrededor del pie del tubo, para que la campana quede delante
// y a la derecha del cuerpo del saxo, como se ve desde el público.
export const giroDelPabellon = 50;


// El instrumento se ancla por la punta de su boquilla. Ambas manos usan la misma
// transformación que las llaves, incluso cuando cambia el largo del tenor.
export function puntoDelSaxo([x, y, z]: Vector, saxo: Variante): Vector {
  const factor = saxo === "tenor" ? 1.23 : 1;
  const dx = (x + .35) * .32 * factor, dy = (y + .11) * .29 * factor, dz = (z - .95) * .73 * factor;
  return sumar(boquilla, [-.82 * dx + .57 * dy + .09 * dz, -.57 * dx - .82 * dy + .24 * dz, dz]);
}

export function figuraSaxofonista(e: Elemento, instrumento: Pieza[],detalle=false) {
  const postura=detalle ? posturaEscena(e.tipo) : undefined;
  const saxo = e.saxo ?? "alto";
  const contactos = [.70, .44].map(z => puntoDelSaxo(alFrenteDelTubo([-.128,-.062,z]), saxo));
  const brazos = [1, -1].map((lado, i) => {
    const mano = sumar(contactos[i], [lado*.018,-.013,.006]);
    const muñeca = sumar(contactos[i], [lado > 0 ? .088 : -.078,lado > 0 ? -.025 : .056,.021]);
    const [codo] = opcionesCodo(puntoHombro(lado,e.musico?.apariencia,false,0,postura), muñeca, [lado*.4,.1,-1], 1);
    return { mano, muñeca, codo };
  }) as PoseHumana["brazos"];
  const persona = figuraHumana({ origen: [0,0], escala: [1,1,1], brazos, postura, conBoquilla: true, apariencia: e.musico?.apariencia });
  // La correa toca cuerpo e instrumento adrede.
  const ojal = puntoDelSaxo([-.13,.04,.61],saxo);
  const correa = [-1,1].map(lado => {
    const cuello:Vector=[lado*.05,-.027,1.488];
    return tramo(postura ? inclinarTorso(cuello,postura) : cuello,ojal,.009,.007,"#24272a");
  });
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
