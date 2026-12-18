import type { Pieza } from "./stage-plot-equipo.ts";
import type { Elemento } from "./stage-plot-modelo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { pielDeAnillos, subdividirPerfil } from "./stage-plot-humano.ts";

const laton="#d99c44", plata="#b1b6bb", negro="#242830";
type Perfil = [avance:number,radio:number][];

// Los radios se miden en metros perpendicularmente al eje del tubo.
function torno(a:Vector,b:Vector,perfil:Perfil,color:string,n=16):Pieza {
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
function curva(ruta:Vector[],radio:number,color=laton):Pieza {
  let u:Vector=[0,0,1];
  const filas=ruta.map((p,i)=>{
    const eje=unidad(restar(ruta[i+1]??p,ruta[i-1]??p));
    if(Math.abs(producto(u,eje))>.99) u=[1,0,0];
    u=unidad(restar(u,escalar(eje,producto(u,eje))));
    const v=cruz(eje,u);
    return Array.from({length:12},(_,j)=>{
      const a=j*Math.PI/6;
      return sumar(p,sumar(escalar(u,radio*Math.cos(a)),escalar(v,radio*Math.sin(a))));
    });
  });
  return {...pielDeAnillos(filas,color),pulido:true,tuboCurvo:true};
}

export function suavizarPerfilMetal(p:Pieza):Pieza {
  return p.bordePabellon || p.tuboCurvo ? subdividirPerfil(p) : p;
}

export function metalDeViento(trombon:boolean,vertical=false):Pieza[] {
  // Coincidir con la transformación de las manos y con el soporte vertical.
  const escala:Vector=trombon?[.27,1.08,.4]:vertical?[.31*.84,.63*.885,.34*.94]:[.31,.54,.27];
  const p=(x:number,y:number,z:number):Vector=>[x*escala[0],y*escala[1],z*escala[2]];
  const piezas:Pieza[]=[];
  const r=trombon ? .008 : .0065, boca=trombon ? .088 : .062;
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
      recto(p(x,.23,z),p(x,.19,z),.0076,plata);
      recto(p(x,.19,z),p(x,-.04,z),.009);
      recto(p(x,-.04,z),p(x,-.415,z),.0076,plata);
      for(const y of [-.415,-.045,.18]) recto(p(x,y,z),p(x,y+.012,z),.010,plata);
    }
    retorno(p(x1,-.415,z1),p(x2,-.415,z2),-1,.0076);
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
    recto(p(-.15,.35,.6),p(-.15,-.225,.6));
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
