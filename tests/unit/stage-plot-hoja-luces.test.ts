import { describe, expect, it } from "vitest";
import { distribuirHoja, ladosDeFila, marcoDeEquipos, numerarPorModelo, partesDeHoja, zonasDeHoja } from "../../frontend/stage-plot-hoja.ts";
import { elementoNuevo, salidasDeConsola, sinLoQueTapaDeFrente, type Tipo } from "../../frontend/stage-plot-modelo.ts";

describe("planta de audio y planta de luces", () => {
  const plano = (...tipos: Tipo[]) => ({ ancho: 12, fondo: 10, elementos: tipos.map(tipo => elementoNuevo(tipo, 1, 1)) });
  const resumen = (...tipos: Tipo[]) => partesDeHoja(plano(...tipos)).map(p => [p.titulo, p.plano.elementos.map(e => e.tipo)]);
  it("con luces, se parten y las estructuras van con ellas", () => {
    expect(resumen("voz", "truss", "parLed", "monitor", "consolaLuces", "torreSonido")).toEqual([
      ["plantaAudio", ["voz", "monitor", "torreSonido"]],
      ["plantaLuces", ["truss", "parLed", "consolaLuces"]],
    ]);
  });
  it("el house mix tampoco encoge una planta sin luces", () => {
    const p = { ancho: 12, fondo: 10, elementos: [elementoNuevo("voz", 6, 2), elementoNuevo("casaConsolas", 6, -25)] };
    expect(partesDeHoja(p)[0].lejos.map(e => e.tipo)).toEqual(["casaConsolas"]);
  });
  it("lo que está lejos de la tarima no entra al dibujo de luces", () => {
    const p = { ancho: 12, fondo: 10, elementos: [elementoNuevo("voz", 6, 2), elementoNuevo("parLed", 2, 2), elementoNuevo("consolaLuces", 6, -16)] };
    const luces = partesDeHoja(p)[1];
    expect(luces.plano.elementos.map(e => e.tipo)).toEqual(["parLed"]);
    expect(luces.lejos.map(e => e.tipo)).toEqual(["consolaLuces"]);
  });
  it("sin luces, o solo con luces, queda una sola planta", () => {
    expect(resumen("voz", "truss")).toEqual([["planoEnPlanta", ["voz", "truss"]]]);
    expect(resumen("truss", "beam")).toEqual([["planoEnPlanta", ["truss", "beam"]]]);
  });
});

describe("montaje grande", () => {
  const muchos = (tipo: Tipo, n: number) => Array.from({ length: n }, () => elementoNuevo(tipo, 3, 3));
  const p = { ancho: 12, fondo: 10, elementos: [...muchos("guitarra", 20), ...muchos("micInstrumento", 20), ...muchos("monitor", 8), ...muchos("atril", 12)] };
  it("se parte en músicos, entradas y monitoreo, y cada equipo se rotula una sola vez", () => {
    const partes = partesDeHoja(p);
    expect(partes.map(x => [x.titulo, x.rotulados.length])).toEqual([["plantaMusicos", 20], ["plantaEntradas", 20], ["plantaMonitores", 8]]);
    expect(partes[0].sinRotulo).toHaveLength(12);
    expect(new Set(partes.flatMap(x => x.rotulados.map(e => e.id))).size).toBe(48);
  });
});

describe("cantantes en un montaje grande", () => {
  it("salen entre los músicos y, con su canal, entre las entradas", () => {
    const voz = Object.assign(elementoNuevo("voz", 6, 2), { etiqueta: "Ana Ruiz", musico: {}, entradas: [{ canal: 26, senal: "Lider" }] });
    const suelto = Object.assign(elementoNuevo("voz", 2, 2), { musico: { visible: false }, entradas: [{ canal: 27, senal: "Spare" }] });
    const partes = partesDeHoja({ ancho: 12, fondo: 10, elementos: [voz, suelto, ...Array.from({ length: 55 }, () => elementoNuevo("monitor", 3, 3))] });
    const ids = (t: string) => partes.find(x => x.titulo === t)!.rotulados.map(e => e.id);
    expect(ids("plantaMusicos")).toEqual([voz.id]);
    expect(ids("plantaEntradas")).toEqual([voz.id, suelto.id]);
  });
});

describe("entradas por zonas", () => {
  const en = (tipo: Tipo, x: number, y: number) => elementoNuevo(tipo, x, y);
  const entradas = [...Array.from({ length: 10 }, (_, i) => en("micInstrumento", 1 + i * 1.4, 10 + i % 3)), ...Array.from({ length: 8 }, (_, i) => en("di", 1 + i * 1.8, 1 + i % 3))];
  const guitarra = en("guitarra", 7, 10);
  it("parte en fondo y frente, más grande, y cada entrada sale una sola vez", () => {
    const p = { ancho: 15, fondo: 15, elementos: [...entradas, guitarra] };
    const zonas = zonasDeHoja(p, entradas)!;
    expect(zonas.map(z => [z.fila, z.rotulados.length])).toEqual([["filaFondo", 10], ["filaFrente", 8]]);
    expect(new Set(zonas.flatMap(z => z.rotulados.map(e => e.id))).size).toBe(18);
    const entera = distribuirHoja(p, 0, marcoDeEquipos(p.elementos)).mmPorMetro;
    for (const z of zonas) expect(distribuirHoja(z.plano, 0, z.marco).mmPorMetro).toBeGreaterThan(entera * 1.25);
    // El frente conserva al guitarrista de contexto, pero ningún micrófono del fondo.
    expect(zonas[1].plano.elementos.map(e => e.tipo).sort()).toEqual([...Array(8).fill("di"), "guitarra"]);
  });
  it("no parte una hoja con pocas entradas", () => {
    expect(zonasDeHoja({ ancho: 15, fondo: 15, elementos: entradas.slice(0, 12) }, entradas.slice(0, 12))).toBeUndefined();
  });
});

