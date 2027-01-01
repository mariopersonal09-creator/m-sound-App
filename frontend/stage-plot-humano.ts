import { volumenTorso } from "./stage-plot-postura.ts";
import type { Juntas } from "./stage-plot-figura.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { aparienciaCompleta, coloresCabello, tonosPiel, type Apariencia } from "./stage-plot-modelo.ts";
import { apoyarPierna, inclinarTorso, orientarCabeza, type PosturaEscena } from "./stage-plot-postura.ts";
import { anchoNariz, expresionFacial, facciones, modelarBoca, modelarOjos } from "./stage-plot-rostro.ts";

type Colores = { piel: string; camisa: string; pantalon: string; cabello: string; zapatos: string };
function colores(a?: Apariencia): Colores {
  const c = aparienciaCompleta(a);
  return { piel: tonosPiel[c.piel], camisa: c.camisa, pantalon: c.pantalon, cabello: coloresCabello[c.colorCabello], zapatos: c.zapatos };
}
type Brazo = {
  respaldo?:Pieza["respaldo"];
  soporte?:Vector;
  /** Normal del costado donde apoya el pulgar. */
  canto?:Vector;
  /** Parche inclinado: un punto suyo y cuánto sube por metro hacia el músico. */
  pendiente?:{ punto:Vector; tangente:number };
  pisadas?: { punto:Vector; traste:number }[];
  botonPorDedo?: { punto:Vector; boton:string }[];
  apoyoPulgar?:Vector; lineas?: [Vector,Vector][]; pulsaciones?:Vector[]; botones?:Vector[];
  agarre?:Vector; radio?:number; punta?: Vector; mano: Vector; codo: Vector; muñeca?: Vector;
  /** Un punto exacto por dedo (índice, medio, anular, meñique y pulgar) y cómo llega la palma a ellos. */
  digitos?: { puntas:[Vector,Vector,Vector,Vector,Vector]; eje:Vector; normal:Vector };
};
/** Pierna de alguien sentado, en la talla base: rodilla, pie sobre el piso o el apoyapié, y giro del pie en grados. */
export interface PiernaSentada { rodilla:Vector; pie:Vector; giro?:number; inclinacion?:number }
/**
 * Huesos del brazo para 1,75 m, entre centros de articulación. El brazo gira 3,5 cm por debajo del punto alto del hombro
 * (143 cm). Colgando, el codo cae a 111 cm y la muñeca a 87: la mano mide 10 % más que la real y el antebrazo cede ese centímetro. Si girara desde arriba, al levantarlo se vería largo.
 */
export const HUMERO=.285, ANTEBRAZO=.240, BAJO_ACROMION=.035;
/** De la muñeca a la punta del dedo medio hay casi un rostro: 18,6 cm. */
const MANO=1.10;
export const distanciaHombro = (a?: Apariencia) => a?.silueta === "mujer" ? .164 : .178;
export interface PoseHumana {
  postura?:PosturaEscena;
  origen: [number, number];
  escala: Vector;
  sentado?: boolean;
  detallePiernas?: boolean;
  conBoquilla?: boolean;
  gesto?: Gesto;
  /** Músico con cuerpo modelado aparte. */
  modelo?: "violin" | "guitarrista" | "guitarrista con su guitarra";
  /** Metros (en la talla base) que baja la cadera bajo el cojín de 0,549 m, p. ej. al sentarse en un cajón. */
  bajada?: number;
  /** Metros que los pies avanzan hacia el frente cuando está sentado. */
  avancePies?: number;
  /** Altura de las rodillas sentado (talla base); por defecto 0,625 m. */
  alturaRodillas?: number;
  /** Piernas izquierda y derecha cuando el instrumento pide otra colocación (violonchelo, guitarra clásica). */
  piernas?: [PiernaSentada, PiernaSentada];
  brazos: [Brazo, Brazo];
  apariencia?: Apariencia;
}

type Anillo = [x: number, y: number, z: number, radioX: number, radioY: number];
export function pielDeAnillos(anillos: Vector[][], color: string, unionMuneca?: Pieza["unionMuneca"]): Pieza {
  const n = anillos[0].length, ultimo = (anillos.length - 1) * n;
  const base = Array.from({ length: n }, (_, j) => j);
  const caras: number[][] = [];
  if (unionMuneca !== "inicio") caras.push(base.slice().reverse());
  if (unionMuneca !== "fin") caras.push(base.map(j => ultimo + j));
  for (let i = 0; i < anillos.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    caras.push([a, b, b + n, a + n]);
  }
  return { vertices: anillos.flat(), caras, color, anilloSuave: n, unionMuneca };
}

function reconstruirAnillos(p:Pieza,filas:Vector[][]):Pieza {
  const malla=pielDeAnillos(filas,p.color,p.unionSien ?? p.unionMuneca);
  // Una cabeza con pelo tiene dos costuras abiertas simultáneas.
  if(p.unionCuello==="inicio") malla.caras.shift();
  if(p.unionCuello==="fin") malla.caras.splice(1,1);
  return {...p,...malla,unionMuneca:p.unionMuneca};
}

// Hermite por longitud de arco: el labio tiene secciones mucho más juntas
// que la garganta. Mantener cada fila original y el recorte de la abertura.
export function subdividirPerfil(p:Pieza):Pieza {
  const n=p.anilloSuave, borde=p.bordePabellon;
  if(!n || p.vertices.length<2*n) return p;
  const v=p.vertices, filas:Vector[][]=[], sombras:number[]=[];
  const tangente=(a:Vector,b:Vector,c:Vector)=>{
    const u=restar(b,a), w=restar(c,b);
    const s=Math.hypot(...u), t=Math.hypot(...w);
    if (s<1e-9 || t<1e-9) return escalar(sumar(u,w),1/Math.max(1e-9,s+t));
    return escalar(sumar(escalar(u,t/s),escalar(w,s/t)),1/(s+t));
  };
  for(let k=0;k<v.length/n;k++){
    const fila=v.slice(k*n,(k+1)*n), luz=p.sombraAros?.[k] ?? 1;
    filas.push(fila);
    sombras.push(luz);
    if((k+1)*n>=v.length) break;
    filas.push(fila.map((a,j)=>{
      const i=k*n+j,b=v[i+n];
      const inicio=tangente(v[i-n]??a,a,b), fin=tangente(a,b,v[i+2*n]??b);
      return sumar(escalar(sumar(a,b),.5),escalar(restar(inicio,fin),Math.hypot(...restar(b,a))/8));
    }));
    sombras.push((luz+(p.sombraAros?.[k+1] ?? 1))/2);
  }
  return {...reconstruirAnillos(p,filas),pasoPerfil:2*(p.pasoPerfil??1),sombraAros:p.sombraAros ? sombras : undefined,bordePabellon:borde && borde*2};
}

// Redondear también en sentido longitudinal. Los extremos compartidos con
// la muñeca y el centro de contacto de cada yema permanecen fijos.
function suavizarMano(pieza: Pieza, filas: Vector[][]) {
  const dedo = pieza.yema;
  const perfil = filas.slice();
  const luz = filas.map((_,i)=>pieza.sombraAros?.[i] ?? 1);
  if (dedo) {
    const raiz = perfil[0];
    // El cuerpo de la falange se afina entre las articulaciones.
    // Conservar los centros de los huesos y el apoyo de la yema.
    for (const k of [1,2,5]) {
      const c=escalar(perfil[k].reduce(sumar),1/perfil[k].length);
      const radio=pieza.pulgar ? .97 : k===1 ? .89 : .94;
      perfil[k]=perfil[k].map(v=>sumar(c,escalar(restar(v,c),radio)));
    }
    const inicio = escalar(raiz.reduce(sumar),1/raiz.length);
    perfil[0] = raiz.map(v=>sumar(inicio,escalar(restar(v,inicio),.68)));
    const fin = perfil.at(-1)!;
    const centro = escalar(fin.reduce(sumar),1/fin.length);
    // La última sección se cierra sobre la zona blanda de la yema.
    // El pistón comprime la yema. Conservamos una huella plana y centrada
    // y dejamos que el tejido sobresalga a los lados antes de tocar el botón.
    const huella=pieza.apoyoPiston || pieza.pulsa || pieza.digitacion || pieza.respaldo ? .74 : .34;
    perfil[perfil.length-1] = fin.map(v=>sumar(centro,escalar(restar(v,centro),huella)));
    const anterior = perfil.at(-2)!;
    perfil.splice(-1,0,fin.map((v,j)=>{
      const borde=sumar(escalar(v,.8),escalar(anterior[j],.2));
      return pieza.apoyoPiston ? sumar(borde,escalar(restar(v,centro),.15)) : borde;
    }));
    luz.splice(-1,0,.98);
  }
  if (pieza.unionMuneca==="inicio") {
    const borde=perfil.at(-1)!;
    const centro=escalar(borde.reduce(sumar),1/borde.length);
    const previo=escalar(perfil.at(-2)!.reduce(sumar),1/borde.length);
    const avance=escalar(restar(centro,previo),.24);
    perfil.push(borde.map(v=>sumar(sumar(centro,avance),escalar(restar(v,centro),.46))));
    // Cerrar la palma bajo los nudillos con una sección casi puntual.
    // Evita un disco plano visible entre los dedos flexionados.
    luz.push(.97);
    perfil.push(borde.map(v=>sumar(sumar(centro,escalar(avance,1.2)),escalar(restar(v,centro),.055))));
    luz.push(.97);
  }
  const curvas: Vector[][] = [perfil[0]];
  const sombras = [luz[0]];
  for (let i=0;i<perfil.length-1;i++) {
    const a=perfil[i], b=perfil[i+1];
    const previo=perfil[i-1] ?? a, siguiente=perfil[i+2] ?? b;
    // B-spline cúbica uniforme, sin sobrepasar el volumen de las falanges.
    if (i>0) {
      curvas.push(a.map((v,j)=>escalar(sumar(escalar(v,4),sumar(previo[j],b[j])),1/6)));
      sombras.push(luz[i]);
    }
    curvas.push(a.map((v,j)=>escalar(sumar(escalar(sumar(v,b[j]),23),sumar(previo[j],siguiente[j])),1/48)));
    sombras.push((luz[i]+luz[i+1])/2);
  }
  curvas.push(perfil.at(-1)!);
  sombras.push(luz.at(-1)!);
  if (dedo) {
    // Realzar el nudillo dorsal y recoger la piel en la cara de flexión.
    // Las dos últimas filas y la almohadilla mantienen su plano de apoyo.
    for (const k of pieza.pulgar ? [4,8] : [6,8]) {
      const fila=curvas[k], centro=escalar(fila.reduce(sumar),1/fila.length);
      const vecino=(i:number)=>escalar(curvas[i].reduce(sumar),1/fila.length);
      const entrada=unidad(restar(centro,vecino(k-2)));
      const salida=unidad(restar(vecino(k+2),centro));
      const flexion=Math.sqrt(Math.max(0,(1-producto(entrada,salida))*.5));
      curvas[k]=fila.map((v,j)=>{
        const seno=Math.sin(2*Math.PI*j/fila.length);
        const factor=1+(.04+.115*flexion)*Math.max(0,seno)
          +(.018+.046*flexion)*(1-seno*seno)-(.048+.093*flexion)*Math.max(0,-seno);
        return sumar(centro,escalar(restar(v,centro),factor));
      });
    }
  }
  // Acortar las caras en la unión de los nudillos con el dorso.
  const desde = dedo ? 0 : 5;
  for (let i=Math.min(curvas.length-2,desde+4);i>=desde;i--) {
    const a=curvas[i], b=curvas[i+1];
    curvas.splice(i+1,0,a.map((v,j)=>escalar(sumar(v,b[j]),.5)));
    sombras.splice(i+1,0,(sombras[i]+sombras[i+1])/2);
  }
  return {...pieza,...pielDeAnillos(curvas,pieza.color,pieza.unionMuneca),sombraAros:sombras};
}

// Prolongar la raíz hacia el metacarpo. La sección se ensancha sobre
// el dorso y se recoge paulatinamente antes de la primera flexión.
export function unirNudillo(dedo:Pieza,palma:Pieza):Pieza {
  const n=dedo.anilloSuave, m=palma.anilloSuave;
  if (!n || !m || !dedo.yema || dedo.pulgar || dedo.vertices.length<15*n) return dedo;
  const centro=(k:number)=>escalar(palma.vertices.slice(k*m,(k+1)*m).reduce(sumar),1/m);
  const eje=unidad(restar(centro(4),centro(3)));
  const ancho=unidad(restar(palma.vertices[3*m],centro(3)));
  const normalPalma=unidad(cruz(eje,ancho));
  const vertices=dedo.vertices.slice();
  const raiz=escalar(vertices.slice(0,n).reduce(sumar),1/n);
  const radio=Math.hypot(...restar(vertices[0],raiz))/.68;
  for(let k=0;k<8;k++){
    const centroFila=escalar(vertices.slice(k*n,(k+1)*n).reduce(sumar),1/n);
    const t=k/8, peso=(1-t)**2*(1+2*t);
    const retroceso=escalar(eje,-radio*1.1*(1-t)**3);
    for(let j=0;j<n;j++){
      const i=k*n+j, radial=restar(vertices[i],centroFila);
      const altura=producto(normalPalma,radial);
      const lateral=producto(ancho,radial);
      const relieve=escalar(normalPalma,altura*(altura<0 ? .64 : .18)*peso);
      const base=escalar(ancho,lateral*.32*peso);
      const borde=sumar(radial,sumar(relieve,base));
      vertices[i]=sumar(sumar(centroFila,retroceso),escalar(borde,k===0 ? .48 : k===1 ? .85 : 1));
    }
  }
  return {...dedo,vertices};
}

