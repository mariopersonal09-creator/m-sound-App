import type { Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import type { PoseHumana } from "./stage-plot-humano.ts";
import { coloresCabello, tonosPiel, type Apariencia } from "./stage-plot-modelo.ts";

// Dos bordes recorridos de izquierda a derecha. Las caras pequeñas siguen
// la curvatura del rostro en la ordenación por profundidad del visor.
function franjaFacial(color:string, perfil:(t:number,i:number)=>[Vector,Vector], pasos=20, luz?:(t:number)=>[number,number]):Pieza {
  const vertices:Vector[]=[],caras:number[][]=[];
  for(let i=0;i<=pasos;i++){
    const [inferior,superior]=perfil(2*i/pasos-1,i);
    vertices.push(inferior,superior);
    const j=2*i;
    if(i===0) continue;
    const previo=vertices[j-1][2]-vertices[j-2][2], actual=superior[2]-inferior[2];
    if(previo>0 && actual>0) caras.push([j-2,j,j+1,j-1]);
    else if(previo===0 && actual>0) caras.push([j-2,j,j+1]);
    else if(previo>0 && actual===0) caras.push([j-2,j,j-1]);
  }
  const luzFacial=luz && Array.from({length:pasos+1},(_,i)=>luz(2*i/pasos-1)).flat();
  return {color,vertices,caras,luzFacial};
}

// Variación por sección entre el mentón y las sienes. El cuello, la raíz
// del cabello y la superficie de apoyo de los labios son comunes.
export const facciones = {
  ovalado:  {ancho:[0,0,0,0,0,0,0,0],ojos:.033,nariz:1,ceja:1,labio:1},
  redondo:  {ancho:[2,5,9,9,8,5,3,1],ojos:.035,nariz:1.09,ceja:.85,labio:1.04},
  cuadrado: {ancho:[5,13,14,7,2,1,0,0],ojos:.034,nariz:1.13,ceja:1.22,labio:1.08},
  fino:     {ancho:[-2,-5,-7,-7,-5,-3,-2,-1],ojos:.031,nariz:.86,ceja:.84,labio:.92},
};


type Aspecto = Required<Apariencia>;
type PoseRostro=Pick<PoseHumana,"gesto"|"conBoquilla"|"postura">;
export function expresionFacial(a:Aspecto,pose:PoseRostro) {
  const {gesto,conBoquilla}=pose;
  const canta = gesto === "voz";
  const automatica=a.expresion==="automática";
  const sonrie=a.expresion==="sonriente" || (automatica && (gesto==="botones" || gesto==="parche"));
  const concentrado=a.expresion==="concentrada" || (automatica && (gesto==="cuerdas" || gesto==="teclas" || conBoquilla));
  return {canta,sonrie,concentrado};
}

// Mantener el matiz de la piel en los párpados, el borde de los labios y las cejas.
function mezclar(base:string,tono:string,factor:number):string {
  return "#"+[1,3,5].map(i=>{
    const a=parseInt(base.slice(i,i+2),16), b=parseInt(tono.slice(i,i+2),16);
    return Math.round(a+(b-a)*factor).toString(16).padStart(2,"0");
  }).join("");
}

export function modelarOjos(a:Aspecto,pose:PoseRostro):Pieza[] {
  const piezas:Pieza[]=[];
  const {canta,sonrie,concentrado}=expresionFacial(a,pose);
  const forma=facciones[a.rostro], piel=tonosPiel[a.piel];
  const ceja=mezclar(mezclar(coloresCabello[a.colorCabello],"#291d1b",.55),piel,.11);
  const pliegue=mezclar(piel,"#502a27",.32);
  const cerca=(pose.postura?.descenso ?? 0)>8;
  for(const lado of [-1,1]){
    const capa=(p:Pieza,n:number)=>piezas.push({...p,ladoOjo:lado,capaOjo:a.gafas ? undefined : n});
    const x=lado*forma.ojos;
    const ancho=.0156;
    const iris=x-lado*(cerca ? .0012 : .00055)+(pose.gesto==="cuerdas" ? .0021 : canta ? -.0006 : 0);
    const mirada=1.6345+(cerca ? -.0014 : canta ? .0007 : concentrado ? -.0006 : 0);
    const apertura=(concentrado ? .00445 : sonrie ? .0047 : .0055)+lado*(canta ? .00032 : .0001);
    // El párpado superior alcanza su punto más alto hacia el lagrimal.
    // Al sonreír, la mejilla empuja principalmente el párpado inferior.
    const abertura=(px:number)=>{
      const t=lado*(px-x)/ancho, arco=Math.max(.001,1-t*t)**.84;
      const z=1.6338+.00065*t;
      const y=-.0975+x*(px-x)*12+.00325*t*t;
      const abajo=z-arco*(apertura*(.84+.18*t)-(sonrie ? .0013 : 0));
      const arriba=z+arco*apertura*(1.14-.22*t);
      return {y,abajo,arriba,arco};
    };
    capa(franjaFacial("#ede3d6",t=>{
      const px=x+ancho*t,{y,abajo,arriba}=abertura(px);
      return [[px,y,abajo],[px,y,arriba]];
    },28,t=>[.98-.24*t*t,.72-.13*t*t]),1);

    // Los discos comparten el abombamiento del ojo y quedan recortados
    // en los dos párpados, también cuando el músico baja la mirada.
    const disco=(cx:number,cz:number,radio:number,color:string,n:number)=>{
      const malla=franjaFacial(color,t=>{
        const px=cx+radio*t,{y,abajo,arriba}=abertura(px);
        const r=radio*Math.sqrt(Math.max(.0001,1-t*t));
        const fondo=y-.00024*n;
        return [[px,fondo,Math.max(abajo,cz-r)],[px,fondo,Math.min(arriba,cz+r)]];
      },n===5 ? 8 : 20,n===3 ? t=>[1.22-.27*t*t,.58+.13*t*t] : undefined);
      if(n===5) malla.brillo=.36;
      capa(malla,n);
    };
    disco(iris,mirada,.00585,"#352520",2);
    disco(iris,mirada,.00502,"#865738",3);
    disco(iris,mirada,.00282,"#130f11",4);
    disco(iris-.0018,mirada+.0018,.00105,"#fff6e7",5);
    disco(iris+.00255,mirada-.0014,.00044,"#c7ad8b",5);

    // Volumen de los párpados y sombra bajo las pestañas. Las superficies
    // se afinan en los dos extremos sin rodear todo el ojo de una línea negra.
    const bordes=(t:number):Vector[]=>{
      const px=x+ancho*t,{y,abajo,arriba,arco}=abertura(px);
      const grosor=(.001+.00031*t*lado)*arco**.5;
      const surco=arriba+arco*(concentrado ? .0035 : .0046);
      return [[px,y+.0003,abajo-(sonrie ? .004 : .003)*arco],
        [px,y-.00085,abajo-.00074*arco],[px,y-.00095,abajo],
        [px,y-.0012,arriba-.00032*arco],[px,y-.0012,arriba+grosor],
        [px,y-.0007,surco],[px,y-.00045,surco+.0007*arco]];
    };
    const filas=Array.from({length:25},(_,i)=>bordes(i/12-1));
    for(const [j,color,inicio,fin] of [
      [0,piel,1.04,1.19],[1,pliegue,1.06,.94],[3,"#38221e",.65,.94],
      [4,piel,1.02,.78],[5,pliegue,.85,1.06]
    ] as const){
      capa(franjaFacial(color,(_,i)=>[filas[i][j],filas[i][j+1]],24,()=>[inicio,fin]),6);
    }
    const altura=(concentrado ? 1.649 : sonrie ? 1.652 : canta ? 1.655 : 1.651)+lado*(canta ? .0013 : .00055);
    capa(franjaFacial(ceja,t=>{
      const u=(1+lado*t)/2;
      const dx=lado*(.039*u-.018-(concentrado ? .002*(1-u) : 0));
      const z=altura+(concentrado ? -.0036 : canta ? .003 : 0)*(1-u)
        +(sonrie ? .005 : concentrado ? .0024 : .004)*Math.sin(Math.PI*u**1.36)-.002*u*u;
      const y=-.098+x*dx*12+6*dx*dx;
      const r=forma.ceja*(.00018+.00197*(1-u**2)*Math.min(1,.12+7*u)**.5);
      return [[x+dx,y,z-r],[x+dx,y,z+r]];
    },20,t=>[.85+.24*t*t,1.12+.29*t*t]),2);
  }
  return piezas;
}

// Un perfil continuo evita rendijas entre labios, dientes y abertura en tres cuartos.
export function modelarBoca(a:Aspecto,pose:PoseRostro):Pieza[] {
  const {canta,sonrie,concentrado}=expresionFacial(a,pose);
  const viento=pose.conBoquilla, piel=tonosPiel[a.piel];
  const inferior=mezclar(piel,"#a54848",.48), superior=mezclar(piel,"#803536",.53);
  const ancho=facciones[a.rostro].labio*(viento ? .021 : canta ? .022 : sonrie ? .028 : concentrado ? .021 : .023);
  const curva=viento ? -.0015 : canta ? (sonrie ? .006 : .002) : sonrie ? .008 : concentrado ? -.00075 : .0018;
  const grosor=viento ? .005 : concentrado ? .00365 : .00515;
  const perfil=(t:number):Vector[]=>{
    const x=t*ancho, f=Math.max(0,1-t*t), volumen=f**.77;
    const arco=Math.exp(-(((Math.abs(t)-.26)/.2)**2));
    const z=(viento ? 1.575 : canta ? 1.565 : 1.566)+curva*t*t
      +(viento ? 0 : sonrie ? .0011 : canta ? -.00075 : .00042)*t+.00065*arco;
    const y=(viento ? -.101 : -.104)+6*x*x;
    const hueco=canta ? .012*f**.63 : (viento ? .0004 : sonrie ? .0032 : .00048)*volumen;
    const alto=z+hueco, bajo=z-hueco;
    const arcoSuperior=grosor*(.77+.31*arco)*volumen;
    const labioInferior=grosor*1.21*volumen;
    const dientes=(viento ? 0 : canta ? .0054 : sonrie ? .00375 : 0)*Math.max(0,1-(t/.84)**2)**.78;
    const lengua=canta ? .0044*f**2 : 0;
    const relieve=viento ? .0015 : .00235;
    return [[x,y+.0021*f,bajo-labioInferior],[x,y-relieve*f,bajo-labioInferior*.55],
      [x,y-relieve*.92*f,bajo-labioInferior*.31],[x,y,bajo],[x,y,bajo+lengua],
      [x,y,alto-dientes],[x,y,alto],[x,y-relieve*f,alto+arcoSuperior*.47],
      [x,y+.00155*f,alto+arcoSuperior]];
  };
  const bandas:[string,number,number][]=[
    [inferior,.78,1.02],[inferior,1.02,1.12],[inferior,1.12,.87],["#9b5058",.7,.98],
    ["#391922",1.09,.65],["#f0e6d8",1,.76],[superior,.76,.95],[superior,.95,1.12]
  ];
  const filas=Array.from({length:29},(_,i)=>perfil(i/14-1));
  const piezas:Pieza[]=[];
  bandas.forEach(([color,inicio,fin],j)=>{
    if((j===3 && !canta) || (j===5 && (viento || (!canta && !sonrie)))) return;
    piezas.push(franjaFacial(color,(_,i)=>[filas[i][j],filas[i][j+1]],filas.length-1,
      t=>[inicio*(1-.24*t*t),fin*(1-.24*t*t)]));
  });
  return piezas;
}