describe("fila de luces apretada", () => {
  const fila = (n: number, largo: number) => Array.from({ length: n }, (_, i) => elementoNuevo("beam", i * largo / (n - 1), 9));
  it("se parte en izquierda y derecha, con cada luz una vez y la estructura en las dos", () => {
    const luces = fila(40, 12), truss = elementoNuevo("truss", 6, 9);
    const lados = ladosDeFila({ ancho: 12, fondo: 10, elementos: [...luces, truss] }, luces)!;
    expect(lados.map(l => l.lado)).toEqual(["ladoIzquierdo", "ladoDerecho"]);
    expect(new Set(lados.flatMap(l => l.rotulados.map(e => e.id))).size).toBe(40);
    expect(lados.map(l => l.rotulados.length)).toEqual([20, 20]);
    for (const l of lados) expect(l.plano.elementos.filter(e => e.tipo === "truss")).toHaveLength(1);
  });
  it("una fila holgada queda en una sola", () => { const luces = fila(24, 12); expect(ladosDeFila({ ancho: 12, fondo: 10, elementos: luces }, luces)).toBeUndefined(); });
});

it("una mezcla estéreo gasta dos salidas de la consola", () =>
  expect(salidasDeConsola([{ modo: "estereo" }, { modo: "mono" }, {}, { modo: "estereo" }])).toEqual(["1–2", "3", "4", "5–6"]));

describe("hoja ampliada", () => {
  it("apaisada, sin leyenda en la primera página y más grande que la normal", () => {
    const p = { ancho: 19.5, fondo: 14.6, elementos: [elementoNuevo("guitarra", 2, 5), elementoNuevo("guitarra", 18, 13)] };
    const marco = marcoDeEquipos(p.elementos)!;
    const d = distribuirHoja(p, 30, marco);
    expect([d.orientacion, d.primera]).toEqual(["horizontal", 0]);
    expect(d.mmPorMetro).toBeGreaterThan(distribuirHoja(p).mmPorMetro * 1.2);
    expect(d.paginas).toBeGreaterThan(1);
  });
  it("no deja unos pocos renglones solos en la última página", () => {
    const p = { ancho: 19.5, fondo: 14.6, elementos: [elementoNuevo("guitarra", 2, 5), elementoNuevo("guitarra", 18, 13)] };
    expect(distribuirHoja(p, 40, marcoDeEquipos(p.elementos)).paginas).toBe(2);
    const luces = distribuirHoja({ ...p, hoja: { orientacion: "vertical" } }, 13);
    expect([luces.primera, luces.paginas, luces.cabe]).toEqual([13, 1, true]);
  });
  it("una leyenda corta cabe entera junto al dibujo, sin pasar renglones a otra página", () => {
    const p = { ancho: 15, fondo: 15, elementos: [elementoNuevo("trompeta", 2, 3), elementoNuevo("gabineteBajo", 13, 11)] };
    const marco = marcoDeEquipos(p.elementos)!;
    for (const papel of ["a4", "carta"] as const) for (const n of [1, 9, 10, 11, 12]) {
      const d = distribuirHoja({ ...p, hoja: { papel } }, n, marco);
      expect([d.primera, d.paginas], `${papel} ${n}`).toEqual([n, 1]);
      if (d.leyenda.y === d.cabecera) expect(d.leyenda.x).toBeGreaterThan(d.anchoGrafico);
    }
  });
});

describe("rig grande de luces", () => {
  const fila = (tipo: Tipo, y: number, n: number) => Array.from({ length: n }, (_, i) => elementoNuevo(tipo, i * 0.4, y));
  const p = { ancho: 12, fondo: 10, elementos: [elementoNuevo("voz", 6, 2), ...fila("parLed", 0.6, 20), ...fila("beam", 4.8, 20), ...fila("wash", 9.4, 20)] };
  it("se imprime por franjas de fondo", () => {
    const luces = partesDeHoja(p).filter(x => x.titulo === "plantaLuces");
    expect(luces.map(x => [x.fila, x.rotulados.length])).toEqual([["filaFrente", 20], ["filaCentro", 20], ["filaFondo", 20]]);
  });
  it("numera cada modelo de izquierda a derecha con un prefijo propio", () => {
    const [a, b] = [elementoNuevo("parLed", 5, 1), elementoNuevo("parLed", 1, 1)];
    const modelos = numerarPorModelo([a, b, elementoNuevo("beam", 2, 1)], e => e.tipo === "beam" ? "Sharpy" : "SixPar");
    expect(modelos.map(m => m.equipos.map(u => u.codigo))).toEqual([["S1", "S2"], ["SH1"]]);
    expect(modelos[0].equipos[0].equipo).toBe(b);
  });
});

describe("vista de frente impresa", () => {
  it("deja fuera lo que está entre el público y conserva los subwoofers de delante", () => {
    const p = { elementos: [elementoNuevo("casaConsolas", 6, -25), elementoNuevo("sub", 4, -1), elementoNuevo("voz", 6, 2)] };
    expect(sinLoQueTapaDeFrente(p).elementos.map(e => e.tipo)).toEqual(["sub", "voz"]);
  });
});
