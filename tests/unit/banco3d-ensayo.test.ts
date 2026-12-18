import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { expect,it } from "vitest";
import { leerEnsayo, comparar, errores, trayectoria } from "../../frontend/banco3d-ensayo.ts";
import { enMovimiento, movimiento } from "../../frontend/stage-plot-dinamica.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

// Señales sintéticas para verificar unidades, fase y signos, sin atribuirlas a intérpretes.
function csv(fuelle=false){
  const filas=["tiempo_s;cadera_mm;caja_mm;tension_1_n;tension_2_n;pie_izq_n;pie_der_n"+(fuelle?";fuelle_mm":"")];
  for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24;
    filas.push([i/10,100+7*Math.cos(a),2*Math.sin(2*a),15+i,22,360,380,...(fuelle?[35*Math.sin(a)]:[])].join(";").replaceAll(".",","));
  }
  return filas.join("\n");
}

for(const tipo of ["acordeon","guitarra","bajo"] as const) it(tipo+" conserva los desfases y contrasta las fuerzas en N",()=>{
  const e=leerEnsayo(csv(tipo==="acordeon"),tipo);
  expect(e.bpm).toBeCloseTo(100);
  const original={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  const serie=[];
  for(let i=0;i<16;i++){
    const fase=i/16;
    const p=enMovimiento(original,fase,e.bpm,{},{[tipo]:e});
    const m=movimiento(p.elementos[0])!;
    expect(m.lateral).toBeCloseTo(.007*Math.cos(2*Math.PI*fase),8);
    expect(m.altura).toBeCloseTo(.002*Math.sin(4*Math.PI*fase),8);
    expect(m.aceleracion).toBeCloseTo(-m.lateral*(2*Math.PI/2.4)**2,8);
    const r=analizarPlano(p);
    expect(r.internos).toHaveLength(0);
    expect(r.contactos.filter(c=>c.yema&&c.distancia<.001)).toHaveLength(6);
    const b=r.elementos[0].equilibrio!;
    const fila=comparar(e,fase,b);
    expect(fila[0].dato).toBeCloseTo(15+fase*24);
    expect(fila[1].error).toBeCloseTo((b.tiras[1]?.inicio??b.tiras[0].fin)-22);
    expect(fila[2].modelo+fila[3].modelo).toBeCloseTo(b.reaccion);
    serie.push(fila);
  }
  expect(errores(serie)).toHaveLength(4);
  expect(trayectoria(e,"cadera_mm",1)?.x).toBeCloseTo(.007);
  expect(comparar(e,1,analizarPlano(original).elementos[0].equilibrio!)[0].dato).toBe(15);
});
it("admite registros parciales y rechaza canales inválidos y tiempos irregulares",()=>{
  const parcial="tiempo_s,pie_izq_n\n"+Array.from({length:24},(_,i)=>i/10+",350").join("\n");
  expect(leerEnsayo(parcial,"bajo").curvas).toEqual({});
  expect(()=>leerEnsayo(csv(true),"bajo")).toThrow(/fuelle/);
  expect(()=>leerEnsayo(csv().replace("0,1;","0,2;"),"bajo")).toThrow(/intervalo/);
  expect(()=>leerEnsayo(csv().replace(";360;",";-1;"),"bajo")).toThrow(/positivas/);
  expect(()=>leerEnsayo(csv().replace(";360;",";;"),"bajo")).toThrow(/inválido/);
  expect(()=>leerEnsayo(csv().replace("pie_der_n","pie_izq_n"),"bajo")).toThrow(/encabezados/);
});
it("distingue cancelación de sesgo de error absoluto",()=>{
  expect(errores([-3,1,2].map(error=>[{nombre:"Pie",dato:30,modelo:30+error,error}]))[0])
    .toEqual({nombre:"Pie",sesgo:0,absoluto:2,maximo:3});
});

it("el perfil de Oslo es opcional y el ángulo medido tiene prioridad",()=>{
  const p={...planoNuevo(),elementos:[elementoNuevo("guitarra",5,3)]};
  const perfil={guitarra:{oslo:true}};
  const paso=movimiento(enMovimiento(p,.125,100,perfil).elementos[0])!;
  expect(paso.altura).toBeCloseTo(.003148,8);
  expect(paso.giro.x*180/Math.PI).toBeCloseTo(-.20705008*3.148,7);
  expect(movimiento(enMovimiento(p,.125,100).elementos[0])!.giro.x).toBeCloseTo(0);
  const filas=Array.from({length:24},(_,i)=>i/10+","+(24+Math.sin(2*Math.PI*i/24)));
  const texto="tiempo_s,mastil_deg\n"+filas.join("\n");
  for(const tipo of ["guitarra","bajo"] as const){
    const ensayo=leerEnsayo(texto,tipo);
    const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
    const actual=enMovimiento(plano,.25,100,perfil,{[tipo]:ensayo});
    const giro=movimiento(actual.elementos[0])!.giro;
    expect(giro.x).toBeCloseTo(Math.PI/180,8);
    expect(giro.a).toBeCloseTo(-Math.PI/180*(2*Math.PI/2.4)**2,8);
    const r=analizarPlano(actual);
    expect(r.internos).toHaveLength(0);
    expect(r.contactos.filter(c=>c.yema&&c.distancia<.001)).toHaveLength(6);
    expect(r.elementos[0].equilibrio!.momento).toBeCloseTo(0,7);
  }
  expect(()=>leerEnsayo(texto,"acordeon")).toThrow(/mástil/);
});

it("las posturas de estudio conservan las suelas y los contactos al cambiar la caja o el mástil",()=>{
  for(const tipo of ["acordeon","bajo"] as const){
    const p={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:tipo==="bajo"?1.73:1.88,visible:true}}]};
    const medir=(estudio:boolean)=>{
      const plano=enMovimiento(p,.625,100,{[tipo]:{estudio}});
      const r=analizarPlano(plano);
      const b=r.elementos[0].equilibrio!;
      expect(r.internos).toHaveLength(0);
      expect(r.contactos.filter(c=>c.yema&&c.distancia<.001)).toHaveLength(6);
      expect(b.margen).toBeGreaterThan(0);
      expect(b.momento).toBeCloseTo(0,7);
      expect(b.flexionCodos).toHaveLength(2);
      const suelas=piezasLocales(plano.elementos[0]).flatMap(q=>q.vertices.filter(v=>v[2]===0));
      return {b,suelas};
    };
    const base=medir(false),perfil=medir(true);
    expect(perfil.suelas).toEqual(base.suelas);
    if(tipo==="bajo") expect(perfil.b.inclinacionMastil).toBeCloseTo(34.79,1);
    else{
      expect(perfil.b.flexionCodos![0]).toBeLessThan(base.b.flexionCodos![0]);
      expect(perfil.b.flexionCodos![1]).toBeGreaterThan(base.b.flexionCodos![1]);
    }
  }
});

