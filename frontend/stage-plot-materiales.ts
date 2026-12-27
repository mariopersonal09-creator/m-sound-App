import type { Pieza } from "./stage-plot-equipo.ts";
import { giroZ, sumar, type Camara, type Vector } from "./stage-plot-espacio.ts";
import type { Elemento } from "./stage-plot-modelo.ts";

type Material = NonNullable<Pieza["material"]>;
const muestras = new Map<Material, HTMLCanvasElement>();

// Muestras periódicas y deterministas. La veta no cambia al redibujar el plano.
export function muestra(tipo: Material) {
  const previa = muestras.get(tipo);
  if (previa) return previa;
  const lienzo = document.createElement("canvas");
  const n = lienzo.width = lienzo.height = 256;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return;
  const imagen = ctx.createImageData(n,n);
  let semilla = 147;
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    semilla = Math.imul(1664525,semilla)+1013904223 >>> 0;
    const ruido = semilla/4294967296-.5;
    const i = 4*(x+n*y), a = x*Math.PI/128, b = y*Math.PI/128;
    let valor: number;
    if (tipo === "madera") {
      const ondula = a+.045*Math.sin(b+2*a)+.025*Math.sin(2*b-3*a);
      const fibra = 18*ondula+2*Math.sin(5*ondula)+.65*Math.cos(7*a+b);
      valor = 13*Math.sin(5*ondula)+9*Math.sin(fibra)+6*Math.sin(3*fibra)
        -29*Math.pow((1+Math.cos(fibra))*.5,10)+ruido*13;
    } else if (tipo==="laca") {
      // Reflejo ancho del barniz, con una segunda luz más estrecha.
      const luz=.5+.5*Math.cos(a+.48*Math.sin(b));
      valor=ruido*6+26*luz**5+20*luz**35-9;
    } else if(tipo==="parche"){
      const dx=x-128,dy=y-128,r=Math.hypot(dx,dy)/128;
      const nube=4*Math.sin(3*a+Math.cos(5*b))+5*Math.sin(6*b+2*Math.cos(a));
      valor=ruido*17+nube-30*Math.exp(-5*r*r)-74*Math.pow(Math.min(1,r),16)
        -21*Math.exp(-((r-.939)**2)/.00015);
    } else if (tipo==="goma") {
      valor=ruido*15+3*Math.sin(a*26)*Math.cos(b*31);
    } else {
      const r = Math.hypot(x-128,y-128)/128;
      valor = tipo === "bronce" ? 10*Math.sin(277*r)+7*Math.sin(79*r)+ruido*15+48*Math.cos(2*Math.atan2(y-128,x-128)+.7)-38*r**6
        : (tipo === "malla" ? ((x+y)%3 ? 6 : -19) : 4*Math.sin(3*a+Math.cos(4*b)))
          +ruido*24-56*Math.pow(Math.min(1,r),12)-13*Math.exp(-r*r*10);
    }
    imagen.data[i] = valor>0 ? 255 : 42;
    imagen.data[i+1] = valor>0 ? 238 : 22;
    imagen.data[i+2] = valor>0 ? 206 : 12;
    imagen.data[i+3] = Math.abs(valor);
  }
  ctx.putImageData(imagen,0,0);
  muestras.set(tipo,lienzo);
  return lienzo;
}

/** La proyección puede volver oblicua una barra rectangular. El reflejo
 * debe seguir su arista larga, aun si el extremo corto cae en diagonal. */
export function ejeDelReflejo(a:Vector,b:Vector,c:Vector,d:Vector):Vector {
  const [corto,largo]=Math.hypot(b[0]-a[0],b[1]-a[1]) < Math.hypot(d[0]-a[0],d[1]-a[1]) ? [b,d] : [d,b];
  const dx=(largo[0]-a[0])+(c[0]-corto[0]),dy=(largo[1]-a[1])+(c[1]-corto[1]);
  const norma=dx*dx+dy*dy;
  if(norma<1e-9) return corto;
  const t=((corto[0]-a[0])*dx+(corto[1]-a[1])*dy)/norma;
  return [corto[0]-dx*t,corto[1]-dy*t,corto[2]];
}

