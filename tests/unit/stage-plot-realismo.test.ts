import { expect, it } from "vitest";
import { redondearCaja } from "../../frontend/stage-plot-acordeon.ts";
import { elementoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { cruz, escalar, producto, restar, sumar } from "../../frontend/stage-plot-espacio.ts";
import { refinarContorno, subdividirPerfil, unirMangas } from "../../frontend/stage-plot-humano.ts";
import { frenteCamisa } from "../../frontend/stage-plot-vestuario.ts";
import { contactoEnTapa } from "../../frontend/stage-plot-luteria.ts";

it.each([0,38,-130])("los cantos de ambas cajas del acordeón son cerrados y conservan el frente con giro %i", giro=>{
  const e={...elementoNuevo("acordeon",2,3),giro,musico:{visible:true,estatura:1.75}};
  const cajas=equipo(e,true,true).filter(p=>p.superficie==="agudos" || p.superficie==="bajos");
  expect(cajas).toHaveLength(2);
  for(const p of cajas) {
    const original=structuredClone(p);
    const {pieza,planos}=redondearCaja(p)!;
    expect(p).toEqual(original);
    expect(planos.size).toBe(6);
    const centro=escalar(p.vertices.reduce(sumar),1/8);
    const aristas=new Map<string,number>();
    for(const cara of pieza.caras){
      const [a,b,c]=cara.map(i=>pieza.vertices[i]);
      expect(producto(cruz(restar(b,a),restar(c,a)),restar(a,centro))).toBeGreaterThan(0);
      for(const [k,i] of cara.entries()){
        const j=cara[(k+1)%4], clave=[Math.min(i,j),Math.max(i,j)].join();
        aristas.set(clave,(aristas.get(clave)??0)+1);
      }
    }
    expect([...aristas.values()].every(n=>n===2)).toBe(true);
    const frente=[...planos].find(([,id])=>id===2)![0].map(i=>pieza.vertices[i]);
    for(const [i,j] of [[1,1],[3,4]]) {
      expect(producto(restar(frente[i],frente[0]),restar(p.vertices[j],p.vertices[0]))).toBeGreaterThan(0);
    }
    for(const j of [1,3,4]){
      const eje=restar(p.vertices[j],p.vertices[0]);
      const coordenadas=pieza.vertices.map(v=>producto(restar(v,p.vertices[0]),eje)/producto(eje,eje));
      expect(Math.min(...coordenadas)).toBeCloseTo(0,9);
      expect(Math.max(...coordenadas)).toBeCloseTo(1,9);
    }
  }
});

it.each(["bajo","bateria","voz","acordeon"] as const)("la pechera mantiene su dirección y escala en %s",tipo=>{
  const e={...elementoNuevo(tipo,1,2),giro:65,musico:{visible:true,estatura:1.63}};
  const camisa=unirMangas(equipo(e,true,true)).find(p=>p.prenda==="camisa")!;
  for (const vista of [camisa,subdividirPerfil(refinarContorno(camisa))]) {
    const {alto,centro,escala}=frenteCamisa(vista);
    expect(Number.isInteger(centro)).toBe(true);
    expect(alto[0]*escala).toBeCloseTo(1560);
    expect(alto.at(-1)).toBe(0);
    expect(alto.slice(1).every((x,i)=>x<alto[i])).toBe(true);
  }
});

it.each(["guitarra","bajo"] as const)("la sombra de contacto se fija al barniz de %s incluso al girar",tipo=>{
  for (const giro of [-76,0,155]){
    const e={...elementoNuevo(tipo,1,2),giro,musico:{visible:true,estatura:1.75}};
    const tapa=equipo(e,true,true).find(p=>p.tapa)!;
    const [a,b,c]=tapa.tapa!.anclas;
    const centro=escalar([a,b,c].map(([i])=>tapa.vertices[i]).reduce(sumar),1/3);
    const apoyo=contactoEnTapa(tapa,{centro,radio:.04})!;
    expect(apoyo.x).toBeCloseTo((a[1]+b[1]+c[1])/3,7);
    expect(apoyo.y).toBeCloseTo((a[2]+b[2]+c[2])/3,7);
    expect(apoyo.peso).toBeCloseTo(.76);
    expect(contactoEnTapa(tapa,{centro:[0,0,0],radio:.04})).toBeUndefined();
  }
});
