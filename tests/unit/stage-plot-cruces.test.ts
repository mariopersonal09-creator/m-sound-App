import {it,expect} from "vitest";
import {carril,indiceCruces} from "../../frontend/stage-plot-cruces-cables.ts";
import {bordeTarima} from "../../frontend/stage-plot-apoyos.ts";
import type {Vector} from "../../frontend/stage-plot-espacio.ts";

const recta:Vector[]=[[-1,0,.009],[0,0,.009],[1,0,.009]];
it("separa un par sin mover sus extremos ni levantar tramos paralelos",()=>{
  const a=carril(recta,-.5),b=carril(recta,.5);
  expect(a[0]).toEqual(b[0]);
  expect(a.at(-1)).toEqual(b.at(-1));
  expect(b[1][1]-a[1][1]).toBeCloseTo(.014);
  const cruzar=indiceCruces();
  cruzar(a);
  expect(Math.max(...cruzar(b).elevacion)).toBe(0);
});
it("levanta el segundo cable solo en la intersección a la misma altura",()=>{
  const cruzar=indiceCruces();
  cruzar(recta);
  const r=cruzar([[0,-1,.009],[0,1,.009]]);
  expect(Math.max(...r.elevacion)).toBeCloseTo(.011,4);
  expect(r.puntos.every((p,i)=>Math.abs(p[1])<.05 || !r.elevacion[i])).toBe(true);
  expect(Math.max(...cruzar([[0,-1,.309],[0,1,.309]]).elevacion)).toBe(0);
});
it("mantiene la caída fuera del faldón al subir y bajar",()=>{
  const r:Vector[]=[[0,0,0],[1,0,0],[1,0,.3],[2,0,.3]];
  const a=bordeTarima(r);
  expect(a.filter(p=>p[2]>.05 && p[2]<.25).every(p=>p[0]<1)).toBe(true);
  expect(a).toEqual(bordeTarima([...r].reverse()).reverse());
});
