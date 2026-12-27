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
  redondo:  {ancho:[1,3,5,5,5,4,2,1],ojos:.035,nariz:1.09,ceja:.85,labio:1.04},
  cuadrado: {ancho:[3,8,9,5,2,1,0,0],ojos:.034,nariz:1.13,ceja:1.22,labio:1.08},
  fino:     {ancho:[-1,-3,-4,-4,-4,-3,-2,-1],ojos:.031,nariz:.86,ceja:.84,labio:.92},
};

// Los rasgos elegidos, en la versión sencilla de este dibujo.
export const anchoNariz = {romana:1,fina:.84,ancha:1.4,"aguileña":1.02,respingada:.95};
const grosorLabios = {medios:1,finos:.66,gruesos:1.45};
const aberturaOjos = {
  almendrados:{alto:1,ancho:1,inclina:0}, redondos:{alto:1.2,ancho:.97,inclina:-.0002},
  rasgados:{alto:.78,ancho:1.05,inclina:.0009}, "caídos":{alto:.96,ancho:1,inclina:-.0022},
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
  const ceja=mezclar(mezclar(coloresCabello[a.colorCabello],"#291d1b",.55),piel,.25);
  const pliegue=mezclar(piel,"#7a4034",.18);
  const cerca=(pose.postura?.descenso ?? 0)>8;
  for(const lado of [-1,1]){
    const capa=(p:Pieza,n:number,superficieOcular=true)=>piezas.push({...p,ladoOjo:lado,capaOjo:a.gafas ? undefined : n,superficieOcular});
    const x=lado*forma.ojos;
    const ojo=aberturaOjos[a.ojos], ancho=.0145*ojo.ancho;
    const iris=x-lado*(cerca ? .00075 : .00045)+(pose.gesto==="cuerdas" ? .0008 : canta ? -.00025 : 0);
    const mirada=1.63445+(cerca ? -.00115 : canta ? .00012 : concentrado ? -.00045 : 0);
    const apertura=((concentrado ? .0047 : sonrie ? .0049 : .0051)+lado*.0001)*ojo.alto;
    // El párpado superior alcanza su punto más alto hacia el lagrimal.
    // Al sonreír, la mejilla empuja principalmente el párpado inferior.
    const abertura=(px:number)=>{
      const t=lado*(px-x)/ancho, arco=Math.max(.001,1-t*t)**.84;
      const z=1.6338+(.00042+ojo.inclina)*t;
      const y=-.0975+x*(px-x)*12+.00325*t*t;
      const abajo=z-arco*(apertura*(.74+.14*t)-(sonrie ? .00095 : 0));
      const arriba=z+arco*apertura*(1.07-.17*t);
      return {y,abajo,arriba,arco};
    };
    capa(franjaFacial(mezclar(piel,"#f6eae0",.68),t=>{
      const px=x+ancho*t,{y,abajo,arriba}=abertura(px);
      return [[px,y,abajo],[px,y,arriba]];
    },36,t=>[.98-.33*t*t,.68-.29*t*t]),1);
    // El lagrimal se recoge en el extremo interno. Sigue el borde de la
    // esclerótica incluso cuando sube el párpado inferior al sonreír.
    capa(franjaFacial(mezclar(piel,"#ad6159",.56),t=>{
      const px=x+ancho*(.084*t-.913*lado),{y,abajo,arriba}=abertura(px);
      const fin=(1-t*lado)/2;
      return [[px,y-.00022,abajo],[px,y-.00022,abajo+(arriba-abajo)*fin]];
    },6,()=>[1.22,.78]),2);

    // Los discos comparten el abombamiento del ojo y quedan recortados
    // en los dos párpados, también cuando el músico baja la mirada.
    const disco=(cx:number,cz:number,radio:number,color:string,n:number)=>{
      const malla=franjaFacial(color,t=>{
        const px=cx+radio*t,{y,abajo,arriba}=abertura(px);
        const r=radio*Math.sqrt(Math.max(.0001,1-t*t));
        const fondo=y-.00024*n;
        return [[px,fondo,Math.max(abajo,cz-r)],[px,fondo,Math.min(arriba,cz+r)]];
      },n===5 ? 8 : 24,n===3 ? t=>{
        const fibra=.11*Math.sin(26*t+lado)+.07*Math.sin(41*t);
        return [1.42-.58*t*t+fibra,.49+.11*t*t+.4*fibra];
      } : undefined);
      if(n===5) malla.brillo=.36;
      capa(malla,n);
    };
    disco(iris,mirada,.0071,"#46302a",2);
    disco(iris,mirada,.0065,"#7a5236",3);
    disco(iris,mirada,.0034,"#160f12",4);
    disco(iris-.00165,mirada+.00132,.00073,"#fff6e7",5);
    disco(iris+.00255,mirada-.0014,.00032,"#b19880",5);

    // Volumen de los párpados y sombra bajo las pestañas. Las superficies
    // se afinan en los dos extremos sin rodear todo el ojo de una línea negra.
    const bordes=(t:number):Vector[]=>{
      const px=x+ancho*t,{y,abajo,arriba,arco}=abertura(px);
      const grosor=(.00075+.00042*t*lado)*arco**.62;
      const surco=arriba+arco*(concentrado ? .0031 : .00365);
      return [[px,y+.0003,abajo-(sonrie ? .0031 : .0025)*arco],
        [px,y-.00085,abajo-.00048*arco],[px,y-.00095,abajo],
        [px,y-.0012,arriba-.00022*arco],[px,y-.0012,arriba+grosor],
        [px,y-.0007,surco],[px,y-.00045,surco+.00049*arco]];
    };
    const filas=Array.from({length:25},(_,i)=>bordes(i/12-1));
    for(const [j,color,inicio,fin] of [
      [0,piel,.87,1.13],[1,pliegue,1.42,1.2],[3,mezclar(piel,"#3a241e",.72),.75,1.04],
      [4,piel,1.06,.73],[5,pliegue,.87,1.02]
    ] as const){
      capa(franjaFacial(color,(_,i)=>[filas[i][j],filas[i][j+1]],24,()=>[inicio,fin]),6,false);
    }
    const altura=(concentrado ? 1.6496 : sonrie ? 1.6502 : canta ? 1.651 : 1.6500)+lado*.00043;
    capa(franjaFacial(ceja,t=>{
      const u=(1+lado*t)/2;
      const dx=lado*(.039*u-.018-(concentrado ? .0004*(1-u) : 0));
      const z=altura+.001*(1-u)
        +(sonrie ? .004 : .00335)*Math.sin(Math.PI*u**1.28)-.0023*u**3;
      const y=-.098+x*dx*12+6*dx*dx;
      const r=forma.ceja*(.00009+.00214*(1-u**2)*Math.min(1,.02+5*u)**.65);
      // Fibras de longitud desigual orientadas hacia la sien.
      const pelo=r*(.11*Math.sin(u*124)+.07*Math.sin(u*71+lado));
      return [[x+dx,y,z-r+pelo*.35],[x+dx+lado*r*(.24+u),y,z+r+pelo]];
    },44,t=>{
      const pelo=.23*Math.sin(51*t+lado)+.1*Math.cos(87*t);
      return [.9+.48*t*t+pelo*.44,1.27+.42*t*t+pelo];
    }),2,false);
  }
  return piezas;
}

