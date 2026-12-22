import { gestoAudio, type InstanteAudio } from "./banco3d-audio.ts";
import { referenciasApoyo } from "./stage-plot-equilibrio.ts";
import { posturaEscena } from "./stage-plot-postura.ts";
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
export type Ajustes=Partial<Record<TipoDinamico,Partial<Medidas>&{oslo?:boolean;estudio?:boolean;klugarova?:boolean;aveiro?:boolean;centrar?:boolean;expresivo?:boolean;sincronizar?:boolean;flexionarPatron?:boolean;adaptarFlexion?:boolean;patron?:string}>>;

// Hipótesis para un patrón fijo. A 100 BPM se conserva la amplitud original.
// La suma de los cuadrados del recorrido y la velocidad vertical, ambos
// relativos a 100 BPM, permanece constante. No es un ajuste a datos clínicos.
export function escalaFlexion(bpm:number){
  const razon=Math.max(60,Math.min(140,bpm))/100;
  return Math.sqrt(2/(1+razon*razon));
}
// Aparicio, Lã y Silva (2016), DOI 10.21091/mppa.2016.4034.
// Solo se varía la masa del instrumento. El estudio midió postura estática.
export const masaAveiro=9.8;
// Klugarová et al. (2015), tabla 1, caso 4. El eje frontal del modelo
// parte de 23,8°. La ficha no incluye trayectorias de pelvis ni fuerzas.
export const bajoDePie={instrumento:4.2,giro:(30-23.8)*Math.PI/180};
// Jensenius, Godøy y Voldsund, doi:10.5281/zenodo.21360544.
// Pendiente ajustada con los primeros 720 cuadros, en grados por mm.
export const oslo={recorrido:6.296,pendiente:-.20705008};
export const limitesMedidas:Record<keyof Medidas,[number,number]>={
  musico:[25,180],instrumento:[1,16],cadera:[0,60],caja:[0,16],fuelle:[0,110]
};
export const patronesBajo=["1","2","3","4","13","24"] as const;
const aperturas=new WeakMap<Ensayo,number>();
function maximaApertura(e:Ensayo){
  const previa=aperturas.get(e);
  if(previa!==undefined) return previa;
  let pico=0,amplitud=0;
  for(let i=0;i<512;i++){
    const x=trayectoria(e,"fuelle_mm",i/512)!.x;
    if(x>amplitud){ pico=i/512; amplitud=x; }
  }
  const fase=amplitud>1e-7 ? pico : -1;
  aperturas.set(e,fase);
  return fase;
}

// Una envolvente por acento. Se cambia la intensidad donde posición,
// velocidad y aceleración son cero, aunque el gesto cruce de compás.
function acentuar(t:number,centro:number,omega:number,acordeon:boolean,doble:boolean,variar:boolean){
  const frecuencia=doble?2:1;
  const indice=Math.floor((t-centro)*frecuencia+.5);
  const ciclo=Math.floor(indice/frecuencia);
  const serie=acordeon ? [1,.94,.98,.92] : [.95,1,.92,.98];
  const ganancia=variar ? serie[(ciclo%4+4)%4] : 1;
  // Dos gestos por compás cuadruplican la aceleración a igual recorrido.
  const escala=ganancia*(doble ? (indice%2===0 ? .36 : .26) : 1);
  const a=2*Math.PI*((t-centro)*frecuencia-indice);
  return {x:escala*Math.cos(a/2)**4,
    a:-escala*(omega*frecuencia)**2*(Math.cos(a)+Math.cos(2*a))/2};
}

