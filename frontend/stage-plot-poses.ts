import { movimiento } from "./stage-plot-dinamica.ts";
import { esBateria, estaturaInicial, posturaDeMusico, type Elemento } from "./stage-plot-modelo.ts";
import { centroide, encoger, seCruzan } from "./stage-plot-cruces.ts";
import { cargaInstrumento, equilibrarApoyo } from "./stage-plot-equilibrio.ts";
import { puntoHombro, prepararFigura, figuraHumana, segmentosDelBrazo, tramo, type PoseHumana } from "./stage-plot-humano.ts";
import { posturaEscena } from "./stage-plot-postura.ts";
import { cruz, escalar as escalarVector, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

function copaDeBoquilla(extremo: Vector, boca: Vector, radio: number) {
  const cuello = sumar(boca,[0,-.021,0]);
  // El plano de apoyo queda paralelo a los labios aun con el trombón inclinado.
  const borde = sumar(boca,[0,-.005,0]);
  return [tramo(extremo,cuello,.009,.007,"#a5aeb1"),
    tramo(cuello,borde,.007,radio*.94,"#b6c1c8"),
    tramo(borde,boca,radio,radio*.98,"#d6dce0")].map(p=>({...p,pulido:true}));
}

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

// El codo describe una circunferencia alrededor del eje hombro–muñeca.
// Se empieza por la flexión preferida y se gira hacia fuera para librar el equipo.
export function opcionesCodo(hombro: Vector, muñeca: Vector, polo: Vector, escala: number): Vector[] {
  const delta = restar(muñeca, hombro), d = Math.hypot(...delta);
  if (d < .0001) return [sumar(hombro, escalarVector(unidad(polo), .30 * escala))];
  const eje = unidad(delta);
  const largo = Math.max(.32 * escala, d * .55);
  const antebrazo = Math.max(.275 * escala, d * .47);
  const avance = Math.max(0, Math.min(largo, (largo*largo - antebrazo*antebrazo + d*d) / (2*d)));
  const centro = sumar(hombro, escalarVector(eje, avance));
  const radio = Math.sqrt(Math.max(0, largo*largo - avance*avance));
  let radial = restar(polo, escalarVector(eje, producto(polo, eje)));
  if (Math.hypot(...radial) < .0001) radial = cruz(eje, Math.abs(eje[2]) < .9 ? [0,0,1] : [1,0,0]);
  const u = unidad(radial), v = cruz(eje, u);
  return [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60, 75, -75].map(grados => {
    const a = grados * Math.PI / 180;
    return sumar(centro, sumar(escalarVector(u, radio*Math.cos(a)), escalarVector(v, radio*Math.sin(a))));
  });
}

function montarVocalista(e: Elemento, microfono: Pieza[], escala: number,detalle:boolean) {
  const [capsulaX, capsulaY, capsulaZ] = capsulaDeVoz;
  const x = capsulaX * e.ancho;
  const y = capsulaY * e.fondo + .20 * escala;
  const punto = (dx: number, dy: number, z: number): Vector => [x + dx * escala, y + dy * escala, z * escala];
  const cantante = figuraHumana({
    gesto: "voz",
    postura:detalle ? posturaEscena("voz") : undefined,
    origen: [x, y], escala: [escala, escala, escala], apariencia: e.musico?.apariencia,
    brazos: [
      { codo: punto(.265, .026, 1.108), muñeca: punto(.147, -.161, 1.265), mano: punto(.13, -.19, 1.31) },
      { codo: punto(-.245, .063, 1.09), muñeca: punto(-.25, -.035, .84), mano: punto(-.24, -.057, .797) },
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

export function montarMusico(e: Elemento, instrumentoOriginal: Pieza[], aMedida: boolean, detalle=false) {
  const estatura = e.musico?.estatura ?? estaturaInicial, s = estatura / estaturaInicial;
  if (e.tipo === "voz") return montarVocalista(e, instrumentoOriginal, s,detalle);
  // El modelo de mano se ajusta a la talla baja; el equipo apoyado conserva su medida.
  const tallaInstrumento = Math.min(1,s);
  const paso=detalle ? movimiento(e) : undefined;
  const sentado = esBateria(e.tipo) || e.musico?.postura === "sentado" || posturaDeMusico(e.tipo) === "sentado";
  const postura=detalle ? posturaEscena(e.tipo,sentado) : undefined;
  // Sobre el cajón: la cadera baja (o sube) hasta su tapa y las rodillas quedan más altas que ella.
  const cajon = e.tipo === "cajon";
  const bajada = cajon ? .553 - (e.alto + .006) / s : 0;
  let instrumento = instrumentoOriginal;
  let cargaNeutra:ReturnType<typeof cargaInstrumento>;
  let y = 0;
  let contactos: [Vector, Vector];
  let golpeCampana: Vector | undefined;
  let puntas: [Vector, Vector] | undefined;
  let boquilla: Vector | undefined;
  const transformar = (fn: (v: Vector) => Vector) => {
    instrumento = instrumento.map(p => ({ ...p, vertices: p.vertices.map(fn) }));
    return fn;
  };

  if (e.tipo === "guitarra" || e.tipo === "bajo") {
    const centro = e.tipo === "bajo" ? .294 : .283;
    // Girar el instrumento rígido y sus contactos alrededor del puente.
    const puente=instrumento.find(p=>p.herraje==="puente" || p.herraje==="puenteBajo");
    const angulo=paso?.giro.x??0, cos=Math.cos(angulo), sen=Math.sin(angulo);
    const base=([x,y,z]:Vector):Vector=>{
      const largo = (z / e.alto - centro) * (e.tipo === "bajo" ? 1.18 : 1.08);
      const silueta = x / e.ancho * .82;
      return [(largo*.91+silueta*.41)*tallaInstrumento-.11*s, y/e.fondo*.55*tallaInstrumento-.19*s,
        1.01*s+(paso?.altura??0)+(largo*.41-silueta*.91)*tallaInstrumento];
    };
    // La postura inicial del calzado no depende del ángulo instantáneo.
    if(angulo) cargaNeutra=cargaInstrumento(e.tipo,instrumento
      .filter(p=>p.anclajesCorrea || p.clavijero || p.respaldo==="dorso del mástil")
      .map(p=>({...p,vertices:p.vertices.map(base)})));
    const pivote=puente ? base(centroide(puente.vertices)) : undefined;
    const rotar=transformar(v=>{
      const p=base(v);
      if(!pivote || !angulo) return p;
      const [dx,,dz]=restar(p,pivote);
      return [pivote[0]+cos*dx-sen*dz,p[1],pivote[2]+sen*dx+cos*dz];
    });
    contactos = [rotar([0,-.146 * e.fondo,.63 * e.alto]), rotar([0,-.146 * e.fondo,.29 * e.alto])];
  } else if (e.tipo === "acordeon") {
    const alCuerpo = .126 + e.fondo*.55;
    const pecho = 1.10*s+(paso?.altura??0);
    // Comprimir únicamente los pliegues entre las dos cajas rígidas.
    const abrir=(x:number)=>x*tallaInstrumento+(paso?.fuelle??0)*Math.max(0,Math.min(1,(x/e.ancho+.214)/.4375));
    const montar = transformar(([x,y,z]) => [abrir(x),(y-alCuerpo)*tallaInstrumento,pecho+(z-.52*e.alto)*tallaInstrumento]);
    contactos = [montar([e.ancho*.39,-.50*e.fondo,.52*e.alto]), montar([-e.ancho*.374,-.52*e.fondo,.52*e.alto])];
  } else if (e.tipo === "trompeta") {
    const montar = transformar(([x,y,z]) => [(x/e.ancho*.31+.0465)*tallaInstrumento,
      -.149*s + (y/e.fondo-.45)*.54*tallaInstrumento, 1.575*s+(z/e.alto-.60)*.27*tallaInstrumento]);
    const extremo = montar([-.15*e.ancho,.45*e.fondo,.60*e.alto]);
    boquilla = [0,-.102*s,1.575*s];
    instrumento.push(...copaDeBoquilla(extremo,boquilla,.013));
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
    boquilla = [0,-.102*s,1.575*s];
    instrumento.push(...copaDeBoquilla(extremo,boquilla,.018));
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
    const tallada=instrumento.some(p=>p.ejeVeta);
    if(tallada){
      const lateral:Vector=[eje[2],0,-eje[0]];
      for(let i=-3;i<=3;i++){
        const puntaDiente=sumar(punta,sumar(escalarVector(lateral,.005*i*t),[0,(.37-.358)*e.ancho*t+.00028*i*i*t,0]));
        instrumento.push({...tramo(sumar(cuello,escalarVector(lateral,.002*i*t)),puntaDiente,.0015,.0011,"#c5ced3"),pulido:true});
      }
      instrumento.push(tramo(cuello,sumar(cuello,[.008,.01,.006]),.012,.009,"#848d98"));
    }else instrumento.push(tramo(punta,cuello,.012,.010,"#9ea4a6"));
    if(tallada){
      const extremo=sumar(mango,restar(mango,cuello));
      instrumento.push({...tramo(cuello,extremo,.009,.011,"#592d18"),contactoMano:"trinche"});
      // El asa corre paralela a la cara posterior, separada del raspador.
      const asa=(f:number)=>sumar(frente(f),[0,2*radio+.036*t,0]);
      for(const f of [.145,.358]) instrumento.push(tramo(asa(f),sumar(asa(f),[0,-.045*t,0]),.009,.01,"#693a24"));
      instrumento.push({...tramo(asa(.145),asa(.358),.009,.009,"#8e502e"),contactoMano:"apoyo"});
    }else instrumento.push(tramo(cuello,mango,.013,.015,"#3b2a1f"));
    contactos = [sumar(frente(.30),[0,.01*s,-.035*s]), mango];
  } else if (e.tipo === "campana") {
    // La izquierda sostiene la campana por detrás, a la altura del pecho; la derecha la golpea con la baqueta.
    const t = tallaInstrumento, centro: Vector = [.06*s,-.30*s,1.02*s];
    const montar = transformar(([x,py,z]) => sumar(centro,[x*t,py*t,(z-.5*e.alto)*t]));
    const golpe = montar([0,-.18*e.fondo,e.alto*(instrumento[0].bordePabellon ? .875 : 1)]);
    const mano = sumar(golpe,[-.11*s,.06*s,.13*s]);
    golpeCampana = golpe;
    const detalle=instrumento[0].bordePabellon;
    const extremo=detalle ? sumar(mano,escalarVector(unidad(restar(mano,golpe)),.038*s)) : mano;
    instrumento.push(tramo(golpe,extremo,.006,.008,"#ceb18b"));
    if(detalle){
      const asa=(z:number)=>montar([0,.6*e.fondo,z*e.alto]);
      for(const z of [.19,.79]) instrumento.push(tramo(asa(z),montar([0,.38*e.fondo,.49*e.alto]),.007,.008,"#34393e"));
      instrumento.push({...tramo(asa(.19),asa(.79),.008,.008,"#36383c"),contactoMano:"apoyo"});
    }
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
    const teclas = aMedida ? .30*e.fondo : .28*e.fondo;
    contactos = [[.15*e.ancho,teclas,z],[-.15*e.ancho,teclas,z]];
  } else if (esBateria(e.tipo)) {
    // El asiento sigue al pedal aunque el brazo lateral del rack sobresalga.
    const pedal = instrumento.find(p => p.pedalBombo);
    y = limitesPiezas(pedal ? [pedal] : instrumento).max[1] + .33*s;
    const superficies = instrumento.filter(p => p.golpe);
    const centroSuperior = (p: Pieza): Vector => {
      const { min,max } = limitesPiezas([p]);
      return [(min[0]+max[0])/2, (min[1]+max[1])/2,max[2]];
    };
    // Tom de piso y platillo posterior del kit genérico; dos parches en los kits de rider.
    const blancos = superficies.map(centroSuperior).filter(([,,z]) => z > .32);
    const masCercano = (lado: number) => blancos.filter(p => p[0]*lado > 0).sort((a,b)=>b[1]-a[1])[0];
    puntas = [masCercano(1) ?? [.24,.20,.8], masCercano(-1) ?? [-.24,.08,.72]];
    contactos = puntas.map(([x,py,z]) => [x*.58,py+.28*s,z+.095*s]) as [Vector,Vector];
  } else if (cajon) {
    // Sentado encima, de frente al público, golpea la parte alta de la tapa entre las rodillas.
    // En tallas bajas el cuerpo se corre adelante para que las espinillas libren la tapa.
    y = Math.min(-.06*s, -.5*e.fondo - .005 + .137*s);
    const frente=limitesPiezas(instrumento).min[1], x=Math.min(.19*e.ancho,.061*s);
    contactos = [[x,frente,.92*e.alto],[-x,frente,.92*e.alto]];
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
  const pose:Omit<PoseHumana,"brazos">={ origen: [0,y], escala:[s,s,s], sentado, bajada, postura,detallePiernas:detalle, avancePies: cajon ? .17 : 0,
    gesto: e.tipo === "teclado" ? "teclas" : e.tipo === "acordeon" ? "botones"
      : e.tipo === "guitarra" || e.tipo === "bajo" ? "cuerdas" : cajon ? "cajon"
      : e.tipo === "trompeta" ? "pistones" : puntas || sostiene || boquilla ? "agarre" : "parche",
    conBoquilla: Boolean(boquilla) || e.tipo === "saxofon",
    alturaRodillas: cajon ? Math.max(.625, (e.alto + .08) / s) : undefined, apariencia: e.musico?.apariencia };
  const base=prepararFigura(pose);
  if(detalle && !sentado && (pose.gesto==="botones" || pose.gesto==="cuerdas")){
    // Fijar primero la postura de las piernas, pues el cambio del ruedo
    // también modifica el primer punto de apoyo de la caja.
    const carga=cargaNeutra??cargaInstrumento(e.tipo,instrumento);
    if(carga) equilibrarApoyo(carga,base.piezas,s);
    // Encontrar el primer apoyo sobre la ropa antes de resolver los codos.
    const ropa=base.piezas.slice(0,base.piezas.findIndex(p=>p.prenda==="camisa")+1);
    const cajas=instrumento.filter(p=>p.anclajesCorrea || p.fuelle || p.superficie==="agudos" || p.superficie==="bajos");
    const cruza=(avance:number)=>cajas.some(p=>{
      const vertices=p.vertices.map(([x,y,z]):Vector=>[x,y+avance,z]);
      return ropa.some(q=>seCruzan(vertices,q.vertices));
    });
    let libre=0, limite=.19*s;
    for(let i=0;i<11;i++){
      const medio=(libre+limite)/2;
      if(cruza(medio)) limite=medio;
      else libre=medio;
    }
    const ajuste=Math.max(0,libre-.002);
    for(const p of instrumento) for(const v of p.vertices) v[1]+=ajuste;
    for(const v of contactos) v[1]+=ajuste;
  }
  const cajasInstrumento = instrumento.map(p => ({ ...limitesPiezas([p]), vertices: p.vertices }));
  // Referencias de la malla ya montada: siguen la talla y la inclinación.
  const centroAro=(p:Pieza,fin=false):Vector=>{
    const n=p.anilloSuave!;
    const aro=fin?p.vertices.slice(-n):p.vertices.slice(0,n);
    return escalarVector(aro.reduce(sumar),1/n);
  };
  const botones=instrumento.filter(p=>p.contactoMano==="piston").map(p=>centroAro(p,true)).reverse();
  // Leer la trayectoria ya transformada, de puente a cejuela.
  const lineas: [Vector,Vector][] = [];
  const pisadas: { punto:Vector; traste:number }[] = [];
  for (const p of instrumento) {
    const k = p.numeroCuerda;
    if (k === undefined || pisadas[k]) continue;
    // Aristas de la cara frontal de la cuerda, desde el puente a la cejuela.
    const frente = (j:number) => escalarVector(sumar(p.vertices[j+1],p.vertices[j+2]),.5);
    const a=frente(0), b=frente(4);
    if (p.apoyoTraste) {
      const punto=sumar(a,escalarVector(unidad(restar(b,a)),.006*tallaInstrumento));
      pisadas[k]={punto,traste:p.apoyoTraste};
    } else if (lineas[k]) lineas[k][1]=b;
    else lineas[k]=[a,b];
  }
  const flexionCodos:number[]=[];
  const brazos = contactos.map((contacto,i) => {
    const lado = i === 0 ? 1 : -1;
    const arriba = !frontal || e.tipo === "trompeta";
    const trompeta = e.tipo === "trompeta";
    const cuerdas = e.tipo === "guitarra" || e.tipo === "bajo";
    const mastil = cuerdas && i === 0;
    // En los instrumentos sostenidos la palma agarra por debajo y la muñeca baja hacia el cuerpo.
    const tubo=instrumento.find(p=>p.contactoMano===(i===0?"apoyo":e.tipo==="guacharaca"?"trinche":"vara"));
    const agarre=tubo ? unidad(restar(centroAro(tubo,true),centroAro(tubo))) : undefined;
    const radio=tubo ? Math.hypot(...restar(tubo.vertices[0],centroAro(tubo)))/s : undefined;
    const pulsar=i===1 && botones.length===3;
    // Puntos de pulsación tomados del frente de cada botón o tecla.
    const pulsaciones:Vector[]=[];
    const botonPorDedo:{ punto:Vector; boton:string }[]=[];
    if(e.tipo==="acordeon"){
      for(const p of instrumento) if(p.dedoBoton!==undefined && p.botonera===(i===0?"bajos":"agudos")){
        const n=p.ladosCilindro!;
        const punto=escalarVector(p.vertices.slice(n).reduce(sumar),1/n);
        pulsaciones.push(punto);
        botonPorDedo[p.dedoBoton]={punto,boton:p.boton!};
      }
    }else if(e.tipo==="teclado"){
      for(const p of instrumento) if(p.superficie==="marfil" && p.vertices[4][1]>.31*e.fondo){
        const centro=escalarVector(p.vertices.slice(4).reduce(sumar),.25);
        pulsaciones.push(centro);
      }
      if(pulsaciones.length) contacto=[contacto[0],.388*e.fondo,contacto[2]];
    }
    if(tubo) contacto=escalarVector(sumar(centroAro(tubo),centroAro(tubo,true)),.5);
    const mano = cajon ? sumar(contacto,[0,-.026,0]) : tubo ? contacto : pulsar ? sumar(botones[1],[-.043*s,-.007*s,.025*s]) : sostiene ? contacto
      : sumar(contacto, trompeta ? [lado*.020,0,i ? .020 : -.010] : arriba ? [0,.004,.024] : [0,-.026,0]);
    // En el mástil, entrar por debajo del diapasón. En la otra mano, dejar
    // que los dedos bajen desde el borde superior hacia las pastillas.
    const muñeca = sumar(mano, tubo ? [lado*.04*s,(trompeta ? .013 : .073)*s,(trompeta ? -.075 : -.022)*s] : sostiene ? [lado*.025*s,.035*s,-.055*s] : trompeta ? [lado*.065*s,.016*s,pulsar ? -.018*s : i ? .018*s : -.037*s]
      : mastil ? (detalle && !sentado ? [.034*s,.09*s,-.074*s] : [.032*s,.075*s,-.089*s]) : e.tipo==="bajo" ? [-.06*s,-.014*s,.085*s]
      : cuerdas ? [-.067*s,-.016*s,.079*s]
      : e.tipo === "acordeon" ? [lado*.10*s,.036*s,(i===0 ? .023 : .037)*s]
      : cajon ? [lado*.01*s,-.043*s,.063*s]
      : arriba ? [lado*.021,.057*s,.032*s] : [lado*.011,-.052*s,.018*s]);
    const hombro=sumar([0,y,0],escalarVector(puntoHombro(lado,e.musico?.apariencia,sentado,bajada,postura),s));
    const preferido: Vector = sostiene ? [lado*.25*s, -.04*s, Math.max(1.0*s, mano[2]-.24*s)]
      : mastil ? [.32*s,-.09*s,1.015*s]
      : cuerdas ? [-.28*s,-.153*s,1.17*s]
      : [lado*.245*s, frontal ? -.14*s : y - .13*s,
      Math.max((sentado ? .82 - bajada : 1.02)*s,mano[2] - (trompeta ? .27 : .04)*s)];
    // La pieza que la mano agarra no cuenta: su caja, si va inclinada, cubriría todo el antebrazo.
    const cerca = (b: { min: Vector; max: Vector }) => Math.hypot(...mano.map((v,k) => Math.max(b.min[k]-v,v-b.max[k],0))) < .04*s;
    const obstaculos = (sostiene && e.tipo !== "toys") || cajon ? cajasInstrumento.filter(b => !cerca(b)) : cajasInstrumento;
    const polo: Vector = e.tipo === "acordeon" ? [lado, -.23, -.33]
      : mastil ? [.55,.2,-1] : cuerdas ? [-1,-.48,-.95]
      : cajon ? [-lado*.42,-1,-.18] : e.tipo === "teclado" ? [lado*.2,.25,-1] : puntas ? [lado*.73,.2,-1]
      : [lado*.52,.23,-1];
    const opciones = opcionesCodo(hombro, muñeca, polo, s);
    if(cuerdas || e.tipo==="acordeon"){
      // Probar también el punto intermedio entre giros de 12° para librar
      // el borde de la caja sin subir todo el codo ni alargar el brazo.
      const eje=unidad(restar(muñeca,hombro));
      const intermedio=sumar(polo,escalarVector(cruz(eje,polo),Math.tan(Math.PI/30)));
      opciones.push(...opcionesCodo(hombro,muñeca,intermedio,s));
    }
    // Mantener el dorso alineado con el antebrazo al sujetar o pulsar.
    const direccionMano = tubo || puntas || pulsar || pulsaciones.length || cuerdas ? unidad(restar(mano,muñeca)) : undefined;
    let codo = preferido, mejor = Infinity;
    const evaluar = (candidato: Vector) => {
      const distancia = (a: Vector,b: Vector) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      let costo = distancia(candidato, opciones[0]) + 3 * (Math.abs(distancia(hombro,candidato)-.32*s)
        + Math.abs(distancia(candidato,muñeca)-.275*s));
      if (direccionMano) {
        const antebrazo = restar(muñeca,candidato);
        const coseno = producto(antebrazo,direccionMano)/Math.max(.0001,Math.hypot(...antebrazo));
        costo += .48*s*Math.max(0,.93-coseno)**2;
      }
      // Preferencia de postura, subordinada a que la manga no cruce la caja.
      if(cuerdas && !mastil) costo+=Math.max(0,candidato[2]-muñeca[2]-.13*s)*3;
      if(e.tipo==="acordeon") costo+=Math.max(0,candidato[2]-muñeca[2]-.10*s)*1.5;
      if (costo >= mejor) return;
      const segmentos=segmentosDelBrazo(hombro,candidato,muñeca,s);
      // El volumen final de la manga tiene pliegues que sobresalen del tubo.
      if(paso && e.tipo==="acordeon" && i===0)
        segmentos[0].vertices=encoger(segmentos[0].vertices,-.006*s);
      for (const p of segmentos) {
        const a = limitesPiezas([p]);
        for (const b of obstaculos) {
          if (!a.min.every((v,k) => Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k]) > .0004)) continue;
          // Una caja inclinada incluye espacio vacío junto al mástil y el fuelle.
          // Solo penalizar la intersección de las envolventes de ambas piezas.
          if (seCruzan(p.vertices, b.vertices)) {
            costo += 2;
            if (costo >= mejor) return;
          }
        }
      }
      if (costo < mejor) { codo = candidato; mejor = costo; }
    };
    for (const candidato of opciones) evaluar(candidato);
    if (mejor >= 2) {
      for (const dx of [0,.08,.16,.24,.32,.40]) for (const dy of [0,-.12,.12,-.24,.24,-.36,-.48]) for (const dz of [0,.10,-.10,.20,.30])
        evaluar(sumar(preferido,[lado*dx*s,dy*s,dz*s]));
    }
    // Flexión anatómica. Cero cuando brazo y antebrazo siguen el mismo eje.
    const coseno=producto(unidad(restar(codo,hombro)),unidad(restar(muñeca,codo)));
    flexionCodos.push(Math.acos(Math.max(-1,Math.min(1,coseno)))*180/Math.PI);
    const tudel=pulsar ? instrumento.find(p=>p.tudel) : undefined;
    // El pulgar se opone a los dedos activos sobre la caja o el reverso del mástil.
    const respaldo = mastil ? "dorso del mástil" : e.tipo==="acordeon"
      ? (i===0 ? "borde de bajos" : "borde de agudos") : undefined;
    const v = respaldo && instrumento.find(p=>p.respaldo===respaldo)?.vertices;
    let soporte:Vector|undefined;
    if(v && mastil) {
      const base=escalarVector(sumar(v[2],v[3]),.5);
      const eje=unidad(restar(v[6],v[2]));
      const apoyos=pisadas.filter(Boolean);
      const centro=apoyos.length ? escalarVector(apoyos.map(p=>p.punto).reduce(sumar),1/apoyos.length) : contacto;
      soporte=sumar(base,escalarVector(eje,producto(restar(centro,base),eje)));
    } else if(v) {
      const borde=v[i===0 ? 1 : 0];
      soporte=[borde[0],borde[1]+.012*tallaInstrumento,contacto[2]+.042*tallaInstrumento];
    }
    let apoyoPulgar:Vector|undefined;
    if (tudel) {
      // Sobre la mitad inferior del tudel, entre las dos primeras válvulas.
      const inicio=centroAro(tudel), dir=unidad(restar(centroAro(tudel,true),inicio));
      const medio=escalarVector(sumar(botones[0],botones[1]),.5);
      const centro=sumar(inicio,escalarVector(dir,producto(restar(medio,inicio),dir)));
      const radioTudel=Math.hypot(...restar(tudel.vertices[0],inicio));
      apoyoPulgar=sumar(centro,escalarVector([-.6,0,-.8],radioTudel+.0004*s));
    }
    if (tubo || pulsaciones.length) contactos[i] = contacto;
    if (pulsar) contactos[i] = botones[1];
    return { respaldo, soporte, apoyoPulgar, lineas, pisadas, botonPorDedo, mano, codo, muñeca, agarre, radio, pulsaciones, botones:pulsar ? botones : undefined, punta: puntas?.[i] ?? (i === 1 ? golpeCampana : undefined) };
  }) as PoseHumana["brazos"];
  const persona = figuraHumana({...pose,brazos},base);
  // Ajustar la piel al radio de cada sección del asa, incluso si el mango
  // es cónico. El eje del agarre y la muñeca permanecen fijos.
  for (const tubo of instrumento) {
    if (!tubo.contactoMano || tubo.contactoMano === "piston" || !tubo.anilloSuave) continue;
    const a = centroAro(tubo), b = centroAro(tubo,true);
    const eje = restar(b,a), largo = Math.hypot(...eje);
    if (largo < 1e-6) continue;
    const r0 = Math.hypot(...restar(tubo.vertices[0],a));
    const r1 = Math.hypot(...restar(tubo.vertices.at(-1)!,b));
    const inicio = tubo.contactoMano === "apoyo" ? 0 : 5;
    for (const dedo of persona.manos.filter(p=>p.yema).slice(inicio,inicio+5)) {
      dedo.vertices = dedo.vertices.map(v=>{
        const t=producto(restar(v,a),eje)/(largo*largo);
        if (t<0 || t>1) return v;
        const centro=sumar(a,escalarVector(eje,t)), radial=restar(v,centro);
        // Reservar 0,45 mm para el redondeo de las falanges en primer plano.
        const d=Math.hypot(...radial), radio=r0+(r1-r0)*t+.00045;
        return d<radio && d>1e-8 ? sumar(centro,escalarVector(radial,radio/d)) : v;
      });
    }
  }
  const asiento: Pieza[] = [];
  if (sentado && !cajon) {
    asiento.push(tramo([0,y+.09*s,.505*s],[0,y+.09*s,.549*s],.167*s,.177*s,"#26282b"),
      tramo([0,y+.09*s,.03],[0,y+.09*s,.51*s],.027,.027,"#60696d"));
    for (const dx of [-.13,.13]) asiento.push(tramo([0,y+.09*s,.15*s],[dx*s,y+.19*s,.023],.017,.019,"#42484c"));
    asiento.push(tramo([0,y+.09*s,.15*s],[0,y-.052*s,.023],.017,.019,"#42484c"));
  }
  const baquetas = puntas?.map((punta,i) => tramo(punta, sumar(brazos[i].mano, escalarVector(unidad(restar(brazos[i].mano,punta)),.028)), .005, .008, "#ceb18b")) ?? [];
  const manosCentro = brazos.map(b=>b.mano);
  // En los metales la palma no pulsa el pistón. Medir la yema central sobre su botón.
  const medio = persona.manos.filter(p=>p.apoyoPiston)[1];
  if (medio && botones.length === 3) manosCentro[1] = centroAro(medio,true);
  return { ...persona, flexionCodos, asiento, instrumento, baquetas, manosCentro, contactos, puntas, boquilla };
}
