import { limitesMedidas, type TipoDinamico } from "./stage-plot-dinamica.ts";
import type { FichaElemento } from "./banco3d-analisis.ts";

export const ejes=["cadera_mm","caja_mm","fuelle_mm","mastil_deg"] as const;
export const fuerzas=["tension_1_n","tension_2_n","pie_izq_n","pie_der_n"] as const;
type Eje=typeof ejes[number];
type Fuerza=typeof fuerzas[number];
type Canal=Eje|Fuerza;
type Serie=Partial<Record<Canal,number[]>>;
type Armónico={sen:number;cos:number;k:number};
export type Ensayo={tipo:TipoDinamico;bpm:number;n:number;datos:Serie;curvas:Partial<Record<Eje,Armónico[]>>};
const tau=2*Math.PI;

// Un ciclo equiespaciado sin repetir la primera muestra. Los tres primeros
// armónicos conservan desfases y permiten derivar sin amplificar el ruido
// de los sensores a alta frecuencia. Se descarta el origen del marcador.
function ajustar(v:number[]):Armónico[]{
  const media=v.reduce((a,b)=>a+b,0)/v.length;
  return [1,2,3].map(k=>{
    const coef=(fn:(a:number)=>number)=>2*v.reduce((s,x,i)=>s+(x-media)*fn(tau*k*i/v.length),0)/v.length;
    return {k,sen:coef(Math.sin),cos:coef(Math.cos)};
  });
}

export function trayectoria(e:Ensayo,eje:Eje,fase:number){
  const curva=e.curvas[eje];
  if(!curva) return;
  let x=0,a=0,v=0;
  const unidad=eje==="mastil_deg" ? Math.PI/180 : .001;
  for(const {k,sen,cos} of curva){
    const angulo=tau*k*fase;
    const valor=(sen*Math.sin(angulo)+cos*Math.cos(angulo))*unidad;
    v+=(sen*Math.cos(angulo)-cos*Math.sin(angulo))*unidad*tau*k*e.bpm/240;
    x+=valor;
    a-=valor*(tau*k*e.bpm/240)**2;
  }
  return {x,a,v};
}

export function leerEnsayo(texto:string,tipo:TipoDinamico):Ensayo{
  const [cabecera,...filas]=texto.trim().toLowerCase().split(/\r?\n/);
  const sep=cabecera.includes(";")?";":",";
  const campos=cabecera.split(sep).map(c=>c.trim());
  const n=filas.length;
  const posibles:string[]=["tiempo_s",...ejes,...fuerzas];
  if(campos[0]!=="tiempo_s" || campos.length<2 || new Set(campos).size!==campos.length ||
    campos.some(c=>!posibles.includes(c))) throw Error("Usa los encabezados de la plantilla, comenzando con tiempo_s.");
  if(n<12 || n>10000) throw Error("Incluye entre 12 y 10.000 muestras de un ciclo de cuatro pulsos.");
  const columnas=campos.map(()=>[] as number[]);
  filas.forEach((fila,i)=>{
    const c=fila.split(sep);
    if(c.length!==campos.length) throw Error("Faltan o sobran columnas en la fila "+(i+2));
    c.forEach((campo,j)=>{
      const t=campo.trim().replace(",",".");
      if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(t) || !Number.isFinite(Number(t)))
        throw Error("Dato inválido en "+campos[j]+", fila "+(i+2));
      columnas[j].push(Number(t));
    });
  });
  const tiempo=columnas[0],dt=(tiempo[n-1]-tiempo[0])/(n-1);
  if(!(dt>0) || tiempo.some((t,i)=>Math.abs(t-tiempo[0]-i*dt)>.1*dt))
    throw Error("Los tiempos deben aumentar con intervalo constante.");
  const bpm=240/(dt*n);
  if(bpm<59.95 || bpm>140.05) throw Error("El ciclo debe corresponder a un tempo entre 60 y 140 BPM.");
  const ensayo:Ensayo={tipo,n,bpm:Math.max(60,Math.min(140,bpm)),datos:{},curvas:{}};
  for(const [j,c] of campos.entries()){
    if(j===0) continue;
    const v=columnas[j];
    if(c==="mastil_deg" && tipo==="acordeon") throw Error("El mástil solo aplica a guitarra y bajo.");
    if(c==="fuelle_mm" && tipo!=="acordeon") throw Error("El fuelle solo aplica al acordeón.");
    if(c.endsWith("_n") && v.some(x=>x<0)) throw Error("Las fuerzas deben ser positivas o cero.");
    ensayo.datos[c as Canal]=v;
    if(c.endsWith("_mm") || c==="mastil_deg"){
      const eje=c as Eje;
      const limite=eje==="mastil_deg"?4:limitesMedidas[eje==="cadera_mm"?"cadera":eje==="caja_mm"?"caja":"fuelle"][1];
      ensayo.curvas[eje]=ajustar(v);
      // Rechazar recorridos que el modelo no admite en vez de recortarlos.
      for(let i=0;i<512;i++){
        const p=trayectoria(ensayo,eje,i/512)!;
        if(!Number.isFinite(p.x)||Math.abs(p.x)*(eje==="mastil_deg"?360/Math.PI:2000)>limite+.001)
          throw Error(c+" supera el límite de ±"+limite/2+(eje==="mastil_deg"?"°":" mm")+" respecto a la media.");
      }
    }
  }
  return ensayo;
}

export function comparar(e:Ensayo,fase:number,b:NonNullable<FichaElemento["equilibrio"]>){
  const modelo=[b.tiras[0].inicio,b.tiras[1]?.inicio??b.tiras[0].fin,
    b.reaccion*b.pieIzquierdo,b.reaccion*(1-b.pieIzquierdo)];
  const nombres=e.tipo==="acordeon"?["Correa der.","Correa izq."]:["Cuerno","Culata"];
  nombres.push("Pie izq.","Pie der.");
  const posicion=fase*e.n, i=Math.floor(posicion)%e.n, t=posicion%1;
  return fuerzas.flatMap((k,j)=>{
    const valores=e.datos[k];
    if(!valores) return [];
    const dato=(1-t)*valores[i]+t*valores[(i+1)%e.n];
    return [{nombre:nombres[j],dato,modelo:modelo[j],error:modelo[j]-dato}];
  });
}

export function errores(filas:ReturnType<typeof comparar>[]){
  if(!filas.length) return [];
  return filas[0].map(({nombre},i)=>{
    const desvíos=filas.map(f=>f[i].error);
    const media=(fn:(v:number)=>number)=>desvíos.reduce((s,d)=>s+fn(d),0)/desvíos.length;
    return {nombre,sesgo:media(d=>d),absoluto:media(Math.abs),maximo:Math.max(...desvíos.map(Math.abs))};
  });
}
