import { movimiento } from "./stage-plot-dinamica.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { cargaInstrumento, fraccionCorreas, traccion, type Carga } from "./stage-plot-equilibrio.ts";
import { inclinarTorso, posturaEscena } from "./stage-plot-postura.ts";
import { acusticaDePie, estaturaInicial, type Elemento } from "./stage-plot-modelo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";

const entre=(a:Vector,b:Vector,t:number)=>sumar(a,escalar(restar(b,a),t));

// Redondear el paso por la clavícula sin desplazar los anclajes.
function redondear(ruta:Vector[]){
  const puntos=[ruta[0]];
  for(let i=1;i<ruta.length;i++){
    puntos.push(entre(ruta[i-1],ruta[i],.25),entre(ruta[i-1],ruta[i],.75));
  }
  return [...puntos,ruta.at(-1)!];
}

// Intersección de un rayo interior con los triángulos de la prenda. Usar
// la misma malla permite que cada borde apoye a distinta altura.
function superficie(camisa:Pieza,capas=0){
  const triangulos=camisa.caras.flatMap(cara=>cara.slice(2).map((j,k)=>{
    const a=camisa.vertices[cara[0]];
    const u=restar(camisa.vertices[cara[k+1]],a),v=restar(camisa.vertices[j],a);
    return {a,u,v,n:cruz(u,v)};
  }));
  return (origen:Vector,p:Vector,margen:number)=>{
    const delta=restar(p,origen);
    const largo=Math.hypot(...delta);
    if(largo<1e-6) return p;
    const dir=escalar(delta,1/largo);
    let distancia=Infinity;
    const cruces:number[]=[];
    for(const {a,u,v,n} of triangulos){
      const det=producto(n,dir);
      if(Math.abs(det)<1e-10) continue;
      const d=restar(a,origen),t=producto(n,d)/det;
      if(t<=0 || (!capas && t>=distancia)) continue;
      const q=cruz(d,dir);
      const b=producto(q,v)/det,c=-producto(q,u)/det;
      if(b>=-1e-7 && c>=-1e-7 && b+c<=1.0000001){ distancia=Math.min(distancia,t); if(capas) cruces.push(t); }
    }
    // El cuello doblado forma varias capas: la cinta va sobre la de afuera.
    if(capas) for(const t of cruces.sort((a,b)=>a-b)) if(t>distancia && t-distancia<capas) distancia=t;
    if(!Number.isFinite(distancia)) return p;
    return sumar(origen,escalar(dir,distancia+margen));
  };
}

function broche(centro:Vector,eje:Vector,s:number):Pieza{
  const u=unidad(cruz(eje,[1,0,0])),v=cruz(eje,u);
  const vertices:Vector[]=[],caras:number[][]=[];
  for(const [radio,alto] of [[.009,0],[.009,.004],[.006,.006]]){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,j=vertices.length;
      vertices.push(sumar(centro,escalar(sumar(escalar(eje,alto),
        sumar(escalar(u,radio*Math.cos(a)),escalar(v,radio*Math.sin(a)))),s)));
      const k=i===11 ? j-11 : j+1;
      if(j>=12) caras.push([j-12,k-12,k,j]);
    }
  }
  caras.push(Array.from({length:12},(_,j)=>24+j));
  return {vertices,caras,color:"#c1b89e",brillo:.65,correaMusico:"broche"};
}