export function acabadoInstrumento(ctx: CanvasRenderingContext2D, tipo: Material,
    v: Vector[], puntos: (Vector|null)[], rgb: number[], pieza: Pieza): CanvasGradient | CanvasPattern | undefined {
  if (tipo === "cromo" || tipo === "cuerda" || (tipo==="bronce" && v.length===4)) {
    const n = pieza.ladosCilindro;
    const a = n ? puntos[0] : v[0], b = v[1], c = v[v.length-1];
    if (!a) return;
    const largo = (q:Vector) => Math.hypot(q[0]-a[0],q[1]-a[1]);
    const fin = n ? puntos[n/2] : v.length===4 ? ejeDelReflejo(a,b,v[2],c)
      : v.length>4 ? v[Math.floor(v.length/2)] : largo(b)<largo(c) ? b : c;
    if (!fin || largo(fin)<.7 || Math.max(largo(b),largo(c))<2) return;
    const g = ctx.createLinearGradient(a[0],a[1],fin[0],fin[1]);
    const reflejo = (t:number,luz:number,blanco:number) =>
      g.addColorStop(t,"rgb("+rgb.map(c=>Math.min(255,Math.round(c*luz+blanco))).join(",")+")");
    reflejo(0,.52,6); reflejo(.24,1.05,22); reflejo(.39,1.15,86);
    reflejo(.53,.78,9); reflejo(.67,.56,2); reflejo(1,1,25);
    return g;
  }
  if (typeof document==="undefined" || typeof DOMMatrix==="undefined" || !ctx.createPattern) return;
  let x:number, y:number, ux:number, uy:number, vx:number, vy:number;
  if (tipo==="madera" || tipo==="laca") {
    const [inicio,fin] = pieza.ejeVeta ?? [0,pieza.ladosCilindro ?? 4];
    const a=puntos[inicio], c=puntos[fin];
    if (!a || !c) return;
    // La dirección longitudinal se toma del mástil o del eje del casco.
    const dx=c[0]-a[0], dy=c[1]-a[1];
    const l=Math.hypot(dx,dy);
    if (l<18) return;
    const escala = Math.max(48,Math.min(360,l));
    x=a[0]; y=a[1]; vx=dx/l*escala; vy=dy/l*escala;
    ux=vy*.54; uy=-vx*.54;
  } else {
    if (tipo==="goma" && v.length===4) {
      x=v[0][0]; y=v[0][1];
      ux=v[1][0]-x; uy=v[1][1]-y; vx=v[3][0]-x; vy=v[3][1]-y;
    } else {
    if (v.length<8 || v.length%4) return;
    const a=v[0], b=v[v.length/4], c=v[v.length/2], d=v[3*v.length/4];
    ux=a[0]-c[0]; uy=a[1]-c[1]; vx=b[0]-d[0]; vy=b[1]-d[1];
    x=(a[0]+c[0]-ux-vx)/2;
    y=(a[1]+c[1]-uy-vy)/2;
    }
  }
  if (Math.abs(ux*vy-uy*vx)<280) return;
  const fuente=muestra(tipo);
  const patron=fuente && ctx.createPattern(fuente,"repeat");
  if (!patron?.setTransform) return;
  patron.setTransform(new DOMMatrix([ux/256,uy/256,vx/256,vy/256,x,y]));
  return patron;
}


// El patrón es compartido por los paños contiguos para que no haya costuras.
type Superficie="tela"|"metal"|"pintura";
const tramas=new Map<Superficie,HTMLCanvasElement>();
export function baldosa(tipo:Superficie){
  const previa=tramas.get(tipo);
  if(previa) return previa;
  const tile=document.createElement("canvas");
  tile.width=tile.height=64;
  const c=tile.getContext("2d");
  if(!c) return;
  if(tipo==="tela"){
    c.fillStyle="#6d452d48";c.fillRect(0,0,64,64);
    for(let j=0;j<8;j++) for(let i=0;i<8;i++){
      const x=i*8,y=j*8;
      c.fillStyle="#25181188";c.fillRect(x,y,8,8);
      c.fillStyle="#e3bc8c88";c.fillRect(x+1,y,4,8);
      c.fillStyle="#b68c6195";c.fillRect(x,y+1,8,4);
      c.fillStyle="#f1d8ac66";
      if((i+j)%2)c.fillRect(x+1,y,2,7);
      else c.fillRect(x,y+1,7,2);
    }
  }else if(tipo==="metal"){
    c.fillStyle="#0b142040";c.fillRect(0,0,64,64);
    for(let j=0;j<=4;j++) for(let i=0;i<=4;i++){
      const x=i*16+(j%2)*8,y=j*16;
      for(const [dy,color] of [[1.3,"#bad3e842"],[0,"#01060dbd"]] as const){
        c.fillStyle=color;c.beginPath();c.arc(x,y+dy,5.95,0,2*Math.PI);c.fill();
      }
    }
  }else{
    let estado=541;
    for(let i=0;i<1400;i++){
      estado=(Math.imul(estado,1664525)+1013904223)>>>0;
      const x=estado%64,y=(estado>>>16)%64;
      c.fillStyle="#0407111d";c.fillRect(x,y,1.6,1.5);
      c.fillStyle="#d5deef13";c.fillRect(x,y+.9,1.4,.8);
    }
  }
  tramas.set(tipo,tile);
  return tile;
}

