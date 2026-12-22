import type { Pieza } from "./stage-plot-equipo.ts";
import { centroide } from "./stage-plot-cruces.ts";
import { escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

// Estimaciones para la escena de pie. Las masas de las piezas no dependen
// del número de vértices del acabado ni de la estatura del intérprete.
export interface Carga {
  kg:number;
  centro:Vector;
  apoyoBajos?:Vector;
  alturaCaja?:number;
  par?:number;
  paso?:{giro?:{a:number;v:number};musico:number;instrumento:number;aceleracion:number;ax:number;az:number;azCuerpo?:number};
}

export function cargaInstrumento(tipo:string,piezas:Pieza[],paso?:Carga["paso"]):Carga|undefined{
  const acordeon=tipo==="acordeon";
  const caja=piezas.find(p=>acordeon ? p.superficie==="agudos" : p.anclajesCorrea);
  const medio=piezas.find(p=>acordeon ? p.fuelle : p.respaldo==="dorso del mástil");
  const extremo=piezas.find(p=>acordeon ? p.superficie==="bajos" : p.clavijero);
  if(!caja || !medio || !extremo) return;
  const kg=paso?.instrumento ?? (acordeon ? 4.6 : tipo==="bajo" ? 4.1 : 3.5);
  const pesos=acordeon ? [.46,.18,.36] : tipo==="bajo" ? [.74,.20,.06] : [.77,.18,.05];
  const centros=acordeon ? [caja,medio,extremo].map(p=>centroide(p.vertices))
    : [centroide(caja.vertices),centroide(medio.vertices.slice(0,8)),centroide(extremo.vertices.slice(0,8))];
  const centro=centros.map((v,i)=>escalar(v,pesos[i])).reduce(sumar);
  let par=0;
  const puente=paso?.giro && piezas.find(p=>p.herraje==="puente" || p.herraje==="puenteBajo");
  if(puente && paso?.giro){
    const {a,v}=paso.giro;
    const [x,,z]=restar(centro,centroide(puente.vertices));
    // Aceleración tangencial y centrípeta alrededor del puente.
    paso={...paso,ax:paso.ax-a*z-v*v*x,az:paso.az+a*x-v*v*z};
    par=a*kg*centros.reduce((s,p,i)=>s+pesos[i]*((p[0]-centro[0])**2+(p[2]-centro[2])**2),0);
  }
  return {kg,paso,par,alturaCaja:centros[0][2],centro,
    apoyoBajos:acordeon ? centros[2] : undefined};
}

export function cargaVertical(c:Carga){
  return c.kg*(9.81+(c.paso?.az??0));
}

export interface Traccion {
  inicio:number;
  fin:number;
  vertical:number;
  momento:number;
}

// Equilibrio frontal. Una correa continua puede tener distinta tensión a
// cada lado del hombro. En el acordeón se supone igual tensión en cada
// extremo de una misma tira y se reparte el peso entre los dos hombros.
export function traccion(carga:Carga,ruta:Vector[],fraccion?:number):Traccion{
  const a=ruta[0],b=ruta.at(-1)!;
  const u=unidad(restar(ruta[1],a)),v=unidad(restar(ruta.at(-2)!,b));
  // En las cuerdas, solo el empuje inercial adicional actúa a la altura
  // de la caja. El mástil eleva el centro de masa sobre ese apoyo.
  const apoyo=fraccion===undefined && carga.paso ? carga.alturaCaja??carga.centro[2] : carga.centro[2];
  const giro=(apoyo-carga.centro[2])*carga.kg*(carga.paso?.ax??0)+(carga.par??0);
  const brazo=(p:Vector,d:Vector)=>(p[0]-carga.centro[0])*d[2]-(p[2]-carga.centro[2])*d[0];
  const ma=brazo(a,u),mb=brazo(b,v);
  const vertical=cargaVertical(carga)*(fraccion??1);
  let inicio:number,fin:number;
  const det=u[2]*mb-v[2]*ma;
  const primero=vertical*mb-v[2]*giro, ultimo=u[2]*giro-vertical*ma;
  if(fraccion===undefined && Math.abs(det)>1e-6 && primero/det>=0 && ultimo/det>=0){
    inicio=primero/det;
    fin=ultimo/det;
  }else{
    // Si equilibrar el giro exigiría que la cinta empujara, el cuerpo y
    // la mano deberán compensar el momento restante.
    inicio=fin=u[2]+v[2]>.001 ? vertical/(u[2]+v[2]) : 0;
  }
  return {inicio,fin,vertical:inicio*u[2]+fin*v[2],momento:ma*inicio+mb*fin-giro};
}

// El soporte de la mano en la caja de bajos completa el equilibrio de
// momentos. Al tomar parte del peso descarga ambas cintas en proporción.
export function fraccionCorreas(carga:Carga,tiras:Traccion[]){
  if(!carga.apoyoBajos) return 1;
  const brazo=carga.apoyoBajos[0]-carga.centro[0];
  const momento=tiras.reduce((s,t)=>s+t.momento,0);
  const total=cargaVertical(carga)*brazo;
  return momento<0 && total>0 ? total/(total-momento) : 1;
}

// Margen firmado de la proyección respecto al polígono de ambas suelas.
function margenApoyo(puntos:Vector[],centro:Vector){
  const giro=(a:Vector,b:Vector,c:Vector)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const cadena=(lista:Vector[])=>{
    const borde:Vector[]=[];
    for(const v of lista){
      while(borde.length>1 && giro(borde.at(-2)!,borde.at(-1)!,v)<=0) borde.pop();
      borde.push(v);
    }
    return borde.slice(0,-1);
  };
  puntos.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const borde=[...cadena(puntos),...cadena(puntos.reverse())];
  return Math.min(...borde.map((a,i)=>{
    const b=borde[(i+1)%borde.length];
    return giro(a,b,centro)/Math.hypot(b[0]-a[0],b[1]-a[1]);
  }));
}

export function referenciasApoyo(figura:Pieza[]){
  const camisa=figura.find(p=>p.prenda==="camisa");
  const pies=figura.filter(p=>p.anilloSuave && p.vertices.slice(0,p.anilloSuave).every(v=>Math.abs(v[2])<1e-7));
  if(!camisa || pies.length!==2) return;
  const suelas=pies.map(p=>p.vertices.slice(0,p.anilloSuave));
  const [derecha,izquierda]=suelas.map(centroide).sort((a,b)=>a[0]-b[0]);
  // Aproximación del centro corporal en la cintura, antes de sumar el instrumento.
  const cintura=centroide(camisa.vertices.slice(0,camisa.anilloSuave));
  const ancho=izquierda[0]-derecha[0];
  if(ancho<1e-6) return;
  return {suelas,derecha,izquierda,cintura,ancho,centrado:(derecha[0]+izquierda[0])/2-cintura[0]};
}

export function equilibrio(carga:Carga,figura:Pieza[],masaMusico=carga.paso?.musico??70){
  const apoyos=referenciasApoyo(figura);
  if(!apoyos) return;
  const {suelas,derecha,izquierda,cintura,ancho}=apoyos;
  const centro=escalar(sumar(escalar(cintura,masaMusico),escalar(carga.centro,carga.kg)),1/(masaMusico+carga.kg));
  // Centro de presión para dos masas puntuales, sin giro del tronco.
  // En los cambios de sentido la reacción del suelo se adelanta al centro.
  const paso=carga.paso;
  const cuerpo=masaMusico*(9.81+(paso?.azCuerpo??0)), peso=cargaVertical(carga);
  const suelo:Vector=paso ? [
    (cuerpo*cintura[0]+peso*carga.centro[0]-masaMusico*cintura[2]*paso.aceleracion
      -carga.kg*carga.centro[2]*paso.ax+(carga.par??0))/(cuerpo+peso),
    (cuerpo*cintura[1]+peso*carga.centro[1])/(cuerpo+peso),0
  ] : [centro[0],centro[1],0];
  // Misma geometría en los tres cálculos. Primero se aísla la postura,
  // luego se suma la masa del instrumento y por último la aceleración.
  const derechaPostura=(izquierda[0]-cintura[0])/ancho;
  const derechaEstatica=(izquierda[0]-centro[0])/ancho;
  const pieIzquierdo=(suelo[0]-derecha[0])/ancho;
  const ejeY=derecha[1]+pieIzquierdo*(izquierda[1]-derecha[1]);
  return {centro,suelo,masaMusico,pieIzquierdo,derechaPostura,derechaEstatica,reaccion:cuerpo+peso,desfase:centro[1]-ejeY,margen:margenApoyo(suelas.flat(),suelo)};
}

/** Recentrar el apoyo si la proyección cae muy cerca de los talones.
 * Trasladar el calzado entero y repartir el ajuste hasta la pelvis. */
export function equilibrarApoyo(carga:Carga,figura:Pieza[],escala:number){
  const estado=equilibrio(carga,figura);
  if(!estado) return;
  const mover=Math.min(.035*escala,Math.max(0,estado.desfase-.057*escala));
  if(!mover) return;
  for(const p of figura){
    if(p.prenda==="camisa") break;
    const zapato=p.vertices[0][2]===0;
    for(const v of p.vertices){
      const t=zapato ? 1 : Math.min(1,Math.max(0,(.92-v[2]/escala)/(.92-.083)));
      v[1]+=mover*t;
    }
  }
}
