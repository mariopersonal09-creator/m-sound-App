import { expect, it } from "vitest";
import { equipo, limitesMontaje } from "../../frontend/stage-plot-equipo.ts";
import { detallarTubo, suavizarPerfilMetal } from "../../frontend/stage-plot-metales.ts";
import { mapaPiel } from "../../frontend/stage-plot-piel.ts";
import { rugosidadMetal, ejeTorneado, reflejoTubular, tubosDelInstrumento } from "../../frontend/stage-plot-reflejos.ts";
import { subdividirPerfil, refinarContorno, relieveDorso, relieveTenar, unirNudillo } from "../../frontend/stage-plot-humano.ts";
import { aporteEspecular, focosDelPlano, reflejoDeMano } from "../../frontend/stage-plot-3d.ts";
import { cruz, restar, sumar, escalar, unidad, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

it.each(["guitarra","bajo","congas","congasTres","percusion","bateria","pa","sub","ampliGuitarra","gabineteBajo"] as const)(
  "%s conserva medición y huella al activar el detalle 3D",tipo=>{
    const e={...elementoNuevo(tipo,2,3),giro:37};
    const medida=limitesMontaje(e);
    const base=equipo(e,false);
    const detalle=equipo(e,false,true);
    expect(detalle.every(p=>p.vertices.every(v=>v.every(Number.isFinite)) &&
      p.caras.every(c=>c.length>=3 && c.every(i=>i>=0 && i<p.vertices.length)))).toBe(true);
    expect(limitesMontaje(e)).toEqual(medida);
    expect(equipo(e,false)).toEqual(base);
    expect(base.some(p=>p.herraje || p.pintura || p.tapa)).toBe(false);
    if(tipo==="guitarra" || tipo==="bajo"){
      const tapa=detalle.find(p=>p.tapa)!;
      expect(tapa.tapa!.anclas.every(([i])=>tapa.vertices[i])).toBe(true);
      expect(detalle.filter(p=>p.herraje)).toHaveLength(tipo==="bajo"?3:4);
      const devanados=detalle.filter(p=>p.pulido && p.material==="cuerda");
      expect(devanados).toHaveLength(tipo==="bajo" ? 4 : 6);
      for(const bobina of devanados){
        const n=bobina.anilloSuave!;
        const centro=escalar(bobina.vertices.slice(0,n).reduce(sumar),1/n);
        expect(detalle.some(p=>p.material==="cuerda" && !p.pulido &&
          Math.hypot(...restar(centro,escalar(p.vertices.slice(-4).reduce(sumar),.25)))<1e-8)).toBe(true);
      }
    }else if(tipo==="congas" || tipo==="congasTres" || tipo==="percusion"){
      expect(detalle.filter(p=>p.ejeVeta)).toHaveLength(tipo==="congasTres"?3:2);
    }else if(tipo==="bateria"){
      expect(detalle.filter(p=>p.golpe)).toHaveLength(base.filter(p=>p.golpe).length);
      expect(detalle.length).toBeGreaterThan(base.length);
    }else{
      expect(detalle.some(p=>p.pintura)).toBe(true);
      expect(detalle.some(p=>p.frente==="rejilla" || p.frente==="tejido")).toBe(true);
    }
  });

it.each(["teclado","acordeon","pad","bateriaMalla","bateriaCompacta"] as const)(
  "%s reserva los acabados para 3D y conserva las zonas de golpe", tipo=>{
    const e={...elementoNuevo(tipo,2,3),giro:37};
    const base=equipo(e,false);
    const medida=limitesMontaje(e);
    const detalle=equipo(e,false,true);
    const paneles=detalle.map(p=>p.superficie);
    expect(base.some(p=>p.superficie)).toBe(false);
    expect(limitesMontaje(e)).toEqual(medida);
    expect(equipo(e,false)).toEqual(base);
    expect(detalle.filter(p=>p.golpe).map(p=>p.vertices)).toEqual(base.filter(p=>p.golpe).map(p=>p.vertices));
    expect(detalle.every(p=>p.caras.every(c=>c.every(i=>p.vertices[i]?.every(Number.isFinite))))).toBe(true);
    if(tipo==="teclado"){
      expect(paneles.filter(t=>t==="marfil")).toHaveLength(52*2);
      expect(paneles.filter(t=>t==="ebano")).toHaveLength(36);
    }else if(tipo==="acordeon"){
      expect(detalle.filter(p=>p.botonera==="agudos")).toHaveLength(31);
      expect(detalle.filter(p=>p.botonera==="bajos")).toHaveLength(12);
    }else if(tipo==="pad"){
      expect(paneles.filter(t=>t==="pad")).toHaveLength(9);
      expect(paneles).toContain("multipad");
    }else{
      expect(paneles).toContain("modulo");
      expect(paneles.filter(t=>t==="plato")).toHaveLength(tipo==="bateriaMalla"?4:3);
    }
  });

it.each([["bateriaMalla","Roland TD-17KVX2"],["bateriaMalla",undefined],["bateriaCompacta",undefined]] as const)(
  "%s %s deja espacio entre el hi-hat y el modulo", (tipo,modeloComercial)=>{
    const e={...elementoNuevo(tipo,3,3),modeloComercial,giro:0};
    const piezas=equipo(e,false,true);
    const modulo=piezas.find(p=>p.salidasModulo)!;
    const charles=piezas.find(p=>p.superficie==="plato" && p.golpe)!;
    const borde=Math.max(...charles.vertices.map(v=>v[1]));
    expect(Math.min(...modulo.vertices.map(v=>v[1]))-borde).toBeGreaterThan(.015);
    expect(equipo(e,false).find(p=>p.salidasModulo)?.vertices).toEqual(modulo.vertices);
    if(modeloComercial){
      const centro=(charles.vertices[0][0]+charles.vertices[8][0])/2;
      const caja=piezas.find(p=>p.golpe && p.material==="malla")!;
      expect(centro-Math.max(...caja.vertices.map(v=>v[0]))).toBeGreaterThan(.02);
    }
  });

it.each(["bajo","guitarra","acordeon"] as const)("%s conserva los anclajes de las correas al girar y cambiar de talla",tipo=>{
  for(const [estatura,giro] of [[1.2,0],[1.75,37],[2.2,-135]]){
    const e={...elementoNuevo(tipo,2,3),giro,musico:{visible:true,estatura}};
    const vista=equipo(e,true,true);
    const bandas=vista.filter(p=>p.correaMusico==="banda");
    expect(bandas).toHaveLength(tipo==="acordeon" ? 2 : 1);
    expect(equipo(e,false,true).some(p=>p.correaMusico)).toBe(false);
    expect(equipo(e,true,false).some(p=>p.correaMusico)).toBe(false);
    const cuerpo=vista.find(p=>p.anclajesCorrea || p.superficie==="agudos")!;
    bandas.forEach((banda,i)=>{
      const v=banda.vertices, puntos=cuerpo.vertices;
      const t=i===0 ? .36 : .72;
      const fijacion=(j:number)=>sumar(puntos[j],escalar(restar(puntos[j-1],puntos[j]),t));
      const anclas=cuerpo.anclajesCorrea?.map(k=>puntos[k]) ?? [fijacion(7),fijacion(3)];
      for(const [k,j] of [[0,0],[v.length-2,1]]){
        const centro=escalar(sumar(v[k],v[k+1]),.5);
        expect(Math.hypot(...restar(centro,anclas[j]))).toBeLessThan(1e-8);
      }
      for(let j=2;j<v.length;j+=2){
        const ancho=restar(v[j],v[j+1]), anterior=restar(v[j-2],v[j-1]);
        expect(ancho.reduce((s,x,k)=>s+x*anterior[k],0)).toBeGreaterThan(0);
      }
    });
  }
});

it("el grosor de la soga del alegre se conserva en las vueltas y diagonales",()=>{
  const e=elementoNuevo("tamborAlegre",0,0);
  const sogas=equipo(e,false,true).filter(p=>p.tensor);
  expect(sogas).toHaveLength(50);
  for(const p of sogas){
    const n=p.anilloSuave!;
    expect(n).toBe(8);
    for(let i=0;i<p.vertices.length;i+=n){
      for(let j=0;j<n/2;j++) expect(Math.hypot(...restar(p.vertices[i+j],p.vertices[i+j+n/2]))).toBeCloseTo(.0048,7);
    }
  }
});

it.each(["cajaVallenata","tamborAlegre","bongo","monitor"] as const)(
  "%s conserva las medidas y reserva la malla detallada para el visor",tipo=>{
    const e=elementoNuevo(tipo,0,0);
    const base=equipo(e,false);
    const medida=limitesMontaje(e);
    const piezas=equipo(e,false,true);
    expect(equipo(e,false)).toEqual(base);
    expect(limitesMontaje(e)).toEqual(medida);
    for(const pieza of piezas) {
      expect(pieza.vertices.every(v=>v.every(Number.isFinite))).toBe(true);
      expect(pieza.caras.every(c=>c.length>=3 && c.every(i=>pieza.vertices[i]))).toBe(true);
    }
    const vertices=piezas.flatMap(p=>p.vertices);
    expect(Math.max(...vertices.map(v=>Math.abs(v[0])))).toBeLessThanOrEqual(e.ancho/2+.001);
    expect(Math.max(...vertices.map(v=>Math.abs(v[1])))).toBeLessThanOrEqual(e.fondo/2+.001);
    expect(Math.max(...vertices.map(v=>v[2]))).toBeCloseTo(e.alto,5);
    if(tipo==="monitor"){
      expect(piezas.filter(p=>p.panel3d==="asa")).toHaveLength(2);
      expect(piezas.filter(p=>p.panel3d==="conexiones")).toHaveLength(1);
      expect(piezas.filter(p=>p.frente==="rejilla")).toEqual(base.filter(p=>p.frente==="rejilla"));
    } else {
      const parches=piezas.filter(p=>p.material==="parche");
      expect(parches).toHaveLength(tipo==="bongo"?2:1);
      expect(piezas.filter(p=>p.ejeVeta)).toHaveLength(parches.length);
      expect(piezas.some(p=>p.tensor)).toBe(true);
      for(const p of parches){
        const ancho=Math.max(...p.vertices.map(v=>v[0]))-Math.min(...p.vertices.map(v=>v[0]));
        const fondo=Math.max(...p.vertices.map(v=>v[1]))-Math.min(...p.vertices.map(v=>v[1]));
        expect(Math.abs(ancho-fondo)).toBeLessThan(.001);
      }
    }
  });

it.each(["trompeta","trombon"] as const)("%s tiene pabellon hueco y conserva la planta",tipo=>{
  for (const visible of [false,true]){
    const e={...elementoNuevo(tipo,3,2),musico:{visible,postura:"pie" as const},giro:31};
    const base=equipo(e,visible);
    const detalle=equipo(e,visible,true);
    const campana=detalle.find(p=>p.bordePabellon)!;
    const n=campana.anilloSuave!, labio=campana.bordePabellon!*n;
    const diametro=(i:number)=>Math.hypot(...campana.vertices[i].map((x,k)=>x-campana.vertices[i+n/2][k]));
    expect(diametro(labio)).toBeGreaterThan(5*diametro(0));
    expect(diametro(labio)).toBeGreaterThan(5*diametro(campana.vertices.length-n));
    expect(campana.sombraAros).toHaveLength(campana.vertices.length/n);
    const fino=suavizarPerfilMetal(campana);
    expect(fino.vertices.filter((_,i)=>Math.floor(i/n)%2===0)).toEqual(campana.vertices);
    expect(fino.sombraAros).toHaveLength(fino.vertices.length/n);
    expect(fino.bordePabellon).toBe(2*campana.bordePabellon!);
    expect(detalle.filter(p=>p.pulido).every(p=>p.vertices.every(v=>v.every(Number.isFinite)) &&
      p.caras.every(c=>c.length>=3 && c.every(i=>p.vertices[i])))).toBe(true);
    expect(equipo(e,visible)).toEqual(base);
  }
});

it("el microfono de mano tiene rejilla doble y no lleva conector de cable",()=>{
  const piezas=equipo(elementoNuevo("micInalambrico",2,2),false,true);
  expect(piezas.filter(p=>p.frente==="rejilla")).toHaveLength(2);
  expect(piezas.some(p=>p.conectorMicro)).toBe(false);
});

it.each(["trompeta","trombon","guacharaca","campana","teclado","acordeon","timbales","guitarra","bajo"] as const)(
  "%s conserva los contactos de la malla 3D al girar y cambiar la estatura",tipo=>{
    for(const [estatura,giro] of [[1.45,0],[1.75,37],[1.98,-135]]){
      const e={...elementoNuevo(tipo,2,3),giro,musico:{visible:true,estatura,postura:"pie" as const}};
      const piezas=equipo(e,true,true);
      const dedos=piezas.filter(p=>p.yema);
      expect(dedos).toHaveLength(10);
      expect(dedos.filter(p=>p.pulgar)).toEqual([dedos[4],dedos[9]]);
      expect(piezas.every(p=>p.vertices.every(v=>v.every(Number.isFinite)))).toBe(true);
      const centro=(p:typeof piezas[number],n:number,fin=true)=>[0,1,2].map(k=>
        (fin ? p.vertices.slice(-n) : p.vertices.slice(0,n)).reduce((s,v)=>s+v[k],0)/n);
      const distancia=(a:number[],b:number[])=>Math.hypot(...a.map((x,k)=>x-b[k]));
      const yemas=dedos.map(p=>centro(p,8));
      const palmas=piezas.filter(p=>p.unionMuneca==="inicio");
      palmas.forEach((palma,i)=>{
        const fina=refinarContorno(palma), n=fina.anilloSuave!;
        const dorsal=relieveDorso(fina,dedos.slice(i*5,i*5+4));
        expect(dorsal.vertices.slice(0,n)).toEqual(fina.vertices.slice(0,n));
        expect(dorsal.vertices.slice(-n)).toEqual(fina.vertices.slice(-n));
        const altura=dorsal.vertices.map((v,j)=>distancia(v,fina.vertices[j]));
        expect(Math.max(...altura)).toBeLessThan(.006);
        expect(Math.max(...altura.slice(5*n,8*n))).toBeGreaterThan(.00035);
        expect(Math.max(...altura.slice(9*n,13*n))).toBeGreaterThan(.0007);
        expect(altura[2*n+n/4]).toBeGreaterThan(.0001);
        const unida=relieveTenar(fina,dedos[i*5+4]);
        expect(unida.vertices.slice(0,n)).toEqual(fina.vertices.slice(0,n));
        expect(unida.vertices.every(v=>v.every(Number.isFinite))).toBe(true);
        expect(unida.vertices.some((v,j)=>distancia(v,fina.vertices[j])>.0001)).toBe(true);
      });
      dedos.forEach((p,i)=>{
        const fino=refinarContorno(p);
        expect(distancia(centro(fino,fino.anilloSuave!),yemas[i])).toBeLessThan(1e-9);
        expect(fino.vertices.length/fino.anilloSuave!).toBeGreaterThan(7);
        expect(fino.sombraAros).toHaveLength(fino.vertices.length/fino.anilloSuave!);
        const macro=refinarContorno(fino,true);
        const unido=unirNudillo(macro,palmas[Math.floor(i/5)]);
        expect(unido.vertices.slice(8*macro.anilloSuave!)).toEqual(macro.vertices.slice(8*macro.anilloSuave!));
        expect(unido.vertices.every(v=>v.every(Number.isFinite))).toBe(true);
        if(!p.pulgar) expect(distancia(unido.vertices[0],macro.vertices[0])).toBeGreaterThan(.0001);
        expect(macro.anilloSuave).toBe(2*fino.anilloSuave!);
        expect(macro.vertices.length).toBe(2*fino.vertices.length);
        expect(distancia(centro(macro,macro.anilloSuave!),yemas[i])).toBeLessThan(1e-9);
        expect(fino.vertices.every(v=>v.every(Number.isFinite))).toBe(true);
      });
      if (tipo==="timbales") {
        const palos = piezas.filter(p=>p.color==="#ceb18b" && p.anilloSuave);
        expect(palos).toHaveLength(2);
        palos.forEach((p,i)=>{
          const a=centro(p,p.anilloSuave!,false), b=centro(p,p.anilloSuave!);
          const eje=b.map((x,k)=>x-a[k]);
          for (const yema of yemas.slice(i*5,i*5+5)) {
            const t=eje.reduce((s,v,k)=>s+v*(yema[k]-a[k]),0)/distancia(a,b)**2;
            expect(t).toBeGreaterThan(.65);
            expect(t).toBeLessThan(1.01);
            const radio=.0075+.003*t; // baqueta de 2 cm en la mano
            expect(Math.abs(distancia(yema,a.map((x,k)=>x+t*eje[k]))-radio)).toBeLessThan(.003);
          }
        });
      }
      if (tipo==="guitarra" || tipo==="bajo") {
        const central = tipo==="bajo" ? 2 : 3;
        for (const [j,numero] of [[0,central-1],[2,central],[5,central-1],[6,central],[9,0]]) {
          const separaciones = piezas.filter(p=>p.numeroCuerda===numero).map(p=>{
            const a=centro(p,4,false), b=centro(p,4);
            const eje=b.map((x,k)=>x-a[k]);
            const t=eje.reduce((s,v,k)=>s+v*(yemas[j][k]-a[k]),0)/distancia(a,b)**2;
            return distancia(yemas[j],a.map((x,k)=>x+Math.max(0,Math.min(1,t))*eje[k]));
          });
          expect(Math.min(...separaciones)).toBeLessThan(j===9 ? .0024 : .0021);
        }
      }
      if(tipo==="trompeta"){
        const pistones=piezas.filter(p=>p.contactoMano==="piston").reverse();
        expect(pistones).toHaveLength(3);
        const tubo=tubosDelInstrumento(piezas).find(t=>t.pieza.tudel)!;
        const proyectar=(v:number[])=>tubo.eje.reduce((s,x,k)=>s+x*(v[k]-tubo.inicio[k]),0);
        const t=proyectar(yemas[9]);
        const medio=pistones.slice(0,2).map(p=>proyectar(centro(p,p.anilloSuave!)));
        expect(t).toBeCloseTo((medio[0]+medio[1])/2,7);
        const eje=sumar(tubo.inicio,escalar(tubo.eje,t));
        expect(yemas[9][2]).toBeLessThan(eje[2]);
        expect(distancia(eje,yemas[9])-tubo.radio).toBeGreaterThanOrEqual(0);
        expect(distancia(eje,yemas[9])-tubo.radio).toBeLessThan(.0005);
        pistones.forEach((p,i)=>{
          const boton=centro(p,p.anilloSuave!);
          const yema=refinarContorno(dedos[5+i]);
          expect(distancia(boton,yemas[5+i])).toBeLessThan(1e-9);
          expect(Math.min(...yema.vertices.map(v=>v[2]))).toBeCloseTo(boton[2],8);
          const apoyo=yema.vertices.slice(-yema.anilloSuave!);
          expect(apoyo.every(v=>Math.abs(v[2]-boton[2])<1e-9 && distancia(v,boton)<.0078)).toBe(true);
          // La almohadilla se ensancha por encima de la huella plana.
          const n=yema.anilloSuave!;
          const borde=yema.vertices.slice(-2*n,-n);
          const ancho=(aro:typeof apoyo)=>distancia(aro[0],aro[n/2]);
          expect(ancho(apoyo)).toBeGreaterThan(.004);
          expect(ancho(borde)).toBeGreaterThan(1.15*ancho(apoyo));
          expect(borde.every(v=>v[2]>boton[2])).toBe(true);
        });
      }
      if(tipo==="trombon" || tipo==="guacharaca" || tipo==="campana" || tipo==="trompeta"){
        const agarres=piezas.filter(p=>p.contactoMano && p.contactoMano!=="piston");
        expect(agarres).toHaveLength(tipo==="trombon" || tipo==="guacharaca" ? 2 : 1);
        for(const p of agarres){
          const n=p.anilloSuave!, a=centro(p,n,false), b=centro(p,n);
          const eje=b.map((x,k)=>x-a[k]);
          const radio=distancia(a,p.vertices[0]);
          const j=p.contactoMano==="apoyo"?0:5;
          // Los cuatro dedos rodean el tubo en ángulos diferentes.
          const apoyos=yemas.slice(j,j+4).map(y=>{
            const t=eje.reduce((s,v,k)=>s+v*(y[k]-a[k]),0)/distancia(a,b)**2;
            return y.map((v,k)=>v-a[k]-t*eje[k]);
          });
          expect(distancia(apoyos[1],apoyos[3])).toBeGreaterThan(.001);
          for(const y of yemas.slice(j,j+5)){
            const t=eje.reduce((s,v,k)=>s+v*(y[k]-a[k]),0)/distancia(a,b)**2;
            expect(t).toBeGreaterThan(0);
            expect(t).toBeLessThan(1);
            expect(Math.abs(distancia(y,a.map((x,k)=>x+t*eje[k]))-radio)).toBeLessThan(.005);
          }
        }
      }
      if(tipo==="acordeon"){
        const botones=piezas.filter(p=>p.botonera).map(p=>centro(p,p.ladosCilindro!));
        for(const j of [0,5]) expect(yemas.slice(j,j+4).some(y=>botones.some(v=>distancia(v,y)<.003))).toBe(true);
      }
      if(tipo==="teclado"){
        for(const j of [0,5]) expect(yemas.slice(j,j+4).some(y=>Math.abs(y[2]-.986*e.alto)<.003)).toBe(true);
      }
    }
  });
it("el monitor in-ear conserva la planta y añade el panel en 3D",()=>{
  const e=elementoNuevo("inEar",1,1);
  expect(equipo(e,false,true).filter(p=>p.superficie==="inEar")).toHaveLength(1);
  expect(equipo(e,false).some(p=>p.superficie)).toBe(false);
});

it("el reflejo recoge el color de la lente solo dentro del haz y en la dirección especular",()=>{
  const plano = planoNuevo();
  plano.elementos = [{...elementoNuevo("parLed",3,4),z:3,giro:27},elementoNuevo("trompeta",3,2)];
  const focos = focosDelPlano(plano);
  expect(focos).toHaveLength(1);
  const {origen,suelo,lateral,radio} = focos[0];
  const punto = escalar(sumar(origen,suelo),.5);
  const haciaLente = unidad(restar(origen,punto));
  const [r,g,b] = aporteEspecular(focos,punto,haciaLente,14);
  expect(b).toBeGreaterThan(g);
  expect(g).toBeGreaterThan(r);
  expect(r).toBeGreaterThan(0);
  const fuera = sumar(punto,escalar(lateral,radio));
  expect(aporteEspecular(focos,fuera,unidad(restar(origen,fuera)),14)).toEqual([0,0,0]);
  expect(aporteEspecular(focos,punto,escalar(haciaLente,-1),14)).toEqual([0,0,0]);
  expect(aporteEspecular([],punto,haciaLente,14)).toEqual([0,0,0]);
});

it("el metal refleja la mano al pasar frente al rayo y pierde definición con la rugosidad",()=>{
  const manos = [{centro: [.07,0,0] as Vector, radio:.009, piel:[180,120,95] as Vector}];
  const cromo = reflejoDeMano(manos,[0,0,0],[1,0,0],.09)!;
  const laton = reflejoDeMano(manos,[0,0,0],[1,0,0],.16)!;
  expect(cromo.peso).toBeGreaterThan(laton.peso);
  expect(laton.peso).toBeGreaterThan(0);
  expect(cromo.piel).toEqual(manos[0].piel);
  expect(reflejoDeMano(manos,[0,0,0],[-1,0,0],.09)).toBeUndefined();
  expect(reflejoDeMano(manos,[0,.1,0],[1,0,0],.09)).toBeUndefined();
});

it("el reflejo de un tubo termina en sus extremos y sigue el giro del instrumento",()=>{
  for (const giro of [0,37,-135]) {
    const piezas=equipo({...elementoNuevo("trompeta",2,3),giro,musico:{visible:true}},true,true);
    const tubo=tubosDelInstrumento(piezas).find(t=>t.pieza.tudel)!;
    const sobre=(t:number)=>sumar(sumar(tubo.inicio,escalar(tubo.eje,t)),[0,0,.032]);
    const punto=sobre(tubo.largo/2);
    const cerca=reflejoTubular([tubo],punto,[0,0,-1],.09)!;
    expect(cerca.color).toEqual(tubo.color);
    expect(cerca.peso).toBeGreaterThan(reflejoTubular([tubo],punto,[0,0,-1],.16)!.peso);
    expect(reflejoTubular([tubo],punto,[0,0,1],.09)).toBeUndefined();
    expect(reflejoTubular([tubo],sobre(-.1),[0,0,-1],.09)).toBeUndefined();
    expect(reflejoTubular([tubo],sobre(tubo.largo+.1),[0,0,-1],.09)).toBeUndefined();
  }
});

it("los pliegues de la piel siguen el giro y la escala de la falange",()=>{
  const v:Vector[]=[[4,6,0],[16,10,0],[13,19,0],[1,15,0]];
  const m=mapaPiel(v,3,7,16,20);
  for(const [i,[x,y]] of [[0,0],[1,0],[1,1],[0,1]].entries()){
    const u=(3+x)*16, w=(7+y)*20;
    expect(m.a*u+m.c*w+m.e).toBeCloseTo(v[i][0],8);
    expect(m.b*u+m.d*w+m.f).toBeCloseTo(v[i][1],8);
  }
});

it("el brillo de la tapa torneada se orienta con la cámara y no depende del tamaño",()=>{
  const u:Vector=[1,0,0],v:Vector=[0,1,0];
  const frente=ejeTorneado(u,v,[0,0,1]);
  expect(ejeTorneado(escalar(u,.02),escalar(v,.02),[0,0,1])).toBeCloseTo(frente,9);
  expect(Math.abs(ejeTorneado(u,v,[1,0,0])-frente)).toBeGreaterThan(.5);
});

it("el primer tubo intercepta el reflejo y su curvatura desvía el segundo rebote",()=>{
  const piezas=equipo({...elementoNuevo("trompeta",2,3),musico:{visible:true}},true,true);
  const tubo=tubosDelInstrumento(piezas).find(t=>t.pieza.tudel)!;
  const fina=detallarTubo(tubo.pieza,80);
  const n=fina.anilloSuave!;
  expect(fina.vertices.length).toBeGreaterThan(tubo.pieza.vertices.length);
  expect(fina.vertices.slice(0,n)).toEqual(tubo.pieza.vertices.slice(0,n));
  expect(fina.vertices.slice(-n)).toEqual(tubo.pieza.vertices.slice(-n));
  const cerca={...tubo,inicio:[-.1,0,0] as Vector,eje:[1,0,0] as Vector,largo:.2,radio:.01};
  const lejos={...cerca,inicio:[-.1,.005,-.05] as Vector,color:[100,100,100] as Vector};
  for(const lista of [[lejos,cerca],[cerca,lejos]]){
    const r=reflejoTubular(lista,[0,.005,.03],[0,0,-1],.09)!;
    expect(r.color).toEqual(cerca.color);
    expect(r.distancia).toBeCloseTo(.03-.01*Math.sqrt(.75),6);
    expect(r.rebote![1]).toBeCloseTo(Math.sqrt(.75),6);
    expect(r.rebote![2]).toBeCloseTo(.5,6);
  }
});

it("el reflejo recorre la falange, se afina hacia la yema y acaba fuera del dedo",()=>{
  const dedo={centro:[.04,-.02,0] as Vector,tramo:[0,.04,0] as Vector,
    radio:.009,radioFin:.004,piel:[184,121,82] as Vector};
  const muestra=(y:number,z:number)=>reflejoDeMano([dedo],[0,y,z],[1,0,0],.09);
  expect(muestra(0,0)!.peso).toBeGreaterThan(.65);
  expect(muestra(-.015,.004)!.peso).toBeGreaterThan(muestra(.015,.004)!.peso);
  expect(muestra(.04,0)).toBeUndefined();
});

it("el metal muestra la piel más cercana y varía la luz a lo largo de su curva",()=>{
  const frente={centro:[.035,.004,0] as Vector,radio:.009,piel:[185,126,92] as Vector};
  const fondo={centro:[.08,0,0] as Vector,radio:.028,piel:[122,92,55] as Vector};
  for(const manos of [[frente,fondo],[fondo,frente]]){
    const arriba=reflejoDeMano(manos,[0,0,.003],[1,0,0],.09)!;
    const abajo=reflejoDeMano(manos,[0,0,-.003],[1,0,0],.09)!;
    expect(arriba.piel).toEqual(frente.piel);
    expect(arriba.luz).toBeGreaterThan(abajo.luz);
  }
});

it.each(["trombon","guacharaca","timbales","bajo","guitarra","trompeta","acordeon"] as const)(
  "%s reparte la flexión de la muñeca sin invertir el dorso",tipo=>{
    for(const estatura of [1.45,1.75,1.98]){
      const piezas=equipo({...elementoNuevo(tipo,2,3),giro:37,musico:{visible:true,estatura}},true,true);
      const brazos=piezas.filter(p=>p.unionMuneca==="fin");
      const palmas=piezas.filter(p=>p.unionMuneca==="inicio");
      expect(brazos).toHaveLength(2);
      const centros=(p:typeof piezas[number])=>{
        const n=p.anilloSuave!;
        return Array.from({length:p.vertices.length/n},(_,i)=>
          escalar(p.vertices.slice(i*n,(i+1)*n).reduce(sumar),1/n));
      };
      brazos.forEach((brazo,i)=>{
        const ruta=[...centros(brazo).slice(0,-1),...centros(palmas[i]).slice(0,5)];
        const ejes=ruta.slice(1).map((v,j)=>unidad(restar(v,ruta[j])));
        for(let k=1;k<ejes.length;k++){
          const cos=ejes[k].reduce((s,x,j)=>s+x*ejes[k-1][j],0);
          expect(cos).toBeGreaterThan(Math.cos(Math.PI/4));
        }
      });
    }
  });

it("el acabado del metal gira con el tubo y conserva el brillo frontal",()=>{
  const normal:Vector=[0,0,1], eje:Vector=[1,0,0];
  const oblicua:Vector=[.8,0,.6];
  for(const laton of [true,false]){
    const frente=rugosidadMetal(laton,normal,normal,eje);
    const axial=rugosidadMetal(laton,oblicua,normal,eje);
    const tangencial=rugosidadMetal(laton,oblicua,normal,[0,1,0]);
    expect(axial).toBeGreaterThan(frente);
    expect(tangencial).toBeLessThan(frente);
    expect(rugosidadMetal(laton,[0,.8,.6],normal,[0,-.02,0])).toBeCloseTo(axial,8);
    expect(rugosidadMetal(laton,oblicua,normal,[0,0,0])).toBe(frente);
  }
});

it.each(["trompeta","trombon"] as const)("%s refleja la curva del retorno y deja libre el centro",tipo=>{
  for(const giro of [0,37,-135]){
    const piezas=equipo({...elementoNuevo(tipo,2,3),giro},true,true);
    const retorno=piezas.find(p=>p.tuboCurvo && p.vertices.length===13*p.anilloSuave!)!;
    const tramos=tubosDelInstrumento([retorno]);
    expect(tramos).toHaveLength(12);
    const fino=suavizarPerfilMetal(suavizarPerfilMetal(retorno)), n=retorno.anilloSuave!;
    expect(fino.vertices).toHaveLength(49*n);
    expect(fino.vertices.slice(0,n)).toEqual(retorno.vertices.slice(0,n));
    expect(fino.vertices.slice(-n)).toEqual(retorno.vertices.slice(-n));
    const ultimo=tramos[11], fin=sumar(ultimo.inicio,escalar(ultimo.eje,ultimo.largo));
    const centro=escalar(sumar(tramos[0].inicio,fin),.5);
    const normal=unidad(cruz(tramos[0].eje,tramos[5].eje));
    const mirar=(v:Vector)=>reflejoTubular(tramos,sumar(v,escalar(normal,.025)),escalar(normal,-1),.09);
    expect(mirar(centro)).toBeUndefined();
    for(const t of tramos){
      const hit=mirar(sumar(t.inicio,escalar(t.eje,.5*t.largo)))!;
      expect(hit.distancia).toBeCloseTo(.025-t.radio,6);
      expect(Math.hypot(...hit.rebote!)).toBeCloseTo(1,6);
    }
  }
});

it("el primer plano conserva las yemas, las filas de las uñas y la unión de la muñeca",()=>{
  const piezas=equipo({...elementoNuevo("trompeta",2,3),musico:{visible:true}},true,true);
  for(const p of piezas.filter(p=>p.yema || p.unionMuneca)){
    const base=refinarContorno(refinarContorno(p),true);
    const fina=subdividirPerfil(base), n=base.anilloSuave!;
    expect(fina.pasoPerfil).toBe(2);
    expect(fina.vertices.length).toBe(2*base.vertices.length-n);
    expect(fina.vertices.every(v=>v.every(Number.isFinite))).toBe(true);
    expect(fina.sombraAros).toHaveLength(fina.vertices.length/n);
    expect(fina.vertices.filter((_,i)=>Math.floor(i/n)%2===0)).toEqual(base.vertices);
    expect(fina.unionMuneca).toBe(base.unionMuneca);
  }
});

it("las secciones del pistón mantienen el radio tras subdividir el contorno",()=>{
  const piezas=equipo({...elementoNuevo("trompeta",2,3),musico:{visible:true}},true,true);
  const boton=piezas.find(p=>p.contactoMano==="piston")!;
  expect(boton.torneado).toBe(true);
  const fino=refinarContorno(refinarContorno(boton,true),true), n=fino.anilloSuave!;
  for(let i=0;i<fino.vertices.length;i+=n){
    const aro=fino.vertices.slice(i,i+n), centro=escalar(aro.reduce(sumar),1/n);
    const radios=aro.map(v=>Math.hypot(...restar(v,centro)));
    expect(Math.max(...radios)-Math.min(...radios)).toBeLessThan(1e-9);
  }
});
