import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { armarFigura, laminasDe, pedidoDeMusicos } from "../../frontend/stage-plot-figura.ts";
import type { Constructor } from "../../frontend/stage-plot-gl-malla.ts";
import type { Impreso } from "../../frontend/stage-plot-gl-texturas.ts";
import { ponerGuitarrista } from "../../frontend/stage-plot-guitarrista.ts";
import { aparienciaInicial, barbas, coloresCabello, cortes, disenosMusico, elementoNuevo, estilosCabello, siluetas, tonosPiel, type Apariencia, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { cargarPersonas, faltaronLaminas, leerPeinado, leerPersona, PEINADOS_APARTE, TEXTURAS } from "../../frontend/stage-plot-personas.ts";

const soloLaminas = (nombres: string[]) => nombres.filter(n => !PEINADOS_APARTE.includes(n)).sort(), enDisco = (n: string) => `${n}.${PEINADOS_APARTE.includes(n) ? "bin" : "webp"}`;
const puesto = (apariencia: Apariencia, tipo: Tipo = "congas") => ({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura: 1.75, apariencia } });
/** Arma al músico como lo hace la app y anota las láminas con que se tiende cada parte. */
function usadas(apariencia: Apariencia, tipo?: Tipo) {
  const piezas = piezasLocales(puesto(apariencia, tipo), true, true), { juntas, instrumento } = piezas.find(p => p.figura)!.figura!, r = new Set<string>();
  const superficie = (_v: unknown, _n: unknown, _c: unknown, _u: unknown, _f: unknown, grupos: { textura?: Impreso }[]) => {
    for (const { textura } of grupos) {
      const [tipo, base, extra] = textura?.clave.split("|") ?? [];
      if (tipo !== "persona") continue;
      r.add(base);
      if (extra?.startsWith("[")) for (const { mascara } of JSON.parse(extra)[0]) r.add(mascara); else if (extra) r.add(extra);
    }
  };
  const armada = armarFigura({ superficie, poligono() {} } as unknown as Constructor, juntas, instrumento, 20, piezas.filter(p => !p.figura && !p.correaMusico));
  return armada && [...r].sort();
}
const variantes: Apariencia[] = [
  ...disenosMusico.map(d => d.apariencia),
  ...siluetas.flatMap(silueta => [
    ...estilosCabello.map(cabello => ({ silueta, cabello })),
    ...(Object.keys(tonosPiel) as NonNullable<Apariencia["piel"]>[]).flatMap(piel => (Object.keys(coloresCabello) as NonNullable<Apariencia["colorCabello"]>[]).map(colorCabello => ({ silueta, piel, colorCabello }))),
    ...cortes.flatMap(corte => (["lisa", "flores"] as const).flatMap(tela => (["pantalón", "falda", "vestido"] as const).map(prenda => ({ silueta, corte, tela, prenda })))),
  ]),
  ...barbas.map(barba => ({ barba })),
];

