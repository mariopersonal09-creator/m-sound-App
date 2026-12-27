import type { Vector } from "./stage-plot-espacio.ts";

// Un contenido de prueba continuo para los 12 × 5 módulos de la pantalla.
// Se genera una vez en el equipo, sin cargar fotos ni fuentes externas.
const fondos=new Map<boolean,HTMLCanvasElement>();
export function imagen(encendida:boolean){
  const previa=fondos.get(encendida);
  if(previa) return previa;
  const lienzo=document.createElement("canvas");
  const w=lienzo.width=1440,h=lienzo.height=600;
  const ctx=lienzo.getContext("2d");
  if(!ctx) return;
  const cielo=ctx.createLinearGradient(0,0,0,h);
  cielo.addColorStop(0,encendida ? "#090f29" : "#101928");
  cielo.addColorStop(.59,encendida ? "#10285b" : "#233851");
  cielo.addColorStop(1,"#090e1b");
  ctx.fillStyle=cielo;
  ctx.fillRect(0,0,w,h);
  if(encendida){
    ctx.globalCompositeOperation="lighter";
    for(const [x,y,r,color] of [[110,270,520,"#073e84"],[1420,340,540,"#155173"],[840,250,510,"#671421"]] as const){
      const halo=ctx.createRadialGradient(x,y,0,x,y,r);
      halo.addColorStop(0,color);
      halo.addColorStop(1,color+"00");
      ctx.fillStyle=halo;
      ctx.fillRect(0,0,w,h);
    }
    // Las líneas comparten fase al atravesar las juntas de los gabinetes.
    for(let i=0;i<74;i++){
      const t=i/73;
      ctx.strokeStyle=i%8===0 ? "#89ddff83" : "#368ffa38";
      ctx.lineWidth=i%8===0 ? 2.3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(-2,100+335*t);
      ctx.bezierCurveTo(365,610-230*t,495,10+110*t,806,285+80*t);
      ctx.bezierCurveTo(1040,470+340*t,1170,110+320*t,w+2,85+165*t);
      ctx.stroke();
    }
    for(let i=0;i<38;i++){
      const t=i/37;
      ctx.strokeStyle=i%7 ? "#ff67252d" : "#ffbd7566";
      ctx.lineWidth=2.4;
      ctx.beginPath();
      ctx.moveTo(-2,438+55*t);
      ctx.bezierCurveTo(542,558-190*t,696,-200+180*t,w+1,405-160*t);
      ctx.stroke();
    }
  }
  fondos.set(encendida,lienzo);
  return lienzo;
}

export function proyectarModulo(ctx:CanvasRenderingContext2D,v:Vector[],indice:number,encendida:boolean,zona?:[number,number,number,number]){
  if(typeof document==="undefined") return;
  const [der,izq,inf,fin]=v;
  const ux=der[0]-izq[0],uy=der[1]-izq[1],vx=inf[0]-izq[0],vy=inf[1]-izq[1];
  if(Math.abs(ux*vy-uy*vx)<8) return;
  const fondo=imagen(encendida);
  if(!fondo) return;
  const x=indice%12,y=4-Math.floor(indice/12);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(izq[0],izq[1]);
  for(const p of [der,fin,inf]) ctx.lineTo(p[0],p[1]);
  ctx.closePath();
  ctx.clip();
  ctx.transform(ux,uy,vx,vy,izq[0],izq[1]);
  if(zona) ctx.drawImage(fondo,zona[0]*1440,zona[1]*600,(zona[2]-zona[0])*1440,(zona[3]-zona[1])*600,-.012,-.012,1.024,1.024);
  else ctx.drawImage(fondo,x*120,y*120,120,120,-.012,-.012,1.024,1.024);
  if(Math.hypot(ux,uy)>85){
    ctx.lineWidth=.006;
    ctx.strokeStyle="#060e1b4d";
    ctx.beginPath();
    for(let i=1;i<40;i++){
      ctx.moveTo(i/40,0);ctx.lineTo(i/40,1);
      ctx.moveTo(0,i/40);ctx.lineTo(1,i/40);
    }
    ctx.stroke();
  }
  ctx.restore();
}
