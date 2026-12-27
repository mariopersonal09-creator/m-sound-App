import { ANTEBRAZO_VIOLINISTA, doblarBrazo, encogerMano } from "../../frontend/stage-plot-violinista.ts";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { aparienciaInicial, disenosMusico, elementoNuevo, posturaDeMusico, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { apoyoEn } from "../../frontend/stage-plot-contacto.ts";
import { restar, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { bajarMuneca, mover, posar, rasgosDe } from "../../frontend/stage-plot-figura.ts";
import { leerPersona, leerTrompetista } from "../../frontend/stage-plot-personas.ts";

const carpeta = "frontend/personas/";
const musicos = (Object.keys(tipos) as Tipo[]).filter(t => t === "voz" || posturaDeMusico(t));

const abrir = (nombre: string) => {
  const datos = gunzipSync(readFileSync(`${carpeta}${nombre}.bin`));
  return leerPersona(JSON.parse(readFileSync(`${carpeta}${nombre}.json`, "utf8")), datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer);
};
const personas = { hombre: abrir("hombre"), mujer: abrir("mujer") };
const juntasQuietas = { gesto: "", conBoquilla: false } as unknown as Parameters<typeof rasgosDe>[1];
const rasgos = (a: Parameters<typeof rasgosDe>[0]) => rasgosDe(a, juntasQuietas);

describe("manos y rostros", () => {
  it.each(["guitarra", "congas", "acordeon", "violin", "teclado", "saxofon"] as Tipo[])("%s: ninguna yema flota ni se hunde en el instrumento", tipo => {
    const piezas = piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura: 1.75, apariencia: { ...aparienciaInicial } } }, true, true);
    const j = piezas.find(p => p.figura)!.figura!.juntas, apoyar = apoyoEn(piezas.filter(p => !p.figura && !p.correaMusico), j.s), metas = new Map<string, Vector>();
    const { faltas } = posar(personas.hombre, j, 0, (meta, grueso, dorso) => { const q = apoyar(meta, grueso, dorso); metas.set(q.join(), q); expect(Math.hypot(...restar(q, meta))).toBeLessThan(.05); return q; });
    expect(metas.size).toBeGreaterThan(5);
    for (const L of ["L", "R"]) for (let i = 1; i <= 5; i++) if (faltas[L + i] !== undefined) expect(faltas[L + i], L + i).toBeLessThan(.005);
  });

  it.each((["viola", "flauta"] as Tipo[]).flatMap(t => (["hombre", "mujer"] as const).map(s => [t, s] as const)))("%s, %s: los codos quedan junto al cuerpo", (tipo, silueta) => {
    const piezas = piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura: 1.75, apariencia: { ...aparienciaInicial, silueta } } }, true, true);
    const j = piezas.find(p => p.figura)!.figura!.juntas, { e } = posar(personas[silueta], j, 0, apoyoEn(piezas.filter(p => !p.figura && !p.correaMusico), j.s));
    const [a, b] = ["L", "R"].map(L => e.en("upperarm01." + L));
    for (const L of ["L", "R"]) {
      const codo = e.en("lowerarm01." + L);
      expect(Math.hypot(codo[0] - (a[0] + b[0]) / 2, codo[1] - (a[1] + b[1]) / 2), L).toBeLessThan(.341);
      expect(codo[2], L).toBeLessThan(e.en("upperarm01." + L)[2]);
    }
  });

  it("cada diseño tiene su propio rostro", () => {
    const caras = disenosMusico.map(d => ({ ...aparienciaInicial, ...d.apariencia })).map(a => ({ s: a.silueta === "mujer" ? "mujer" as const : "hombre" as const, a }))
      .map(({ s, a }) => ({ s, d: mover(personas[s], "rostro", rasgos(a)) }));
    for (const [i, x] of caras.entries()) for (const y of caras.slice(i + 1)) if (x.s === y.s) {
      let suma = 0;
      for (let k = 0; k < x.d.length; k += 3) suma += Math.hypot(x.d[k] - y.d[k], x.d[k + 1] - y.d[k + 1], x.d[k + 2] - y.d[k + 2]);
      expect(suma / (x.d.length / 3)).toBeGreaterThan(.001);
    }
  });

  it("cambiar la ropa no le cambia la cara a nadie", () => {
    const a = { ...aparienciaInicial, ...disenosMusico[0].apariencia };
    expect([...rasgos({ ...a, corte: "chaqueta", gorro: "ninguno" } as typeof a)]).toEqual([...rasgos(a)]);
  });
});

