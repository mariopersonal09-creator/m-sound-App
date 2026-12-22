import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { expect,it } from "vitest";
import { leerEnsayo, comparar, errores, trayectoria, picosApoyo, repartoPies, tiemposDeApoyo, cambiosDeApoyo } from "../../frontend/banco3d-ensayo.ts";
import { enMovimiento, movimiento } from "../../frontend/stage-plot-dinamica.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

// Señales sintéticas para verificar unidades, fase y signos, sin atribuirlas a intérpretes.
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" modula las dos rodillas por tempo y conserva el gesto a 100 BPM, el audio y los CSV",()=>{
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:1.75,visible:true}}]};
  const pico=tipo==="acordeon"?.25:.5;
  const perfil=(adaptarFlexion:boolean)=>({[tipo]:{centrar:true,expresivo:true,sincronizar:true,flexionarPatron:true,adaptarFlexion}});
  const escena=(bpm:number,fase=pico,adaptar=true)=>enMovimiento(plano,fase,bpm,perfil(adaptar));
  const paso=(bpm:number,fase=pico)=>movimiento(escena(bpm,fase).elementos[0])!;
  expect(paso(100)).toEqual(movimiento(escena(100,pico,false).elementos[0]));
  let anterior=[Infinity,Infinity,Infinity];
  for(const bpm of [60,80,100,120,140]){
    const m=paso(bpm),h=.0001;
    const fijo=movimiento(escena(bpm,pico,false).elementos[0])!;
    expect(m.lateral).toBe(fijo.lateral);
    const b=analizarPlano(escena(bpm)).elementos[0].equilibrio!;
    const ahora=[m.descenso,...b.flexionRodillas!];
    ahora.forEach((v,i)=>expect(v).toBeLessThan(anterior[i]));
    anterior=ahora;
    expect(m.azCuerpo).toBeCloseTo((2*m.descenso-paso(bpm,pico-h).descenso-paso(bpm,pico+h).descenso)/(240*h/bpm)**2,5);
  }
  const csv=leerEnsayo(["tiempo_s;cadera_z_mm",...Array.from({length:20},(_,i)=>
    [i/10,960+4*Math.cos(i*Math.PI/10)].join(";"))].join("\n"),tipo);
  const conCSV=(adaptar:boolean)=>movimiento(enMovimiento(plano,pico,120,perfil(adaptar),{[tipo]:csv}).elementos[0]);
  const conAudio=(adaptar:boolean)=>movimiento(enMovimiento(plano,pico,120,perfil(adaptar),{},0,
    {pista:{[tipo]:[{t:1,fuerza:1}]},segundos:1}).elementos[0]);
  expect(conCSV(true)).toEqual(conCSV(false));
  expect(conAudio(true)).toEqual(conAudio(false));
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" permite ensayar la flexión con el patrón sin desplazar las suelas",()=>{
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:1.75,visible:true}}]};
  const pico=tipo==="acordeon"?.25:.5;
  const escena=(fase:number,flexionarPatron=true,fuelle=88)=>enMovimiento(plano,fase,100,
    {[tipo]:{centrar:true,expresivo:true,sincronizar:true,flexionarPatron,fuelle}});
  const paso=(fase:number)=>movimiento(escena(fase).elementos[0])!;
  const suelas=(fase:number)=>piezasLocales(escena(fase).elementos[0]).flatMap(p=>p.vertices.filter(v=>v[2]===0));
  expect(suelas(pico).length).toBeGreaterThan(0);
  expect(suelas(pico)).toEqual(suelas(pico+.5));
  expect(movimiento(escena(pico,false).elementos[0])!.descenso).toBe(0);
  if(tipo==="acordeon") expect(movimiento(escena(pico,true,0).elementos[0])!.descenso).toBe(0);
  expect(paso(pico).descenso).toBeCloseTo(tipo==="acordeon"?.009:.0114,7);
  expect(paso(pico+.5).descenso).toBeCloseTo(0,7);
  const h=.0001;
  expect(paso(pico).azCuerpo).toBeCloseTo((2*paso(pico).descenso-paso(pico-h).descenso-paso(pico+h).descenso)/(2.4*h)**2,5);
  const r=analizarPlano(escena(pico));
  expect(r.internos).toHaveLength(0);
  expect(r.contactos.filter(c=>c.yema && c.distancia<.001)).toHaveLength(6);
  expect(r.elementos[0].equilibrio!.margen).toBeGreaterThan(0);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" compara las cinco señales en el cambio de apoyo sin unir extremos ni saltos sin contacto",()=>{
  const pies=[[450,350],[300,500],[400,400],[410,410],[450,350],[400,400],[450,350],[0,0]];
  const texto=["tiempo_s;rodilla_izq_deg;rodilla_der_deg;cadera_z_mm;pie_izq_n;pie_der_n",
    ...Array.from({length:24},(_,i)=>[5+i/10+(i===1?.005:0),i?16:22,i?20:14,
      i?994:1000,...(pies[i]??[350,450])].join(";"))].join("\n");
  const e=leerEnsayo(texto,tipo,true);
  const cambios=cambiosDeApoyo(e);
  expect(cambios.map(c=>c.hacia)).toEqual(["derecho","izquierdo"]);
  expect(cambios[0].segundos).toBeCloseTo(.035,9);
  expect(cambios[1].segundos).toBeCloseTo(.2,9);
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  const fase=cambios[0].fase;
  const p=enMovimiento(plano,fase,e.bpm,{},{[tipo]:e});
  const b=analizarPlano(p).elementos[0].equilibrio!;
  const fila=comparar(e,fase,b);
  expect(fila.map(v=>Math.round(v.dato))).toEqual([400,400,20,16,2]);
  expect(repartoPies(fila)[0].dato).toBeCloseTo(50,8);
  expect(cambiosDeApoyo({...e,soloReferencia:false})).toEqual([]);
  delete e.datos.pie_der_n;
  expect(cambiosDeApoyo(e)).toEqual([]);
});
it("Aveiro cambia temporalmente la masa del acordeón y conserva los movimientos medidos",()=>{
  const plano={...planoNuevo(),elementos:[{...elementoNuevo("acordeon",5,3),musico:{visible:true,estatura:1.88}}]};
  const ensayo=leerEnsayo(["tiempo_s;cadera_mm;cadera_z_mm;caja_mm",...Array.from({length:24},(_,i)=>
    [i/10,6*Math.sin(i*Math.PI/12),1000+3*Math.cos(i*Math.PI/12),1050].join(";"))].join("\n"),"acordeon");
  const ajustes={acordeon:{aveiro:false,instrumento:5.1,centrar:true}};
  const pose=()=>enMovimiento(plano,.5,100,ajustes,{acordeon:ensayo});
  const inicial=pose(),base=movimiento(inicial.elementos[0])!;
  ajustes.acordeon.aveiro=true;
  const p=pose(),m=movimiento(p.elementos[0])!,r=analizarPlano(p),b=r.elementos[0].equilibrio!;
  expect(b.kg).toBe(9.8);
  expect(m.musico).toBe(base.musico);
  expect(m.descenso).toBeCloseTo(.006,8);
  expect(m.lateral).toBeCloseTo(base.lateral,8);
  expect(b.reaccion-analizarPlano(inicial).elementos[0].equilibrio!.reaccion).toBeCloseTo((9.8-5.1)*9.81,5);
  expect(r.internos).toHaveLength(0);
  expect(b.margen).toBeGreaterThan(0);
  ajustes.acordeon.aveiro=false;
  expect(movimiento(pose().elementos[0])!.instrumento).toBe(5.1);
});
it("bajo de pie de Klugarová usa solo masa y ángulo y respeta la masa ingresada",()=>{
  const plano={...planoNuevo(),elementos:[{...elementoNuevo("bajo",5,3),musico:{visible:true,estatura:1.73}}]};
  function pose(klugarova:boolean,instrumento?:number){
    return enMovimiento(plano,.25,100,{bajo:{klugarova,instrumento,centrar:true,expresivo:true,sincronizar:true}},
      {},0,{segundos:.6,pista:{bajo:[{t:.6,fuerza:1}]}});
  }
  const p=pose(true),normal=pose(false);
  const r=analizarPlano(p),b=r.elementos[0].equilibrio!;
  expect(b.kg).toBe(4.2);
  expect(b.inclinacionMastil).toBeCloseTo(30,1);
  expect(b.descenso).toBeGreaterThan(0);
  expect(b.flexionRodillas).toEqual(analizarPlano(normal).elementos[0].equilibrio!.flexionRodillas);
  expect(b.margen).toBeGreaterThan(0);
  expect(r.internos).toHaveLength(0);
  expect(r.contactos.filter(c=>c.yema && c.distancia<.001)).toHaveLength(6);
  expect(movimiento(pose(true,5).elementos[0])!.instrumento).toBe(5);
  expect(movimiento(normal.elementos[0])!.instrumento).toBe(4.5);
});
it("sitúa los apoyos del acordeonista respecto al descenso, sin inventar una referencia si la pelvis permanece fija",()=>{
  const texto=["tiempo_s;rodilla_izq_deg;rodilla_der_deg;cadera_z_mm;pie_izq_n;pie_der_n",
    ...Array.from({length:24},(_,i)=>[20+i/10,i===2?26:20,i===7?19:12,
      i===7||i===8?990:1000,i===2?450:350,i===22?490:410].join(";"))].join("\n");
  const e=leerEnsayo(texto,"acordeon",true);
  const momentos=tiemposDeApoyo(e);
  expect(momentos.map(m=>m.fila)).toEqual([2,7,22]);
  expect(momentos.map(m=>Math.round(m.desdeDescensoMs!))).toEqual([-500,0,1500]);
  const plano={...planoNuevo(),elementos:[{...elementoNuevo("acordeon",5,3),musico:{visible:true,estatura:1.88}}]};
  const fase=momentos[1].fase;
  const p=enMovimiento(plano,fase*100/100,e.bpm,{},{acordeon:e});
  const b=analizarPlano(p).elementos[0].equilibrio!;
  expect(comparar(e,fase,b).map(c=>c.dato)).toEqual([350,410,20,19,10]);
  e.datos.cadera_z_mm!.fill(1000);
  expect(tiemposDeApoyo(e).every(m=>m.desdeDescensoMs===undefined)).toBe(true);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" calcula el apoyo con las dos fuerzas simultáneas y conserva los ceros reales",()=>{
  const texto=["tiempo_s;pie_izq_n;pie_der_n",...Array.from({length:24},(_,i)=>
    [i/10,i===0?0:300,i===0?200:100].join(";"))].join("\n");
  const e=leerEnsayo(texto,tipo,true);
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  const b=analizarPlano(plano).elementos[0].equilibrio!;
  expect(repartoPies(comparar(e,0,b)).map(v=>v.dato)).toEqual([0,100]);
  const fila=comparar(e,1/48,b);
  const apoyos=repartoPies(fila);
  expect(apoyos[0].dato).toBeCloseTo(50);
  expect(apoyos[1].modelo).toBeCloseTo(100*(1-b.pieIzquierdo));
  expect(apoyos[0].error+apoyos[1].error).toBeCloseTo(0);
  expect(repartoPies(fila.slice(0,1))).toEqual([]);
  expect(repartoPies(fila.map(c=>({...c,dato:0})))).toEqual([]);
  expect(repartoPies(comparar(e,0,{...b,pieIzquierdo:1.01}))).toEqual([]);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" conserva los cinco canales en picos entre las fases uniformes",()=>{
  const texto=["tiempo_s;rodilla_izq_deg;rodilla_der_deg;cadera_z_mm;pie_izq_n;pie_der_n",
    ...Array.from({length:48},(_,i)=>[10+i*.05+(i===7?.003:0),i===7?23:19,17,
      i===7?990:1000,i===11||i===12?510:350,i===7?460:400].join(";"))].join("\n");
  const e=leerEnsayo(texto,tipo,true);
  const picos=picosApoyo(e);
  expect(picos).toHaveLength(2);
  expect(picos[0].segundos).toBeCloseTo(.353,9);
  expect(picos[0].nombres).toEqual(["Rodilla izq.","Descenso","Fuerza der.","Apoyo der. (%)"]);
  expect(picos[1].segundos).toBeCloseTo(.55,9);
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  const p=enMovimiento(plano,picos[0].fase,e.bpm,{}, {[tipo]:e});
  const b=analizarPlano(p).elementos[0].equilibrio!;
  expect(comparar(e,picos[0].fase,b).map(m=>m.dato)).toEqual([350,460,23,17,10]);
  expect(comparar(e,.3265/2.4,b)[1].dato).toBeCloseTo(430,6);
  expect(Math.max(...Array.from({length:16},(_,i)=>comparar(e,i/16,b)[1].dato))).toBeCloseTo(400,6);
  expect(picosApoyo({...e,soloReferencia:false})).toEqual([]);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" separa máximos de fuerza y porcentaje, incluso con una fila sin apoyo",()=>{
  const valores=[[0,0],[350,550],[100,400],[550,350],[400,100]];
  const texto=["tiempo_s;pie_izq_n;pie_der_n",...Array.from({length:24},(_,i)=>
    [i/10,...(valores[i]??[400,400])].join(";"))].join("\n");
  const e=leerEnsayo(texto,tipo,true);
  expect(picosApoyo(e).map(p=>[p.segundos,p.nombres])).toEqual([
    [.1,["Fuerza der."]],[.2,["Apoyo der. (%)"]],[.3,["Fuerza izq."]],[.4,["Apoyo izq. (%)"]]
  ]);
  delete e.datos.pie_der_n;
  expect(picosApoyo(e).map(p=>p.nombres)).toEqual([["Fuerza izq."]]);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" contrasta cinco canales simultáneos sin mover la figura con la referencia",()=>{
  const datos=["tiempo_s;rodilla_izq_deg;rodilla_der_deg;cadera_z_mm;pie_izq_n;pie_der_n",
    ...Array.from({length:24},(_,i)=>[i/10,12+i,24-i,1000+12*Math.cos(i*Math.PI/12),320+i,440-i].join(";"))].join("\n");
  expect(()=>leerEnsayo(datos,tipo)).toThrow(/límite/);
  expect(()=>leerEnsayo(datos.replace(";12;24;",";-1;24;"),tipo,true)).toThrow(/rodilla/);
  const e=leerEnsayo(datos,tipo,true);
  expect(e.curvas).toEqual({});
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  const ajustes={[tipo]:{centrar:true,expresivo:true,sincronizar:true}};
  const audio={segundos:1.2,pista:{[tipo]:[{t:1.2,fuerza:1}]}};
  const p=enMovimiento(plano,.5,100,ajustes,{[tipo]:e},0,audio);
  expect(movimiento(p.elementos[0])).toEqual(movimiento(enMovimiento(plano,.5,100,ajustes,{},0,audio).elementos[0]));
  const b=analizarPlano(p).elementos[0].equilibrio!;
  const medidas=comparar(e,.5,b);
  expect(medidas.map(m=>m.dato)).toEqual([332,428,24,12,24]);
  expect(medidas[2].modelo).toBe(b.flexionRodillas![0]);
  expect(medidas[3].modelo).toBe(b.flexionRodillas![1]);
  expect(medidas[4].error).toBeCloseTo(b.descenso!*1000-24);
  expect(comparar(e,23.5/24,b)[0].dato).toBeCloseTo(331.5);
  expect(comparar(e,.5,{...b,flexionRodillas:undefined})).toHaveLength(3);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" conserva la altura relativa y cuenta una sola vez la aceleración vertical",()=>{
  const filas=Array.from({length:24},(_,i)=>{
    const z=3*Math.cos(2*Math.PI*i/24);
    return [i/10,1000+z,1100+z].join(";");
  });
  const e=leerEnsayo(["tiempo_s;cadera_z_mm;caja_mm",...filas].join("\n"),tipo);
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
  for(const fase of [0,.25,.5,.75]){
    const p=enMovimiento(plano,fase,100,{[tipo]:{estudio:true,centrar:true}},{[tipo]:e});
    const m=movimiento(p.elementos[0])!;
    const z=.003*Math.cos(fase*2*Math.PI);
    expect(m.descenso).toBeCloseTo(.003-z,8);
    expect(m.azCuerpo).toBeCloseTo(-z*(2*Math.PI/2.4)**2,8);
    expect(m.az).toBeCloseTo(m.azCuerpo,8);
    const r=analizarPlano(p);
    expect(r.internos).toHaveLength(0);
    const b=r.elementos[0].equilibrio!;
    expect(b.flexionRodillas).toHaveLength(2);
    expect(b.flexionRodillas!.every(v=>v>0 && v<60)).toBe(true);
    expect(b.reaccion).toBeCloseTo((m.musico+m.instrumento)*(9.81+m.azCuerpo),6);
    expect(b.margen).toBeGreaterThan(0);
  }
});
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

for(const tipo of ["acordeon","bajo"] as const) it(tipo+" acompaña el ritmo sin saltos entre ciclos",()=>{
  const p={...planoNuevo(),elementos:[elementoNuevo(tipo,5,3)]};
  const paso=(f:number,ciclo:number,patron="3")=>movimiento(enMovimiento(p,f,100,
    {[tipo]:{centrar:true,expresivo:true,sincronizar:true,cadera:18,patron}}, {},ciclo).elementos[0])!;
  const pico=tipo==="acordeon"?.25:.5;
  expect(paso(pico,0).lateral).toBeLessThan(paso(pico+.1,0).lateral);
  expect(paso(pico,0).lateral).not.toBeCloseTo(paso(pico,1).lateral,6);
  for(const patron of ["1","2","3","4","13","24"]) for(let i=0;i<4;i++){
    const fin=paso(1,i,patron),inicio=paso(0,(i+1)%4,patron);
    expect(fin.lateral).toBeCloseTo(inicio.lateral,10);
    expect(fin.aceleracion).toBeCloseTo(inicio.aceleracion,10);
    const h=.0001,dt=h*240/100;
    for(const f of [0,.13,.25,.5,.75,.94]){
      const m=paso(f,i,patron);
      const a=(paso(f+h,i,patron).lateral-2*m.lateral+paso(f-h,i,patron).lateral)/dt**2;
      expect(m.aceleracion).toBeCloseTo(a,6);
      if(tipo==="bajo" && f*4%1===0 && patron.includes(String(1+4*f))) expect(m.lateral).toBeLessThan(-.003);
    }
  }
});

it("el acordeón sigue el máximo de un fuelle medido y respeta la cadera del CSV",()=>{
  const p={...planoNuevo(),elementos:[elementoNuevo("acordeon",5,3)]};
  const e=leerEnsayo(["tiempo_s;fuelle_mm",...Array.from({length:24},(_,i)=>i/10+";"+(-30*Math.sin(i*Math.PI/12)))].join("\n"),"acordeon");
  const ajustes={acordeon:{centrar:true,expresivo:true,sincronizar:true,cadera:18}};
  const paso=(fase:number,ensayo=e)=>movimiento(enMovimiento(p,fase,100,ajustes,{acordeon:ensayo},2).elementos[0])!;
  expect(paso(.75).lateral).toBeCloseTo(-.018,8);
  expect(paso(.25).lateral).toBeCloseTo(0,8);
  const completo=leerEnsayo(csv(true),"acordeon");
  expect(paso(.37,completo).lateral).toBeCloseTo(trayectoria(completo,"cadera_mm",.37)!.x,9);
});
