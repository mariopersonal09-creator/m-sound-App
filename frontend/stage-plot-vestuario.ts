import type { Pieza } from "./stage-plot-equipo.ts";
import { escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { mapaPiel } from "./stage-plot-piel.ts";

// Muestra transparente de la pechera. La tela y el color de la prenda
// pertenecen a la malla, los pespuntes y los botones se apoyan sobre ella.
let pechera: HTMLCanvasElement | undefined;
export function confeccionar() {
  if (pechera) return pechera;
  const lienzo=document.createElement("canvas");
  lienzo.width=1024; lienzo.height=768;
  const c=lienzo.getContext("2d");
  if (!c) return;
  c.translate(512,0);
  const degradado=c.createLinearGradient(-41,0,41,0);
  for(const [t,color] of [[0,"#10141e00"],[.08,"#11121e64"],[.12,"#fffff435"],[.21,"#fffffe12"],
    [.73,"#1416280e"],[.84,"#fdf4ee3b"],[.88,"#08071596"],[1,"#10091400"]] as const) degradado.addColorStop(t,color);
  c.fillStyle=degradado;
  c.fillRect(-41,0,82,436);
  c.strokeStyle="#110e1d87"; c.lineWidth=2;
  c.beginPath(); c.moveTo(-30,0); c.lineTo(-30,430); c.lineTo(28,430); c.lineTo(28,0); c.stroke();
  c.setLineDash([5,4]); c.lineWidth=1.6; c.strokeStyle="#ffedd966";
  c.beginPath(); c.moveTo(-25,0); c.lineTo(-25,424); c.lineTo(23,424); c.lineTo(23,0); c.stroke();
  c.setLineDash([]);
  for (const y of [64,207,350]) {
    c.fillStyle="#0c080d8a"; c.fillRect(-3,y-18,5,39);
    const disco=(x:number,v:number,r:number,tono:string|CanvasGradient)=>{
      c.fillStyle=tono; c.beginPath(); c.arc(x,v,r,0,2*Math.PI); c.fill();
    };
    const sombra=c.createRadialGradient(3,y+5,5,3,y+5,21);
    sombra.addColorStop(0,"#090811cc"); sombra.addColorStop(1,"#09081100");
    disco(3,y+5,21,sombra);
    const nacar=c.createLinearGradient(-6,y-12,6,y+12);
    ["#fbefda","#90887c","#cac2af","#4a4544"].forEach((t,i)=>nacar.addColorStop(i/3,t));
    disco(0,y,12.5,nacar); disco(0,y,9.3,"#5b514b"); disco(0,y+1,8.5,nacar);
    for (const x of [-3,3]) for (const v of [-3,3]) disco(x,y+v,1.9,"#2d2524");
    c.fillStyle="#d9c8b2"; c.fillRect(-3,y-3,6,1.4); c.fillRect(-3,y+3,6,1.4);
  }
  pechera=lienzo;
  return lienzo;
}

// Distancia desde el cuello por el frente de la camisa. El ancho se mide
// por separado en cada sección para que los botones no se estiren en el pecho.
export function frenteCamisa(p:Pieza) {
  const n=p.anilloSuave!;
  const centro=n*3/4, filas=p.vertices.length/n;
  const alto:number[]=Array(filas).fill(0);
  for(let f=filas-2;f>=0;f--){
    const i=f*n+centro;
    alto[f]=alto[f+1]+Math.hypot(...restar(p.vertices[i],p.vertices[i+n]));
  }
  return {alto,centro,escala:1560/alto[0]};
}

// En la sisa coinciden dos mallas distintas. Estimar una normal común
// alrededor del deltoides en el sistema local del pecho, incluso al inclinarlo.
export function luzDeHombros(camisa?:Pieza) {
  if (!camisa?.anilloSuave) return;
  const n=camisa.anilloSuave, v=camisa.vertices;
  const fin=v.length-n, inicio=fin-4*n;
  const izq=v[inicio+n/2], der=v[inicio];
  const centro=escalar(sumar(izq,der),.5);
  const eje=unidad(restar(der,izq));
  const fondo=unidad(restar(v[inicio+n/4],v[inicio+3*n/4]));
  const cuello=escalar(sumar(v[fin],v[fin+n/2]),.5);
  const arriba=unidad(restar(cuello,centro));
  const radio=Math.hypot(...restar(der,centro));
  return (p:Vector)=>{
    const d=escalar(restar(p,centro),1/radio);
    const x=producto(d,eje), z=producto(d,arriba);
    if(Math.abs(x)<.43 || Math.abs(x)>1.32 || z<-.8 || z>.59) return;
    const peso=Math.min(1,1.45*Math.exp(-(((Math.abs(x)-.85)/.29)**2+((z+.05)/.48)**2)));
    if(peso<.025) return;
    const radial=sumar(escalar(eje,x-Math.sign(x)*.73),escalar(fondo,producto(d,fondo)*1.4));
    const normal=sumar(radial,escalar(arriba,z+.09));
    if(Math.hypot(...normal)<.08) return;
    return {peso,normal:unidad(normal)};
  };
}

export function detalleCamisa(ctx:CanvasRenderingContext2D,p:Pieza,diametro:number) {
  if (p.prenda!=="camisa" || !p.anilloSuave || diametro<73 || typeof document==="undefined") return;
  const lienzo=confeccionar();
  const patron=lienzo && ctx.createPattern(lienzo,"no-repeat");
  if (!patron?.setTransform) return;
  const {alto,centro,escala}=frenteCamisa(p),n=p.anilloSuave;
  return {patron, mapa:(i:number,v:Vector[])=>{
    const j=i%n-centro, f=Math.floor(i/n);
    if (alto[f+1]*escala>450 || Math.abs(j)>n/8) return;
    const ancho=Math.hypot(...restar(p.vertices[i+1],p.vertices[i]))*escala;
    const h=(alto[f+1]-alto[f])*escala;
    if (ancho<.01 || h>=-.01) return;
    return mapaPiel(v,j+512/ancho,alto[f]*escala/h,ancho,h);
  }};
}

/** Cuero con doble costura. Los segmentos se orientan por sus índices
 * originales aunque la cámara vea el reverso de la banda. */
export function acabadoCorrea(ctx:CanvasRenderingContext2D, tipo:Pieza["correaMusico"], v:Vector[], rgb:number[]) {
  if (!tipo || tipo==="broche" || v.length!==4) return;
  const [a,b,,d]=v;
  const ancho=Math.hypot(b[0]-a[0],b[1]-a[1]), alto=Math.hypot(d[0]-a[0],d[1]-a[1]);
  if (Math.min(ancho,alto)<.35) return;
  const extremo=tipo==="hebilla" && ancho>alto ? d : b;
  const g=ctx.createLinearGradient(a[0],a[1],extremo[0],extremo[1]);
  if(tipo==="hebilla"){
    ["#443b31","#fde5b6","#b49a6f","#6a5943","#ebe0c3","#30292a"].forEach((c,i)=>g.addColorStop(i/5,c));
  } else {
    const brillo=tipo==="banda" ? [.47,1.27,.81,1.04,.85,1.18,.44] : [.35,.88,.44];
    const pasos=tipo==="banda" ? [0,.045,.11,.49,.89,.955,1] : [0,.4,1];
    brillo.forEach((factor,i)=>g.addColorStop(pasos[i],"rgb("+rgb.map(c=>Math.round(c*factor)).join(",")+")"));
  }
  return g;
}

export function coserCorrea(ctx:CanvasRenderingContext2D,v:Vector[]) {
  const [a,b,c,d]=v, ancho=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(ancho<11) return;
  ctx.save();
  ctx.lineWidth=Math.min(1.45,ancho*.016);
  ctx.strokeStyle="#efce99b8";
  ctx.setLineDash([ancho*.063,ancho*.041]);
  for(const t of [.08,.92]){
    ctx.beginPath();
    ctx.moveTo(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]));
    ctx.lineTo(d[0]+t*(c[0]-d[0]),d[1]+t*(c[1]-d[1]));
    ctx.stroke();
  }
  ctx.restore();
}