function cinta(ruta:Vector[],ancho:number,apoyar:(v:Vector)=>Vector,carga:Carga,fraccion?:number,eje?:(v:Vector)=>Vector):Pieza[]{
  let puntos=redondear(redondear(ruta));
  // La banda reposa plana sobre el hombro. Transportar su ancho hacia
  // ambos extremos independientemente del ángulo del anclaje frontal.
  const cima=puntos.reduce((k,p,i)=>p[2]>puntos[k][2] ? i : k,0);
  // Relajar los tramos libres manteniendo los broches y la clavícula.
  // La curvatura por peso propio disminuye al aumentar la tensión.
  const masaLineal=.16; // kg/m de cinta, valor de referencia
  for(let vuelta=0;vuelta<6;vuelta++){
    const fuerza=traccion(carga,puntos,fraccion);
    puntos=puntos.map((p,i)=>{
      if(i===0 || i===puntos.length-1 || Math.abs(i-cima)<=2) return p;
      const a=puntos[i-1],b=puntos[i+1];
      const l=Math.hypot(...restar(p,a)),r=Math.hypot(...restar(b,p));
      if(l+r<1e-7) return p;
      const tension=i<cima ? fuerza.inicio : fuerza.fin;
      const recta=entre(a,b,l/(l+r));
      recta[2]-=masaLineal*9.81*l*r/(2*Math.max(1,tension));
      return apoyar(entre(p,recta,.65*tension/(tension+5)));
    });
  }
  const anchos:Vector[]=[];
  for(const paso of [-1,1]){
    let lateral:Vector=[1,0,0];
    for(let i=cima;i>=0 && i<puntos.length;i+=paso){
      const eje=unidad(restar(puntos[i+1]??puntos[i],puntos[i-1]??puntos[i]));
      lateral=unidad(restar(lateral,escalar(eje,producto(eje,lateral))));
      anchos[i]=lateral;
    }
  }
  const bordes=puntos.map((p,i)=>{
    // El apoyo se ensancha al pasar sobre la clavícula y afina al llegar al broche.
    const refuerzo=Math.max(0,1-Math.abs(i-cima)/9);
    const radio=ancho*.5*(1+.28*refuerzo)*Math.min(1,.46+Math.min(i,puntos.length-1-i)*.16);
    const borde=(u:number)=>{
      const v=sumar(p,escalar(anchos[i],radio*u));
      return i===0 || i===puntos.length-1 ? v : apoyar(v);
    };
    if(!eje || i===0 || i===puntos.length-1) return borde;
    // La tela abomba entre los dos bordes: la cinta entera sube lo que sobresale.
    const fuera=unidad(restar(p,eje(p))),a=borde(-.9),b=borde(.9);
    let sube=0;
    for(const t of [.2,.4,.5,.6,.8]) sube=Math.max(sube,producto(fuera,restar(borde(-.9+1.8*t),entre(a,b,t))));
    return (u:number)=>sumar(borde(u),escalar(fuera,sube));
  });
  const franja=(desde:number,hasta:number,color:string,tipo:Pieza["correaMusico"]):Pieza=>{
    const vertices=bordes.flatMap(f=>[f(desde),f(hasta)]);
    const caras:number[][]=[];
    for(let i=0;i<vertices.length-2;i+=2){
      const cara=[i,i+1,i+3,i+2];
      caras.push(cara,cara.slice().reverse());
    }
    return {vertices,caras,color,correaMusico:tipo};
  };
  const piezas=[franja(-.88,.88,"#302723","banda"),franja(-1,-.88,"#906c48","ribete"),
    franja(.88,1,"#906c48","ribete")];
  const vertices=piezas[0].vertices;
  const centros=puntos.map((_,i)=>entre(vertices[2*i],vertices[2*i+1],.5));
  piezas[0].traccion=traccion(carga,centros,fraccion);
  // Medir el recorrido de la banda tensada para asentar la hebilla.
  const distancias=[0];
  for(let i=1;i<centros.length;i++) distancias.push(distancias[i-1]+Math.hypot(...restar(centros[i],centros[i-1])));
  const punto=(u:number,t:number)=>{
    const d=distancias[cima]*.34+t*ancho;
    const j=distancias.findIndex(valor=>valor>=d);
    if(j<=0) return bordes[0](u);
    return entre(bordes[j-1](u),bordes[j](u),(d-distancias[j-1])/(distancias[j]-distancias[j-1]));
  };
  // Sobre la persona modelada la hebilla monta en el plano de la cinta: siguiendo la tela se hundiría donde el pecho se curva.
  const encima=(u:number,t:number)=>{
    if(!eje) return punto(u,t);
    const a=punto(-.88,t),b=punto(.88,t),v=entre(a,b,(u+.88)/1.76),fuera=restar(v,eje(v)),largo=restar(punto(0,t+.12),punto(0,t-.12));
    const normal=unidad(cruz(restar(b,a),largo));
    return sumar(v,escalar(normal,producto(normal,fuera)<0 ? -.0035 : .0035));
  };
  const metal=(x:number,y:number,w:number,h:number)=>piezas.push({
    vertices:[encima(x,y),encima(x+w,y),encima(x+w,y+h),encima(x,y+h)],
    caras:[[0,1,2,3],[3,2,1,0]],color:"#b2a58a",correaMusico:"hebilla"});
  metal(-1.09,0,2.18,.075);
  metal(-1.09,.55,2.18,.075);
  for(const x of [-1.09,.97]) metal(x,.075,.12,.475);
  return piezas;
}