// La palma refinada conserva el carpo en la fila 0, el centro en la 7
// y la línea metacarpiana cerca de la 11. Las inserciones se obtienen
// de la postura real, de modo que el relieve acompaña a ambas manos.
export function relieveDorso(palma:Pieza,dedos:Pieza[]):Pieza {
  const n=palma.anilloSuave;
  if(!n || n%4 || palma.unionMuneca!=="inicio" || palma.vertices.length<16*n) return palma;
  const centro=(p:Pieza,k:number)=>{
    const m=p.anilloSuave!;
    return escalar(p.vertices.slice(k*m,(k+1)*m).reduce(sumar),1/m);
  };
  const base=centro(palma,7), lateral=restar(palma.vertices[7*n],base);
  const radio=Math.hypot(...lateral);
  if(radio<1e-6) return palma;
  const ancho=unidad(lateral), eje=unidad(restar(centro(palma,11),base));
  const normal=unidad(cruz(eje,ancho));
  const llegada=unidad(restar(centro(palma,3),centro(palma,0)));
  const pliegue=Math.max(-1,Math.min(1,-producto(llegada,normal)));
  const inserciones=dedos.filter(d=>d.yema && !d.pulgar && d.anilloSuave).map(d=>{
    const raiz=centro(d,0), delta=restar(raiz,base);
    const flexion=Math.max(0,producto(normal,unidad(restar(centro(d,3),raiz))));
    return {x:producto(delta,ancho)/radio,fin:Math.max(8,Math.min(13,7+10*producto(delta,eje)/radio)),
      flexion,distancia:Math.hypot(...delta)};
  }).sort((a,b)=>a.distancia-b.distancia).slice(0,4);
  if(inserciones.length<4) return palma;
  const vertices=palma.vertices.slice();
  const gauss=(d:number)=>Math.exp(-d*d);
  for(let k=1;k<Math.min(16,vertices.length/n-1);k++){
    const fila=centro(palma,k);
    const dorso=unidad(restar(vertices[k*n+3*n/4],fila));
    const alturas:number[]=[];
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n, seno=Math.sin(a), x=Math.cos(a);
      let altura=0;
      if(seno<0){
        for(const d of inserciones){
          const t=Math.min(1,k/d.fin);
          const dx=x-d.x*(.43+.57*t)+.035*Math.sin(Math.PI*t)*d.x;
          const tendon=(gauss(dx/.112)-.18*gauss(dx/.21))*gauss((k-5.8)/4.6)*Math.min(1,k/3);
          const cabeza=gauss(dx/.237)*gauss((k-d.fin)/2.45);
          altura+=(.034+.024*d.flexion+.008*pliegue)*tendon+(.052+.059*d.flexion)*cabeza;
        }
        altura*=-seno;
      }
      if(k<5){
        // El lado comprimido forma dos arcos con bordes redondeados.
        // Conservar intacta la sección compartida con el antebrazo.
        const palmaInterior=seno>0;
        const cierre=palmaInterior ? .016+.009*pliegue : .012*Math.min(0,pliegue);
        const f=k+.54*x*x+.21*x;
        const surco=gauss((f-2.1)/.64)+.48*gauss((f-3.8)/.51)-.32*gauss((f-3)/.49);
        altura+=cierre*Math.abs(seno)**3*surco;
      }
      alturas.push(altura);
    }
    // Filtrar solo el relieve para suavizar los picos de los tendones sin
    // estrechar el contorno de la palma ni tocar el borde compartido.
    for(let j=0;j<n;j++){
      const altura=.6*alturas[j]+.2*(alturas[(j+n-1)%n]+alturas[(j+1)%n]);
      vertices[k*n+j]=sumar(vertices[k*n+j],escalar(dorso,radio*altura));
    }
  }
  return {...palma,vertices};
}

// El volumen tenar nace entre la palma y la primera articulación del pulgar.
// Ajustar únicamente el dorso refinado. El borde de la muñeca y las yemas
// pertenecen a las piezas contiguas y deben permanecer en su posición.
export function relieveTenar(palma:Pieza, pulgar:Pieza):Pieza {
  const n=palma.anilloSuave, m=pulgar.anilloSuave;
  if (!n || !m || !pulgar.pulgar || palma.unionMuneca!=="inicio") return palma;
  const aro=pulgar.vertices.slice(m,2*m);
  const centro=escalar(aro.reduce(sumar),1/m);
  const radio=Math.hypot(...restar(aro[0],centro));
  if (radio<1e-6) return palma;
  const vertices=palma.vertices.slice();
  for(let i=n;i<vertices.length-n;i+=n) {
    const medio=escalar(vertices.slice(i,i+n).reduce(sumar),1/n);
    for(let j=i;j<i+n;j++) {
      const v=vertices[j], delta=restar(v,centro);
      const distancia=Math.hypot(...delta)/radio;
      if (distancia>=1.85) continue;
      const radial=restar(v,medio);
      const amplitud=.32*radio*Math.exp(-1.55*distancia*distancia);
      vertices[j]=sumar(v,escalar(unidad(radial),amplitud));
    }
  }
  return {...palma,vertices};
}

/** Subdivisión exclusiva del visor. Los contactos se calculan con la malla original. */
export function refinarContorno(pieza: Pieza, soloRadial = false): Pieza {
  const n = pieza.anilloSuave;
  if (!n) return pieza;
  const filas: Vector[][] = [];
  for (let i = 0; i < pieza.vertices.length; i += n) {
    const aro = pieza.vertices.slice(i,i+n);
    const fila: Vector[] = [];
    // Punto medio angular exacto para círculos y elipses parametrizados por ángulo.
    const centro=pieza.tuboCurvo || pieza.tuboRecto || pieza.torneado || pieza.ladosCilindro
      ? escalar(aro.reduce(sumar),1/n) : undefined;
    const factor=.5/Math.cos(Math.PI/n);
    for (let j = 0; j < n; j++) {
      // Punto medio de una curva de Catmull-Rom cerrada.
      const cerca = sumar(aro[j],aro[(j+1)%n]);
      const lejos = sumar(aro[(j+n-1)%n],aro[(j+2)%n]);
      const punto=centro ? sumar(centro,escalar(restar(cerca,escalar(centro,2)),factor))
        : escalar(restar(escalar(cerca,9),lejos),1/16);
      fila.push(aro[j],punto);
    }
    filas.push(fila);
  }
  if (!soloRadial && (pieza.yema || pieza.unionMuneca)) return suavizarMano(pieza,filas);
  return reconstruirAnillos(pieza,filas);
}

function volumen(perfil: Anillo[], color: string, lados = 12): Pieza {
  return pielDeAnillos(perfil.map(([x,y,z,rx,ry]) => Array.from({ length: lados }, (_, i): Vector => {
    const a = i * 2 * Math.PI / lados;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a), z];
  })), color);
}

export function tramo(a: Vector, b: Vector, r1: number, r2: number, color: string): Pieza {
  const eje = unidad(restar(b, a));
  const u = unidad(cruz(eje, Math.abs(eje[2]) < .9 ? [0,0,1] : [0,1,0])), v = cruz(eje,u);
  const aro = (p: Vector, r: number) => Array.from({ length: 10 }, (_, j) => {
    const angulo = j * Math.PI / 5;
    return sumar(p, sumar(escalar(u, r * Math.cos(angulo)), escalar(v, r * Math.sin(angulo))));
  });
  return pielDeAnillos([aro(a,r1), aro(b,r2)], color);
}

export function segmentosDelBrazo(hombro: Vector, codo: Vector, muñeca: Vector, escala: number, c: Colores = colores()) {
  const manga = sumar(codo,escalar(restar(muñeca,codo),.72));
  const [x,y,z] = codo, r = .038 * escala;
  const articulacion = volumen([[x,y,z-r,r*.35,r*.35],[x,y,z-r*.6,r*.82,r*.82],
    [x,y,z,r,r],[x,y,z+r*.6,r*.82,r*.82],[x,y,z+r,r*.35,r*.35]], c.camisa);
  return [tramo(hombro,codo,.063*escala,.043*escala,c.camisa), tramo(codo,manga,.043*escala,.037*escala,c.camisa),
    tramo(manga,muñeca,.037*escala,.019*escala,c.piel), articulacion];
}

type Gesto = "teclas" | "parche" | "botones" | "cuerdas" | "voz" | "agarre" | "cajon" | "pistones";

