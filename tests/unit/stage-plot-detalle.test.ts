import { expect, it } from "vitest";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { montajeEnEscena, fueraDelLienzo, franjasVisibles, mallaEnMovimiento } from "../../frontend/stage-plot-detalle.ts";
import { camaraDetalle, centrarZoom, encuadresDetalle } from "../../frontend/stage-plot-primer-plano.ts";
import { bandasTapa, proyectarCuerda } from "../../frontend/stage-plot-luteria.ts";
import { ejeDelReflejo } from "../../frontend/stage-plot-materiales.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { recortarManga, refinarContorno, unirMangas } from "../../frontend/stage-plot-humano.ts";
import { focosDelPlano, luzEscenica, sombraEntreDedos } from "../../frontend/stage-plot-3d.ts";
import { escalar, restar, sumar, unidad } from "../../frontend/stage-plot-espacio.ts";

it("reutiliza la geometría al orbitar y la sustituye al mover, girar o cambiar el músico",()=>{
  const e={...elementoNuevo("guitarra",3,2),musico:{visible:true,estatura:1.7}};
  const a=montajeEnEscena(e,true);
  const n=a.piezas.length;
  a.piezas.push(a.piezas[0]);
  const b=montajeEnEscena(e,true);
  expect(b.piezas).toHaveLength(n);
  expect(b.piezas[0]).toBe(a.piezas[0]);
  e.x=4; e.z=.3; e.giro=72;
  const c=montajeEnEscena(e,true);
  expect(c.piezas[0]).not.toBe(a.piezas[0]);
  expect(c.piezas[0].vertices).toEqual(equipo(e,true,true)[0].vertices);
  e.musico.estatura=1.95;
  const d=montajeEnEscena(e,true);
  expect(d.altura).toBeGreaterThan(c.altura);
  expect(montajeEnEscena(e,false).piezas.length).toBeLessThan(n);
});

it("conserva piezas que cruzan la pantalla y las que tienen proyección parcial",()=>{
  expect(fueraDelLienzo([[-10,2,1],[200,45,1]],100,100)).toBe(false);
  expect(fueraDelLienzo([null,[-20,25,1]],100,100)).toBe(false);
  expect(fueraDelLienzo([[-30,35,1],[-20,25,1]],100,100)).toBe(true);
});

it.each(["teclado","acordeon","trompeta","guitarra","bajo"] as const)(
  "une ambos bordes del puño en %s sin desplazar la muñeca",tipo=>{
    const e={...elementoNuevo(tipo,2,3),giro:43,musico:{visible:true}};
    const originales=equipo(e,true,true);
    const vista=unirMangas(originales).map(recortarManga);
    const puños=vista.filter(p=>p.puno==="ribete");
    expect(puños).toHaveLength(2);
    for(const p of puños){
      const i=vista.indexOf(p);
      const [manga,banda,brazo]=vista.slice(i-1,i+2).map(q=>refinarContorno(q));
      const n=banda.anilloSuave!;
      expect(manga.vertices.slice(-n)).toEqual(banda.vertices.slice(0,n));
      expect(banda.vertices.slice(-n)).toEqual(expect.arrayContaining(brazo.vertices.slice(0,n)));
      expect(brazo.unionMuneca).toBe("fin");
      expect(banda.sombraAros).toHaveLength(banda.vertices.length/n);
    }
    expect(originales.some(p=>p.puno)).toBe(false);
  });

it("mantiene los extremos de las facciones al agrupar las franjas lejanas",()=>{
  const e={...elementoNuevo("voz",0,0),musico:{visible:true}};
  const cara=equipo(e,true,true).filter(p=>p.luzFacial || p.ladoOjo);
  expect(cara.length).toBeGreaterThan(10);
  for(const p of cara){
    if(!p.caras.length) continue;
    const reducida=franjasVisibles(p,p.vertices,true);
    expect(reducida[0][0]).toBe(p.caras[0][0]);
    expect(reducida.at(-1)![1]).toBe(p.caras.at(-1)![1]);
    for(const f of reducida){
      expect(f.length).toBeGreaterThanOrEqual(3);
      expect(f.every(i=>i>=0 && i<p.vertices.length)).toBe(true);
    }
  }
});

it("atenúa solo la cara del dedo que mira a la falange vecina",()=>{
  const sombra=(x:number)=>sombraEntreDedos([0,0,0],[1,0,0],[
    {centro:[x,-.02,0],radio:.01,tramo:[0,.04,0],piel:[0,0,0]}]);
  expect(sombra(.01)).toBeCloseTo(1);
  expect(sombra(.02)).toBeCloseTo(.25);
  expect(sombra(.04)).toBe(0);
  expect(sombra(-.01)).toBe(0);
});

it("el contraluz responde a la orientación de la piel y al foco real",()=>{
  const plano=planoNuevo();
  plano.elementos=[{...elementoNuevo("beam",3,4),z:3,giro:37}];
  const focos=focosDelPlano(plano),{origen,suelo}=focos[0];
  const p=escalar(sumar(origen,suelo),.5),n=unidad(restar(origen,p));
  expect(luzEscenica([],p,n,n)).toEqual([0,0,0]);
  const a=luzEscenica(focos,p,n,n),b=luzEscenica(focos,p,escalar(n,-1),n);
  expect(a[2]).toBeGreaterThan(a[0]);
  expect(a[2]).toBeGreaterThan(b[2]);
});

