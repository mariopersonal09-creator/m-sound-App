import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { aparienciaInicial, disenosMusico, elementoNuevo, posturaDeMusico, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { apoyoEn } from "../../frontend/stage-plot-contacto.ts";
import { restar, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { mover, posar, rasgosDe } from "../../frontend/stage-plot-figura.ts";
import { leerPersona } from "../../frontend/stage-plot-personas.ts";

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
