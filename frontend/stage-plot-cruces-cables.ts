import { sumar, restar, escalar, type Vector } from "./stage-plot-espacio.ts";

// En el tramo compartido separar las cubiertas sin desplazar las terminales.
export function carril(ruta:Vector[],orden:number){
  if(!orden) return ruta;
  let largo=0;
  const distancias=ruta.map((p,i)=>i ? largo+=Math.hypot(...restar(p,ruta[i-1])) : 0);
  return ruta.map((p,i)=>{
    if(!i || i===ruta.length-1) return p;
    const [x,y]=restar(ruta[i+1],ruta[i-1]);
    const peso=Math.min(1,distancias[i]/.24,(largo-distancias[i])/.24);
    const d=Math.max(-.024,Math.min(.024,.014*orden))*peso/Math.max(.001,Math.hypot(x,y));
    return sumar(p,[-y*d,x*d,0]);
  });
}

type Muestra={p:Vector; dx:number; dy:number; altura:number};
const clave=(x:number,y:number)=>x*100000+y;

// Registrar solo los cables ya tendidos. El siguiente pasa por encima
// en cruces transversales, sin levantar los pares paralelos.
export function indiceCruces(){
  const mapa=new Map<number,Muestra[]>();
  return (ruta:Vector[])=>{
    const puntos:Vector[]=[], muestras:Muestra[]=[];
    const elevacion:number[]=[];
    for(let i=0;i<ruta.length;i++){
      const a=ruta[i],b=ruta[i+1];
      if(!b || Math.abs(b[2]-a[2])>1e-7){puntos.push(a);elevacion.push(0);continue;}
      const delta=restar(b,a),l=Math.hypot(...delta);
      if(l<1e-7) continue;
      const n=Math.ceil(l/.018), dx=delta[0]/l,dy=delta[1]/l;
      for(let j=0;j<n;j++){
        const p=sumar(a,escalar(delta,j/n));
        const x=Math.floor(p[0]/.05),y=Math.floor(p[1]/.05);
        let altura=0;
        for(let u=x-1;u<=x+1;u++) for(let v=y-1;v<=y+1;v++){
          const grupo=mapa.get(clave(u,v));
          if(!grupo) continue;
          for(const q of grupo){
            if(Math.abs(p[2]-q.p[2])>.002 || Math.abs(dx*q.dy-dy*q.dx)<.32) continue;
            const d=Math.hypot(p[0]-q.p[0],p[1]-q.p[1]);
            if(d<.048) altura=Math.max(altura,(q.altura+.011)*Math.cos(Math.max(0,d-.012)*Math.PI/.072)**2);
          }
        }
        altura=Math.min(.033,altura);
        muestras.push({p,dx,dy,altura});
        // Conservar la resolución fina solo cerca del cruce.
        if(j>1 && !altura && !elevacion.at(-1) && !elevacion.at(-2)){
          puntos[puntos.length-1]=p;
        } else {puntos.push(p);elevacion.push(altura);}
      }
    }
    for(const m of muestras){
      const k=clave(Math.floor(m.p[0]/.05),Math.floor(m.p[1]/.05));
      if(!mapa.has(k)) mapa.set(k,[]);
      mapa.get(k)!.push(m);
    }
    return {puntos,elevacion};
  };
}