/** Marco local de la mano. La palma mira al instrumento y cada dedo se curva hacia él. */
function modelarMano(brazo: Brazo, lado: number, escala: number, piel: string, gesto: Gesto) {
  const { muñeca = brazo.mano } = brazo;
  const pistones = gesto === "pistones" && lado < 0;
  const plana = gesto === "teclas" || gesto === "parche" || pistones;
  const libre = gesto === "voz";
  const agarre = gesto === "agarre" || (gesto === "pistones" && !pistones);
  const mastil = gesto === "cuerdas" && lado === 1;
  const encordado = Boolean(brazo.lineas?.length);
  // La baqueta cruza la palma desde el índice hasta el meñique.
  const vara = brazo.punta && unidad(restar(brazo.punta, brazo.mano));
  const tubo=brazo.agarre, digitos=brazo.digitos;
  const inicio = sumar(brazo.codo,escalar(restar(muñeca,brazo.codo),.72));
  const separacion=.018+(brazo.radio??.006);
  let normal:Vector = digitos ? digitos.normal : plana ? [0, 0, -1] : libre ? [-lado, 0, 0] : [0, 1, 0];
  let eje = digitos ? digitos.eje : unidad(pistones ? [1,0,0] : plana ? [-lado * .16, -1, 0]
    : libre ? [0, -.55, lado === 1 ? .85 : -1]
    : mastil ? [-.41, 0, .91]
    : gesto === "botones" ? [-lado, 0, -.35]
    : gesto === "cajon" ? [-lado * .45, 0, -1]
    : agarre ? [-lado, 0, .35] : [.36, 0, -1]);
  // Con el pulgar hacia un extremo del mango solo queda libre girar alrededor de él. El pulgar va hacia
  // la punta de la baqueta o hacia arriba en un tubo, y la mano sigue al antebrazo: así la palma cae del
  // lado que le toca a cada mano y nunca se dibuja una derecha con forma de izquierda.
  if(tubo || vara){
    const largo=vara ?? tubo!, sentido=vara || producto(largo,[-lado*.3,0,1])>=0 ? 1 : -1, haciaPulgar=escalar(largo,lado*sentido);
    const abajo=cruz(haciaPulgar,[-lado*.35,0,-1]);
    for(let vuelta=0;vuelta<3;vuelta++){
      const avance=unidad(restar(sumar(brazo.mano,escalar(normal,vuelta ? -(vara ? .024 : separacion)*escala : 0)),inicio));
      // Si el antebrazo casi sigue al mango, manda la palma hacia abajo.
      const libre=sumar(restar(avance,escalar(haciaPulgar,producto(avance,haciaPulgar))),escalar(abajo,vara ? .30 : .08));
      eje=unidad(restar(libre,escalar(haciaPulgar,producto(libre,haciaPulgar))));
      normal=cruz(eje,haciaPulgar);
    }
  }
  const ancho = unidad(cruz(normal, eje));
  // En teclas y botones es la yema la que pulsa, no el centro del dorso.
  const retiro = digitos ? 0 : pistones ? .015 : gesto === "botones" ? (lado>0 ? .043 : .049) : gesto === "teclas" ? .043
    : gesto === "cuerdas" ? .048 : gesto === "parche" ? .04 : 0;
  const mano = tubo ? sumar(brazo.mano,escalar(normal,-separacion*escala)) : vara ? sumar(brazo.mano,escalar(normal,-.024*escala)) : sumar(brazo.mano, escalar(eje, -retiro * escala));
  const punto = (x: number, largo: number, fondo: number) =>
    sumar(mano, escalar(sumar(escalar(ancho, x), sumar(escalar(eje, largo), escalar(normal, fondo))), escala));
  // Las secciones elípticas ensanchan el dorso desde la muñeca hasta los nudillos.
  const anillo = (centro: Vector, rx: number, ry: number) => Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return sumar(centro, escalar(sumar(escalar(ancho, rx * Math.cos(a)), escalar(normal, ry * Math.sin(a))), escala));
  });
  // Una curva desde el puño de la manga hasta la palma. Mantener la última
  // sección del antebrazo en ambas piezas permite revisar los contactos por
  // separado sin cerrar la articulación con dos discos superpuestos.
  const interpolar = (a: Vector,b: Vector,t: number) => sumar(a,escalar(restar(b,a),t));
  // Bézier cúbica con tangentes independientes en la manga y el carpo.
  const botonera=gesto==="botones";
  const longitud=Math.hypot(...restar(mano,inicio));
  const salida=sumar(inicio,escalar(unidad(restar(muñeca,brazo.codo)),longitud*.34));
  const entrada=sumar(mano,escalar(eje,-Math.min(.05*escala,longitud*.36)));
  // Transportar el eje del pulgar desde la palma hasta el puño. Así el óvalo
  // no se voltea al doblar la mano sobre un mástil o sujetar una baqueta.
  let previo = ancho;
  const seccion = (t: number, rx: number, ry: number) => {
    const medio=interpolar(salida,entrada,t);
    const a=interpolar(interpolar(inicio,salida,t),medio,t);
    const b=interpolar(medio,interpolar(entrada,mano,t),t);
    const centro = interpolar(a,b,t);
    const tangente = restar(b,a);
    const dir = Math.hypot(...tangente) > 1e-7 ? unidad(tangente) : eje;
    const transversal = restar(previo,escalar(dir,producto(dir,previo)));
    const u = Math.hypot(...transversal) > .001 ? unidad(transversal)
      : unidad(cruz(dir,Math.abs(dir[2]) < .9 ? [0,0,1] : [0,1,0]));
    previo = u;
    const v = cruz(dir,u);
    return Array.from({length: 10}, (_,j) => {
      const angulo = j*Math.PI/5;
      return sumar(centro,escalar(sumar(escalar(u,rx*Math.cos(angulo)),escalar(v,ry*Math.sin(angulo))),escala));
    });
  };
  const dorso = seccion(.88,.034,.018), base = seccion(.74,.028,.017);
  const union = seccion(.6,.024,.018);
  const perfilBrazo=[union,seccion(.53,.0249,.0194),seccion(.44,.0266,.0216),
       seccion(.31,.0306,.026),seccion(.16,.035,.032)];
  perfilBrazo.push(seccion(0,.038,.036));
  const antebrazo = pielDeAnillos(perfilBrazo.reverse(),piel,"fin");
  antebrazo.sombraAros = [.63,.96,1,1,.995,1];
  const piezas = [pielDeAnillos([union,base,dorso,
    anillo(mano,.036,.019),anillo(punto(0,.014,-.002),.036,.016),
    anillo(punto(0,.021,-.001),.033,.012),
    ...(tubo || encordado || vara ? [anillo(punto(0,.025,.002),.029,.009),anillo(punto(0,.027,.004),.022,.006)] : [])],piel,"inicio")];
  piezas[0].gestoMano = digitos ? "digitos" : tubo ? "tubo" : vara ? "vara" : pistones ? "pistones" : mastil ? "mastil" : gesto === "cuerdas" ? "puente" : gesto === "pistones" ? "agarre" : gesto;
  // Una malla continua por dedo; el anillo de la articulación sigue la
  // bisectriz y la yema termina en una sección pequeña y redondeada.
  const dedo = (a: Vector, b: Vector, c: Vector, radio: number, pulsado = false, distalGuiada?:Vector) => {
    const u = unidad(restar(b,a)), v = unidad(restar(c,b));
    const giro = cruz(u,v);
    const transversal = unidad(Math.hypot(...giro) > 1e-6 ? giro : cruz(u,Math.abs(u[2]) < .9 ? [0,0,1] : [1,0,0]));
    const seccion = (centro: Vector, direccion: Vector, r: number) => {
      // La falange distal puede girar fuera del plano de la primera.
      const segundo = unidad(cruz(direccion, transversal));
      const lateral = cruz(segundo,direccion);
      return Array.from({length: 8}, (_,j) => {
        const t = j * Math.PI / 4;
        return sumar(centro, escalar(sumar(escalar(lateral, Math.cos(t)),
          escalar(segundo, Math.sin(t))), radio * escala * r));
      });
    };
    // Repartir la flexión entre las dos articulaciones sin desplazar la yema.
    const arco = Math.min(.005*escala,Math.hypot(...restar(c,b))*.19);
    const media = distalGuiada ?? sumar(interpolar(b,c,.56),escalar(restar(u,escalar(v,producto(u,v))),arco));
    const intermedia = unidad(restar(media,b)), distal = unidad(restar(c,media));
    const bisectriz = unidad(sumar(u,intermedia));
    const falange = pielDeAnillos([seccion(a,u,1.09),
      seccion(interpolar(a,b,.49),u,.92),
      seccion(interpolar(a,b,.81),unidad(sumar(u,bisectriz)),.98),
      seccion(b,bisectriz,1.03),
      seccion(media,unidad(sumar(intermedia,distal)),.89),
      seccion(interpolar(media,c,.61),distal,.76),seccion(c,distal,.43)],piel);
    if (pulsado) {
      // La almohadilla se aplana contra el botón, incluso si el dedo llega oblicuo.
      const lateral = unidad([transversal[0],transversal[1],0]);
      const frente = cruz([0,0,-1],lateral);
      for (let j=0;j<8;j++) {
        const t=j*Math.PI/4;
        falange.vertices[48+j]=sumar(c,escalar(sumar(escalar(lateral,.46*Math.cos(t)),
          escalar(frente,.54*Math.sin(t))),radio*escala));
        const v=falange.vertices[40+j];
        v[2]=Math.max(v[2],c[2]+.0012*escala);
      }
      falange.apoyoPiston = true;
    }
    falange.yema = true;
    falange.sombraAros = [.85,.98,1.02,.99,1,.99,.95];
    piezas.push(falange);
  };
  const pulsaciones=brazo.pulsaciones?.slice() ?? [];
  // La almohadilla se aplana sobre la superficie, sin enterrar la falange.
  function apoyarYema(meta:Vector, destino:NonNullable<Pieza["digitacion"]>) {
    const p=piezas.at(-1)!;
    p.digitacion=destino;
    const fin=p.vertices.length-p.anilloSuave!;
    p.vertices.forEach((v,j)=>{
      v[1]=j>=fin ? meta[1] : Math.min(v[1],meta[1]-.0006*escala);
    });
  }
  // `ancho` es palma × dedos: con esa regla el pulgar cae siempre del lado de su propia mano.
  const pulgar = lado;
  // La separación inicial del punto de contacto es fija en metros aunque
  // las manos cambien de tamaño con la estatura del intérprete.
  const curvatura = pistones ? .016 / escala : agarre || libre ? .038 : (plana ? .024 : .026) / escala - .002;
  for (const [i, longitud] of [.047, .052, .049, .039].entries()) {
    const x = pulgar * (.024 - i * .016);
    const apertura = gesto === "teclas" ? 1.65 : plana ? 1.35 : mastil ? 1.48 : 1.16;
    const flexion = gesto === "teclas" && i % 2 ? -.009 : 0;
    const nudillo = punto(x*(botonera ? 1.10 : 1),[.014,.016,.014,.010][i],[-.004,-.006,-.005,-.002][i]);
    // El último tramo del dedo gira hacia la superficie. Los dedos en espera
    // se recogen más y conservan el espacio debajo de la almohadilla.
    const flexionar = (punta:Vector, activa:boolean) => {
      const alcance=restar(punta,nudillo);
      const avance=restar(alcance,escalar(normal,producto(alcance,normal)));
      const tangente=unidad(sumar(avance,escalar(eje,.012*escala)));
      const radio=[.0086,.0089,.0082,.0074][i];
      const largo=[.016,.017,.016,.013][i]*escala;
      const alto=(activa ? .003 : .007)*escala;
      const arco=sumar(interpolar(nudillo,punta,.54),escalar(tangente,(activa ? .002 : .006)*escala));
      arco[1]=nudillo[1]-alto;
      if(botonera && i===1) arco[1]-=.006*escala;
      // Girar la falange distal respecto a la cuerda del arco reparte el
      // cierre entre ambas articulaciones incluso si cambia la talla.
      const tramo=restar(punta,arco);
      const direccion=unidad(tramo);
      const lateral=unidad(cruz(cruz(tangente,normal),direccion));
      const distal=restar(punta,escalar(unidad(sumar(direccion,escalar(lateral,activa ? .24 : .31))),
        Math.min(largo,Math.hypot(...tramo)*.49)));
      dedo(nudillo,arco,punta,radio,false,distal);
    };
    if (digitos) {
      // El dedo se arquea hacia fuera de la palma lo que le sobra de largo hasta su punto.
      const punta=digitos.puntas[i], cuerda=restar(punta,nudillo), d=Math.hypot(...cuerda), u=unidad(cuerda);
      const fuera=sumar(escalar(eje,.8),escalar(normal,-.6)), arco=restar(fuera,escalar(u,producto(fuera,u)));
      const sobra=Math.sqrt(Math.max(0,(longitud*.92*escala)**2-(d/2)**2));
      const medio=sumar(interpolar(nudillo,punta,.48),escalar(unidad(arco),Math.min(sobra,.034*escala)));
      dedo(nudillo,medio,punta,[.0086,.0089,.0082,.0074][i]);
      continue;
    }
    if (brazo.botones) {
      // El índice cae sobre el pistón más próximo a la boquilla.
      const meta=brazo.botones[i];
      const punta=meta ?? punto(x*1.22,.041,.012);
      const medio=sumar(interpolar(nudillo,punta,.62),[.006*escala,0,[.020,.024,.021,.012][i]*escala]);
      dedo(nudillo,medio,punta,[.0086,.0089,.0082,.0074][i],Boolean(meta));
      continue;
    }
    if (tubo || vara) {
      // Cada yema sigue un arco alrededor del eje real. El índice y el
      // pulgar forman la pinza y el meñique se recoge hacia el anular.
      const radio=tubo ? brazo.radio! : .00755/escala;
      const fondo=tubo ? separacion : .024;
      const grosor=[.0086,.0089,.0081,.0072][i];
      const giro=(tubo ? [.24,-.19,-.08,.37] : [.31,-.21,-.02,.49])[i];
      const alcance=radio+.00165;
      const lateral=x+pulgar*[.002,.0008,.001,.0032][i];
      const punta=punto(lateral,alcance*Math.sin(giro),fondo+alcance*Math.cos(giro));
      const saliente=radio+grosor+(tubo ? .006 : .004);
      const proximal=punto((x+lateral)*.5,saliente+[.001,.005,.002,-.004][i],
        fondo+[-.006,.001,-.001,-.005][i]);
      const angulo=.83+giro*.48;
      const curva=radio+grosor+.001;
      const distal=punto(lateral,curva*Math.sin(angulo),fondo+curva*Math.cos(angulo));
      dedo(nudillo,proximal,punta,grosor,false,distal);
      continue;
    }
    const medio = punto(x * (1 + .68*(apertura-1)), .018 + longitud * .54, flexion + (agarre ? .012 : -.004));
    let punta = punto(x * apertura, .018 + longitud * (agarre || libre ? .48 : 1), curvatura + flexion);
    if (brazo.lineas?.length) {
      // Dos apoyos en el diapasón, índice y medio junto a las pastillas.
      const activa = i === 0 || i === (mastil ? 2 : 1);
      const numero = Math.floor(brazo.lineas.length/2) - (i===0 ? 1 : 0);
      const pisada = mastil ? brazo.pisadas?.[numero] : undefined;
      if (activa) {
        const [a,b] = brazo.lineas[numero];
        const dir = unidad(restar(b,a));
        const sobre = sumar(a,escalar(dir,producto(restar(punta,a),dir)));
        punta = pisada?.punto ?? sobre;
      } else {
        const cierre = i===3 ? .52 : i===2 ? .71 : .82;
        punta = punto(x*(apertura-.12),.014+longitud*cierre,i===3 ? .017 : .011);
      }
      flexionar(punta,activa);
      if(activa) apoyarYema(punta,{cuerda:numero,traste:pisada?.traste});
      continue;
    }
    const boton=brazo.botonPorDedo?.[i];
    if(botonera && pulsaciones.length){
      punta=boton?.punto ?? punto(x*1.25,.014+longitud*(i===3 ? .65 : .69),.012);
      if(i===1 && brazo.botonPorDedo?.[0] && brazo.botonPorDedo[2]){
        // Al preparar el medio, abrir espacio entre índice y anular sin
        // cambiar de botón cuando la mano crece más que el instrumento.
        const centro=interpolar(brazo.botonPorDedo[0].punto,brazo.botonPorDedo[2].punto,.5);
        punta[0]=centro[0]-lado*.005*escala;
        punta[2]=centro[2]+(lado>0 ? .004 : .001)*escala;
        punta[1]-=.006*escala;
      }
      flexionar(punta,Boolean(boton));
      if(boton) apoyarYema(punta,{boton:boton.boton});
      continue;
    } else if(pulsaciones.length){
      // Índice y anular tocan; los otros dos quedan preparados sobre el plano.
      const distancia=(v:Vector)=>Math.hypot(...restar(v,punta));
      pulsaciones.sort((a,b)=>distancia(a)-distancia(b));
      if(i%2===0 && distancia(pulsaciones[0])<.032*escala){
        const meta=pulsaciones.shift()!;
        if(gesto==="teclas") meta[1]+=Math.max(-.028,Math.min(.028,punta[1]-meta[1]));
        punta=sumar(meta,escalar(normal,-.0016*escala));
      } else punta=sumar(punta,escalar(normal,-.009*escala));
    }
    dedo(nudillo, medio, punta, [.0086,.0089,.0082,.0074][i]);
  }
  // El pulgar sale de la eminencia tenar y gira hacia el índice. Transportar
  // el marco desde la uña evita que la piel se retuerza al oponer la yema.
  const oponer = (raiz:Vector, nudillo:Vector, articulacion:Vector, fin:Vector, dorso:Vector) => {
    const centros = [raiz,interpolar(raiz,nudillo,.55),nudillo,
      interpolar(nudillo,articulacion,.5),articulacion,interpolar(articulacion,fin,.62),fin];
    const anchuras = [.014,.016,.013,.0105,.011,.0096,.0052];
    const espesores = [.010,.0125,.011,.0096,.0098,.008,.004];
    const filas:Vector[][] = [];
    let exterior=dorso;
    for (let k=centros.length-1;k>=0;k--) {
      const centro=centros[k];
      const dir=unidad(restar(centros[k+1] ?? centro,centros[k-1] ?? centro));
      const lateral=cruz(exterior,dir);
      const u=unidad(Math.hypot(...lateral)>.001 ? lateral : cruz(Math.abs(dir[2])<.9 ? [0,0,1] : [1,0,0],dir));
      exterior=cruz(dir,u);
      filas[k]=Array.from({length:8},(_,j)=>{
        const t=j*Math.PI/4, seno=Math.sin(t);
        // La sección de contacto queda centrada aunque el dorso de la uña se aplane.
        const alto=espesores[k]*seno*(k>=4 && k<6 && seno>0 ? .83 : 1);
        return sumar(centro,escalar(sumar(escalar(u,anchuras[k]*Math.cos(t)),escalar(exterior,alto)),escala));
      });
    }
    piezas.push({...pielDeAnillos(filas,piel),yema:true,pulgar:true,sombraAros:[.9,.99,1,.97,1,.99,.96]});
  };
  const lateral = escalar(ancho,pulgar);
  // La base sigue al carpo incluso cuando el eje de agarre se invierte.
  const carpo = escalar(dorso.reduce(sumar),1/dorso.length);
  const raiz = sumar(interpolar(mano,carpo,.62),escalar(lateral,.009*escala));
  if (digitos) {
    const fin=digitos.puntas[4], medio=interpolar(raiz,fin,.5);
    oponer(raiz,sumar(interpolar(raiz,medio,.7),escalar(lateral,.016*escala)),sumar(interpolar(medio,fin,.45),escalar(lateral,.010*escala)),fin,lateral);
  } else if (brazo.soporte && brazo.respaldo) {
    const fin=brazo.soporte;
    const fuera:Vector=mastil ? normal : brazo.canto ?? [lado,0,0];
    const nudillo=mastil ? sumar(fin,escalar(sumar(escalar(eje,-.061),sumar(escalar(ancho,.012),escalar(normal,-.016))),escala))
      : sumar(fin,escalar([lado*.019,-.036,.005],escala));
    const articulacion=mastil ? sumar(fin,escalar(sumar(escalar(eje,-.026),sumar(escalar(ancho,.007),escalar(normal,.011))),escala))
      : sumar(fin,escalar([lado*.017,-.012,.007],escala));
    oponer(raiz,nudillo,articulacion,fin,fuera);
    const p=piezas.at(-1)!;
    p.respaldo=brazo.respaldo;
    const n=p.anilloSuave!;
    // Aplanar la huella y dejar libre la piel que envuelve la esquina.
    for(const [j,v] of p.vertices.slice(-3*n).entries()){
      const d=producto(restar(v,fin),fuera);
      const ajuste=j>=2*n ? -d : Math.max(0,.0008*escala-d);
      p.vertices[p.vertices.length-3*n+j]=sumar(v,escalar(fuera,ajuste));
    }
  } else if (brazo.apoyoPulgar) {
    const apoyo=brazo.apoyoPulgar;
    const articulacion=sumar(apoyo,escalar([-.015,-.002,-.018],escala));
    const nudillo=sumar(interpolar(raiz,articulacion,.53),escalar([-.013,.007,0],escala));
    oponer(raiz,nudillo,articulacion,apoyo,[-.8,0,.6]);
  } else if (encordado && mastil) {
    const fondo = .026 + .05335*Math.min(1,escala)/escala;
    oponer(raiz,punto(.021,-.010,fondo-.024),punto(.022,.017,fondo+.011),
      punto(.012,.049,fondo+.001),normal);
  } else if (brazo.lineas?.length) {
    const [a,b] = brazo.lineas[0];
    const dir = unidad(restar(b,a));
    const apoyo = sumar(a,escalar(dir,producto(restar(punto(-.039,.019,0),a),dir)));
    oponer(raiz,punto(-.031,-.010,.004),punto(-.041,.003,.012),
      apoyo,escalar(normal,-1));
    apoyarYema(apoyo,{cuerda:0});
  } else if (tubo) {
    const radio=brazo.radio!;
    oponer(raiz,punto(.026*pulgar,-.016,.004),punto(.025*pulgar,-radio-.010,separacion-.005),
      punto(.012*pulgar,-radio-.001,separacion+.003),escalar(eje,-1));
  } else if (vara) {
    oponer(raiz,punto(.027*pulgar,-.019,.007),punto(.036*pulgar,-.016,.017),
      punto(.028*pulgar,-.00755/escala,.024),escalar(eje,-1));
  } else {
    oponer(raiz,punto(.035*pulgar,-.012,.007),punto(.048*pulgar,.004,agarre ? .023 : .010),
      punto((agarre ? .023 : .052)*pulgar,.023,agarre ? .033 : gesto==="cajon" ? .014/escala : .018),lateral);
  }
  if (gesto === "teclas" || gesto === "parche") {
    // La palma está 24 mm por encima de la superficie, independientemente de la talla.
    // Flexionar la falange distal sin mover el nacimiento de los dedos ni bajar
    // los dos dedos que esperan levantados sobre el teclado.
    const caida = brazo.pendiente, plano = (y:number) => caida ? caida.punto[2]+(y-caida.punto[1])*caida.tangente : brazo.mano[2] - .024;
    // Sin desestructurar `dedo`: asignarle propiedades así cierra el modo vigilancia de TypeScript 7.0.2.
    const dedos = piezas.filter(p => p.yema);
    for (let i = 0; i < dedos.length; i++) {
      const dedo = dedos[i];
      const n = dedo.anilloSuave!;
      const punta = dedo.vertices.slice(-2*n);
      const ajuste = -Math.min(...punta.map(v => v[2]-plano(v[1])));
      const pulsa = !dedo.pulgar && (gesto === "parche" || i === 0 || i === 2);
      if (pulsa) dedo.pulsa = gesto === "teclas" ? "tecla" : "parche";
      const delta = pulsa ? ajuste : Math.max(0, ajuste + .001);
      dedo.vertices = dedo.vertices.map(([x,y,z],j):Vector => {
        const t = Math.min(1, Math.floor(j/n)/5);
        if (pulsa && j >= dedo.vertices.length-n) return [x,y,plano(y)];
        return [x,y,Math.max(plano(y), z + delta*t*t*(3-2*t))];
      });
    }
  }
  return { antebrazo, palma: piezas };
}

