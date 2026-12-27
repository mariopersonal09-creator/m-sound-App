import { refinarContorno, subdividirPerfil, unirMangas } from "../../frontend/stage-plot-humano.ts";
import { describe, expect, it } from "vitest";
import { montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import {
  aparienciaInicial, aparienciasRapidas, coloresCabello, disenosMusico, elementoNuevo, estilosCabello, expresiones, leerPlano, planoNuevo, posturaDeMusico, tipos, tonosPiel,
  type Apariencia, type Elemento, type Tipo,
} from "../../frontend/stage-plot-modelo.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";

const tiposConMusico = () => (Object.keys(tipos) as Tipo[]).filter(t => posturaDeMusico(t));
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

const cargar = (e: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [e] })).elementos[0];
const conApariencia = (tipo: Tipo, apariencia: Apariencia, postura?: "pie" | "sentado") =>
  ({ ...elementoNuevo(tipo, 4, 3), musico: { visible: true, ...(postura ? { postura } : {}), apariencia } });
const cuerpo = (e: Elemento) => montajeMusico(e)!.cuerpo;
const colores = (e: Elemento) => new Set(cuerpo(e).map(p => p.color));

describe("Apariencia del músico", () => {
  it.each(expresiones)("mantiene el iris dentro de los párpados con expresión %s",expresion=>{
    const piezas=cuerpo(conApariencia("teclado",{expresion}));
    const ojos=piezas.filter(p=>p.capaOjo===1);
    const iris=piezas.filter(p=>p.capaOjo===3);
    expect(ojos).toHaveLength(2);
    expect(iris).toHaveLength(2);
    iris.forEach((p,i)=>{
      const v=ojos[i].vertices;
      expect(p.caras.length).toBeGreaterThan(0);
      for(const j of new Set(p.caras.flat())){
        const [x,,z]=p.vertices[j];
        const k=v.findIndex(([u],indice)=>indice%2===0 && u>=x);
        expect(k).toBeGreaterThan(0);
        const t=(x-v[k-2][0])/(v[k][0]-v[k-2][0]);
        const limite=(m:number)=>v[m-2][2]*(1-t)+v[m][2]*t;
        expect(z).toBeGreaterThanOrEqual(limite(k)-.00003);
        expect(z).toBeLessThanOrEqual(limite(k+1)+.00003);
      }
    });
  });

  it.each(["trompeta","trombon"] as const)("%s mantiene la embocadura al cambiar la expresión",tipo=>{
    const poses=expresiones.map(expresion=>montajeMusico(conApariencia(tipo,{expresion}))!);
    for(const m of poses){
      expect(m.boquilla).toBeDefined();
      expect(m.boquilla).toEqual(poses[0].boquilla);
      expect(m.boca).toEqual(poses[0].boca);
      expect(Math.hypot(...m.boca.map((v,i)=>v-m.boquilla![i]))).toBeLessThan(.03);
    }
  });
  it("sin apariencia, la figura es la de siempre", () => {
    for (const tipo of ["guitarra", "bateria", "saxofonista"] as Tipo[]) {
      const base = { ...elementoNuevo(tipo, 4, 3), musico: { visible: true } };
      expect(cuerpo({ ...base, musico: { visible: true, apariencia: { ...aparienciaInicial } } })).toEqual(cuerpo(base));
    }
  });

  it("guarda y vuelve a abrir cada combinación rápida", () => {
    for (const a of aparienciasRapidas) {
      const e = conApariencia("bajo", a);
      expect(cargar(e)).toEqual(e);
    }
  });

  it("rechaza valores desconocidos", () => {
    const leer = (apariencia: unknown) => cargar({ ...elementoNuevo("guitarra", 4, 3), musico: { apariencia } as never });
    expect(() => leer({ gorro: "casco" })).toThrow(/gorro/);
    expect(() => leer({ piel: "verde" })).toThrow(/piel/);
    expect(() => leer({ expresion: "desconocida" })).toThrow(/expresión/);
    expect(() => leer({ camisa: "rojo" })).toThrow(/camisa/);
    expect(() => leer("corto")).toThrow(/apariencia/);
  });

  it("pinta piel, cabello y ropa con los colores elegidos", () => {
    const e = conApariencia("guitarra", { piel: "oscura", colorCabello: "rubio", camisa: "#c0392b", pantalon: "#112233" });
    const usados = colores(e);
    for (const c of [tonosPiel.oscura, coloresCabello.rubio, "#c0392b", "#112233"]) expect(usados.has(c)).toBe(true);
    expect(usados.has(tonosPiel.media)).toBe(false);
  });

  it("sin cabello no hay pieza de cabello; largo y recogido añaden volumen", () => {
    const piezasCabello = (cabello: Apariencia["cabello"]) =>
      cuerpo(conApariencia("teclado", { cabello, colorCabello: "rojizo" })).filter(p => p.color === coloresCabello.rojizo).length;
    expect(piezasCabello("sin cabello")).toBe(0);
    expect(piezasCabello("corto")).toBe(1);
    expect(piezasCabello("largo")).toBe(2);
    expect(piezasCabello("recogido")).toBe(2);
  });

  it.each(["pie","sentado"] as const)("el pelo comparte el borde del vueltiao de %s", postura => {
    const piezas = cuerpo(conApariencia("acordeon", { gorro:"sombrero vueltiao", cabello:"corto" }, postura));
    const pelo = piezas.find(p => p.acabado === "pelo")!;
    const borde = pelo.vertices.slice(pelo.vertices.length/2);
    const copa = piezas.find(p => p !== pelo && p.vertices.length > borde.length &&
      borde.every((v,i) => v.every((coord,k) => coord === p.vertices[i][k])));
    expect(copa).toBeDefined();
    expect(pelo.vertices.every(v => v[2] <= borde[0][2])).toBe(true);
  });

  it.each(estilosCabello)("conserva %s y la expresión al abrir el plano, sin cortes en el cuello", cabello=>{
    for(const expresion of expresiones){
      const e=conApariencia("guitarra",{cabello,expresion});
      expect(cargar(e)).toEqual(e);
      const piezas=cuerpo(e);
      const detalle=(extremo:"inicio"|"fin")=>subdividirPerfil(refinarContorno(piezas.find(p=>p.unionCuello===extremo)!));
      const piel=detalle("inicio"), cuello=detalle("fin"), n=piel.anilloSuave!;
      expect(piel.vertices.slice(0,n)).toEqual(cuello.vertices.slice(-n));
      expect(piel.caras.some(f=>f.every(i=>i<n))).toBe(false);
      expect(cuello.caras.some(f=>f.every(i=>i>=cuello.vertices.length-n))).toBe(false);
    }
  });

  it.each(estilosCabello.filter(c=>c!=="sin cabello"))("cabello %s sin cortes en las sienes", cabello => {
    for (const tipo of ["voz","bateria"] as const) {
      const piezas = cuerpo(conApariencia(tipo, { gorro:"ninguno", cabello }));
      for (const detalle of [0,1,2]) {
        const parte = (extremo: "inicio" | "fin") => {
          const p = piezas.find(p => p.unionSien === extremo)!;
          const fino=detalle ? refinarContorno(p) : p;
          return detalle===2 ? subdividirPerfil(subdividirPerfil(fino)) : fino;
        };
        const piel = parte("fin"), pelo = parte("inicio");
        const n = piel.anilloSuave!;
        expect(piel.vertices.slice(-n)).toEqual(pelo.vertices.slice(0,n));
        expect(piel.unionMuneca ?? pelo.unionMuneca).toBeUndefined();
        expect(piel.caras.some(f => f.every(k => k >= piel.vertices.length-n))).toBe(false);
        expect(pelo.caras.some(f => f.every(k => k < n))).toBe(false);
      }
    }
  });

  it.each(["trompeta","congas","bateria"] as const)("%s conserva cuello y dobladillo al plegar la camisa",tipo=>{
    const base=cuerpo(conApariencia(tipo,{}));
    const camisa=base.find(p=>p.prenda==="camisa")!;
    const original=camisa.vertices.map(v=>v.slice());
    const vista=unirMangas(base).find(p=>p.prenda==="camisa")!;
    const n=camisa.anilloSuave!;
    expect(vista.vertices.slice(0,n)).toEqual(original.slice(0,n));
    expect(vista.vertices.slice(-n)).toEqual(original.slice(-n));
    expect(vista.vertices.length).toBeGreaterThan(original.length);
    expect(vista.sombraAros).toHaveLength(vista.vertices.length/n);
    expect(camisa.vertices).toEqual(original);
  });

  it.each(["hombre","mujer"] as const)("el pantalón de %s llega al dobladillo sin atravesar la camisa",silueta=>{
    const base=cuerpo(conApariencia("bajo",{silueta}));
    const borde=base.find(p=>p.prenda==="camisa")!.vertices[0][2];
    const piernas=unirMangas(base).filter(p=>p.prenda==="pantalon");
    expect(piernas).toHaveLength(2);
    for(const pierna of piernas){
      expect(Math.max(...pierna.vertices.map(v=>v[2]))).toBeCloseTo(borde,8);
      expect(pierna.sombraAros).toHaveLength(pierna.vertices.length/pierna.anilloSuave!);
    }
  });

  it("los sombreros quedan sobre la cabeza, de pie y sentado", () => {
    for (const [tipo, postura] of [["guitarra", undefined], ["congas", "sentado"], ["bateria", undefined]] as const) {
      const sin = cuerpo(conApariencia(tipo, {}, postura)).map(p => JSON.stringify(p));
      const coronilla = montajeMusico(conApariencia(tipo, {}, postura))!.coronilla[2];
      for (const gorro of ["gorra", "sombrero vueltiao", "sombrero de ala", "boina"] as const) {
        const nuevas = cuerpo(conApariencia(tipo, { gorro }, postura)).filter(p => !sin.includes(JSON.stringify(p)));
        expect(nuevas.length).toBeGreaterThan(0);
        const alto = limitesPiezas(nuevas).max[2];
        expect(alto).toBeGreaterThan(coronilla);
        expect(alto - coronilla).toBeLessThan(.12);
      }
    }
  });
});

