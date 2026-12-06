import { esBateria, estaturaInicial, type Elemento } from "./stage-plot-modelo.ts";
import { figuraHumana, segmentosDelBrazo, tramo, type PoseHumana } from "./stage-plot-humano.ts";
import { sumar, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

export function limitesPiezas(piezas: Pieza[]) {
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  for (const { vertices } of piezas) for (const vertice of vertices) for (const i of [0,1,2] as const) {
    min[i] = Math.min(min[i], vertice[i]);
    max[i] = Math.max(max[i], vertice[i]);
  }
  return { min, max };
}

export function montarMusico(e: Elemento, instrumentoOriginal: Pieza[], aMedida: boolean) {
  const estatura = e.musico?.estatura ?? estaturaInicial, s = estatura / estaturaInicial;
  // El modelo de mano se ajusta a la talla baja; el equipo apoyado conserva su medida.
  const tallaInstrumento = Math.min(1,s);
  const sentado = esBateria(e.tipo) || e.musico?.postura === "sentado";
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
  } else if (e.tipo === "teclado") {
    // Las teclas del frente del modelo original quedan hacia el intérprete.
    transformar(([x,y,z]) => [-x,-y,z]);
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
  } else {
    // Las palmas quedan sobre los parches, con el cuerpo detrás de los cascos.
    y = limitesPiezas(instrumento).max[1] + (sentado ? .39 : .22)*s;
    contactos = aMedida
      ? [[e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto],[-e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto]]
      : [[e.ancho*.24,e.fondo*.19,e.alto*.999],[-e.ancho*.24,e.fondo*.19,e.alto*.849]];
  }

  const frontal = e.tipo === "trompeta" || e.tipo === "guitarra" || e.tipo === "bajo" || e.tipo === "acordeon";
  const cajasInstrumento = instrumento.map(p => limitesPiezas([p]));
  const brazos = contactos.map((contacto,i) => {
    const lado = i === 0 ? 1 : -1;
    const arriba = !frontal || e.tipo === "trompeta";
    const trompeta = e.tipo === "trompeta";
    const mano = sumar(contacto, trompeta ? [lado*.020,0,i ? .020 : -.010] : arriba ? [0,.004,.024] : [0,-.026,0]);
    const muñeca = sumar(mano, trompeta ? [lado*.065*s,.016*s,i ? .018*s : -.037*s]
      : arriba ? [lado*.021,.014,.047*s] : [lado*.011,-.052*s,.018*s]);
    const hombro: Vector = [lado*.178*s,y+.054*s,(sentado ? 1.01 : 1.40)*s];
    const preferido: Vector = [lado*.245*s, frontal ? -.14*s : y - .13*s,
      Math.max((sentado ? .82 : 1.02)*s,mano[2] - (trompeta ? .27 : .04)*s)];
    let codo = preferido, mejor = Infinity;
    for (const dx of [0,.08,.16,.24,.32,.40]) for (const dy of [0,-.12,.12,-.24,.24,-.36,-.48]) for (const dz of [0,.10,-.10,.20,.30]) {
      const candidato = sumar(preferido,[lado*dx*s,dy*s,dz*s]);
      const distancia = (a: Vector,b: Vector) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const longitud = distancia(hombro,candidato)+distancia(candidato,muñeca);
      let costo = distancia(candidato,preferido) + 5*Math.max(0,longitud-.70*s);
      if (costo >= mejor) continue;
      for (const p of segmentosDelBrazo(hombro,candidato,muñeca,s)) {
        const a = limitesPiezas([p]);
        for (const b of cajasInstrumento) {
          const cruces = a.min.map((v,k) => Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k]));
          if (cruces.every(v=>v>.0004)) costo += 2 + 100*cruces[0]*cruces[1]*cruces[2];
        }
      }
      if (costo < mejor) { codo = candidato; mejor = costo; }
    }
    return { mano, codo, muñeca };
  }) as PoseHumana["brazos"];
  const persona = figuraHumana({ origen: [0,y], escala:[s,s,s], sentado, brazos, apariencia: e.musico?.apariencia });
  const asiento: Pieza[] = [];
  if (sentado) {
    asiento.push(tramo([0,y+.09*s,.505*s],[0,y+.09*s,.549*s],.167*s,.177*s,"#26282b"),
      tramo([0,y+.09*s,.03],[0,y+.09*s,.51*s],.027,.027,"#60696d"));
    for (const dx of [-.13,.13]) asiento.push(tramo([0,y+.09*s,.15*s],[dx*s,y+.19*s,.023],.017,.019,"#42484c"));
    asiento.push(tramo([0,y+.09*s,.15*s],[0,y-.052*s,.023],.017,.019,"#42484c"));
  }
  const baquetas = puntas?.map((punta,i) => tramo(punta, brazos[i].mano, .005, .008, "#ceb18b")) ?? [];
  return { ...persona, asiento, instrumento, baquetas, manosCentro: brazos.map(b=>b.mano), contactos, puntas, boquilla };
}