describe("láminas por músico", () => {
  const bajados: string[] = [];
  let falla = "";
  beforeAll(() => {
    vi.stubGlobal("document", { getElementById: () => null });
    vi.stubGlobal("Image", class { src = ""; async decode() { const n = this.src.split("/").pop()!; bajados.push(n); if (n === falla) throw new Error("sin red"); } });
    vi.stubGlobal("fetch", async (ruta: string) => { const n = ruta.split("/").pop()!; bajados.push(n); return new Response(new Uint8Array(readFileSync("frontend/personas/" + n))); });
  });
  afterAll(() => { vi.unstubAllGlobals(); ponerGuitarrista(undefined); });

  it("se baja lo del músico pedido y nada más, una sola vez", async () => {
    const { grupos, laminas } = pedidoDeMusicos([puesto(aparienciaInicial)]);
    expect(grupos).toEqual(["hombre"]);
    expect(laminas.length).toBeLessThan(14);
    await cargarPersonas(grupos, laminas);
    await cargarPersonas(grupos, laminas);
    expect([...bajados].sort()).toEqual(["hombre.bin", "hombre.json", "medias.json", ...laminas.map(enDisco)].sort());
    expect(laminas).toContain("hombre_pelo_corto");
    expect(usadas(aparienciaInicial)).toEqual(soloLaminas(laminas));
  });
  it("sin sus láminas no se arma a medias: espera, y al llegar se arma", async () => {
    const afro: Apariencia = { cabello: "afro", piel: "oscura" };
    faltaronLaminas();
    expect(usadas(afro)).toBeUndefined();
    expect(faltaronLaminas()).toBe(true);
    expect(faltaronLaminas()).toBe(false);
    await cargarPersonas([], laminasDe(afro));
    expect(usadas(afro)).toBeDefined();
  });
  it("si una lámina no llega, solo ese músico queda con el dibujo sencillo", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    falla = "pelo_braid01.webp";
    await cargarPersonas([], laminasDe({ cabello: "trenzas" }));
    falla = "";
    expect(usadas({ cabello: "trenzas" })).toBeUndefined();
    expect(usadas(aparienciaInicial)).toBeDefined();
  });
  it("lo que se pide es justo lo que se dibuja, en todos los vestuarios", async () => {
    // Las trenzas quedaron marcadas como no disponibles en la prueba anterior.
    const casos = variantes.filter(a => a.cabello !== "trenzas");
    await cargarPersonas(["hombre", "mujer"], [...TEXTURAS, ...PEINADOS_APARTE].filter(n => n !== "pelo_braid01"));
    for (const a of casos) expect(usadas(a), JSON.stringify(a)).toEqual(soloLaminas(laminasDe(a)));
    for (const tipo of ["voz", "trompeta", "violin", "bateria", "pianoCola"] as Tipo[]) for (const silueta of siluetas) expect(usadas({ silueta }, tipo), tipo).toEqual(soloLaminas(laminasDe({ silueta })));
  }, 120000);
  it("cada lámina y cada peinado del catálogo existe y alguien la usa", () => {
    const pedidas = new Set(variantes.flatMap(laminasDe));
    for (const tela of ["rayas", "cuadros"] as const) for (const n of laminasDe({ silueta: "mujer", prenda: "vestido", tela })) pedidas.add(n);
    for (const n of [...TEXTURAS, ...PEINADOS_APARTE]) expect(existsSync("frontend/personas/" + enDisco(n)), n).toBe(true);
    expect([...TEXTURAS, ...PEINADOS_APARTE].filter(n => !n.startsWith("guitarrista_") && !pedidas.has(n))).toEqual([]);
    expect([...pedidas].filter(n => !TEXTURAS.includes(n) && !PEINADOS_APARTE.includes(n))).toEqual([]);
  });
});

describe("modelo del hombre", () => {
  const meta = JSON.parse(readFileSync("frontend/personas/hombre.json", "utf8")), datos = (n: string) => { const d = gunzipSync(readFileSync(`frontend/personas/${n}.bin`)); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
  it("el cuerpo y cada peinado caben en su presupuesto", () => {
    expect(statSync("frontend/personas/hombre.bin").size).toBeLessThan(600_000);
    for (const n of PEINADOS_APARTE) expect(statSync(`frontend/personas/${n}.bin`).size, n).toBeLessThan(360_000);
  });
  it("al desempacar, las mallas quedan sanas", () => {
    const p = leerPersona(meta, datos("hombre")), partes = [...p.partes.values(), ...PEINADOS_APARTE.map(n => leerPeinado(meta, n.replace("hombre_pelo_", ""), datos(n)))];
    for (const q of partes) {
      expect(q.v.every(x => Math.abs(x) < 2), q.nombre).toBe(true);
      expect(q.origen.every(i => i < q.n) && q.tri.every(i => i < q.s) && q.huesos.every(i => i < p.huesos.length), q.nombre).toBe(true);
      for (let i = 0; i < q.n; i++) if (Math.abs(q.pesos[i * 4] + q.pesos[i * 4 + 1] + q.pesos[i * 4 + 2] + q.pesos[i * 4 + 3] - 255) > 4) throw new Error(q.nombre + ": pesos");
    }
  });
});

describe("fotos de equipos", () => {
  it("el catálogo solo nombra archivos que existen, en WebP", () => {
    const carpeta = "frontend/fotos-equipo/", nombres = [...readFileSync(carpeta + "catalogo.json", "utf8").matchAll(/"archivo": "([^"]+)"/g)].map(m => m[1]);
    expect(nombres.length).toBeGreaterThan(50);
    for (const nombre of nombres) { expect(nombre).toMatch(/^[a-z0-9-]+\.webp$/); expect(existsSync(carpeta + nombre), nombre).toBe(true); }
    expect(readdirSync(carpeta).filter(n => /\.(png|jpg)$/.test(n))).toEqual([]);
  });
});