/** Disco delgado (ala de sombrero, visera). */
const disco = (y: number, z: number, rx: number, ry: number, grosor: number, color: string) =>
  volumen([[0,y,z,rx,ry],[0,y,z+grosor,rx,ry]], color);

function cabezaYAccesorios(a: Required<Apariencia>, c: Colores, pose:Omit<PoseHumana,"brazos">): Pieza[] {
  const piezas:Pieza[] = [];
  const forma=facciones[a.rostro], conBoquilla=pose.conBoquilla;
  const baseVueltiao: Anillo = [0,.006,1.662,.096,.105];
  for (const lado of [-1, 1]) {
    // Hélix, concha y lóbulo en un mismo relieve orientado hacia fuera.
    const oreja = pielDeAnillos([[.079,.72],[.091,1],[.099,.93],[.101,.81],[.097,.69],
      [.095,.6],[.098,.49],[.096,.38],[.093,.22],[.093,.018]].map(([salida,r]) =>
      Array.from({length:24},(_,i): Vector => {
        const t = lado*i*Math.PI/12, h = Math.sin(t), u=Math.cos(t);
        const y = .016*r*u*(1+.24*h-.12*Math.max(0,-u)**4);
        const trago=.006*Math.max(0,-u)**6*Math.exp(-(((r-.54)/.22)**2));
        const lobulo=Math.max(0,-h)**5;
        const pliegue=.0025*Math.exp(-(((r-.55)/.17)**2))*Math.max(0,u+.37*h);
        return [lado*(salida+.17*y-.002*(r*h)**2+trago+pliegue-.003*lobulo),
          .002+y+.006*h*r-.004*(1-r)-.0015*lobulo,1.604+.032*r*h-.005*(1-r)];
      })),c.piel);
    oreja.acabado = "oreja";
    oreja.sombraAros = [.79,.96,1,.96,.83,.79,.95,.83,.62,.57];
    piezas.push(oreja);
  }
  piezas.push(...modelarOjos(a,pose));
  // Ensanchar la raíz hasta que se pierda bajo la frente. La cara anterior
  // de la punta sobresale de las aletas y deja libre la zona de la boquilla.
  const base=conBoquilla ? 1.599 : 1.592;
  const nariz=volumen([[0,-.098,base,.004,.006],[0,-.101,base+.002,.010,.010],
    [0,-.102,base+.004,.0155,.012],[0,-.102,base+.007,.0165,.014],
    [0,-.102,base+.010,.015,.017],[0,-.100,base+.013,.013,.019],
    [0,-.095,base+.017,.012,.0205],[0,-.091,conBoquilla ? 1.626 : 1.622,.015,.019],
    [0,-.088,1.638,.017,.018],[0,-.087,1.644,.017,.016],
    [0,-.085,1.651,.016,.014],[0,-.084,1.656,.012,.011]],c.piel,32);
  for(const v of nariz.vertices){
    const [x,y,z]=v, frente=Math.max(0,Math.min(1,(-y-.101)/.009));
    const ala=Math.exp(-(((Math.abs(x)-.012)/.0045)**2+((z-base-.006)/.004)**2));
    const punta=Math.exp(-((x/.007)**2+((z-base-.010)/.006)**2));
    v[1]-=frente*(.0055*ala+.0036*punta);
    v[2]-=.001*ala+.0014*punta;
    // Dorso más angosto que las aletas: sin esa diferencia la nariz se pierde de frente.
    v[0]*=forma.nariz*anchoNariz[a.nariz]*(1.10-.24*Math.exp(-(((z-base-.024)/.013)**2)));
    v[1]-=.0030*Math.exp(-((x/.010)**2))*Math.max(0,Math.min(1,(1.650-z)/.020));
  }
  nariz.acabado="nariz";
  nariz.sombraAros=[.87,.91,.95,.99,.98,.96,.97,.99,1,1,1,1];
  piezas.push(nariz,...modelarBoca(a,pose));
  if (a.cabello !== "sin cabello") {
    const afro=a.cabello==="afro", crespo=a.cabello==="rizado" || afro || a.cabello==="rizos definidos", raso=a.cabello==="rapado" || a.cabello==="trenzas";
    const rizado=crespo && a.gorro==="ninguno";
    const lados=rizado ? 64 : 36;
    const pelo = volumen([[0,.005,1.670,.096,.107],[0,.005,1.674,.096,.107],[0,.006,1.696,.093,.105],
    [0,.009,1.715,.085,.094],[0,.013,1.733,.071,.076],
    [0,.012,1.745,.043,.048],[0,.011,1.75,.009,.012]], c.cabello,lados);
    if(crespo) pelo.texturaCabello="rizado";
    else if(a.cabello==="ondulado" || a.cabello==="rapado") pelo.texturaCabello=a.cabello;
    // Bajar las sienes y dejar una entrada suave a cada lado de la frente.
    for (const v of pelo.vertices.slice(0,2*lados)) {
      const x = v[0]/.094;
      v[2] += .004*x - .020*x**6 + .003*Math.sin(5*x);
    }
    // Mechones barridos hacia la sien, con menos relieve en la coronilla.
    if (a.gorro !== "gorra") for (const [i,v] of pelo.vertices.entries()) {
      const t = (i%lados)*2*Math.PI/lados, fila = Math.floor(i/lados);
      const onda = Math.sin(11*t+.7*fila)+.5*Math.sin(7*t+.32*fila);
      const peso = Math.max(0,1-fila/6);
      if(raso && a.gorro==="ninguno"){
        v[0]*=.945;
        v[1]=.006+(v[1]-.006)*.95;
        v[2]+=peso*(.01-.031*Math.max(0,Math.sin(t))**2);
        continue;
      }
      v[0] += peso*(.0016*onda*Math.cos(t)-.006*Math.sin(fila*.52));
      v[1] += peso*.002*onda*Math.sin(t);
      v[2] += peso*(.0014*onda-.024*Math.max(0,Math.sin(t))**2);
      if(a.gorro==="ninguno"){
        const frontal=Math.max(0,-Math.sin(t)), x=Math.cos(t);
        if(rizado || a.cabello==="ondulado"){
          const fase=rizado ? 16*t+1.45*fila : 6*t+1.35*Math.sin(fila*1.3);
          const volumen=(rizado ? (afro ? .040 : a.cabello==="rizado" ? .017 : .024)+.006*Math.sin(fase)+.003*Math.cos(9*t-fila) :
            .008+.006*Math.sin(fase))*Math.sqrt(peso);
          v[0]+=volumen*x;
          v[1]+=volumen*Math.sin(t);
          if(afro) v[2]+=.042*Math.min(1,fila/4);
          v[2]+=peso*(.005*Math.cos(fase)-frontal*(rizado ? .008 : .012)*(.6+.4*Math.sin(3*t)));
          continue;
        }
        const raya=Math.exp(-(((x-.36+.06*fila)/.16)**2));
        const flequillo=a.cabello==="corto" ? 1 : .42;
        v[2]+=frontal*peso*(.011*raya-.012*flequillo*Math.exp(-(((x+.37)/.41)**2)));
        v[2]-=.015*peso**4*Math.exp(-(((Math.sin(t)+.33)/.18)**2));
        v[0]-=.009*flequillo*Math.sin(fila*Math.PI/6)*frontal;
        v[1]-=.009*flequillo*frontal*peso*(1-raya)*Math.sin(fila*.65);
      }
    }
    if (a.gorro !== "gorra") pelo.acabado = "pelo";
    if (a.gorro === "gorra") {
      // El pelo entra bajo la banda sin atravesar el frente de la gorra.
      for (const v of pelo.vertices) {
        const ajuste = Math.min(1,Math.max(0,(v[2]-1.645)/.026));
        v[0] *= 1-.10*ajuste;
        v[2] = Math.max(1.665,v[2]);
        v[1] += (.01-v[1])*.15*ajuste;
      }
    }
    pelo.caras.shift();
    if (a.gorro === "sombrero vueltiao") {
      // Mismo perfil y teselación que la copa, también al acercar la cámara.
      const patillas = volumen([[0,.004,1.658,.093,.104],baseVueltiao],c.cabello,32);
      for (const v of patillas.vertices.slice(0,32)) {
        const t = v[0]/.093;
        v[2] -= .014*t**6 + .0015*(1+Math.sin(t*4)) + .018*Math.max(0,v[1]/.108);
      }
      patillas.caras.splice(0,2);
      patillas.anilloSuave = undefined;
      patillas.acabado = "pelo";
      patillas.cueroCabelludo = true;
      piezas.push(patillas);
    } else {
      pelo.cueroCabelludo = true;
      piezas.push(pelo);
    }
  }
  if (a.cabello === "largo") {
    const melena = volumen([[0,.074,1.482,.067,.030],[0,.074,1.493,.076,.035],
      [0,.072,1.506,.086,.038],[0,.069,1.532,.089,.044],
      [0,.065,1.554,.09,.051],[0,.061,1.60,.093,.061],
      [0,.057,1.635,.094,.062],[0,.045,1.659,.090,.063],
      [0,.028,1.68,.077,.058],[0,.024,1.704,.065,.046]],c.cabello,24);
    for (const v of melena.vertices.slice(0,24)) v[2] += .003*Math.sin(75*v[0]);
    for (const [i,v] of melena.vertices.entries()) {
      const t = (i%24)*Math.PI/12;
      const peso = Math.max(0,(1.65-v[2])/.17);
      const onda = .004*peso*Math.sin(8*t+v[2]*28);
      v[0] += onda*Math.cos(t);
      v[1] += onda*Math.sin(t);
    }
    // Recoger la melena detrás de la oreja con un borde lateral continuo.
    for (const v of melena.vertices) {
      const peso = Math.min(1,Math.max(0,(1.65-v[2])/.035));
      const lateral = Math.min(1,Math.abs(v[0])/.065);
      // Borde redondeado junto a la nuca, sin aplanar la cara interior.
      const limite=.028*peso;
      v[1]=.5*(v[1]+limite+Math.hypot(v[1]-limite,.016));
      v[0] += Math.sign(v[0])*.007*lateral*peso;
    }
    melena.acabado = "pelo";
    melena.melena = true;
    piezas.push(melena);
  }
  if (a.cabello === "recogido") piezas.push({...volumen([[0,.092,1.655,.026,.024],[0,.108,1.685,.043,.038],
    [0,.104,1.718,.028,.026]], c.cabello,20),acabado:"pelo"});
  if(a.cabello==="cola alta"){
    const cola=volumen([[.018,.142,1.472,.008,.007],[.012,.148,1.5,.022,.017],
      [-.004,.155,1.554,.032,.023],[-.008,.156,1.614,.034,.026],
      [0,.143,1.666,.032,.031],[0,.121,1.696,.029,.034],[0,.097,1.708,.018,.021]],c.cabello,24);
    // En la parte más alta las secciones giran hacia el elástico.
    for(const [fila,y,z,angulo] of [[4,.143,1.666,.41],[5,.121,1.696,.85],[6,.097,1.708,1.28]]){
      for(const v of cola.vertices.slice(fila*24,(fila+1)*24)){
        const d=v[1]-y;
        v[1]=y+d*Math.cos(angulo);
        v[2]=z+d*Math.sin(angulo);
      }
    }
    cola.acabado="pelo";
    piezas.push(subdividirPerfil(cola),tramo([0,.085,1.693],[0,.101,1.698],.024,.023,"#30242b"));
  }
  const desdeTocado = piezas.length;
  const copa = (alto: number, color: string) => volumen([[0,.012,1.672,.097,.105],[0,.012,1.672 + alto*.75,.090,.097],
    [0,.012,1.672 + alto,.062,.068]], color);
  switch (a.gorro) {
    case "gorra": {
      const gorra = volumen([[0,.006,1.666,.096,.107],[0,.006,1.674,.098,.109],
        [0,.006,1.708,.096,.105],[0,.008,1.735,.084,.092],
        [0,.010,1.755,.062,.068],[0,.011,1.767,.026,.031]],c.camisa,24);
      gorra.acabado = "tela";
      gorra.sombraAros = [.68,.95,1,1,1,.96];
      // Secciones transversales para que la visera conserve su curva de perfil.
      const visera = pielDeAnillos(Array.from({length:21},(_,i): Vector[] => {
        const t = (i-10)/10, x = .078*t, z = 1.679-.012*t*t;
        const raiz = -.093+.042*t*t, borde = -.102-.086*Math.sqrt(1-.98*t*t);
        return [[x,raiz,z],[x,borde,z-.004],[x,borde,z-.010],[x,raiz,z-.006]];
      }),c.camisa);
      visera.anilloSuave = undefined;
      piezas.push(gorra,visera);
      break;
    }
    case "sombrero vueltiao": {
      const fibra = "#e5d6b2", oscuro = "#29221e";
      // Cada vuelta comparte el contorno de la anterior. Las dos caras del
      // ala suben levemente a los lados y se unen en el ribete exterior.
      const aro = (r: number, z: number) => Array.from({length:48},(_,i): Vector => {
        const t = i*Math.PI/24, x = Math.cos(t);
        return [r*x,.012+r*Math.sin(t),z+.017*x*x*((r-.095)/.12)**2];
      });
      const franja = (a: Vector[], b: Vector[], color: string) => {
        const f = pielDeAnillos([a,b],color);
        f.tejidoSombrero="ala";
        f.caras.splice(0,2);
        f.anilloSuave = undefined;
        piezas.push(f);
      };
      const radios = [.095,.119,.13,.14,.156,.176,.183,.197,.205,.215];
      const arriba = radios.map(r=>aro(r,1.697));
      const abajo = radios.map(r=>aro(r,1.691));
      for (let i=1;i<radios.length;i++) {
        const tono = i%2 ? fibra : oscuro;
        franja(arriba[i],arriba[i-1],tono);
        franja(abajo[i-1],abajo[i],tono);
      }
      franja(abajo[radios.length-1],arriba[radios.length-1],oscuro);
      // Copa y cinta comparten bordes sin cilindros superpuestos.
      const copaVuelta = volumen([baseVueltiao,[0,.006,1.672,.099,.109],
        [0,.006,1.686,.101,.111],[0,.006,1.697,.102,.112],
        [0,.006,1.723,.1,.11],[0,.008,1.748,.096,.105],
        [0,.01,1.766,.093,.101],[0,.01,1.786,.084,.092],[0,.01,1.797,.066,.074]],fibra,32);
      const cinta = copaVuelta.caras.splice(2+3*32,32);
      if (a.cabello !== "sin cabello") copaVuelta.caras.shift();
      piezas.push({...copaVuelta,anilloSuave:undefined,tejidoSombrero:"copa"},
        {vertices:copaVuelta.vertices,caras:cinta,color:oscuro,tejidoSombrero:"cinta"});
      break;
    }
    case "sombrero de ala":
      piezas.push(disco(.012,1.688,.165,.170,.009,"#2b2a28"), copa(.120,"#2b2a28"),
        volumen([[0,.012,1.699,.098,.106],[0,.012,1.716,.095,.103]], "#5b4636"));
      break;
    case "boina":
      piezas.push(volumen([[0,.012,1.676,.098,.105],[0,.004,1.733,.114,.120],[0,.004,1.768,.056,.058]], "#2f3136"));
      break;
  }
  if (a.gafas) {
    // Dos lentes de esquinas redondas que siguen la curva de la cara, su aro, el puente y las patillas.
    const montura = "#18191b", n=28;
    for (const lado of [-1,1]) {
      const borde=(margen:number,y:number)=>Array.from({length:n},(_,i):Vector=>{
        const t=i*2*Math.PI/n, c=Math.cos(t), s=Math.sin(t);
        const x=.0345+(.0225+margen)*Math.sign(c)*Math.abs(c)**.72;
        const z=1.6385+(.0172+margen)*Math.sign(s)*Math.abs(s)**.78-(s<0 ? .002*c : 0);
        return [lado*x,y+4.5*x*x,z];
      });
      const unir=(filas:Vector[][],color:string,tapas:boolean,material?:Pieza["material"]):Pieza=>{
        const caras:number[][]=[];
        for(let k=0;k<filas.length-1;k++) for(let i=0;i<n;i++){
          const j=(i+1)%n,c=[k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i];
          caras.push(lado>0 ? c : c.reverse());
        }
        if(tapas){
          const a=Array.from({length:n},(_,i)=>i),b=a.map(i=>i+(filas.length-1)*n);
          caras.push(lado>0 ? a.reverse() : a,lado>0 ? b : b.reverse());
        }
        return {vertices:filas.flat(),caras,color,material};
      };
      piezas.push(unir([borde(0,-.1125),borde(0,-.1140)],"#20252b",true,"laca"),
        unir([borde(-.0006,-.1115),borde(.0026,-.1115),borde(.0026,-.1158),borde(-.0006,-.1158),borde(-.0006,-.1115)],montura,false),
        tramo([lado*.0585,-.0985,1.6455],[lado*.0738,.0015,1.6440],.0024,.0018,montura),
        tramo([lado*.0738,.0015,1.6440],[lado*.0700,.030,1.6300],.0018,.0014,montura));
    }
    piezas.push(tramo([-.0125,-.1135,1.6440],[.0125,-.1135,1.6440],.0021,.0021,montura));
  }
  for (const p of piezas.slice(desdeTocado)) p.tocado = true;
  return piezas;
}