/** Pecho y espalda de la persona modelada: la prenda ya puesta y cómo llegar a ella desde la postura base. */
export interface Busto { ropa:Pieza; punto:(x:number,y:number,z:number)=>Vector }

/** Correa del saxo: cinta plana que rodea la nuca, baja apoyada en la ropa y solo en el pecho sale hacia el gancho. */
export function correaCuello(ojal:Vector,s:number,busto:Busto):Pieza[]{
  const proyectar=superficie(busto.ropa,.03*s);
  const lado=(l:number):Vector[]=>[busto.punto(l*.046,.086,1.512),busto.punto(l*.080,.030,1.506),busto.punto(l*.088,-.036,1.476),busto.punto(l*.070,-.098,1.418),busto.punto(l*.036,-.150,1.350)];
  let ruta:Vector[]=[ojal,...lado(-1).reverse(),busto.punto(0,.104,1.510),...lado(1),ojal];
  for(let k=0;k<3;k++) ruta=[ruta[0],...ruta.slice(1).flatMap((b,i):Vector[]=>[entre(ruta[i],b,.25),entre(ruta[i],b,.75)]),ruta.at(-1)!];
  const dentro=ruta.map(v=>{const z=v[2]/s,o=busto.punto(0,.056,Math.min(z,1.35));o[0]+=(v[0]-o[0])*Math.min(1,Math.max(0,(z-1.31)/.09));return o;});
  const n=ruta.length-1,puestos=ruta.map((v,i)=>{
    if(i<n*.10 || i>n*.90) return v;
    const c=proyectar(dentro[i],v,.005*s);
    return Math.hypot(...restar(c,dentro[i]))>Math.hypot(...restar(v,dentro[i])) ? c : entre(v,c,.8);
  });
  const vertices=puestos.flatMap((p,i)=>{
    const eje=unidad(restar(puestos[i+1]??p,puestos[i-1]??p)),fuera=restar(p,dentro[i]),ancho=.016*s*Math.min(1,.4+Math.min(i,n-i)*.12);
    const l=unidad([eje[1]*fuera[2]-eje[2]*fuera[1],eje[2]*fuera[0]-eje[0]*fuera[2],eje[0]*fuera[1]-eje[1]*fuera[0]]);
    return [sumar(p,escalar(l,-ancho)),sumar(p,escalar(l,ancho))];
  });
  const caras:number[][]=[];
  for(let i=0;i<vertices.length-2;i+=2){ const c=[i,i+1,i+3,i+2]; caras.push(c,c.slice().reverse()); }
  return [{vertices,caras,color:"#302723",correaMusico:"banda"}];
}

