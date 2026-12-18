import { apoyoLibre, mapaApoyos } from "./stage-plot-apoyos.ts";
import type { Elemento, Plano } from "./stage-plot-modelo.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { ajustesCableado, rutasDeCableado } from "./stage-plot-cableado.ts";
import { producto, cruz, escalar, giroZ, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

type Objeto = {elemento: Elemento; piezas: Pieza[]};
type Terminal = { centro:Vector; eje:Vector };
export type Tendido = { color:number; puerto:number; grupo:number; orden:number; mazo?:string; suelo:Vector[]; origen:Vector[]; destino:Vector[] };
const centro = (v:Vector[])=>escalar(v.reduce(sumar),1/v.length);
const mundo = (e:Elemento,x:number,y:number,z:number)=>sumar([e.x,e.y,e.z],giroZ([x,y,z],e.giro));

// Conservar el orden de las seis tomas originales. Para un patch grande
// repartir las entradas por bancos, sin crear cientos de tomas vacías.
export function tomasCaja(e:Elemento, puertos:number[]) {
  const max=Math.max(6,...puertos);
  const numeros=max<=24 ? Array.from({length:max},(_,i)=>i+1) : [...new Set(puertos)].sort((a,b)=>a-b);
  const cols=numeros.length===16?4:Math.max(3,Math.ceil(Math.sqrt(numeros.length*1.4)));
  const filas=Math.ceil(numeros.length/cols);
  const radio=Math.min(.047,.32*e.ancho/cols,.33*e.fondo/filas);
  return numeros.map((puerto,i)=>{
    const x=((i%cols+.5)/cols-.5)*.84*e.ancho;
    const y=(.5-(Math.floor(i/cols)+.5)/filas)*.84*e.fondo;
    return {puerto,radio,x,y,centro:mundo(e,x,y,e.alto)};
  });
}

function cilindro(a:Vector,b:Vector,r:number,color:string):Pieza {
  const eje=unidad(restar(b,a));
  const u=unidad(cruz(Math.abs(eje[2])>.95?[0,-1,0]:[0,0,1],eje)),v=cruz(eje,u);
  const base=Array.from({length:16},(_,i)=>i);
  const vertices=[a,b].flatMap(p=>base.map(i=>{
    const t=i*Math.PI/8;
    return sumar(p,sumar(escalar(u,r*Math.cos(t)),escalar(v,r*Math.sin(t))));
  }));
  const caras=[base.slice().reverse(),base.map(i=>i+16),...base.map(i=>[i,(i+1)%16,(i+1)%16+16,i+16])];
  return {vertices,caras,color,ladosCilindro:16};
}

function salida({elemento:e,piezas}:Objeto, canal:number):Terminal|undefined {
  const frontal:Vector=giroZ([0,-1,0],e.giro);
  const local=(x:number,y:number,z:number):Terminal=>({centro:mundo(e,x*e.ancho,y*e.fondo,z*e.alto),eje:frontal});
  const borde=(p:Pieza,n:number)=>centro(p.vertices.slice(0,n));
  if(e.tipo==="di"){
    const tomas=piezas.filter(p=>p.frente==="jack");
    const p=tomas[canal%tomas.length];
    if(p) return {centro:centro(p.vertices.slice(16)),eje:[0,0,1]};
  }
  // Panel visto desde atrás. L/MONO es la primera salida utilizada.
  // Interpolar sobre la carcasa transformada, incluso si el músico la gira.
  const trasera=(p:Pieza,x:number):Terminal=>{
    const v=p.vertices;
    const borde=centro([v[0],v[4]]);
    const ancho=restar(v[1],v[0]);
    const eje=unidad(restar(v[0],v[3]));
    return {centro:sumar(borde,escalar(ancho,x)),eje};
  };
  if(e.tipo==="bateriaMalla" || e.tipo==="bateriaCompacta"){
    const modulo=piezas.find(p=>p.salidasModulo);
    if(modulo?.salidasModulo) return trasera(modulo,modulo.salidasModulo[canal % modulo.salidasModulo.length]);
  }
  if(e.modeloComercial==="Roland SPD-SX") return trasera(piezas[0],.76-.055*canal);
  if(e.tipo==="guitarra" || e.tipo==="bajo"){
    const cuerpo=piezas.find(p=>p.ejeVeta);
    if(cuerpo){
      const [a,b]=cuerpo.ejeVeta!;
      const v=cuerpo.vertices;
      if(e.modeloComercial==="Yamaha Pacifica PAC112V" || e.modeloComercial==="Yamaha TRBX304"){
        // Canto inferior, a media profundidad entre ambos biseles.
        const n=cuerpo.caras[0].length;
        const i=n===27?4:17;
        const lado=(j:number)=>centro([v[n+j],v[2*n+j]]);
        const normal=unidad(cruz(restar(lado(i+1),lado(i-1)),restar(v[2*n+i],v[n+i])));
        return {centro:lado(i),eje:escalar(normal,-1)};
      }
      const eje=unidad(cruz(restar(v[b],v[a]),restar(v[0],v[a])));
      return {centro:sumar(escalar(v[a],.55),escalar(v[18],.45)),eje};
    }
  }
  if(e.tipo==="teclado"){
    const p=piezas[0].vertices;
    return {centro:sumar(centro([p[2],p[3],p[6],p[7]]),giroZ([(.18+canal*.036)*e.ancho,0,0],e.giro)),eje:frontal};
  }
  if(e.tipo==="pad") return local(-.12+.09*canal,-.455,.92);
  if(e.tipo==="voz" || ["micInstrumento","micAereo","micJirafaCorta","micPinza"].includes(e.tipo)){
    const p=piezas.find(p=>p.conectorMicro) ?? (e.tipo==="voz" ? piezas[e.modeloComercial?5:2] : piezas[e.tipo==="micPinza"?1:5]);
    if(!p) return;
    const n=p.anilloSuave??p.ladosCilindro??4, inicio=borde(p,n);
    return {centro:inicio,eje:unidad(restar(inicio,centro(p.vertices.slice(n,2*n))))};
  }
}

function enchufe(piezas:Pieza[],t:Terminal,radio:number,marca="#455465",micro=false){
  const p=(d:number)=>sumar(t.centro,escalar(t.eje,d*radio));
  if(micro){
    for(const [inicio,fin,r,color] of [
      [0,.23,1.08,"#bbc1c4"],[.23,.4,.96,"#333940"],[.4,2.46,1,"#949ea7"],
      [2.46,2.63,.99,"#383f49"],[2.63,3.1,.98,marca],[3.1,3.58,.9,"#191c23"],
      [3.58,3.83,.76,"#0f151e"],[3.83,4.04,.78,"#222833"],[4.04,4.28,.66,"#12161c"],
      [4.28,4.6,.56,"#21262d"]] as const){
      const pieza=cilindro(p(inicio),p(fin),r*radio,color);
      if(inicio===0 || inicio===.4) pieza.material="cromo";
      piezas.push(pieza);
    }
    return p(4.6);
  }
  const cuerpo=cilindro(p(0),p(2.6),radio,"#8e98a1");
  cuerpo.material="cromo";
  const arandela=cilindro(p(-.18),p(.25),radio*1.36,"#afb4b8");
  arandela.material="cromo";
  piezas.push(arandela,cuerpo,cilindro(p(2.6),p(3.1),radio*1.04,marca),
    cilindro(p(3.1),p(4.6),radio*.74,"#171d25"));
  return p(4.6);
}

// En el aéreo el conector apunta hacia arriba. Darle espacio para
// volver hacia la jirafa antes de descender, sin doblar el alivio.
function caidaMicro(a:Vector,eje:Vector,b:Vector):Vector[]{
  const vertical=eje[2]>.7;
  const alto=Math.max(0,a[2]-b[2]);
  const avance=Math.min(.12,alto*.21);
  const c=sumar(a,escalar(eje,avance));
  if(alto<.3 || (vertical && Math.hypot(eje[0],eje[1])<.001)) return caida(a,eje,b);
  const destino=vertical ? sumar(a,escalar(unidad([eje[0],eje[1],0]),avance*1.3)) : c;
  const d:Vector=[destino[0],destino[1],a[2]-avance*.25];
  const fin:Vector=[destino[0],destino[1],a[2]-avance];
  const curva=Array.from({length:20},(_,i)=>{
    const t=i/20,u=1-t;
    return sumar(sumar(escalar(a,u**3),escalar(c,3*u*u*t)),sumar(escalar(d,3*u*t*t),escalar(fin,t**3)));
  });
  return [...curva,...caida(fin,[0,0,-1],b)];
}

// Bézier con salida tangente al conector, alivio de tensión y llegada
// horizontal al suelo. La curva se calcula en metros, antes de proyectarla.
export function caida(a:Vector,eje:Vector,b:Vector):Vector[]{
  const delta=restar(b,a), l=Math.hypot(delta[0],delta[1]);
  // Limitar el alivio en conectores bajos orientados hacia el piso.
  const salida=eje[2]<0 ? Math.max(0,(a[2]-b[2])*.7/-eje[2]) : Infinity;
  const c=sumar(a,escalar(eje,Math.min(salida,.22,.11+l*.18)));
  const d:Vector=[b[0]-delta[0]*.35,b[1]-delta[1]*.35,b[2]];
  const vertical=eje[2]>.95;
  if(vertical) {
    // Dos arcos con tangente horizontal común en la cresta. La proyección
    // sobre el piso siempre avanza desde la toma hasta el punto de apoyo.
    const punto=(t:number,z:number):Vector=>[a[0]+delta[0]*t,a[1]+delta[1]*t,z];
    const h=Math.min(.09,l*.25),z=a[2]+h;
    const cima=punto(.31,z);
    const tramo=(p:Vector,q:Vector,r:Vector,s:Vector,t:number)=>{
      const u=1-t;
      return sumar(sumar(escalar(p,u**3),escalar(q,3*u*u*t)),sumar(escalar(r,3*u*t*t),escalar(s,t**3)));
    };
    return Array.from({length:33},(_,i)=>i<=10
      ? tramo(a,punto(0,a[2]+h*.68),punto(.15,z),cima,i/10)
      : tramo(cima,punto(.66,z),punto(.68,b[2]),b,(i-10)/22));
  }
  return Array.from({length:25},(_,i)=>{
    const t=i/24,u=1-t;
    return sumar(sumar(escalar(a,u**3),escalar(c,3*u*u*t)),sumar(escalar(d,3*u*t*t),escalar(b,t**3)));
  });
}

// Dividir la tapa y la base para que cada zona oculte solo lo que tiene detrás.
function panelCaja(p:Pieza,lateral=false):Pieza {
  if(!lateral && p.vertices.length!==8) return p;
  const vertices:Vector[]=[], caras:number[][]=[];
  for(const f of p.caras){
    const [a,b,,d]=f.map(k=>p.vertices[k]);
    if(lateral && f.every(k=>p.vertices[k][2]===a[2])){
      const base=vertices.length;
      caras.push(f.map((k,i)=>base+i));
      vertices.push(...f.map(k=>p.vertices[k]));
      continue;
    }
    const u=restar(b,a),v=restar(d,a);
    const nx=Math.min(96,Math.ceil(Math.hypot(...u)/.045)),ny=Math.min(96,Math.ceil(Math.hypot(...v)/.045));
    const base=vertices.length;
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const k=base+j*(nx+1)+i;
      vertices.push(sumar(a,sumar(escalar(u,i/nx),escalar(v,j/ny))));
      if(i<nx && j<ny) caras.push([k,k+1,k+nx+2,k+nx+1]);
    }
  }
  return {...p,vertices,caras};
}

