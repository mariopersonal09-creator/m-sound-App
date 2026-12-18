import {expect,it} from "vitest";
import {atarMazos,organizarPiso} from "../../frontend/stage-plot-organizacion.ts";
import {planoNuevo,elementoNuevo} from "../../frontend/stage-plot-modelo.ts";
import {caida,holgura} from "../../frontend/stage-plot-tendidos.ts";
import type {Vector} from "../../frontend/stage-plot-espacio.ts";

const ruta:Vector[]=Array.from({length:21},(_,i)=>[1+i*.15,2,.009]);
const plano={...planoNuevo(),ancho:6,fondo:4,cableado:{visible:true,margenM:1}};
it("conserva los extremos y enrolla dos vueltas junto a la caja",()=>{
  const organizar=organizarPiso(plano,new Set());
  const {puntos,accesorios}=organizar(ruta,true);
  expect(puntos[0]).toEqual(ruta[0]);
  expect(puntos.at(-1)).toEqual(ruta.at(-1));
  expect(accesorios.map(a=>a.tipo)).toEqual(["velcro","pasacables"]);
  const largo=puntos.slice(1).reduce((l,p,i)=>l+Math.hypot(...p.map((x,j)=>x-puntos[i][j])),0);
  expect(largo).toBeGreaterThan(3.9);
  expect(largo).toBeLessThan(4);
  expect(organizar(ruta,false).accesorios.every(a=>a.tipo==="velcro")).toBe(true);
});
it("sin margen el tramo queda tenso y sin reserva",()=>{
  const tenso=holgura([ruta[0],ruta[20]],2,0);
  expect(tenso.every(p=>p[1]===2)).toBe(true);
  expect(organizarPiso({...plano,cableado:{visible:true,margenM:0}},new Set())(ruta,false).puntos).toEqual(ruta);
});
it("evita rampas y vueltas sobre un desnivel",()=>{
  const tarima={...elementoNuevo("tarima",2.5,3),ancho:5,fondo:2,alto:.3};
  expect(organizarPiso({...plano,elementos:[tarima]},new Set())(ruta,true).accesorios).toEqual([]);
});
it("la salida inclinada de un jack bajo no corta el piso",()=>{
  expect(caida([0,0,.04],[.6,0,-.8],[.25,0,.009]).every(p=>p[2]>=.009)).toBe(true);
});

it("mantiene el avance desde la toma sin retroceder al caer",()=>{
  const arco=caida([0,0,.27],[0,0,1],[.1,.42,.009]);
  expect(arco.every((p,i)=>!i || p[1]>arco[i-1][1])).toBe(true);
  expect(arco[1][2]).toBeGreaterThan(arco[0][2]);
  expect(arco.at(-1)).toEqual([.1,.42,.009]);
});
it("deja la reserva al lado contrario de una línea vecina, sin importar el orden",()=>{
  const vecino:Vector[]=[[1,2.08,.009],[4,2.08,.009]];
  for(const rutas of [[ruta,vecino],[vecino,ruta]]){
    const {accesorios}=organizarPiso(plano,new Set(),rutas)(ruta,true);
    expect(accesorios.find(a=>a.tipo==="velcro")?.centro[1]).toBeLessThan(2);
    expect(accesorios.some(a=>a.tipo==="pasacables")).toBe(false);
  }
});
it("reubica el pasacables lejos del cruce y admite un par paralelo",()=>{
  const cruce:Vector[]=[[1.75,1,.009],[1.75,3,.009]];
  const par:Vector[]=[[1,1.986,.009],[4,1.986,.009]];
  const {accesorios}=organizarPiso(plano,new Set(),[ruta,cruce,par])(ruta,true);
  expect(accesorios.find(a=>a.tipo==="pasacables")?.centro[0]).toBeGreaterThan(2.01);
});

it("amarra grupos de cuatro sin incluir otro nivel, un cruce ni una línea aislada",()=>{
  const par=(y:number,z=.009):Vector[]=>[[1,y,z],[0,y,z]];
  const rutas=[par(0),par(.015),par(.03),par(.045),par(.06),par(.075),par(.3),par(0,.309)];
  rutas.push([[0,1,.009],[0,.03,.009]]);
  const cintas=atarMazos(rutas);
  expect(cintas).toHaveLength(2);
  expect(cintas[0].ancho).toBeCloseTo(.057);
  expect(cintas[1].ancho).toBeCloseTo(.027);
  expect(cintas.every(a=>a.centro[2]===.009)).toBe(true);
});

it("respeta el color del mazo aunque las cintas queden contiguas",()=>{
  const rutas:Vector[][]=[0,.014,.028,.042].map(y=>[[1,y,0],[0,y,0]]);
  const marcas=new Map(rutas.map((r,i)=>[r,i<2?"azul":"rojo"] as const));
  const cintas=atarMazos(rutas,marcas);
  expect(cintas.map(c=>c.marca)).toEqual(["azul","rojo"]);
});
