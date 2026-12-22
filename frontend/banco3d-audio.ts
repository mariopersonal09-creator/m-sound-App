import { analizarTimbre } from "./banco3d-timbre.ts";
export type DestinoAudio="acordeon"|"bajo"|"mezcla";
export type Acento={t:number; fuerza:number};
export type Pista=Partial<Record<"acordeon"|"bajo",Acento[]>>;
export type InstanteAudio={pista:Pista; segundos:number};

// Ataques por aumento de energía de banda en ventanas de 10 ms.
// Se suman potencias por canal para no cancelar señales en contrafase.
export function detectarAcentos(canales:Float32Array[],hz:number,destino:DestinoAudio,filtrar=true):Pista{
  const compatible=destino==="mezcla" && filtrar ? analizarTimbre(canales,hz) : undefined;
  const paso=Math.round(hz*.01),n=Math.ceil(canales[0].length/paso);
  const graves=new Float64Array(n),medios=new Float64Array(n);
  const coef=(f:number)=>1-Math.exp(-2*Math.PI*f/hz);
  const k0=coef(32),k1=coef(165),k2=coef(320),k3=coef(3400);
  for(const canal of canales){
    let dc=0,g=0,g2=0,m=0,h=0;
    for(let j=0;j<n;j++){
      let b=0,a=0;
      const fin=Math.min(canal.length,(j+1)*paso);
      for(let i=j*paso;i<fin;i++){
        const x=canal[i];
        dc+=k0*(x-dc); g+=k1*(x-dc-g); g2+=k1*(g-g2);
        m+=k2*(x-m); h+=k3*(x-m-h);
        b+=g2*g2; a+=h*h;
      }
      graves[j]+=b; medios[j]+=a;
    }
  }
  const pista:Pista={};
  for(const tipo of ["acordeon","bajo"] as const){
    if(destino!=="mezcla" && tipo!==destino) continue;
    const nivel=new Float64Array(n),cambio=new Float64Array(n);
    let max=0;
    for(let i=0;i<n;i++){
      const e=tipo==="bajo"?graves[i]:medios[i];
      nivel[i]=Math.sqrt(e/(paso*canales.length));
      max=Math.max(max,nivel[i]);
    }
    const lista:Acento[]=pista[tipo]=[];
    if(max<.0001) continue;
    let pico=0;
    for(let i=0;i<n-2;i++){
      const antes=((nivel[i-1]??0)+(nivel[i-2]??0)+(nivel[i-3]??0))/3;
      const despues=(nivel[i]+nivel[i+1]+nivel[i+2])/3;
      cambio[i]=Math.max(0,despues-antes);
      pico=Math.max(pico,cambio[i]);
    }
    const candidatos:Acento[]=[];
    for(let i=0;i<n-2;i++){
      if(cambio[i]<Math.max(.055*max,.11*pico) || cambio[i]<(cambio[i-1]??0) || cambio[i]<=cambio[i+1]) continue;
      if(destino==="mezcla"){
        // Evitar que la fuga de una banda dominante dispare los dos gestos.
        const g=graves[i]+graves[i+1]+graves[i+2];
        const m=medios[i]+medios[i+1]+medios[i+2];
        if(tipo==="bajo" ? g<.01*m : m<.16*g) continue;
      }
      let local=0;
      for(let j=Math.max(0,i-25);j<Math.min(n,i+26);j++) local+=cambio[j];
      if(cambio[i]<local*.055) continue;
      candidatos.push({t:i*paso/hz,fuerza:Math.sqrt(cambio[i]/pico)});
    }
    // Un gesto por grupo de ataques rápidos. Conservar el más marcado.
    const ocupados=new Uint8Array(n);
    for(const c of candidatos.sort((a,b)=>b.fuerza-a.fuerza)){
      const j=Math.round(c.t*hz/paso);
      if(ocupados[j] || (compatible && !compatible(j*paso,tipo,c.fuerza))) continue;
      lista.push(c);
      ocupados.fill(1,Math.max(0,j-44),j+45);
    }
    lista.sort((a,b)=>a.t-b.t);
  }
  return pista;
}

// Curva y segunda derivada en segundos. Los gestos se solapan suavemente.
// Reducir el recorrido de los gestos rápidos limita la aceleración.
export function gestoAudio(acentos:Acento[],t:number){
  let x=0,a=0;
  const radio=.45, w=Math.PI/radio;
  let lo=0,hi=acentos.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(acentos[mid].t<t-radio) lo=mid+1; else hi=mid;
  }
  for(let i=lo;i<acentos.length && acentos[i].t<t+radio;i++){
    const u=w*(t-acentos[i].t),peso=.32*acentos[i].fuerza;
    x+=peso*Math.cos(u/2)**4;
    a-=peso*w*w*(Math.cos(u)+Math.cos(2*u))/2;
  }
  return {x,a};
}