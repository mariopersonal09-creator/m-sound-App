import { nuevoPuesto } from "./stage-plot-biblioteca-musicos.ts";
import { limitesMontaje, montajeMusico } from "./stage-plot-equipo.ts";
import { escalar, restar, sumar, type Vector } from "./stage-plot-espacio.ts";
import { objetivoMicro } from "./stage-plot-interpretacion.ts";
import { aparienciaCompleta, type Apariencia, type Elemento, type Interpretacion, type TipoReferencia } from "./stage-plot-modelo.ts";

interface Referencia {
  nombre: string;
  gesto: string;
  extremos: [string,string];
  observar: string;
  giro: number;
  estatura: number;
  segundos: number;
  apariencia: Apariencia;
  ajustes: Interpretacion;
}

export const referencias: Record<TipoReferencia,Referencia> = {
  guitarraClasica: {
    nombre: "Guitarrista clásico", gesto: "Pulsación libre", extremos: ["Apoyo","Salida"],
    observar: "El índice y el anular izquierdos pisan. El medio y el meñique quedan preparados. Elige el dedo de la mano derecha para ensayar su salida.",
    giro: 0, estatura: 1.75, segundos: 1.2,
    apariencia: { piel:"morena", cabello:"ondulado", colorCabello:"negro", barba:"barba corta", corte:"camisa", camisa:"#dde3e4", pantalon:"#c8b69c", zapatos:"#5b3a24", expresion:"concentrada" },
    ajustes: { fase:0, margen:25, micro:"traste12", distancia:25, lateral:5, altura:2 },
  },
  violin: {
    nombre:"Violinista", gesto:"Recorrido del arco", extremos:["Hacia el talón","Hacia la punta"],
    observar:"Sigue el codo derecho y el cruce de la crin con la cuerda. La mano izquierda debe mantener su posición.",
    giro: -25, estatura:1.70, segundos:1.65,
    apariencia: { silueta:"mujer", piel:"trigueña", cabello:"recogido", colorCabello:"negro", rostro:"fino", corte:"chaqueta", camisa:"#d7bccd", pantalon:"#bcc3ce", expresion:"concentrada" },
    ajustes:{ fase:50, margen:35 },
  },
  trompeta: {
    nombre:"Trompetista", gesto:"Expansión del tórax", extremos:["Soplo","Expansión"],
    observar:"Comprueba el apoyo de la copa en los labios y la altura de los codos al expandirse el torso. El gesto representa la respiración de forma visual.",
    giro:35, estatura:1.78, segundos:3.6,
    apariencia:{ piel:"oscura", cabello:"rapado", rostro:"cuadrado", colorCabello:"negro", camisa:"#99b3d8", pantalon:"#dfd2b5", corte:"camisa" },
    ajustes:{ fase:30, margen:25 },
  },
  bateria: {
    nombre:"Baterista", gesto:"Alternancia de golpes", extremos:["Izquierda","Derecha"],
    observar:"Revisa el rebote de las baquetas y el apoyo de ambos pies. La vista superior permite comprobar el espacio entre platos, asiento y pedales.",
    giro:-32, estatura:1.75, segundos:1.05,
    apariencia:{ piel:"trigueña", cabello:"rizado", colorCabello:"castaño", rostro:"redondo", corte:"camiseta", camisa:"#b4dacf", pantalon:"#aebbd3", expresion:"concentrada" },
    ajustes:{ fase:0, margen:40 },
  },
  voz: {
    nombre:"Cantante", gesto:"Apertura vocal", extremos:["Preparación","Proyección"],
    observar:"Observa la apertura de la boca y el gesto de la mano libre. La otra mano mantiene el agarre en el soporte del micrófono.",
    giro:26, estatura:1.68, segundos:2.1,
    apariencia:{ silueta:"mujer", piel:"morena", cabello:"cola alta", colorCabello:"negro", rostro:"ovalado", camisa:"#f0b199", pantalon:"#c4cbe3", expresion:"sonriente" },
    ajustes:{ fase:65, margen:25, micro:"boca", distancia:10, lateral:0, altura:0 },
  },
};

export function puestoReferencia(tipo: TipoReferencia, fase = referencias[tipo].ajustes.fase!) {
  const r = referencias[tipo], e = nuevoPuesto(tipo,0,0);
  e.musico = {
    visible:true, estatura:r.estatura, apariencia:aparienciaCompleta(r.apariencia),
    postura:tipo === "bateria" || tipo === "guitarraClasica" ? "sentado" : "pie",
    interpretacion:{ ...r.ajustes, fase },
  };
  return e;
}

const distancia = (a:Vector,b:Vector) => Math.hypot(...restar(a,b));
const promedio = (a:Vector,b:Vector) => escalar(sumar(a,b),.5);
const cm = (m:number) => (100*m).toFixed(1).replace(".",",")+" cm";
const metros = (m:number) => m.toFixed(2).replace(".",",");
const grados = (rad:number) => Math.round(rad*180/Math.PI)+"°";
export function lecturaReferencia(e: Elemento) {
  const m = montajeMusico(e,true,true)!, j = m.juntas, a = e.musico!.interpretacion!;
  const { min,max } = limitesMontaje(e), margen = (a.margen ?? 0)/100;
  const puesto = [0,1].map(i => metros(max[i]-min[i]+2*margen)).join(" × ")+" m";
  const codos = j.codos.map((c,i) => {
    const u = restar(j.hombros[i],c), v = restar(j.muñecas[i],c);
    const cos = u.reduce((s,x,k)=>s+x*v[k],0)/(Math.hypot(...u)*Math.hypot(...v));
    return grados(Math.acos(Math.min(1,Math.max(-1,cos))));
  });
  const filas: [string,string][] = [["Puesto con margen",puesto],["Codos · izq. / der.",codos.join(" / ")]];
  const micro = a.micro ? objetivoMicro(j,a,m.instrumento) : undefined;
  let foco = promedio(j.muñecas[0],j.muñecas[1]), radio = .32;
  if (e.tipo === "guitarraClasica") {
    foco = j.muñecas[1]; radio = .20;
    filas.push(["Tiro de referencia",cm(2*distancia(j.guitarra!.traste12,j.guitarra!.puente))]);
  } else if (e.tipo === "violin") {
    const cinta = m.instrumento.at(-1)!.vertices;
    foco = promedio(promedio(cinta[0],cinta[2]),j.muñecas[1]); radio = .54;
    filas.push(["Crin visible",cm(distancia(cinta[0],cinta[2]))]);
  } else if (e.tipo === "bateria" && m.puntas) {
    foco = promedio(...m.puntas); radio = .81;
    filas.push(["Puntas sobre el piso",m.puntas.map(v=>cm(v[2])).join(" / ")]);
  } else if (e.tipo === "trompeta") {
    foco = promedio(j.boca,foco); radio = .36;
    filas.push(["Copa a labios · guía",cm(distancia(m.boquilla!,j.boca))]);
  } else if (e.tipo === "voz") {
    foco = j.boca; radio = .25;
  }
  if (micro) filas.push(["Cápsula a objetivo",cm(distancia(micro.capsula,micro.objetivo))],
    ["Altura de cápsula",metros(micro.capsula[2])+" m"]);
  return { filas, foco, radio };
}