// Un perfil continuo evita rendijas entre labios, dientes y abertura en tres cuartos.
export function modelarBoca(a:Aspecto,pose:PoseRostro):Pieza[] {
  const {canta,sonrie,concentrado}=expresionFacial(a,pose);
  const viento=pose.conBoquilla, piel=tonosPiel[a.piel];
  const inferior=mezclar(piel,"#b05650",.32), superior=mezclar(piel,"#964642",.34);
  const sonrisaAbierta=sonrie && a.expresion==="sonriente";
  const ancho=facciones[a.rostro].labio*(viento ? .021 : canta ? .022 : sonrie ? .026 : concentrado ? .021 : .023);
  const curva=viento ? -.0015 : canta ? (sonrie ? .006 : .002) : sonrie ? .0041 : concentrado ? .0021 : .0027;
  const grosor=(viento ? .005 : concentrado ? .00365 : .00515)*grosorLabios[a.labios];
  const perfil=(t:number):Vector[]=>{
    const x=t*ancho, f=Math.max(0,1-t*t), volumen=f**.77;
    const arco=Math.exp(-(((Math.abs(t)-.26)/.2)**2));
    const z=(viento ? 1.575 : canta ? 1.565 : 1.566)+curva*t*t
      +(viento ? 0 : sonrie ? .0011 : canta ? -.00075 : .00042)*t+.00065*arco;
    const y=(viento ? -.101 : -.104)+6*x*x;
    const hueco=canta ? .0094*f**.74 : (viento ? .0004 : sonrisaAbierta ? .0021 : .00042)*volumen;
    const alto=z+hueco, bajo=z-hueco;
    const arcoSuperior=grosor*(.77+.31*arco)*volumen;
    const labioInferior=grosor*1.21*volumen;
    const dientes=(viento ? 0 : canta ? .00435 : sonrisaAbierta ? .0024 : 0)*Math.max(0,1-(t/.84)**2)**.78
      *(1-.09*Math.max(0,Math.cos(t*ancho*790))**4);
    const lengua=canta ? .0044*f**2 : 0;
    const relieve=viento ? .0015 : .00235;
    return [[x,y+.0021*f,bajo-labioInferior],[x,y-relieve*f,bajo-labioInferior*.55],
      [x,y-relieve*.92*f,bajo-labioInferior*.31],[x,y,bajo],[x,y,bajo+lengua],
      [x,y,alto-dientes],[x,y,alto],[x,y-relieve*f,alto+arcoSuperior*.47],
      [x,y+.00155*f,alto+arcoSuperior]];
  };
  const bandas:[string,number,number][]=[
    [inferior,.78,1.02],[inferior,1.02,1.12],[inferior,1.12,.87],["#9b5058",.7,.98],
    ["#391922",1.09,.65],["#e7d8c6",.97,.65],[superior,.76,.95],[superior,.95,1.12]
  ];
  const pasos=canta || sonrie ? 48 : 28;
  const filas=Array.from({length:pasos+1},(_,i)=>perfil(2*i/pasos-1));
  const piezas:Pieza[]=[];
  bandas.forEach(([color,inicio,fin],j)=>{
    if((j===3 && !canta) || (j===5 && (viento || (!canta && !sonrisaAbierta)))) return;
    piezas.push(franjaFacial(color,(_,i)=>[filas[i][j],filas[i][j+1]],filas.length-1,
      t=>{
        const borde=1-.27*t*t;
        // Separación suave de los incisivos y brillo húmedo del labio.
        const esmalte=j===5 ? 1-.21*Math.max(0,Math.cos(t*ancho*790))**8 : 1;
        const brillo=j===1 || j===2 ? .11*Math.exp(-(((t+.21)/.28)**2)) : 0;
        return [inicio*borde*esmalte+(j===2 ? brillo : 0),fin*borde*esmalte+(j===1 ? brillo : 0)];
      }));
  });
  return piezas;
}
