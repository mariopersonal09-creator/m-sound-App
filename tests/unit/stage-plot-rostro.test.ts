import { expect, it } from "vitest";
import { montajeMusico, type Pieza } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, expresiones, formasRostro, type Apariencia, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { encoger, seCruzan } from "../../frontend/stage-plot-cruces.ts";

const figura=(tipo:Tipo,apariencia:Apariencia={},estatura=1.75)=>
  montajeMusico({...elementoNuevo(tipo,0,0),musico:{visible:true,estatura,apariencia}})!;
const labios=(p:Pieza[])=>p.filter(q=>q.luzFacial && !q.ladoOjo);
const centro=(p:Pieza)=>p.vertices.slice(p.vertices.length/2-1,p.vertices.length/2+1);

it.each(formasRostro)("coordina ojos, boca y mejillas en el rostro %s",rostro=>{
  const rasgos=(expresion:Apariencia["expresion"])=>{
    const {cuerpo}=figura("guitarra",{rostro,expresion});
    const ojo=centro(cuerpo.find(p=>p.capaOjo===1)!);
    const boca=labios(cuerpo);
    const cara=cuerpo.find(p=>p.acabado==="rostro")!;
    const n=cara.anilloSuave!;
    const pomulo=cara.vertices[9*n+Math.round(n*.84)];
    return {inferior:ojo[0][2],superior:ojo[1][2],pomulo:pomulo[2],
      comisura:boca[0].vertices.at(-1)![2],ancho:boca[0].vertices.at(-1)![0]-boca[0].vertices[0][0]};
  };
  const serena=rasgos("serena"), sonrisa=rasgos("sonriente"), concentracion=rasgos("concentrada");
  expect(sonrisa.inferior).toBeGreaterThan(serena.inferior);
  expect(sonrisa.pomulo).toBeGreaterThan(serena.pomulo);
  expect(sonrisa.comisura).toBeGreaterThan(serena.comisura);
  expect(sonrisa.ancho).toBeGreaterThan(serena.ancho);
  expect(concentracion.superior).toBeLessThan(serena.superior);
  expect(concentracion.ancho).toBeLessThan(serena.ancho);
});

it.each(expresiones)("conserva los bordes de la boca y el sombreado al cantar con expresión %s",expresion=>{
  const {cuerpo}=figura("voz",{expresion});
  const bandas=labios(cuerpo);
  for(const [i,p] of bandas.entries()){
    expect(p.luzFacial).toHaveLength(p.vertices.length);
    expect(p.luzFacial!.every(t=>Number.isFinite(t) && t>0)).toBe(true);
    if(i) expect(p.vertices.filter((_,j)=>j%2===0)).toEqual(bandas[i-1].vertices.filter((_,j)=>j%2===1));
  }
  const alto=centro(bandas.at(-1)!)[1][2]-centro(bandas[0])[0][2];
  expect(alto).toBeGreaterThan(.025);
});

it.each(["trompeta","trombon","saxofon"] as const)("%s conserva el contacto con los labios y deja libre la nariz",tipo=>{
  for(const estatura of [1.2,1.75,2.2]){
    const {cuerpo,instrumento}=figura(tipo,{rostro:"cuadrado",expresion:"sonriente"},estatura);
    const nariz=cuerpo.find(p=>p.acabado==="nariz")!;
    const frente=Math.min(...labios(cuerpo).flatMap(p=>p.vertices.map(v=>v[1])));
    const extremo=Math.max(...instrumento.flatMap(p=>p.vertices.map(v=>v[1])));
    expect(Math.abs(frente-extremo)).toBeLessThan(.004);
    const volumen=encoger(nariz.vertices,.001);
    expect(instrumento.some(p=>seCruzan(volumen,encoger(p.vertices,.001)))).toBe(false);
  }
});
