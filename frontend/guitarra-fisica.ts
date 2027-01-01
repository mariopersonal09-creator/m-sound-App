import type { geometriaAcustica } from "./stage-plot-orquesta.ts";
import { sumar, restar, producto, unidad, type Vector } from "./stage-plot-espacio.ts";
type Caja = ReturnType<typeof geometriaAcustica>;
export type Punto=keyof Caja["puntos"];
export const inicial={tapa:2.7,rhoT:420,et:11,fondo:2.8,rhoF:780,ef:14,
  libreT:165,libreF:210,qT:24,qF:18,qA:14,volumen:0,distancia:25,lateral:5,altura:2};
export type Parametros=typeof inicial;
const tau=2*Math.PI, rho=1.2, c=343;
type C=[number,number];
const mult=([a,b]:C,[x,y]:C):C=>[a*x-b*y,a*y+b*x];
const inv=([a,b]:C):C=>[a/(a*a+b*b),-b/(a*a+b*b)];
const esc=([x,y]:C,s:number):C=>[x*s,y*s];
const add=([a,b]:C,[x,y]:C):C=>[a+x,b+y];

// Desplazamientos hacia fuera. El aire interior aporta una rigidez de rango uno.
// Orden de coordenadas: boca, tapa, fondo. Unidades SI.
export function sistema(g:Caja,p:Parametros){
  if(!Object.values(p).every(Number.isFinite)||Math.min(p.tapa,p.rhoT,p.et,p.fondo,p.rhoF,p.ef,p.libreT,p.libreF,p.qT,p.qF,p.qA,g.q)<=0||p.volumen<0)throw Error("Parámetros físicos inválidos");
  const boca=Math.PI*g.radio**2,vol=p.volumen/1000||g.area*g.profundidad*.96;
  const aire=rho*c*c/vol;
  const s=[boca,(g.area-boca)*.33,g.area*.29];
  const m=[rho*boca*(p.tapa/1000+1.7*g.radio),.25*(g.area-boca)*p.tapa*p.rhoT/1000+.019*g.q**3,
    .25*g.area*p.fondo*p.rhoF/1000+.012*g.q**3];
  // Las frecuencias libres son referencias del conjunto con varetaje a espesores nominales.
  // Rigidez de flexión proporcional a E h³. La masa añadida se mantiene al cambiar la madera.
  const mt=.25*(g.area-boca)*.0027*420+.019*g.q**3,mf=.25*g.area*.0028*780+.012*g.q**3;
  const k=[0,mt*(tau*p.libreT/g.q**2)**2*(p.et/11)*(p.tapa/2.7)**3,
    mf*(tau*p.libreF/g.q**2)**2*(p.ef/14)*(p.fondo/2.8)**3];
  const b=[p.qA,p.qT,p.qF].map((q,i)=>Math.sqrt((k[i]+aire*s[i]**2)*m[i])/q);
  // Autovalores de M^(-1/2) K M^(-1/2) por rotaciones simétricas de Jacobi.
  const mat=m.map((u,i)=>m.map((v,j)=>((i===j?k[i]:0)+aire*s[i]*s[j])/Math.sqrt(u*v)));
  for(let n=0;n<12;n++)for(const [i,j] of [[0,1],[0,2],[1,2]]){
    const a=mat[i][i],d=mat[j][j],v=mat[i][j];
    if(Math.abs(v)<1e-9)continue;
    const theta=.5*Math.atan2(2*v,d-a),co=Math.cos(theta),si=Math.sin(theta),l=3-i-j;
    mat[i][i]=a*co**2+d*si**2-2*v*si*co;
    mat[j][j]=d*co**2+a*si**2+2*v*si*co;
    mat[i][j]=mat[j][i]=0;
    const x=mat[i][l],y=mat[j][l];
    mat[i][l]=mat[l][i]=x*co-y*si;
    mat[j][l]=mat[l][j]=x*si+y*co;
  }
  const modos=mat.map((r,i)=>Math.sqrt(r[i])/tau).sort((a,b)=>a-b);
  const helmholtz=Math.sqrt(aire*boca**2/m[0])/tau;
  function respuesta(f:number){
    if(!(f>0))throw Error("Frecuencia inválida");
    const w=tau*f;
    const y=m.map((v,i)=>inv([k[i]-v*w*w,b[i]*w]));
    const den=y.reduce<C>((t,z,i)=>add(t,esc(z,aire*s[i]**2)),[1,0]);
    const acople=esc(mult(y[1],inv(den)),aire*s[1]);
    return y.map((z,i)=>esc(mult(z,add([i===1?1:0,0],esc(acople,-s[i]))),-rho*w*w*s[i]/(4*Math.PI)));
  }
  return {modos,helmholtz,litros:vol*1000,respuesta,m,s,k};
}

export function receptor(g:Caja,p:Parametros,punto:Punto,cardioide:boolean){
  const objetivo=g.puntos[punto];
  const capsula=sumar(objetivo,[p.lateral/100,-p.distancia/100,p.altura/100]);
  const eje=unidad(restar(objetivo,capsula));
  const rutas=g.fuentes.map(v=>{
    const r=restar(v,capsula),d=Math.hypot(...r);
    if(d<.05)throw Error("Aleja la cápsula al menos 5 cm de cada fuente.");
    return {d,gain:cardioide?(1+producto(eje,unidad(r)))/2:1};
  });
  if(producto(restar(capsula,g.fuentes[0]),g.normal)<=0)throw Error("La cápsula debe quedar delante de la tapa.");
  function nivel(f:number,fuentes:C[]){
    const total=rutas.reduce<C>((t,{d,gain},i)=>{
      const a=-tau*f*d/c;
      return add(t,esc(mult(fuentes[i],[Math.cos(a),Math.sin(a)]),gain/d));
    },[0,0]);
    return 20*Math.log10(Math.max(1e-12,Math.hypot(...total)));
  }
  return {capsula,rutas,nivel};
}