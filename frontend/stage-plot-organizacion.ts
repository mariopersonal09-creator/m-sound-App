import { escalar, giroZ, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { enEscenario, type Plano } from "./stage-plot-modelo.ts";
import { indiceApoyo } from "./stage-plot-apoyos.ts";

export type Accesorio={tipo:"velcro"|"pasacables"; centro:Vector; eje:Vector; ancho:number; marca?:string};
const normal=([x,y]:Vector):Vector=>[-y,x,0];
const distancia=(a:Vector,b:Vector)=>Math.hypot(...restar(a,b));

// En metros sobre el tendido ya desviado, antes de resolver los cruces.
export function organizarPiso(plano:Plano,apoyos:Set<number>,rutas:Vector[][]=[]){
  // Consultar también los tendidos que todavía no se han pintado.
  const vecinos=new Map<number,{p:Vector;ruta:Vector[]}[]>();
  const celda=(x:number,y:number)=>x*100000+y;
  for(const ruta of rutas) for(let i=1;i<ruta.length;i++){
    const a=ruta[i-1],d=restar(ruta[i],a);
    const pasos=Math.max(1,Math.ceil(Math.hypot(...d)/.02));
    for(let j=0;j<=pasos;j++){
      const p=sumar(a,escalar(d,j/pasos));
      const k=celda(Math.floor(p[0]/.32),Math.floor(p[1]/.32));
      if(!vecinos.has(k)) vecinos.set(k,[]);
      vecinos.get(k)!.push({p,ruta});
    }
  }
  function invade(centro:Vector,ruta:Vector[],radio:number,eje?:Vector){
    const x=Math.floor(centro[0]/.32),y=Math.floor(centro[1]/.32);
    for(let i=x-1;i<=x+1;i++) for(let j=y-1;j<=y+1;j++){
      const grupo=vecinos.get(celda(i,j));
      if(!grupo) continue;
      for(const m of grupo){
        if(Math.abs(m.p[2]-centro[2])>.04) continue;
        if(!eje){
          // Permitir la tangencia de la propia entrada a la vuelta exterior.
          if(distancia(m.p,centro)<radio+(m.ruta===ruta?-.004:.009)) return true;
        } else {
          const d=restar(m.p,centro),lateral=Math.abs(producto(d,normal(eje)));
          if(Math.abs(producto(d,eje))<.263 && lateral>.019 && lateral<.13) return true;
        }
      }
    }
    return false;
  }
  const ocupados:{centro:Vector;radio:number}[]=[];
  const tarimas=plano.elementos.filter(e=>e.tipo==="tarima");
  const margen=plano.cableado?.margenM??1;
  function libre(centro:Vector,radio:number){
    const [x,y,z]=centro;
    if(Math.min(x,y,plano.ancho-x,plano.fondo-y)<radio || (plano.forma && [[-1,0],[1,0],[0,-1],[0,1]].some(([i,j])=>!enEscenario(plano,x+i*radio,y+j*radio))) ||
      ocupados.some(o=>distancia(o.centro,centro)<o.radio+radio)) return false;
    let piso=.009;
    for(const e of tarimas){
      const [u,v]=giroZ([x-e.x,y-e.y,0],-e.giro);
      const borde=Math.min(e.ancho/2-Math.abs(u),e.fondo/2-Math.abs(v));
      if(Math.abs(borde)<radio) return false;
      if(borde>0) piso=Math.max(piso,e.z+e.alto+.009);
    }
    if(Math.abs(z-piso)>1e-6) return false;
    const n=Math.ceil(radio/.035);
    for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++)
      if(apoyos.has(indiceApoyo([x+.035*i,y+.035*j,z]))) return false;
    return true;
  }
  return (ruta:Vector[],principal:boolean,mazo=false)=>{
    const accesorios:Accesorio[]=[];
    const puntos=[...ruta];
    const vueltas=Math.min(3,Math.floor((margen-.08)/.44));
    // Entrada tangente por fuera, salida por dentro y 12 mm entre vueltas.
    if(vueltas>0) buscar: for(let i=ruta.length-2;i>=1;i--){
      const a=ruta[i],b=ruta[i+1];
      if(a[2]!==b[2] || distancia(a,b)<.115) continue;
      if(mazo && distancia(a,ruta.at(-1)!)<.46) continue;
      const eje=unidad(restar(b,a));
      const r=Math.min(.128,(margen-.08)/(2*Math.PI*vueltas))+.006*vueltas;
      const inicio=sumar(a,escalar(eje,.025));
      for(const lado of [1,-1]){
        const n=escalar(normal(eje),lado);
        const centro=sumar(inicio,escalar(n,r));
        if(!libre(centro,r+.022) || invade(centro,ruta,r)) continue;
        const espira:Vector[]=[];
        for(let k=0;k<=48*vueltas;k++){
          const t=k/48,angulo=2*Math.PI*t,radio=r-.012*t;
          espira.push(sumar(centro,sumar(escalar(eje,radio*Math.sin(angulo)),escalar(n,-radio*Math.cos(angulo)))));
        }
        const fin=espira.at(-1)!;
        for(let j=1;j<10;j++){
          const t=j/10;
          const p=sumar(fin,sumar(escalar(eje,t*producto(restar(b,fin),eje)),escalar(n,-.012*vueltas*t*t*(3-2*t))));
          p[2]+=.013*Math.sin(Math.PI*t)**2;
          espira.push(p);
        }
        puntos.splice(i+1,0,...espira);
        ocupados.push({centro,radio:r+.022});
        accesorios.push({tipo:"velcro",centro:sumar(centro,escalar(n,r-.006*vueltas)),eje,ancho:.016+.012*(vueltas-1)});
        break buscar;
      }
    }
    // Una rampa por grupo, solo donde el cable cabe en el canal recto.
    if(principal){
      for(let i=1;i<ruta.length-1;i++){
        const p=ruta[i];
        if(distancia(p,ruta[0])<.65 || distancia(p,ruta.at(-1)!)<.65) continue;
        const eje=unidad(restar(ruta[i+1],ruta[i-1]));
        if(!Number.isFinite(eje[0]) || eje[2]!==0) continue;
        const recto=[-1,1].every(signo=>{
          for(let j=i+signo;ruta[j];j+=signo){
            const d=restar(ruta[j],p),x=signo*producto(d,eje);
            if(d[2]!==0 || x<=0 || Math.abs(producto(d,normal(eje)))>.012) return false;
            if(x>=.26) return true;
          }
          return false;
        });
        if(!recto || !libre(p,.31) || invade(p,ruta,.31,eje)) continue;
        accesorios.push({tipo:"pasacables",centro:p,eje,ancho:.24});
        ocupados.push({centro:p,radio:.31});
        break;
      }
    }
    return {puntos,accesorios};
  };
}

