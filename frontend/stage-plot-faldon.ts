import type { Camara } from "./stage-plot-espacio.ts";
import type { Lado } from "./stage-plot-tarima.ts";

let textura:HTMLCanvasElement|undefined;
function goma(){
  if(textura) return textura;
  const c=document.createElement("canvas");
  c.width=512;c.height=256;
  const ctx=c.getContext("2d");
  if(!ctx) return;
  let semilla=602;
  const azar=()=> (semilla=(Math.imul(1664525,semilla)+1013904223)>>>0)/4294967296;
  const grano=ctx.createImageData(c.width,c.height);
  for(let i=0;i<grano.data.length;i+=4){
    const luz=azar()>.68;
    grano.data[i]=luz?208:6;grano.data[i+1]=luz?221:10;grano.data[i+2]=luz?239:19;
    grano.data[i+3]=azar()*(luz?13:21);
  }
  ctx.putImageData(grano,0,0);
  for(let i=0;i<90;i++){
    ctx.beginPath();
    const x=azar()*512,y=azar()*256;
    ctx.moveTo(x,y);ctx.lineTo(x+36*azar(),y+8*azar()-4);
    ctx.lineWidth=.3+azar();
    ctx.strokeStyle=i%2 ? "#d7e6fa18" : "#0000001a";
    ctx.stroke();
  }
  textura=c;
  return c;
}

/** La textura recorre el tablero por paños. Mantener las juntas dentro
 * de la superficie y omitirlas cuando está activa la cuadrícula de medidas. */
export function acabadoTablero(ctx:CanvasRenderingContext2D,camara:Camara,ancho:number,fondo:number,guias:boolean,x0=0,y0=0){
  if(typeof document==="undefined" || (ancho-x0)*(fondo-y0)>520) return;
  const fuente=goma();
  if(!fuente) return;
  for(let y=Math.floor(y0);y<fondo;y++) for(let x=Math.floor(x0/2)*2;x<ancho;x+=2){
    const a=camara.proyectar([x,y,0]),b=camara.proyectar([x+2,y,0]),
      c=camara.proyectar([x+2,y+1,0]),d=camara.proyectar([x,y+1,0]);
    if(!a || !b || !c || !d) continue;
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1];
    if(Math.abs(ux*vy-uy*vx)<1050) continue;
    ctx.save();
    ctx.beginPath();ctx.moveTo(a[0],a[1]);
    for(const v of [b,c,d]) ctx.lineTo(v[0],v[1]);
    ctx.closePath();ctx.clip();
    ctx.transform(ux,uy,vx,vy,a[0],a[1]);
    ctx.globalAlpha=.75;
    ctx.drawImage(fuente,-.06,-.06,1.12,1.12);
    ctx.restore();
    if(guias) continue;
    ctx.beginPath();
    ctx.moveTo(b[0],b[1]);ctx.lineTo(a[0],a[1]);ctx.lineTo(d[0],d[1]);
    ctx.strokeStyle="#080e1a54";ctx.lineWidth=.86;ctx.stroke();
    ctx.beginPath();ctx.moveTo(a[0],a[1]+.8);ctx.lineTo(b[0],b[1]+.8);
    ctx.strokeStyle="#a7bacc20";ctx.lineWidth=.66;ctx.stroke();
  }
}

/** Acabado visual de las caras existentes de la losa, sin cambiar su volumen. */
export function vestirTarima(ctx: CanvasRenderingContext2D, camara: Camara, lados: readonly Lado[], alto: number) {
  if (alto <= 0) return;
  for (const {a,b,frente} of lados) {
    const dx = b[0]-a[0], dy = b[1]-a[1];
    const largo = Math.hypot(dx,dy);
    if (!largo || !camara.visible([dy/largo,-dx/largo,0],[a[0],a[1],0])) continue;
    const punto = (t: number, z: number) => camara.proyectar([a[0]+t*dx,a[1]+t*dy,z]);
    const izq = punto(0,0), der = punto(1,0), pie = punto(0,-alto), fin = punto(1,-alto);
    if (!izq || !der || !pie || !fin) continue;
    const anchoPx = Math.hypot(der[0]-izq[0],der[1]-izq[1]);
    if (anchoPx < 1) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(izq[0],izq[1]);
    for (const p of [der,fin,pie]) ctx.lineTo(p[0],p[1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = frente ? "#1d2330" : "#151b26";
    ctx.fill();
    // Pliegues en coordenadas de la tarima. Al alejarse se agrupan para evitar moiré.
    const n = Math.min(240, Math.round(largo/.155), Math.floor(anchoPx/5));
    const ribete = Math.min(alto*.25,.042);
    for (let j=0; j<n; j++) {
      const t = j/n, u = (j+1)/n;
      const p = punto(t,-ribete)!, q = punto(u,-ribete)!;
      const caida = (k: number) => (k + .12*Math.sin(k*1.77)*Math.sin(k*Math.PI/n))/n;
      const r = punto(caida(j+1),-alto)!, s = punto(caida(j),-alto)!;
      // El degradado cruza el paño perpendicularmente al pliegue en perspectiva.
      const vx = s[1]-p[1], vy = p[0]-s[0];
      const k = ((q[0]-p[0])*vx+(q[1]-p[1])*vy)/(vx*vx+vy*vy || 1);
      const tela = ctx.createLinearGradient(p[0],p[1],p[0]+k*vx,p[1]+k*vy);
      tela.addColorStop(0,"#080d17a8");
      tela.addColorStop(.14,"#0a101d77");
      tela.addColorStop(.38,"#93aac31a");
      tela.addColorStop(.62,"#637c9c12");
      tela.addColorStop(.84,"#13192630");
      tela.addColorStop(1,"#080d17a8");
      ctx.globalAlpha = (.67+.22*Math.sin(j*2.46))*(frente ? 1 : .74);
      ctx.fillStyle = tela;
      ctx.beginPath();
      ctx.moveTo(p[0],p[1]);
      for (const v of [q,r,s]) ctx.lineTo(v[0],v[1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const p = punto(0,-ribete)!, q = punto(1,-ribete)!;
    ctx.beginPath();
    ctx.moveTo(izq[0],izq[1]);
    for (const v of [der,q,p]) ctx.lineTo(v[0],v[1]);
    ctx.closePath();
    ctx.fillStyle = frente ? "#374355" : "#283445";
    ctx.fill();
    ctx.strokeStyle = "#0b101a";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}
