import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../app/stage-plot-asistente.ts";
import { elementoBackline, listasBackline } from "../../app/stage-plot-backline.ts";
import { equipo, limitesMontaje, montajeMusico } from "../../app/stage-plot-equipo.ts";
import { coordenadasEscenario, elementoEnPunto, vistaPlano } from "../../app/stage-plot-lienzo.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Elemento, type Tipo } from "../../app/stage-plot-modelo.ts";
import { limitesPiezas } from "../../app/stage-plot-poses.ts";
import { giroZ, type Vector } from "../../app/stage-plot-espacio.ts";

const casos: [Tipo, "pie" | "sentado"][] = [
  ["bateria","sentado"], ["guitarra","pie"], ["bajo","pie"], ["teclado","pie"],
  ["acordeon","pie"], ["congas","pie"], ["congas","sentado"], ["trompeta","pie"],
];
const distancia = (a: Vector,b: Vector) => Math.hypot(...a.map((v,i) => v-b[i]));
const caja = (p: Parameters<typeof limitesPiezas>[0][number]) => limitesPiezas([p]);
const cruza = (a: ReturnType<typeof caja>, b: ReturnType<typeof caja>) =>
  a.min.every((v,i) => Math.min(a.max[i],b.max[i])-Math.max(v,b.min[i]) > .0004);
const distanciaCaja = (q: Vector,{ min,max }: ReturnType<typeof caja>) =>
  Math.hypot(...q.map((v,i)=>Math.max(min[i]-v,v-max[i],0)));

describe("Músicos en el escenario", () => {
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
    if (tipo === "trompeta") expect(distancia(m.boca,m.boquilla!)).toBeLessThan(.03);
    expect([...m.cuerpo,...m.asiento].map(caja).some(a => instrumentos.some(b => cruza(a,b)))).toBe(false);
    expect(m.asiento.length > 0).toBe(postura === "sentado");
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
  });
});
