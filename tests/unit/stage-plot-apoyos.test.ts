import { expect, it } from "vitest";
import { caja } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { apoyoLibre, bordeTarima, mapaApoyos, rodearApoyos } from "../../frontend/stage-plot-apoyos.ts";
import type { Vector } from "../../frontend/stage-plot-espacio.ts";

const elemento=elementoNuevo("teclado",2,2);
const ruta:Vector[]=[[1,2,.009],[3,2,.009]];
it("pasa bajo la mesa y evita la pata sin cambiar las terminales",()=>{
  const mesa=caja(2,2,.75,1,.6,.1,"#000");
  const pata=caja(2,2,0,.08,.25,.75,"#000");
  expect(rodearApoyos(ruta,mapaApoyos([{elemento,piezas:[mesa]}]))).toEqual(ruta);
  const mapa=mapaApoyos([{elemento,piezas:[mesa,pata]}]);
  const curva=rodearApoyos(ruta,mapa);
  expect(curva[0]).toEqual(ruta[0]);
  expect(curva.at(-1)).toEqual(ruta[1]);
  expect(curva.length).toBeGreaterThan(2);
  for(let i=1;i<curva.length;i++) for(let j=0;j<=100;j++){
    const a=curva[i-1], b=curva[i], t=j/100;
    const x=a[0]+t*(b[0]-a[0]), y=a[1]+t*(b[1]-a[1]);
    expect(Math.abs(x-2)>.04 || Math.abs(y-2)>.125).toBe(true);
  }
  const libre=apoyoLibre([2,2,.009],mapa);
  expect(Math.abs(libre[0]-2)).toBeGreaterThan(.04);
  expect(libre[2]).toBe(.009);
});
it("conserva el paso por encima de la tarima sin cortar su canto",()=>{
  const r=bordeTarima([[0,0,0],[1,0,0],[1,0,.3],[2,0,.3],[2,0,0],[3,0,0]]);
  expect(r.length).toBeGreaterThan(6);
  expect(r.every(([x,,z])=>x<=1 || x>=2 || z>=.3)).toBe(true);
});