// Una matriz por plano y objeto. La proyección usa pasos en metros, de modo
// que los conos y el marco comparten tanto la fase como el tamaño del patrón.
export function tramaAltavoz(ctx:CanvasRenderingContext2D,tipo:Superficie,camara:Camara,e?:Elemento){
  if(typeof document==="undefined" || !ctx.createPattern) return;
  const tile=baldosa(tipo);
  if(!tile) return;
  const patron=ctx.createPattern(tile,"repeat");
  if(!patron) return;
  if(!e || typeof DOMMatrix==="undefined" || !patron.setTransform) return;
  const ancla:Vector=[e.x,e.y,e.z+e.alto*.5];
  const proyectar=(x:number,z:number)=>camara.proyectar(sumar(ancla,giroZ([x,-e.fondo/2,z],e.giro)));
  const a=proyectar(0,0),b=proyectar(.1,0),c=proyectar(0,-.1);
  if(!a || !b || !c) return;
  const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1];
  const escala=Math.hypot(s,t);
  if(escala<.1) return;
  if(tipo==="pintura"){
    patron.setTransform(new DOMMatrix([.8,0,0,.8,a[0],a[1]]));
  }else if(["pa","sub","ampliGuitarra","gabineteBajo"].includes(e.tipo)){
    const paso=tipo==="metal"?.006:.0035;
    const factor=Math.max(10,Math.min(52,escala*paso*(tipo==="metal"?40:80)))/64/escala;
    if(Math.abs(u*t-v*s)<.03*escala*escala) return;
    patron.setTransform(new DOMMatrix([u*factor,v*factor,s*factor,t*factor,a[0],a[1]]));
  }else patron.setTransform(new DOMMatrix([.16,0,0,.16,a[0],a[1]]));
  return patron;
}

// Dos semiejes proyectados mantienen las conexiones en el plano del panel.
export function detallePanel(ctx: CanvasRenderingContext2D, tipo: Pieza["frente"], v:Vector[]) {
  const n=v.length;
  if(n<8 || n%4) return;
  const a=v[0], b=v[n/4], c=v[n/2], d=v[3*n/4];
  const ux=(a[0]-c[0])/2,uy=(a[1]-c[1])/2,vx=(b[0]-d[0])/2,vy=(b[1]-d[1])/2;
  if(Math.abs(ux*vy-uy*vx)<7) return;
  ctx.save();
  ctx.transform(ux,uy,vx,vy,(a[0]+c[0])/2,(a[1]+c[1])/2);
  const disco=(x:number,y:number,r:number,pintura:string|CanvasGradient)=>{
    ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fillStyle=pintura; ctx.fill();
  };
  const acero=ctx.createLinearGradient(-.6,1,.6,-1);
  ["#30343a","#e2e9ec","#7c8893","#384047","#bbc5ce"].forEach((color,i)=>acero.addColorStop(i/4,color));
  disco(0,0,.99,acero);
  disco(0,0,.82,"#14171c");
  if(tipo==="respiradero"){
    disco(0,0,.99,"#4a4b4d");disco(0,0,.92,"#111317");
    const cavidad=ctx.createRadialGradient(.18,-.25,0,0,0,.82);
    cavidad.addColorStop(0,"#15181d");cavidad.addColorStop(1,"#030406");
    disco(0,0,.83,cavidad);
  } else if(tipo==="xlr") {
    disco(0,0,.72,"#353e48");
    for(const [x,y] of [[-.35,.15],[.35,.15],[0,-.34]]) {
      disco(x,y,.17,acero); disco(x,y,.12,"#070a0e");
    }
    ctx.fillStyle="#0c1015"; ctx.fillRect(-.16,.53,.32,.24);
  } else if(tipo==="jack") {
    disco(0,0,.63,acero); disco(0,0,.43,"#07090c");
  } else if(tipo==="perilla") {
    const baquelita=ctx.createLinearGradient(-.45,-.6,.34,.7);
    baquelita.addColorStop(0,"#12151a");baquelita.addColorStop(.62,"#393f45");baquelita.addColorStop(1,"#555963");
    disco(0,0,.72,baquelita);
    if(Math.abs(ux*vy-uy*vx)>75){
      for(let i=0;i<20;i++){
        ctx.rotate(Math.PI/10);ctx.fillStyle="#0a0e15a0";ctx.fillRect(-.03,.65,.06,.13);
      }
    }
    ctx.rotate(-.38);
    ctx.fillStyle="#f6ebd0"; ctx.fillRect(-.057,.21,.114,.49);
  } else {
    disco(0,0,.76,"#ff551d"); disco(-.24,.26,.26,"#fff1b9");
  }
  ctx.restore();
}