export function enMovimiento(plano:Plano,fase:number,bpm:number,ajustes:Ajustes={},ensayos:Partial<Record<TipoDinamico,Ensayo>>={},ciclo=0,audio?:InstanteAudio):Plano{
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
    const caso4=tipo==="bajo" && ajuste?.klugarova;
    const acordeon=tipo==="acordeon";
    const musico=valor("musico");
    const instrumento=acordeon && ajuste?.aveiro ? masaAveiro
      : caso4 && ajuste.instrumento===undefined ? bajoDePie.instrumento : valor("instrumento");
    const estudio=!!ajuste?.estudio && tipo!=="guitarra";
    const ensayo=ensayos[tipo]?.soloReferencia ? undefined : ensayos[tipo];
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
    let base=(acordeon ? -1 : 1)*recorridoX/2*Math.sin(angulo);
    let aBase=-omega*omega*base;
    let descenso=0,azCuerpo=0,flexionX=0;
    if(gesto){
      const sincronizar=!!ajuste.sincronizar;
      const patron=patronesBajo.find(p=>p===ajuste.patron)??"3";
      const pico=acordeon ? (bajos && ensayo ? maximaApertura(ensayo) : apertura>0 ? .25 : -1)
        : (Number(patron[0])-1)/4;
      const doble=sincronizar && !acordeon && patron.length===2;
      // Con ensayo se repite la misma intensidad para contrastar sus fuerzas.
      const ataques=sincronizar && audio && !ensayo ? audio.pista[tipo] : undefined;
      const pulso=ataques && audio ? gestoAudio(ataques,audio.segundos) : acentuar(ciclo+fase,sincronizar ? pico : .5,omega,acordeon,doble,sincronizar && !ensayo);
      const amplitud=!ataques && sincronizar && pico<0 ? 0 : recorridoX;
      base=-amplitud*pulso.x;
      aBase=-amplitud*pulso.a;
      // El patrón opcional usa la misma escala ilustrativa que el audio.
      // Un CSV que dirige la postura conserva su trayectoria original.
      if(ataques || (ajuste.flexionarPatron && !ensayo && amplitud>0)){
        // Los ataques de audio ya tienen su propia escala temporal en segundos.
        const escala=!ataques && ajuste.adaptarFlexion ? escalaFlexion(bpm) : 1;
        const flexion=Math.min(recorridoX/2,.012*s)*escala;
        descenso=flexion*pulso.x;
        flexionX=base;
        azCuerpo=-flexion*pulso.a;
      }
    }
    const lateral=cadera?.x??(base-factor*fuelle);
    const vertical=ensayo && trayectoria(ensayo,"cadera_z_mm",fase);
    if(vertical){
      descenso=Math.max(0,(ensayo?.cima??0)-vertical.x);
      azCuerpo=vertical.a;
      flexionX=cadera?.x??0;
    }
    const perfil=tipo==="guitarra" && ajuste?.oslo;
    const recorrido=perfil && ajuste.caja===undefined ? oslo.recorrido : valor("caja",s);
    // Ambos marcadores del CSV se miden desde el suelo. El montaje se
    // traslada con la pelvis al final, así que aquí solo va la diferencia.
    const altura=caja ? caja.x-(vertical?.x??0) : recorrido/2000*Math.sin(2*angulo);
    const az=caja ? caja.a-azCuerpo : -4*omega*omega*altura;
    const mastil=ensayo && trayectoria(ensayo,"mastil_deg",fase);
    const pendiente=perfil ? oslo.pendiente*1000*Math.PI/180 : 0;
    const giro=mastil??{x:altura*pendiente,a:az*pendiente,
      v:(caja?.v??(recorrido/1000*omega*Math.cos(2*angulo)))*pendiente};
    const aceleracion=cadera?.a??(aBase-factor*af);
    // El eje frontal puente–clavijero pasa de 23,8° a unos 35° (fig. 4a,
    // Applied Sciences 16, 5224). La variación del CSV se suma a la base.
    if(caso4) giro.x+=bajoDePie.giro;
    else if(estudio && tipo==="bajo") giro.x+=11*Math.PI/180;
    return {...e,[muestra]:{centrar,musico,instrumento,lateral,fuelle:fuelle+alcance,altura:altura+(alcance ? .030*s : 0),s,aceleracion,
      // 36 % en bajos y 18 % en el fuelle cuyo centro avanza la mitad.
      ax:aceleracion+.45*af,az:az+azCuerpo,azCuerpo,descenso,flexionX,tipo,estudio,giro}};
  });
  return {...plano,elementos};
}