describe("diseños listos: prueba física", () => {
  const instrumentos = tiposConMusico();
  it("hay al menos 6 diseños de hombre y 6 de mujer con los nombres pedidos", () => {
    for (const silueta of ["hombre", "mujer"] as const) {
      const nombres = disenosMusico.filter(d => d.apariencia.silueta === silueta).map(d => d.nombre.replace(" (mujer)", ""));
      expect(nombres).toEqual(expect.arrayContaining(["Vallenato", "Jazz", "Rock", "Salsa", "Gala", "Casual"]));
    }
  });
  it.each(disenosMusico.map(d => [d.nombre, d] as const))("%s: ningún instrumento ni postura atraviesa el cuerpo", (_n, diseno) => {
    for (const tipo of instrumentos) {
      const posible = posturaDeMusico(tipo)!;
      for (const postura of posible === "ambas" ? ["pie", "sentado"] as const : [posible]) {
        const e = { ...elementoNuevo(tipo, 5, 5), musico: { postura, apariencia: diseno.apariencia } };
        const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
        const caso = `${tipo} ${postura}`;
        expect(informe.internos.map(c => c.piezas), caso).toEqual([]);
        expect(informe.avisos, caso).toEqual([]);
        for (const c of informe.contactos) expect(c.distancia, `${caso}: ${c.que}`).toBeLessThanOrEqual(.03);
      }
    }
  });
});

