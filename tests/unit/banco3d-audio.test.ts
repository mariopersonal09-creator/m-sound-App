import {it,expect} from "vitest";
import {detectarAcentos,gestoAudio} from "../../frontend/banco3d-audio.ts";
import {movimiento,enMovimiento} from "../../frontend/stage-plot-dinamica.ts";
import {elementoNuevo,planoNuevo} from "../../frontend/stage-plot-modelo.ts";
import {leerEnsayo} from "../../frontend/banco3d-ensayo.ts";
import {analizarPlano} from "../../frontend/banco3d-analisis.ts";
import {piezasLocales} from "../../frontend/stage-plot-equipo.ts";

const hz=16000;
function tonos(hzNota:number){
  return Float32Array.from({length:hz*3},(_,i)=>{
    const t=i/hz;
    return [.52,1.31,2.23].reduce((s,p,j)=>s+(t>=p && t<p+.26 ?
      (j===1?.45:.9)*Math.sin(2*Math.PI*hzNota*(t-p))*Math.exp(-8*(t-p)):0),0);
  });
}
it("ignora el silencio",()=>{
  expect(detectarAcentos([new Float32Array(hz)],hz,"mezcla")).toEqual({bajo:[],acordeon:[]});
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" reconoce tiempos e intensidad incluso en estéreo en contrafase",()=>{
  const canal=tonos(tipo==="bajo"?65:720);
  const acentos=detectarAcentos([canal,canal.map(x=>-x)],hz,tipo)[tipo]!;
  expect(acentos.length).toBe(3);
  acentos.forEach((a,i)=>expect(Math.abs(a.t-[.52,1.31,2.23][i])).toBeLessThan(.03));
  expect(acentos[1].fuerza).toBeLessThan(acentos[0].fuerza);
  const plano={...planoNuevo(),elementos:[elementoNuevo(tipo,5,3)]};
  const perfil={[tipo]:{centrar:true,expresivo:true,sincronizar:true,cadera:20}};
  const paso=(segundos:number)=>movimiento(enMovimiento(plano,.2,100,perfil,{},0,{pista:{[tipo]:acentos},segundos}).elementos[0])!;
  expect(paso(acentos[0].t).lateral).toBeLessThan(paso(acentos[1].t).lateral);
  expect(paso(0).lateral).toBeCloseTo(0,9);
  const ensayo=leerEnsayo(["tiempo_s;cadera_mm",...Array.from({length:24},(_,i)=>i/10+";0")].join("\n"),tipo);
  const medido=enMovimiento(plano,.2,100,perfil,{[tipo]:ensayo},0,{pista:{[tipo]:acentos},segundos:acentos[0].t});
  expect(movimiento(medido.elementos[0])!.lateral).toBeCloseTo(0,8);
  expect(movimiento(medido.elementos[0])!.descenso).toBe(0);
});
for(const tipo of ["acordeon","bajo"] as const) it(tipo+" flexiona las rodillas sin desplazar los pies ni soltar el instrumento",()=>{
  const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{estatura:1.75,visible:true}}]};
  const pista={[tipo]:[{t:1,fuerza:1}]};
  const escena=(segundos:number,cadera=24)=>enMovimiento(plano,0,100,
    {[tipo]:{estudio:true,centrar:true,expresivo:true,sincronizar:true,cadera,caja:0}}, {},0,{pista,segundos});
  const paso=(t:number)=>movimiento(escena(t).elementos[0])!;
  const h=.0001;
  for(const t of [.74,1,1.12]){
    expect(paso(t).azCuerpo).toBeCloseTo((2*paso(t).descenso-paso(t-h).descenso-paso(t+h).descenso)/h**2,5);
  }
  expect(paso(1).descenso).toBeCloseTo(.00384,7);
  expect(movimiento(escena(1,0).elementos[0])!.descenso).toBe(0);
  const ataque=escena(1),antes=piezasLocales(escena(0).elementos[0]),ahora=piezasLocales(ataque.elementos[0]);
  const suelas=(p:typeof antes)=>p.flatMap(q=>q.vertices.filter(v=>v[2]===0));
  expect(suelas(antes).length).toBeGreaterThan(0);
  expect(suelas(ahora)).toEqual(suelas(antes));
  const rodillas=(p:typeof antes)=>p.filter(q=>q.prenda==="pantalon").map(q=>
    Math.min(...q.vertices.filter(v=>Math.abs(v[2]-.5)<.07).map(v=>v[1])));
  const inicio=rodillas(antes);
  expect(inicio).toHaveLength(2);
  rodillas(ahora).forEach((y,i)=>expect(y).toBeLessThan(inicio[i]-.004));
  const revision=analizarPlano(ataque),balance=revision.elementos[0].equilibrio!;
  expect(balance.descenso).toBeCloseTo(.00384,7);
  expect(revision.internos).toHaveLength(0);
  expect(revision.contactos.filter(c=>c.yema && c.distancia<.001)).toHaveLength(6);
  expect(balance.margen).toBeGreaterThan(0);
  expect(balance.momento).toBeCloseTo(0,6);
  expect(balance.reaccion).toBeCloseTo((balance.masaMusico+balance.kg)*(9.81+paso(1).azCuerpo),5);
});
it("la aceleración corresponde a la trayectoria incluso entre dos acentos",()=>{
  const a=[{t:.6,fuerza:1},{t:1.06,fuerza:.6}];
  const f=(t:number)=>gestoAudio(a,t),h=.00001;
  for(const t of [.15,.32,.6,.78,.99,1.06,1.51]){
    expect(f(t).a).toBeCloseTo((f(t-h).x-2*f(t).x+f(t+h).x)/h**2,4);
  }
});
it("distingue ataques separados de graves y medios en una mezcla",()=>{
  const graves=tonos(65),medios=tonos(900);
  const mezcla=graves.map((x,i)=>x+(medios[i-6400]??0));
  const pista=detectarAcentos([mezcla],hz,"mezcla");
  expect(pista.bajo).toHaveLength(3);
  expect(pista.acordeon).toHaveLength(3);
  expect(pista.bajo![0].t).toBeCloseTo(.52,1);
  expect(pista.acordeon![0].t).toBeCloseTo(.92,1);
});

