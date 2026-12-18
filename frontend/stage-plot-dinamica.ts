import { referenciasApoyo } from "./stage-plot-equilibrio.ts";
import { trayectoria, type Ensayo } from "./banco3d-ensayo.ts";
import { estaturaInicial, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import type { Vector } from "./stage-plot-espacio.ts";

// Ciclo ilustrativo de cuatro pulsos. La fase solo existe en la copia de
// previsualización, nunca en el plano guardado ni en su caché de geometría.
const muestra=Symbol("movimiento");
// Masas corporales publicadas por Medved et al. (un caso), PLOS ONE
// 0262207 (25 guitarristas) y Applied Sciences 16, 5224, tabla 1 (15 bajistas).
// Los recorridos son estimaciones de extremo a extremo en mm para 1,75 m.
export const referencias={
  acordeon:{musico:95,instrumento:4.6,cadera:18,caja:4,fuelle:88},
  guitarra:{musico:73.8,instrumento:3.5,cadera:30,caja:8,fuelle:0},
  bajo:{musico:76,instrumento:4.5,cadera:24,caja:6,fuelle:0},
};
export type TipoDinamico=keyof typeof referencias;
export type Medidas=typeof referencias[TipoDinamico];
export type Ajustes=Partial<Record<TipoDinamico,Partial<Medidas>&{oslo?:boolean;estudio?:boolean;centrar?:boolean;expresivo?:boolean}>>;
// Jensenius, Godøy y Voldsund, doi:10.5281/zenodo.21360544.
// Pendiente ajustada con los primeros 720 cuadros, en grados por mm.
export const oslo={recorrido:6.296,pendiente:-.20705008};
export const limitesMedidas:Record<keyof Medidas,[number,number]>={
  musico:[25,180],instrumento:[1,16],cadera:[0,60],caja:[0,16],fuelle:[0,110]
};
export function enMovimiento(plano:Plano,fase:number,bpm:number,ajustes:Ajustes={},ensayos:Partial<Record<TipoDinamico,Ensayo>>={}):Plano{
  const elementos=plano.elementos.map(e=>{
    if(!["acordeon","guitarra","bajo"].includes(e.tipo) || e.musico?.postura==="sentado") return e;
    const s=(e.musico?.estatura??estaturaInicial)/estaturaInicial;
    const tipo=e.tipo as TipoDinamico;
    const ref=referencias[tipo],ajuste=ajustes[tipo];
    // Una medida tomada en el intérprete ya incluye su talla.
    const valor=(k:keyof Medidas,escala=1)=>{
      const v=ajuste?.[k], [min,max]=limitesMedidas[k];
      return v!==undefined && Number.isFinite(v) ? Math.max(min,Math.min(max,v)) : ref[k]*escala;
    };
    const musico=valor("musico"), instrumento=valor("instrumento");
    const acordeon=tipo==="acordeon";
    const estudio=!!ajuste?.estudio && tipo!=="guitarra";
    const ensayo=ensayos[tipo];
    const cadera=ensayo && trayectoria(ensayo,"cadera_mm",fase);
    const caja=ensayo && trayectoria(ensayo,"caja_mm",fase);
    const bajos=ensayo && trayectoria(ensayo,"fuelle_mm",fase);
    const angulo=2*Math.PI*fase, omega=2*Math.PI*(ensayo?.bpm??bpm)/240;
    // La cadera contrapesa la salida de los bajos. Las cuerdas siguen el
    // pulso con una oscilación menor en el bajo, de mayor inercia.
    // Desplazamiento medio ilustrativo. Medved et al. (fig. 4) publican
    // intervalos de flexión, no una trayectoria del fuelle en milímetros.
    const alcance=estudio && acordeon ? .075*s : 0;
    const apertura=valor("fuelle",Math.min(s,1))/2000;
    const fuelle=bajos?.x??(acordeon ? apertura*Math.sin(angulo) : 0);
    const af=bajos?.a??-omega*omega*fuelle;
    // Si no hay medición de cadera, compensar el desplazamiento relativo
    // de los bajos para que abrir el fuelle no arrastre el centro conjunto.
    const factor=Number.isFinite(ajuste?.cadera) || cadera ? 0 : .45*instrumento/(musico+instrumento);
    const centrar=!!ajuste?.centrar && tipo!=="guitarra";
    const gesto=centrar && ajuste?.expresivo && !cadera;
    const recorridoX=valor("cadera",s)/1000;
    // Derecha local negativa. sin⁴(ángulo/2) arranca y termina con
    // velocidad y aceleración nulas. El recorrido completo llega al pulso 3.
    const base=gesto ? -recorridoX*Math.sin(angulo/2)**4
      : (acordeon ? -1 : 1)*recorridoX/2*Math.sin(angulo);
    const aBase=gesto ? recorridoX*omega**2*(Math.cos(2*angulo)-Math.cos(angulo))/2
      : -(omega**2)*base;
    const lateral=cadera?.x??(base-factor*fuelle);
    const perfil=tipo==="guitarra" && ajuste?.oslo;
    const recorrido=perfil && ajuste.caja===undefined ? oslo.recorrido : valor("caja",s);
    const altura=caja?.x??(recorrido/2000*Math.sin(2*angulo));
    const az=caja?.a??(-4*omega*omega*altura);
    const mastil=ensayo && trayectoria(ensayo,"mastil_deg",fase);
    const pendiente=perfil ? oslo.pendiente*1000*Math.PI/180 : 0;
    const giro=mastil??{x:altura*pendiente,a:az*pendiente,
      v:(caja?.v??(recorrido/1000*omega*Math.cos(2*angulo)))*pendiente};
    const aceleracion=cadera?.a??(aBase-factor*af);
    // El eje frontal puente–clavijero pasa de 23,8° a unos 35° (fig. 4a,
    // Applied Sciences 16, 5224). La variación del CSV se suma a la base.
    if(estudio && tipo==="bajo") giro.x+=11*Math.PI/180;
    return {...e,[muestra]:{centrar,musico,instrumento,lateral,fuelle:fuelle+alcance,altura:altura+(alcance ? .030*s : 0),s,aceleracion,
      // 36 % en bajos y 18 % en el fuelle cuyo centro avanza la mitad.
      ax:aceleracion+.45*af,az,giro}};
  });
  return {...plano,elementos};
}

type Movimiento={centrar:boolean;giro:{x:number;v:number;a:number};musico:number;instrumento:number;lateral:number;fuelle:number;altura:number;s:number;aceleracion:number;ax:number;az:number};
export function movimiento(e:Elemento & {[muestra]?:Movimiento}){ return e[muestra]; }

// Tras resolver brazos y cintas, llevar el conjunto al lado de apoyo.
// La flexión se reparte entre tobillos y pelvis, sin deslizar las suelas.
export function balancear(m:Movimiento,piezas:Pieza[],cuerpo:Pieza[],referencias:Vector[]){
  // La corrección es constante durante el ciclo. Las suelas permanecen
  // quietas y el balanceo medido conserva amplitud y aceleración.
  const ajuste=m.centrar ? (referenciasApoyo(cuerpo)?.centrado??0) : 0;
  const vistos=new Set<Vector>();
  const piernas=new Set(cuerpo.slice(0,cuerpo.findIndex(p=>p.prenda==="camisa")));
  const mover=(v:Vector,flexion=false)=>{
    if(vistos.has(v)) return;
    vistos.add(v);
    const t=flexion ? Math.max(0,Math.min(1,(v[2]/m.s-.105)/.69)) : 1;
    v[0]+=(m.lateral+ajuste)*t;
  };
  for(const p of piezas) for(const v of p.vertices) mover(v,piernas.has(p));
  referencias.forEach(v=>mover(v));
}