/** Perfiles del torso (cadera a cuello) y de cada pierna de pie, según la silueta. */
const torsoHombre: Anillo[] = [[0,.077,.915,.166,.112],[0,.072,.98,.164,.116],
  [0,.068,1.10,.149,.108],[0,.058,1.24,.170,.121],[0,.055,1.32,.189,.129],
  [0,.059,1.390,.201,.123],[0,.060,1.430,.206,.116],[0,.058,1.452,.191,.107],
  [0,.054,1.467,.160,.095],[0,.048,1.477,.122,.081],[0,.041,1.484,.080,.067]];
const torsoMujer: Anillo[] = [[0,.077,.915,.179,.112],[0,.073,.97,.172,.112],
  [0,.068,1.10,.128,.096],[0,.058,1.20,.140,.108],[0,.050,1.28,.160,.134],[0,.056,1.33,.170,.124],
  [0,.058,1.390,.181,.116],[0,.059,1.430,.182,.109],[0,.058,1.452,.168,.100],
  [0,.054,1.467,.142,.089],[0,.048,1.477,.109,.076],[0,.041,1.484,.072,.062]];
/** El trapecio sube por los lados y la nuca: la camisa llega más arriba atrás que bajo el mentón. */
const alzarTrapecio = ([x,y,z]: Vector): Vector => {
  const t = Math.min(1,Math.max(0,(z-1.425)/.059)), u = Math.min(1,Math.max(-1,(y-.041)/.066));
  return [x,y,z+t*t*(3-2*t)*(.022+.020*u)];
};
const piernaHombre = (lado: number, pie: number, paso: number): Anillo[] => [[pie,paso+.032,.071,.045,.052],[pie,paso+.032,.29,.056,.065],
  [lado*.112,paso+.008,.50,.061,.072],[lado*.098,.062,.74,.079,.094],
  [lado*.084,.074,.90,.086,.106],[lado*.075,.080,1.00,.079,.090]];
