import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { apoyoEn } from "../../frontend/stage-plot-contacto.ts";
import { acortarBrazos, pielALaVista, sinCubrir } from "../../frontend/stage-plot-cuerpo.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { restar } from "../../frontend/stage-plot-espacio.ts";
import { posar } from "../../frontend/stage-plot-figura.ts";
import { aparienciaInicial, elementoNuevo, posturaDeMusico, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { leerCuerpo, leerPersona } from "../../frontend/stage-plot-personas.ts";

const carpeta = "frontend/personas/", SEXOS = ["hombre", "mujer"] as const;
const datos = (n: string) => { const d = gunzipSync(readFileSync(`${carpeta}${n}.bin`)); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
const meta = (n: string) => JSON.parse(readFileSync(`${carpeta}${n}.json`, "utf8"));
const largas = { hombre: leerPersona(meta("hombre"), datos("hombre")), mujer: leerPersona(meta("mujer"), datos("mujer")) };
const cortas = { hombre: acortarBrazos(largas.hombre), mujer: acortarBrazos(largas.mujer) };
const cuerpos = { hombre: leerCuerpo(meta("cuerpo-hombre"), datos("cuerpo-hombre")), mujer: leerCuerpo(meta("cuerpo-mujer"), datos("cuerpo-mujer")) };
// La trompeta y el violín tienen cuerpo propio y sus propias pruebas.
const musicos = (Object.keys(tipos) as Tipo[]).filter(t => (t === "voz" || posturaDeMusico(t)) && t !== "trompeta" && t !== "violin");

describe("cuerpo común hecho desde las referencias", () => {
  it.each(SEXOS)("%s: brazo de 25 cm, antebrazo corto y mano a su escala", s => {
    const p = cortas[s], en = (q: typeof p, n: string) => q.huesos[q.indice.get(n)!][2], largo = (q: typeof p, a: string, b: string) => Math.hypot(...restar(en(q, a), en(q, b)));
    for (const L of [".L", ".R"]) {
      expect(largo(p, "upperarm01" + L, "lowerarm01" + L)).toBeCloseTo(.25, 1); expect(largo(p, "upperarm01" + L, "lowerarm01" + L)).toBeLessThan(.256);
      expect(largo(p, "lowerarm01" + L, "wrist" + L)).toBeLessThan(s === "mujer" ? .215 : .21);
      expect(largo(p, "wrist" + L, "finger3-3" + L) / largo(largas[s], "wrist" + L, "finger3-3" + L)).toBeCloseTo(.8, 2);
    }
  });

  it.each(SEXOS)("%s: prendas sanas, con pesos completos y a ras del piso", s => {
    const { partes, puno } = cuerpos[s];
    const comunes = ["boton", "camisa", "camiseta", "chaleco", "pantalon", "saco", "zapato"], deMujer = ["correa", "empeine", "hebilla", "pasador"];
    expect([...partes.keys()].sort()).toEqual(s === "mujer" ? [...comunes, ...deMujer].sort() : comunes);
    expect(puno).toBeGreaterThan(.3); expect(puno).toBeLessThan(.5);
    for (const q of partes.values()) {
      for (let i = 0; i < q.n; i++) expect(q.pesos[i * 4] + q.pesos[i * 4 + 1] + q.pesos[i * 4 + 2] + q.pesos[i * 4 + 3]).toBe(255);
      expect(Math.max(...q.huesos)).toBeLessThan(largas[s].huesos.length);
      expect(Math.max(...q.tri)).toBeLessThan(q.s);
    }
    expect(Math.min(...partes.get("zapato")!.v.filter((_, i) => i % 3 === 2))).toBeLessThan(.004);
  });

  it.each(SEXOS)("%s: solo asoman cuello, antebrazos y manos; con falda, también las piernas", s => {
    const p = cortas[s], q = p.partes.get("piel")!, cuantos = (f: (i: number) => boolean, z0: number, z1: number) => { let n = 0; for (let i = 0; i < q.n; i++) if (Math.abs(q.v[i * 3]) < .16 && q.v[i * 3 + 2] > z0 && q.v[i * 3 + 2] < z1 && f(i)) n++; return n; };
    expect(cuantos(pielALaVista(p, q, cuerpos[s].puno, false, false), 0, 1.35)).toBe(0);
    if (s === "mujer") expect(cuantos(pielALaVista(p, q, cuerpos[s].puno, false, true), .1, .9)).toBeGreaterThan(100);
    const camisa = cuerpos[s].partes.get("camisa")!, { ver, franja } = sinCubrir(camisa, cuerpos[s].partes.get("chaleco")!);
    let oculta = 0; for (let i = 0; i < camisa.n; i++) { if (!ver(i)) { oculta++; expect(franja[i]).toBe(4); } }
    expect(oculta).toBeGreaterThan(300); expect(oculta).toBeLessThan(camisa.n * .7);
  });

  describe.each(SEXOS)("%s", silueta => {
    it.each(musicos)("%s: las manos llegan sin estirar el brazo, en cuatro estaturas", tipo => {
      for (const estatura of [1.5, 1.75, 1.95, 2.1]) {
        const piezas = piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura, apariencia: { ...aparienciaInicial, silueta } } }, true, true);
        const j = piezas.find(q => q.figura)!.figura!.juntas, { faltas } = posar(cortas[silueta], j, 0, apoyoEn(piezas.filter(q => !q.figura && !q.correaMusico), j.s));
        for (const L of ["L", "R"]) {
          expect(faltas["brazo" + L] ?? 0, `${estatura} brazo ${L}`).toBeLessThan(j.postura?.bocaFija ? .02 : .006);
          for (let i = 1; i <= 5; i++) expect(faltas[L + i] ?? 0, `${estatura} ${L}${i}`).toBeLessThan(.008);
        }
      }
    }, 20000);
  });

  it.skipIf(!existsSync("portatil/stage-plot.html"))("la versión portátil trae el cuerpo nuevo", () => {
    const pagina = readFileSync("portatil/stage-plot.html", "utf8");
    for (const s of SEXOS) expect(pagina.includes(btoa(Array.from(readFileSync(`${carpeta}cuerpo-${s}.bin`), b => String.fromCharCode(b)).join(""))), s).toBe(true);
  });
});
