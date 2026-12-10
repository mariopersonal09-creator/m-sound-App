import { esBateria, estaturaInicial, posturaDeMusico, type Elemento } from "./stage-plot-modelo.ts";
import { figuraHumana, segmentosDelBrazo, tramo, type PoseHumana } from "./stage-plot-humano.ts";
import { escalar as escalarVector, sumar, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

export function limitesPiezas(piezas: Pieza[]) {
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  for (const { vertices } of piezas) for (const vertice of vertices) for (const i of [0,1,2] as const) {
    min[i] = Math.min(min[i], vertice[i]);
    max[i] = Math.max(max[i], vertice[i]);
  }
  return { min, max };
}

export const capsulaDeVoz: Vector = [.06, .435, .944];

/** Dónde caen las manos (o las puntas de las baquetas) en la percusión genérica: izquierda del músico (+x) primero. */
const golpesDePercusion: Partial<Record<Elemento["tipo"], { puntos: [Vector, Vector]; baquetas?: true }>> = {
  percusion: { puntos: [[.24,.19,.999],[-.24,.19,.849]] },
  congasTres: { puntos: [[.26,.24,.999],[-.26,.24,.849]] },
  bongo: { puntos: [[.24,.06,1.0],[-.24,.06,1.0]] },
  timbales: { puntos: [[.23,.10,.743],[-.24,.10,.743]], baquetas: true },
  pad: { puntos: [[.29,-.095,1.0],[-.29,-.095,1.0]], baquetas: true },
  cajaVallenata: { puntos: [[.26,.10,1.0],[-.26,.10,1.0]] },
  tamborAlegre: { puntos: [[.28,.12,1.0],[-.28,.12,1.0]] },
};

function montarVocalista(e: Elemento, microfono: Pieza[], escala: number) {
  const [capsulaX, capsulaY, capsulaZ] = capsulaDeVoz;
  const x = capsulaX * e.ancho;
  const y = capsulaY * e.fondo + .20 * escala;
  const punto = (dx: number, dy: number, z: number): Vector => [x + dx * escala, y + dy * escala, z * escala];
  const cantante = figuraHumana({
    origen: [x, y], escala: [escala, escala, escala], apariencia: e.musico?.apariencia,
    brazos: [
      { codo: punto(.24, .065, 1.14), muñeca: punto(.13, -.095, 1.19), mano: punto(.095, -.11, 1.22) },
      { codo: punto(-.25, .04, 1.10), muñeca: punto(-.22, -.01, .87), mano: punto(-.21, -.025, .83) },
    ],
  });
  const altoCapsula = capsulaZ * e.alto;
  const pisoFijo = Math.min(.11, altoCapsula / 2);
  const ajustarAltura = (z: number) => z <= pisoFijo ? z
    : pisoFijo + (z - pisoFijo) * (cantante.boca[2] - pisoFijo) / (altoCapsula - pisoFijo);
  const instrumento = microfono.map(pieza => ({
    ...pieza, vertices: pieza.vertices.map(([px, py, z]): Vector => [px, py, ajustarAltura(z)]),
  }));
  return { ...cantante, instrumento, asiento: [], baquetas: [], manosCentro: [], contactos: [], puntas: undefined, boquilla: undefined };
}

export function montarMusico(e: Elemento, instrumentoOriginal: Pieza[], aMedida: boolean) {
  const estatura = e.musico?.estatura ?? estaturaInicial, s = estatura / estaturaInicial;
  if (e.tipo === "voz") return montarVocalista(e, instrumentoOriginal, s);
  // El modelo de mano se ajusta a la talla baja; el equipo apoyado conserva su medida.
  const tallaInstrumento = Math.min(1,s);
  const sentado = esBateria(e.tipo) || e.musico?.postura === "sentado" || posturaDeMusico(e.tipo) === "sentado";
  // Sobre el cajón: la cadera baja (o sube) hasta su tapa y las rodillas quedan más altas que ella.
  const cajon = e.tipo === "cajon";
  const bajada = cajon ? .553 - (e.alto + .006) / s : 0;
  let instrumento = instrumentoOriginal;
  let y = 0;
  let contactos: [Vector, Vector];
  let puntas: [Vector, Vector] | undefined;
  let boquilla: Vector | undefined;
  const transformar = (fn: (v: Vector) => Vector) => {
    instrumento = instrumento.map(p => ({ ...p, vertices: p.vertices.map(fn) }));
    return fn;
  };

  if (e.tipo === "guitarra" || e.tipo === "bajo") {
    const centro = e.tipo === "bajo" ? .294 : .283;
    const rotar = transformar(([x, y, z]) => {
      const largo = (z / e.alto - centro) * (e.tipo === "bajo" ? 1.18 : 1.08);
      const silueta = x / e.ancho * .82;
      return [(largo*.91+silueta*.41)*tallaInstrumento-.11*s, y/e.fondo*.55*tallaInstrumento-.19*s,
        1.01*s+(largo*.41-silueta*.91)*tallaInstrumento];
    });
    contactos = [rotar([0,-.146 * e.fondo,.63 * e.alto]), rotar([0,-.146 * e.fondo,.29 * e.alto])];
  } else if (e.tipo === "acordeon") {
    const alCuerpo = .20 + e.fondo*.55;
    const pecho = 1.10*s;
    const montar = transformar(([x,y,z]) => [x*tallaInstrumento,(y-alCuerpo)*tallaInstrumento,pecho+(z-.52*e.alto)*tallaInstrumento]);
    contactos = [montar([e.ancho*.39,-.50*e.fondo,.52*e.alto]), montar([-e.ancho*.374,-.52*e.fondo,.52*e.alto])];
  } else if (e.tipo === "trompeta") {
    const montar = transformar(([x,y,z]) => [(x/e.ancho*.31+.0465)*tallaInstrumento,
      -.149*s + (y/e.fondo-.45)*.54*tallaInstrumento, 1.575*s+(z/e.alto-.60)*.27*tallaInstrumento]);
    const extremo = montar([-.15*e.ancho,.45*e.fondo,.60*e.alto]);
    boquilla = [0,-.106*s,1.575*s];
    instrumento.push(tramo(extremo,boquilla,.010,.008,"#a5aeb1"));
    contactos = [montar([.245*e.ancho,.14*e.fondo,.56*e.alto]), montar([-.10*e.ancho,.10*e.fondo,.766*e.alto])];
  } else if (e.tipo === "trombon") {
    // La boquilla va a la boca; la vara cerrada apunta al público, un poco hacia abajo.
    const t = tallaInstrumento, caida = 8 * Math.PI / 180;
    const atras: Vector = [-.15*e.ancho,.45*e.fondo,.60*e.alto];
    const extremo: Vector = [0,-.15*s,1.56*s];
    const montar = transformar(([x,py,z]) => {
      const [dx,dy,dz] = [(x-atras[0])*t,(py-atras[1])*t,(z-atras[2])*t];
      return [extremo[0]+dx, extremo[1]+dy*Math.cos(caida)-dz*Math.sin(caida), extremo[2]+dy*Math.sin(caida)+dz*Math.cos(caida)];
    });
    boquilla = [0,-.106*s,1.575*s];
    instrumento.push(tramo(extremo,boquilla,.010,.008,"#a5aeb1"));
    // Izquierda en el tudel de la campana; derecha en el travesaño de la vara.
    contactos = [sumar(montar([.20*e.ancho,.22*e.fondo,.57*e.alto]),[0,0,-.025*s]),
      sumar(montar([-.205*e.ancho,-.02*e.fondo,.24*e.alto]),[0,0,-.025*s])];
  } else if (e.tipo === "guacharaca") {
    // Cruzada frente al vientre, la punta alta hacia la izquierda del músico; el trinche raspa por delante.
    const t = tallaInstrumento, giro = 62 * Math.PI / 180;
    const eje: Vector = [Math.sin(giro),0,Math.cos(giro)];
    const centro: Vector = [.01*s,-.17*s,1.06*s];
    const montar = (x: number, py: number, z: number): Vector => {
      const [dx,dy,dz] = [x*e.ancho*t,(py-.03)*e.fondo*t,(z-.495)*e.alto*t];
      return sumar(centro,[dx*Math.cos(giro)+dz*Math.sin(giro),dy,-dx*Math.sin(giro)+dz*Math.cos(giro)]);
    };
    instrumento = instrumento.slice(0,-1).map(p => ({ ...p, vertices: p.vertices.map(([x,py,z]) =>
      montar(x/e.ancho,py/e.fondo,z/e.alto)) }));
    const radio = .37*e.ancho*t;
    const frente = (a: number): Vector => sumar(montar(0,.03,.495),sumar(escalarVector(eje,a*e.alto*t),[0,-radio,0]));
    // Trinche: púas de alambre contra el frente del tubo y mango de madera en la mano derecha.
    const punta = frente(-.10), cuello = sumar(punta,[-.025*s,-.045*s,-.030*s]), mango = sumar(punta,[-.06*s,-.085*s,-.07*s]);
    instrumento.push(tramo(punta,cuello,.012,.010,"#9ea4a6"), tramo(cuello,mango,.013,.015,"#3b2a1f"));
    contactos = [sumar(frente(.30),[0,.01*s,-.035*s]), mango];
  } else if (e.tipo === "campana") {
    // La izquierda sostiene la campana por detrás, a la altura del pecho; la derecha la golpea con la baqueta.
    const t = tallaInstrumento, centro: Vector = [.06*s,-.30*s,1.02*s];
    const montar = transformar(([x,py,z]) => sumar(centro,[x*t,py*t,(z-.5*e.alto)*t]));
    const golpe = montar([0,-.18*e.fondo,e.alto]);
    const mano = sumar(golpe,[-.11*s,.06*s,.13*s]);
    instrumento.push(tramo(golpe,mano,.006,.008,"#ceb18b"));
    contactos = [montar([0,.5*e.fondo+.02,.35*e.alto]), mano];
  } else if (e.tipo === "toys") {
    // Pandereta o bloque en la izquierda y guache en la derecha, a la altura del pecho.
    const t = tallaInstrumento;
    const [bloque,guache] = instrumento;
    const mover = (p: Pieza, destino: Vector) => {
      const { min,max } = limitesPiezas([p]);
      const c: Vector = [(min[0]+max[0])/2,(min[1]+max[1])/2,(min[2]+max[2])/2];
      return { ...p, vertices: p.vertices.map(v => sumar(destino,[(v[0]-c[0])*t,(v[1]-c[1])*t,(v[2]-c[2])*t])) };
    };
    const izquierda: Vector = [.17*s,-.27*s,1.05*s], derecha: Vector = [-.15*s,-.29*s,1.08*s];
    const sobre = (p: Pieza, mano: Vector) => sumar(mano,[0,0,(limitesPiezas([p]).max[2]-limitesPiezas([p]).min[2])*t/2+.022*s]);
    instrumento = [mover(bloque,sobre(bloque,izquierda)), mover(guache,sobre(guache,derecha))];
    contactos = [izquierda, derecha];
  } else if (e.tipo === "teclado") {
    y = e.fondo*.52 + .26*s;
    const z = aMedida ? (e.alturaSoporte ?? .84) + .915*e.alto : .986*e.alto;
    const teclas = aMedida ? .165*e.fondo : .28*e.fondo;
    contactos = [[.15*e.ancho,teclas,z],[-.15*e.ancho,teclas,z]];
  } else if (esBateria(e.tipo)) {
    const cajas = limitesPiezas(instrumento);
    y = cajas.max[1] + .33*s;
    const superficies = instrumento.filter(p => p.golpe);
    const centroSuperior = (p: Pieza): Vector => {
      const { min,max } = limitesPiezas([p]);
      return [(min[0]+max[0])/2, (min[1]+max[1])/2,max[2]];
    };
    // Tom de piso y platillo posterior del kit genérico; dos parches en los kits de rider.
    const blancos = superficies.map(centroSuperior).filter(([,,z]) => z > .32);
    const masCercano = (lado: number) => blancos.filter(p => p[0]*lado > 0).sort((a,b)=>b[1]-a[1])[0];
    puntas = [masCercano(1) ?? [.24,.20,.8], masCercano(-1) ?? [-.24,.08,.72]];
    contactos = puntas.map(([x,py,z]) => [x*.67,py+.23*s,z+.16*s]) as [Vector,Vector];
  } else if (cajon) {
    // Sentado encima, de frente al público, golpea la parte alta de la tapa entre las rodillas.
    // En tallas bajas el cuerpo se corre adelante para que las espinillas libren la tapa.
    y = Math.min(-.06*s, -.5*e.fondo - .005 + .137*s);
    contactos = [[.25*e.ancho,-.5*e.fondo-.03,.92*e.alto],[-.25*e.ancho,-.5*e.fondo-.03,.92*e.alto]];
  } else if (!aMedida && golpesDePercusion[e.tipo]) {
    // Parches o pads del modelo genérico, en coordenadas de la caja del catálogo.
    const { puntos, baquetas } = golpesDePercusion[e.tipo]!;
    y = limitesPiezas(instrumento).max[1] + (sentado ? .39 : .22)*s;
    const blancos = puntos.map(([x,py,z]): Vector => [x*e.ancho, py*e.fondo, z*e.alto]) as [Vector,Vector];
    if (baquetas) {
      puntas = blancos;
      contactos = puntas.map(([x,py,z]) => [x*.67,py+.23*s,z+.16*s]) as [Vector,Vector];
    } else contactos = blancos;
  } else {
    // Las palmas quedan sobre los parches, con el cuerpo detrás de los cascos.
    y = limitesPiezas(instrumento).max[1] + (sentado ? .39 : .22)*s;
    contactos = aMedida
      ? [[e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto],[-e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto]]
      : [[e.ancho*.24,e.fondo*.19,e.alto*.999],[-e.ancho*.24,e.fondo*.19,e.alto*.849]];
  }

  const sostiene = e.tipo === "trombon" || e.tipo === "guacharaca" || e.tipo === "campana" || e.tipo === "toys";
  const frontal = e.tipo === "trompeta" || e.tipo === "guitarra" || e.tipo === "bajo" || e.tipo === "acordeon";
  const cajasInstrumento = instrumento.map(p => limitesPiezas([p]));
  const brazos = contactos.map((contacto,i) => {
    const lado = i === 0 ? 1 : -1;
    const arriba = !frontal || e.tipo === "trompeta";
    const trompeta = e.tipo === "trompeta";
    // En los instrumentos sostenidos la palma agarra por debajo y la muñeca baja hacia el cuerpo.
    const mano = sostiene ? contacto
      : sumar(contacto, trompeta ? [lado*.020,0,i ? .020 : -.010] : arriba ? [0,.004,.024] : [0,-.026,0]);
    const muñeca = sumar(mano, sostiene ? [lado*.025*s,.035*s,-.055*s] : trompeta ? [lado*.065*s,.016*s,i ? .018*s : -.037*s]
      : arriba ? [lado*.021,.014,.047*s] : [lado*.011,-.052*s,.018*s]);
    const hombro: Vector = [lado*.178*s,y+.054*s,(sentado ? 1.01 - bajada : 1.40)*s];
    const preferido: Vector = sostiene ? [lado*.25*s, -.04*s, Math.max(1.0*s, mano[2]-.24*s)]
      : [lado*.245*s, frontal ? -.14*s : y - .13*s,
      Math.max((sentado ? .82 - bajada : 1.02)*s,mano[2] - (trompeta ? .27 : .04)*s)];
    // La pieza que la mano agarra no cuenta: su caja, si va inclinada, cubriría todo el antebrazo.
    const cerca = (b: { min: Vector; max: Vector }) => Math.hypot(...mano.map((v,k) => Math.max(b.min[k]-v,v-b.max[k],0))) < .04*s;
    const obstaculos = sostiene || cajon ? cajasInstrumento.filter(b => !cerca(b)) : cajasInstrumento;
    let codo = preferido, mejor = Infinity;
    for (const dx of [0,.08,.16,.24,.32,.40]) for (const dy of [0,-.12,.12,-.24,.24,-.36,-.48]) for (const dz of [0,.10,-.10,.20,.30]) {
      const candidato = sumar(preferido,[lado*dx*s,dy*s,dz*s]);
      const distancia = (a: Vector,b: Vector) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const longitud = distancia(hombro,candidato)+distancia(candidato,muñeca);
      let costo = distancia(candidato,preferido) + 5*Math.max(0,longitud-.70*s);
      if (costo >= mejor) continue;
      for (const p of segmentosDelBrazo(hombro,candidato,muñeca,s)) {
        const a = limitesPiezas([p]);
        for (const b of obstaculos) {
          const cruces = a.min.map((v,k) => Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k]));
          if (cruces.every(v=>v>.0004)) costo += 2 + 100*cruces[0]*cruces[1]*cruces[2];
        }
      }
      if (costo < mejor) { codo = candidato; mejor = costo; }
    }
    return { mano, codo, muñeca };
  }) as PoseHumana["brazos"];
  const persona = figuraHumana({ origen: [0,y], escala:[s,s,s], sentado, bajada, avancePies: cajon ? .17 : 0,
    alturaRodillas: cajon ? Math.max(.625, (e.alto + .08) / s) : undefined, brazos, apariencia: e.musico?.apariencia });
  const asiento: Pieza[] = [];
  if (sentado && !cajon) {
    asiento.push(tramo([0,y+.09*s,.505*s],[0,y+.09*s,.549*s],.167*s,.177*s,"#26282b"),
      tramo([0,y+.09*s,.03],[0,y+.09*s,.51*s],.027,.027,"#60696d"));
    for (const dx of [-.13,.13]) asiento.push(tramo([0,y+.09*s,.15*s],[dx*s,y+.19*s,.023],.017,.019,"#42484c"));
    asiento.push(tramo([0,y+.09*s,.15*s],[0,y-.052*s,.023],.017,.019,"#42484c"));
  }
  const baquetas = puntas?.map((punta,i) => tramo(punta, brazos[i].mano, .005, .008, "#ceb18b")) ?? [];
  return { ...persona, asiento, instrumento, baquetas, manosCentro: brazos.map(b=>b.mano), contactos, puntas, boquilla };
}