const piernaMujer = (lado: number, pie: number, paso: number): Anillo[] => [[pie,paso+.032,.071,.039,.045],[pie,paso+.032,.29,.050,.058],
  [lado*.108,paso+.008,.50,.055,.065],[lado*.104,.062,.74,.080,.091],
  [lado*.095,.074,.90,.092,.105],[lado*.087,.080,1.00,.085,.090]];
/** Bajo la falda la pierna termina justo en el ruedo: así ninguna tapa interior se asoma por la tela. */
const piernaBajoFalda = (lado: number, pie: number, paso: number, mujer: boolean): Anillo[] =>
  [...(mujer ? piernaMujer : piernaHombre)(lado, pie, paso).slice(0, 2), [lado*.112,paso+.012,.445,.058,.068]];

// La sección gira con la pierna. El eje lateral permanece fijo incluso
// cuando el músico adelanta el pie para tocar el cajón.
function piernaSentada(cadera:Vector, rodilla:Vector, tobillo:Vector, falda:boolean,
                       mujer:boolean, tela:string, color:string):Pieza[] {
  const muslo=unidad(restar(rodilla,cadera)), tibia=unidad(restar(tobillo,rodilla));
  const lateral=unidad(cruz(muslo,tibia));
  const filas:Vector[][]=[];
  const seccion=(p:Vector,eje:Vector,ancho:number,fondo:number)=>{
    const radial=cruz(eje,lateral);
    filas.push(Array.from({length:12},(_,j)=>{
      const a=j*Math.PI/6;
      return sumar(p,sumar(escalar(lateral,ancho*Math.cos(a)),escalar(radial,fondo*Math.sin(a))));
    }));
  };
  const extra=falda ? .005 : 0;
  seccion(cadera,muslo,.095+extra,.098);
  seccion(sumar(cadera,escalar(muslo,.08)),muslo,.094+extra,.094);
  // Curva de la rodilla con tangentes de entrada y salida alineadas.
  const antes=sumar(rodilla,escalar(muslo,-.128)), despues=sumar(rodilla,escalar(tibia,.128));
  for(let i=0;i<=6;i++){
    const t=i/6, s=1-t;
    const p=sumar(rodilla,sumar(escalar(restar(antes,rodilla),s*s),escalar(restar(despues,rodilla),t*t)));
    const eje=unidad(sumar(escalar(muslo,s),escalar(tibia,t)));
    seccion(p,eje,.082-.017*t+extra,.083-.018*t+.009*Math.sin(Math.PI*t)+extra);
  }
  const corte=filas.length-1;
  const pantorrilla=mujer ? .062 : .068;
  // Pierna descubierta: pantorrilla y tobillo reales, los mismos de quien va de pie con falda.
  for(const [t,r,f] of falda ? [[.33,.054,.062],[.47,.056,.066],[.64,.049,.057],[.80,.038,.046],[.91,.035,.043],[1.03,.035,.043]] : [[.35,pantorrilla,pantorrilla*1.12],[.49,pantorrilla*.97,pantorrilla*1.07],
    [.76,.048,.052],[.91,.045,.047],[.96,.048,.05],[1,.046,.049]]){
    seccion(sumar(rodilla,escalar(restar(tobillo,rodilla),t)),tibia,r,f);
  }
  if(falda) {
    // La piel empieza por dentro de la tela, sobre la rodilla: desde abajo no se ve el corte.
    const dentro=filas.slice(corte-3,corte).map(f=>{ const c=escalar(f.reduce(sumar),1/f.length); return f.map(p=>sumar(escalar(c,.14),escalar(p,.86))); });
    return [{...pielDeAnillos(filas.slice(0,corte+1),tela),piernaFlexionada:true},pielDeAnillos([...dentro,...filas.slice(corte)],color)];
  }
  const pierna=pielDeAnillos(filas,color);
  pierna.piernaFlexionada=true;
  pierna.sombraAros=[.78,.91,1,1,1,1,.99,.97,.93,.98,1,.98,.88,1,.83];
  return [pierna];
}

