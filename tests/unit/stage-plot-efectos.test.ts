import { describe, expect, it } from "vitest";
import { ampliarAlFrente, prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { boquillasDe } from "../../frontend/stage-plot-efectos.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { partesDeHoja } from "../../frontend/stage-plot-hoja.ts";
import { elementoNuevo, leerPlano, limitesEncuadre, planoNuevo, tipos, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { esLuz } from "../../frontend/stage-plot-sitio.ts";

const efectos = (Object.keys(tipos) as Tipo[]).filter(t => tipos[t].grupo === "efectos");
const tarima = (): Plano => ({ ...planoNuevo(), ancho: 12, fondo: 10, elementos: [] });
const pedir = (frase: string) => prepararAdiciones(frase, tarima(), false, true);
const pedir2 = (frase: string, p: Plano) => prepararAdiciones(frase, p, false, true).elementos;
/** Guarda y vuelve a abrir, como hace la app al aplicar un pedido. */
const reabrir = (frase: string) => {
  const p = tarima(), { elementos } = pedir(frase);
  ampliarAlFrente(p, elementos); p.elementos.push(...elementos);
  return leerPlano(JSON.stringify(p));
};

describe("efectos especiales", () => {
  it("son siete, con grupo propio, y no cuentan como luces", () => {
    expect(efectos).toEqual(["criojet", "lanzallamas", "chispas", "venturi", "canonConfeti", "pirotecnia", "cilindroCO2"]);
    for (const t of efectos) expect(esLuz(elementoNuevo(t, 1, 1))).toBe(false);
  });
  it.each(efectos)("%s ocupa sus medidas, también al cambiarlas", tipo => {
    for (const escala of [1, 2]) {
      const e = elementoNuevo(tipo, 0, 0);
      Object.assign(e, { ancho: e.ancho * escala, fondo: e.fondo * escala, alto: e.alto * escala });
      const { min, max } = limitesPiezas(piezasLocales(e, true, true));
      for (const [i, medida] of [e.ancho, e.fondo, e.alto].entries()) {
        expect(max[i] - min[i], `eje ${i}`).toBeGreaterThan(medida * 0.85);
        expect(max[i] - min[i], `eje ${i}`).toBeLessThan(medida + 0.03);
      }
      expect(min[2]).toBeGreaterThan(-0.005);
    }
  });
  it.each([
    ["06 Cryo Jets de CO2 con tanques de 25 kilo c/u", "criojet", 6, "Criojet de CO2"], ["06 Sparkulas con 100 gramos c/u", "chispas", 6, "Máquina de chispas frías"],
    ["02 Venturys 10 k papel metalizado", "venturi", 2, "Venturi de papel"], ["08 Minas 30 m rojas 2CUE", "pirotecnia", 8, "Mina 30 m rojas 2CUE"],
    ["2 Criojet dobles (4 tubos) con 4 botellas, cilindro o pipeta de CO2 de 10 KG", "criojet", 2, "Criojet de CO2 doble"],
    ["4 Lanza llamas, cada una con su correspondiente lata de alcohol", "lanzallamas", 4, "Lanzallamas"],
    ["POLVORA: 11 Gerbs (fuente) de 9 metros de 1 segundo", "pirotecnia", 11, "Gerb fuente de 9 m de 1 s"], ["01 Flamemaniatic de 5 chorros (en secuencia)", "lanzallamas", 1, "Lanzallamas de 5 bocas"],
    ["04 Cañones streamer (2 disparos c/u)", "canonConfeti", 4, "Cañón de confeti"], ["04 Venturies de CO2 con 1 tanques de 25K c/u", "venturi", 4, "Venturi de papel"],
    ["4 cilindros de CO2 de 25 kg", "cilindroCO2", 4, "Cilindro de CO2"], ["01 Maquina humo bajo", "maquinaHumo", 1, "Humo bajo"],
  ] as [string, Tipo, number, string][])("entiende «%s»", (frase, tipo, cantidad, etiqueta) => {
    const { elementos, pendientes } = pedir(frase);
    expect(pendientes).toEqual([]);
    expect(elementos.map(e => e.tipo)).toEqual(Array(cantidad).fill(tipo));
    expect(elementos[0].etiqueta).toBe(etiqueta);
  });
  it("lo que el rider detalla queda en las notas y los equipos, repartidos en el borde del frente", () => {
    const { elementos } = pedir("6 criojets con tanques de 25 kilo");
    expect(elementos[0].notas).toMatch(/25 kilo/);
    expect(Math.max(...elementos.map(e => e.y))).toBeLessThan(1);
    expect(Math.max(...elementos.map(e => e.x)) - Math.min(...elementos.map(e => e.x))).toBeGreaterThan(8);
  });
  it("muchos efectos seguidos no se pisan ni se meten entre los músicos", () => {
    const p = tarima();
    for (const frase of ["6 criojets", "6 sparkulas", "2 venturis", "16 minas", "11 gerbs"]) p.elementos.push(...pedir2(frase, p));
    expect(Math.max(...p.elementos.map(e => e.y))).toBeLessThan(1.2);
    for (const [i, a] of p.elementos.entries()) for (const b of p.elementos.slice(i + 1))
      expect(Math.abs(a.x - b.x) >= (a.ancho + b.ancho) / 2 || Math.abs(a.y - b.y) >= (a.fondo + b.fondo) / 2, `${a.etiqueta} y ${b.etiqueta}`).toBe(true);
  });
  it("un equipo doble lleva dos boquillas", () => {
    expect(boquillasDe(pedir("2 criojets dobles").elementos[0])).toBe(2);
    expect(boquillasDe(elementoNuevo("criojet", 0, 0))).toBe(1);
  });
  it("tienen hoja propia y salen de las demás", () => {
    const plano = { ...tarima(), elementos: [elementoNuevo("bateria", 3, 3), elementoNuevo("teclado", 10, 8), elementoNuevo("parLed", 3, 9), elementoNuevo("criojet", 2, 1)] };
    const hojas = partesDeHoja(plano);
    expect(hojas.map(h => [h.titulo, h.rotulados.map(e => e.tipo)])).toEqual([["plantaAudio", ["bateria", "teclado"]], ["plantaLuces", ["parLed"]], ["plantaEfectos", ["criojet"]]]);
    expect(hojas[2].plano.elementos.map(e => e.tipo), "solo el músico cercano queda de contexto").toEqual(["bateria", "criojet"]);
  });
});

describe("vallas", () => {
  it("sin medida cubren todo el frente, a dos metros libres de la tarima", () => {
    for (const frase of ["MURO DE CONTENCIÓN O VALLAS FRENTE A TARIMA A DOS METROS", "barricada estilo MOJO", "vallas"]) {
      const [valla] = reabrir(frase).elementos;
      expect(valla.tipo).toBe("vallaPublico");
      expect(valla.ancho).toBeGreaterThanOrEqual(12);
      expect(-(valla.y + valla.fondo / 2), frase).toBeCloseTo(2, 2);
    }
  });
  it("leen el largo, la cantidad, la distancia y la altura sin confundirlos", () => {
    const una = (frase: string) => { const { elementos } = reabrir(frase); expect(elementos).toHaveLength(1); return elementos[0]; };
    expect(una("valla de 16 m").ancho).toBe(16);
    expect(una("12 vallas de 1,20 m de altura")).toMatchObject({ ancho: 12.42, alto: 1.2, notas: "12 secciones." });
    expect(una("una valla").ancho).toBeCloseTo(1.035);
    const peatonal = una("10 metros de vallas peatonales a 4 metros");
    expect([peatonal.tipo, peatonal.ancho]).toEqual(["vallaPeatonal", 10]);
    expect(-(peatonal.y + peatonal.fondo / 2)).toBeCloseTo(4, 2);
  });
  it("se ven al encuadrar y en la hoja, sin contar su largo como fondo", () => {
    const plano = reabrir("valla de 16 m"), [valla] = plano.elementos;
    expect(limitesEncuadre(plano).y0).toBeLessThanOrEqual(valla.y - valla.fondo / 2 + 0.01);
    expect(limitesEncuadre(plano, true).y0, "16 m de largo no son 16 m hacia el público").toBeGreaterThan(-4.1);
    plano.elementos.push(elementoNuevo("bateria", 6, 7));
    expect(partesDeHoja(plano).flatMap(h => h.rotulados.map(e => e.tipo))).toContain("vallaPublico");
  });
  it("la pared queda del lado de la tarima y la pisadera, del lado del público", () => {
    const altas = piezasLocales(elementoNuevo("vallaPublico", 0, 0), true, true).filter(p => Math.max(...p.vertices.map(v => v[2])) > 1);
    expect(Math.min(...altas.flatMap(p => p.vertices.map(v => v[1])))).toBeGreaterThan(0);
  });
  it("lo que va delante de la tarima no deja un plano que no se pueda abrir", () => {
    expect(reabrir("house mix a 25 metros").elementos[0].y).toBe(-25);
    const p = tarima(); p.publico = 40;
    ampliarAlFrente(p, pedir("vallas").elementos);
    expect(p.publico, "no achica el público que ya había").toBe(40);
  });
});
