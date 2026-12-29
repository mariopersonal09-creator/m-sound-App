import { expect, it } from "vitest";
import { equipo, type Pieza } from "../../frontend/stage-plot-equipo.ts";
import { contiene, escalar, sumar, restar, producto, unidad, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { elementoNuevo, formasRostro, leerPlano, planoNuevo, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { inclinarTorso, orientarCabeza, posturaEscena } from "../../frontend/stage-plot-postura.ts";
import { puntoHombro } from "../../frontend/stage-plot-humano.ts";

it.each(["acordeon","guitarra","bajo"] as const)("%s adelanta los hombros sin arrastrar la garganta ni la pelvis",tipo=>{
  const p=posturaEscena(tipo), neutra={...p,alcanceHombros:[0,0] as [number,number]};
  for(const v of [[0,.024,1.514],[.14,.04,.94]] as Vector[])
    expect(inclinarTorso(v,p)).toEqual(inclinarTorso(v,neutra));
  for(const silueta of ["mujer","hombre"] as const){
    const hombros=[1,-1].map(lado=>{
      const posicion=puntoHombro(lado,{silueta},false,0,p);
      const avance=puntoHombro(lado,{silueta},false,0,neutra)[1]-posicion[1];
      expect(avance).toBeGreaterThan(.01);
      expect(avance).toBeLessThan(.04);
      return posicion;
    });
    expect(Math.abs(hombros[0][2]-hombros[1][2])).toBeLessThan(.015);
  }
  const frente=restar(orientarCabeza([0,-.07,1.63],p),orientarCabeza([0,.03,1.63],p));
  expect(Math.hypot(...frente)).toBeCloseTo(.1,9);
  expect(frente[2]).toBeLessThan(0);
  expect(Math.sign(frente[0])).toBe(tipo==="acordeon" ? -1 : 1);
});

const musico=(tipo:Tipo,estatura=1.75)=>({...elementoNuevo(tipo,0,0),musico:{
  visible:true,estatura,apariencia:{zapatos:"#8e1f24" as const}
}});
const centro=(v:Vector[])=>escalar(v.reduce(sumar),1/v.length);
const base=(p:Pieza)=>centro(p.vertices.slice(0,p.anilloSuave));

it.each(["acordeon","guitarra","bajo"] as const)("%s alinea la flexión con el pie y mantiene el tobillo dentro del zapato",tipo=>{
  for(const silueta of ["hombre","mujer"] as const) for(const estatura of [1.2,1.75,2.2]){
    const e=musico(tipo,estatura);
    const modelo=equipo({...e,giro:37,musico:{...e.musico,apariencia:{...e.musico.apariencia,silueta}}},true,true);
    const piernas=modelo.filter(p=>p.prenda==="pantalon");
    const zapatos=modelo.filter(p=>p.color==="#8e1f24");
    expect(piernas).toHaveLength(2);
    const flexiones=piernas.map((p,i)=>{
      const n=p.anilloSuave!, zapato=zapatos[i], m=zapato.anilloSuave!;
      const aro=(j:number)=>centro(p.vertices.slice(j*n,(j+1)*n));
      const tobillo=aro(0), rodilla=aro(2), cadera=aro(4);
      expect(contiene([tobillo[0],tobillo[1]],zapato.vertices.slice(-m))).toBe(true);
      const punta=unidad(restar(zapato.vertices[3*m/4],zapato.vertices[m/4]));
      const avance=restar(rodilla,escalar(sumar(cadera,tobillo),.5));
      avance[2]=0;
      expect(producto(unidad(avance),punta)).toBeGreaterThan(.99);
      return producto(avance,punta);
    });
    const carga=tipo==="guitarra" ? 1 : 0;
    expect(flexiones[1-carga]).toBeGreaterThan(flexiones[carga]*1.4);
  }
});

it.each(["acordeon","guitarra","bajo"] as const)("%s mantiene las dos piernas dentro del ruedo y une la cintura",tipo=>{
  for(const prenda of ["falda","vestido"] as const) for(const silueta of ["hombre","mujer"] as const){
    const e=musico(tipo);
    const modelo=equipo({...e,musico:{...e.musico,apariencia:{...e.musico.apariencia,silueta,prenda}}},true,true);
    const camisa=modelo.findIndex(p=>p.prenda==="camisa");
    const falda=modelo[camisa-1], n=falda.anilloSuave!;
    expect(falda.vertices.slice(-n)).toEqual(modelo[camisa].vertices.slice(0,n));
    for(const pierna of [modelo[camisa-2],modelo[camisa-4]]){
      const ruedo=falda.vertices.slice(0,n);
      for(const [x,y,z] of pierna.vertices.slice(-pierna.anilloSuave!)){
        expect(z).toBeGreaterThan(ruedo[0][2]);
        expect(contiene([x,y],ruedo)).toBe(true);
      }
    }
  }
});

it.each(["bajo","guitarra","voz","teclado","acordeon","cajon","bateria","saxofon","trompeta","trombon"] as const)(
  "%s mantiene ambas suelas en su apoyo y la unión del cuello al cambiar la talla y el giro",tipo=>{
    for(const [estatura,giro] of [[1.2,0],[1.75,40],[2.2,-135]]){
      const e={...musico(tipo,estatura),giro,z:.3};
      const vista=equipo(e,true,true);
      const zapatos=vista.filter(p=>p.color==="#8e1f24");
      expect(zapatos).toHaveLength(2);
      // En la batería cada pie va sobre su pedal, a 3 cm; en los demás, en el piso.
      const apoyo=e.z+(tipo==="bateria" ? .03 : 0);
      for(const p of zapatos){
        expect(p.vertices.slice(0,p.anilloSuave).every(v=>Math.abs(v[2]-apoyo)<1e-9)).toBe(true);
        expect(Math.min(...p.vertices.map(v=>v[2]))).toBeCloseTo(apoyo,9);
      }
      const cuello=vista.find(p=>p.unionCuello==="fin")!;
      const rostro=vista.find(p=>p.acabado==="rostro")!;
      expect(cuello.vertices.slice(-cuello.anilloSuave!)).toEqual(rostro.vertices.slice(0,rostro.anilloSuave));
      expect(vista.every(p=>p.vertices.every(v=>v.every(Number.isFinite)))).toBe(true);
    }
  });

it("el bajo y la guitarra apoyan la cadera sobre lados opuestos y miran al mástil",()=>{
  for(const tipo of ["bajo","guitarra"] as const){
    const modelo=equipo(musico(tipo),true,true);
    const pies=modelo.filter(p=>p.color==="#8e1f24").map(base);
    const cadera=base(modelo.find(p=>p.prenda==="camisa")!);
    const carga=tipo==="bajo" ? 0 : 1;
    expect(cadera[0]).toBeGreaterThan(pies[0][0]);
    expect(cadera[0]).toBeLessThan(pies[1][0]);
    expect(Math.abs(cadera[0]-pies[carga][0])).toBeLessThan(Math.abs(cadera[0]-pies[1-carga][0]));
    const [izq,der]=modelo.filter(p=>p.capaOjo===1).map(p=>centro(p.vertices));
    expect(der[1]).toBeGreaterThan(izq[1]);
  }
});

it.each(["voz","trompeta","trombon","saxofon"] as const)("%s gira alrededor de los labios sin deformar el cráneo",tipo=>{
  const postura=posturaEscena(tipo);
  const boca:Vector=[0,-.098,1.575], sien:Vector=[.09,0,1.65];
  const orientada=orientarCabeza(sien,postura);
  expect(orientarCabeza(boca,postura)).toEqual(boca);
  expect(orientada).not.toEqual(sien);
  expect(Math.hypot(...restar(orientada,boca))).toBeCloseTo(Math.hypot(...restar(sien,boca)),9);
});

it("guarda las formas de rostro y conserva la opción ovalada en planos anteriores",()=>{
  const original=musico("voz");
  const cara=(e:Parameters<typeof equipo>[0])=>equipo(e,true,true).find(p=>p.acabado==="rostro")!;
  const anchos=formasRostro.map(rostro=>{
    const e={...original,musico:{...original.musico,apariencia:{rostro}}};
    const guardado=leerPlano(JSON.stringify({...planoNuevo(),elementos:[e]})).elementos[0];
    expect(guardado.musico?.apariencia?.rostro).toBe(rostro);
    const p=cara(guardado), n=p.anilloSuave!;
    if(rostro==="ovalado") expect(p.vertices).toEqual(cara(original).vertices);
    return Math.hypot(...restar(p.vertices[6*n],p.vertices[6*n+n/2]));
  });
  expect(new Set(anchos).size).toBe(formasRostro.length);
});
