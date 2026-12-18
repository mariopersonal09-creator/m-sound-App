import { movimiento } from "./stage-plot-dinamica.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { cargaInstrumento, fraccionCorreas, traccion, type Carga } from "./stage-plot-equilibrio.ts";
import { inclinarTorso, posturaEscena } from "./stage-plot-postura.ts";
import { estaturaInicial, type Elemento } from "./stage-plot-modelo.ts";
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
function superficie(camisa:Pieza){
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
    for(const {a,u,v,n} of triangulos){
      const det=producto(n,dir);
      if(Math.abs(det)<1e-10) continue;
      const d=restar(a,origen),t=producto(n,d)/det;
      if(t<=0 || t>=distancia) continue;
      const q=cruz(d,dir);
      const b=producto(q,v)/det,c=-producto(q,u)/det;
      if(b>=-1e-7 && c>=-1e-7 && b+c<=1.0000001) distancia=t;
    }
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

function cinta(ruta:Vector[],ancho:number,apoyar:(v:Vector)=>Vector,carga:Carga,fraccion?:number):Pieza[]{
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
    return (u:number)=>{
      const v=sumar(p,escalar(anchos[i],radio*u));
      return i===0 || i===puntos.length-1 ? v : apoyar(v);
    };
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
  const metal=(x:number,y:number,w:number,h:number)=>piezas.push({
    vertices:[punto(x,y),punto(x+w,y),punto(x+w,y+h),punto(x,y+h)],
    caras:[[0,1,2,3],[3,2,1,0]],color:"#b2a58a",correaMusico:"hebilla"});
  metal(-1.09,0,2.18,.075);
  metal(-1.09,.55,2.18,.075);
  for(const x of [-1.09,.97]) metal(x,.075,.12,.475);
  return piezas;
}

/** Las coordenadas del instrumento ya incluyen su inclinación y la talla. */
export function correasMusico(e:Elemento,instrumento:Pieza[],figura:Pieza[]):Pieza[]{
  if(e.tipo!=="bajo" && e.tipo!=="guitarra" && e.tipo!=="acordeon") return [];
  const s=(e.musico?.estatura??estaturaInicial)/estaturaInicial;
  const postura=posturaEscena(e.tipo);
  const punto=(x:number,y:number,z:number)=>escalar(inclinarTorso([x,y,z],postura),s);
  const camisa=figura.find(p=>p.prenda==="camisa");
  const carga=cargaInstrumento(e.tipo,instrumento,movimiento(e));
  if(!camisa || !carga) return [];
  const proyectar=superficie(camisa);
  const apoyar=(v:Vector)=>{
    const z=v[2]/s;
    if(z<1.02) return v;
    const origen=punto(0,.056,Math.min(z,1.35));
    const t=Math.min(1,Math.max(0,(z-1.31)/.09));
    origen[0]+=(v[0]-origen[0])*t;
    const contacto=proyectar(origen,v,.005*s);
    if(Math.hypot(...restar(contacto,origen))>Math.hypot(...restar(v,origen))) return contacto;
    return entre(v,contacto,t);
  };
  const hombro=(lado:number)=>{
    const x=lado*(e.musico?.apariencia?.silueta==="mujer" ? .101 : .115);
    return [punto(x,-.054,1.385),punto(x,-.025,1.452),punto(x,.042,1.481),
      punto(x,.119,1.455),punto(x,.164,1.388)];
  };
  const cuerpo=instrumento.find(p=>p.anclajesCorrea);
  if(cuerpo?.anclajesCorrea){
    const [inicio,fin]=cuerpo.anclajesCorrea.map(i=>cuerpo.vertices[i]);
    const guia:Vector=[inicio[0]+.018*s,inicio[1]-.009*s,inicio[2]+.076*s];
    return [...cinta([inicio,guia,...hombro(1),
      punto(.079,.185,1.316),punto(-.05,.182,1.22),punto(-.129,.15,1.153),punto(-.184,.073,1.093),
      entre(punto(-.226,.014,1.01),fin,.45),sumar(fin,[-.006*s,.025*s,.018*s]),fin],
      (e.tipo==="bajo" ? .062 : .052)*s,apoyar,carga),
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
    return [inicio,punto(lado>0 ? .014 : -.151,-.099,guia),...hombro(lado),
      punto(lado*.135,.155,1.26),punto(lado*.18,.084,1.136),
      punto(lado*.181,-.036,1.015),punto(lado*.137,-.089,.949),fin];
  });
  const reparto=[1-parteIzquierda,parteIzquierda];
  const sostenida=fraccionCorreas(carga,rutas.map((r,i)=>traccion(carga,r,reparto[i])));
  const piezas=rutas.flatMap((r,i)=>[
    ...cinta(r,.046*s,apoyar,carga,reparto[i]*sostenida),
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