type Movimiento={tipo:TipoDinamico;estudio:boolean;centrar:boolean;giro:{x:number;v:number;a:number};musico:number;instrumento:number;lateral:number;fuelle:number;altura:number;s:number;aceleracion:number;ax:number;az:number;azCuerpo:number;descenso:number;flexionX:number};
export function movimiento(e:Elemento & {[muestra]?:Movimiento}){ return e[muestra]; }

// Tras resolver brazos y cintas, llevar el conjunto al lado de apoyo.
// La flexión se reparte entre tobillos y pelvis, sin deslizar las suelas.
export function balancear(m:Movimiento,piezas:Pieza[],cuerpo:Pieza[],referencias:Vector[]){
  // La corrección es constante durante el ciclo. Las suelas permanecen
  // quietas y el balanceo medido conserva amplitud y aceleración.
  const ajuste=m.centrar ? (referenciasApoyo(cuerpo)?.centrado??0) : 0;
  const vistos=new Set<Vector>();
  const piernas=new Set(cuerpo.slice(0,cuerpo.findIndex(p=>p.prenda==="camisa")));
  // Medved et al., tabla 1. Alturas de referencia, no longitudes óseas.
  // Se calibra la palanca virtual sin alargar la malla ni subir la caja.
  const medved=m.estudio && m.tipo==="acordeon";
  const cadera=(medved ? 1.10*1.75/1.88 : .92)*m.s;
  const rodilla=(medved ? .56*1.75/1.88 : .50)*m.s;
  const tibia=rodilla-.083*m.s,muslo=cadera-rodilla;
  const postura=posturaEscena(m.tipo);
  const avance=(lado:number)=>{
    if(!(m.descenso || m.flexionX) || !postura.apoyo) return [0,0];
    const i=Math.sign(postura.cadera)===lado ? 0 : 1;
    const inicial=postura.apoyo.rodillas[i]*m.s;
    const angulo=lado*postura.apoyo.pies[i]*Math.PI/180;
    // Al acercar la pelvis al pie derecho se acorta esa diagonal y se
    // alarga la contraria. Resolver el triángulo por cada lado.
    const alto=tibia+muslo;
    const ancho=lado*(.137+postura.separacion-.081)*m.s;
    const desplazamiento=m.centrar ? m.flexionX : 0;
    const cambio=(alto-m.descenso)**2-alto**2+(ancho-desplazamiento)**2-ancho**2;
    const diagonal=Math.sqrt(alto**2+cambio);
    const proyeccion=(diagonal**2+tibia**2-muslo**2)/(2*diagonal);
    const extra=Math.sqrt(Math.max(0,inicial**2+tibia**2-proyeccion**2))-inicial;
    return [extra*Math.sin(angulo),-extra*Math.cos(angulo)];
  };
  const derecha=avance(-1),izquierda=avance(1);
  const falda=[(derecha[0]+izquierda[0])/2,(derecha[1]+izquierda[1])/2];
  const mover=(v:Vector,rodilla?:number[])=>{
    if(vistos.has(v)) return;
    vistos.add(v);
    const z=v[2]/m.s;
    const t=rodilla ? Math.max(0,Math.min(1,(z-.105)/.69)) : 1;
    if(rodilla && (m.descenso || m.flexionX)){
      const u=Math.max(0,Math.min(1,(z-.105)/(.92-.105)));
      const arco=16*u*u*(1-u)*(1-u);
      v[0]+=rodilla[0]*arco;
      v[1]+=rodilla[1]*arco;
      v[2]-=m.descenso*u;
    }else v[2]-=m.descenso;
    v[0]+=(m.lateral+ajuste)*t;
  };
  for(const p of piezas){
    // La falda cubre ambas piernas. Su borde sigue el avance medio.
    const rodilla=!piernas.has(p) ? undefined : p.vertices[0][2]>.25*m.s ? falda
      : p.vertices[0][0]<0 ? derecha : izquierda;
    for(const v of p.vertices) mover(v,rodilla);
  }
  referencias.forEach(v=>mover(v));
}
