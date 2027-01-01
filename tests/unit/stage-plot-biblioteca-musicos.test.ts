import { describe, expect, it } from "vitest";
import { crearPerfil, instrumentos, leerPerfiles, nuevoPuesto } from "../../frontend/stage-plot-biblioteca-musicos.ts";
import { equipo, limitesMontaje, montajeMusico, piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { objetivoMicro } from "../../frontend/stage-plot-interpretacion.ts";
import { leerPlano, planoNuevo, posturaDeMusico, type Elemento } from "../../frontend/stage-plot-modelo.ts";

const guardar = (e: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos:[e] })).elementos[0];
describe("biblioteca de músicos", () => {
  it("guarda perfiles independientes y los adapta sin copiar canales ni agarres incompatibles", () => {
    const e = nuevoPuesto("teclado",2,2);
    e.giro = 35;
    e.entradas.push({ canal:1, senal:"Teclas" });
    e.musico = { visible:true, postura:"sentado", estatura:1.63, apariencia:{ piel:"morena", cabello:"largo" },
      interpretacion:{ complexion:15, avance:4, margen:30, derecha1:7, izquierdaX:8, micro:"instrumento", distancia:21 } };
    expect(guardar(e).musico).toEqual(e.musico);
    const [perfil] = leerPerfiles(JSON.stringify([crearPerfil("Luz",e)]));
    const copia = nuevoPuesto("teclado",4,5,perfil);
    expect(copia.id).not.toBe(e.id);
    expect(copia.entradas).toEqual([]);
    expect(copia.giro).toBe(35);
    expect(copia.musico?.interpretacion).toEqual(e.musico.interpretacion);
    copia.musico!.interpretacion!.avance = 0;
    expect(perfil.musico.interpretacion!.avance).toBe(4);
    const voz = guardar(nuevoPuesto("voz",2,3,perfil));
    expect(voz.musico?.postura).toBeUndefined();
    expect(voz.musico?.apariencia?.piel).toBe("morena");
    expect(voz.musico?.interpretacion).toEqual({ complexion:15, avance:4, margen:30 });
  });
  it("rechaza valores no válidos y conserva planos anteriores", () => {
    const e = nuevoPuesto("voz",1,1);
    expect(guardar(e).musico).toEqual({ visible:true });
    for (const interpretacion of [{ micro:"pecho" },{ distancia:0 },{ izquierda0:16 },{ derechaZ:1.5 },{ complexion:-30 },{ avance:"3" }]) {
      expect(() => guardar({ ...e, musico:{ interpretacion } } as Elemento)).toThrow();
    }
    expect(() => leerPerfiles('[{"nombre":"x","instrumento":"monitor","musico":{}}]')).toThrow();
  });
  it("desplaza la yema elegida sin mover la otra mano ni modificar el instrumento", () => {
    const e = nuevoPuesto("guitarraClasica",1,1);
    const inicial = montajeMusico(e,true,true)!;
    e.musico!.interpretacion = { izquierda1:12 };
    const m = montajeMusico(e,true,true)!;
    const indice = (p: typeof m) => p.juntas.manos[0].find(q => q.yema && !q.pulgar)!.vertices.at(-1)!;
    expect(indice(m)[2]-indice(inicial)[2]).toBeCloseTo(.012,6);
    expect(m.juntas.manos[1][0].vertices).toEqual(inicial.juntas.manos[1][0].vertices);
    expect(m.instrumento[0].vertices).toEqual(inicial.instrumento[0].vertices);
    e.musico!.interpretacion = { derechaX:20 };
    expect(montajeMusico(e,true,true)!.juntas.manos[1].find(q => q.yema)!.vertices.at(-1)![0])
      .toBeGreaterThan(inicial.juntas.manos[1].find(q => q.yema)!.vertices.at(-1)![0]);
  });
  it("la cápsula sigue a la boca al sentarse y el puesto gira con su soporte", () => {
    const e = nuevoPuesto("teclado",3,2);
    e.musico!.interpretacion = { micro:"boca", lateral:5, altura:3, distancia:12 };
    const referencia = () => {
      const m = montajeMusico(e,true,true)!;
      const { capsula } = objetivoMicro(m.juntas,e.musico!.interpretacion!,m.instrumento);
      expect(capsula[2]).toBeCloseTo(m.boca[2]+.03,5);
      expect(capsula[1]).toBeCloseTo(m.boca[1]-.12,5);
      return capsula[2];
    };
    const alto = referencia();
    e.musico!.postura = "sentado";
    expect(referencia()).toBeLessThan(alto-.2);
    const v = piezasLocales(e).at(-1)!.vertices[0];
    e.giro = 90;
    const mundo = equipo(e,true,true).at(-1)!.vertices[0];
    expect(mundo[0]).toBeCloseTo(e.x-v[1]);
    expect(mundo[1]).toBeCloseTo(e.y+v[0]);
  });
  it("la voz conserva un solo atril y mueve la cápsula con el ajuste", () => {
    const e = nuevoPuesto("voz",1,1);
    const antes = montajeMusico(e,true,true)!;
    e.musico!.interpretacion = { micro:"boca", lateral:7, altura:4, distancia:15 };
    const despues = montajeMusico(e,true,true)!;
    expect(despues.instrumento.length).toBe(antes.instrumento.length);
    expect(despues.instrumento.at(-1)!.vertices[0][0]-antes.instrumento.at(-1)!.vertices[0][0]).toBeCloseTo(.07);
  });
  it("la complexión modifica la camisa manteniendo el anclaje de las manos", () => {
    const e = nuevoPuesto("bajo",1,1);
    const torso = () => montajeMusico(e,true,true)!.cuerpo.find(p => p.prenda === "camisa")!;
    const ancho = () => Math.max(...torso().vertices.map(v => v[0]));
    const base = ancho();
    e.musico!.interpretacion = { complexion:22 };
    expect(ancho()).toBeGreaterThan(base);
    expect(montajeMusico(e,true,true)!.juntas.postura?.complexion).toBe(22);
  });
  it.each(instrumentos)("%s admite el ajuste, sin vértices inválidos ni perder el puesto", tipo => {
    const e = nuevoPuesto(tipo,2,2);
    e.musico!.estatura = 1.68;
    e.musico!.interpretacion = { complexion:8, avance:2, derecha3:4, izquierdaX:-5, micro:tipo === "voz" ? "boca" : "instrumento", margen:15 };
    if (posturaDeMusico(tipo) === "ambas") e.musico!.postura = "sentado";
    const copia = guardar(e);
    expect(montajeMusico(copia,true,true)!.juntas.s).toBeCloseTo(1.68/1.75);
    const { min,max } = limitesMontaje(copia,30);
    expect([...min,...max].every(Number.isFinite)).toBe(true);
    expect(max[2]).toBeGreaterThan(1);
    expect(montajeMusico(copia,false)).toBeUndefined();
  });
});