// Pequeña holgura entre los codos, sin mover los puntos de apoyo ni
// alterar la ruta de medición. La pendiente es nula en ambos extremos.
export function holgura(puntos:Vector[],puerto:number,margen=1):Vector[]{
  const curva:Vector[]=[];
  puntos.forEach((b,i)=>{
    if(i){
      const a=puntos[i-1], delta=restar(b,a);
      const largo=Math.hypot(delta[0],delta[1]);
      if(largo>.36){
        const pasos=Math.max(8,Math.ceil(largo/.16));
        const normal:Vector=[-delta[1]/largo,delta[0]/largo,0];
        for(let j=1;j<pasos;j++){
          const t=j/pasos;
          const onda=Math.sin(Math.PI*t)**2*Math.cos(2*t+puerto*1.7);
          const amplitud=Math.min(.055,largo*.032)*Math.sqrt(Math.min(1,margen));
          curva.push(sumar(sumar(a,escalar(delta,t)),escalar(normal,onda*amplitud)));
        }
      }
    }
    curva.push(b);
  });
  return curva;
}

// Asignar carriles por lado de la caja en su propio sistema de coordenadas.
// Ordenar por posición transversal de la toma. Dentro de una fila,
// la salida más profunda se abre primero hacia el centro del mazo.
function abanico(caja:Elemento,rutas:ReturnType<typeof rutasDeCableado>,apoyos:Set<number>,tomas:ReturnType<typeof tomasCaja>){
  const lados=new Map<number,{puerto:number;pos:number;fondo:number}[]>();
  const salidas=new Map<number,{pie:Vector;eje:Vector;marca:string}>();
  for(const {equipo,puertos} of rutas){
    const [x,y]=giroZ([equipo.x-caja.x,equipo.y-caja.y,0],-caja.giro);
    const lado=Math.abs(x)>Math.abs(y)?(x>0?0:180):(y>0?90:-90);
    if(!lados.has(lado)) lados.set(lado,[]);
    for(const puerto of puertos){
      const toma=tomas.find(t=>t.puerto===puerto)!;
      const [fondo,pos]=giroZ([toma.x,toma.y,0],-lado);
      lados.get(lado)!.push({puerto,pos,fondo});
    }
  }
  const usados:Vector[]=[];
  const marcas=["#e2ac46","#5ea9ca","#d87a60","#83b68a","#c795d9","#d7dbdf","#50c4b7","#c65e84"];
  let primerMazo=0;
  for(const [lado,grupo] of lados){
    const fondo=(lado%180===0?caja.ancho:caja.fondo)/2;
    const eje=giroZ([1,0,0],caja.giro+lado);
    const transversal:Vector=[-eje[1],eje[0],0];
    grupo.sort((a,b)=>Math.abs(a.pos-b.pos)>1e-6?a.pos-b.pos:(a.pos<0?-1:1)*(a.fondo-b.fondo));
    // Mover el conjunto antes de desviar una línea de forma independiente.
    const bases=grupo.map((_,i)=>{
      const separacion=.014;
      const hueco=.016;
      const offset=separacion*(i-(grupo.length-1)/2)+hueco*(Math.floor(i/4)-Math.floor((grupo.length-1)/4)/2);
      return sumar([caja.x,caja.y,caja.z+.009],escalar(transversal,offset));
    });
    const libre=[0,-.035,.035,-.07,.07,-.105,.105].find(d=>bases.every(base=>{
      const p=sumar(base,escalar(eje,fondo+.24+d));
      return apoyoLibre(p,apoyos)===p;
    }))??0;
    grupo.forEach(({puerto},i)=>{
      const base=bases[i];
      let pie=apoyoLibre(sumar(base,escalar(eje,fondo+.24+libre)),apoyos);
      // Si el desvío por un soporte juntó dos extremos, buscar otro apoyo.
      for(let k=1;k<=12 && usados.some(p=>Math.hypot(...restar(p,pie))<.011);k++){
        pie=apoyoLibre(sumar(base,escalar(eje,fondo+.24+.025*k)),apoyos);
      }
      usados.push(pie);
      // La misma cinta identifica cada grupo en los dos extremos y el amarre.
      const marca=marcas[(primerMazo+Math.floor(i/4))%marcas.length];
      salidas.set(puerto,{pie,eje,marca});
    });
    primerMazo+=Math.ceil(grupo.length/4);
  }
  return salidas;
}

