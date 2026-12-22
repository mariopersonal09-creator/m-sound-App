import { limitesMedidas, type TipoDinamico } from "./stage-plot-dinamica.ts";
import type { FichaElemento } from "./banco3d-analisis.ts";

export const ejes=["cadera_mm","cadera_z_mm","caja_mm","fuelle_mm","mastil_deg"] as const;
export const fuerzas=["tension_1_n","tension_2_n","pie_izq_n","pie_der_n"] as const;
export const rodillas=["rodilla_izq_deg","rodilla_der_deg"] as const;
export const simultaneos=[...rodillas,"cadera_z_mm","pie_izq_n","pie_der_n"] as const;
type Eje=typeof ejes[number];
type Fuerza=typeof fuerzas[number];
type Canal=Eje|Fuerza|typeof rodillas[number];
type Serie=Partial<Record<Canal,number[]>>;
type Armónico={sen:number;cos:number;k:number};
export type Ensayo={tipo:TipoDinamico;bpm:number;n:number;datos:Serie;curvas:Partial<Record<Eje,Armónico[]>>;cima?:number;soloReferencia?:boolean;alturaMaxima?:number;tiempos?:number[]};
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

export function leerEnsayo(texto:string,tipo:TipoDinamico,soloReferencia=false):Ensayo{
  const [cabecera,...filas]=texto.trim().toLowerCase().split(/\r?\n/);
  const sep=cabecera.includes(";")?";":",";
  const campos=cabecera.split(sep).map(c=>c.trim());
  const n=filas.length;
  const posibles:string[]=["tiempo_s",...ejes,...fuerzas,...rodillas];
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
  const ensayo:Ensayo={tipo,n,bpm:Math.max(60,Math.min(140,bpm)),datos:{},curvas:{},soloReferencia};
  if(soloReferencia) ensayo.tiempos=tiempo.map(t=>t-tiempo[0]);
  for(const [j,c] of campos.entries()){
    if(j===0) continue;
    const v=columnas[j];
    if(c.startsWith("rodilla_") && (tipo==="guitarra" || v.some(x=>x<0 || x>180)))
      throw Error("Usa flexión de rodilla entre 0° y 180° solo en acordeón y bajo.");
    if(c==="mastil_deg" && tipo==="acordeon") throw Error("El mástil solo aplica a guitarra y bajo.");
    if(c==="fuelle_mm" && tipo!=="acordeon") throw Error("El fuelle solo aplica al acordeón.");
    if(c==="cadera_z_mm" && tipo==="guitarra") throw Error("La altura de cadera solo aplica al acordeón y al bajo.");
    if(c.endsWith("_n") && v.some(x=>x<0)) throw Error("Las fuerzas deben ser positivas o cero.");
    ensayo.datos[c as Canal]=v;
    if(c==="cadera_z_mm") ensayo.alturaMaxima=Math.max(...v);
    if(soloReferencia) continue;
    if(c.endsWith("_mm") || c==="mastil_deg"){
      const eje=c as Eje;
      const limite=eje==="mastil_deg"?4:eje==="cadera_z_mm"?16:limitesMedidas[eje==="cadera_mm"?"cadera":eje==="caja_mm"?"caja":"fuelle"][1];
      ensayo.curvas[eje]=ajustar(v);
      // Rechazar recorridos que el modelo no admite en vez de recortarlos.
      for(let i=0;i<512;i++){
        const p=trayectoria(ensayo,eje,i/512)!;
        if(eje==="cadera_z_mm") ensayo.cima=Math.max(ensayo.cima??0,p.x);
        if(!Number.isFinite(p.x)||Math.abs(p.x)*(eje==="mastil_deg"?360/Math.PI:2000)>limite+.001)
          throw Error(c+" supera el límite de ±"+limite/2+(eje==="mastil_deg"?"°":" mm")+" respecto a la media.");
      }
    }
  }
  if(soloReferencia && ![...simultaneos,...fuerzas].some(k=>ensayo.datos[k]))
    throw Error("Para comparar incluye rodillas, altura de cadera o fuerzas.");
  return ensayo;
}

export function comparar(e:Ensayo,fase:number,b:NonNullable<FichaElemento["equilibrio"]>){
  const modelo=[b.tiras[0].inicio,b.tiras[1]?.inicio??b.tiras[0].fin,
    b.reaccion*b.pieIzquierdo,b.reaccion*(1-b.pieIzquierdo)];
  const nombres=e.tipo==="acordeon"?["Correa der.","Correa izq."]:["Cuerno","Culata"];
  nombres.push("Pie izq.","Pie der.");
  const posicion=fase*e.n;
  let i=Math.floor(posicion)%e.n, t=posicion%1;
  if(e.tiempos){
    const duracion=240/e.bpm,segundos=(fase%1)*duracion;
    while(i>0 && e.tiempos[i]>segundos) i--;
    while(i+1<e.n && e.tiempos[i+1]<=segundos) i++;
    t=(segundos-e.tiempos[i])/((e.tiempos[i+1]??duracion)-e.tiempos[i]);
    if(t<1e-9) t=0;
    if(t>1-1e-9) t=1;
  }
  const canales:Canal[]=[...fuerzas];
  if(b.flexionRodillas){
    canales.push(...rodillas);
    nombres.push("Rodilla izq. (°)","Rodilla der. (°)");
    modelo.push(...b.flexionRodillas);
  }
  if(e.soloReferencia && b.descenso!==undefined){
    canales.push("cadera_z_mm");
    nombres.push("Descenso (mm)");
    modelo.push(b.descenso*1000);
  }
  return canales.flatMap((k,j)=>{
    const valores=e.datos[k];
    if(!valores) return [];
    const lectura=(1-t)*valores[i]+t*valores[(i+1)%e.n];
    const dato=k==="cadera_z_mm" ? e.alturaMaxima!-lectura : lectura;
    const nombre=k.endsWith("_n") ? nombres[j]+" (N)" : nombres[j];
    return [{canal:k,nombre,dato,modelo:modelo[j],error:modelo[j]-dato}];
  });
}