// Medir el tramo final ya redondeado. Solo atar cables paralelos que siguen
// juntos a ras del mismo piso, en grupos de hasta cuatro cubiertas.
export function atarMazos(rutas:Vector[][],marcas?:Map<Vector[],string>):Accesorio[]{
  const amarres:Accesorio[]=[];
  const extremos=rutas.flatMap(ruta=>{
    const p=ruta.at(-1);
    if(!p) return [];
    for(let i=ruta.length-2;i>=0;i--){
      const d=restar(ruta[i],p);
      if(Math.abs(d[2])>.0001) break;
      if(Math.hypot(...d)>=.06) return [{p,eje:unidad(d),marca:marcas?.get(ruta)}];
    }
    return [];
  });
  const atados=new Set<Vector>();
  for(const {p,eje} of extremos){
    if(atados.has(p)) continue;
    const n=normal(eje);
    const fila=extremos.filter(q=>!atados.has(q.p) && producto(q.eje,eje)>.994 &&
      Math.abs(q.p[2]-p[2])<.001 && Math.abs(producto(restar(q.p,p),eje))<.005)
      .sort((a,b)=>producto(restar(a.p,b.p),n));
    let inicio=0;
    for(let i=1;i<=fila.length;i++){
      if(i<fila.length && fila[i].marca===fila[inicio].marca && i-inicio<4 && distancia(fila[i].p,fila[i-1].p)<=.019) continue;
      if(i-inicio>=2){
        const a=fila[inicio].p,b=fila[i-1].p;
        for(let j=inicio;j<i;j++) atados.add(fila[j].p);
        const centro=sumar(escalar(sumar(a,b),.5),escalar(eje,.033));
        amarres.push({tipo:"velcro",centro,eje,marca:fila[inicio].marca,ancho:distancia(a,b)+.012});
      }
      inicio=i;
    }
  }
  return amarres;
}