describe("trompetista con cuerpo propio", () => {
  const datos = gunzipSync(readFileSync(`${carpeta}trompetista.bin`)), partes = leerTrompetista(JSON.parse(readFileSync(`${carpeta}trompetista.json`, "utf8")), datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer);
  it("trae cada prenda por separado, apoyada en el piso y de tamaño humano", () => {
    expect([...partes.keys()].sort()).toEqual(["boton", "botonadura", "camisa", "chaleco", "pantalon", "piel", "zapato"]);
    for (const q of partes.values()) { expect(q.origen.every(i => i < q.n), q.nombre).toBe(true); expect(q.tri.every(i => i < q.s), q.nombre).toBe(true); expect(q.v.every(Number.isFinite), q.nombre).toBe(true); }
    const z = (n: string) => partes.get(n)!.v.filter((_, i) => i % 3 === 2);
    expect(Math.min(...z("zapato"))).toBeGreaterThanOrEqual(0); expect(Math.min(...z("zapato"))).toBeLessThan(.01);
    expect(Math.max(...z("camisa"))).toBeGreaterThan(1.5); expect(Math.max(...z("camisa"))).toBeLessThan(1.6);
  });
  it.each(["hombre", "mujer"] as const)("%s: los antebrazos quedan cortos, como los pidió Mario, y las yemas llegan a los pistones", silueta => {
    const piezas = piezasLocales({ ...elementoNuevo("trompeta", 0, 0), musico: { visible: true, estatura: 1.75, apariencia: { ...aparienciaInicial, silueta } } }, true, true), j = piezas.find(p => p.figura)!.figura!.juntas;
    const { e, faltas } = posar(personas[silueta], bajarMuneca(j), 0, apoyoEn(piezas.filter(p => !p.figura), j.s)), codo: Record<string, Vector> = { L: [.177, -.209, 1.351], R: [-.168, -.214, 1.367] };
    for (const L of ["L", "R"]) {
      const yemas = [0, 1, 2].map(c => [2, 3, 4].reduce((s, k) => s + e.yema(L, k)[c] / 3, 0)), muneca = e.en("wrist." + L).map((x, c) => yemas[c] + (x - yemas[c]) * .8) as Vector;
      expect(Math.hypot(...restar(muneca, codo[L])), L).toBeLessThan(.215);
      for (let i = 1; i <= 5; i++) expect(faltas[L + i], L + i).toBeLessThan(.003);
    }
  });
});

describe("violinista con cuerpo propio", () => {
  const datos = gunzipSync(readFileSync(`${carpeta}violinista.bin`)), partes = leerTrompetista(JSON.parse(readFileSync(`${carpeta}violinista.json`, "utf8")), datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer);
  it("trae cada prenda por separado, apoyada en el piso y con las mangas listas para doblarse", () => {
    expect([...partes.keys()].sort()).toEqual(["blusa", "pantalon", "saco", "zapato"]);
    for (const q of partes.values()) { expect(q.origen.every(i => i < q.n), q.nombre).toBe(true); expect(q.tri.every(i => i < q.s), q.nombre).toBe(true); expect(q.v.every(Number.isFinite), q.nombre).toBe(true); }
    const z = (n: string) => partes.get(n)!.v.filter((_, i) => i % 3 === 2), saco = partes.get("saco")!;
    expect(Math.min(...z("zapato"))).toBeGreaterThanOrEqual(0); expect(Math.min(...z("zapato"))).toBeLessThan(.01);
    expect(Math.max(...z("saco"))).toBeGreaterThan(1.45); expect(Math.max(...z("saco"))).toBeLessThan(1.55);
    expect(saco.pesos).toHaveLength(saco.n * 4);
    for (const h of [0, 2]) expect(saco.pesos.filter((p, i) => i % 4 === h && p > 200).length).toBeGreaterThan(300);
  });
  it.each((["hombre", "mujer"] as const).flatMap(s => [1.2, 1.5, 1.75, 1.95, 2.2].map(e => [s, e] as const)))("%s de %s m: brazos cortos, codos bajos y yemas en las cuerdas y el arco", (silueta, estatura) => {
    const piezas = piezasLocales({ ...elementoNuevo("violin", 0, 0), musico: { visible: true, estatura, apariencia: { ...aparienciaInicial, silueta } } }, true, true), j = piezas.find(p => p.figura)!.figura!.juntas;
    expect(j.modelo).toBe("violin");
    const { e, faltas } = posar(personas[silueta], j, 0, apoyoEn(piezas.filter(p => !p.figura), j.s));
    for (const L of ["L", "R"] as const) {
      const b = doblarBrazo(L, encogerMano(e, L).muneca, ANTEBRAZO_VIOLINISTA[silueta]);
      expect(b.falta, L + " alcanza sin estirarse").toBe(0);
      expect(Math.hypot(...restar(b.codo, b.hombro))).toBeCloseTo(.25, 3); expect(Math.hypot(...restar(b.muneca, b.codo))).toBeCloseTo(silueta === "mujer" ? .21 : .20, 3);
      expect(b.hombro[2] - b.codo[2], L + " codo bajo").toBeGreaterThan(.08);
      for (let i = 1; i <= 5; i++) expect(faltas[L + i], L + i).toBeLessThan(.004);
    }
  });
});

