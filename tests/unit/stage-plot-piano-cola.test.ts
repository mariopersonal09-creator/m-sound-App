import { it, expect } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { bancoMusicos, planoPerfil } from "../../frontend/stage-plot-banco-musicos.ts";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { montajeMusico, limitesMontaje, proyeccionesDelMontaje } from "../../frontend/stage-plot-equipo.ts";
const p=[...bancoMusicos().values()].flat().find(p=>p.instrumento==="pianoCola")!;
const e=leerPlano(JSON.stringify(planoPerfil(p))).elementos[0];
it("sitúa al pianista en la banqueta y las dos manos sobre el teclado",()=>{
  const m=montajeMusico(e,true,true)!;
  expect(e.musico?.postura).toBe("sentado");
  expect(m.asiento).toHaveLength(6);
  expect(m.instrumento.filter(k=>k.superficie==="marfil")).toHaveLength(52);
  expect(m.instrumento.filter(k=>k.superficie==="ebano")).toHaveLength(36);
  for(const mano of m.juntas.manos) {
    const puntos=mano.flatMap(p=>p.vertices);
    expect(Math.min(...puntos.map(v=>v[2]))).toBeCloseTo(.745,4);
    expect(puntos.some(([x,y,z])=>Math.abs(x)<.61 && y>.841 && y<.918 && z<.746)).toBe(true);
  }
  const [izq,der]=m.juntas.zapatos;
  expect(Math.min(...izq.vertices.map(v=>v[2]))).toBeCloseTo(0);
  expect(Math.min(...der.vertices.map(v=>v[2]))).toBeCloseTo(.036,4);
});
it("las rodillas y los pies libran el piano, de 1,20 a 2,20 m",()=>{
  for(const estatura of [1.2,1.5,1.75,1.85,1.9,2,2.1,2.2]) {
    const piano={...elementoNuevo("pianoCola",5,5),musico:{postura:"sentado" as const,estatura}};
    const informe=analizarPlano({...planoNuevo(),ancho:10,fondo:10,elementos:[piano]});
    expect(informe.internos,`${estatura} m`).toEqual([]);
    for(const c of informe.contactos) expect(c.distancia,`${estatura} m · ${c.que}`).toBeLessThanOrEqual(.03);
  }
});
it("incluye el espacio del intérprete y mantiene el piano sin músico",()=>{
  const solo=limitesMontaje(e,0,false),junto=limitesMontaje(e);
  expect(solo.max[1]-solo.min[1]).toBeCloseTo(1.86);
  expect(junto.max[1]-junto.min[1]).toBeGreaterThan(2.3);
  expect(montajeMusico(e,false)).toBeUndefined();
  expect(proyeccionesDelMontaje(e,false).length).toBeGreaterThan(88);
});