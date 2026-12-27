import type { Pieza } from "./stage-plot-equipo.ts";
import type { Elemento } from "./stage-plot-modelo.ts";
import { cruz, escalar, giroZ, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { pielDeAnillos, subdividirPerfil } from "./stage-plot-humano.ts";
import { alFrenteDelTubo, giroDelPabellon } from "./stage-plot-saxofonista.ts";

const laton="#d99c44", plata="#b1b6bb", negro="#242830";
type Perfil = [avance:number,radio:number][];

// Los radios se miden en metros perpendicularmente al eje del tubo.
export function torno(a:Vector,b:Vector,perfil:Perfil,color:string,n=16):Pieza {
  const eje=unidad(restar(b,a));
  const u=unidad(cruz(eje,Math.abs(eje[2])<.9?[0,0,1]:[0,1,0])), v=cruz(eje,u);
  const pieza=pielDeAnillos(perfil.map(([t,r])=>{
    const p=sumar(a,escalar(restar(b,a),t));
    return Array.from({length:n},(_,i)=>{
      const ang=2*Math.PI*i/n;
      return sumar(p,sumar(escalar(u,r*Math.cos(ang)),escalar(v,r*Math.sin(ang))));
    });
  }),color);
  pieza.pulido=color===laton || color===plata;
  pieza.torneado=perfil.length>2 && perfil.some(([,r])=>r!==perfil[0][1]);
  return pieza;
}
function tubo(a:Vector,b:Vector,r:number,color=laton):Pieza {
  // Separar las caras largas para ordenar correctamente los dedos en ambas vistas.
  const n=Math.max(1,Math.ceil(Math.hypot(...restar(b,a))/.055));
  const pieza=torno(a,b,Array.from({length:n+1},(_,i)=>[i/n,r]),color,12);
  pieza.tuboRecto=pieza.pulido;
  return pieza;
}

// Muestrear los reflejos locales entre los extremos de las caras largas.
// Limitar la subdivisión axial para mantener el coste acotado al acercarse.
export function detallarTubo(p:Pieza,diametro:number):Pieza {
  const n=p.anilloSuave;
  if(!n || !p.tuboRecto || diametro<25) return p;
  const v=p.vertices, largo=Math.hypot(...restar(v[n],v[0]));
  const pasos=Math.min(4,Math.ceil(largo/(diametro>55 ? .014 : .024)));
  if(pasos<2) return p;
  const filas:Vector[][]=[];
  for(let i=0;i<v.length-n;i+=n){
    const fila=v.slice(i,i+n);
    filas.push(fila);
    for(let k=1;k<pasos;k++){
      filas.push(fila.map((a,j)=>sumar(a,escalar(restar(v[i+n+j],a),k/pasos))));
    }
  }
  filas.push(v.slice(-n));
  return {...p,...pielDeAnillos(filas,p.color)};
}

// El marco se transporta por la curva para mantener la sección circular
// en los retornos de la bomba y la vara.
export function curva(ruta:Vector[],radio:number|number[],color=laton):Pieza {
  let u:Vector=[0,0,1];
  const filas=ruta.map((p,i)=>{
    const eje=unidad(restar(ruta[i+1]??p,ruta[i-1]??p));
    if(Math.abs(producto(u,eje))>.99) u=[1,0,0];
    u=unidad(restar(u,escalar(eje,producto(u,eje))));
    const v=cruz(eje,u), r=typeof radio==="number" ? radio : radio[i];
    return Array.from({length:12},(_,j)=>{
      const a=j*Math.PI/6;
      return sumar(p,sumar(escalar(u,r*Math.cos(a)),escalar(v,r*Math.sin(a))));
    });
  });
  return {...pielDeAnillos(filas,color),pulido:true,tuboCurvo:true};
}

export function suavizarPerfilMetal(p:Pieza):Pieza {
  return p.bordePabellon || p.tuboCurvo ? subdividirPerfil(p) : p;
}

// Metros por unidad del instrumento, como en puntoDelSaxo. Trabajar en metros conserva redondos los tubos.
const medidaSaxo:Vector=[.32,.29,.73];

/** Saxofón de tubo cónico con culata, pabellón, llaves y guardas. En las manos el pabellón gira hacia el público. */
export function saxofon3d(enManos:boolean):Pieza[] {
  const m=([x,y,z]:Vector):Vector=>[x*medidaSaxo[0],y*medidaSaxo[1],z*medidaSaxo[2]];
  const girado=(p:Vector):Vector=>{
    if(!enManos) return m(p);
    const [x,y]=giroZ([p[0]+.13,p[1]-.04,0],giroDelPabellon);
    return m([x-.13,y+.04,p[2]]);
  };
  const suave=(puntos:Vector[],radios:number[]):[Vector[],number[]]=>{
    const ruta:Vector[]=[], r:number[]=[];
    for(let i=0;i+1<puntos.length;i++){
      const a=puntos[Math.max(0,i-1)],b=puntos[i],c=puntos[i+1],d=puntos[Math.min(puntos.length-1,i+2)];
      for(let k=0;k<5;k++){
        const t=k/5;
        ruta.push([0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3)) as Vector);
        r.push(radios[i]+(radios[i+1]-radios[i])*t);
      }
    }
    return [[...ruta,puntos.at(-1)!],[...r,radios.at(-1)!]];
  };
  const eje=(z:number):Vector=>m([-.13-(z-.27)/.55*.04,.04,z]);
  const radio=(z:number)=>.0245-(z-.27)/.55*.0105;
  const frente:Vector=[0,enManos?1:-1,0];
  const inicio=girado([.24,-.19,.36]), fin=girado([.33,-.225,.58]);
  const tudel=suave([m([-.262,-.012,.898]),m([-.23,.012,.905]),m([-.19,.034,.885]),eje(.845),eje(.81)],[.0082,.0092,.0105,.0122,.0128]);
  const culata=suave([eje(.27),m([-.123,.04,.2]),girado([-.09,.03,.135]),girado([0,0,.09]),girado([.1,-.06,.09]),girado([.19,-.13,.15]),
    girado([.23,-.175,.25]),inicio],[.0245,.0256,.0268,.028,.0288,.0296,.0304,.0312]);
  const piezas:Pieza[]=[curva(...tudel),torno(eje(.84),eje(.27),Array.from({length:9},(_,i)=>[i/8,.0140+i*.0105/8]),laton),curva(...culata)];
  const r0=.0312,boca=.063;
  const campana=torno(inicio,fin,[[0,r0],[.2,r0*1.04],[.42,r0*1.13],[.6,r0*1.27],[.75,r0*1.44],[.87,r0*1.64],[.95,r0*1.84],[.99,boca*.985],[1,boca],
    [1.012,boca*.985],[1.004,boca*.95],[.95,r0*1.75],[.86,r0*1.54],[.72,r0*1.34],[.55,r0*1.17],[.36,r0*1.03],[.15,r0*.9]],laton,28);
  campana.bordePabellon=9;
  campana.sombraAros=[1,1,1,1,1,1,1,1,1,1,.95,.93,.87,.73,.47,.24,.08];
  piezas.push(campana);
  const aro=(z:number,r:number,alto=.009)=>piezas.push(torno(eje(z),sumar(eje(z),[0,0,-alto]),[[0,r*.98],[.12,r*1.05],[.88,r*1.05],[1,r*.98]],plata));
  aro(.846,.0152,.014);aro(.29,.0258);
  const pasoCulata=culata[0][24], haciaPabellon=unidad(restar(culata[0][25],culata[0][23]));
  piezas.push(torno(pasoCulata,sumar(pasoCulata,escalar(haciaPabellon,.008)),[[0,.0288],[.15,.0308],[.85,.0308],[1,.0288]],plata));
  // Las zapatillas siguen la conicidad del tubo; los nácares quedan bajo los dedos.
  const llave=(centro:Vector,normal:Vector,r:number,nacar=false)=>{
    piezas.push(torno(centro,sumar(centro,escalar(normal,.0075)),[[0,r*.82],[.3,r*.86],[.42,r],[.8,r],[1,r*.8],[1.02,r*.5],[1.02,.0004]],laton,14));
    if(!nacar) return;
    const p=torno(sumar(centro,escalar(normal,.0072)),sumar(centro,escalar(normal,.0102)),[[0,r*.52],[.6,r*.5],[1,r*.34],[1.05,.0003]],"#ece6d8",12);
    p.superficie="nacar";
    piezas.push(p);
  };
  for(const [i,z] of [.77,.72,.675,.63,.54,.49,.44].entries())
    llave(sumar(eje(z),escalar(frente,radio(z)*.97)),frente,.0098+i*.0007,i!==3);
  const lateral:Vector=[enManos?-1:1,0,0];
  for(const z of [.37,.325]) llave(sumar(eje(z),escalar(frente,radio(z)*.97)),frente,.0165);
  for(const [lado,z1,z2] of [[1,.80,.33],[-1,.80,.56],[-1,.545,.33]]){
    const en=(z:number)=>sumar(eje(z),sumar(escalar(frente,radio(z)*.78),escalar(lateral,lado*(radio(z)*.85+.0035))));
    piezas.push(tubo(en(z1),en(z2),.0023,plata));
    for(const z of [z1-.01,(z1+z2)/2,z2+.01]) piezas.push(tubo(sumar(eje(z),escalar(restar(en(z),eje(z)),.7)),sumar(en(z),escalar(unidad(restar(en(z),eje(z))),.002)),.0026));
  }
  // Llaves graves del pabellón con su guarda, y el puente que lo une al cuerpo.
  const afuera=unidad([inicio[0]-eje(.36)[0],inicio[1]-eje(.36)[1],0]);
  const costado:Vector=[-afuera[1],afuera[0],0];
  for(const [t,r] of [[.02,.0195],[.27,.0205]]){
    const c=sumar(inicio,escalar(restar(fin,inicio),t)), n=unidad(sumar(costado,escalar(afuera,.35)));
    llave(sumar(c,escalar(n,.0305)),n,r);
    const b=sumar(c,escalar(n,.0415));
    piezas.push(curva([sumar(b,[0,0,-.021]),sumar(b,sumar(escalar(n,.005),[0,0,-.01])),sumar(b,escalar(n,.007)),sumar(b,sumar(escalar(n,.005),[0,0,.01])),sumar(b,[0,0,.021])],.0021,laton));
  }
  piezas.push(tubo(sumar(eje(.40),escalar(afuera,radio(.4)*.9)),sumar(inicio,sumar(escalar(afuera,-.029),[0,0,.012])),.0032));
  if(!enManos) piezas.push(torno(m([-.25,0,.89]),m([-.35,-.11,.95]),[[0,.0098],[.12,.0125],[.6,.0115],[1,.005]],negro));
  // El apoyo del pulgar va en la cara opuesta a las llaves.
  piezas.push(tubo(sumar(eje(.50),escalar(frente,-radio(.5)*.95)),sumar(eje(.485),escalar(frente,-radio(.5)-.012)),.0034,negro));
  return piezas.map(p=>({...p,vertices:p.vertices.map(([x,y,z]):Vector=>[x/medidaSaxo[0],y/medidaSaxo[1],z/medidaSaxo[2]])}));
}