export function prepararFigura(pose: Omit<PoseHumana,"brazos">) {
  const apariencia = aparienciaCompleta(pose.apariencia), c = colores(pose.apariencia);
  const { piel, camisa } = c;
  const mujer = apariencia.silueta === "mujer", prenda = apariencia.prenda;
  const piernas: { cadera: Vector; rodilla: Vector; tobillo: Vector }[] = [];
  // Con falda o vestido la tela cubre hasta la rodilla y debajo se ve la pierna.
  const conFalda = prenda !== "pantalón";
  const tela = prenda === "vestido" ? camisa : c.pantalon, pantalon = conFalda ? piel : c.pantalon;
  const bajada = pose.sentado ? pose.bajada ?? 0 : 0, avance = pose.sentado ? pose.avancePies ?? 0 : 0;
  const piezas: Pieza[] = [];
  for (const lado of [-1,1]) {
    const cajon=pose.gesto==="cajon";
    const pie = lado * (cajon ? .280 : .137), paso = lado * .043;
    const basePie = piezas.length;
    const zapato=volumen([[pie,paso-.006,0,.0482,.13],[pie,paso-.006,.006,.0529,.135],
      [pie,paso-.006,.021,.0529,.135],[pie,paso-.006,.024,.0506,.132],
      [pie,paso-.006,.039,.0521,.133],[pie,paso,.055,.0506,.124],
      [pie,paso+.022,.080,.0450,.096],[pie,paso+.040,.101,.0379,.062]],c.zapatos,16);
    zapato.sombraAros=[.55,.78,.8,.52,1,1,.96,.75];
    zapato.cuero=true;
    piezas.push(zapato);
    const propia=pose.sentado ? pose.piernas?.[lado>0 ? 0 : 1] : undefined;
    if (propia) {
      const cadera: Vector = [lado*.092,.084,.648 - bajada], a=(propia.giro ?? 0)*lado*Math.PI/180, [px,py,pz]=propia.pie;
      piezas[basePie].vertices = piezas[basePie].vertices.map(([x,y,z]): Vector => {
        const u=x-pie, v=y-paso;
        if (propia.inclinacion) {
          const c = Math.cos(propia.inclinacion), n = Math.sin(propia.inclinacion);
          return [px+u,py+v*c+z*n,pz-v*n+z*c];
        }
        return [px+u*Math.cos(a)-v*Math.sin(a),py+u*Math.sin(a)+v*Math.cos(a),pz+z];
      });
      const tobillo:Vector=[px-.034*Math.sin(a),py+.034*Math.cos(a),pz+.085];
      if (propia.inclinacion) {
        const c = Math.cos(propia.inclinacion), n = Math.sin(propia.inclinacion);
        tobillo[1] = py+.034*c+.085*n;
        tobillo[2] = pz-.034*n+.085*c;
      }
      piernas.push({cadera,rodilla:propia.rodilla,tobillo});
      if(pose.detallePiernas) piezas.push(...piernaSentada(cadera,propia.rodilla,tobillo,conFalda,mujer,tela,pantalon));
      else piezas.push(tramo(cadera,propia.rodilla,conFalda ? .099 : .095,conFalda ? .077 : .072,conFalda ? tela : pantalon),
        tramo(propia.rodilla,tobillo,mujer ? .062 : .068,.052,pantalon));
      continue;
    }
    if (pose.sentado) {
      // El borde inferior del muslo descansa sobre el cojín a 0,549 m.
      // En el cajón las rodillas abren para que los antebrazos bajen entre ellas con el codo suelto.
      const cadera: Vector = [lado*.092,.084,.648 - bajada], rodilla: Vector = [lado*(cajon ? .290 : .145),cajon ? -.170 : -.205,pose.alturaRodillas ?? .625];
      piezas[basePie].vertices = piezas[basePie].vertices.map(v => sumar(v,[0,-.20-avance,0]));
      const tobillo:Vector=[pie,paso-.166-avance,.085];
      piernas.push({cadera,rodilla,tobillo});
      // Para las colisiones convexas se necesitan dos volúmenes independientes.
      if(pose.detallePiernas) piezas.push(...piernaSentada(cadera,rodilla,tobillo,conFalda,mujer,tela,pantalon));
      else piezas.push(tramo(cadera,rodilla,conFalda ? .099 : .095,conFalda ? .077 : .072,conFalda ? tela : pantalon),
        tramo(rodilla,tobillo,mujer ? .062 : .068,.052,pantalon));
      continue;
    }
    const perfil=conFalda ? piernaBajoFalda(lado, pie, paso, mujer) : (mujer ? piernaMujer : piernaHombre)(lado, pie, paso);
    if(pose.postura?.apoyo){
      // El tobillo entra en la boca del zapato y se ensancha hacia la pantorrilla.
      perfil[0]=[pie,paso+.034,.083,conFalda ? .035 : .047,conFalda ? .043 : .057];
      if(conFalda){
        perfil[1]=[pie,paso+.034,.235,.049,.057];
        perfil[2]=[pie,paso+.034,.466,.056,.060];
        perfil.splice(1,0,[pie,paso+.034,.126,.036,.044]);
        perfil.splice(3,0,[pie,paso+.034,.333,.057,.066]);
      }
    }
    const pierna=volumen(perfil,pantalon);
    const postura=pose.postura;
    if(postura?.apoyo){
      const n=pierna.anilloSuave!;
      const centros=perfil.map(([x,y,z]):Vector=>[x,y,z]);
      pierna.vertices=pierna.vertices.map((v,j)=>apoyarPierna(v,lado,postura,centros[Math.floor(j/n)]));
    }
    piezas.push(pierna);
    if(!conFalda) piezas.at(-1)!.prenda="pantalon";
  }
  if (conFalda && !pose.sentado) {
    // Falda en campana, de la cintura a la rodilla, por fuera de las piernas.
    piezas.push(volumen(mujer
      ? [[0,.066,.45,.240,.172],[0,.068,.62,.228,.162],[0,.072,.80,.210,.146],[0,.076,.93,.192,.124],[0,.072,1.02,.165,.112]]
      : [[0,.066,.45,.230,.170],[0,.068,.62,.218,.162],[0,.072,.80,.202,.150],[0,.076,.93,.186,.136],[0,.072,1.02,.178,.128]], tela));
  }
  const inicioTorso = piezas.length;
  // Con falda de pie, el torso nace en la cintura de la falda y no por dentro de ella.
  const torso = mujer ? torsoMujer : torsoHombre;
  piezas.push(volumen(conFalda && !pose.sentado
    ? [[0,.071,1.0, mujer ? .158 : .163, mujer ? .106 : .117], ...torso.filter(a => a[2] > 1.0)] : torso, camisa));
  piezas[piezas.length-1].acabado = "tela";
  piezas.at(-1)!.prenda="camisa";
  piezas.at(-1)!.vertices=piezas.at(-1)!.vertices.map(alzarTrapecio);

  const ribete = "#" + (camisa.slice(1).match(/../g) ?? []).map(hex =>
    Math.round(parseInt(hex, 16) * .68).toString(16).padStart(2, "0")).join("");
  const craneo: Anillo[] = apariencia.cabello === "sin cabello"
    ? [[0,.008,1.676,.090,.097],[0,.010,1.700,.083,.090],[0,.013,1.722,.068,.075],[0,.015,1.738,.046,.052],[0,.016,1.747,.022,.026],[0,.016,1.749,.004,.005]]
    : [[0,.001,1.651,.090,.099],[0,.003,1.660,.089,.098],[0,.006,1.669,.087,.096],[0,.007,1.676,.084,.094]];
  const menton = pose.conBoquilla ? .007 : 0;
  // Una sola malla desde el cuello hasta la frente. La nuca asciende
  // detrás de la mandíbula y el mentón se proyecta hacia el micrófono.
  const perfilCara: Anillo[] = [[0,.036,1.489,.055,.059],[0,.032,1.496,.051,.058],
    [0,.025,1.501,.048,.059],[0,.014,1.505,.047,.068],
    [0,.004+menton,1.511,.048,.084],
    [0,-.014+menton,1.524,mujer ? .043 : .048,.080],
    [0,-.009+menton,1.542,mujer ? .054 : .060,.088],
    [0,-.008+menton,1.563,mujer ? .063 : .067,.091],[0,-.007+menton,1.581,mujer ? .075 : .077,.093],
    [0,-.006,1.598,.085,.095],[0,-.004,1.610,.088,.096],
    [0,-.003,1.624,.089,.097],[0,-.002,1.642,.091,.100], ...craneo];
  facciones[apariencia.rostro].ancho.forEach((mm,i)=>perfilCara[i+4][3]+=mm/1000);
  const accesorios = cabezaYAccesorios(apariencia,c,pose);
  const pelo = apariencia.gorro === "ninguno" && apariencia.cabello !== "sin cabello"
    ? accesorios.find(p => p.acabado === "pelo") : undefined;
  const ladosCara = pelo?.anilloSuave ?? 28;
  const rostro = volumen(perfilCara, piel, ladosCara);
  const {sonrie:sonrisa,concentrado,canta}=expresionFacial(apariencia,pose);
  // Proyectar los pómulos a ambos lados de la nariz sin mover la embocadura.
  for (const [i,v] of rostro.vertices.entries()) {
    const [x,y,z] = v;
    const mejilla = Math.exp(-(((Math.abs(x)-.054)/.020)**2+((z-1.613)/.017)**2));
    // Bajo el pómulo, la mejilla se recoge hacia la quijada.
    const hondo = Math.exp(-(((Math.abs(x)-.060)/.022)**2+((z-1.574)/.022)**2));
    if (y < 0) {
      const orbita=Math.exp(-(((Math.abs(x)-facciones[apariencia.rostro].ojos)/.021)**2+((z-1.632)/.013)**2));
      const arco=Math.exp(-(((Math.abs(x)-.032)/.029)**2+((z-1.65)/.009)**2));
      v[1]+=.0016*orbita-.002*arco-(sonrisa ? .0045 : .0030)*mejilla+.0060*hondo;
      if(sonrisa) v[2]+=.0038*mejilla;
      if(concentrado) v[2]-=.0019*arco;
      if(canta) v[2]-=.004*Math.exp(-(((z-1.533)/.02)**2+(x/.052)**2));
    }
    // Perfilar el ángulo de la mandíbula sin retraer la zona de la boquilla.
    if(z<1.59){
      const mandibula=Math.exp(-(((z-1.54)/.029)**2));
      v[0]*=1-mandibula*(mujer ? .095 : .045);
      v[2]+=.007*mandibula*(x/.075)**2;
      if(y<0) v[1]-=.004*mandibula*Math.exp(-((x/.033)**2));
    }
    if (z >= 1.497 && z <= 1.581 && y > 0) {
      // Mantener la nuca convexa mientras el arco anterior forma el mentón.
      const [,centroY,,,radioY] = perfilCara[Math.floor(i/ladosCara)];
      const nuca = y/(centroY+radioY);
      const fondo = centroY+radioY;
      v[1] += (.091-fondo)*nuca*nuca;
      v[2] += .011*nuca*Math.max(0,1-Math.abs(z-1.524)/.027);
    }
  }
  rostro.acabado = "rostro";
  rostro.sombraAros = [.93,.88,.82,.81,.87,.96,1,1,1,1,1,.97,1,1,1];
  if (apariencia.cabello !== "sin cabello") rostro.caras.splice(1,1);
  // Borde levantado: rodea el cuello sin que la piel asome por delante de la tela.
  const [anchoBorde,fondoBorde]=mujer ? [.064,.064] : [.070,.071];
  const cuello=volumen([[0,.041,1.484,mujer ? .072 : .080,mujer ? .062 : .067],
    [0,.040,1.488,anchoBorde+.003,fondoBorde+.002],[0,.038,1.497,anchoBorde,fondoBorde],
    [0,.038,1.4995,anchoBorde-.003,fondoBorde-.003],[0,.038,1.496,anchoBorde-.007,fondoBorde-.007],perfilCara[0]],ribete,ladosCara);
  cuello.vertices=cuello.vertices.map(alzarTrapecio);
  cuello.vertices.splice(-ladosCara,ladosCara,...rostro.vertices.slice(0,ladosCara));
  cuello.sombraAros=[.85,1,1.02,1.04,.70,.60];
  cuello.caras.splice(1,1);
  cuello.unionCuello="fin";
  rostro.caras.shift();
  rostro.unionCuello="inicio";
  piezas.push(cuello);
  if (pelo) {
    // Repartir las filas de la frente hasta alcanzar la raíz exacta de cada mechón.
    const base = rostro.vertices.length - 5*ladosCara;
    for (let j=0;j<ladosCara;j++) {
      const raiz = pelo.vertices[j], frente = rostro.vertices[base+j];
      // El pelo gana volumen a partir del segundo anillo. La raíz sigue el
      // cráneo, sin llevar el contorno de los rizos a la piel de las sienes.
      const t=2*Math.PI*j/ladosCara;
      raiz[0]=.091*Math.cos(t);
      raiz[1]=.002+.100*Math.sin(t);
      const nuca=Math.max(0,Math.sin(t));
      if(nuca>0){
        const descenso=.047*nuca*nuca;
        for(let k=0;k<5;k++) rostro.vertices[base-k*ladosCara+j][2]-=descenso*(1-k/5);
        raiz[2]-=descenso;
        pelo.vertices[j+ladosCara][2]-=descenso*.82;
      }
      raiz[2] = Math.max(raiz[2],frente[2]+.002);
      const delta = restar(raiz,frente);
      for (let k=1;k<4;k++) rostro.vertices[base+j+k*ladosCara] = sumar(frente,escalar(delta,k/4));
      rostro.vertices[base+j+4*ladosCara] = raiz;
    }
    rostro.unionSien = "fin";
    pelo.unionSien = "inicio";
  }
  const abajo=(pose.postura?.descenso ?? 0)>8;
  rostro.cabeza={apariencia,neutros:rostro.vertices.slice(),gesto:{canta,sonrie:sonrisa,concentrado:!!concentrado,viento:!!pose.conBoquilla,
    mirada:[pose.gesto==="cuerdas" ? .0006 : 0,abajo ? -.00115 : concentrado ? -.00045 : 0]}};
  piezas.push(rostro,...accesorios);

  const postura=pose.postura;
  if(postura?.complexion) {
    piezas[inicioTorso].vertices = piezas[inicioTorso].vertices.map(([x,y,z]) => {
      const d = volumenTorso(x,z,postura.complexion!);
      return [x*(1+d), y+(y-.06)*d*.75, z];
    });
  }
  if(postura){
    if(!pose.sentado) for(let i=0;i<inicioTorso;i++){
      const pierna=piezas[i];
      const lado=i<2 ? -1 : 1;
      if(postura.apoyo && (i===1 || i===3)) continue;
      // En la falda, orientar el ruedo por los centros de ambas rodillas
      // ya colocadas. La cintura conserva el giro de la pelvis.
      if(postura.apoyo && i===4){
        const [a,b]=[piezas[1],piezas[3]].map(q=>{
          const m=q.anilloSuave!;
          return escalar(q.vertices.slice(-m).reduce(sumar),1/m);
        });
        const medio=escalar(sumar(a,b),.5);
        const eje=unidad(restar(b,a)), fondo:Vector=[-eje[1],eje[0],0];
        const radio=Math.hypot(...restar(b,a))*.5+.083;
        const camisa=piezas[inicioTorso], n=pierna.anilloSuave!;
        pierna.vertices=pierna.vertices.map((v,j)=>{
          if(j>=pierna.vertices.length-n) return inclinarTorso(camisa.vertices[j%n],postura);
          const cintura=inclinarTorso(v,postura);
          const vuelo=Math.max(0,(.90-v[2])/.45);
          const ancho=mujer ? .240 : .230;
          const borde=sumar([medio[0],medio[1],v[2]],sumar(escalar(eje,radio*v[0]/ancho),escalar(fondo,v[1]-.066)));
          return sumar(cintura,escalar(restar(borde,cintura),vuelo));
        });
        continue;
      }
      pierna.vertices=pierna.vertices.map(v=>{
        if(i<4) return apoyarPierna(v,lado,postura);
        // Abrir el ruedo sobre la pierna adelantada y cerrar en la cintura.
        const vuelo=Math.max(0,(.87-v[2])/.42);
        const cintura=inclinarTorso(v,postura);
        return [cintura[0]+vuelo*(v[0]*postura.separacion-.42*postura.cadera),
          cintura[1]+vuelo*(v[0]*postura.paso*2-.055),cintura[2]];
      });
    }
    for(const pieza of piezas.slice(inicioTorso)){
      if(pieza===cuello || pieza.prenda==="camisa"){
        pieza.vertices=pieza.vertices.map(v=>inclinarTorso(v,postura));
      } else {
        // La mandíbula y los accesorios se mueven con el cráneo. Solo las
        // primeras filas de la garganta interpolan hasta la costura del cuello.
        pieza.vertices=pieza.vertices.map((v,j)=>orientarCabeza(v,postura,
          pieza===rostro ? ([0,.08,.24,.48,.76,.93][Math.floor(j/ladosCara)]??1) : 1));
      }
    }
  }
  if (pose.sentado) {
    for (const p of piezas.slice(inicioTorso)) p.vertices = p.vertices.map(([x,y,z]) => [x,y,Math.max(.58,z-.39)-bajada]);
  }
  const [sx,sy,sz] = pose.escala;
  const transformar = ([x,y,z]: Vector): Vector => [x*sx + pose.origen[0], y*sy + pose.origen[1], z*sz];
  for (const pieza of piezas) pieza.vertices = pieza.vertices.map(transformar);
  return {piezas,transformar,apariencia,c,bajada,postura,sz,piel,ribete,zapatos:piezas.filter(p=>p.cuero).slice(0,2).reverse(),piernas:piernas.reverse().map(p=>({cadera:transformar(p.cadera),rodilla:transformar(p.rodilla),tobillo:transformar(p.tobillo)}))};
}

export const coronillaNeutra:Vector=[0,.011,1.75];

export function figuraHumana(pose: PoseHumana, base=prepararFigura(pose)) {
  const {piezas,transformar,apariencia,c,bajada,postura,sz,piel,ribete}=base;
  const manos: Pieza[] = [], porMano: Pieza[][] = [], hombros: Vector[] = [];
  for (const [i,lado] of [1,-1].entries()) {
    const hombro = transformar(puntoHombro(lado,apariencia,pose.sentado,bajada,postura));
    const { mano, codo, muñeca = mano } = pose.brazos[i];
    const [brazo, antebrazo, , codoRedondo] = segmentosDelBrazo(hombro,codo,muñeca,sz,c);
    const perfilar = (pieza: Pieza, t: number, factor: number, copa = false) => {
      const inicio = pieza.vertices.slice(0, 10), fin = pieza.vertices.slice(10);
      const medio = inicio.map((v,j) => sumar(v,escalar(restar(fin[j],v),t)));
      const centro = escalar(medio.reduce(sumar), .1);
      const filas = [inicio, medio.map(v => sumar(centro,escalar(restar(v,centro),factor))), fin];
      if (copa) {
        // El deltoides y la manga comparten perfil. La parte alta se recoge
        // hacia la clavícula para evitar un escalón al levantar el brazo.
        const direccion = unidad(restar(codo,hombro));
        const aro = (distancia: number, radio: number, haciaCuello: number) => {
          const p = sumar(hombro,escalar(direccion,distancia*sz));
          p[0] -= lado*haciaCuello*sz;
          // La copa cubre el punto alto del hombro aunque el brazo suba.
          p[2] += BAJO_ACROMION*sz*Math.max(0,Math.min(1,(.080-distancia)/.115));
          return inicio.map(v => sumar(p,escalar(restar(v,hombro),radio)));
        };
        // Con el radio completo del brazo la copa queda inflada: se afina, y más en la mujer.
        const fino = apariencia?.silueta === "mujer" ? .88 : .96;
        filas.splice(0,1,aro(-.040,.22*fino,.046),aro(-.034,.54*fino,.036),
          aro(-.020,.80*fino,.024),aro(.004,.95*fino,.012),aro(.038,1.01*fino,.004),aro(.080,.99*fino,0));
      }
      // Pliegues oblicuos que se comprimen en el codo y se suavizan hacia el puño.
      const origen = escalar(inicio.reduce(sumar),.1);
      const recorrido = restar(escalar(fin.reduce(sumar),.1),origen);
      const pliegue = (t: number, relieve: number) => inicio.map((v,j) => {
        const fase = j*Math.PI/5 + lado*(copa ? .6 : -.4);
        const altura = t + .028*Math.sin(fase);
        const p = sumar(v,escalar(restar(fin[j],v),altura));
        const centroFila = sumar(origen,escalar(recorrido,altura));
        return sumar(p,escalar(restar(p,centroFila),relieve*(.72+.28*Math.cos(fase))));
      });
      if (copa) filas.splice(-1,0,pliegue(.77,.02),pliegue(.825,-.045),pliegue(.88,.035));
      else {
        filas.splice(1,0,pliegue(.09,.035),pliegue(.16,-.035),pliegue(.23,.045));
        filas.splice(-1,0,pliegue(.71,.04),pliegue(.78,-.035),pliegue(.85,.065));
      }
      // Redondear el extremo exterior de cada manga alrededor del codo.
      const extremo = copa ? fin : inicio;
      const eje = unidad(copa ? recorrido : escalar(recorrido,-1));
      const curva = (t: number) => extremo.map(v => sumar(codo,
        sumar(escalar(restar(v,codo),Math.cos(t)*.88),escalar(eje,.046*sz*Math.sin(t)))));
      const borde = [.38,.76,1.14,1.49].map(curva);
      if (copa) filas.push(...borde);
      else filas.unshift(...borde.reverse());
      const tela = pielDeAnillos(filas, pieza.color);
      tela.sombraAros = filas.map((_,i) => {
        const d = copa ? filas.length-1-i : i;
        return d < 4 ? .87 + .03*d : d === 6 ? .84 : 1;
      });
      return tela;
    };
    const puno = sumar(codo,escalar(restar(muñeca,codo),.72));
    const { antebrazo: pielBrazo, palma } = modelarMano(pose.brazos[i], lado, sz*MANO, piel, pose.gesto ?? "agarre");
    const superior = perfilar(brazo,.52,apariencia?.silueta === "mujer" ? .95 : 1,true), inferior = perfilar(antebrazo,.34,1.065);
    superior.manga = "brazo";
    inferior.manga = "antebrazo";
    piezas.push(superior, codoRedondo, inferior,
      tramo(sumar(codo,escalar(restar(muñeca,codo),.65)),puno,.040*sz,.038*sz,ribete), pielBrazo);
    if (pose.gesto === "teclas" || pose.gesto === "parche") {
      const radio = pose.gesto === "teclas" ? .12 : .16;
      for (const p of palma) p.apoyoMano = radio;
      pielBrazo.apoyoMano = radio;
    }
    manos.push(...palma);
    porMano.push(palma); hombros.push(hombro);
  }
  const referencia=(p:Vector)=>{
    const v=postura ? orientarCabeza(p,postura) : p;
    return transformar([v[0],v[1],v[2]-(pose.sentado ? .39+bajada : 0)]);
  };
  const boca = referencia([0,-.098,1.575]), coronilla = referencia(coronillaNeutra);
  // La persona modelada toma de aquí la postura: solo lee articulaciones y contactos.
  const eje: Vector = [0,.054,.93], cintura = postura ? inclinarTorso(eje,postura) : eje;
  const juntas: Juntas = { s: sz, sentado: Boolean(pose.sentado), apariencia: pose.apariencia, gesto: pose.gesto ?? "agarre", conBoquilla: Boolean(pose.conBoquilla), modelo: pose.modelo, postura,
    zapatos: base.zapatos, piernas: base.piernas, hombros, codos: pose.brazos.map(b => [...b.codo] as Vector), muñecas: pose.brazos.map(b => [...(b.muñeca ?? b.mano)] as Vector), manos: porMano,
    boca: [...boca], coronilla: [...coronilla], frente: referencia([0,-.198,1.575]), pelvis: transformar([cintura[0],cintura[1],cintura[2]-(pose.sentado ? .39+bajada : 0)]) };
  return { cuerpo: piezas, manos, boca, coronilla, juntas };
}

