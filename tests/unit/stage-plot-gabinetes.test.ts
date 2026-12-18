import { expect, it } from "vitest";
import { limitesMontaje, equipo } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { sobreTarimas } from "../../frontend/stage-plot-3d.ts";

it.each(["pa","sub","gabineteBajo","ampliGuitarra","cabezoteBajo"] as const)(
  "%s tiene protecciones y placa trasera sin ampliar su huella", tipo => {
    const e = elementoNuevo(tipo,0,0);
    const piezas = equipo(e,true,true);
    expect(piezas.some(p=>p.panel3d==="esquina")).toBe(true);
    expect(piezas.some(p=>p.panel3d==="placa" || p.panel3d==="rack")).toBe(true);
    // Las rejillas de PA y subgrave ya sobresalen del frente nominal.
    const {min,max} = limitesMontaje(e);
    expect(piezas.every(p=>p.vertices.every(v=>v.every((x,i)=>
      x>=min[i]-1e-6 && x<=max[i]+1e-6)))).toBe(true);
    expect(equipo(e).some(p=>p.panel3d)).toBe(false);
  });

it("el cable sube y baja por los bordes de una tarima girada",()=>{
  const tarima={...elementoNuevo("tarima",3,2),ancho:4,fondo:2,alto:.3,giro:90};
  expect(sobreTarimas([[0,2,0],[6,2,0]],[tarima])).toEqual([
    [0,2,0],[2,2,0],[2,2,.3],[4,2,.3],[4,2,0],[6,2,0]
  ]);
});
