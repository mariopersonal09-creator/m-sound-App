import { piezasLocales, type Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";
import type { Elemento } from "./stage-plot-modelo.ts";

// La caché del modelo cambia la lista local cuando cambian dimensiones,
// músico, instrumento o postura. El giro y el traslado se aplican después.
const montajes = new WeakMap<Pieza[],{x:number;y:number;z:number;giro:number;piezas:Pieza[];altura:number}>();
export function montajeEnEscena(elemento:Elemento, musicos:boolean) {
  const modelo=piezasLocales(elemento,musicos,true);
  const {x,y,z,giro}=elemento;
  let previo=montajes.get(modelo);
  if(!previo || previo.x!==x || previo.y!==y || previo.z!==z || previo.giro!==giro){
    const rad=giro*Math.PI/180, c=Math.cos(rad), s=Math.sin(rad);
    let altura=0;
    const piezas=modelo.map(p=>({...p,vertices:p.vertices.map(([u,v,w]):Vector=>{
      altura=Math.max(altura,w);
      return [x+(u*c-v*s),y+(u*s+v*c),z+w];
    })}));
    previo={x,y,z,giro,piezas,altura};
    montajes.set(modelo,previo);
  }
  // Los conectores se anexan a la copia de la lista en cada cuadro.
  return {elemento,piezas:previo.piezas.slice(),altura:previo.altura};
}

/** Descartar solo piezas completas fuera de un mismo lado del lienzo.
 * Dejar margen para el contorno suavizado y los trazos de selección. */
export function fueraDelLienzo(puntos:(Vector|null)[],ancho:number,alto:number){
  let lados=15;
  for(const p of puntos){
    if(!p) return false;
    lados&=(p[0]<-8 ? 1 : p[0]>ancho+8 ? 2 : 0) | (p[1]<-8 ? 4 : p[1]>alto+8 ? 8 : 0);
    if(!lados) return false;
  }
  return true;
}

/** Agrupar tramos de labios y párpados menores que un píxel. Conservar
 * los extremos de cada franja, incluidos los recortes del iris. */
export function franjasVisibles(p:Pieza, puntos:(Vector|null)[], movimiento:boolean) {
  const a=puntos[0],b=puntos.at(-2);
  if(!a || !b || p.caras.length<6) return p.caras;
  const ancho=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const salto=Math.min(12,Math.floor(p.caras.length*(movimiento ? 2 : .65)/Math.max(2,ancho)));
  if(salto<2) return p.caras;
  const caras:number[][]=[];
  for(let i=0;i<p.caras.length;i+=salto){
    const inicio=p.caras[i], fin=p.caras[Math.min(i+salto,p.caras.length)-1];
    const j=inicio[0], k=fin[1];
    const cara=[j,k];
    if(fin.includes(k+1)) cara.push(k+1);
    if(inicio.includes(j+1)) cara.push(j+1);
    if(cara.length<3) return p.caras;
    caras.push(cara);
  }
  return caras;
}

// En movimiento se omiten filas intermedias, conservando las secciones
// extremas, la orientación y los índices de los vértices originales.
const mallas=new WeakMap<Pieza,number[][]>();
export function mallaEnMovimiento(p:Pieza){
  const n=p.anilloSuave;
  if(!n || !(p.acabado || p.yema || p.unionMuneca) || p.tejidoSombrero) return p.caras;
  const previa=mallas.get(p);
  if(previa) return previa;
  const fin=p.vertices.length-n;
  const caras=p.caras.filter(f=>f.length===n);
  const radial=n>=24 ? Math.floor(n/12) : p.yema ? 2 : 1;
  const paso=p.puno==="ribete" || p.unionMuneca ? 1 : 2;
  for(let i=0;i<fin;i+=paso*n){
    const k=Math.min(i+paso*n,fin);
    for(let j=0;j<n;j+=radial){
      const l=j+radial<n ? j+radial : 0;
      caras.push([i+j,i+l,k+l,k+j]);
    }
  }
  mallas.set(p,caras);
  return caras;
}

type CaraVisible={contorno:Vector[];elemento?:Elemento;profundidad:number};

/** La selección rodea la silueta visible sin dibujar la malla sobre la
 * ropa ni sobre los instrumentos. El recorte se compone a escala del visor. */
export function resaltarSeleccion(ctx:CanvasRenderingContext2D,caras:CaraVisible[],id:string,ancho:number,alto:number){
  if(typeof document==="undefined" || typeof Path2D==="undefined") return;
  let x0=ancho,y0=alto,x1=0,y1=0,cerca=Infinity;
  const borde=new Path2D();
  const agregar=(trazo:Path2D,v:Vector[])=>{
    trazo.moveTo(v[0][0],v[0][1]);
    for(let i=1;i<v.length;i++) trazo.lineTo(v[i][0],v[i][1]);
    trazo.closePath();
  };
  for(const cara of caras) if(cara.elemento?.id===id){
    cerca=Math.min(cerca,cara.profundidad);
    agregar(borde,cara.contorno);
    for(const [x,y] of cara.contorno){
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
  }
  if(!Number.isFinite(cerca)) return;
  const x=Math.max(0,Math.floor(x0)-7), y=Math.max(0,Math.floor(y0)-7);
  const w=Math.min(ancho,Math.ceil(x1)+7)-x,h=Math.min(alto,Math.ceil(y1)+7)-y;
  if(w<=0 || h<=0) return;
  const lienzo=document.createElement("canvas"),s=Math.min(2,Math.max(1,ctx.getTransform().a));
  lienzo.width=Math.ceil(w*s); lienzo.height=Math.ceil(h*s);
  const capa=lienzo.getContext("2d");
  if(!capa) return;
  capa.setTransform(s,0,0,s,-x*s,-y*s);
  capa.lineJoin="round";
  capa.strokeStyle="#14beff40";capa.lineWidth=7;capa.stroke(borde);
  capa.strokeStyle="#68ecffe6";capa.lineWidth=2.9;capa.stroke(borde);
  // Los polígonos frontales comparten orientación. La regla no nula
  // elimina también las aristas interiores de las superficies solapadas.
  capa.globalCompositeOperation="destination-out";
  capa.fill(borde);
  const delante=new Path2D();
  for(const c of caras){
    if(c.profundidad>=cerca || c.elemento?.id===id) continue;
    if(c.contorno.every(v=>v[0]<x) || c.contorno.every(v=>v[0]>x+w) ||
       c.contorno.every(v=>v[1]<y) || c.contorno.every(v=>v[1]>y+h)) continue;
    agregar(delante,c.contorno);
  }
  capa.fill(delante);
  ctx.drawImage(lienzo,x,y,lienzo.width/s,lienzo.height/s);
}
