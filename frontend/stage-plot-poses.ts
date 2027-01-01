import { TUBOS_JUNTOS } from "./stage-plot-metales.ts";
import { movimiento } from "./stage-plot-dinamica.ts";
import { esBateria, esDeOrquesta, estaturaInicial, posturaDeMusico, type Elemento } from "./stage-plot-modelo.ts";
import { centroide, encoger, seCruzan } from "./stage-plot-cruces.ts";
import { cargaInstrumento, equilibrarApoyo } from "./stage-plot-equilibrio.ts";
import { HUMERO, ANTEBRAZO, puntoHombro, prepararFigura, figuraHumana, segmentosDelBrazo, tramo, type PoseHumana } from "./stage-plot-humano.ts";
import { posturaEscena, type PosturaEscena } from "./stage-plot-postura.ts";
import { cruz, escalar as escalarVector, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { caja, type Pieza } from "./stage-plot-equipo.ts";
import { maraca, pandereta } from "./stage-plot-menor.ts";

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
  for (const { vertices } of piezas) for (const vertice of vertices) for (let i = 0; i < 3; i++) {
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

/** Mano que lleva la baqueta: detrás y un poco por fuera del golpe, para que la palma mire abajo y las
 * dos baquetas se cierren hacia el centro. `golpe` se corre hacia el músico sin salir del parche. */
function agarreDeBaqueta(blanco: Vector, radio: number, lado: number, y: number, s: number, subida: number, largo = .27): { golpe: Vector; mano: Vector } {
  const haciaEl = (p: Vector) => unidad([lado*.27*s-p[0], y-.20*s-p[1], 0]);
  const golpe = sumar(blanco, escalarVector(haciaEl(blanco), radio));
  const [dx,dy] = haciaEl(golpe), a = -lado*22*Math.PI/180, c = Math.cos(a), n = Math.sin(a);
  return { golpe, mano: sumar(golpe, [(dx*c-dy*n)*largo*s, (dx*n+dy*c)*largo*s, subida*s]) };
}

// El codo describe una circunferencia alrededor del eje hombro–muñeca.
// Se empieza por la flexión preferida y se gira hacia fuera para librar el equipo.
export function opcionesCodo(hombro: Vector, muñeca: Vector, polo: Vector, escala: number): Vector[] {
  const delta = restar(muñeca, hombro), d = Math.hypot(...delta);
  if (d < .0001) return [sumar(hombro, escalarVector(unidad(polo), HUMERO * escala))];
  const eje = unidad(delta);
  // Los huesos no se estiran. Solo si la mano queda fuera de alcance se reparte lo que falta.
  const alcance = Math.max(1, d*1.003 / ((HUMERO+ANTEBRAZO) * escala));
  const largo = HUMERO * escala * alcance, antebrazo = ANTEBRAZO * escala * alcance;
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

/** Palma izquierda abierta hacia arriba, como quien le habla al público: avance, ancho y curva de cada yema. */
const YEMAS_ABIERTAS = [[.076, .040, .016], [.086, .012, .022], [.079, -.014, .028], [.060, -.038, .032], [.030, .066, .030]];
/** Cuánto del brazo del atril, desde el codo, queda bajo la mano derecha. */
const AGARRE_DEL_ATRIL = .45;

function montarVocalista(e: Elemento, microfono: Pieza[], escala: number,detalle:boolean) {
  const [capsulaX, capsulaY, capsulaZ] = capsulaDeVoz;
  const x = capsulaX * e.ancho;
  const y = capsulaY * e.fondo + .20 * escala;
  const punto = (dx: number, dy: number, z: number): Vector => [x + dx * escala, y + dy * escala, z * escala];
  const postura=detalle ? posturaEscena("voz",false,e.musico?.interpretacion) : undefined;
  const brazoDe=(lado:number,muñeca:Vector,mano:Vector,polo:Vector)=>({muñeca,mano,
    codo:opcionesCodo(sumar([x,y,0],escalarVector(puntoHombro(lado,e.musico?.apariencia,false,0,postura),escala)),muñeca,polo,escala)[0]});
  const altoCapsula = capsulaZ * e.alto, pisoFijo = Math.min(.11, altoCapsula / 2), codoPie = .70 * e.alto;
  // El pie va a un costado y el brazo cruza hasta la boca: así el micrófono
  // no se confunde con el cuerpo visto desde el público. Se arrima al cantante
  // para que la mano llegue con el codo recogido.
  const ajuste = e.musico?.interpretacion;
  // El atril y su punto de agarre se trasladan juntos respecto de la boca.
  const dx = ajuste?.micro ? (ajuste.lateral ?? 0)/100 : 0;
  const dy = ajuste?.micro ? .102 * escala - (ajuste.distancia ?? 10)/100 : 0;
  const dz = ajuste?.micro ? (ajuste.altura ?? 0)/100 : 0;
  const desvio = .27 * escala, arrimo = .14 * escala, alturaBoca = 1.575 * escala + dz;
  const ajustarAltura = (z: number) => z <= pisoFijo ? z
    : pisoFijo + (z - pisoFijo) * (alturaBoca - pisoFijo) / (altoCapsula - pisoFijo);
  const enAtril = (t: number): Vector => [dx + x * t - desvio * (1 - t), dy + .285 * e.fondo * t + arrimo * (1 - t), ajustarAltura(codoPie + (altoCapsula - codoPie) * t)];
  const agarre = enAtril(AGARRE_DEL_ATRIL);
  const eje = unidad([-.42, -.9, .12]), haciaIndice: Vector = [.55, 0, .8], indice = unidad(restar(haciaIndice, escalarVector(eje, producto(eje, haciaIndice)))), normal = cruz(eje, indice);
  const frase = (ajuste?.fase ?? 0) / 100;
  const enPalma = ([largo, ancho, fondo]: number[]) => sumar(punto(.10 + frase*.12, -.30 - frase*.045, 1.10 + frase*.18), escalarVector(sumar(escalarVector(eje, largo), sumar(escalarVector(indice, ancho), escalarVector(normal, fondo))), escala));
  const cantante = figuraHumana({
    gesto: "voz",
    postura,
    origen: [x, y], escala: [escala, escala, escala], apariencia: e.musico?.apariencia,
    brazos: [
      { ...brazoDe(1, enPalma([-.082, 0, 0]), enPalma([0, 0, 0]), [.45, .3, -1]),
        digitos: { puntas: YEMAS_ABIERTAS.map(enPalma) as [Vector, Vector, Vector, Vector, Vector], eje, normal } },
      { ...brazoDe(-1, sumar(agarre, escalarVector([-.03, .07, -.04], escala)), agarre, [-.3, .4, -1]), agarre: unidad(restar(enAtril(1), enAtril(0))), radio: .008 },
    ],
  });
  const instrumento = microfono.map(pieza => {
    const zs = pieza.vertices.map(v => v[2]), fijo = Math.min(...zs) > .80 * e.alto;
    return { ...pieza, vertices: pieza.vertices.map(([px, py, z]): Vector => {
      const abajo = fijo ? 0 : Math.min(1, Math.max(0, (altoCapsula - z) / (altoCapsula - codoPie)));
      return [dx + px - desvio * abajo, dy + py + arrimo * abajo, ajustarAltura(z)];
    }) };
  });
  return { ...cantante, instrumento, asiento: [], baquetas: [], manosCentro: [], contactos: [], puntas: undefined, boquilla: undefined };
}

/** Posición local para el modelo y la revisión de monitores. Solo los
 * instrumentos apoyados requieren medir las piezas para ubicar al músico. */
export function ubicacionMusico(e:Elemento,instrumento:()=>Pieza[]){
  const s=(e.musico?.estatura ?? estaturaInicial)/estaturaInicial;
  const sentado=esBateria(e.tipo) || e.musico?.postura==="sentado" || posturaDeMusico(e.tipo)==="sentado";
  let y=0;
  // Sentado va más cerca: el codo cae bajo el hombro y dobla unos 85°. Más lejos el brazo se estira y se ve al revés.
  // A 28 cm del borde las rodillas quedan delante del mueble de las teclas, también en músicos altos.
  if(e.tipo==="pianoCola") y=e.fondo*.5+.28*s+.3*Math.max(0,s-1);
  else if(e.tipo==="teclado") y=e.fondo*.52+(sentado ? .23 : .26)*s;
  else if(esBateria(e.tipo)){
    // El asiento sigue al pedal aunque el brazo lateral del rack sobresalga.
    const piezas=instrumento(),pedal=piezas.find(p=>p.pedalBombo);
    y=limitesPiezas(pedal ? [pedal] : piezas).max[1]+.23*s;
  } else if(e.tipo==="cajon") y=Math.min(-.06*s,-.5*e.fondo-.005+.137*s);
  else if(!["guitarra","bajo","acordeon","trompeta","trombon","guacharaca","campana","toys","voz"].includes(e.tipo) && !esDeOrquesta(e.tipo))
    y=limitesPiezas(instrumento()).max[1]+(e.tipo==="cajaVallenata" ? .17 : sentado ? .39 : .22)*s;
  return {s,sentado,y};
}

/** Grados entre la caja de agudos y la de bajos del acordeón. */
const ABANICO_FUELLE = 10;
/** Altura del parche de la caja vallenata para 1,75 m: unos 10 cm sobre el muslo. */
const ALTO_PARCHE_CAJA = .74;
/** Grados que el parche se inclina hacia el público. */
const INCLINACION_CAJA = 18;
const neutra:PosturaEscena={cadera:0,separacion:0,paso:0,pecho:0,avance:0,hombros:0,giro:0,mirada:0,descenso:0,ladeo:0};
type MontajeDePose = ReturnType<typeof figuraHumana> & { flexionCodos?:number[]; asiento:Pieza[]; instrumento:Pieza[]; baquetas:Pieza[]; manosCentro:Vector[]; contactos:Vector[]; puntas?:[Vector,Vector]; boquilla?:Vector };

export function montarMusico(e: Elemento, instrumentoOriginal: Pieza[], aMedida: boolean, detalle=false, alcanzada?:PosturaEscena): MontajeDePose {
  const {s,sentado,y}=ubicacionMusico(e,()=>instrumentoOriginal);
  if (e.tipo === "voz") return montarVocalista(e, instrumentoOriginal, s,detalle);
  // El modelo de mano se ajusta a la talla baja; el equipo apoyado conserva su medida.
  const fase = e.musico?.interpretacion?.fase;
  const tallaInstrumento = fase !== undefined && e.tipo === "trompeta" ? 1 : Math.min(1,s);
  const paso=detalle ? movimiento(e) : undefined;
  const postura=alcanzada ?? (detalle || fase !== undefined ? posturaEscena(e.tipo,sentado,e.musico?.interpretacion) : undefined);
  if (fase !== undefined && postura && e.tipo === "trompeta") {
    // La caja torácica se abre sin separar los labios de la copa.
    postura.complexion = (e.musico?.interpretacion?.complexion ?? 0) + 5 * fase/100;
  }
  let falta=0;
  // Sobre el cajón: la cadera baja (o sube) hasta su tapa y las rodillas quedan más altas que ella.
  const cajon = e.tipo === "cajon";
  const bajada = cajon ? .553 - (e.alto + .006) / s : 0;
  let instrumento = instrumentoOriginal;
  let cargaNeutra:ReturnType<typeof cargaInstrumento>;
  let contactos: [Vector, Vector];
  let golpeCampana: Vector | undefined;
  let puntas: [Vector, Vector] | undefined;
  const desdeAbajo: boolean[] = [];
  const lejano: boolean[] = [];
  let boquilla: Vector | undefined;
  // Con el brazo izquierdo al límite, la caja de bajos se endereza para no chocar con el antebrazo.
  const abanico = Math.max(.0001,ABANICO_FUELLE*Math.PI/180*(1-Math.max(0,paso?.fuelle ?? 0)/.088));
  const transformar = (fn: (v: Vector) => Vector) => {
    instrumento = instrumento.map(p => ({ ...p, vertices: p.vertices.map(fn) }));
    return fn;
  };

  if (e.tipo === "guitarra" || e.tipo === "bajo") {
    const centro = e.tipo === "bajo" ? .294 : .283;
    // Girar el instrumento rígido y sus contactos alrededor del puente.
    const puente=instrumento.find(p=>p.herraje?.startsWith("puente"));
    const angulo=paso?.giro.x??0, cos=Math.cos(angulo), sen=Math.sin(angulo);
    // El bajo cuelga 2 cm más arriba: su caja es más larga y tocaría el muslo al doblar las rodillas.
    const largoCaja = e.tipo === "bajo";
    const base=([x,y,z]:Vector):Vector=>{
      const largo = (z / e.alto - centro) * (e.tipo === "bajo" ? 1.18 : 1.08);
      const silueta = x / e.ancho * .82;
      // Correa a la medida de pie: la caja cuelga bajo el ombligo, el codo cae junto al cuerpo y el antebrazo descansa sobre el borde.
      return [(largo*.91+silueta*.41)*tallaInstrumento-(largoCaja ? .060 : .050)*s, y/e.fondo*.55*tallaInstrumento-(detalle ? .19 : .15)*s,
        (largoCaja ? .99 : .965)*s+(paso?.altura??0)+(largo*.41-silueta*.91)*tallaInstrumento];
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
    // Con las correas cortas la caja va sobre el pecho: el borde de arriba queda bajo la clavícula y el de abajo en la cintura.
    const pecho = 1.16*s+(paso?.altura??0);
    // Comprimir únicamente los pliegues entre las dos cajas rígidas.
    const abrir=(x:number)=>x*tallaInstrumento+(paso?.fuelle??0)*Math.max(0,Math.min(1,(x/e.ancho+.214)/.4375));
    // El fuelle abre en abanico, como en la referencia: la caja de agudos queda derecha y la de bajos cae hacia afuera.
    const x0 = abrir(-.213*e.ancho), largo = abrir(.223*e.ancho)-x0;
    const montar = transformar(([x,y,z]) => {
      const dx = abrir(x)-x0, u = Math.max(0,Math.min(1,dx/largo)), giro = abanico*u, h = (z-.52*e.alto)*tallaInstrumento;
      const resto = dx-u*largo, radio = largo/abanico;
      return [x0+radio*Math.sin(giro)+resto*Math.cos(giro)+h*Math.sin(giro),(y-alCuerpo)*tallaInstrumento,
        pecho-radio*(1-Math.cos(giro))-resto*Math.sin(giro)+h*Math.cos(giro)];
    });
    contactos = [montar([e.ancho*.39,-.50*e.fondo,.52*e.alto]), montar([-e.ancho*.374,-.52*e.fondo,.52*e.alto])];
  } else if (e.tipo === "trompeta") {
    // Casi a nivel y centrada en las manos, como en el modelo del trompetista.
    const caida = 4.5 * Math.PI / 180, ladeo = 0, desvio = -4.5 * Math.PI / 180;
    boquilla = [0,(fase === undefined ? -.102 : -.098)*s,1.575*s];
    // La boquilla sale en línea con el tubo, sin quiebre.
    const girar = (x:number,y:number):[number,number] => [x*Math.cos(desvio)-y*Math.sin(desvio),x*Math.sin(desvio)+y*Math.cos(desvio)];
    const cuello = fase === undefined ? .047*s : .047;
    const [bx,by] = girar(0,-cuello*Math.cos(caida)), bz = -cuello*Math.sin(caida);
    const montar = transformar(([x,y,z]) => {
      const dy=(y/e.fondo-.45)*.54*tallaInstrumento, dx=(x/e.ancho+.15*TUBOS_JUNTOS)*.31*tallaInstrumento, h=(z/e.alto-.60)*.27*tallaInstrumento;
      const dz=dx*Math.sin(ladeo)+h*Math.cos(ladeo);
      const [mx,my]=girar(dx*Math.cos(ladeo)-h*Math.sin(ladeo),dy*Math.cos(caida)-dz*Math.sin(caida));
      return [bx+mx,boquilla![1]+by+my,1.575*s+bz+dy*Math.sin(caida)+dz*Math.cos(caida)];
    });
    const extremo = montar([-.15*TUBOS_JUNTOS*e.ancho,.45*e.fondo,.60*e.alto]);
    instrumento.push(...copaDeBoquilla(extremo,boquilla,.013));
    contactos = [montar([.135*e.ancho,.14*e.fondo,.56*e.alto]), montar([-.10*e.ancho,.10*e.fondo,.766*e.alto])];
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
    // Como en la malla de la referencia: casi parada, la punta alta va hacia la cara y la baja sale al
    // frente. La izquierda la abraza por fuera y el trinche raspa el costado que mira a la derecha.
    const t = tallaInstrumento, eje = unidad([-.05,.58,.80]);
    const fuera = unidad(restar([1,.10,0],escalarVector(eje,producto([1,.10,0],eje)))), atras = cruz(eje,fuera);
    const centro: Vector = [.125*s,-.285*s,1.235*s];
    const montar = (x: number, py: number, z: number): Vector => sumar(centro,
      sumar(sumar(escalarVector(fuera,x*e.ancho*t),escalarVector(atras,(py-.03)*e.fondo*t)),escalarVector(eje,(z-.495)*e.alto*t)));
    instrumento = instrumento.slice(0,-1).map(p => ({ ...p, vertices: p.vertices.map(([x,py,z]) =>
      montar(x/e.ancho,py/e.fondo,z/e.alto)) }));
    const radio = .37*e.ancho*t;
    // Dirección de raspado: hacia la derecha del músico y un poco al frente.
    const raspa = unidad(sumar(escalarVector(fuera,-.93),escalarVector(atras,-.37))), lateral = cruz(eje,raspa);
    const cara = (dir: Vector, a: number, r=radio): Vector => sumar(sumar(centro,escalarVector(eje,a*e.alto*t)),escalarVector(dir,r));
    const punta = cara(raspa,-.02), cuello = sumar(punta,[-.050*s,-.012*s,-.026*s]), mango = sumar(punta,[-.115*s,-.004*s,-.062*s]);
    const tallada=instrumento.some(p=>p.ejeVeta);
    if(tallada){
      for(let i=-3;i<=3;i++){
        const puntaDiente=sumar(punta,sumar(escalarVector(lateral,.005*i*t),escalarVector(raspa,-(.37-.358)*e.ancho*t-.00028*i*i*t)));
        instrumento.push({...tramo(sumar(cuello,escalarVector(lateral,.002*i*t)),puntaDiente,.0015,.0011,"#c5ced3"),pulido:true});
      }
      instrumento.push(tramo(cuello,sumar(cuello,[.008,.002,.004]),.012,.009,"#848d98"));
    }else instrumento.push(tramo(punta,cuello,.012,.010,"#9ea4a6"));
    if(tallada){
      const extremo=sumar(mango,restar(mango,cuello));
      instrumento.push({...tramo(cuello,extremo,.009,.011,"#592d18"),contactoMano:"trinche"});
      // El asa corre paralela al costado exterior, separada del raspador.
      const asa=(f:number)=>cara(fuera,f,radio+.036*t);
      for(const f of [-.06,.153]) instrumento.push(tramo(asa(f),cara(fuera,f,radio-.009*t),.009,.01,"#693a24"));
      instrumento.push({...tramo(asa(-.06),asa(.153),.009,.009,"#8e502e"),contactoMano:"apoyo"});
    }else instrumento.push(tramo(cuello,mango,.013,.015,"#3b2a1f"));
    contactos = [cara(fuera,.05), mango];
  } else if (e.tipo === "campana") {
    // La izquierda la sostiene por la base y la boca sale hacia afuera y arriba: de frente se lee
    // la forma de campana contra el fondo, no la boca como una caja. La derecha golpea el borde.
    const t = tallaInstrumento, centro: Vector = [.265*s,-.27*s,1.14*s];
    const boca = unidad([.62,-.60,.42]), atras = escalarVector(boca,-1);
    const arriba = unidad(restar([0,0,1],escalarVector(boca,boca[2]))), lateral = cruz(atras,arriba);
    const montar = transformar(([x,py,z]) => sumar(centro,sumar(sumar(escalarVector(lateral,x*t),escalarVector(atras,py*t)),escalarVector(arriba,(z-.5*e.alto)*t))));
    const golpe = montar([0,-.18*e.fondo,e.alto*(instrumento[0].bordePabellon ? .875 : 1)]);
    const mano = sumar(golpe,[-.165*s,.03*s,.125*s]);
    golpeCampana = golpe;
    const detalle=instrumento[0].bordePabellon;
    const extremo=detalle ? sumar(mano,escalarVector(unidad(restar(mano,golpe)),.038*s)) : mano;
    instrumento.push(tramo(golpe,extremo,.0085,.0105,"#ceb18b"));
    if(detalle){
      const asa=(z:number)=>montar([0,.6*e.fondo,z*e.alto]);
      for(const z of [.19,.79]) instrumento.push(tramo(asa(z),montar([0,.38*e.fondo,.49*e.alto]),.007,.008,"#34393e"));
      instrumento.push({...tramo(asa(.19),asa(.79),.008,.008,"#36383c"),contactoMano:"apoyo"});
    }
    contactos = [montar([0,.5*e.fondo+.02,.35*e.alto]), mano];
  } else if (e.tipo === "toys") {
    // Pandereta de media luna en la izquierda, con el aro hacia afuera, y maraca en la derecha, a la altura del pecho.
    const t = tallaInstrumento*Math.min(1.25,e.ancho/.42), izquierda: Vector = [.215*s,-.27*s,1.13*s], derecha: Vector = [-.20*s,-.28*s,1.13*s];
    instrumento = [...pandereta(izquierda,[-.22,.05,1],[1,-.10,.22],t), ...maraca(derecha,[-.34,-.30,1],t)];
    contactos = [izquierda, derecha];
  } else if (e.tipo === "pianoCola") {
    const z=.745*e.alto/1.65;
    contactos=[[.12*e.ancho,.473*e.fondo,z],[-.12*e.ancho,.473*e.fondo,z]];
  } else if (e.tipo === "teclado") {
    const z = aMedida ? (e.alturaSoporte ?? .84) + .915*e.alto : .986*e.alto;
    const teclas = aMedida ? .30*e.fondo : .28*e.fondo;
    contactos = [[.15*e.ancho,teclas,z],[-.15*e.ancho,teclas,z]];
  } else if (esBateria(e.tipo)) {
    const superficies = instrumento.filter(p => p.golpe);
    const centroSuperior = (p: Pieza): Vector => {
      const { min,max } = limitesPiezas([p]);
      return [(min[0]+max[0])/2, (min[1]+max[1])/2,max[2]];
    };
    // Lo más cercano de cada lado. Si es un platillo por encima del hombro, la mano va al parche
    // siguiente: el antebrazo queda casi horizontal y el brazo no tapa la cara.
    const blancos = superficies.map(centroSuperior).filter(([,,z]) => z > .32);
    const masCercano = (lado: number) => {
      const deEseLado = blancos.filter(p => p[0]*lado > 0).sort((a,b)=>b[1]-a[1]);
      return deEseLado.find(p => p[2] < 1.12*s) ?? deEseLado[0];
    };
    const elegidos: Vector[] = [masCercano(1) ?? [.24,.20,.8], masCercano(-1) ?? [-.24,.08,.72]];
    const agarres = elegidos.map((centro,i) => {
      const lado = i ? -1 : 1, pieza = superficies.find(p => Math.hypot(...restar(centroSuperior(p),centro)) < 1e-6);
      const caja = pieza && limitesPiezas([pieza]), radio = caja ? (caja.max[1]-caja.min[1])/2 : 0;
      // Un platillo alto se golpea en el canto, desde abajo: así el codo no pasa por encima del hombro.
      desdeAbajo[i] = Boolean(caja && caja.max[2] >= 1.12*s && caja.min[2] >= 1.05 && caja.max[2]-caja.min[2] <= .04);
      lejano[i] = !desdeAbajo[i] && y-centro[1] > .60*s;
      return desdeAbajo[i] ? agarreDeBaqueta([centro[0],centro[1],(caja!.min[2]+caja!.max[2])/2],radio-.012,lado,y,s,-.15)
        // Un parche lejano se toca cerca del borde y con la baqueta tomada más atrás, para no estirar el brazo.
        : lejano[i] ? agarreDeBaqueta(centro,radio*.90,lado,y,s,.04,.33)
        : agarreDeBaqueta(centro,radio*.45,lado,y,s,.095);
    });
    if (fase !== undefined && e.tipo === "bateria") {
      // Rotación alrededor del agarre y elevación de muñeca en el rebote.
      for (const [i, a] of agarres.entries()) {
        const t = i === 0 ? fase/100 : 1-fase/100;
        const r = restar(a.golpe,a.mano), h = Math.hypot(r[0],r[1]);
        const angulo = Math.atan2(r[2],h) + .58*t, largo = Math.hypot(...r);
        const k = largo*Math.cos(angulo)/Math.max(.0001,h);
        a.mano = sumar(a.mano,[0,.018*t,.058*t]);
        a.golpe = sumar(a.mano,[r[0]*k,r[1]*k,largo*Math.sin(angulo)]);
      }
    }
    puntas = agarres.map(a => a.golpe) as [Vector,Vector];
    contactos = agarres.map(a => a.mano) as [Vector,Vector];
  } else if (cajon) {
    // Sentado encima, de frente al público, golpea la parte alta de la tapa entre las rodillas.
    // En tallas bajas el cuerpo se corre adelante para que las espinillas libren la tapa.
    const frente=limitesPiezas(instrumento).min[1], x=Math.min(.31*e.ancho,.093*s);
    contactos = [[x,frente,.92*e.alto],[-x,frente,.92*e.alto]];
  } else if (!aMedida && golpesDePercusion[e.tipo]) {
    // Parches o pads del modelo genérico, en coordenadas de la caja del catálogo.
    const { puntos, baquetas } = golpesDePercusion[e.tipo]!;
    const blancos = puntos.map(([x,py,z]): Vector => [x*e.ancho, py*e.fondo, z*e.alto]) as [Vector,Vector];
    if (baquetas) {
      const agarres = blancos.map((b,i) => agarreDeBaqueta(b,.03,i ? -1 : 1,y,s,.115));
      puntas = agarres.map(a => a.golpe) as [Vector,Vector];
      contactos = agarres.map(a => a.mano) as [Vector,Vector];
    } else contactos = blancos;
  } else {
    // Las palmas quedan sobre los parches, con el cuerpo detrás de los cascos.
    contactos = aMedida
      ? [[e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto],[-e.ancho*.25,-.09*e.fondo,(e.alturaSoporte ?? .20)+e.alto]]
      : [[e.ancho*.24,e.fondo*(sentado ? .19 : .13),e.alto*.999],[-e.ancho*.24,e.fondo*(sentado ? .19 : .13),e.alto*(sentado ? .849 : .999)]];
  }

  // La caja vallenata se toca en el aire, apretada entre los muslos, con el parche sobre las rodillas.
  const entreMuslos = e.tipo === "cajaVallenata", holgura = Math.max(0,e.ancho/s-.36)/2;
  if (entreMuslos) {
    const subida = Math.max(0,ALTO_PARCHE_CAJA*s-Math.max(...contactos.map(c=>c[2])));
    // El parche mira un poco al público y el pie del tambor entra bajo el banco, como en la referencia.
    const a = INCLINACION_CAJA*Math.PI/180, c = Math.cos(a), n = Math.sin(a), eje = contactos[0][2], ejeY = contactos[0][1];
    const montar = transformar(([x,py,z])=>[x,ejeY+(py-ejeY)*c-(z-eje)*n,eje+subida+(py-ejeY)*n+(z-eje)*c]);
    contactos = contactos.map(montar) as [Vector,Vector];
  }

  const sostiene = e.tipo === "trombon" || e.tipo === "guacharaca" || e.tipo === "campana" || e.tipo === "toys";
  const frontal = e.tipo === "trompeta" || e.tipo === "guitarra" || e.tipo === "bajo" || e.tipo === "acordeon";
  const pose:Omit<PoseHumana,"brazos">={ origen: [0,y], escala:[s,s,s], sentado, bajada, postura,detallePiernas:detalle, avancePies: cajon ? .17 : 0,
    gesto: (e.tipo === "teclado" || e.tipo === "pianoCola") ? "teclas" : e.tipo === "acordeon" ? "botones"
      : e.tipo === "guitarra" || e.tipo === "bajo" ? "cuerdas" : cajon ? "cajon"
      : e.tipo === "trompeta" ? "pistones" : puntas || sostiene || boquilla ? "agarre" : "parche",
    conBoquilla: Boolean(boquilla) || e.tipo === "saxofon",
    piernas: e.tipo==="pianoCola" ? [{rodilla:[.15,-.205,.622],pie:[.165,-.215,0],giro:8},{rodilla:[-.12,-.22,.622],pie:[-.076*e.ancho/1.49/s,(e.fondo*(.5-.063/1.86)+.2*Math.max(0,s-1)-y)/s,.036*e.alto/1.65/s],giro:0}]
      : sentado && e.tipo === "teclado" ? [{rodilla:[.150,-.205,.622],pie:[.165,-.215,0],giro:8},{rodilla:[-.150,-.220,.622],pie:[-.160,-.315,.024],giro:0}]
      : entreMuslos ? [{rodilla:[.285+holgura,-.31,.63],pie:[.27+holgura,-.33,0],giro:16},{rodilla:[-.285-holgura,-.31,.63],pie:[-.27-holgura,-.30,0],giro:-16}]
      // Batería acústica: pie izquierdo en el pedal del hi-hat y derecho en el del bombo.
      : e.tipo === "bateria" && !aMedida ? [{rodilla:[.265,-.165,.622],pie:[Math.min(.360,.365/s),-.275,.030/s],giro:12},{rodilla:[-.155,-.205,.625],pie:[-.165,Math.max(-.385,-.303/s-.095),.030/s],giro:2}] : undefined,
    alturaRodillas: cajon ? Math.max(.625, (e.alto + .08) / s) : undefined, apariencia: e.musico?.apariencia };
  if (e.tipo === "bateria" && fase !== undefined && pose.piernas) {
    for (const [i, pierna] of pose.piernas.entries()) {
      const tablas = instrumento.filter(p => p.pisadera === (i ? "bombo" : "charles"));
      if (!tablas.length) continue;
      const { min,max } = limitesPiezas(tablas);
      const angulo = .12 * (i ? 1-fase/100 : fase/100);
      const c = Math.cos(angulo), n = Math.sin(angulo);
      // Rotar tabla y suela en torno a la misma bisagra trasera.
      for (const p of tablas) p.vertices = p.vertices.map(([x,y,z]) =>
        [x,max[1]+(y-max[1])*c+(z-max[2])*n,max[2]-(y-max[1])*n+(z-max[2])*c]);
      pierna.pie = [(min[0]+max[0])/(2*s),max[1]/s-.095*c,max[2]/s+.095*n];
      pierna.inclinacion = angulo;
      pierna.giro = 0;
      pierna.rodilla[2] += .012 * angulo/.12;
    }
  }
  const base=prepararFigura(pose);
  if(detalle && !sentado && (pose.gesto==="botones" || pose.gesto==="cuerdas")){
    // Fijar primero la postura de las piernas, pues el cambio del ruedo
    // también modifica el primer punto de apoyo de la caja.
    const carga=cargaNeutra??cargaInstrumento(e.tipo,instrumento);
    if(carga) equilibrarApoyo(carga,base.piezas,s);
    // Encontrar el primer apoyo sobre la ropa antes de resolver los codos.
    const ropa=base.piezas.slice(0,base.piezas.findIndex(p=>p.prenda==="camisa")+1);
    const cajas=instrumento.filter(p=>p.anclajesCorrea || p.fondoApoyado || p.fuelle || p.superficie==="agudos" || p.superficie==="bajos");
    const cruza=(avance:number)=>cajas.some(p=>{
      const vertices=p.vertices.map(([x,y,z]):Vector=>[x,y+avance,z]);
      return ropa.some(q=>seCruzan(vertices,q.vertices));
    });
    // Un fondo abombado puede arrancar ya dentro de la ropa: se busca también hacia adelante.
    const atras=instrumento.some(p=>p.fondoApoyado) ? -.06*s : 0;
    let libre=atras, limite=.19*s;
    for(let i=0;i<11;i++){
      const medio=(libre+limite)/2;
      if(cruza(medio)) limite=medio;
      else libre=medio;
    }
    const ajuste=Math.max(atras,libre-.002);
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
  const piernasCajon=cajon ? base.piezas.slice(0,base.piezas.findIndex(p=>p.prenda==="camisa")).map(p=>({...limitesPiezas([p]),vertices:p.vertices})) : [];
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
    }else if(e.tipo==="pianoCola"){
      for (const p of instrumento) if(p.superficie==="marfil"){
        const [x,,z]=escalarVector(p.vertices.slice(4).reduce(sumar),.25);
        pulsaciones.push([x,.473*e.fondo,z]);
      }
    }else if(e.tipo==="teclado"){
      for(const p of instrumento) if(p.superficie==="marfil" && p.vertices[4][1]>.31*e.fondo){
        const centro=escalarVector(p.vertices.slice(4).reduce(sumar),.25);
        pulsaciones.push(centro);
      }
      if(pulsaciones.length) contacto=[contacto[0],.388*e.fondo,contacto[2]];
    }
    if(tubo) contacto=escalarVector(sumar(centroAro(tubo),centroAro(tubo,true)),.5);
    // Sobre un parche inclinado, la mano y la muñeca se inclinan con él.
    const inclinar = ([x,py,z]:Vector):Vector => {
      const a = entreMuslos ? INCLINACION_CAJA*Math.PI/180 : 0, c = Math.cos(a), n = Math.sin(a);
      return [x,py*c-z*n,py*n+z*c];
    };
    let mano = cajon ? sumar(contacto,[0,-.026,0]) : tubo ? contacto : pulsar ? sumar(botones[1],[-.050*s,.002*s,.008*s]) : sostiene ? contacto
      : sumar(contacto, trompeta ? [lado*.020,0,i ? .020 : -.010] : arriba ? inclinar([0,.004,.024]) : [0,-.026,0]);
    // En el mástil, entrar por debajo del diapasón. En la otra mano, dejar
    // que los dedos bajen desde el borde superior hacia las pastillas.
    let muñeca = sumar(mano, tubo ? [lado*.04*s,(trompeta ? .013 : .073)*s,(trompeta ? -.075 : -.022)*s] : sostiene ? [lado*.025*s,.035*s,-.055*s] : trompeta ? [lado*(pulsar ? .045 : .065)*s,.016*s,pulsar ? -.084*s : i ? .018*s : -.037*s]
      : mastil ? (detalle && !sentado ? e.tipo==="bajo" ? [.030*s,.088*s,-.055*s] : [.035*s,.095*s,-.055*s] : [.032*s,.075*s,-.089*s]) : e.tipo==="bajo" ? [-.06*s,-.014*s,.085*s]
      : cuerdas ? [-.067*s,-.016*s,.079*s]
      : e.tipo === "acordeon" ? [lado*.10*s,.080*s,0]
      : cajon ? [lado*.01*s,-.043*s,.063*s]
      : puntas ? sumar(escalarVector(unidad([lado*.27*s-mano[0],y-.02*s-mano[1],0]),(desdeAbajo[i] ? .052 : .066)*s),[0,0,(desdeAbajo[i] ? -.045 : lejano[i] ? -.03 : .012)*s]) : arriba ? inclinar([lado*.021,.057*s,.032*s]) : [lado*.011,-.052*s,.018*s]);
    const hombro=sumar([0,y,0],escalarVector(puntoHombro(lado,e.musico?.apariencia,sentado,bajada,postura),s));
    const largoBrazo=(HUMERO+ANTEBRAZO)*.985*s, distanciaMano=Math.hypot(...restar(muñeca,hombro));
    if(puntas && distanciaMano>largoBrazo){
      // La baqueta cubre lo que falta: la mano retrocede hacia el hombro.
      const vuelta=escalarVector(restar(hombro,muñeca),1-largoBrazo/distanciaMano);
      mano=sumar(mano,vuelta); muñeca=sumar(muñeca,vuelta);
      contacto=contactos[i]=sumar(contacto,vuelta);
    }else falta=Math.max(falta,(distanciaMano-largoBrazo)/s);
    const preferido: Vector = sostiene ? [lado*.25*s, -.04*s, Math.max(1.0*s, mano[2]-.24*s)]
      : mastil ? [.32*s,-.09*s,1.015*s]
      : cuerdas ? [-.28*s,-.153*s,1.17*s]
      : [lado*.245*s, frontal ? -.14*s : y - .13*s,
      Math.max((sentado ? .82 - bajada : 1.02)*s,mano[2] - (trompeta ? .27 : .04)*s)];
    // La pieza que la mano agarra no cuenta: su caja, si va inclinada, cubriría todo el antebrazo.
    const cerca = (b: { min: Vector; max: Vector }) => Math.hypot(...mano.map((v,k) => Math.max(b.min[k]-v,v-b.max[k],0))) < .04*s;
    const obstaculos = [...(sostiene || cajon ? cajasInstrumento.filter(b => !cerca(b)) : cajasInstrumento),...piernasCajon];
    const polo: Vector = e.tipo === "acordeon" ? [lado*.42, .10, -1]
      : mastil ? [.3,.3,-1] : cuerdas ? [-.8,-.1,-1]
      : cajon ? [lado*.6,.3,-.2] : (e.tipo === "teclado" || e.tipo==="pianoCola") ? [lado*.2,.25,-1] : desdeAbajo[i] ? [lado*.4,-.4,-1] : puntas ? [lado*.35,.25,-1]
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
      let costo = distancia(candidato, opciones[0]) + 3 * (Math.abs(distancia(hombro,candidato)-HUMERO*s)
        + Math.abs(distancia(candidato,muñeca)-ANTEBRAZO*s));
      if (direccionMano) {
        const antebrazo = restar(muñeca,candidato);
        const coseno = producto(antebrazo,direccionMano)/Math.max(.0001,Math.hypot(...antebrazo));
        costo += .48*s*Math.max(0,.93-coseno)**2;
      }
      // Preferencia de postura, subordinada a que la manga no cruce la caja.
      if(cuerdas && !mastil) costo+=Math.max(0,candidato[2]-muñeca[2]-.13*s)*3;
      if(puntas) costo+=Math.max(0,candidato[2]-hombro[2]+.13*s)*2;
      if(e.tipo==="acordeon") costo+=Math.max(0,candidato[2]-muñeca[2]-.10*s)*1.5;
      if (costo >= mejor) return;
      const segmentos=segmentosDelBrazo(hombro,candidato,muñeca,s);
      // El volumen final de la manga tiene pliegues que sobresalen del tubo.
      if(paso && e.tipo==="acordeon" && i===0)
        segmentos[0].vertices=encoger(segmentos[0].vertices,-.006*s);
      if(cajon) segmentos[1].vertices=encoger(segmentos[1].vertices,-.008*s);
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
      // Recorrer toda la circunferencia posible del codo, sin cambiar el largo de los huesos.
      const eje=unidad(restar(muñeca,hombro)), giro=cruz(eje,polo);
      for(const p of [giro,escalarVector(giro,-1),escalarVector(polo,-1)])
        for(const candidato of opcionesCodo(hombro,muñeca,p,s)) evaluar(candidato);
      // El cajonero se inclina hasta que los antebrazos pasan entre las rodillas.
      if(cajon && mejor>=2) falta=Math.max(falta,.01);
      // Último recurso, para tallas muy bajas ante equipo de medida fija.
      if(mejor>=2 && !frontal) {
        for (const dx of [0,.08,.16,.24,.32,.40]) for (const dy of [0,-.12,.12,-.24,.24,-.36,-.48]) for (const dz of [0,.10,-.10,.20,.30])
          evaluar(sumar(preferido,[lado*dx*s,dy*s,dz*s]));
        // Acercar el mejor punto libre al largo real de los huesos.
        for (const paso of [.05,.05,.025,.025,.012,.012]) {
          const desde=codo;
          for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) for (const dz of [-1,0,1]) evaluar(sumar(desde,[dx*paso*s,dy*paso*s,dz*paso*s]));
        }
      }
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
    // Normal del costado donde se opone el pulgar: sigue la inclinación de la caja de bajos.
    const canto = v && !mastil ? escalarVector(unidad(restar(v[1],v[0])),lado) : undefined;
    if(v && mastil) {
      const base=escalarVector(sumar(v[2],v[3]),.5);
      const eje=unidad(restar(v[6],v[2]));
      const apoyos=pisadas.filter(Boolean);
      const centro=apoyos.length ? escalarVector(apoyos.map(p=>p.punto).reduce(sumar),1/apoyos.length) : contacto;
      soporte=sumar(base,escalarVector(eje,producto(restar(centro,base),eje)));
    } else if(v) {
      // Se mide a lo largo del canto: la caja de bajos va inclinada.
      const k=i===0 ? 1 : 0, borde=v[k], eje=unidad(restar(v[k+4],borde));
      soporte=sumar(sumar(borde,escalarVector(eje,producto(restar(contacto,borde),eje)+.042*tallaInstrumento)),[0,.012*tallaInstrumento,0]);
    }
    let apoyoPulgar:Vector|undefined;
    if (tudel) {
      // Sobre la mitad inferior del tudel, entre las dos primeras válvulas.
      const inicio=centroAro(tudel), dir=unidad(restar(centroAro(tudel,true),inicio));
      const medio=escalarVector(sumar(botones[0],botones[1]),.5);
      const centro=sumar(inicio,escalarVector(dir,producto(restar(medio,inicio),dir)));
      const radioTudel=Math.hypot(...restar(tudel.vertices[0],inicio));
      // Perpendicular al tudel, que va inclinado.
      const abajo:Vector=[-.6,0,-.8], radial=unidad(restar(abajo,escalarVector(dir,producto(abajo,dir))));
      apoyoPulgar=sumar(centro,escalarVector(radial,radioTudel+.0004*s));
    }
    if (tubo || pulsaciones.length) contactos[i] = contacto;
    if (pulsar) contactos[i] = botones[1];
    return { respaldo, soporte, canto, pendiente: entreMuslos ? { punto: contacto, tangente: Math.tan(INCLINACION_CAJA*Math.PI/180) } : undefined, apoyoPulgar, lineas, pisadas, botonPorDedo, mano, codo, muñeca, agarre, radio, pulsaciones, botones:pulsar ? botones : undefined, punta: puntas?.[i] ?? (i === 1 ? golpeCampana : undefined) };
  }) as PoseHumana["brazos"];
  // Si una mano no llega, el músico adelanta los hombros y se inclina, como lo haría una persona.
  if(falta>.001){
    const postura=alcanzada ?? (detalle ? posturaEscena(e.tipo,sentado,e.musico?.interpretacion) : neutra);
    const metal=e.tipo==="trombon", tope=.32, [a,b]=postura.alcanceHombros??[0,0];
    const siguiente={...postura,alcanceHombros:[metal ? a : Math.min(.06,a+.02),Math.min(.06,b+.02)] as [number,number],
      avance:metal ? postura.avance : Math.min(tope,postura.avance+.025),giro:metal ? Math.min(28,postura.giro+5) : postura.giro};
    if(siguiente.avance!==postura.avance || siguiente.giro!==postura.giro || siguiente.alcanceHombros[1]!==b)
      return montarMusico(e,instrumentoOriginal,aMedida,detalle,siguiente);
  }
  const persona = figuraHumana({...pose,brazos},base);
  if (pose.piernas?.some(p => p.inclinacion)) persona.juntas.inclinaciones = pose.piernas.map(p => p.inclinacion ?? 0);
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
  if (sentado && (e.tipo === "teclado" || e.tipo==="pianoCola")) {
    // Banqueta de piano: cojín ancho sobre cuatro patas. El pedal de sostenido va bajo el pie derecho.
    const cy = y + .115*s, patas = [[-1,-1],[1,-1],[1,1],[-1,1]];
    asiento.push(caja(0,cy,.505*s,.56*s,.30*s,.044*s,"#6b4a3a"), caja(0,cy,.471*s,.52*s,.28*s,.034*s,"#3b2f2a"),
      ...e.tipo==="teclado" ? [caja(-.160*s,y-.40*s,0,.075*s,.20*s,.022*s,"#8f9aa2")] : []);
    if(e.tipo==="pianoCola"){ for(const pieza of asiento) pieza.color="#20212a"; }
    for (const [a,b] of patas) asiento.push(tramo([a*.235*s,cy+b*.115*s,.012],[a*.235*s,cy+b*.115*s,.475*s],.016,.018,"#3b2f2a"));
  }
  if (entreMuslos) {
    // Butaco de madera: tapa redonda, cuatro patas abiertas y travesaños.
    const cy = y + .09*s, pata = (a:number,b:number,z:number):Vector => {
      const r=(.105+.055*(1-z/(.51*s)))*s; return [a*r,cy+b*r,z]; };
    asiento.push(tramo([0,cy,.512*s],[0,cy,.549*s],.172*s,.177*s,"#b98a56"));
    const esquinas=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(const [a,b] of esquinas) asiento.push(tramo(pata(a,b,.004),pata(a,b,.512*s),.017*s,.020*s,"#a87a49"));
    // El frente queda libre para el pie del tambor.
    for(const [i,z] of [[1,.20],[2,.16],[3,.20]]) {
      const [a,b]=esquinas[i],[c,d]=esquinas[(i+1)%4];
      asiento.push(tramo(pata(a,b,z*s),pata(c,d,z*s),.011*s,.011*s,"#a87a49"));
    }
  } else if (sentado && !cajon && e.tipo !== "teclado" && e.tipo!=="pianoCola") {
    asiento.push(tramo([0,y+.09*s,.505*s],[0,y+.09*s,.549*s],.167*s,.177*s,"#26282b"),
      tramo([0,y+.09*s,.03],[0,y+.09*s,.51*s],.027,.027,"#60696d"));
    for (const dx of [-.13,.13]) asiento.push(tramo([0,y+.09*s,.15*s],[dx*s,y+.19*s,.023],.017,.019,"#42484c"));
    asiento.push(tramo([0,y+.09*s,.15*s],[0,y-.052*s,.023],.017,.019,"#42484c"));
  }
  const baquetas = puntas?.map((punta,i) => {
    const eje = unidad(restar(brazos[i].mano,punta));
    const extremo = fase !== undefined && e.tipo === "bateria"
      ? sumar(punta,escalarVector(eje,.405))
      : sumar(brazos[i].mano,escalarVector(eje,.028));
    return tramo(punta,extremo,.0075,.0105,"#ceb18b");
  }) ?? [];
  const manosCentro = brazos.map(b=>b.mano);
  // En los metales la palma no pulsa el pistón. Medir la yema central sobre su botón.
  const medio = persona.manos.filter(p=>p.apoyoPiston)[1];
  if (medio && botones.length === 3) manosCentro[1] = centroAro(medio,true);
  return { ...persona, flexionCodos, asiento, instrumento, baquetas, manosCentro, contactos, puntas, boquilla };
}
