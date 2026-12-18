import {expect,it} from "vitest";
import {equipo} from "../../frontend/stage-plot-equipo.ts";
import {elementoNuevo,planoNuevo} from "../../frontend/stage-plot-modelo.ts";
import {caida,holgura,prepararTendidos,tomasCaja} from "../../frontend/stage-plot-tendidos.ts";
import {catalogoComercial,nombreComercial} from "../../frontend/stage-plot-marcas.ts";

it.each([0,90,-135])("enlaza dos salidas con puertos independientes a %s grados",giro=>{
  const caja={...elementoNuevo("caja",2,3),giro,z:.25};
  const piano=elementoNuevo("teclado",4,1);
  piano.entradas=[2,9].map(puerto=>({canal:puerto,senal:"Línea",patch:{cajaId:caja.id,puerto}}));
  const plano={...planoNuevo(),elementos:[piano,caja],cableado:{visible:true,margenM:1}};
  const objetos=plano.elementos.map(elemento=>({elemento,piezas:equipo(elemento,true,true)}));
  const cables=prepararTendidos(plano,objetos);
  expect(cables.map(c=>c.puerto)).toEqual([2,9]);
  expect(cables[0].origen[0]).not.toEqual(cables[1].origen[0]);
  for (const c of cables) {
    const toma=tomasCaja(caja,[2,9]).find(t=>t.puerto===c.puerto)!;
    expect(c.destino.at(-1)!.slice(0,2)).toEqual(toma.centro.slice(0,2));
    expect(c.destino.at(-1)![2]).toBeGreaterThan(caja.z+caja.alto);
  }
  plano.cableado.visible=false;
  expect(prepararTendidos(plano,objetos)).toEqual([]);
});
it("no crea cientos de tomas para un patch disperso",()=>{
  expect(tomasCaja(elementoNuevo("caja",0,0),[999,7]).map(t=>t.puerto)).toEqual([7,999]);
});
it("la caída sale del conector y se apoya en el piso",()=>{
  const curva=caida([0,0,.25],[0,0,1],[0,.42,.009]);
  expect(curva[1][2]).toBeGreaterThan(.25);
  expect(curva.at(-1)).toEqual([0,.42,.009]);
});
it.each(catalogoComercial.map(f=>[nombreComercial(f),f.tipo] as const))("dibuja %s sin coordenadas inválidas",(modeloComercial,tipo)=>{
  const piezas=equipo({...elementoNuevo(tipo,0,0),modeloComercial},true,true);
  expect(piezas.length).toBeGreaterThan(0);
  expect(piezas.every(p=>p.vertices.every(v=>v.every(Number.isFinite)))).toBe(true);
});

it("mantiene la holgura sobre el piso entre apoyos fijos",()=>{
  const curva=holgura([[0,0,.009],[4,0,.009]],3);
  expect(curva[0]).toEqual([0,0,.009]);
  expect(curva.at(-1)).toEqual([4,0,.009]);
  expect(curva.every(([,y,z])=>Math.abs(y)<=.085 && z===.009)).toBe(true);
  expect(curva.some(([,y])=>Math.abs(y)>.01)).toBe(true);
});
it.each([["pad","Roland SPD-SX"],["bateriaMalla","Roland TD-17KVX2"]] as const)("ancla el par estéreo al panel posterior de %s",(tipo,modeloComercial)=>{
  const caja=elementoNuevo("caja",1,1);
  const e={...elementoNuevo(tipo,3,3),modeloComercial};
  e.entradas=[1,2].map(puerto=>({canal:puerto,senal:"Línea",patch:{cajaId:caja.id,puerto}}));
  const plano={...planoNuevo(),elementos:[e,caja],cableado:{visible:true,margenM:1}};
  const piezas=equipo(e,true,true);
  const panel=tipo==="pad"?piezas[0]:piezas.find(p=>p.salidasModulo)!;
  const cables=prepararTendidos(plano,[{elemento:e,piezas},{elemento:caja,piezas:equipo(caja)}]);
  const [l,r]=cables.map(c=>c.origen[0]);
  expect(l[0]).toBeGreaterThan(r[0]);
  for(const punto of [l,r]){
    expect(punto[1]).toBeCloseTo(panel.vertices[0][1]-.007*4.6,5);
    expect(punto[2]).toBeCloseTo((panel.vertices[0][2]+panel.vertices[4][2])/2,5);
  }
});

it.each([0, 90, -135])("el cable sale del centro de cada jack del modulo girado %s grados", giro=>{
  const caja=elementoNuevo("caja",1,1);
  const e={...elementoNuevo("bateriaMalla",3,3),modeloComercial:"Roland TD-17KVX2",giro};
  e.entradas=[1,2].map(puerto=>({canal:puerto,senal:"Linea",patch:{cajaId:caja.id,puerto}}));
  const plano={...planoNuevo(),elementos:[e,caja],cableado:{visible:true,margenM:1}};
  const piezas=equipo(e,true,true);
  const tomas=piezas.filter(p=>p.frente==="jack");
  const cables=prepararTendidos(plano,[{elemento:e,piezas},{elemento:caja,piezas:equipo(caja)}]);
  expect(tomas).toHaveLength(2);
  expect(cables).toHaveLength(2);
  tomas.forEach((p,i)=>{
    const n=p.ladosCilindro!;
    const v=p.vertices;
    const eje=v[0].map((x,j)=>v[n][j]-x);
    const longitud=Math.hypot(...eje);
    for(let j=0;j<3;j++){
      const centro=(v[0][j]+v[n/2][j])/2;
      expect(cables[i].origen[0][j]).toBeCloseTo(centro+.007*4.6*eje[j]/longitud,6);
    }
  });
});

it.each([["voz","Shure SM58"],["voz","Sennheiser e 935"],["voz",undefined],
  ["micInstrumento","Shure SM57"],["micAereo","Shure SM81"]] as const)(
  "%s %s conecta el XLR al centro del mango en tres giros",(tipo,modeloComercial)=>{
    for(const giro of [0,90,-135]){
      const caja=elementoNuevo("caja",1,1);
      const e={...elementoNuevo(tipo,4,3),modeloComercial,giro};
      e.entradas=[{canal:1,senal:"Mic",patch:{cajaId:caja.id,puerto:1}}];
      const plano={...planoNuevo(),elementos:[e,caja],cableado:{visible:true,margenM:1}};
      const piezas=equipo(e,true,true);
      const conector=piezas.find(p=>p.conectorMicro)!;
      const n=conector.anilloSuave!;
      const centro=(i:number)=>[0,1,2].map(k=>(conector.vertices[i][k]+conector.vertices[i+n/2][k])/2);
      const a=centro(0),b=centro(n),eje=a.map((x,k)=>x-b[k]);
      const [cable]=prepararTendidos(plano,[{elemento:e,piezas},{elemento:caja,piezas:equipo(caja)}]);
      a.forEach((x,k)=>expect(cable.origen[0][k]).toBeCloseTo(x+.046*eje[k]/Math.hypot(...eje),6));
      expect(piezas.some(p=>p.frente==="rejilla")).toBe(true);
      const salida=cable.origen[1].map((v,k)=>v-cable.origen[0][k]);
      const coseno=salida.reduce((s,v,k)=>s+v*eje[k],0)/(Math.hypot(...eje)*Math.hypot(...salida));
      expect(coseno).toBeGreaterThan(.99);
      expect(cable.origen.every(p=>p.every(Number.isFinite) && p[2]>=0)).toBe(true);
      if(tipo==="micAereo") expect(Math.max(...cable.origen.map(p=>p[2]))).toBeGreaterThan(a[2]+.065);
    }
  });
