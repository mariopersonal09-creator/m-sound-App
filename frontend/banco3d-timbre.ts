import { fft } from "../compartido/core/fft.ts";

type Pico={hz:number;potencia:number};
const N=1024;
const ventana=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));

// Compara dos tramos del mismo ataque. Promediar muestras antes de reducir
// la tasa y sumar potencias entre canales evita cancelar el estéreo.
export function analizarTimbre(canales:Float32Array[],hz:number){
  const paso=Math.max(1,Math.round(hz/11025)),df=hz/paso/N;
  const real=new Float64Array(N),imag=new Float64Array(N),p=new Float64Array(N/2);
  function espectro(inicio:number){
    p.fill(0);
    for(const canal of canales){
      for(let i=0,j=inicio;i<N;i++){
        let suma=0;
        for(let k=0;k<paso;k++,j++) suma+=canal[j]??0;
        real[i]=suma*ventana[i];
      }
      imag.fill(0);
      fft(real,imag);
      for(let i=0;i<p.length;i++) p[i]+=real[i]**2+imag[i]**2;
    }
    const picos:Pico[]=[];
    let total=0;
    for(let i=Math.ceil(28/df);i<Math.min(p.length-1,3600/df);i++){
      total+=p[i];
      if(p[i]>p[i-1] && p[i]>=p[i+1]){
        const d=.5*(p[i-1]-p[i+1])/(p[i-1]+p[i+1]-2*p[i]);
        picos.push({hz:(i+d)*df,potencia:p[i]+p[i-1]+p[i+1]});
      }
    }
    return picos.filter(q=>q.potencia>total*.006).sort((a,b)=>b.potencia-a.potencia);
  }
  return (inicio:number,tipo:"bajo"|"acordeon",fuerza=1)=>{
    const a=espectro(inicio),b=espectro(inicio+Math.round(.072*hz));
    // Una articulación corta puede terminar antes de la segunda ventana.
    // Solo rescatarla si ya existían varios parciales en el ataque.
    const temprano=()=>espectro(inicio+Math.round((tipo==="bajo" ? .022 : .014)*hz));
    const bajo=tipo==="bajo";
    const enBanda=(q:Pico)=>bajo?q.hz<=155:q.hz>=260 && q.hz<=3000;
    const primeras=a.filter(enBanda);
    if(bajo){
      // El grave puede quedar enmascarado por el golpe. Buscar parciales
      // que sobreviven por encima del barrido del bombo.
      const parciales=a.filter(q=>q.hz>=125 && q.hz<=300 &&
        b.some(r=>Math.abs(q.hz-r.hz)<10 && r.potencia>q.potencia*.12));
      if(a.length && b[0]?.potencia>10*a[0].potencia && b[0].hz>120) return false;
      if(parciales.length && primeras.some(q=>q.hz<120 && q.potencia>a[0].potencia*.08) &&
        a.filter(q=>q.hz<310 && q.potencia>a[0].potencia*.03).length>=3) return true;
    }
    if(!primeras.length) return false;
    const firmes=primeras.filter(q=>b.some(r=>
      Math.abs(q.hz-r.hz)<Math.max(4.5,q.hz*.012) && r.potencia>q.potencia*.09));
    if(bajo){
      // Un golpe que cae de tono o se extingue sin dejar una nota no
      // debe empujar al bajista. Permitir notas graves casi sinusoidales.
      const sostenida=primeras.some(q=>{
        if(q.hz>120 || q.potencia<primeras[0].potencia*.22) return false;
        if(firmes.includes(q)) return true;
        // Golpes superpuestos pueden desplazar el pico inicial. Permitir
        // un desplazamiento menor que una celda si la nota sigue sonando.
        if(b.some(r=>r.hz<=120 && Math.abs(q.hz-r.hz)<Math.min(10,df) &&
          r.potencia>q.potencia*.32)) return true;
        // El slap puede apagar pronto la fundamental. Exigir al menos dos
        // parciales afinados en el ataque y otro en la caída de la nota.
        const armonicos=(picos:Pico[])=>[2,3,4,5,6].filter(k=>picos.some(r=>
          Math.abs(r.hz-k*q.hz)<Math.max(7,k*q.hz*.035) && r.potencia>q.potencia*.018));
        const iniciales=armonicos(a);
        return iniciales.length>=2 && armonicos(b).some(k=>iniciales.includes(k));
      });
      if(sostenida) return true;
      const grave=primeras.find(q=>q.hz<=120);
      if(!grave || grave.potencia<a[0].potencia*.15) return false;
      const cola=temprano();
      const parciales=a.filter(q=>q.hz>120 && q.hz<390 && q.potencia>grave.potencia*.045);
      // Dos graves superpuestos pueden ocultarse en la caída del bombo.
      // Verificar el segundo tono con sus parciales presentes en el ataque.
      if(primeras.some(q=>q!==grave && q.hz<=120 && q.potencia>.4*grave.potencia &&
        Math.abs(q.hz-grave.hz)>15 && parciales.some(r=>
          [grave,q].some(g=>Math.abs(r.hz-2*g.hz)<13))) &&
        cola.some(r=>r.hz<120 && r.potencia>.08*grave.potencia)) return true;
      if(parciales.length>=2 && cola.some(r=>Math.abs(r.hz-grave.hz)<11 && r.potencia>grave.potencia*.045) &&
        parciales.some(q=>cola.some(r=>Math.abs(r.hz-q.hz)<9 && r.potencia>q.potencia*.055))) return true;
      // Si el bombo tapa la nota, adelantar solo la ventana de análisis.
      // Conservar el instante original del ataque para la animación.
      if(fuerza<.62) return false;
      const borde=espectro(Math.max(0,inicio-Math.round(.015*hz)));
      const graves=borde.filter(q=>q.hz<120 && q.potencia>.25*grave.potencia);
      if(graves.length<2) return false;
      const previo=espectro(Math.max(0,inicio-Math.round(.08*hz)));
      return borde.some(q=>q.hz>120 && q.hz<300 &&
        q.potencia>.04*grave.potencia &&
        !previo.some(p=>Math.abs(p.hz-q.hz)<12 && p.potencia>q.potencia*.25) &&
        a.some(r=>Math.abs(q.hz-r.hz)<10 && r.potencia>.02*grave.potencia));
    }
    // La fuga de los graves y las consonantes sin tono pueden parecer
    // acentos. Buscar energía tonal en la zona de la melodía.
    const melodia=primeras.filter(q=>q.hz<1500);
    if(!melodia.some(q=>q.potencia>=.36*a[0].potencia)) return false;

    // Una tercera o quinta puede quedar tapada por el segundo armónico
    // de otra nota. Dos series con parciales propios sustentan el acorde.
    const colaCorta=temprano();
    const voces=melodia.filter(q=>q.hz<1050 && q.potencia>.09*a[0].potencia &&
      colaCorta.some(r=>Math.abs(q.hz-r.hz)<7 && r.potencia>.12*q.potencia) &&
      primeras.some(r=>[2,3].some(k=>Math.abs(r.hz-k*q.hz)<10 && r.potencia>.06*q.potencia)));
    const mismaSerie=(q:Pico,r:Pico)=>a.some(f=>
      f.hz>=65 && f.hz<260 && f.potencia>.06*a[0].potencia &&
      [q,r].every(v=>Math.abs(v.hz-Math.round(v.hz/f.hz)*f.hz)<Math.max(14,v.hz*.045)));
    if(voces.some(q=>voces.some(r=>r.hz>1.1*q.hz && r.hz<1.9*q.hz && !mismaSerie(q,r)))) return true;

    if(a[0].hz<260 && !melodia.some(q=>q.potencia>.6*a[0].potencia)) return false;
    // Una sola serie armónica con fundamental baja sugiere voz o bajo.
    // Buscar también notas simultáneas fuera de esa serie.
    const energia=primeras.reduce((s,q)=>s+q.potencia,0);
    let estable=firmes.reduce((s,q)=>s+q.potencia,0);
    if(estable<.34*energia){
      const cola=colaCorta;
      const breves=primeras.filter(q=>cola.some(r=>Math.abs(q.hz-r.hz)<Math.max(6,q.hz*.01) && r.potencia>q.potencia*.045));
      if(breves.length<2 || breves.reduce((s,q)=>s+q.potencia,0)<.55*energia) return false;
      // Evitar el clic del bombo y el vibrato de una voz sola. Exigir
      // dos picos prominentes que no sean múltiplos de una misma nota.
      if(breves.length<3 || energia<a[0].potencia*.75 || !breves.some(q=>q.potencia>.12*energia &&
        breves.some(r=>r.hz>q.hz+32 && r.potencia>.1*energia &&
          Math.abs(r.hz/q.hz-Math.round(r.hz/q.hz))>.09))) return false;
      firmes.splice(0,firmes.length,...breves);
      estable=firmes.reduce((s,q)=>s+q.potencia,0);
    }
    const bases=a.filter(q=>q.hz>=65 && q.hz<330 && q.potencia>.11*primeras[0].potencia);
    for(const base of bases){
      const libre=firmes.filter(q=>Math.abs(q.hz-Math.round(q.hz/base.hz)*base.hz)>Math.max(9,q.hz*.025));
      if(libre.reduce((s,q)=>s+q.potencia,0)<.16*estable) return false;
    }
    return true;
  };
}
