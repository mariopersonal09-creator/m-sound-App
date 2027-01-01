import type { Pieza } from "./stage-plot-equipo.ts";
import { EFE, guitarrasElectricas, trazar } from "./stage-plot-guitarras.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector, type Camara } from "./stage-plot-espacio.ts";

/** Dividir solo la porción de la tapa cuya profundidad varía lo suficiente
 * para cubrir las cuerdas o el extremo del diapasón en una toma oblicua. */
export function bandasTapa(v:Vector[],profundidad=.012){
  if(v.length!==4) return [v];
  const [a,b,c,d]=v;
  const diferencia=Math.max(Math.abs(a[2]-b[2]),Math.abs(c[2]-d[2]));
  const pasos=Math.min(32,Math.ceil(diferencia/profundidad));
  if(pasos<2 || Math.hypot(a[0]-b[0],a[1]-b[1])<28) return [v];
  const u=restar(b,a),w=restar(c,d);
  const bandas:Vector[][]=[];
  let x=a,y=d;
  for(let i=1;i<=pasos;i++){
    const s=i===pasos?b:sumar(a,escalar(u,i/pasos)),t=i===pasos?c:sumar(d,escalar(w,i/pasos));
    bandas.push([x,s,t,y]);
    x=s;y=t;
  }
  return bandas;
}

// La sección circular siempre muestra su diámetro en la dirección
// perpendicular al eje y a la vista. La malla de medición sigue intacta.
export function proyectarCuerda(p:Pieza,camara:Camara){
  if(p.numeroCuerda===undefined || !camara.haciaCamara || p.vertices.length!==8) return;
  const v=p.vertices;
  const a=escalar(sumar(v[0],v[2]),.5),b=escalar(sumar(v[4],v[6]),.5);
  const vista=camara.posicion ? restar(camara.posicion,a) : camara.haciaCamara;
  const eje=cruz(restar(b,a),vista);
  if(Math.hypot(...eje)<1e-9) return;
  const radio=escalar(unidad(eje),Math.hypot(...restar(v[1],v[0]))*.5);
  const puntos=[restar(a,radio),sumar(a,radio),sumar(b,radio),restar(b,radio)].map(camara.proyectar);
  if(!puntos.every(q=>q!==null)) return;
  const [u,w,,z]=puntos;
  const grosor=Math.hypot(w[0]-u[0],w[1]-u[1]);
  if(grosor<.72 || Math.hypot(z[0]-u[0],z[1]-u[1])<2) return;
  return {puntos,grosor};
}

