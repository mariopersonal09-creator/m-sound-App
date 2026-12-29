import { expect, it } from "vitest";
import { elementoNuevo, leerPlano, planoNuevo, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { apoyarEnTarimas, arrastrarEn3d, capturarPosturas, editarTarima, restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";
import { esDatoFaltante, revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";

function caso(x=5, giro=0) {
  const t = {...elementoNuevo("tarima",5,3),giro};
  const e = elementoNuevo("sub",x,3);
  const p = {...planoNuevo(),rejilla:false,elementos:[t,e]};
  apoyarEnTarimas(p,e);
  return {t,e,p,controles:()=>revisarPlano(p).filter(h=>!esDatoFaltante(h)).map(h=>h.control)};
}

it("recalcula la cima al editar y conserva alturas independientes",()=>{
  const {p,t,e}=caso(5.25,30);
  const manual = {...elementoNuevo("monitor",5,3),z:1.1};
  p.elementos.push(manual);
  for(const alto of [.6,.15]){
    editarTarima(p,t,"alto",alto);
    expect(e.z).toBe(alto);
    expect(leerPlano(JSON.stringify(p)).elementos[1].z).toBe(alto);
    expect(manual.z).toBe(1.1);
  }
  expect(editarTarima(p,t,"z",40)).toBe(false);
  expect(t.z).toBe(0);
  editarTarima(p,t,"ancho",.2);
  expect(e.z).toBe(0);
});
it("arrastra verticalmente y cancela con toda la carga",()=>{
  const {p,t,e}=caso();
  const antes=capturarPosturas(p,t);
  arrastrarEn3d(p,t,[6,3,.25],0);
  expect([e.x,e.z]).toEqual([6,.55]);
  arrastrarEn3d(p,t,[6,3,0],0);
  expect(e.z).toBe(.3);
  restaurarPosturas(p,antes);
  expect([e.x,e.z]).toEqual([5,.3]);
});
it.each([[6.2,0],[5.85,90]])("avisa si sobresale la base en x=%s giro=%s",(x,giro)=>{
  expect(caso(x,giro).controles()).toContain("apoyo-parcial");
});
it("admite dos módulos contiguos y el apoyo a ras",()=>{
  const {p,t,controles}=caso(6.2);
  p.elementos.push({...elementoNuevo("tarima",7.5,3),alto:t.alto});
  expect(controles()).toEqual([]);
  expect(caso(5.75).controles()).toEqual([]);
});
it("distingue penetración lateral, separación y equipo elevado",()=>{
  expect(caso(6.30).controles()).toContain("equipos-encimados");
  expect(caso(6.70).controles()).toEqual([]);
  const {e,controles}=caso();
  e.z=.45;
  expect(controles()).toContain("revisar-apoyo");
  e.z=.15;
  expect(controles()).toContain("equipos-encimados");
});
it("usa el codo visible en el borde y ante un obstáculo",()=>{
  const e={...elementoNuevo("guacharaca",.14,3),musico:{visible:true,estatura:1.75}};
  const p: Plano={...planoNuevo(),elementos:[e]};
  const controles=()=>revisarPlano(p).filter(h=>!esDatoFaltante(h)).map(h=>h.control);
  expect(controles()).toContain("fuera-de-tarima");
  e.x=.5;
  expect(controles()).not.toContain("fuera-de-tarima");
  e.x=5;
  const bloque={...elementoNuevo("otro",4.70,2.75),ancho:.26,fondo:.32,alto:1.35};
  p.elementos.push(bloque);
  expect(controles()).toContain("equipos-encimados");
  p.elementos[1].x=4.2;
  expect(controles()).not.toContain("equipos-encimados");
});
it.each(["tomPiso","bombo","bomboAlto","tamborAlegre","cajaVallenata","micAereo"] as const)(
  "%s descansa sobre la plataforma incluso con giro", tipo=>{
    const e={...elementoNuevo(tipo,5,3),giro:37,z:.45};
    const puntos=equipo(e,true,true).flatMap(p=>p.vertices);
    expect(Math.min(...puntos.map(v=>v[2]))).toBeCloseTo(.45,6);
  });
it("el teclado genérico apoya en ambos lados a la altura de la tarima",()=>{
  const e={...elementoNuevo("teclado",5,3),z:.3};
  const pies=equipo(e,false,true).filter(p=>p.planta==="soporte");
  expect(pies).toHaveLength(2);
  for(const pie of pies) expect(Math.min(...pie.vertices.map(v=>v[2]))).toBeCloseTo(e.z,6);
});
