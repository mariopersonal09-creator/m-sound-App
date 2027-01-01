import type { Tipo } from "./stage-plot-modelo.ts";
import type { Vector } from "./stage-plot-espacio.ts";

// Coordenadas locales de la figura de 1,75 m. Los desplazamientos se escalan
// junto con el cuerpo. El signo de cadera identifica la pierna de apoyo.
export interface PosturaEscena {
  cadera:number;
  separacion:number;
  paso:number;
  pecho:number;
  avance:number;
  hombros:number;
  giro:number;
  mirada:number;
  descenso:number;
  ladeo:number;
  /** Avance de los hombros izquierdo y derecho sobre el pecho, en metros. */
  alcanceHombros?:[number,number];
  /** Giro de pelvis y de cada pie en grados. Avance de rodilla en metros.
   * En cada par va primero la pierna de carga y después la libre. */
  apoyo?:{ pelvis:number; pies:[number,number]; rodillas:[number,number] };
  bocaFija?:boolean;
  complexion?:number;
}

export function posturaEscena(tipo:Tipo,sentado=false, ajuste?: import("./stage-plot-modelo.ts").Interpretacion):PosturaEscena {
  const pose = posturaBase(tipo,sentado);
  if (ajuste?.avance) pose.avance += ajuste.avance / 100;
  if (ajuste?.complexion) pose.complexion = ajuste.complexion;
  return pose;
}

/** Modifica el contorno del tronco en reposo. Se desvanece hacia cintura,
 * cuello y brazos para mantener los puntos de articulación. */
export function volumenTorso(x: number, z: number, porcentaje: number) {
  const peso = Math.min(1, (z - .84) / .18, (1.49 - z) / .20, (.25 - Math.abs(x)) / .08);
  return Math.max(0, peso) * porcentaje / 100;
}