// Calcular la fracción después de interpolar ambas fuerzas al mismo instante.
// Una fuerza global o un solo pie no permiten reconstruir el reparto.
type Lectura={nombre:string;dato:number;modelo:number;error:number};
export function repartoPies(fila:ReturnType<typeof comparar>):Lectura[]{
  const izq=fila.find(v=>v.canal==="pie_izq_n"),der=fila.find(v=>v.canal==="pie_der_n");
  if(!izq || !der) return [];
  const registrado=izq.dato+der.dato,simulado=izq.modelo+der.modelo;
  if(!Number.isFinite(registrado) || !Number.isFinite(simulado) || registrado<=0 ||
      simulado<=0 || izq.modelo<0 || der.modelo<0) return [];
  return [izq,der].map((pie,i)=>{
    const dato=100*(pie.dato/registrado),modelo=100*(pie.modelo/simulado);
    return {nombre:i?"Apoyo der. (%)":"Apoyo izq. (%)",dato,modelo,error:modelo-dato};
  });
}

// Una fila compartida por todos los canales en cada extremo observado.
// Mantener estas fases aparte para no sesgar la media de las 16 uniformes.
export function picosApoyo(e:Ensayo){
  const filas=new Map<number,string[]>();
  if(!e.soloReferencia || e.tipo==="guitarra") return [];
  const marcar=(i:number,nombre:string)=>{
    const lista=filas.get(i)??[];
    lista.push(nombre);
    filas.set(i,lista);
  };
  const nombres=["Rodilla izq.","Rodilla der.","Descenso","Fuerza izq.","Fuerza der."];
  simultaneos.forEach((canal,j)=>{
    const valores=e.datos[canal];
    if(!valores) return;
    const min=Math.min(...valores),max=Math.max(...valores);
    if(min===max) return;
    const i=valores.indexOf(canal==="cadera_z_mm" ? min : max);
    marcar(i,nombres[j]);
  });
  // La mayor fuerza y la mayor fracción del peso pueden darse en
  // instantes distintos. Excluir las filas sin apoyo de ambos pies.
  const {pie_izq_n:izq,pie_der_n:der}=e.datos;
  if(izq && der){
    let menor=Infinity,mayor=-Infinity,iIzq=-1,iDer=-1;
    for(let i=0;i<e.n;i++){
      const suma=izq[i]+der[i];
      if(!Number.isFinite(suma) || suma<=0) continue;
      const fraccion=der[i]/suma;
      if(fraccion<menor){menor=fraccion;iIzq=i;}
      if(fraccion>mayor){mayor=fraccion;iDer=i;}
    }
    if(mayor-menor>1e-12){
      marcar(iIzq,"Apoyo izq. (%)");
      marcar(iDer,"Apoyo der. (%)");
    }
  }
  return [...filas].sort(([a],[b])=>a-b).map(([i,nombres])=>{
    const segundos=e.tiempos?.[i]??i/e.n*240/e.bpm;
    return {fase:segundos*e.bpm/240,segundos,nombres,fila:i};
  });
}

// Medir los desfases en el orden real del registro, sin desplazar un
// extremo al ciclo vecino. Los empates conservan la primera muestra.
export function tiemposDeApoyo(e:Ensayo){
  const picos=picosApoyo(e);
  const z=e.datos.cadera_z_mm;
  const fondo=z && Math.max(...z)>Math.min(...z)
    ? picos.find(p=>p.fila===z.indexOf(Math.min(...z))) : undefined;
  return picos.map(p=>({...p,desdeDescensoMs:fondo ? (p.segundos-fondo.segundos)*1000 : undefined}));
}

// Cambio de signo de la diferencia de fuerzas. No unir el final del
// registro con su inicio ni atravesar una muestra sin contacto.
export function cambiosDeApoyo(e:Ensayo){
  const {pie_izq_n:izq,pie_der_n:der}=e.datos;
  const t=e.tiempos;
  const cambios:{segundos:number;fase:number;hacia:string;desde:number;hasta:number}[]=[];
  if(!e.soloReferencia || e.tipo==="guitarra" || !t || !izq || !der) return cambios;
  let previo=-1;
  for(let i=0;i<e.n;i++){
    if(izq[i]+der[i]===0){previo=-1;continue;}
    const diferencia=der[i]-izq[i];
    if(diferencia===0) continue;
    if(previo>=0){
      const anterior=der[previo]-izq[previo];
      if(Math.sign(anterior)!==Math.sign(diferencia)){
        // Si hay un intervalo de igualdad, se muestra el primer instante
        // registrado. En otro caso se interpola entre las dos muestras.
        const segundos=i>previo+1 ? t[previo+1]
          : t[previo]+(t[i]-t[previo])*(anterior/(anterior-diferencia));
        cambios.push({segundos,fase:segundos*e.bpm/240,hacia:diferencia>0?"derecho":"izquierdo",
          desde:previo,hasta:i});
      }
    }
    previo=i;
  }
  return cambios;
}

export function errores(filas:Lectura[][]){
  if(!filas.length) return [];
  return filas[0].map(({nombre},i)=>{
    const desvíos=filas.map(f=>f[i].error);
    const media=(fn:(v:number)=>number)=>desvíos.reduce((s,d)=>s+fn(d),0)/desvíos.length;
    return {nombre,sesgo:media(d=>d),absoluto:media(Math.abs),maximo:Math.max(...desvíos.map(Math.abs))};
  });
}