for(const tipo of ["acordeon","bajo"] as const) it(tipo+" separa el apoyo corporal del peso y la aceleración sin mover los pies",()=>{
  const p={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:1.75,visible:true}}]};
  function medir(centrar:boolean,fase:number){
    const plano=enMovimiento(p,fase,100,{[tipo]:{centrar,estudio:true}});
    const informe=analizarPlano(plano);
    const b=informe.elementos[0].equilibrio!;
    const pies=piezasLocales(plano.elementos[0]).flatMap(q=>q.vertices.filter(v=>v[2]===0));
    expect(informe.internos).toHaveLength(0);
    expect(informe.contactos.filter(c=>c.yema&&c.distancia<.001)).toHaveLength(6);
    expect(b.margen).toBeGreaterThan(0);
    return {b,pies};
  }
  const original=medir(false,0),centrada=medir(true,0);
  expect(original.b.derechaPostura).toBeGreaterThan(.63);
  expect(centrada.b.derechaPostura).toBeCloseTo(.5,8);
  expect(centrada.b.derechaEstatica).toBeCloseTo(1-centrada.b.pieIzquierdo,8);
  expect(centrada.b.derechaEstatica).not.toBeCloseTo(.5,4);
  expect(centrada.pies).toEqual(original.pies);
  for(const fase of [.25,.75]){
    const base=medir(false,fase),otra=medir(true,fase);
    expect(otra.pies).toEqual(original.pies);
    expect(otra.b.pieIzquierdo-base.b.pieIzquierdo).toBeCloseTo(original.b.derechaPostura-.5,7);
    expect(otra.b.tiras).toEqual(base.b.tiras);
    expect(otra.b.derechaEstatica).not.toBeCloseTo(1-otra.b.pieIzquierdo,4);
  }
});

for(const tipo of ["acordeon","bajo"] as const) it(tipo+" centra el ciclo, acentúa a la derecha y respeta la captura",()=>{
  const p={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:1.75,visible:true}}]};
  const ajustes={[tipo]:{centrar:true,expresivo:true,cadera:22}};
  const paso=(fase:number,bpm=100)=>movimiento(enMovimiento(p,fase,bpm,ajustes).elementos[0])!;
  for(const fase of [0,1]){
    expect(paso(fase).lateral).toBeCloseTo(0,10);
    expect(paso(fase).aceleracion).toBeCloseTo(0,10);
  }
  expect(paso(.5).lateral).toBeCloseTo(-.022,9);
  expect(paso(.25).lateral).toBeCloseTo(paso(.75).lateral,9);
  for(const bpm of [60,100,140]) for(const f of [.13,.38,.5,.88]){
    const h=.0001,dt=h*240/bpm;
    const a=(paso(f+h,bpm).lateral-2*paso(f,bpm).lateral+paso(f-h,bpm).lateral)/dt**2;
    expect(paso(f,bpm).aceleracion).toBeCloseTo(a,6);
  }
  const apoyo=(fase:number)=>analizarPlano(enMovimiento(p,fase,100,ajustes)).elementos[0].equilibrio!;
  expect(apoyo(0).derechaPostura).toBeCloseTo(.5,8);
  expect(apoyo(.5).pieIzquierdo).toBeLessThan(apoyo(0).pieIzquierdo);
  expect(apoyo(1).pieIzquierdo).toBeCloseTo(apoyo(0).pieIzquierdo,8);
  const e=leerEnsayo(csv(tipo==="acordeon"),tipo);
  const captura=movimiento(enMovimiento(p,.375,100,ajustes,{[tipo]:e}).elementos[0])!;
  const medida=trayectoria(e,"cadera_mm",.375)!;
  expect(captura.lateral).toBeCloseTo(medida.x,10);
  expect(captura.aceleracion).toBeCloseTo(medida.a,10);
});
