import { describe, expect, it } from "vitest";
import { montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { rasgosDe } from "../../frontend/stage-plot-figura.ts";
import { objetivoMicro } from "../../frontend/stage-plot-interpretacion.ts";
import { aparienciaCompleta, leerPlano, planoNuevo, puntosGuitarra, tiposReferencia, type Elemento, type TipoReferencia } from "../../frontend/stage-plot-modelo.ts";
import { lecturaReferencia, puestoReferencia } from "../../frontend/stage-plot-referencias.ts";

const guardar = (e: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos:[e] })).elementos[0];
const d = (a:number[], b:number[]) => Math.hypot(...a.map((x,i)=>x-b[i]));
const montar = (tipo:TipoReferencia,fase:number) => montajeMusico(puestoReferencia(tipo,fase),true,true)!;

describe("estudio de intérpretes", () => {
  it.each(tiposReferencia)("guarda %s con dedos independientes y sin estirar los brazos", tipo => {
    for (const fase of [0, 50, 100]) {
      const e = guardar(puestoReferencia(tipo,fase));
      expect(e.musico!.interpretacion!.fase).toBe(fase);
      const m = montajeMusico(e,true,true)!, j = m.juntas;
      expect(j.manos.map(mano=>mano.filter(p=>p.yema).length)).toEqual([5,5]);
      j.codos.forEach((c,i) => {
        expect(d(j.hombros[i],c)).toBeCloseTo(.285*j.s,4);
        expect(d(j.muñecas[i],c)).toBeCloseTo(.24*j.s,4);
      });
      const lectura = lecturaReferencia(e);
      expect(lectura.foco.every(Number.isFinite)).toBe(true);
      expect(lectura.filas.join()).not.toMatch(/NaN|Infinity/);
    }
  });
  it("conserva el tiro, los 19 trastes y los tres puntos de microfonía a distintas estaturas", () => {
    for (const estatura of [1.55,1.75,1.90]) {
      const e = puestoReferencia("guitarraClasica");
      e.musico!.estatura = estatura;
      const m = montajeMusico(e,true,true)!, g = m.juntas.guitarra!;
      expect(2*d(g.traste12,g.puente)).toBeCloseTo(.65,3);
      expect(m.instrumento.filter(p=>"traste" in p)).toHaveLength(19);
      for (const micro of puntosGuitarra) {
        expect(objetivoMicro(m.juntas,{micro},m.instrumento).objetivo).toEqual(g[micro]);
      }
    }
    const indice = (f:number) => montar("guitarraClasica",f).juntas.manos[1].find(p=>p.yema&&!p.pulgar)!.vertices.at(-1)!;
    expect(d(indice(0),indice(100))).toBeCloseTo(.02,3);
  });
  it("apoya la suela izquierda en la plataforma inclinada sin levantar el pie derecho", () => {
    for (const estatura of [1.55,1.75,1.90]) {
      const e = puestoReferencia("guitarraClasica");
      e.musico!.estatura = estatura;
      const {juntas:j} = montajeMusico(e,true,true)!;
      const pendiente = j.inclinaciones![0];
      expect(pendiente).toBeLessThan(0);
      const altura = j.zapatos[0].vertices.map(([,y,z])=>z-.135*j.s+(y+.24*j.s)*Math.tan(pendiente));
      expect(Math.min(...altura)).toBeCloseTo(0,4);
      expect(Math.min(...j.zapatos[1].vertices.map(v=>v[2]))).toBeCloseTo(0,4);
    }
  });
  it("mueve únicamente el dedo de pulsación elegido en la guitarra", () => {
    for (const pulsacion of [0,1,2,3]) {
      const yemas = (fase:number) => {
        const e = puestoReferencia("guitarraClasica",fase);
        e.musico!.interpretacion!.pulsacion = pulsacion;
        const mano = montajeMusico(guardar(e),true,true)!.juntas.manos[1];
        return [mano.find(p=>p.pulgar&&p.yema)!,...mano.filter(p=>p.yema&&!p.pulgar)].map(p=>{
          const aro = p.vertices.slice(-p.anilloSuave!);
          return [0,1,2].map(i=>aro.reduce((total,v)=>total+v[i],0)/aro.length);
        });
      };
      const a = yemas(0), b = yemas(100);
      a.forEach((v,i)=>expect(d(v,b[i])).toBeCloseTo(i===pulsacion ? .020 : 0,6));
    }
  });
  it("desplaza el índice según el tiro sin mover el traste 12 ni la cápsula", () => {
    const posicion = (posicionTraste:number) => {
      const e = puestoReferencia("guitarraClasica");
      e.musico!.interpretacion!.posicionTraste = posicionTraste;
      const m = montajeMusico(guardar(e),true,true)!;
      return { yema:m.juntas.manos[0].find(p=>p.yema&&!p.pulgar)!.vertices.at(-1)!,
        micro:objetivoMicro(m.juntas,e.musico!.interpretacion!,m.instrumento) };
    };
    const a = posicion(1), b = posicion(7);
    expect(a.micro).toEqual(b.micro);
    expect(d(a.yema,b.yema)).toBeCloseTo(.65*(2**(-1/12)-2**(-7/12)),2);
    expect(()=>posicion(8)).toThrow();
  });
  it("desliza el arco unos 20 cm con su mano sin desplazar la digitación sobre el violín", () => {
    const a = montar("violin",0), b = montar("violin",100);
    const origen = a.instrumento.at(-1)!.vertices, fin = b.instrumento.at(-1)!.vertices;
    expect(d(origen[0],origen[2])).toBeCloseTo(.6705,4);
    for (const i of [0,2]) {
      expect(d(origen[i],fin[i])).toBeCloseTo(.20,4);
      expect(d(origen[i],a.juntas.muñecas[1])).toBeCloseTo(d(fin[i],b.juntas.muñecas[1]),4);
    }
    expect(d(a.juntas.muñecas[0],b.juntas.muñecas[0])).toBeLessThan(.0001);
  });
  it("expande el tórax manteniendo el contacto de la boquilla", () => {
    const a = montar("trompeta",0), b = montar("trompeta",100);
    for (const m of [a,b]) expect(d(m.juntas.boca,m.boquilla!)).toBeLessThan(.001);
    expect(b.juntas.postura!.complexion!).toBeGreaterThan(a.juntas.postura!.complexion!);
  });
  it("alterna manos y pies de la batería", () => {
    const a = montar("bateria",0), b = montar("bateria",100);
    expect(a.puntas![0][2]).toBeLessThan(b.puntas![0][2]);
    expect(a.puntas![1][2]).toBeGreaterThan(b.puntas![1][2]);
    expect(a.juntas.inclinaciones).toEqual([0,.12]);
    expect(b.juntas.inclinaciones).toEqual([.12,0]);
  });
  it("proyecta la voz y mueve solo la mano libre con la cápsula a 10 cm", () => {
    const a = montar("voz",0), b = montar("voz",100), e = puestoReferencia("voz");
    const ap = aparienciaCompleta(e.musico!.apariencia);
    expect(rasgosDe(ap,b.juntas).get("canto")!).toBeGreaterThan(rasgosDe(ap,a.juntas).get("canto")!);
    expect(b.juntas.muñecas[1]).toEqual(a.juntas.muñecas[1]);
    expect(d(b.juntas.muñecas[0],a.juntas.muñecas[0])).toBeGreaterThan(.15);
    const micro = objetivoMicro(b.juntas,e.musico!.interpretacion!,b.instrumento);
    expect(d(micro.capsula,b.juntas.boca)).toBeCloseTo(.10,4);
  });
  it("rechaza fases inválidas y anclas de guitarra en voz", () => {
    for (const f of [-1,101,3.5]) expect(()=>guardar(puestoReferencia("voz",f))).toThrow();
    const e = puestoReferencia("voz");
    e.musico!.interpretacion!.micro = "traste12";
    expect(()=>guardar(e)).toThrow();
  });
});
