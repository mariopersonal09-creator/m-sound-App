import type { Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { sePisa, enEscenario, pisoEn, sobreTablero, tieneZonas, type Elemento, type Plano } from "./stage-plot-modelo.ts";

// Mapa disperso compartido por todos los canales del fotograma.
const paso=.035;
const celda=(x:number,y:number)=>x*100000+y;
const indice=([x,y]:Vector)=>celda(Math.round(x/paso),Math.round(y/paso));
const punto=(k:number,z:number):Vector=>{
  const x=Math.round(k/100000);
  return [x*paso,(k-x*100000)*paso,z];
};

/** Altura de lo que hay bajo un punto: una tarima auxiliar, la tarima principal o, si el plano tiene zonas, el piso que la rodea. */
export function nivelDelPiso(plano:Plano,x:number,y:number):number{
  let nivel=!tieneZonas(plano) || enEscenario(plano,x,y) ? 0 : pisoEn(plano,x,y);
  for(const t of plano.elementos) if(t.tipo==="tarima" && sobreTablero(t,x,y,0)) nivel=Math.max(nivel,t.z+t.alto);
  return nivel;
}

export function mapaApoyos(objetos:{elemento:Elemento;piezas:Pieza[]}[],pisoExterior=0){
  const ocupadas=new Set<number>();
  const niveles=[0,pisoExterior,...objetos.filter(o=>o.elemento.tipo==="tarima").map(o=>o.elemento.z+o.elemento.alto)];
  for(const {elemento:e,piezas} of objetos){
    if(e.tipo==="tarima" || sePisa(e.tipo) || !niveles.some(z=>Math.abs(z-e.z)<.04)) continue;
    for(const {vertices,caras} of piezas){
      // Cortar a ras del piso para dejar libre el espacio bajo los brazos del trípode.
      const techo=e.z+.055;
      const bajos=vertices.filter(v=>v[2]<=techo);
      if(!bajos.length) continue;
      if(bajos.length<vertices.length) for(const cara of caras){
        let a=vertices[cara[cara.length-1]];
        for(const i of cara){
          const b=vertices[i];
          if((a[2]<=techo)!==(b[2]<=techo)){
            const t=(techo-a[2])/(b[2]-a[2]);
            bajos.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),techo]);
          }
          a=b;
        }
      }
      // Acotar cada apoyo en coordenadas del escenario y dejar margen para el cable.
      const x=bajos.map(v=>v[0]/paso),y=bajos.map(v=>v[1]/paso);
      const izq=Math.floor(Math.min(...x))-1,der=Math.ceil(Math.max(...x))+1;
      const sur=Math.floor(Math.min(...y))-1,norte=Math.ceil(Math.max(...y))+1;
      for(let i=izq;i<=der;i++) for(let j=sur;j<=norte;j++) ocupadas.add(celda(i,j));
    }
  }
  return ocupadas;
}

function libre(a:Vector,b:Vector,mapa:Set<number>){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(paso*.45));
  for(let i=1;i<n;i++){
    const t=i/n;
    if(mapa.has(indice([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0]))) return false;
  }
  return true;
}

// Desplazar el punto de caída antes de interpolar el cable suspendido.
export function apoyoLibre(p:Vector,mapa:Set<number>):Vector{
  const k=indice(p);
  if(!mapa.has(k)) return p;
  let mejor=p, distancia=.46;
  for(let i=-13;i<=13;i++) for(let j=-13;j<=13;j++){
    const vecino=k+i*100000+j;
    if(mapa.has(vecino)) continue;
    const q=punto(vecino,p[2]);
    const d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(d<distancia){mejor=q;distancia=d;}
  }
  return mejor;
}

// Conservar los tramos despejados. Solo buscar un desvío entre apoyos libres.
export function rodearApoyos(ruta:Vector[],mapa:Set<number>){
  if(!mapa.size || ruta.length<2) return ruta;
  const salida:Vector[]=[ruta[0]];
  for(let i=1;i<ruta.length;i++){
    const a=salida[salida.length-1],b=ruta[i];
    const inicio=indice(a),fin=indice(b);
    if(mapa.has(fin) && i<ruta.length-1) continue;
    if(!mapa.has(inicio) && !mapa.has(fin) && !libre(a,b,mapa)){
      const cola=[inicio],prev=new Map([[inicio,inicio]]);
      for(let j=0;j<cola.length && j<12000 && !prev.has(fin);j++){
        const k=cola[j];
        for(const vecino of [k+1,k-1,k+100000,k-100000]){
          if(prev.has(vecino)||mapa.has(vecino)) continue;
          prev.set(vecino,k);
          cola.push(vecino);
        }
      }
      if(prev.has(fin)){
        const vuelta=[b];
        for(let k=prev.get(fin)!;k!==inicio;k=prev.get(k)!) vuelta.push(punto(k,a[2]));
        let desde=a;
        for(let j=vuelta.length-1;j>0;j--){
          if(libre(desde,vuelta[j-1],mapa)) continue;
          desde=vuelta[j];
          salida.push(desde);
        }
      }
    }
    salida.push(b);
  }
  return salida;
}

// La curva en la arista superior se abre hacia afuera para no cortar la tarima.
export function bordeTarima(ruta:Vector[]){
  const salida:Vector[]=[];
  ruta.forEach((p,i)=>{
    const a=ruta[i-1],b=ruta[i+1];
    if(!a || !b || (a[2]===p[2] && b[2]===p[2])) { salida.push(p);return; }
    const vertical=a[2]!==p[2]?a:b;
    const plano=vertical===a?b:a;
    const dx=p[0]-plano[0],dy=p[1]-plano[1],l=Math.hypot(dx,dy);
    const r=Math.min(.036,l*.42,Math.abs(vertical[2]-p[2])*.24);
    if(r<.001){salida.push(p);return;}
    const alto=vertical[2]<p[2];
    for(let j=0;j<=6;j++){
      const t=(vertical===a?6-j:j)*Math.PI/12;
      const d=alto?r*Math.sin(t):-r*(1-Math.sin(t));
      salida.push([p[0]+dx*d/l,p[1]+dy*d/l,p[2]+(alto?-1:1)*r*(1-Math.cos(t))]);
    }
  });
  // La sección suspendida se separa suavemente del faldón. El lado
  // exterior lo indica el último punto del arco del canto superior.
  const curva:Vector[]=[];
  for(let i=0;i<salida.length;i++){
    const a=salida[i],b=salida[i+1];
    curva.push(a);
    if(!b || Math.abs(a[2]-b[2])<.045) continue;
    const alto=a[2]>b[2]?a:b, bajo=alto===a?b:a;
    const dx=alto[0]-bajo[0],dy=alto[1]-bajo[1];
    const l=Math.hypot(dx,dy);
    if(l<1e-6) continue;
    const flecha=Math.min(.032,(alto[2]-bajo[2])*.14);
    for(let k=1;k<12;k++){
      const t=(alto===a?k:12-k)/12;
      const d=1-t*t*(3-2*t)+flecha/l*Math.sin(Math.PI*t)**2;
      curva.push([bajo[0]+dx*d,bajo[1]+dy*d,alto[2]+(bajo[2]-alto[2])*t]);
    }
  }
  return curva;
}
export { indice as indiceApoyo };