/** Las coordenadas del instrumento ya incluyen su inclinación y la talla. */
export function correasMusico(e:Elemento,instrumento:Pieza[],figura:Pieza[],busto?:Busto):Pieza[]{
  // La acústica de pie cuelga igual que la eléctrica.
  if(acusticaDePie(e)) e={...e,tipo:"guitarra"};
  if(e.tipo!=="bajo" && e.tipo!=="guitarra" && e.tipo!=="acordeon") return [];
  const s=(e.musico?.estatura??estaturaInicial)/estaturaInicial;
  const postura=posturaEscena(e.tipo,false,e.musico?.interpretacion);
  const punto=busto?.punto ?? ((x:number,y:number,z:number)=>escalar(inclinarTorso([x,y,z],postura),s));
  const camisa=busto?.ropa ?? figura.find(p=>p.prenda==="camisa");
  const carga=cargaInstrumento(e.tipo,instrumento,movimiento(e));
  if(!camisa || !carga) return [];
  const proyectar=superficie(camisa,busto ? .03*s : 0);
  const centro=(v:Vector)=>{
    const z=v[2]/s,origen=punto(0,.056,Math.min(z,1.35));
    origen[0]+=(v[0]-origen[0])*Math.min(1,Math.max(0,(z-1.31)/.09));
    return origen;
  };
  const apoyar=(v:Vector)=>{
    const z=v[2]/s;
    if(z<1.02) return v;
    const origen=centro(v);
    const t=Math.min(1,Math.max(0,(z-1.31)/.09));
    const contacto=proyectar(origen,v,((z>1.38 ? .012 : .005)+(busto ? .002 : 0))*s);
    if(Math.hypot(...restar(contacto,origen))>Math.hypot(...restar(v,origen))) return contacto;
    return entre(v,contacto,t);
  };
  const hombro=(lado:number)=>{
    // El cuello de la camisa modelada llega más afuera: la cinta pasa a su lado.
    const x=lado*((e.musico?.apariencia?.silueta==="mujer" ? .088 : .115)+(busto ? .022 : 0));
    return [punto(x,-.054,1.400),punto(x,-.022,1.474),punto(x,.042,1.509),
      punto(x,.119,1.500),punto(x,.166,1.430)];
  };
  const cuerpo=instrumento.find(p=>p.anclajesCorrea);
  if(cuerpo?.anclajesCorrea){
    const [inicio,fin]=cuerpo.anclajesCorrea.map(i=>cuerpo.vertices[i]);
    const guia:Vector=[inicio[0]+.018*s,inicio[1]-.009*s,inicio[2]+.076*s];
    return [...cinta([inicio,guia,...hombro(1),
      punto(.079,.185,1.316),punto(-.05,.182,1.22),punto(-.129,.15,1.153),punto(-.184,.073,1.093),
      entre(punto(-.226,.014,1.01),fin,.45),sumar(fin,[-.006*s,.025*s,.018*s]),fin],
      (e.tipo==="bajo" ? .062 : .052)*s,apoyar,carga,undefined,busto && centro),
      broche(inicio,[0,1,0],s),broche(fin,[0,1,0],s)];
  }
  const agudos=instrumento.find(p=>p.superficie==="agudos");
  if(!agudos) return [];
  // Las dos correas del acordeón se fijan al lado de los agudos, dejando libre el fuelle.
  const v=agudos.vertices;
  const derecha=hombro(-1)[2][0],izquierda=hombro(1)[2][0];
  // Prolongar la línea de la carga aparente hasta la altura de los hombros.
  const altura=(hombro(-1)[2][2]+hombro(1)[2][2])/2-carga.centro[2];
  const eje=carga.centro[0]+altura*(carga.paso?.ax??0)/(9.81+(carga.paso?.az??0));
  const parteIzquierda=Math.max(0,Math.min(1,(eje-derecha)/(izquierda-derecha)));
  const rutas=[-1,1].map(lado=>{
    const t=lado<0 ? .36 : .72;
    const inicio=entre(v[7],v[6],t),fin=entre(v[3],v[2],t);
    // Con la caja alta, la guía de salida también sube para que la cinta
    // no salga horizontal ni se devuelva por debajo del broche superior.
    const guia=Math.max(1.334,inicio[2]/s+.048);
    // La correa izquierda cruza el pecho en diagonal hasta la base del cuello.
    const subida=lado>0 ? [punto(-.030,-.099,guia),punto(.062,-.075,(guia+1.474)/2),...hombro(lado).slice(1)] : [punto(-.151,-.099,guia),...hombro(lado)];
    return [inicio,...subida,
      punto(lado*.135,.155,1.26),punto(lado*.18,.084,1.136),
      punto(lado*.181,-.036,fin[2]/s+.128),punto(lado*.137,-.089,fin[2]/s+.062),fin];
  });
  const reparto=[1-parteIzquierda,parteIzquierda];
  const sostenida=fraccionCorreas(carga,rutas.map((r,i)=>traccion(carga,r,reparto[i])));
  const piezas=rutas.flatMap((r,i)=>[
    ...cinta(r,.046*s,apoyar,carga,reparto[i]*sostenida,busto && centro),
    broche(r[0],[0,0,1],s),broche(r.at(-1)!,[0,0,-1],s)]);
  // Recalcular con las tangentes finales de las cintas ya asentadas.
  const bandas=piezas.filter(p=>p.traccion);
  const libres=bandas.map((p,i)=>traccion(carga,
    Array.from({length:p.vertices.length/2},(_,j)=>entre(p.vertices[2*j],p.vertices[2*j+1],.5)),reparto[i]));
  const final=fraccionCorreas(carga,libres);
  bandas.forEach((p,i)=>{
    const t=libres[i];
    p.traccion={inicio:t.inicio*final,fin:t.fin*final,vertical:t.vertical*final,momento:t.momento*final};
  });
  return piezas;
}