describe("silueta, prenda, gafas y zapatos", () => {
  const ancho = (e: Elemento, z0: number, z1: number) => {
    const xs = cuerpo(e).flatMap(p => p.vertices).filter(v => v[2] >= z0 && v[2] <= z1).map(v => v[0]);
    return Math.max(...xs) - Math.min(...xs);
  };
  it.each(["hombre","mujer"] as const)("%s: los hombros caen desde el cuello y el codo no es más ancho que el brazo", silueta => {
    const piezas=cuerpo(conApariencia("voz",{silueta}));
    const camisa=piezas.find(p=>p.prenda==="camisa")!, cumbre=Math.max(...camisa.vertices.map(v=>v[2]));
    for(const brazo of piezas.filter(p=>p.manga==="brazo")){
      const n=brazo.anilloSuave!, aros=Array.from({length:brazo.vertices.length/n},(_,i)=>brazo.vertices.slice(i*n,(i+1)*n));
      // La copa queda 38 mm por debajo del borde del cuello. Con 16 mm se veía inflada.
      expect(cumbre-Math.max(...brazo.vertices.map(v=>v[2]))).toBeGreaterThan(.030);
      const radio=(a:number[][])=>{const c=[0,1,2].map(k=>a.reduce((s,v)=>s+v[k],0)/n);return a.reduce((s,v)=>s+Math.hypot(v[0]-c[0],v[1]-c[1],v[2]-c[2]),0)/n;};
      const radios=aros.map(radio), alto=Math.max(...radios.slice(0,7)), codo=Math.max(...radios.slice(7));
      expect(codo).toBeLessThan(alto*.95);
    }
  });

  it("la mujer tiene proporciones propias: hombros más estrechos, cintura marcada y cadera más ancha", () => {
    const hombre = conApariencia("voz", { silueta: "hombre" }), mujer = conApariencia("voz", { silueta: "mujer" });
    const cintura = (e: Elemento) => {
      const torso = cuerpo(e).find(p => p.color === aparienciaInicial.camisa && p.vertices.length > 60)!;
      const xs = torso.vertices.filter(v => Math.abs(v[2] - 1.12) < .03 || Math.abs(v[2] - 1.14) < .01).map(v => v[0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    const hombros = (e: Elemento) => {
      const torso = cuerpo(e).find(p => p.color === aparienciaInicial.camisa && p.vertices.length > 60)!;
      const xs = torso.vertices.map(v => v[0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(hombros(mujer)).toBeLessThan(hombros(hombre) - .03);
    expect(cintura(mujer)).toBeLessThan(cintura(hombre) - .03);
    expect(ancho(mujer, .85, .9)).toBeGreaterThan(ancho(hombre, .85, .9));
  });
  it("falda con el color del pantalón, vestido con el de la camisa; debajo se ve la pierna", () => {
    const falda = conApariencia("guitarra", { silueta: "mujer", prenda: "falda", pantalon: "#b0322f", camisa: "#f2f0ea" });
    const vestido = conApariencia("guitarra", { silueta: "mujer", prenda: "vestido", pantalon: "#b0322f", camisa: "#5a1f3a" });
    const tela = (e: Elemento, color: string) => cuerpo(e).filter(p => p.color === color && p.vertices.some(v => v[2] < .5));
    expect(tela(falda, "#b0322f")).toHaveLength(1);
    expect(tela(vestido, "#5a1f3a")).toHaveLength(1);
    expect(colores(vestido).has("#b0322f")).toBe(false);
    expect(colores(falda).has(tonosPiel.media)).toBe(true);
    // Sentada, la tela cubre los muslos.
    const sentada = conApariencia("congas", { prenda: "falda", pantalon: "#b0322f" }, "sentado");
    expect(cuerpo(sentada).filter(p => p.color === "#b0322f")).toHaveLength(2);
  });
  it("gafas delante de los ojos y zapatos del color elegido", () => {
    const sin = cuerpo(conApariencia("voz", { gafas: false })).length;
    const con = cuerpo(conApariencia("voz", { gafas: true }));
    // Por lado: lente, aro y dos tramos de patilla. En el centro, el puente.
    expect(con.length - sin).toBe(9);
    expect(con.filter(p => p.color === "#18191b").every(p => p.vertices.every(v => v[2] > 1.6 && v[2] < 1.7))).toBe(true);
    const zapatos = cuerpo(conApariencia("voz", { zapatos: "#8e1f24" })).filter(p => p.color === "#8e1f24");
    expect(zapatos).toHaveLength(2);
    expect(Math.max(...zapatos.flatMap(p => p.vertices.map(v => v[2])))).toBeLessThan(.11);
  });
  it("guarda y abre silueta, prenda, gafas y zapatos; rechaza valores fuera de las listas", () => {
    const a: Apariencia = { silueta: "mujer", prenda: "vestido", gafas: true, zapatos: "#c9a34a" };
    expect(cargar(conApariencia("bajo", a)).musico?.apariencia).toEqual(a);
    for (const malo of [{ silueta: "niño" }, { prenda: "capa" }, { gafas: "sí" }, { zapatos: "#123456" }])
      expect(() => cargar(conApariencia("bajo", malo as Apariencia))).toThrow(/músico/);
  });
});
