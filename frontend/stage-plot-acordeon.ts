import type { Pieza } from "./stage-plot-equipo.ts";
import { escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

// Partir del paralelepípedo ya colocado por el músico. El redondeo queda
// inscrito en sus seis planos y solo afecta a la copia que pinta el visor.
export function redondearCaja(p:Pieza) {
  const v=p.vertices;
  const ejes=[1,3,4].map(i=>restar(v[i],v[0]));
  const largos=ejes.map(e=>Math.hypot(...e));
  const r=Math.min(.011,Math.min(...largos)*.072);
  if (r<1e-6) return;
  const base=ejes.map(unidad);
  const vertices:Vector[]=[], caras:number[][]=[];
  const planos=new Map<number[],number>();
  const indices=new Map<string,number>();
  // Proyectar las bandas exteriores sobre los cuartos de cilindro y
  // las esquinas sobre octantes de esfera. Compartir los vértices de borde.
  const punto=(u:number[])=>{
    const clave=u.join();
    const previo=indices.get(clave);
    if (previo!==undefined) return previo;
    const q=u.map((t,i)=>t<=2 ? t*r/2 : largos[i]-(5-t)*r/2);
    const dentro=q.map((x,i)=>Math.max(r,Math.min(largos[i]-r,x)));
    const delta=q.map((x,i)=>x-dentro[i]);
    const escala=r/Math.hypot(...delta);
    const pos=base.reduce((s,e,i)=>sumar(s,escalar(e,dentro[i]+escala*delta[i])),v[0]);
    const k=vertices.push(pos)-1;
    indices.set(clave,k);
    return k;
  };
  // Ejes horizontal, vertical y normal, en orden cíclico.
  for(let eje=0;eje<3;eje++) for(const lado of [0,5]){
    const id=(a:number,b:number)=>{
      const u=[0,0,0];
      u[eje]=lado;u[(eje+1)%3]=a;u[(eje+2)%3]=b;
      return punto(u);
    };
    for(let a=0;a<5;a++) for(let b=0;b<5;b++){
      const cara=[id(a,b),id(a+1,b),id(a+1,b+1),id(a,b+1)];
      if(!lado) cara.reverse();
      // En las dos caras de los botones, la muestra empieza abajo a la izquierda.
      if(eje===1 && !lado) cara.unshift(cara.pop()!);
      caras.push(cara);
      if(a===2 && b===2) planos.set(cara,eje*2+Number(lado>0));
    }
  }
  return { pieza:{...p,vertices,caras}, planos };
}

/** La sombra del valle sigue al pliegue cuando el fuelle se abre. */
export function pliegueFuelle(ctx:CanvasRenderingContext2D,v:Vector[],saliente:boolean) {
  const [a,b,,d]=v;
  const x=b[0]-a[0], y=b[1]-a[1];
  const k=((d[0]-a[0])*y-(d[1]-a[1])*x)/(x*x+y*y||1);
  if(Math.abs(k)*Math.hypot(x,y)<.55) return;
  const g=ctx.createLinearGradient(a[0],a[1],a[0]+k*y,a[1]-k*x);
  const colores=saliente ? ["#e5c9a5","#a5775b","#7d3034","#451827","#210f19","#110c13"]
    : ["#110b12","#210d16","#341221","#531d29","#ad7c59","#ebd5b5"];
  colores.forEach((c,i)=>g.addColorStop([0,.09,.32,.72,.91,1][i],c));
  return g;
}
