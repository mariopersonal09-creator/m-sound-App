import { medidasIniciales, type Elemento } from "./stage-plot-modelo.ts";
import { escalar as escalar3, sumar, type Vector } from "./stage-plot-espacio.ts";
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
export const giroDelPabellon = 60;


// El instrumento se ancla por la punta de su boquilla. Ambas manos usan la misma
// transformación que las llaves, incluso cuando cambia el largo del tenor.
export function puntoDelSaxo([x, y, z]: Vector, saxo: Variante): Vector {
  const factor = saxo === "tenor" ? 1.23 : 1;
  const dx = (x + .35) * .32 * factor, dy = (y + .11) * .29 * factor, dz = (z - .95) * .73 * factor;
  // El cuerpo del saxo se abre hacia la derecha del músico: el pabellón sale del contorno del torso.
  return sumar(boquilla, [-.82 * dx + .57 * dy + (saxo === "tenor" ? .30 : .36) * dz, -.57 * dx - .82 * dy + .24 * dz, dz]);
}

export function figuraSaxofonista(e: Elemento, instrumento: Pieza[],detalle=false) {
  const postura=detalle ? posturaEscena(e.tipo) : undefined;
  const saxo = e.saxo ?? "alto";
  const contactos = [.70, .44].map(z => puntoDelSaxo(alFrenteDelTubo([-.128,-.062,z]), saxo));
  const brazos = [1, -1].map((lado, i) => {
    const mano = sumar(contactos[i], [lado*.018,-.013,.006]);
    const muñeca = sumar(contactos[i], [lado > 0 ? .088 : -.090,lado > 0 ? -.025 : saxo === "tenor" ? .070 : .056,.021]);
    const [codo] = opcionesCodo(puntoHombro(lado,e.musico?.apariencia,false,0,postura), muñeca, [lado*.4,.1,-1], 1);
    return { mano, muñeca, codo };
  }) as PoseHumana["brazos"];
  const persona = figuraHumana({ origen: [0,0], escala: [1,1,1], brazos, postura, conBoquilla: true, apariencia: e.musico?.apariencia });
  // La correa toca cuerpo e instrumento adrede.
  const ojal = puntoDelSaxo([-.13,.04,.61],saxo);
  // Rodea la nuca, baja apoyada en el pecho y solo ahí sale hacia el gancho del saxo.
  const cuello = (p: Vector) => postura ? inclinarTorso(p,postura) : p;
  const correa = [-1,1].flatMap(lado => {
    let ruta: Vector[] = [...([[0,.082,1.506],[lado*.048,.062,1.505],[lado*.074,.012,1.499],[lado*.070,-.050,1.474],[lado*.052,-.104,1.428]] as Vector[]).map(cuello),ojal];
    // Sin quiebres: se recortan las esquinas dos veces.
    for (let k = 0; k < 2; k++) ruta = [ruta[0],...ruta.slice(1).flatMap((b,i): Vector[] => [sumar(escalar3(ruta[i],.75),escalar3(b,.25)),sumar(escalar3(ruta[i],.25),escalar3(b,.75))]),ruta.at(-1)!];
    return ruta.slice(1).map((b,i): Pieza => ({ ...tramo(ruta[i],b,.011,.011,"#3a3d42"), correaMusico: "banda" }));
  });
  const base = medidasIniciales("saxofonista");
  const escalar = ([x,y,z]: Vector): Vector => [x * e.ancho / base.ancho, y * e.fondo / base.fondo, z * e.alto / base.alto];
  const escalarPieza = (p: Pieza): Pieza => ({ ...p, vertices: p.vertices.map(escalar) });
  // La persona modelada se arma con estas articulaciones, a la misma talla.
  const j = persona.juntas, aEscala = (p: Vector[]) => p.map(escalar);
  const juntas = { ...j, s: j.s * e.alto / base.alto, zapatos: j.zapatos.map(escalarPieza), manos: j.manos.map(m => m.map(escalarPieza)),
    piernas: j.piernas.map(p => ({ cadera: escalar(p.cadera), rodilla: escalar(p.rodilla), tobillo: escalar(p.tobillo) })),
    hombros: aEscala(j.hombros), codos: aEscala(j.codos), muñecas: aEscala(j.muñecas), boca: escalar(j.boca), coronilla: escalar(j.coronilla), frente: escalar(j.frente), pelvis: escalar(j.pelvis) };
  return {
    juntas, ojal: escalar(ojal),
    cuerpo: persona.cuerpo.map(escalarPieza), manos: persona.manos.map(escalarPieza), correa: correa.map(escalarPieza),
    instrumento: instrumento.map(p => ({ ...p, vertices: p.vertices.map(v => escalar(puntoDelSaxo(v,saxo))) })),
    coronilla: escalar(persona.coronilla), boca: escalar(persona.boca), boquilla: escalar(boquilla),
    manosCentro: brazos.map(b => escalar(b.mano)), contactos: contactos.map(escalar), asiento: [], baquetas: [], puntas: undefined,
  };
}
