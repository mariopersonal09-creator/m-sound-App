import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { elementoBackline, listasBackline } from "../../frontend/stage-plot-backline.ts";
import { equipo, limitesMontaje, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { coordenadasEscenario, elementoEnPunto, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { analizarPlano, encoger, seCruzan, TOLERANCIA_CRUCE } from "../../frontend/banco3d-analisis.ts";
import { giroZ, type Vector } from "../../frontend/stage-plot-espacio.ts";

const casos: [Tipo, "pie" | "sentado"][] = [
  ["bateria","sentado"], ["guitarra","pie"], ["bajo","pie"], ["teclado","pie"],
  ["acordeon","pie"], ["congas","pie"], ["congas","sentado"], ["trompeta","pie"],
  ["percusion","pie"], ["percusion","sentado"], ["congasTres","pie"], ["congasTres","sentado"],
  ["bongo","pie"], ["bongo","sentado"], ["timbales","pie"], ["pad","pie"],
  ["cajaVallenata","sentado"], ["tamborAlegre","sentado"], ["cajon","sentado"],
  ["trombon","pie"], ["saxofon","pie"], ["guacharaca","pie"], ["campana","pie"], ["toys","pie"],
];
const distancia = (a: Vector,b: Vector) => Math.hypot(...a.map((v,i) => v-b[i]));
const caja = (p: Parameters<typeof limitesPiezas>[0][number]) => limitesPiezas([p]);
const distanciaCaja = (q: Vector,{ min,max }: ReturnType<typeof caja>) =>
  Math.hypot(...q.map((v,i)=>Math.max(min[i]-v,v-max[i],0)));

describe("Músicos en el escenario", () => {
  it("muestra al vocalista de un SM58 guardado, frente a la cápsula, y permite ocultarlo", () => {
    const mic = { ...elementoNuevo("voz", 4, 3), modeloComercial: "Shure SM58", giro: 90 };
    const cargar = (elemento: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [elemento] })).elementos[0];
    const e = cargar(mic);
    const cantante = montajeMusico(e)!;
    const capsula = caja(cantante.instrumento.at(-1)!);
    expect(cantante.boca[0]).toBeCloseTo((capsula.min[0] + capsula.max[0]) / 2);
    expect(cantante.boca[1] - capsula.max[1]).toBeGreaterThan(.06);
    expect(cantante.boca[1]).toBeLessThan(cantante.coronilla[1]);
    expect(cantante.boca[2]).toBeCloseTo((capsula.min[2] + capsula.max[2]) / 2);
    expect(montajeMusico(e, false)).toBeUndefined();
    expect(montajeMusico(cargar({ ...e, musico: { visible: false } }))).toBeUndefined();
    expect(montajeMusico(cargar({ ...e, modeloComercial: "Sennheiser e 935" }))).toBeUndefined();
  });

  it("conserva el lado de las teclas al mostrar el intérprete en el teclado y en el MONTAGE 8", () => {
    const referencia = listasBackline.pipe.equipos.find(e => e.modelo === "montage")!;
    const instrumentos = [elementoNuevo("teclado", 0, 0), elementoBackline("pipe", referencia, 0, 0)];
    for (const [indice, e] of instrumentos.entries()) {
      e.giro = 90;
      const visibles = { ...e, musico: { visible: true } };
      const montaje = montajeMusico(visibles)!;
      const base = equipo(e);
      expect(equipo(visibles).slice(0, base.length)).toEqual(base);
      const tecla = montaje.instrumento.find(p => p.color === (indice === 0 ? "#e7e5d9" : "#eae7dc"))!;
      const { min, max } = caja(tecla);
      expect((min[1] + max[1]) / 2).toBeGreaterThan(0);
      expect(montaje.coronilla[1]).toBeGreaterThan(max[1]);
      expect(montaje.boca[1]).toBeLessThan(montaje.coronilla[1]);
    }
  });

  it.each(casos)("%s (%s): guarda pose y estatura; respeta planos sin músico", (tipo, postura) => {
    const e = elementoNuevo(tipo, 4, 3);
    const cargar = (elemento: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [elemento] })).elementos[0];
    expect(cargar(e)).toEqual(e);
    const combinado = { ...e, musico: { postura, estatura: 1.83 } };
    expect(cargar(combinado)).toEqual(combinado);
  });

  it.each(casos)("%s (%s): contactos, holgura del cuerpo y asiento", (tipo, postura) => {
    const e = { ...elementoNuevo(tipo,0,0), musico: { postura } };
    const m = montajeMusico(e)!;
    const instrumentos = m.instrumento.map(caja);
    expect(m.manosCentro).toHaveLength(2);
    m.manosCentro.forEach((p,i) => expect(distancia(p,m.contactos[i])).toBeLessThan(.03));
    for (const p of m.puntas ?? m.contactos) expect(Math.min(...instrumentos.map(b => distanciaCaja(p,b)))).toBeLessThan(.03);
    if (m.puntas) {
      expect(m.baquetas).toHaveLength(2);
      m.baquetas.forEach((p,i) => {
        const mitad = p.vertices.length / 2;
        const centros = [p.vertices.slice(0,mitad),p.vertices.slice(mitad)].map(v => [0,1,2].map(k =>
          v.reduce((s,a)=>s+a[k],0)/v.length) as Vector);
        expect(distancia(centros[0],m.puntas![i])).toBeLessThan(.03);
        expect(distancia(centros[1],m.manosCentro[i])).toBeLessThan(.03);
      });
    }
    if (["trompeta","trombon","saxofon"].includes(tipo)) expect(distancia(m.boca,m.boquilla!)).toBeLessThan(.03);
    // Cuerpo contra instrumento con el detector exacto del banco 3D (GJK con 3 mm de holgura).
    const encogidas = (piezas: typeof m.cuerpo) => piezas.map(p => encoger(p.vertices, TOLERANCIA_CRUCE));
    const objetos = encogidas(m.instrumento);
    expect(encogidas([...m.cuerpo,...m.asiento]).some(a => objetos.some(b => seCruzan(a,b)))).toBe(false);
    // El cajonero se sienta en el propio cajón.
    expect(m.asiento.length > 0).toBe(postura === "sentado" && tipo !== "cajon");
  });

  it.each(casos)("%s (%s): la pose aguanta estaturas de 1,20 a 2,20 m", (tipo, postura) => {
    for (const estatura of [1.2, 1.5, 1.95, 2.2]) {
      const e = { ...elementoNuevo(tipo,5,5), musico: { postura, estatura } };
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
      expect(informe.internos, `${estatura} m`).toEqual([]);
      expect(informe.avisos, `${estatura} m`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, `${c.que} a ${estatura} m`).toBeLessThanOrEqual(.03);
      expect(montajeMusico(e)!.coronilla[2], `${estatura} m`).toBeCloseTo(postura === "sentado" ? 0 : estatura, postura === "sentado" ? -1 : 2);
    }
  });

  it("las dos baterías de rider también sitúan las baquetas sobre parches reales", () => {
    for (const rider of ["pipe","country"] as const) {
      const modelo = listasBackline[rider].equipos.find(e => e.tipo === "bateria")!;
      const m = montajeMusico({ ...elementoBackline(rider,modelo,0,0), musico: {} })!;
      const parches = m.instrumento.filter(p => p.golpe).map(caja);
      expect(m.puntas).toHaveLength(2);
      for (const p of m.puntas!) expect(Math.min(...parches.map(b => distanciaCaja(p,b)))).toBeLessThan(.03);
    }
  });

  it("gira la figura con el instrumento y permite seleccionar por fuera de la caja original", () => {
    const e = { ...elementoNuevo("bateria",0,0), musico: {} };
    const v = equipo(e)[0].vertices[0];
    const primerVertice = giroZ(v,90);
    e.giro = 90;
    expect(equipo(e)[0].vertices[0]).toEqual(primerVertice);
    e.giro = 0;
    Object.assign(e,{ x:4, y:3 });
    const plano = { ...planoNuevo(), elementos: [e] };
    const vista = vistaPlano(plano,900,600), { max } = limitesMontaje(e);
    const [x,y] = [vista.izquierda+e.x*vista.escala,vista.arriba+vista.alto-(e.y+max[1]-.10)*vista.escala];
    expect(coordenadasEscenario(vista,x,y).y).toBeGreaterThan(e.y+e.fondo/2);
    expect(elementoEnPunto(plano,vista,x,y)).toBe(e);
  });

  it("valida instrumentos, estatura y postura y reconoce los pedidos por texto", () => {
    const cargar = (tipo: Tipo,musico: unknown) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [{ ...elementoNuevo(tipo,0,0),musico }] }));
    expect(() => cargar("tom",{})).toThrow(/no admite mostrar músico/);
    expect(() => cargar("guitarra",{ postura:"sentado" })).toThrow(/postura/);
    expect(() => cargar("bajo",{ estatura:0 })).toThrow(/estatura/);
    expect(() => cargar("bajo",null)).toThrow(/músico/);
    const tipos = prepararAdiciones("un guitarrista, un bajista y unas congas con músico",planoNuevo()).elementos;
    expect(tipos.map(e=>e.tipo)).toEqual(["guitarra","bajo","congas"]);
    expect(tipos.every(e=>Boolean(e.musico))).toBe(true);
    const regionales = prepararAdiciones("un cajero, un guacharaquero, una tamborera, un cajonero, un timbalero, un bongosero, un percusionista, un trombonista, un saxofón con músico y un multipad con músico",planoNuevo()).elementos;
    expect(regionales.map(e=>e.tipo)).toEqual(["cajaVallenata","guacharaca","tamborAlegre","cajon","timbales","bongo","percusion","trombon","saxofon","pad"]);
    expect(regionales.every(e=>Boolean(e.musico))).toBe(true);
  });
});
