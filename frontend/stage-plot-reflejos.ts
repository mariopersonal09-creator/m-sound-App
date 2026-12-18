import { escalar, restar, sumar, producto, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

// La huella especular de un acabado torneado es más ancha al cruzar
// las estrías que al seguirlas. El eje se transporta con cada anillo.
export function rugosidadMetal(calido:boolean,vista:Vector,normal:Vector,eje?:Vector) {
  const base=calido ? .16 : .09;
  if(!eje) return base;
  const largo2=producto(eje,eje);
  if(largo2<1e-14) return base;
  const axial2=producto(vista,eje)**2/largo2;
  const transversal2=Math.max(0,1-producto(vista,normal)**2-axial2);
  return base*Math.sqrt(1+.82*axial2-.42*transversal2);
}

export interface TuboReflector {
  pieza: Pieza;
  tangentes?: [Vector,Vector];
  inicio: Vector;
  eje: Vector;
  largo: number;
  radio: number;
  color: Vector;
}

// Tomar las medidas después de colocar el instrumento en el escenario.
export function tubosDelInstrumento(piezas:Pieza[]):TuboReflector[] {
  const tubos:TuboReflector[]=[];
  for (const pieza of piezas) {
    const n=pieza.anilloSuave;
    if ((!pieza.tuboRecto && !pieza.tuboCurvo) || !n) continue;
    const centro=(i:number)=>escalar(pieza.vertices.slice(i,i+n).reduce(sumar),1/n);
    // Seguir el retorno de la bomba sin reflejar una cuerda ficticia
    // entre sus extremos. En el tubo recto basta un único segmento.
    const ruta=pieza.tuboCurvo
      ? Array.from({length:pieza.vertices.length/n},(_,k)=>centro(k*n))
      : [centro(0),centro(pieza.vertices.length-n)];
    const c=parseInt(pieza.color.slice(1),16);
    const color:Vector=[c>>16,(c>>8)&255,c&255];
    const tangentes=pieza.tuboCurvo ? ruta.map((v,i)=>{
      const d=restar(ruta[i+1]??v,ruta[i-1]??v);
      return Math.hypot(...d)>1e-8 ? unidad(d) : undefined;
    }) : [];
    for(let i=0;i<ruta.length-1;i++){
      const inicio=ruta[i], delta=restar(ruta[i+1],inicio), largo=Math.hypot(...delta);
      const radio=Math.hypot(...restar(pieza.vertices[i*n],inicio));
      if (largo<.001 || radio<.0001) continue;
      const tramo:TuboReflector={pieza,inicio,eje:escalar(delta,1/largo),largo,radio,color};
      const a=tangentes[i], b=tangentes[i+1];
      if(a && b) tramo.tangentes=[a,b];
      tubos.push(tramo);
    }
  }
  return tubos;
}

// Distancia entre el rayo especular y el eje finito de cada tubo.
// La rugosidad ensancha el reflejo y atenúa los detalles lejanos.
export function reflejoTubular(tubos:TuboReflector[], punto:Vector, r:Vector, rugosidad:number) {
  let peso=0, color:Vector|undefined, rebote:Vector|undefined, distancia=Infinity;
  for (const tubo of tubos) {
    const {inicio,eje,largo,radio}=tubo;
    const x=inicio[0]-punto[0], y=inicio[1]-punto[1], z=inicio[2]-punto[2];
    const cos=eje[0]*r[0]+eje[1]*r[1]+eje[2]*r[2];
    const t=x*r[0]+y*r[1]+z*r[2];
    if (Math.max(t,t+cos*largo)<=0 || Math.min(t,t+cos*largo)>.35) continue;
    const axial=x*eje[0]+y*eje[1]+z*eje[2];
    const u=Math.max(0,Math.min(largo,(cos*t-axial)/Math.max(1e-8,1-cos*cos)));
    const d=t+cos*u;
    if (d<=.001 || d>.35) continue;
    const dx=x+u*eje[0]-d*r[0], dy=y+u*eje[1]-d*r[1], dz=z+u*eje[2]-d*r[2];
    const ancho2=radio*radio+(rugosidad*d)**2;
    const borde=(dx*dx+dy*dy+dz*dz)/ancho2;
    if (borde>=1.8) continue;
    const fuerza=(1-borde/1.8)**2*radio/Math.sqrt(ancho2);
    // Intersección frontal con el cilindro. Un tubo cercano oculta al
    // posterior. Fuera de la silueta queda solo la penumbra por rugosidad.
    const lateral2=dx*dx+dy*dy+dz*dz;
    const paso=Math.sqrt(Math.max(0,radio*radio-lateral2)/Math.max(1e-8,1-cos*cos));
    const entrada=d-paso;
    const dentro=paso>0 && entrada>.0001 && u-cos*paso>=0 && u-cos*paso<=largo;
    if (dentro ? entrada>=distancia : distancia<Infinity || fuerza<=peso) continue;
    peso=fuerza;
    color=tubo.color;
    if (dentro) {
      distancia=entrada;
      let normal=unidad([dx+paso*(r[0]-cos*eje[0]),dy+paso*(r[1]-cos*eje[1]),dz+paso*(r[2]-cos*eje[2])]);
      if(tubo.tangentes){
        // La normal gira continuamente al pasar de un tramo al siguiente.
        const [a,b]=tubo.tangentes, f=(u-cos*paso)/largo;
        const dir=sumar(escalar(a,1-f),escalar(b,f));
        const l2=producto(dir,dir);
        if(l2>1e-8){
          const radial=restar(normal,escalar(dir,producto(normal,dir)/l2));
          if(producto(radial,radial)>1e-8) normal=unidad(radial);
        }
      }
      rebote=restar(r,escalar(normal,2*producto(normal,r)));
    }
  }
  return color && {color,peso,rebote,distancia};
}

// Surcos concéntricos del torno. El patrón contiene solo variaciones de luz
// para que el color reflejado siga dependiendo del entorno y del metal.
let disco: HTMLCanvasElement | undefined;
function muestraTorno() {
  if (disco) return disco;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=192;
  const g=canvas.getContext("2d");
  if (!g) return;
  const pix=g.createImageData(192,192);
  for(let y=0;y<192;y++) for(let x=0;x<192;x++){
    const dx=x-95.5,dy=y-95.5, r=Math.hypot(dx,dy);
    const cos=dx/Math.max(1,r);
    const surcos=9*Math.sin(1.8*r)+6*Math.sin(.61*r);
    const luz=83*cos**12+31*cos**2-39+surcos+60*Math.exp(-((r-92)**2)/3);
    const i=4*(y*192+x);
    pix.data[i]=luz>0 ? 255 : 12;
    pix.data[i+1]=luz>0 ? 254 : 17;
    pix.data[i+2]=luz>0 ? 247 : 24;
    pix.data[i+3]=Math.abs(luz);
  }
  g.putImageData(pix,0,0);
  disco=canvas;
  return disco;
}

export function ejeTorneado(u:Vector,v:Vector,vista:Vector) {
  const mitad=sumar(vista,[-.35,-.45,.82]);
  return Math.atan2(producto(mitad,unidad(v)),producto(mitad,unidad(u)));
}

export function texturaTorno(ctx:CanvasRenderingContext2D, puntos:Vector[], u:Vector,v:Vector,vista:Vector) {
  if (typeof document==="undefined" || !ctx.createPattern || puntos.length%4) return;
  const n=puntos.length/4;
  const a=puntos[0], b=puntos[n], c=puntos[2*n], d=puntos[3*n];
  const x=(a[0]+c[0])/2, y=(a[1]+c[1])/2;
  const ux=a[0]-x, uy=a[1]-y, vx=(b[0]-d[0])/2, vy=(b[1]-d[1])/2;
  if (Math.abs(ux*vy-uy*vx)<42) return;
  const fuente=muestraTorno(), patron=fuente && ctx.createPattern(fuente,"no-repeat");
  if(!patron?.setTransform) return;
  const t=ejeTorneado(u,v,vista), co=Math.cos(t), si=Math.sin(t);
  const ax=ux*co+vx*si, ay=uy*co+vy*si, bx=vx*co-ux*si, by=vy*co-uy*si;
  patron.setTransform({a:ax/96,b:ay/96,c:bx/96,d:by/96,e:x-ax-bx,f:y-ay-by});
  return patron;
}
