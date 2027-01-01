import { describe, expect, it } from "vitest";
import { ampliarAlFrente, prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { marcoDeEquipos, partesDeHoja } from "../../frontend/stage-plot-hoja.ts";
import { BASE_CASA, elementoNuevo, leerPlano, planoNuevo, zDeApoyo, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { seccionDeTipo } from "../../frontend/stage-plot-rider.ts";
import { giroHacia } from "../../frontend/stage-plot-video.ts";

const tarima = (mas: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 12, fondo: 10, elementos: [], ...mas });
/** Aplica el pedido, guarda y vuelve a abrir, como hace la app. */
const pedir = (frase: string, p = tarima()) => {
  const antes = p.elementos.length, { elementos, pendientes } = prepararAdiciones(frase, p, false, true);
  expect(pendientes, frase).toEqual([]);
  ampliarAlFrente(p, elementos); p.elementos.push(...elementos);
  const plano = leerPlano(JSON.stringify(p));
  return { plano, nuevos: plano.elementos.slice(antes) };
};
const choca = (a: { x: number; y: number; ancho: number; fondo: number }, b: typeof a) =>
  Math.abs(a.x - b.x) < (a.ancho + b.ancho) / 2 && Math.abs(a.y - b.y) < (a.fondo + b.fondo) / 2;

describe("cámaras, switcher y carpa de house mix", () => {
  it.each([
    ["Circuito cerrado de 3 cámaras mínimo con sus operadores", "camaraVideo", 3], ["4 Cámaras de video Full HD", "camaraVideo", 4], ["1 Cámara fija FOH", "camaraVideo", 1],
    ["1 Switcher", "switcher", 1], ["Mezclador de video o switcher con mínimo 4 canales con entradas para las cámaras y una entrada sdi-hd", "switcher", 1],
    ["Sobretarima para house mix con su carpa debidamente en encerramiento", "casaConsolas", 1], ["carpa de house mix", "casaConsolas", 1],
    ["Areas de trabajo con su carpa encerrada a los lados", "carpaCerrada", 2], ["carpa cerrada a los lados", "carpaCerrada", 1], ["carpa", "carpa", 1],
  ] as [string, Tipo, number][])("entiende «%s»", (frase, tipo, cantidad) => {
    expect(pedir(frase).nuevos.map(e => e.tipo)).toEqual(Array(cantidad).fill(tipo));
  });
  it("las cámaras van entre el público y miran a la tarima", () => {
    const { nuevos } = pedir("3 cámaras");
    for (const c of nuevos) {
      expect(c.y).toBeLessThan(-4);
      // A 0° la cámara mira al fondo; su línea de vista debe entrar por el frente de la tarima.
      const a = c.giro * Math.PI / 180, x = c.x - Math.sin(a) * (-c.y / Math.cos(a));
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(12);
    }
    expect(giroHacia(0, -5, [5, 0])).toBe(-45);
    expect(pedir("cámara en la tarima").nuevos[0].y).toBeGreaterThan(0);
    expect(pedir("cámara a 25 metros").nuevos[0].y).toBe(-25);
  });
  it("switcher y cámara central van junto al puesto de control, sin encimarse", () => {
    const { nuevos } = pedir("3 cámaras, switcher, house mix a 18 metros con carpa");
    const casa = nuevos.find(e => e.tipo === "casaConsolas")!;
    expect(casa.y).toBe(-18);
    expect(nuevos.filter(e => e.y === -18).map(e => e.tipo).sort()).toEqual(["camaraVideo", "casaConsolas", "switcher"]);
    for (const [i, a] of nuevos.entries()) for (const b of nuevos.slice(i + 1)) expect(choca(a, b), `${a.tipo} y ${b.tipo}`).toBe(false);
  });
  it("sin distancia escrita, el house mix no cae en la tarima ni agranda el público dibujado", () => {
    expect(pedir("house mix").nuevos[0].y).toBe(-20);
    const { plano, nuevos } = pedir("house mix", tarima({ publico: 15 }));
    expect(nuevos[0].y).toBe(-13.5); expect(plano.publico).toBe(15);
  });
  it("la medida y la distancia de la carpa no se confunden, ni el alto de su tarima con el suyo", () => {
    expect(pedir("carpa de house mix de 4 x 4 a 30 metros").nuevos[0]).toMatchObject({ ancho: 4, fondo: 4, alto: 2.8, y: -30 });
    expect(pedir("Sobretarima de 6 x 4 x 1 para house mix con su carpa").nuevos[0]).toMatchObject({ ancho: 6, fondo: 4, alto: 2.8 });
  });
  it("las áreas de trabajo quedan fuera de la tarima, abiertas hacia ella, y el plano las alcanza", () => {
    const { plano, nuevos } = pedir("Areas de trabajo con su carpa encerrada a los lados");
    expect(nuevos.map(e => [Math.sign(e.x - 6), e.giro])).toEqual([[-1, -90], [1, 90]]);
    expect([plano.ladoIzquierdo, plano.ladoDerecho]).toEqual([4, 4]);
    const p = tarima(), torre = Object.assign(elementoNuevo("truss", -0.35, 4.8), { ancho: 0.3, fondo: 0.3, alto: 6 });
    p.ladoIzquierdo = 3; p.elementos.push(torre);
    expect(choca(pedir("Areas de trabajo con su carpa encerrada a los lados", p).nuevos[0], torre), "pasa la torre del truss").toBe(false);
  });
  it("la carpa cerrada tiene tres paredes y queda abierta hacia la tarima", () => {
    const pared = (tipo: Tipo, y: number) => piezasLocales(elementoNuevo(tipo, 0, 0), true, true)
      .some(p => p.vertices.length === 4 && p.vertices.every(v => Math.abs(v[1] - y) < 0.01) && Math.min(...p.vertices.map(v => v[2])) < 0.1);
    for (const tipo of ["carpaCerrada", "casaConsolas"] as const) expect([pared(tipo, -1.5), pared(tipo, 1.5)], tipo).toEqual([true, false]);
    expect(pared("carpa", -1.5)).toBe(false);
  });
  it("lo que se pone en la casa de consolas se para en su sobretarima", () => {
    const plano = tarima({ publico: 25 }), casa = elementoNuevo("casaConsolas", 6, -20);
    casa.z = -plano.alturaEscenario; plano.elementos.push(casa);
    expect(zDeApoyo(plano, elementoNuevo("switcher", 6, -20))).toBeCloseTo(BASE_CASA - plano.alturaEscenario);
  });
  it("cámara y switcher se piden en la sección de video del rider", () => {
    expect([seccionDeTipo("camaraVideo"), seccionDeTipo("switcher"), seccionDeTipo("carpaCerrada")]).toEqual(["video", "video", "montaje"]);
  });
});

describe("hoja de control y cámaras", () => {
  const titulos = (p: Plano) => partesDeHoja(p).map(h => h.titulo);
  it("tres o más puestos entre el público tienen hoja propia y no se repiten al pie", () => {
    const p = tarima(); p.elementos.push(elementoNuevo("bateria", 6, 7));
    const { plano } = pedir("house mix, 3 cámaras, switcher", p), hojas = partesDeHoja(plano);
    expect(titulos(plano)).toEqual(["plantaAudio", "plantaControl"]);
    expect(hojas[1].rotulados).toHaveLength(5);
    expect(hojas.flatMap(h => h.lejos)).toEqual([]);
  });
  it("uno solo sigue nombrado al pie", () => {
    const p = tarima(); p.elementos.push(elementoNuevo("bateria", 6, 7));
    const { plano } = pedir("house mix", p);
    expect(titulos(plano)).toEqual(["planoEnPlanta"]);
    expect(partesDeHoja(plano)[0].lejos.map(e => e.tipo)).toEqual(["casaConsolas"]);
  });
  it("lo que está en la orilla entra completo en la hoja ampliada", () => {
    const carpa = Object.assign(elementoNuevo("carpaCerrada", -2, 5), { giro: 90, fondo: 4 }), marco = marcoDeEquipos([carpa, elementoNuevo("monitor", 6, 5)])!;
    expect(marco.x0).toBeLessThanOrEqual(-4);
    expect(marco.x1).toBeCloseTo(6.7);
  });
});
