import {describe,it,expect} from "vitest";
import {montajeMusico} from "../../frontend/stage-plot-equipo.ts";
import {puestoReferencia} from "../../frontend/stage-plot-referencias.ts";
import {geometriaAcustica} from "../../frontend/stage-plot-orquesta.ts";
import {objetivoMicro} from "../../frontend/stage-plot-interpretacion.ts";
import {inicial,sistema,receptor} from "../../frontend/guitarra-fisica.ts";
const g=geometriaAcustica(),s=sistema(g,inicial);
describe("Acústica de la guitarra",()=>{
 it("mantiene las distancias del puesto tridimensional",()=>{
  const m=montajeMusico(puestoReferencia("guitarraClasica"),true,true)!;
  for(const micro of ["traste12","roseta","puente"] as const){
   const {capsula}=objetivoMicro(m.juntas,{...inicial,micro},m.instrumento);
   const r=receptor(g,inicial,micro,true);
   for(const k of ["traste12","roseta","puente"] as const){
    const d=Math.hypot(...capsula.map((x,i)=>x-m.juntas.guitarra![k][i]));
    expect(Math.hypot(...r.capsula.map((x,i)=>x-g.puntos[k][i]))).toBeCloseTo(d,7);
   }
  }
 });
 it("el producto de los tres modos reproduce el determinante de la matriz dinámica",()=>{
   const f=s.k.map((x,i)=>Math.sqrt(x/s.m[i])/(2*Math.PI));
   expect(s.modos.reduce((a,b)=>a*b)).toBeCloseTo(s.helmholtz*f[1]*f[2],5);
   expect(s.modos[0]).toBeLessThan(f[1]);expect(s.modos[1]).toBeGreaterThan(f[1]);
   expect(s.modos[2]).toBeGreaterThan(f[2]);
 });
 it("al duplicar el volumen, Helmholtz cae por un factor raíz de dos",()=>{
   expect(sistema(g,{...inicial,volumen:s.litros*2}).helmholtz).toBeCloseTo(s.helmholtz/Math.SQRT2,8);
 });
 it("la flexión depende del cubo del espesor y de la rigidez de la madera",()=>{
   const doble=sistema(g,{...inicial,tapa:inicial.tapa*2});
   expect(doble.k[1]/s.k[1]).toBeCloseTo(8);
   expect(doble.m[1]).toBeGreaterThan(s.m[1]);
   expect(sistema(g,{...inicial,ef:inicial.ef*2}).k[2]/s.k[2]).toBeCloseTo(2);
   expect(sistema(g,{...inicial,rhoT:600}).modos[1]).toBeLessThan(s.modos[1]);
 });
 it("la escala cúbica y el amortiguamiento conservan sus unidades",()=>{
   expect(sistema(geometriaAcustica(1.2),inicial).litros/s.litros).toBeCloseTo(1.2**3);
   const amort=sistema(g,{...inicial,qA:5});expect(amort.modos).toEqual(s.modos);
   expect(amort.respuesta(106)).not.toEqual(s.respuesta(106));
 });
 it("la presión de una fuente puntual decae 6,02 dB al duplicar distancia",()=>{
   const coaxial={...g,puntos:{...g.puntos,roseta:g.fuentes[0]}};
   const medida=(distancia:number)=>receptor(coaxial,{...inicial,distancia,lateral:0,altura:0},"roseta",false);
   const a=medida(15),b=medida(30);
   expect(a.nivel(100,[[1,0],[0,0],[0,0]])-b.nivel(100,[[1,0],[0,0],[0,0]])).toBeCloseTo(6.0206,2);
 });
 it("las tres respuestas permanecen finitas para ambos patrones",()=>{
   for(const k of ["traste12","roseta","puente"] as const)for(const card of [true,false]){
    const r=receptor(g,inicial,k,card);
    for(let f=60;f<=300;f++)expect(Number.isFinite(r.nivel(f,s.respuesta(f)))).toBe(true);
   }
 });
 it("rechaza datos no físicos y la singularidad en la boca",()=>{
   expect(()=>sistema(g,{...inicial,rhoF:0})).toThrow();
   expect(()=>receptor(g,{...inicial,lateral:0,altura:0,distancia:2},"roseta",true)).toThrow();
 });
});