// Distancia entre segmentos finitos, incluyendo los extremos y los casos
// paralelos. La comparación en 3D permite que un arco pase sobre otro.
export function distanciaTramos(a:Vector,b:Vector,c:Vector,d:Vector){
  const u=restar(b,a),v=restar(d,c),w=restar(a,c);
  const A=producto(u,u),B=producto(u,v),C=producto(v,v),D=producto(u,w),E=producto(v,w);
  const det=A*C-B*B;
  const limitar=(t:number)=>Math.max(0,Math.min(1,t));
  let s=det>1e-18?limitar((B*E-C*D)/det):0;
  const t=C?limitar((s*B+E)/C):0;
  s=A?limitar((t*B-D)/A):0;
  return Math.hypot(...restar(sumar(w,escalar(u,s)),escalar(v,t)));
}

function separacionArcos(arco:Vector[],vecinos:Vector[][]){
  let minimo=.010;
  for(const vecino of vecinos) for(let i=1;i<arco.length;i++){
    const a=arco[i-1],b=arco[i];
    for(let j=1;j<vecino.length;j++){
      const c=vecino[j-1],d=vecino[j];
      if(Math.max(a[0],b[0])+minimo<Math.min(c[0],d[0]) || Math.min(a[0],b[0])-minimo>Math.max(c[0],d[0]) ||
         Math.max(a[1],b[1])+minimo<Math.min(c[1],d[1]) || Math.min(a[1],b[1])-minimo>Math.max(c[1],d[1]) ||
         Math.max(a[2],b[2])+minimo<Math.min(c[2],d[2]) || Math.min(a[2],b[2])-minimo>Math.max(c[2],d[2])) continue;
      minimo=Math.min(minimo,distanciaTramos(a,b,c,d));
    }
  }
  return minimo;
}