// Cada paño sigue un tramo de la vuelta. La espiga cambia de dirección
// entre hileras y el motivo de la copa se cierra al completar los 32 tramos.
export function tejerSombrero(ctx:CanvasRenderingContext2D,v:Vector[],zona:Pieza["tejidoSombrero"],indice:number) {
  const [a,b,c,d]=v;
  const ux=(b[0]-a[0]+c[0]-d[0])*.5,uy=(b[1]-a[1]+c[1]-d[1])*.5;
  const vx=(d[0]-a[0]+c[0]-b[0])*.5,vy=(d[1]-a[1]+c[1]-b[1])*.5;
  const area=Math.abs(ux*vy-uy*vx);
  if(area<4) return;
  ctx.save();
  ctx.beginPath();ctx.moveTo(a[0],a[1]);
  for(const q of [b,c,d])ctx.lineTo(q[0],q[1]);
  ctx.closePath();ctx.clip();
  ctx.transform(ux,uy,vx,vy,(a[0]+b[0]+c[0]+d[0])*.25-(ux+vx)*.5,(a[1]+b[1]+c[1]+d[1])*.25-(uy+vy)*.5);
  const vuelta=Math.floor(indice/32);
  const motivos=zona==="copa" && (vuelta===4 || vuelta===6);
  const claro=zona==="cinta";
  ctx.fillStyle=claro ? "#eedfb6" : "#211813";
  if(motivos || claro){
    ctx.fillRect(-.1,.04,1.2,.09);ctx.fillRect(-.1,.87,1.2,.09);
    const rombo=(r:number)=>{
      for(const [x,y] of [[.5-r,.5],[.5,.5-r*.84],[.5+r,.5],[.5,.5+r*.84]])ctx.lineTo(x,y);
      ctx.closePath();
    };
    ctx.beginPath();rombo(.51);rombo(.29);rombo(.12);ctx.fill("evenodd");
  }
  if(area>23){
    ctx.fillStyle="#2f180f35";ctx.fillRect(-.12,-.07,1.24,.17);
    for(let j=0;j<4;j++){
      ctx.beginPath();
      for(let i=-1;i<=6;i++){
        ctx.moveTo(i/6,j/4);ctx.lineTo((i+(j%2 ? 1 : -1))/6,(j+1)/4);
      }
      ctx.lineWidth=.04;ctx.strokeStyle=j%2 ? "#21150e48" : "#fff4ca49";ctx.stroke();
    }
  }
  ctx.restore();
}