function muestra(nota:(t:number)=>number){
  return Float32Array.from({length:hz*2},(_,i)=>{
    const t=i/hz-.4;
    return t<0 || t>.5 ? 0 : nota(t);
  });
}
const seno=(f:number,t:number)=>Math.sin(2*Math.PI*f*t);
const bombo=muestra(t=>Math.exp(-30*t)*seno(49+70*Math.exp(-30*t),t));
const voz=muestra(t=>seno(185,t)+.9*seno(370,t)+.8*seno(555,t)+.55*seno(925,t));
it("descarta el barrido del bombo y la serie armónica de una sola voz en mezcla",()=>{
  expect(detectarAcentos([bombo],hz,"mezcla",false).bajo!.length).toBeGreaterThan(0);
  expect(detectarAcentos([voz],hz,"mezcla",false).acordeon!.length).toBeGreaterThan(0);
  expect(detectarAcentos([bombo],hz,"mezcla").bajo).toHaveLength(0);
  expect(detectarAcentos([voz],hz,"mezcla").acordeon).toHaveLength(0);
  expect(detectarAcentos([voz],hz,"acordeon").acordeon!.length).toBeGreaterThan(0);
});
it("conserva una nota grave durante un golpe y un acorde simultáneo con voz",()=>{
  const grave=muestra(t=>.72*seno(72,t)).map((v,i)=>v+bombo[i]);
  const acorde=muestra(t=>seno(440,t)+seno(659,t)).map((v,i)=>v+voz[i]);
  const mezcla=grave.map((v,i)=>v+acorde[i]);
  for(const canales of [[mezcla],[mezcla,mezcla.map(x=>-x)]]){
    const r=detectarAcentos(canales,hz,"mezcla");
    expect(r.bajo![0]?.t).toBeCloseTo(.4,1);
    expect(r.acordeon![0]?.t).toBeCloseTo(.4,1);
  }
});

it("rescata ataques articulados de menos de 90 ms con dos bandas activas",()=>{
  const bajos=muestra(t=>t<.082 ? seno(73,t)+.65*seno(146,t)+.5*seno(219,t):0);
  const acordes=muestra(t=>t<.08 ? seno(440,t)+.8*seno(659,t)+.4*seno(880,t):0);
  const x=bajos.map((v,i)=>v+(acordes[i-8000]??0));
  const pista=detectarAcentos([x],hz,"mezcla");
  expect(pista.bajo![0]?.t).toBeCloseTo(.4,1);
  expect(pista.acordeon![0]?.t).toBeCloseTo(.9,1);
});
it("un golpe breve sin parciales y una sola serie vocal no generan acentos adicionales",()=>{
  const vozCorta=muestra(t=>t<.07 ? seno(190,t)+.9*seno(380,t)+.8*seno(570,t):0);
  expect(detectarAcentos([vozCorta],hz,"mezcla").acordeon).toHaveLength(0);
  expect(detectarAcentos([bombo],hz,"mezcla").bajo).toHaveLength(0);
});
it("distingue dos notas con armónicos propios de una serie grave con los mismos intervalos",()=>{
  const serie=muestra(t=>t<.08 ? seno(150,t)+.8*seno(300,t)+.7*seno(450,t)+.4*seno(600,t)+.3*seno(900,t):0);
  const acorde=muestra(t=>t<.08 ? seno(102,t)+.75*seno(315,t)+.65*seno(391,t)+.35*seno(630,t)+.3*seno(782,t):0);
  expect(detectarAcentos([serie],hz,"mezcla").acordeon).toHaveLength(0);
  expect(detectarAcentos([acorde],hz,"mezcla").acordeon![0]?.t).toBeCloseTo(.4,1);
});
