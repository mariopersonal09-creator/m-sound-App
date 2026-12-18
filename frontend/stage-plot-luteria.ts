import type { Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";

// Las coordenadas de la tapa viajan con el instrumento, incluso al tocar de pie.
const tapas=new Map<string,HTMLCanvasElement>();
function barniz(bajo:boolean,laca:boolean,color:string){
  const clave=String(bajo)+laca+color;
  const previa=tapas.get(clave);
  if(previa) return previa;
  const lienzo=document.createElement("canvas");
  lienzo.width=lienzo.height=768;
  const c=lienzo.getContext("2d");
  if(!c) return;
  c.fillStyle=color;c.fillRect(0,0,768,768);
  c.setTransform(1536,0,0,-1536,384,844.8);
  // Poro longitudinal y zonas de distinta absorción de la madera.
  if(!laca){
    for(let i=-310;i<310;i++){
      const x=i*.0008;
      c.beginPath();
      for(let j=0;j<=50;j++){
        const z=j*.01+.05;
        const onda=.004*Math.sin(17*z+10*x)+.002*Math.sin(36*z+23*x)+.0006*Math.cos(i*23+z*42);
        c.lineTo(x+onda,z);
      }
      c.lineWidth=.00035+.00021*Math.sin(i*9);
      c.strokeStyle=i%4?"#1c0c062b":"#fee4ad52";c.stroke();
    }
  }
  const borde=c.createRadialGradient(-.02,.24,.038,0,.25,.214);
  borde.addColorStop(0,"#fff0cb11");borde.addColorStop(.63,"#24111906");
  borde.addColorStop(.94,"#10071559");borde.addColorStop(1,"#0a061452");
  c.fillStyle=borde;c.fillRect(-.25,.05,.5,.5);
  const luz=c.createLinearGradient(-.18,.24,.17,.12);
  for(const [x,color] of [[0,"#f9fcff06"],[.18,"#fffaf330"],[.206,"#fffaf34a"],[.22,"#ffffff08"],[.42,"#ffffff00"],[.79,"#0207161e"],[.84,"#ddf0ff16"],[1,"#ddf0ff00"]] as const) luz.addColorStop(x,color);
  c.fillStyle=luz;c.fillRect(-.25,.05,.5,.5);
  if(!bajo){
    // Golpeador de tres capas y tornillos avellanados.
    c.beginPath();c.moveTo(-.038,.363);c.lineTo(.035,.331);
    c.bezierCurveTo(.075,.317,.105,.31,.13,.36);
    c.bezierCurveTo(.144,.377,.151,.368,.139,.329);
    c.bezierCurveTo(.115,.281,.16,.217,.115,.17);
    c.quadraticCurveTo(.087,.147,.065,.174);
    c.lineTo(.058,.205);c.lineTo(-.06,.205);
    c.bezierCurveTo(-.114,.22,-.093,.28,-.128,.325);
    c.bezierCurveTo(-.152,.36,-.141,.402,-.127,.427);
    c.quadraticCurveTo(-.09,.358,-.038,.363);
    c.closePath();c.lineWidth=.005;c.strokeStyle="#10161a70";c.stroke();
    c.lineWidth=.002;c.strokeStyle="#f9f6e8";c.stroke();
    const nacar=c.createLinearGradient(-.05,.42,.04,.18);
    nacar.addColorStop(0,"#f5f1df");nacar.addColorStop(.55,"#c9c8b8");nacar.addColorStop(1,"#ebe6d7");
    c.fillStyle=nacar;c.fill();
    for(const [x,z] of [[-.127,.403],[-.114,.332],[-.077,.237],[.126,.336],[.126,.233],[.09,.177],[.07,.285]]){
      c.beginPath();c.arc(x,z,.0038,0,Math.PI*2);c.fillStyle="#666b69";c.fill();
      c.fillStyle="#f5f5eb";c.fillRect(x-.0028,z,.0056,.001);
    }
    c.save();c.translate(.08,.24);c.rotate(.45);
    c.fillStyle="#33363a";c.fillRect(-.002,-.022,.004,.044);
    c.fillStyle="#fff8eb";c.fillRect(-.005,.003,.01,.013);c.restore();
  }
  tapas.set(clave,lienzo);
  return lienzo;
}

export function proyectarBarniz(ctx:CanvasRenderingContext2D,pieza:Pieza,puntos:(Vector|null)[]){
  const uv=pieza.tapa;
  if(!uv || typeof document==="undefined" || typeof DOMMatrix==="undefined" || !ctx.createPattern) return;
  const [a,b,c]=uv.anclas.map(([i])=>puntos[i]);
  if(!a || !b || !c || Math.hypot(a[0]-b[0],a[1]-b[1])<24) return;
  const [[,x,y],[,u,v],[,s,t]]=uv.anclas;
  const base=new DOMMatrix([u-x,v-y,s-x,t-y,x,y]);
  const plano=new DOMMatrix([b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]]);
  const textura=barniz(uv.bajo,pieza.material==="laca",pieza.color);
  const patron=textura && ctx.createPattern(textura,"no-repeat");
  if(!patron?.setTransform) return;
  patron.setTransform(plano.multiply(base.inverse()));
  return patron;
}