// La deriva transversal termina antes del descenso. El polinomio de altura
// deja tangente vertical en el conector y horizontal en el contacto.
function caidaMazo(inicio:Vector,pie:Vector,eje:Vector,vecinos:Vector[][]):Vector[]{
  const n:Vector=[-eje[1],eje[0],0];
  const d=restar(pie,inicio),l=producto(d,eje),desplazamiento=producto(d,n);
  const altura=.086+Math.max(0,l-.28)*.28;
  const suave=(t:number)=>t*t*(3-2*t);
  const curva=(alza:number,lado:number)=>Array.from({length:41},(_,i)=>{
    if(!i) return inicio;
    if(i===40) return pie;
    const t=i/40,u=1-t;
    const x=l*t*t*(2-t);
    const y=desplazamiento*suave(Math.min(1,t/.48))+lado*16*t*t*u*u;
    const z=(altura+alza)*16*t*t*u*u+1.25*altura*t*u*u*u+suave(Math.max(0,(t-.46)/.54))*d[2];
    return sumar(inicio,sumar(escalar(eje,x),sumar(escalar(n,y),[0,0,z])));
  });
  // Mantener la forma inicial salvo que otra cubierta invada su espacio.
  let mejor=curva(0,0),distancia=separacionArcos(mejor,vecinos);
  for(const [alza,lado] of [[.02,0],[-.02,0],[0,.018],[0,-.018],[.045,0],[.035,.025],[.035,-.025],[.075,0]]){
    if(distancia>=.009) break;
    const alternativa=curva(alza,lado),libre=separacionArcos(alternativa,vecinos);
    if(libre>distancia){mejor=alternativa;distancia=libre;}
  }
  vecinos.push(mejor);
  return mejor;
}

