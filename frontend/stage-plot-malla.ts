import { relieveDorso, relieveTenar, refinarContorno, subdividirPerfil, unirNudillo } from "./stage-plot-humano.ts";
import { detallarTubo, suavizarPerfilMetal } from "./stage-plot-metales.ts";
import { escalar, restar, sumar, producto, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";

// Refinado de las mallas y pigmento de las superficies. Lo comparten el dibujo
// por caras (stage-plot-3d.ts) y el de la tarjeta gráfica (stage-plot-gl.ts).

export interface VolumenMano { centro: Vector; radio: number; piel: Vector; tramo?:Vector; radioFin?:number; dedo?:Pieza }

// Oclusión entre falanges. Buscar el punto más cercano del hueso vecino
// y descontar la luz solo en la cara que mira hacia él.
export function sombraEntreDedos(p:Vector, normal:Vector, vecinos:VolumenMano[]) {
  let sombra=0;
  for (const {centro,tramo,radio,radioFin} of vecinos) {
    if (!tramo) continue;
    let x=centro[0]-p[0],y=centro[1]-p[1],z=centro[2]-p[2];
    const t=Math.min(1,Math.max(0,-(x*tramo[0]+y*tramo[1]+z*tramo[2])/Math.max(1e-12,producto(tramo,tramo))));
    x+=t*tramo[0]; y+=t*tramo[1]; z+=t*tramo[2];
    const r=radio+t*((radioFin??radio)-radio);
    const d2=x*x+y*y+z*z;
    if(d2>=9*r*r || d2<1e-14) continue;
    const d=Math.sqrt(d2);
    const frente=Math.max(0,(x*normal[0]+y*normal[1]+z*normal[2])/d);
    sombra=Math.max(sombra,frente*Math.min(1,1.5-.5*d/r)**2);
  }
  return sombra;
}

/** La palma y el nacimiento de cada falange comparten una normal suave. */
export function relieveNudillo(centro:Vector,nudillos:Vector[],p:Pieza,angulo:number,fila:number) {
  let d2 = Infinity;
  const relieve: Vector = [0,0,0];
  for (const q of nudillos) {
    const x=centro[0]-q[0], y=centro[1]-q[1], z=centro[2]-q[2];
    const distancia = x*x+y*y+z*z;
    d2 = Math.min(d2,distancia);
    if (distancia>.0016) continue;
    const peso = Math.exp(-distancia/.00021);
    relieve[0]+=x*peso;
    relieve[1]+=y*peso;
    relieve[2]+=z*peso;
  }
  if (d2<=.001 && Math.hypot(...relieve)>=1e-7) {
    const mezcla = Math.exp(-((Math.max(0,d2-.00024)/.00023)**2));
    // Conservar los tendones del dorso y el color compartido de la muñeca.
    const dorso=p.unionMuneca==="inicio" ? Math.max(0,-Math.sin(angulo)) : 0;
    const detalle=dorso*.65*Math.max(0,1-fila/12);
    const peso=mezcla*(1-detalle)*(p.yema ? 1 : Math.min(1,fila/4));
    return {normal:unidad(relieve),peso};
  }
}

export const centroAro = (p:Pieza,k:number):Vector => {
  const n=p.anilloSuave!;
  return escalar(p.vertices.slice(k*n,(k+1)*n).reduce(sumar),1/n);
};

/** Añade a una pieza de anillos el detalle que se alcanza a ver con ese diámetro en píxeles. */
export function detallarMalla(original:Pieza,diametro:number,piezas:Pieza[],palmas:Pieza[],pulgares:Pieza[]):Pieza {
  let pieza:Pieza;
  pieza = refinarContorno(original);
  if(original.acabado==="tela" && diametro>115) {
    pieza=subdividirPerfil(pieza);
    if (diametro>245) pieza=refinarContorno(pieza,true);
  }
  if((diametro>84 && (original.acabado==="rostro" || original.acabado==="pelo" || original.acabado==="oreja")) ||
     (diametro>40 && original.acabado==="nariz")){
    if(diametro>160 && original.acabado==="pelo" && !original.unionSien)
      pieza=refinarContorno(pieza,true);
    if(diametro>255 && (original.unionSien || original.acabado==="rostro"))
      pieza=refinarContorno(pieza,true);
    pieza=subdividirPerfil(pieza);
    if(diametro>190) pieza=subdividirPerfil(pieza);
  }
  // No volver a interpolar las articulaciones ni el mapa de las uñas.
  if ((original.yema && diametro>54) || (original.unionMuneca && diametro>185)) {
    pieza=refinarContorno(pieza,true);
  }
  if (original.unionMuneca && diametro>240) pieza=refinarContorno(pieza,true);
  if (original.unionMuneca==="inicio" && diametro>106) pieza=relieveDorso(pieza,piezas);
  if (original.yema && !original.pulgar && palmas.length) {
    const raiz=centroAro(original,0);
    const distancia=(p:Pieza)=>Math.hypot(...restar(raiz,centroAro(p,4)));
    pieza=unirNudillo(pieza,palmas.reduce((a,b)=>distancia(a)<distancia(b)?a:b));
  }
  if (original.unionMuneca==="inicio" && pulgares.length) {
    const centro=centroAro(original,2);
    const distancia=(p:Pieza)=>Math.hypot(...restar(centro,centroAro(p,0)));
    const pulgar=pulgares.reduce((a,b)=>distancia(a)<distancia(b)?a:b);
    pieza=relieveTenar(pieza,pulgar);
  }
  if(original.yema && diametro>86) pieza=refinarContorno(pieza,true);
  if((original.yema && diametro>38) || (original.unionMuneca && diametro>153))
    pieza=subdividirPerfil(pieza);
  // Mantener el brillo estrecho sobre los tubos aun en primeros planos.
  if (original.pulido && diametro>48 && pieza.anilloSuave!<64) {
    pieza = refinarContorno(pieza);
    if (diametro>140 && pieza.anilloSuave!<80) pieza = refinarContorno(pieza);
  }
  // Limitar la flecha del arco a 0,16 píxeles en los contornos metálicos.
  while (original.pulido && pieza.anilloSuave!<128 &&
         diametro*(1-Math.cos(Math.PI/pieza.anilloSuave!))>.32)
    pieza=refinarContorno(pieza,true);
  if (original.torneado && !original.bordePabellon && diametro>45)
    pieza=subdividirPerfil(pieza);
  if (original.tuboRecto) pieza=detallarTubo(pieza,diametro);
  if (original.tuboCurvo && diametro>24) {
    pieza=suavizarPerfilMetal(pieza);
    if(diametro>52) pieza=suavizarPerfilMetal(pieza);
  }
  if (original.bordePabellon && diametro>95) {
    pieza=suavizarPerfilMetal(pieza);
    if (diametro>170) pieza=suavizarPerfilMetal(pieza);
  }
  if(pieza.melena && diametro>64){
    const ancho=pieza.anilloSuave!;
    const alto=pieza.vertices.length/ancho-1;
    // Puntas de largos distintos, con la raíz fija al cráneo.
    const radio=.5*Math.hypot(...restar(pieza.vertices[0],pieza.vertices[ancho/2]));
    pieza={...pieza,vertices:pieza.vertices.map(([x,y,z],i):Vector=>{
      const t=Math.floor(i/ancho)/alto, a=2*Math.PI*(i%ancho)/ancho;
      const mecha=.5+.26*Math.sin(12*a+.43*t)+.16*Math.cos(21*a)+.08*Math.sin(33*a);
      return [x,y,z-radio*(.155+.185*mecha)*(1-t)**4];
    })};
  }
  return pieza;
}

/** Aro metálico con el centro abierto, para que asome el parche. */
export function abrirAro(pieza:Pieza):Pieza {
  // El aro metálico queda entre el casco y el parche. Dividir su tapa
  // evita que la profundidad del centro oculte el borde delantero.
  const n = pieza.ladosCilindro!;
  const exterior = pieza.vertices.slice(n,2*n);
  const centro = escalar(exterior.reduce(sumar),1/n);
  const interior = exterior.map((v,i)=>{
    const t = i*2*Math.PI/n;
    const radio = pieza.radioInterior ?? (.869 + .041*Math.sin(t)**2);
    return sumar(centro,escalar(restar(v,centro),radio));
  });
  const caras = pieza.caras.slice(2);
  for (let i=0;i<n;i++) {
    const j=(i+1)%n;
    caras.push([n+i,n+j,2*n+j,2*n+i]);
  }
  return {...pieza,vertices:[...pieza.vertices,...interior],caras};
}

/** Pigmento propio de la superficie, sin la luz. Queda fijo en la malla al rotar el modelo. */
export function tonoBase(p:Pieza,color:number[],angulo:number,fila:number,filas:number,cintura?:number[]|false|""): {base:number[];brilloPiel:number}|undefined {
  let base=color, brilloPiel=0;
  if (p.acabado === "rostro" || p.acabado === "oreja") {
    // Rubor difuso sobre el relieve, fijo en la malla al rotar el modelo.
    const rubor = p.acabado === "oreja" ? .60 :
      Math.exp(-(((fila-9)/1.5)**2+((Math.abs(Math.cos(angulo))-.56)/.25)**2))*Math.max(0,-Math.sin(angulo));
    const u=Math.abs(Math.cos(angulo));
    // Los anillos 5, 7, 9 y 11 corresponden a mentón, boca, nariz y ojos.
    // Modelar la luz indirecta en los huecos sin pintar marcas en las sienes.
    const zona=(z:number,dz:number,x:number,dx:number)=>Math.exp(-(((fila-z)/dz)**2+((u-x)/dx)**2));
    const frente=Math.max(0,-Math.sin(angulo));
    const sombra=p.acabado==="rostro" ? .5*frente*(
      .27*zona(11.71,.86,.37,.26)+.12*zona(10.97,.37,.36,.21)+
      .32*zona(8.54,.42,.035,.19)+.10*zona(7.98,.58,0,.045)+
      .16*zona(6.44,.34,.035,.24)+.14*zona(7.15,.32,.31,.075)+
      .115*zona(7.88,.97,.284-.093*(fila-7.9),.057)+
      .12*zona(8.22,1.25,.80,.18)-.085*zona(10.05,.81,.59,.22)-
      .09*zona(5.75,.69,.035,.28)-.06*zona(12.27,.4,.39,.32)+
      (p.unionSien ? .29*zona(16,2,.42,.81) : 0)) : 0;
    const cuello=p.acabado==="rostro" ? .32*zona(3.5,1.48,.46,.72) : 0;
    const concha=p.acabado==="oreja" ? .55*zona(8,.94,.61,.41)*Math.max(0,-Math.cos(angulo))
      +.15*zona(4.9,.9,.24,.63)-.08*zona(2,1,.5,.54) : 0;
    base = [color[0]*1.065+9*rubor,color[1]*.99-6*rubor,color[2]*.98-4*rubor]
      .map((c,k)=>c*(1-cuello-(sombra+concha)*(.85+.14*k)));
  } else if (p.acabado === "nariz") {
    // Las narinas se sombrean sobre la cara inferior de cada aleta,
    // de modo que la punta las oculte cuando se mira desde arriba.
    const frente=Math.max(0,-Math.sin(angulo));
    const fosa=Math.exp(-(((fila-1.85)/.74)**2+((Math.abs(Math.cos(angulo))-.53)/.20)**2))*frente;
    const punta=Math.exp(-(((fila-4.6)/1.85)**2))*frente**5;
    base=[color[0]+6*punta,color[1]-4*punta,color[2]-3*punta].map(c=>c*(1-.5*fosa));
    brilloPiel=.026*punta;
  } else if (p.acabado === "tela" && filas>6) {
    const t=fila/(filas-1);
    const lado=Math.cos(angulo);
    const tension=Math.sin(angulo*4+t*7)+.45*Math.sin(angulo*7-t*11);
    const pliegue=p.prenda==="camisa" ? .063*tension*(.25+.75*lado**2)
      -.21*Math.exp(-(((t-.82)/.14)**2))*lado**8-.18*Math.exp(-(((t-.97)/.055)**2))
      : .047*tension+.072*Math.sin(angulo*3+31*t)*Math.sin(Math.PI*t)**2;
    base=(cintura && fila<=3 ? cintura : color).map(c=>c*(.94+pliegue));
  } else if(p.canaLabrada){
    const veta=.036*Math.sin(7*angulo+.23*Math.sin(fila*.2))+.04*Math.cos(17*angulo+.035*fila);
    base=[color[0]*(.92+veta),color[1]*(.8+veta),color[2]*(.68+veta)];
  } else if (p.acabado === "pelo") {
    const onda=p.texturaCabello==="rapado" ? 0 : p.melena ?
      .19*Math.cos(angulo*12+.45*fila)+.14*Math.sin(angulo*17-.24*fila)+.09*Math.cos(angulo*28+.76*fila)
      : .17*Math.cos(angulo*9+.72*fila)+.1*Math.sin(angulo*5-.23*fila);
    base = color.map(c=>c*(.59+.28*Math.min(1,fila/2)+onda));
    brilloPiel=.055*Math.exp(-(((fila-2.8-.64*Math.sin(angulo*3))/1.25)**2));
  }
  else return;
  return {base,brilloPiel};
}