// Herrajes sobre el plano local de la pastilla o del puente.
export function pintarHerraje(ctx:CanvasRenderingContext2D,v:Vector[],tipo:NonNullable<Pieza["herraje"]>){
  const [a,b,,d]=v;
  if(!d || Math.hypot(a[0]-b[0],a[1]-b[1])<17) return;
  const bajo=tipo.endsWith("Bajo"),n=bajo?4:6;
  const puente=tipo.startsWith("puente");
  const alto=puente?27:tipo==="simple"?17:38;
  ctx.save();ctx.transform((b[0]-a[0])/100,(b[1]-a[1])/100,(d[0]-a[0])/alto,(d[1]-a[1])/alto,a[0],a[1]);
  const acero=ctx.createLinearGradient(0,0,0,alto);
  ["#242933","#a0a9b5","#f1f4f5","#606b78","#c8d0d2"].forEach((c,i)=>acero.addColorStop(i/4,c));
  ctx.beginPath();ctx.roundRect(0,0,100,alto,puente?2:5);
  ctx.fillStyle=puente?acero:bajo?"#10151c":"#ece8d6";ctx.fill();
  ctx.strokeStyle="#151921bb";ctx.lineWidth=1.4;ctx.stroke();
  if(tipo==="doble"){ctx.fillStyle="#565656";ctx.fillRect(0,alto/2-1,100,2);}
  for(let i=0;i<n;i++){
    const x=50+(i/(n-1)-.5)*(puente?72:61);
    if(puente){
      const ancho=bajo?17:11;
      ctx.fillStyle="#212935";ctx.fillRect(x-ancho/2,3,ancho,21);
      ctx.fillStyle=acero;ctx.fillRect(x-ancho/2+.8,5+i%3,ancho-1.6,16);
      ctx.fillStyle="#323842";ctx.fillRect(x-1,8,2,13);
    }else for(const y of tipo==="doble"?[10,28]:[alto/2]){
      ctx.beginPath();ctx.arc(x,y,bajo?4.1:3.2,0,2*Math.PI);
      ctx.fillStyle=acero;ctx.fill();ctx.strokeStyle="#101419";ctx.lineWidth=.9;ctx.stroke();
    }
  }
  for(const x of [5,95]){
    ctx.beginPath();ctx.arc(x,alto/2,2.5,0,2*Math.PI);ctx.fillStyle=acero;ctx.fill();
    ctx.fillStyle="#2c3035";ctx.fillRect(x-2,alto/2-.5,4,1);
  }
  ctx.restore();
}
