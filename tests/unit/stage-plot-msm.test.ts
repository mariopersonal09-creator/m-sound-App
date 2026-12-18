import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {leerPlano} from "../../frontend/stage-plot-modelo.ts";
import {filasDePatch} from "../../frontend/stage-plot-cableado.ts";
import {equipo} from "../../frontend/stage-plot-equipo.ts";
import {distanciaTramos,prepararTendidos,tomasCaja} from "../../frontend/stage-plot-tendidos.ts";
import {restar} from "../../frontend/stage-plot-espacio.ts";

const archivo=new URL("../../docs/revisiones/cableado/msm-32.msound-stage.json",import.meta.url);
it.each([0,90,-35])("MSM conserva las dos cajas, sus 32 entradas y los apoyos con giro %s",giro=>{
  const plano=leerPlano(readFileSync(archivo,"utf8"));
  for(const e of plano.elementos) if(e.tipo==="caja") e.giro=giro;
  const filas=filasDePatch(plano);
  const canales=filas.map(f=>f.entrada.canal);
  expect(canales).toEqual(Array.from({length:32},(_,i)=>i+1));
  const puertos=Array.from({length:16},(_,i)=>i+1);
  expect(filas.map(f=>f.puerto)).toEqual([...puertos,...puertos]);
  const inicial=JSON.stringify(plano);
  const cables=prepararTendidos(plano,plano.elementos.map(elemento=>({elemento,piezas:equipo(elemento,true,true)})));
  expect(JSON.stringify(plano)).toBe(inicial);
  expect(cables).toHaveLength(32);
  let minimo=Infinity;
  for(const [i,c] of cables.entries()){
    expect(c.mazo).toBeTruthy();
    const {caja,puerto,equipo:fuente}=filas[i];
    expect(c.puerto).toBe(puerto);
    expect(c.origen.length).toBeGreaterThan(0);
    const toma=tomasCaja(caja,puertos)[puerto-1];
    expect(c.destino.at(-1)!.slice(0,2)).toEqual(toma.centro.slice(0,2));
    expect([...c.origen,...c.suelo,...c.destino].flat().every(Number.isFinite)).toBe(true);
    if(fuente.tipo==="micPinza") expect(c.origen.at(-1)![2]).toBeCloseTo(.309);
    for(const otro of cables.slice(0,i)){
      expect(Math.hypot(...restar(c.destino[0],otro.destino[0]))).toBeGreaterThan(.01);
      if(c.color!==otro.color) continue;
      for(let j=1;j<c.destino.length;j++) for(let k=1;k<otro.destino.length;k++){
        minimo=Math.min(minimo,distanciaTramos(c.destino[j-1],c.destino[j],otro.destino[k-1],otro.destino[k]));
      }
    }
  }
  expect(minimo).toBeGreaterThanOrEqual(.008);
});

it("distingue cruces en planta de contactos reales, incluso con tramos paralelos o nulos",()=>{
  expect(distanciaTramos([0,0,0],[1,0,0],[.5,-1,.012],[.5,1,.012])).toBeCloseTo(.012);
  expect(distanciaTramos([0,0,0],[1,0,0],[.5,-1,0],[.5,1,0])).toBe(0);
  expect(distanciaTramos([0,0,0],[1,0,0],[.5,.01,0],[2,.01,0])).toBeCloseTo(.01);
  expect(distanciaTramos([0,0,0],[1,0,0],[2,0,0],[2,0,0])).toBe(1);
});