/** Separación lateral de los tubos de la trompeta en las manos, frente a la del soporte. */
export const TUBOS_JUNTOS=.55;
export function metalDeViento(trombon:boolean,vertical=false):Pieza[] {
  // Coincidir con la transformación de las manos y con el soporte vertical.
  const escala:Vector=trombon?[.27,1.08,.4]:vertical?[.31*.84,.63*.885,.34*.94]:[.31,.54,.27];
  // En las manos, los dos tubos van pegados a los pistones, como en la trompeta real.
  const junto=trombon || vertical ? 1 : TUBOS_JUNTOS;
  const p=(x:number,y:number,z:number):Vector=>[(Math.abs(x)>.1 ? x*junto : x)*escala[0],y*escala[1],z*escala[2]];
  const piezas:Pieza[]=[];
  const r=trombon ? .009 : .0078, boca=trombon ? .088 : .062;
  const recto=(a:Vector,b:Vector,radio=r,color=laton)=>piezas.push(tubo(a,b,radio,color));
  const retorno=(a:Vector,b:Vector,signo:number,radio=r)=>{
    const centro=escalar(sumar(a,b),.5), d=restar(a,centro);
    piezas.push(curva(Array.from({length:13},(_,j)=>{
      const t=Math.PI*j/12;
      return sumar(sumar(centro,escalar(d,Math.cos(t))),[0,signo*Math.hypot(...d)*Math.sin(t),0]);
    }),radio));
  };
  // Una sola pared vuelve por el interior del pabellón hasta la garganta.
  const perfil:Perfil=[[0,r],[.24,r*1.17],[.51,r*1.58],[.7,boca*.24],[.83,boca*.36],
    [.93,boca*.56],[.978,boca*.8],[.993,boca*.97],[1,boca],[1.009,boca*.99],
    [1.008,boca*.963],[.991,boca*.78],[.945,boca*.54],[.846,boca*.34],
    [.72,boca*.22],[.52,r*1.25],[.32,r*.83]];
  const campana=torno(p(.2,-.105,.57),p(.2,-.473,.57),perfil,laton,32);
  campana.bordePabellon=9;
  campana.sombraAros=[1,1,1,1,1,1,1,1,1,1,.95,.93,.87,.73,.47,.24,.08];
  piezas.push(campana);
  const final=p(.2,-.105,.57);
  const boquilla=p(-.15,.45,.60);
  piezas.push(torno(p(-.15,.33,.60),boquilla,[[0,r],[.5,r*.86],[.78,.012],[.95,.014],[1,.014]],plata));
  if(trombon){
    // El centro del travesaño coincide con el agarre de la mano derecha.
    const x1=-.29,x2=-.12,z1=.405,z2=.075;
    for(const [x,z] of [[x1,z1],[x2,z2]]){
      recto(p(x,.23,z),p(x,.19,z),.0088,plata);
      recto(p(x,.19,z),p(x,-.04,z),.0095);
      recto(p(x,-.04,z),p(x,-.415,z),.0088,plata);
      for(const y of [-.415,-.045,.18]) recto(p(x,y,z),p(x,y+.012,z),.0112,plata);
    }
    retorno(p(x1,-.415,z1),p(x2,-.415,z2),-1,.009);
    recto(p(x1,-.02,z1),p(x2,-.02,z2),.006);
    piezas[piezas.length-1].contactoMano="vara";
    recto(p(x1,.194,z1),p(x2,.194,z2),.006);
    piezas.push(curva([p(-.15,.34,.6),p(-.15,.31,.6),p(-.17,.286,.56),
      p(-.265,.255,.43),p(x1,.23,z1)],r));
    recto(p(x2,.23,z2),p(x2,.23,.57));
    piezas[piezas.length-1].contactoMano="apoyo";
    recto(p(x2,.23,.57),p(x2,.42,.57));
    retorno(p(x2,.42,.57),p(.2,.42,.57),1);
    recto(p(.2,.42,.57),final);
    for(const y of [.245,.37]) recto(p(x2,y,.57),p(.2,y,.57),.005,plata);
    recto(p(-.03,.37,.57),p(.095,.37,.57),.017);
    for(const x of [x2,.2]) recto(p(x,.385,.57),p(x,.413,.57),.0095,plata);
  }else{
    recto(p(-.15,.35,.6),p(-.15,-.225,.6),.009);
    piezas[piezas.length-1].tudel=true;
    retorno(p(-.15,-.225,.6),p(-.15,-.225,.31),-1);
    recto(p(-.15,-.225,.31),p(-.15,-.05,.31));
    recto(p(-.15,-.05,.31),p(0,.05,.37));
    recto(p(0,.15,.48),p(0,.36,.48));
    retorno(p(0,.36,.48),p(.2,.36,.57),1);
    recto(p(.2,.36,.57),p(.2,.17,.57));
    recto(p(.2,.17,.57),p(.2,.03,.57));
    piezas[piezas.length-1].contactoMano="apoyo";
    recto(p(.2,.03,.57),final);
    recto(p(0,.05,.51),p(0,.15,.51),.007);
    for(const [i,y] of [.05,.10,.15].entries()){
      const eje=(z:number)=>p(0,y,z);
      recto(eje(.28),eje(.676),.0115);
      for(const z of [.275,.626,.67]){
        const aro=torno(eje(z),eje(z+.021),
          [[0,.0116],[.09,.0126],[.2,.013],[.33,.013],[.39,.01286],[.45,.01286],
           [.51,.013],[.78,.013],[.91,.0128],[1,.0117]],plata,24);
        aro.sombraAros=[.88,1,1,.97,.7,.74,.96,1,1,.95];
        piezas.push(aro);
      }
      // Arandela de fieltro entre el casquillo y el vástago.
      piezas.push(torno(eje(.691),eje(.699),[[0,.0087],[.7,.0087],[1,.0079]],"#432a2c",24));
      recto(eje(.699),eje(.742),.0048,plata);
      piezas.push(torno(eje(.735),eje(.757),[[0,.006],[.14,.0094],[.24,.0104],
        [.35,.0108],[.76,.0108],[.87,.0107],[.96,.01015],[1,.0089]],laton,32));
      piezas.push(torno(eje(.756),eje(.766),[[0,.009],[.6,.009],[.9,.0086],[1,.0078]],"#ebdfc9"));
      piezas[piezas.length-1].contactoMano="piston";
      const x=i===1?-.078:.078, fin=[-.215,.16,.32][i];
      for(const z of [.38,.51]){
        recto(eje(z),p(x,y,z),.005);
        recto(p(x,y,z),p(x,fin,z),.005);
      }
      retorno(p(x,fin,.38),p(x,fin,.51),i===0?-1:1,.005);
    }
    for(const z of [.31,.60]) recto(p(-.15,-.19,z),p(-.15,-.156,z),.008,plata);
    for(const y of [.23,-.09]) recto(p(-.15,y,.60),p(.2,y,.57),.0038,plata);
  }
  return piezas.map(q=>({...q,vertices:q.vertices.map(([x,y,z]):Vector=>[x/escala[0],y/escala[1],z/escala[2]])}));
}

