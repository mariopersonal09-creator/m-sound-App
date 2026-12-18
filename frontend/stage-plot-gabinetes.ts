import type { Pieza } from "./stage-plot-equipo.ts";
import type { Elemento } from "./stage-plot-modelo.ts";
import type { Vector } from "./stage-plot-espacio.ts";

// Despiece de la envolvente solo para el visor. Las medidas del catálogo
// incluyen los cantoneros y los herrajes quedan dentro de esos límites.
export function vestirGabinete(e: Elemento, piezas: Pieza[]) {
  const combo = e.tipo === "ampliGuitarra", cabeza = e.tipo === "cabezoteBajo";
  const w=e.ancho, d=e.fondo, h=e.alto*(combo ? .94 : 1);
  const r=Math.min(.021,w*.055,d*.075,h*.09);
  const proteccion=Math.min(.054, h*.20,d*.18,w*.15);
  const fondo=piezas[0].color, resultado:Pieza[]=[];
  const grafito="#171e26", filo="#59626b", goma="#11171e";
  type PlanoLocal = (x:number,z:number,relieve:number)=>Vector;
  function panel(mapa:PlanoLocal, ancho:number, alto:number, cara:"asa"|"posterior"|"tapa") {
    // Los anillos de cada receso se enlazan sin tapar la cavidad.
    const rect=(w:number,h:number,y:number,z=0) =>
      [[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>mapa(u/2,v/2+z,y));
    const anillo=(a:Vector[],b:Vector[],color:string)=>{
      resultado.push({color,vertices:[...a,...b],caras:a.map((_,j)=>{
        const k=(j+1)%4;return [j,k,k+4,j+4];
      })});
    };
    const placa=(vertices:Vector[],color:string,detalle?:Pieza["panel3d"]) =>
      resultado.push({vertices,color,caras:[[0,1,2,3]],panel3d:detalle});
    const contorno=rect(ancho,alto,0);
    const borde=rect(ancho-.012,alto-.012,-.002);
    anillo(contorno,borde,filo);
    if (cara==="tapa" || (cara==="asa" && cabeza)) {
      placa(borde,fondo);
    } else {
      const asa=cara==="asa";
      const a=Math.min(ancho*.66,asa?.17:cabeza?.36:.205);
      const b=Math.min(alto*.66,asa?.112:cabeza?.086:.195);
      const z=asa ? alto*.095 : cabeza ? 0 : -alto*.075;
      const marco=rect(a,b,-.002,z), labio=rect(a-.012,b-.012,0,z);
      const dentro=rect(a-.024,b-.024,asa?-.026:-.009,z);
      anillo(borde,marco,fondo); anillo(marco,labio,filo);
      anillo(labio,dentro,goma);
      placa(dentro,asa?goma:grafito,asa?"asa":cabeza?"rack":"placa");
    }
    // Protectores en L con los remaches en la cara exterior.
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const px=ancho/2, pz=alto/2, l=proteccion-r*.45;
      const v=[[0,0],[l,0],[l,l*.42],[l*.73,l*.72],[l*.42,l],[0,l]]
        .map(([u,v])=>mapa(sx*(px-u),sz*(pz-v),0));
      if(sx*sz<0) v.reverse();
      resultado.push({vertices:v,caras:[[0,1,2,3,4,5]],color:grafito,panel3d:"esquina"});
    }
  }
  const x=w/2, y=d/2;
  // El frente conserva las rejillas y controles propios de cada modelo.
  for (const lado of [-1,1]) {
    panel((u,v,k)=>[lado*(x+k),lado*u,h/2+v],d-2*r,h,"asa");
    for (const extremo of [-1,1]) {
      const punto=(t:number,z:number):Vector=>[lado*(x-r+r*Math.cos(t)),extremo*(y-r+r*Math.sin(t)),z];
      for(let j=0;j<4;j++) {
        const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
        for(const [z,fin] of [[0,proteccion],[proteccion,h-proteccion],[h-proteccion,h]]) {
          const vertices=[punto(a,z),punto(b,z),punto(b,fin),punto(a,fin)];
          if (lado*extremo<0) vertices.reverse();
          resultado.push({vertices,caras:[[0,1,2,3]],color:z===proteccion?fondo:filo});
        }
      }
    }
  }
  panel((u,v,k)=>[-u,y+k,h/2+v],w-2*r,h,"posterior");
  panel((u,v,k)=>[u,v,h+k],w,d-2*r,"tapa");
  for (const signo of [-1,1]) {
    const a=signo*(y-r), b=signo*y;
    const vertices:Vector[]=[[-x,a,h],[x,a,h],[x-r,b,h],[-x+r,b,h]];
    if (signo<0) vertices.reverse();
    resultado.push({vertices,caras:[[0,1,2,3]],color:fondo});
  }
  resultado.push({...piezas[0],caras:[[0,3,2,1]]});
  for(const p of resultado) if(p.color===fondo) p.pintura=true;
  return [...resultado,...piezas.slice(1).map(p=>({
    ...p,vertices:p.vertices.map(([u,v,z]):Vector=>[v<=-y+.0001 ? u*(1-r/x) : u,v,z]),
  }))];
}