describe("personas modeladas", () => {
  it.each(musicos)("%s entrega las articulaciones de la persona modelada", tipo => {
    const piezas = piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, apariencia: { ...aparienciaInicial } } }, true, true);
    const figura = piezas.find(p => p.figura)?.figura;
    expect(figura, `${tipo} se dibujaría con el cuerpo de respaldo`).toBeDefined();
    const { hombros, codos, muñecas, manos, boca, piernas, zapatos, sentado } = figura!.juntas;
    expect([hombros.length, codos.length, muñecas.length, manos.length, zapatos.length]).toEqual([2, 2, 2, 2, 2]);
    // De pie, las piernas salen del apoyo de los zapatos; sentado, de la silla.
    if (sentado) expect(piernas.length).toBe(2);
    expect([...hombros, ...codos, ...muñecas, boca].flat().every(Number.isFinite)).toBe(true);
    // Sin ciclos: el montaje se puede guardar y comparar.
    expect(() => JSON.stringify(piezas)).not.toThrow();
  });

  it("la percusión menor es una pandereta y un par de maracas a tamaño real, con agarre en cada mano", () => {
    const e = elementoNuevo("toys", 0, 0), quieta = limitesPiezas(piezasLocales({ ...e, musico: { visible: false } }, true, true));
    [e.ancho, e.fondo, e.alto].forEach((lado, i) => expect(quieta.max[i] - quieta.min[i]).toBeCloseTo(lado, 2));
    const agarres = piezasLocales({ ...e, musico: { visible: true, estatura: 1.75, apariencia: {} } }, true, true).filter(p => p.contactoMano);
    expect(agarres.map(p => p.contactoMano).sort()).toEqual(["apoyo", "vara"]);
    for (const p of agarres) expect(p.vertices.length).toBeGreaterThan(10);
  });

  it.each(["hombre", "mujer"])("los datos de %s están completos y dentro del presupuesto", nombre => {
    const comprimido = readFileSync(`${carpeta}${nombre}.bin`), datos = gunzipSync(comprimido);
    const p = leerPersona(JSON.parse(readFileSync(`${carpeta}${nombre}.json`, "utf8")), datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer);
    expect(comprimido.length).toBeLessThan(5_000_000);
    for (const parte of p.partes.values()) expect(parte.v.every(Number.isFinite)).toBe(true);
    expect(p.huesos.length).toBe(74);
  });

  it("todas las láminas existen", () => {
    const codigo = readFileSync("frontend/stage-plot-figura.ts", "utf8");
    for (const [, lamina] of codigo.matchAll(/lamina: "(h_[a-z]+)"/g)) expect(existsSync(`${carpeta}${lamina}.webp`), lamina).toBe(true);
    expect(readdirSync(carpeta).length).toBeGreaterThan(30);
  });
});