export function vestirMicrofono(e:Elemento,base:Pieza[]):Pieza[] {
  const voz=e.tipo==="voz", rf=e.tipo==="micInalambrico";
  const lapiz=e.tipo==="micAereo" && e.modeloComercial==="Shure SM81";
  if(!voz && !rf && !lapiz && !(e.tipo==="micInstrumento" && e.modeloComercial==="Shure SM57")) return base;
  const centro=(p:Pieza,inicio:number)=>{
    const n=p.ladosCilindro??4;
    return escalar(p.vertices.slice(inicio,inicio+n).reduce(sumar),1/n);
  };
  const cuerpo=voz && !e.modeloComercial ? base[2] : base[5];
  const a:Vector=rf ? [0,0,0] : centro(cuerpo,0);
  const b:Vector=rf?[0,0,e.alto]:voz ? [.06*e.ancho,.46*e.fondo,.944*e.alto] : centro(base[6],4);
  const at=(t:number)=>sumar(a,escalar(restar(b,a),t));
  const piezas=rf?[]:base.slice(0,voz && !e.modeloComercial?0:5);
  const radio=rf?e.ancho*.45:voz?e.ancho*.047:lapiz ? .010 : .015;
  const perfil=(filas:Perfil,color:string,malla=false)=>{
    const pieza=torno(a,b,filas.map(([t,r])=>[t,r*radio]),color,24);
    if(malla) pieza.frente="rejilla";
    piezas.push(pieza);
    return pieza;
  };
  if(!rf){
    if(voz && !e.modeloComercial) piezas.push(...base.slice(3),base[0],base[1]);
    const eje=piezas[3];
    const pie=centro(eje,0), giro=centro(eje,4);
    piezas[3]=tubo(pie,giro,.011,negro);
    // El pivote va debajo de la pinza para dejar libre el conector trasero.
    const pinza=at(voz ? .28 : .19);
    const union=sumar(pinza,lapiz ? [0,.026,0] : [0,0,-.024]);
    const direccion=unidad(restar(giro,union));
    const contrapeso=sumar(giro,escalar(direccion,voz ? .075 : .135));
    piezas[4]=tubo(contrapeso,union,.0075,negro);
    piezas.push(tubo(contrapeso,sumar(contrapeso,escalar(direccion,-.047)),.014,"#11171d"),
      tubo(sumar(giro,[-.022,0,0]),sumar(giro,[.022,0,0]),.021,negro),
      tubo(sumar(giro,[-.024,0,0]),sumar(giro,[.024,0,0]),.008,plata));
    piezas.push(tubo(pinza,union,.008,negro));
    piezas.push(tubo(sumar(union,[-.015,0,0]),sumar(union,[.015,0,0]),.011,negro),
      tubo(sumar(union,[-.017,0,0]),sumar(union,[.017,0,0]),.005,plata));
  }
  if(voz || rf){
    const oscuro=e.modeloComercial==="Sennheiser e 935";
    const t=rf ? .798 : .77;
    // Secciones contiguas para que las abrazaderas no atraviesen el mango.
    const mango=perfil([[0,.43],[.014,.47],[.022,.47]],"#2d3238");
    if(voz) mango.conectorMicro=true;
    perfil([[.022,.47],[.034,.47]],"#0b1015");
    perfil([[.034,.47],[.165,.49]],"#2d3238");
    if(voz){
      perfil([[.165,.49],[.205,.51]],"#2d3238");
      perfil([[.205,.51],[.228,.63],[.347,.66],[.369,.54]],"#10151b");
      perfil([[.369,.54],[.59,.61],[t-.081,.644]],"#2d3238");
    }else{
      perfil([[.165,.49],[.173,.49]],plata);
      perfil([[.173,.49],[.4,.557],[.45,.57],[.49,.58],[.523,.59],[.55,.6],[.59,.61],[t-.081,.644]],"#2d3238");
      const mando=(z:number,d:number):Vector=>[0,-radio*d,e.alto*z];
      piezas.push(tubo(mando(.45,.485),mando(.45,.65),radio*.31,"#101418"),
        tubo(mando(.45,.648),mando(.45,.688),radio*.21,"#495561"),
        tubo(mando(.523,.555),mando(.523,.692),radio*.068,"#81eec7"));
    }
    perfil([[t-.081,.644],[t-.046,.655]],"#0d1016");
    perfil([[t-.046,.655],[t-.027,.655]],rf?"#3590ab":plata);
    perfil([[t-.027,.655],[t,.641]],negro);
    const malla=oscuro?"#4d525a":"#c0c6cb";
    const inicio=t, mitad=rf ? .894 : .877;
    perfil([[inicio,.641],[inicio+.018,.784],[mitad-.035,.931],[mitad-.012,.982]],malla,true);
    perfil([[mitad-.013,.987],[mitad-.008,1],[mitad+.008,1],[mitad+.013,.987]],oscuro?negro:plata);
    perfil([[mitad+.012,.982],[mitad+.036,.945],[.964,.799],[.984,.58],[.996,.295],[1,.066]],malla,true);
  }else{
    const color=lapiz?plata:"#33383c";
    perfil([[0,.68],[.045,.7],[.125,.765]],color).conectorMicro=true;
    perfil([[.254,.785],[.59,.84],[.735,.86]],color);
    perfil([[.125,.765],[.145,.89],[.24,.899],[.254,.785]],negro);
    perfil([[.735,.88],[.76,.88]],negro);
    perfil([[.76,.879],[.844,.95]],color);
    perfil([[.869,1.02],[.962,1.01]],"#454a51",true);
    perfil([[.984,1.01],[1,.91]],"#454a51",true);
    perfil([[.844,.95],[.869,1.02]],lapiz?plata:negro);
    perfil([[.962,1.01],[.984,1.01]],lapiz?plata:negro);

  }
  return piezas;
}