function posturaBase(tipo:Tipo,sentado=false):PosturaEscena {
  if(tipo==="violonchelo") return {cadera:0,separacion:0,paso:0,pecho:.004,avance:.040,hombros:0,giro:-4,mirada:-14,descenso:14,ladeo:-7};
  if(tipo==="guitarraClasica") return {cadera:0,separacion:0,paso:0,pecho:.006,avance:.070,hombros:2,giro:5,mirada:24,descenso:20,ladeo:3};
  if((tipo==="teclado" || tipo==="pianoCola") && sentado) return {cadera:0,separacion:0,paso:0,pecho:0,avance:.072,hombros:0,giro:3,mirada:-17,descenso:20,ladeo:1};
  if(sentado){
    const cajon=tipo==="cajon", bateria=tipo.startsWith("bateria");
    return {cadera:0,separacion:0,paso:0,pecho:bateria ? 0 : .013,
      avance:cajon ? .118 : bateria ? .030 : .078,hombros:cajon || bateria ? 0 : -3,giro:bateria ? -6 : 2,
      mirada:bateria ? -17 : 5,descenso:cajon ? 18 : 15,ladeo:bateria ? 0 : 2};
  }
  switch(tipo){
    case "guitarra": return {cadera:.063,separacion:.051,paso:-.102,pecho:.028,avance:.058,
      apoyo:{pelvis:-9,pies:[9,18],rodillas:[.045,.092]},
      hombros:2,giro:7,alcanceHombros:[.014,.032],mirada:31,descenso:26,ladeo:4};
    case "bajo": return {cadera:-.073,separacion:.108,paso:.081,pecho:-.021,avance:.045,
      apoyo:{pelvis:7,pies:[14,22],rodillas:[.054,.108]},
      hombros:-2,giro:5,alcanceHombros:[.018,.025],mirada:22,descenso:18,ladeo:-2};
    case "voz": return {cadera:.063,separacion:.012,paso:.084,pecho:.012,avance:.047,
      apoyo:{pelvis:-6,pies:[9,20],rodillas:[.018,.062]},
      hombros:5,giro:-7,mirada:-6,descenso:-5,ladeo:-5,bocaFija:true};
    case "acordeon": return {cadera:-.058,separacion:.044,paso:-.063,pecho:-.012,avance:.031,
      apoyo:{pelvis:-5,pies:[8,15],rodillas:[.032,.072]},
      hombros:-1.5,giro:-3,alcanceHombros:[.031,.024],mirada:-9,descenso:8,ladeo:-3};
    case "teclado": return {cadera:.037,separacion:.012,paso:.061,pecho:-.014,avance:.083,
      apoyo:{pelvis:-4,pies:[8,16],rodillas:[.018,.046]},
      hombros:2,giro:-4,mirada:-10,descenso:23,ladeo:-3};
    // La quijada baja hacia la mentonera; el peso cae en la pierna izquierda.
    case "violin": case "viola": return {cadera:.045,separacion:.030,paso:.055,pecho:.006,avance:.022,
      apoyo:{pelvis:-4,pies:[10,20],rodillas:[.018,.050]},hombros:-2,giro:6,mirada:tipo==="violin" ? 40 : 34,descenso:tipo==="violin" ? 15 : 13,ladeo:tipo==="violin" ? 9 : 9};
    // Todo el cuerpo gira hacia el contrabajo, con el pecho encima de la cadera.
    case "contrabajo": return {cadera:-.035,separacion:.050,paso:.050,pecho:-.059,avance:.040,
      apoyo:{pelvis:16,pies:[10,22],rodillas:[.018,.045]},hombros:0,giro:36,mirada:14,descenso:7,ladeo:-6};
    case "clarinete": case "flauta": case "bombardino": return {cadera:tipo==="flauta" ? .046 : -.046,separacion:.022,paso:.060,
      apoyo:{pelvis:4,pies:[10,20],rodillas:[.018,.052]},pecho:0,avance:0,hombros:tipo==="flauta" ? 3 : 0,giro:tipo==="flauta" ? 6 : 2,
      mirada:tipo==="flauta" ? 8 : 0,descenso:tipo==="flauta" ? 4 : 6,ladeo:tipo==="flauta" ? -4 : 0,bocaFija:true};
    // Erguido, con el pecho hacia el saxo: el instrumento cae junto al cuerpo.
    case "saxofon": case "saxofonista": return {cadera:.05,separacion:.018,paso:.063,pecho:0,avance:0,
      apoyo:{pelvis:10,pies:[10,22],rodillas:[.018,.055]},hombros:1,giro:10,mirada:0,descenso:0,ladeo:3,bocaFija:true};
    case "trompeta": case "trombon":
      return {cadera:tipo==="trompeta" ? -.053 : .05,separacion:.018,paso:tipo==="trombon" ? -.087 : .063,
        apoyo:{pelvis:tipo==="trompeta" ? 5 : -5,pies:[10,20],rodillas:[.018,.055]},
        pecho:0,avance:0,hombros:tipo==="trompeta" ? -4 : 3,giro:2,mirada:0,descenso:0,
        ladeo:tipo==="trompeta" ? -5 : 4,bocaFija:true};
    default: return {cadera:-.04,separacion:.020,paso:.062,pecho:.016,avance:.044,
      apoyo:{pelvis:5,pies:[10,20],rodillas:[.018,.056]},
      hombros:-3,giro:3,mirada:8,descenso:12,ladeo:3};
  }
}

const rad=Math.PI/180;
const limitar=(u:number)=>Math.min(1,Math.max(0,u));
const suave=(t:number)=>t*t*(3-2*t);

export function inclinarTorso([x,y,z]:Vector,p:PosturaEscena):Vector {
  const t=limitar((z-.92)/.57);
  // El giro nace en la cintura. La inclinación de las clavículas se
  // concentra en el tercio superior y se desvanece hacia la garganta.
  const hombros=p.alcanceHombros;
  const apertura=hombros ? suave(limitar((Math.abs(x)-.055)/.12))*suave(limitar((z-1.24)/.16)) : 0;
  const pelvis=(p.apoyo?.pelvis ?? 0)*(1-suave(limitar((z-.92)/.32)));
  const a=(p.giro*(hombros ? suave(t) : t)+pelvis)*rad, b=p.hombros*rad*(hombros ? apertura : t);
  const lateral=x*Math.cos(a)-(y-.06)*Math.sin(a);
  const avanceHombro=hombros ? apertura*hombros[x>0 ? 0 : 1] : 0;
  // El cantante inclina el pecho desde la cadera manteniendo la cabeza
  // sobre el micrófono en lugar de echar la nuca hacia atrás.
  const retroceso=p.bocaFija ? p.avance : 0;
  return [p.cadera+(p.pecho-p.cadera)*t+lateral*Math.cos(b),
    .06+x*Math.sin(a)+(y-.06)*Math.cos(a)+retroceso-p.avance*t-avanceHombro,
    z-lateral*Math.sin(b)-.008*apertura-.5*t*(p.avance**2+(p.pecho-p.cadera)**2)/.57];
}

