import type { Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

type Zona = "dedo" | "pulgar" | "palma" | "brazo" | "cabello" | "rostro" | NonNullable<Pieza["texturaCabello"]>;
const muestras = new Map<Zona,HTMLCanvasElement>();

// Coordenadas de la piel sobre la circunferencia y a lo largo de las falanges.
// Las muestras son transparentes para conservar cada tono y su iluminación.
export function muestraPiel(zona:Zona) {
  const previa=muestras.get(zona);
  if (previa) return previa;
  const lienzo=document.createElement("canvas");
  const dedo=zona==="dedo" || zona==="pulgar";
  const w=lienzo.width=dedo ? 256 : zona==="rostro" ? 1536 : 640, h=lienzo.height=zona==="rostro" ? 768 : 380;
  const g=lienzo.getContext("2d");
  if (!g) return;
  let semilla=zona==="pulgar" ? 3577 : 179;
  const azar=()=> (semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296;
  if(zona==="rapado" || zona==="rizado"){
    const rizo=zona==="rizado";
    for(let i=0;i<(rizo ? 3600 : 25000);i++){
      const x=azar()*w,y=azar()*h,r=rizo ? 3+azar()*10 : .5+azar()*.9;
      const inicio=azar()*Math.PI*2;
      g.lineWidth=rizo ? 1.4 : .8;
      g.strokeStyle=i%3 ? "rgba(13,8,5,.22)" : "rgba(255,221,177,.13)";
      for(const u of [x,x+(x<w/2?w:-w)]){
        g.beginPath();
        g.arc(u,y,r,inicio,inicio+(rizo ? 4.9 : 1.3));
        g.stroke();
      }
    }
    muestras.set(zona,lienzo);
    return lienzo;
  }
  if(zona==="cabello" || zona==="ondulado"){
    // Mechones con fibras de distinta longitud, continuos en la costura angular.
    for(let i=0;i<1150;i++){
      const x=azar()*w, y=azar()*h*.73-65, largo=95+azar()*245;
      const curva=12*Math.sin(x*Math.PI*8/w)+azar()*6;
      const barrido=42*Math.sin(x*Math.PI*2/w-.7)-34;
      g.strokeStyle=i%4 ? "rgba(15,8,5,.19)" : "rgba(255,224,184,.12)";
      g.lineWidth=.35+azar()*.83;
      for(const u of [x-w,x,x+w]){
        g.beginPath();
        g.moveTo(u,y);
        const onda=zona==="ondulado" ? 54 : 0;
        g.bezierCurveTo(u+curva*.24+onda,y+largo*.3,u+curva+barrido*.55-onda,y+largo*.74,u+curva+barrido,y+largo);
        g.stroke();
      }
    }
    muestras.set(zona,lienzo);
    return lienzo;
  }
  const pixeles=g.createImageData(w,h);
  for(let i=0;i<pixeles.data.length;i+=4){
    const ruido=azar()-.5;
    pixeles.data[i]=ruido>0 ? 255 : 86;
    pixeles.data[i+1]=ruido>0 ? 238 : 35;
    pixeles.data[i+2]=ruido>0 ? 211 : 25;
    pixeles.data[i+3]=Math.abs(ruido)*(dedo ? 17 : 13);
  }
  g.putImageData(pixeles,0,0);
  if(zona==="rostro"){
    // Variaciones de pigmento en la piel, independientes del tono elegido.
    for(let i=0;i<3400;i++){
      const x=azar()*w,y=azar()*h,r=1+azar()**3*14;
      const nube=g.createRadialGradient(x,y,0,x,y,r);
      nube.addColorStop(0,i%3 ? "#992c1908" : "#ffdab608");
      nube.addColorStop(1,"#9b423300");
      g.fillStyle=nube;g.fillRect(x-r,y-r,r*2,r*2);
    }
  }
  for(let i=0;i<w*h/34;i++){
    const x=azar()*w,y=azar()*h;
    g.fillStyle="rgba(88,39,22,.067)";
    g.fillRect(x,y,1.1,1.5);
    g.fillStyle="rgba(255,235,206,.065)";
    g.fillRect(x+.4,y-.8,1.2,.7);
  }
  const pliegue=(x:number,y:number,r:number,curva:number,opacidad:number)=>{
    const punta=y+azar()*3-1.5;
    for(const d of [1.3,0]){
      g.beginPath();
      g.moveTo(x-r,y+d);
      g.bezierCurveTo(x-r*.26,y+curva+d,x+r*.3,punta+curva+d,x+r,punta+d);
      g.lineWidth=d ? 1.4 : 1;
      g.strokeStyle=d ? "rgba(255,230,210,.084)" : "rgba(84,31,21,"+opacidad+")";
      g.stroke();
    }
  };
  if(dedo){
    // La cara dorsal se centra en un cuarto de vuelta y la almohadilla en tres cuartos.
    for(const y of zona==="pulgar" ? [160,260] : [220,260]){
      for(const x of [64,192]){
        const rubor=g.createRadialGradient(x,y,1,x,y,38);
        rubor.addColorStop(0,"rgba(174,58,40,.13)");
        rubor.addColorStop(1,"rgba(174,58,40,0)");
        g.fillStyle=rubor;
        g.fillRect(x-38,y-38,76,76);
        pliegue(x-2,y-5,21+azar()*5,3+azar()*2,.18);
        pliegue(x+3,y+2,17+azar()*4,2,.13);
        pliegue(x+(y===260 ? -7 : 6),y+7,9+azar()*5,1,.09);
      }
    }
    // Contorno de la cutícula y borde libre. El brillo se calcula en el visor.
    const radio=zona==="pulgar" ? 31 : 27;
    g.beginPath();
    g.moveTo(64-radio,342);
    g.bezierCurveTo(64-radio-2,304,64-radio,284,64,283);
    g.bezierCurveTo(64+radio,284,64+radio+2,304,64+radio,342);
    g.quadraticCurveTo(64,358,64-radio,342);
    g.save();
    g.globalCompositeOperation="destination-out";
    g.fillStyle="#fff";
    g.fill();
    g.restore();
    g.strokeStyle="rgba(113,50,33,.18)";
    g.lineWidth=1.3;
    g.stroke();
    // Borde libre translúcido, más ancho en el centro. La transición
    // difusa evita un trazo blanco al comprimir la textura en la punta.
    g.save();
    g.clip();
    const borde=g.createLinearGradient(0,331,0,350);
    borde.addColorStop(0,"rgba(255,233,210,0)");
    borde.addColorStop(.6,"rgba(255,233,210,.09)");
    borde.addColorStop(1,"rgba(255,233,210,.25)");
    g.fillStyle=borde;
    g.fillRect(64-radio,331,2*radio,19);
    g.restore();
  } else if(zona==="palma"){
    pliegue(158,27,89,14,.15);
    pliegue(137,51,54,9,.105);
    pliegue(207,53,28,-4,.075);
    pliegue(109,31,20,5,.065);
    pliegue(165,265,78,-32,.16);
    pliegue(152,290,59,-18,.14);
    pliegue(163,127,83,8,.12);
  } else if(zona==="brazo"){
    pliegue(162,349,74,8,.14);
    pliegue(143,358,48,6,.095);
    pliegue(211,345,25,-3,.08);
  }
  muestras.set(zona,lienzo);
  return lienzo;
}

export interface TexturaPiel { patron:CanvasPattern; ancho:number; alto:number }
export function texturaPiel(ctx:CanvasRenderingContext2D,p:Pieza,diametro:number):TexturaPiel|undefined {
  if(typeof document==="undefined" || !ctx.createPattern || !p.anilloSuave) return;
  const pelo=p.acabado==="pelo", rostro=p.acabado==="rostro";
  if(rostro ? diametro<110 : pelo ? diametro<65 : p.yema ? diametro<22 : !p.unionMuneca || diametro<78) return;
  const zona=rostro ? "rostro" : pelo ? p.texturaCabello??"cabello" : p.pulgar ? "pulgar" : p.yema ? "dedo" : p.unionMuneca==="inicio" ? "palma" : "brazo";
  const muestra=muestraPiel(zona);
  if(!muestra) return;
  const patron=ctx.createPattern(muestra,"repeat");
  if(!patron?.setTransform) return;
  return {patron,ancho:muestra.width/p.anilloSuave,alto:muestra.height/(p.vertices.length/p.anilloSuave-1)};
}

// Aproximación afín centrada en la cara, con las dos aristas opuestas
// promediadas para no cambiar de escala en las curvas de los nudillos.
export function mapaPiel(v:Vector[],columna:number,fila:number,ancho:number,alto:number) {
  const [a,b,c,d]=v;
  const ux=(b[0]-a[0]+c[0]-d[0])*.5/ancho, uy=(b[1]-a[1]+c[1]-d[1])*.5/ancho;
  const vx=(d[0]-a[0]+c[0]-b[0])*.5/alto, vy=(d[1]-a[1]+c[1]-b[1])*.5/alto;
  const u=(columna+.5)*ancho, w=(fila+.5)*alto;
  return {a:ux,b:uy,c:vx,d:vy,e:(a[0]+b[0]+c[0]+d[0])*.25-u*ux-w*vx,
    f:(a[1]+b[1]+c[1]+d[1])*.25-u*uy-w*vy};
}