it.each(["acordeon","guitarra","guacharaca","cajaVallenata","teclado","bajo"] as const)(
  "inspecciona %s sin editar el montaje ni la posición del equipo",tipo=>{
    const e={...elementoNuevo(tipo,4,5),giro:32,z:.15,musico:{visible:true}};
    const original=structuredClone(e);
    const {piezas,tomas,instrumento}=encuadresDetalle(e,true);
    expect(instrumento?.length).toBeGreaterThan(0);
    const conjunto=new Set(piezas);
    expect(instrumento!.every(p=>conjunto.has(p) && !p.yema && p.acabado!=="rostro")).toBe(true);
    expect(tomas.map(t=>t.nombre)).toEqual(["Completo","Instrumento","Rostro","Mano izquierda","Mano derecha"]);
    for(const toma of tomas){
      const cam=camaraDetalle(toma,1080,720,1);
      expect(cam.proyectar(toma.centro)?.slice(0,2)).toEqual([540,360]);
      expect(toma.radio).toBeGreaterThan(.04);
      expect(toma.radio).toBeLessThan(1.6);
    }
    for(const p of piezas){
      const caras=mallaEnMovimiento(p);
      if(caras===p.caras) continue;
      expect(caras.every(f=>f.every(i=>i>=0 && i<p.vertices.length))).toBe(true);
      expect(caras.length).toBeLessThanOrEqual(p.caras.length);
    }
    const oculto=encuadresDetalle(e,false);
    expect(oculto.tomas).toHaveLength(1);
    expect(oculto.instrumento).toBeUndefined();
    expect(e).toEqual(original);
  });

it("la rueda conserva la proyección de un punto del instrumento y vuelve al centro al alejar",()=>{
  const {instrumento,tomas}=encuadresDetalle({...elementoNuevo("acordeon",1,1),musico:{visible:true}},true);
  const v=instrumento![0].vertices[0], toma=tomas[1];
  const [x,y]=camaraDetalle(toma,960,620,1).proyectar(v)!;
  const cursor:[number,number]=[x/960-.5,y/620-.5];
  const centro=centrarZoom(1,3,[0,0],cursor);
  const cam=camaraDetalle(toma,960,620,3,centro);
  const nuevo=cam.proyectar(v)!;
  expect(nuevo[0]).toBeCloseTo(x,8);
  expect(nuevo[1]).toBeCloseTo(y,8);
  expect(cam.proyectar(toma.centro)?.slice(0,2)).toEqual([cam.lente!.cx,cam.lente!.cy]);
  expect(centrarZoom(3,.55,centro,cursor)).toEqual([0,0]);
});

it("las juntas del panel LED cubren las sesenta posiciones una sola vez",()=>{
  const modulos=equipo(elementoNuevo("led",3,3),false,true).filter(q=>q.moduloLed!==undefined);
  expect(modulos.map(p=>p.moduloLed).sort((a,b)=>a!-b!)).toEqual(Array.from({length:60},(_,i)=>i));
});

it("mantiene la veta de luz paralela al traste en ambos sentidos de proyección",()=>{
  const fin=ejeDelReflejo([10,20,2],[110,70,2],[116,80,2],[16,30,2]);
  expect((fin[0]-10)*100+(fin[1]-20)*50).toBeCloseTo(0,8);
  expect(fin).toEqual(ejeDelReflejo([10,20,2],[16,30,2],[116,80,2],[110,70,2]));
  expect(Math.hypot(fin[0]-10,fin[1]-20)).toBeGreaterThan(5);
});

it("acorta las bandas de barniz sin huecos en una vista oblicua",()=>{
  const caras=bandasTapa([[0,0,1],[400,100,1.115],[400,120,1.115],[0,20,1]]);
  expect(caras.length).toBeGreaterThan(1);
  for(const [i,cara] of caras.entries()){
    expect(Math.abs(cara[0][2]-cara[1][2])).toBeLessThanOrEqual(.012);
    if(i){
      expect(cara[0]).toEqual(caras[i-1][1]);
      expect(cara[3]).toEqual(caras[i-1][2]);
    }
  }
  expect(caras.at(-1)?.[2]).toEqual([400,120,1.115]);
});

it.each(["bajo","guitarra"] as const)("conserva el centro de las cuerdas de %s en cada cambio de pendiente",tipo=>{
  const {piezas,tomas}=encuadresDetalle({...elementoNuevo(tipo,2,3),musico:{visible:true}},true);
  const cam=camaraDetalle(tomas[1],1600,1000,2);
  const segmentos=piezas.filter(p=>p.numeroCuerda===0);
  const vistas=segmentos.map(p=>proyectarCuerda(p,cam)!);
  expect(vistas.length).toBeGreaterThan(3);
  for(const [i,q] of vistas.entries()){
    expect(q.grosor).toBeGreaterThan(0);
    if(!i) continue;
    const v=vistas[i-1].puntos;
    const fin=escalar(sumar(v[2],v[3]),.5),inicio=escalar(sumar(q.puntos[0],q.puntos[1]),.5);
    expect(Math.hypot(...restar(fin,inicio))).toBeLessThan(.02);
  }
});