export function pintarCuerda(ctx:CanvasRenderingContext2D,puntos:Vector[],grosor:number,entorchada:boolean){
  const [a,b,,d]=puntos;
  const x=d[0]-a[0],y=d[1]-a[1],l=Math.hypot(x,y);
  ctx.save();
  ctx.transform(x/l,y/l,(b[0]-a[0])/grosor,(b[1]-a[1])/grosor,a[0],a[1]);
  const brillo=ctx.createLinearGradient(0,0,0,grosor);
  for(const [t,color] of [[0,"#343439"],[.17,"#847e77"],[.4,"#e1dbd0"],[.53,"#fffef3"],[.68,"#c4c6c8"],[1,"#37383c"]] as const)
    brillo.addColorStop(t,color);
  ctx.fillStyle=brillo;
  ctx.fillRect(-.42,0,l+.84,grosor);
  if(entorchada && grosor>3.4){
    const paso=Math.max(1.5,grosor*.31);
    ctx.strokeStyle="#2e1f1785";ctx.lineWidth=Math.min(.85,paso*.32);
    ctx.beginPath();
    for(let i=0;i<l-paso;i+=paso){
      ctx.moveTo(i,0);
      ctx.lineTo(i+paso*.73,grosor);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Las coordenadas de la tapa viajan con el instrumento, incluso al tocar de pie.
const tapas=new Map<string,HTMLCanvasElement>();
/** `reflejo` pinta la luz del barniz: solo para el dibujo por caras, que no la calcula. */
export function barniz(bajo:boolean,laca:boolean,color:string,reflejo=true,modelo=""){
  const propia=guitarrasElectricas[modelo];
  const clave=String(bajo)+laca+color+reflejo+modelo;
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
    // Las bandas de absorción comparten la dirección de la fibra, pero
    // varían en ancho y en contraste a lo largo de cada tabla.
    for(let i=-34;i<=34;i++){
      const x=i*.0074+.0028*Math.sin(1.67*i);
      c.beginPath();
      for(let j=0;j<=75;j++){
        const z=.05+j/150;
        c.lineTo(x+.009*Math.sin(x*26+9*z)+.002*Math.sin(z*31+7*x),z);
      }
      c.lineWidth=.004+.003*Math.cos(i*3.42);
      c.strokeStyle=i%3 ? "#2d130923" : "#f5be7b26";c.stroke();
    }
    for(let i=-310;i<310;i++){
      const x=i*.0008;
      c.beginPath();
      for(let j=0;j<=50;j++){
        const z=j*.01+.05;
        const onda=.004*Math.sin(17*z+10*x)+.002*Math.sin(36*z+23*x)+.0006*Math.cos(i*23+z*42);
        c.lineTo(x+onda,z);
      }
      c.lineWidth=.00035+.00021*Math.sin(i*9);
      c.strokeStyle=i%4?"#1c0c0626":"#fee4ad31";c.stroke();
    }
  }
  const borde=c.createRadialGradient(-.02,.24,.038,0,.25,.214);
  borde.addColorStop(0,"#fff0cb1c");borde.addColorStop(.54,"#2411190b");
  borde.addColorStop(.9,"#21071478");borde.addColorStop(1,"#0a06148a");
  c.fillStyle=borde;c.fillRect(-.25,.05,.5,.5);
  const luz=c.createLinearGradient(-.18,.24,.17,.12);
  for(const [x,color] of [[0,"#f9fcff06"],[.18,"#fffaf330"],[.206,"#fffaf34a"],[.22,"#ffffff08"],[.42,"#ffffff00"],[.79,"#0207161e"],[.84,"#ddf0ff16"],[1,"#ddf0ff00"]] as const) luz.addColorStop(x,color);
  if(reflejo){c.fillStyle=luz;c.fillRect(-.25,.05,.5,.5);}
  if(propia?.golpeador){
    c.beginPath();trazar(c,propia.golpeador.puntos);
    c.lineWidth=.005;c.strokeStyle="#10161a70";c.stroke();
    c.fillStyle=propia.golpeador.color;c.fill();
  }
  if(propia?.efes) for(const lado of [1,-1]){
    c.beginPath();EFE.forEach(([x,z],i)=>i?c.lineTo(x*lado,z):c.moveTo(x*lado,z));
    c.lineWidth=.012;c.lineCap=c.lineJoin="round";c.strokeStyle="#150d09";c.stroke();
  }
  if(!bajo && !propia){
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
  // Oclusión de las pastillas, puente, potenciómetros y borde del diapasón.
  c.save();
  c.shadowColor="#130b14ae";c.shadowBlur=9;c.shadowOffsetX=3;c.shadowOffsetY=5;
  c.fillStyle="#130c1980";
  c.fillRect(-.046,.166,.092,.015);
  c.fillRect(-.029,.356,.058,.18);
  for(const [z,alto] of propia ? propia.pastillas.map(([z,clase])=>[z,clase==="simple"?.013:.032]) : bajo ? [[.225,.032],[.305,.032]] : [[.218,.032],[.279,.013],[.328,.013]]){
    c.fillRect(-.054,z,.108,alto);
  }
  for(const [x,z] of propia?.mandos ?? (bajo ? [.17,.22,.27] : [.205,.26]).map(z=>[.112,z])){
    c.beginPath();c.ellipse(x,z,.014,.010,0,0,Math.PI*2);c.fill();
  }
  c.restore();
  tapas.set(clave,lienzo);
  return lienzo;
}

type ApoyoMano={centro:Vector; radio:number};

// Coordenadas baricéntricas sobre el plano de la tapa. Así las sombras no
// se fragmentan en las bandas del barniz ni dependen del ángulo de cámara.
export function contactoEnTapa(pieza:Pieza,{centro,radio}:ApoyoMano) {
  const uv=pieza.tapa;
  if(!uv || radio<=0) return;
  const [[a,x,y],[b,u,v],[c,s,t]]=uv.anclas;
  const origen=pieza.vertices[a], e=restar(pieza.vertices[b],origen), f=restar(pieza.vertices[c],origen);
  const d=restar(centro,origen), normal=unidad(cruz(e,f));
  const distancia=Math.abs(producto(normal,d));
  if(!(distancia<radio)) return;
  const area=producto(normal,cruz(e,f));
  if(!(area>1e-10)) return;
  const i=producto(normal,cruz(d,f))/area, j=producto(normal,cruz(e,d))/area;
  const r=radio*Math.sqrt(Math.abs((u-x)*(t-y)-(v-y)*(s-x))/area);
  const px=x+i*(u-x)+j*(s-x), py=y+i*(v-y)+j*(t-y);
  if(px< -r || py< -r || px>768+r || py>768+r) return;
  return {x:px,y:py,r,peso:.76*(1-distancia/radio)};
}

function conSombras(textura:HTMLCanvasElement,pieza:Pieza,manos:ApoyoMano[]){
  let copia:CanvasRenderingContext2D|null= null;
  for(const mano of manos){
    const apoyo=contactoEnTapa(pieza,mano);
    if(!apoyo) continue;
    if(!copia){
      const lienzo=document.createElement("canvas");
      lienzo.width=textura.width; lienzo.height=textura.height;
      copia=lienzo.getContext("2d");
      if(!copia) return textura;
      copia.drawImage(textura,0,0);
    }
    const {x,y,r,peso}=apoyo;
    const g=copia.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(18,8,14,${peso})`);
    g.addColorStop(.47,`rgba(18,8,14,${peso*.65})`);
    g.addColorStop(1,"#14070c00");
    copia.fillStyle=g;copia.fillRect(x-r,y-r,2*r,2*r);
  }
  return copia?.canvas ?? textura;
}

export function proyectarBarniz(ctx:CanvasRenderingContext2D,pieza:Pieza,puntos:(Vector|null)[],manos:ApoyoMano[]=[]){
  const uv=pieza.tapa;
  if(!uv || typeof document==="undefined" || typeof DOMMatrix==="undefined" || !ctx.createPattern) return;
  const [a,b,c]=uv.anclas.map(([i])=>puntos[i]);
  if(!a || !b || !c || Math.hypot(a[0]-b[0],a[1]-b[1])<24) return;
  const [[,x,y],[,u,v],[,s,t]]=uv.anclas;
  const base=new DOMMatrix([u-x,v-y,s-x,t-y,x,y]);
  const plano=new DOMMatrix([b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]]);
  const textura=barniz(uv.bajo,pieza.material==="laca",pieza.color,true,uv.modelo);
  const patron=textura && ctx.createPattern(conSombras(textura,pieza,manos),"no-repeat");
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
  ctx.fillStyle=puente || tipo==="dobleMetal"?acero:bajo || tipo==="dobleNegra"?"#10151c":"#ece8d6";ctx.fill();
  ctx.strokeStyle="#151921bb";ctx.lineWidth=1.4;ctx.stroke();
  if(tipo.startsWith("doble")){ctx.fillStyle="#565656";ctx.fillRect(0,alto/2-1,100,2);}
  for(let i=0;i<n;i++){
    const x=50+(i/(n-1)-.5)*(puente?72:61);
    if(puente){
      const ancho=bajo?17:11;
      ctx.fillStyle="#212935";ctx.fillRect(x-ancho/2,3,ancho,21);
      ctx.fillStyle=acero;ctx.fillRect(x-ancho/2+.8,5+i%3,ancho-1.6,16);
      ctx.fillStyle="#323842";ctx.fillRect(x-1,8,2,13);
    }else for(const y of tipo.startsWith("doble")?[10,28]:[alto/2]){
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