export function puntoHombro(lado:number,apariencia:Apariencia|undefined,sentado=false,bajada=0,postura?:PosturaEscena):Vector{
  const base:Vector=[lado*distanciaHombro(apariencia),.054,1.430-BAJO_ACROMION];
  const v=postura ? inclinarTorso(base,postura) : base;
  return [v[0],v[1],v[2]-(sentado ? .39+bajada : 0)];
}

// Trabajar en las secciones de la prenda para que los pliegues roten con el músico.
function vestirPrenda(p:Pieza,alturaBorde?:number,cintura?:string):Pieza {
  const n=p.anilloSuave!;
  const filas:Vector[][]=[], luz:number[]=[];
  const centro=(f:Vector[])=>escalar(f.reduce(sumar),1/n);
  for(let i=0;i<p.vertices.length;i+=n){
    const a=p.vertices.slice(i,i+n), b=p.vertices.slice(i+n,i+2*n);
    if(p.prenda==="camisa" && cintura && i<2*n){
      // Al sentarse la tela recoge el vientre por encima del muslo.
      // El perfil inferior corresponde al pantalón o la falda.
      filas.push(a);
      luz.push(.75);
      if(i===n){
        const c=centro(b);
        for(const [t,r,sombra] of [[.68,.96,.91],[.91,.96,.68],[.93,1.025,.73],[.97,1.044,1.02]]){
          filas.push(a.map((v,j)=>{
            const angulo=j*2*Math.PI/n;
            const u=t-.08*Math.cos(angulo)**2+.013*Math.sin(4*angulo);
            return sumar(sumar(v,escalar(restar(b[j],v),u)),escalar(restar(b[j],c),r-1));
          }));
          luz.push(sombra);
        }
      }
      continue;
    }
    if(p.prenda==="pantalon"){
      // Recoger el pantalón bajo el dobladillo, evitando que salga por la camisa.
      const c=centro(a), r=!b.length ? .42 : i+2*n===p.vertices.length ? .62 : 1;
      if(alturaBorde!==undefined && b.length && c[2]<alturaBorde && b[0][2]>=alturaBorde){
        // Terminar la parte visible del pantalón justo bajo el borde real de
        // la camisa. Una cara larga que lo atraviesa se ordenaría por su centro.
        const t=(alturaBorde-c[2])/(b[0][2]-c[2]);
        const borde=a.map((v,j)=>sumar(v,escalar(restar(b[j],v),t)));
        const eje=centro(borde);
        filas.push(a,borde.map(v=>sumar(eje,escalar(restar(v,eje),.87))));
        luz.push(1,.8);
        break;
      }
      filas.push(a.map(v=>sumar(c,escalar(restar(v,c),r))));
      luz.push(i===0 ? .68 : 1);
      // Acumulación de tela sobre el zapato y pliegues detrás de la rodilla.
      if(i<3*n){
        const cb=centro(b);
        const perfil=i===0 ? [[.09,.08],[.19,-.06],[.31,.10],[.46,-.04],[.68,.045]]
          : i===n ? [[.28,.045],[.52,.05],[.78,.012]]
          : [[.10,-.012],[.36,.012],[.72,.016]];
        for(const [t,relieve] of perfil){
          filas.push(a.map((v,j)=>{
            const angulo=2*Math.PI*j/n;
            const u=t+.032*Math.sin(angulo*2+i/n+t*3);
            const eje=sumar(c,escalar(restar(cb,c),u));
            const radial=restar(sumar(v,escalar(restar(b[j],v),u)),eje);
            const peso=i===0 ? .74+.26*Math.sin(angulo+t*5) : .68+.32*Math.sin(angulo);
            return sumar(eje,escalar(radial,1+relieve*peso));
          }));
          luz.push(relieve<0 ? .89 : 1);
        }
      }
      continue;
    }
    filas.push(a);
    luz.push(i===0 ? .76 : 1);
    if(!b.length || i>=3*n) continue;
    const ca=centro(a), cb=centro(b);
    if(Math.hypot(...restar(cb,ca))<.04) continue;
    for(const [t,r] of [[.17,.010],[.31,.022],[.43,-.016],[.58,.012],[.82,0]]){
      filas.push(a.map((v,j)=>{
        const angulo=j*2*Math.PI/n;
        const onda=Math.sin(2*angulo+i/n*.9);
        const u=t+.115*onda;
        const punto=sumar(v,escalar(restar(b[j],v),u));
        const eje=sumar(ca,escalar(restar(cb,ca),u));
        const peso=.54+.46*Math.cos(angulo*3+i/n);
        return sumar(punto,escalar(restar(punto,eje),r*peso+.012*Math.sin(5*angulo+t)));
      }));
      luz.push(r<0 ? .93 : 1);
    }
  }
  return {...p,...pielDeAnillos(filas,p.color),cinturaSentada:p.prenda==="camisa" ? cintura : undefined,sombraAros:luz.length ? luz : undefined};
}

// El banco conserva los tres volúmenes convexos. El visor une las secciones
// que rodean el codo y evita dibujar las tapas interiores superpuestas.
export function unirMangas(piezas: Pieza[]): Pieza[] {
  if (!piezas.some(p => p.manga)) return piezas;
  const alturaBorde=piezas.find(p=>p.prenda==="camisa")?.vertices[0][2];
  const cintura=piezas.find(p=>p.piernaFlexionada)?.color;
  const salida: Pieza[] = [];
  for (let i=0; i<piezas.length; i++) {
    const a = piezas[i], b = piezas[i+2];
    if (a.manga !== "brazo" || b?.manga !== "antebrazo") {
      salida.push(a.prenda ? vestirPrenda(a,alturaBorde,cintura) : a.piernaFlexionada ? {...a,acabado:"tela"} : a);
      continue;
    }
    const n = 10;
    const filas = (p: Pieza) => Array.from({length:p.vertices.length/n},(_,j)=>p.vertices.slice(j*n,(j+1)*n));
    const centro = (f: Vector[]) => escalar(f.reduce(sumar),1/n);
    const perfilar=(f:Vector[],r:number)=>{
      if(r===1) return f;
      const c=centro(f);
      return f.map(v=>sumar(c,escalar(restar(v,c),r)));
    };
    const arriba = filas(a).slice(0,-7).map((f,k)=>perfilar(f,[1,.97,.96,.96,.94,.87,.81][k]??1));
    const abajo = filas(b).slice(8).map((f,k)=>perfilar(f,[.92,.91,.93,.93,1][k]??1));
    const u = arriba[arriba.length-1], v = abajo[0];
    // Alinear las costuras antes de interpolar para no retorcer el tejido.
    const costes = u.map((_,k)=>u.reduce((s,p,j)=>s+Math.hypot(...restar(p,v[(j+k)%n])),0));
    const giro = costes.indexOf(Math.min(...costes));
    const fin = abajo.map(f=>f.map((_,j)=>f[(j+giro)%n]));
    const codo = escalar(a.vertices.slice(-5*n,-4*n).reduce(sumar),1/n);
    const cu = centro(u), cv = centro(v);
    const entrada=unidad(restar(codo,cu)), salidaCodo=unidad(restar(cv,codo));
    const interior=restar(salidaCodo,entrada);
    const flexion=Math.hypot(...interior)*.5;
    const normal=flexion>.001 ? unidad(interior) : [0,0,0] as Vector;
    const curva = (t: number) => u.map((p,j)=>{
      const q = fin[0][j];
      const radial = sumar(escalar(restar(p,cu),1-t),escalar(restar(q,cv),t));
      const eje = sumar(codo,sumar(escalar(restar(cu,codo),(1-t)**3),escalar(restar(cv,codo),t**3)));
      const radio = Math.max(.00001,Math.hypot(...radial));
      const r = (1-t)*Math.hypot(...restar(p,cu))+t*Math.hypot(...restar(q,cv));
      // La parte exterior queda estirada, la cara interior acumula la tela.
      const dentro=Math.max(0,producto(radial,normal)/radio);
      const pliegue=.11*flexion*dentro*Math.sin(7*Math.PI*t+.7*Math.sin(j*Math.PI/5))*Math.sin(Math.PI*t);
      return sumar(eje,escalar(radial,Math.min(1.6,r/radio)*(1-.095*Math.sin(Math.PI*t)**2+pliegue)));
    });
    const doblez=Array.from({length:11},(_,j)=>curva((j+1)/12));
    const tela = pielDeAnillos([...arriba,...doblez,...fin],a.color);
    tela.acabado = "tela";
    tela.sombraAros = [...arriba.map(()=>1),...doblez.map((_,j)=>1-.065*flexion*Math.sin((j+1)*Math.PI/12)),...fin.map((_,k)=>k===2?.88:1)];
    salida.push(tela);
    i+=2;
    // El ribete rodea el puño sin compartir la superficie de la manga.
    const ribete=piezas[i+1];
    if(ribete?.anilloSuave===n && ribete.vertices.length===2*n && piezas[i+2]?.unionMuneca==="fin"){
      const [base,borde]=filas(ribete);
      tela.puno="manga";
      // Transportar el último pliegue de la manga hasta la primera sección
      // del antebrazo. Compartir ambos bordes evita dientes al girar el brazo.
      const pliegue=fin.at(-2)!;
      const piel=piezas[i+2].vertices.slice(0,n);
      const costos=pliegue.map((_,k)=>pliegue.reduce((s,v,j)=>s+Math.hypot(...restar(v,piel[(j+k)%n])),0));
      const salto=costos.indexOf(Math.min(...costos));
      const costura=piel.map((_,j)=>piel[(j+salto)%n]);
      const eje=restar(centro(borde),centro(base));
      const vuelta=(t:number,r:number)=>perfilar(costura,r).map(v=>sumar(v,escalar(eje,t)));
      const banda=pielDeAnillos([pliegue,perfilar(pliegue,1.04).map(v=>sumar(v,escalar(eje,.1))),
        vuelta(-.15,1.21),vuelta(-.04,1.17),vuelta(0,1.08),costura],ribete.color);
      banda.acabado="tela";
      banda.puno="ribete";
      banda.sombraAros=[.72,1,1,1.06,.82,.4];
      salida.push(banda);
      i++;
    }
  }
  return salida;
}

// Solo el dibujo sustituye el segmento final por el puño. La manga
// completa sigue disponible para medir el equipo y comprobar los apoyos.
export function recortarManga(p:Pieza):Pieza {
  const n=p.anilloSuave;
  if(!n || p.puno!=="manga") return p;
  const filas=Array.from({length:p.vertices.length/n-1},(_,i)=>p.vertices.slice(i*n,i*n+n));
  return {...p,...pielDeAnillos(filas,p.color),sombraAros:p.sombraAros?.slice(0,-1)};
}