export function pintarPanel(ctx:CanvasRenderingContext2D,v:Vector[],tipo:Pieza["panel3d"]) {
  const [a,b,,d]=v;
  if (tipo==="esquina") {
    const x=v.reduce((s,p)=>s+p[0],0)/v.length,y=v.reduce((s,p)=>s+p[1],0)/v.length;
    const radio=Math.hypot(b[0]-a[0],b[1]-a[1])*.075;
    if (radio<.6) return;
    ctx.beginPath();ctx.arc(x,y,radio,0,Math.PI*2);ctx.fillStyle="#9ca6ae";ctx.fill();return;
  }
  const u=b[0]-a[0],s=b[1]-a[1],t=d[0]-a[0],w=d[1]-a[1];
  if(Math.abs(u*w-s*t)<45) return;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(a[0],a[1]);
  for(const p of v) ctx.lineTo(p[0],p[1]);
  ctx.closePath();ctx.clip();
  if(tipo==="borde"){
    const horizontal=Math.hypot(u,s)>Math.hypot(t,w);
    const r=Math.min(Math.hypot(u,s),Math.hypot(t,w))*.149;
    for(const f of [.075,.5,.925]){
      const x=a[0]+u*(horizontal?f:.5)+t*(horizontal ? .5 : f);
      const y=a[1]+s*(horizontal?f:.5)+w*(horizontal ? .5 : f);
      for(const [radio,color] of [[1,"#10151a"],[.69,"#9aa2aa"],[.35,"#252932"]] as const){
        ctx.beginPath();ctx.arc(x,y,r*radio,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      }
    }
    ctx.restore();return;
  }
  const alto=tipo==="rack"?22:tipo==="conexiones"?36:tipo==="asa"?62:94;
  ctx.transform(u/100,s/100,-t/alto,-w/alto,d[0],d[1]);
  const disco=(x:number,y:number,r:number,color:string)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
  };
  const grad=ctx.createLinearGradient(0,0,0,alto);
  grad.addColorStop(0,"#070b0e");grad.addColorStop(.7,"#29313a");grad.addColorStop(1,"#121922");
  ctx.fillStyle=grad;ctx.fillRect(0,0,100,alto);
  for(const x of [4,96]) for(const y of [3,alto-3]) disco(x,y,1.15,"#a4afb9");
  if(tipo==="conexiones"){
    for (const x of [25,75]){
      disco(x,18,14,"#606975");disco(x,18,12,"#0a0d12");
      disco(x,18,9,"#285073");disco(x,18,7,"#080c12");disco(x,18,3,"#353939");
      ctx.fillStyle="#090d11";ctx.fillRect(x-2,8,4,6);
      for(const i of [-1,1]) disco(x+14*i,18+9*i,1.4,"#91999f");
    }
  } else if(tipo==="asa"){
    const mango=ctx.createLinearGradient(0,16,0,35);
    ["#626c75","#3b444d","#1c2229","#080d12"].forEach((c,i)=>mango.addColorStop(i/3,c));
    ctx.fillStyle="#080b11";ctx.fillRect(0,21,100,19);
    ctx.fillStyle=mango;ctx.fillRect(0,16,100,19);
    ctx.fillStyle="#171e25";for(let i=10;i<94;i+=4)ctx.fillRect(i,19,.65,13);
  } else {
    const rack=tipo==="rack";
    const cy=rack?11:43;
    for(const x of rack?[17,33]:[27,73]){
      const r=rack?6:14;
      disco(x,cy,r,"#909ba5");disco(x,cy,r*.86,"#080d13");disco(x,cy,r*.69,"#37404a");
      for(const [dx,dy] of [[-.34,-.14],[.34,-.14],[0,.34]]) disco(x+dx*r,cy+dy*r,r*.135,"#05090f");
    }
    ctx.fillStyle="#090d12";
    for(let i=0;i<5;i++)ctx.fillRect(rack?49:16,(rack?4:7)+i*(rack?3:3.8),rack?24:68,1.65);
    if(!rack) {
      ctx.fillStyle="#9da6ab";ctx.fillRect(14,65,40,16);
      ctx.fillStyle="#293039";for(let i=0;i<10;i++)ctx.fillRect(17+i*3.4,68,1+(i%2),9);
    }
    const x=rack?85:74,y=rack?11:73;
    ctx.fillStyle="#080d12";ctx.fillRect(x-8,y-7,16,14);
    ctx.fillStyle="#b73e30";ctx.fillRect(x-5,y-5,10,8);
    disco(x,y-2,1,"#ffd5ac");
  }
  ctx.restore();
}