export function prepararTendidos(plano:Plano,objetos:Objeto[],apoyos?:Set<number>):Tendido[]{
  if(!ajustesCableado(plano).visible) return [];
  apoyos ??= mapaApoyos(objetos);
  const rutas=rutasDeCableado(plano), mapa=new Map(objetos.map(o=>[o.elemento.id,o]));
  // Evitar que el centro de un faldón largo oculte la caída del extremo.
  if(rutas.length) for(const o of objetos){
    if(o.elemento.tipo==="tarima") o.piezas=o.piezas.map(p=>panelCaja(p,true));
  }
  const salidas=new Map<string,ReturnType<typeof abanico>>();
  const tarimas=plano.elementos.filter(e=>e.tipo==="tarima");
  const nivel=([x,y]:Vector)=>Math.max(0,...tarimas.map(e=>{
    const [u,v]=giroZ([x-e.x,y-e.y,0],-e.giro);
    return Math.abs(u)<=e.ancho/2 && Math.abs(v)<=e.fondo/2?e.z+e.alto:0;
  }));
  const tomas=new Map<string,ReturnType<typeof tomasCaja>>();
  for(const {caja} of rutas){
    if(tomas.has(caja.id)) continue;
    const o=mapa.get(caja.id);
    if(!o) continue;
    const asignadas=rutas.filter(r=>r.caja.id===caja.id);
    const puertos=asignadas.flatMap(r=>r.puertos);
    const grupo=tomasCaja(caja,puertos);
    if(puertos.length>=8) salidas.set(caja.id,abanico(caja,asignadas,apoyos,grupo));
    tomas.set(caja.id,grupo);
    o.piezas=o.piezas.filter(p=>p.frente!=="xlr").map(p=>panelCaja(p));
    for(const t of grupo){
      const p=cilindro(restar(t.centro,[0,0,caja.alto*.05]),t.centro,t.radio,"#161d25");
      p.frente="xlr";
      o.piezas.push(p);
    }
  }
  const arcos=new Map<string,Vector[][]>();
  const lineas:Tendido[]=[];
  for(const {equipo,caja,puntos,puertos,color} of rutas){
    const fuente=mapa.get(equipo.id),destino=mapa.get(caja.id);
    if(!fuente || !destino) continue;
    puertos.forEach((puerto,i)=>{
      const t=tomas.get(caja.id)?.find(t=>t.puerto===puerto);
      if(!t) return;
      const suelo:Vector[]=puntos.map(([x,y])=>[x,y,.009]);
      const carril=salidas.get(caja.id)?.get(puerto);
      const conexion=salida(fuente,i);
      let origen:Vector[]=[];
      if(conexion){
        const jack=["guitarra","bajo","pad","bateriaMalla","bateriaCompacta","teclado"].includes(equipo.tipo);
        const micro=fuente.piezas.some(p=>p.conectorMicro);
        const a=enchufe(fuente.piezas,conexion,jack ? .007 : .010,carril?.marca,micro);
        let avance=giroZ([.042*i,-.28,0],equipo.giro);
        // El par sale por fuera de la pata del rack sin cruzar los pedales.
        if(equipo.tipo==="bateriaCompacta" || equipo.tipo==="bateriaMalla")
          avance=giroZ([-.09-.012*i,-.28,0],equipo.giro);
        if(carril && equipo.tipo==="di"){
          const [dx,dy]=restar(carril.pie,a);
          const l=Math.hypot(dx,dy);
          if(l>.2) avance=escalar([dx,dy,0],Math.min(.28/l,.42));
        }
        const b=apoyoLibre(sumar(a,avance),apoyos);
        b[2]=nivel(b)+.009;
        origen=micro ? caidaMicro(a,conexion.eje,b) : caida(a,conexion.eje,b);
        suelo[0]=[b[0],b[1],.009];
      }
      const inicio=enchufe(destino.piezas,{centro:t.centro,eje:[0,0,1]},Math.min(.014,t.radio*.62),carril?.marca);
      const sentido=t.y>0?1:-1;
      // Abrir el abanico hacia el tramo de llegada, en el marco de la caja.
      const [lateral]=giroZ(restar(suelo[suelo.length-2],t.centro),-caja.giro);
      const apertura=Math.max(-.105,Math.min(.105,lateral*.28));
      const pie=carril?.pie??apoyoLibre(mundo(caja,t.x*1.12+apertura,sentido*(caja.fondo/2+.26),.009),apoyos);
      pie[2]=nivel(pie)+.009;
      suelo[suelo.length-1]=[pie[0],pie[1],.009];
      // Prolongar las tangentes antes de redondear los giros del piso.
      const prolongar=(curva:Vector[])=>{
        const ultimo=curva[curva.length-1], delta=restar(ultimo,curva[curva.length-2]);
        const direccion:Vector=[delta[0],delta[1],0];
        return sumar([ultimo[0],ultimo[1],.009],escalar(unidad(direccion),.13));
      };
      let bajada:Vector[];
      if(carril){
        // Conservar el eje del mazo en los últimos centímetros. Descartar
        // los quiebres del esquema 2D que harían volver sobre la caja.
        const {eje}=carril;
        if(!arcos.has(caja.id)) arcos.set(caja.id,[]);
        bajada=caidaMazo(inicio,pie,eje,arcos.get(caja.id)!);
        const delta=restar(suelo[0],pie);
        const distancia=delta[0]*eje[0]+delta[1]*eje[1];
        const fin=suelo.at(-1)!;
        suelo.splice(1,suelo.length-2);
        if(distancia>.12){
          // Abrir primero las derivaciones laterales. Dejar correr rectos
          // los cables que continúan en la misma dirección.
          const lateral=Math.abs(delta[0]*eje[1]-delta[1]*eje[0]);
          const avance=Math.min(.23+.38*distancia/Math.hypot(distancia,lateral),distancia*.48);
          suelo.splice(1,0,sumar(fin,escalar(eje,avance)));
        }
      } else {
        bajada=caida(inicio,[0,0,1],pie);
        suelo.splice(-1,0,prolongar(bajada));
      }
      if(origen.length) suelo.splice(1,0,prolongar(origen));
      lineas.push({color,puerto,mazo:carril?.marca,grupo:puertos[0],orden:i-(puertos.length-1)/2,suelo,origen,destino:bajada.reverse()});
    });
  }
  return lineas;
}