export function orientarCabeza(v:Vector,p:PosturaEscena,mezcla=1):Vector {
  const base:Vector=p.bocaFija ? [0,-.098,1.575] : [0,.024,1.514];
  const ancla=p.bocaFija ? base : inclinarTorso(base,p);
  const x=v[0]-base[0], y=v[1]-base[1], z=v[2]-base[2];
  const a=p.descenso*rad, b=p.ladeo*rad, c=p.mirada*rad;
  const fondo=y*Math.cos(a)-z*Math.sin(a), alto=y*Math.sin(a)+z*Math.cos(a);
  const lateral=x*Math.cos(b)+alto*Math.sin(b);
  // Al asentir, el cráneo rueda sobre la articulación superior del cuello.
  const elevacion=p.bocaFija ? 0 : (p.alcanceHombros ? .030 : .045)*Math.sin(a);
  const cabeza:Vector=[ancla[0]+lateral*Math.cos(c)-fondo*Math.sin(c),
    ancla[1]+lateral*Math.sin(c)+fondo*Math.cos(c),ancla[2]+elevacion+alto*Math.cos(b)-x*Math.sin(b)];
  if(mezcla===1) return cabeza;
  const cuello=inclinarTorso(v,p);
  return cuello.map((u,k)=>u+(cabeza[k]-u)*mezcla) as Vector;
}

// Cada sección de la tela sigue el eje de la tibia o el del muslo.
// El zapato gira entero en el plano del suelo, sin doblar la suela.
function piernaDePie([x,y,z]:Vector,lado:number,p:PosturaEscena,apoyo:NonNullable<PosturaEscena["apoyo"]>,centro?:Vector):Vector {
  const indice=Math.sign(p.cadera)===lado ? 0 : 1;
  const angulo=lado*apoyo.pies[indice]*rad;
  const pie=lado*(.137+p.separacion), paso=lado*p.paso;
  const seno=Math.sin(angulo), coseno=Math.cos(angulo);
  if(!centro){
    const u=x-lado*.137, v=y-lado*.043;
    return [pie+u*coseno-v*seno,paso+u*seno+v*coseno,z];
  }
  const tobillo=[pie-.034*seno,paso+.034*coseno];
  const cadera=inclinarTorso([lado*.081,.075,.92],p);
  const flexion=apoyo.rodillas[indice];
  const rodilla=[(tobillo[0]+cadera[0])/2+flexion*seno,
    (tobillo[1]+cadera[1])/2-flexion*coseno];
  const bajo=z<=.50;
  const desde=bajo ? tobillo : rodilla, hasta=bajo ? rodilla : cadera;
  const t=limitar(bajo ? (z-.083)/(.50-.083) : (z-.50)/(.92-.50));
  const giro=angulo+(apoyo.pelvis*rad-angulo)*suave(limitar((z-.38)/.54));
  const u=x-centro[0],v=y-centro[1];
  return [desde[0]+(hasta[0]-desde[0])*t+u*Math.cos(giro)-v*Math.sin(giro),
    desde[1]+(hasta[1]-desde[1])*t+u*Math.sin(giro)+v*Math.cos(giro),z];
}

export function apoyarPierna([x,y,z]:Vector,lado:number,p:PosturaEscena,centro?:Vector):Vector {
  if(p.apoyo) return piernaDePie([x,y,z],lado,p,p.apoyo,centro);
  const carga=Math.sign(p.cadera)===lado;
  const t=limitar((z-.1)/.77), rodilla=Math.sin(Math.PI*t);
  const apertura=lado*(carga ? .065 : .22)*(1-t);
  const u=x-lado*.137,v=y-lado*.043;
  return [x+lado*p.separacion*(1-t)+p.cadera*t+lado*(carga ? .009 : .028)*rodilla
      +u*(Math.cos(apertura)-1)-v*Math.sin(apertura),
    y+lado*(p.paso-.043)*(1-t)+(p.bocaFija ? p.avance*t : 0)-(carga ? .008 : .059)*rodilla
      +u*Math.sin(apertura)+v*(Math.cos(apertura)-1),z];
}
