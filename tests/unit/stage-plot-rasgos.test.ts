import { describe, expect, it } from "vitest";
import { labios as bordesLabios, claveDeRasgos, esculpir, marcoDeCabeza, modelarCabeza, rasgosDe } from "../../frontend/stage-plot-cabeza.ts";
import { montajeMusico, piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { aparienciaCompleta, elementoNuevo, formasLabios, formasOjos, leerPlano, narices, planoNuevo, siluetas, type Apariencia, type Tipo } from "../../frontend/stage-plot-modelo.ts";

const musico = (tipo: Tipo, apariencia: Apariencia = {}) => ({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura: 1.75, apariencia } });
const cabezaDe = (tipo: Tipo, apariencia: Apariencia = {}) => piezasLocales(musico(tipo, apariencia), true, true).find(p => p.cabeza)!.cabeza!;
const variantes: Apariencia[] = [...narices.map(nariz => ({ nariz })), ...formasLabios.map(labios => ({ labios })), ...formasOjos.map(ojos => ({ ojos }))];
const extremos: Apariencia[] = narices.flatMap(nariz => formasLabios.map((labios, i) => ({ nariz, labios, ojos: formasOjos[(i + narices.indexOf(nariz)) % formasOjos.length] })));

describe("rasgos del rostro", { timeout: 30_000 }, () => {
  it("un músico sin rasgos elegidos usa la cara base", () => {
    expect(aparienciaCompleta({})).toMatchObject({ nariz: "romana", labios: "medios", ojos: "almendrados" });
    const sin = cabezaDe("guitarra"), con = cabezaDe("guitarra", { nariz: "romana", labios: "medios", ojos: "almendrados" });
    expect(modelarCabeza(con, false).cara.v).toEqual(modelarCabeza(sin, false).cara.v);
    const r = rasgosDe(sin.apariencia, { ...sin.gesto, sonrie: false, concentrado: false, canta: false, viento: false, mirada: [0, 0] });
    expect(r.ojo).toMatchObject({ arriba: .0049, abajo: .0047, ancho: .0144 });
    expect(r.boca).toMatchObject({ ancho: .0258, superior: .0076, inferior: .0112 });
    expect(r.nariz).toEqual({ dorso: 1, punta: 1, ala: 1, alza: 0, sale: 0, giba: 0 });
  });

  it("los rasgos se guardan con el plano y un valor desconocido se rechaza", () => {
    const abrir = (apariencia: object) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [{ ...musico("voz"), musico: { visible: true, estatura: 1.75, apariencia } }] })).elementos[0].musico?.apariencia;
    for (const v of variantes) expect(abrir(v)).toEqual(v);
    for (const malo of [{ nariz: "x" }, { labios: "x" }, { ojos: 3 }]) expect(() => abrir(malo)).toThrow();
  });

  it("cada opción cambia la cara y ocupa su propio lugar en la memoria", () => {
    const base = cabezaDe("voz");
    for (const campo of [narices.slice(1).map(nariz => ({ nariz })), formasLabios.slice(1).map(labios => ({ labios })), formasOjos.slice(1).map(ojos => ({ ojos }))]) {
      const mallas = [base, ...campo.map(a => cabezaDe("voz", a))];
      expect(new Set(mallas.map(claveDeRasgos)).size).toBe(mallas.length);
      expect(new Set(mallas.map(c => JSON.stringify(modelarCabeza(c, false).cara.v))).size).toBe(mallas.length);
    }
  });

  it.each(siluetas)("la nariz de %s se distingue de frente y de perfil", silueta => {
    const medir = (nariz: typeof narices[number]) => {
      const c = cabezaDe("teclado", { silueta, nariz, cabello: "sin cabello" }), { cara } = modelarCabeza(c, true), base = rasgosDe(c.apariencia, c.gesto).zNariz;
      const frente = cara.v.filter(p => Math.abs(p[0]) < .001 && p[1] < -.05), y = (z: number) => frente.reduce((a, b) => Math.abs(b[2] - z) < Math.abs(a[2] - z) ? b : a)[1];
      const punta = cara.v.reduce((a, b) => b[1] < a[1] ? b : a);
      // Cuánto sobresale el dorso de la recta entre la raíz y el arranque de la punta (adelante es −y).
      const giba = (y(1.643) + y(1.613)) / 2 - y(1.628);
      return { ancho: 2 * Math.max(...cara.v.filter(p => p[1] < -.096 && Math.abs(p[2] - base - .0056) < .002 && Math.abs(p[0]) < .025).map(p => p[0])), punta: punta[2], sale: punta[1], giba };
    };
    const m = Object.fromEntries(narices.map(n => [n, medir(n)])) as Record<typeof narices[number], ReturnType<typeof medir>>;
    expect(m.fina.ancho).toBeLessThan(m.romana.ancho - .002);
    expect(m.ancha.ancho).toBeGreaterThan(m.romana.ancho + .003);
    expect(m["aguileña"].giba).toBeGreaterThan(m.romana.giba + .001);
    expect(m.respingada.giba).toBeLessThan(m.romana.giba - .0005);
    expect(m.respingada.punta).toBeGreaterThan(m.romana.punta + .0003);
    expect(m["aguileña"].punta).toBeLessThan(m.romana.punta - .0003);
    for (const n of Object.values(m)) { expect(n.sale).toBeGreaterThan(-.121); expect(n.sale).toBeLessThan(-.112); }
  });

  it.each(siluetas)("el puente de la nariz romana de %s es recto y liso", silueta => {
    const c = cabezaDe("teclado", { silueta }), f = esculpir(rasgosDe(c.apariencia, c.gesto), c.gesto);
    const frente = (x: number, z: number) => { let y = -.14; while (f(x, y, z) > 0) y += .00002; return y; };
    const zs = Array.from({ length: 11 }, (_, i) => 1.616 + i * .002), y = zs.map(z => frente(0, z)), n = zs.length - 1;
    zs.forEach((_, i) => expect(Math.abs(y[i] - (y[0] + (y[n] - y[0]) * i / n))).toBeLessThan(.0008));
    // Del dorso a la mejilla baja siempre: una bola pegada haría subir la piel otra vez.
    for (const z of [1.612, 1.620, 1.630]) for (let x = .001; x < .018; x += .001) expect(frente(x, z)).toBeGreaterThan(frente(x - .001, z) - .0002);
  });

  it("labios y ojos cambian en la dirección que dice su nombre", () => {
    const r = (a: Apariencia) => { const c = cabezaDe("guitarra", a); return rasgosDe(c.apariencia, c.gesto); };
    for (const silueta of siluetas) {
      const b = r({ silueta });
      expect(r({ silueta, labios: "finos" }).boca.inferior).toBeLessThan(b.boca.inferior * .8);
      expect(r({ silueta, labios: "gruesos" }).boca.superior).toBeGreaterThan(b.boca.superior * 1.25);
      expect(r({ silueta, ojos: "redondos" }).ojo.arriba).toBeGreaterThan(b.ojo.arriba * 1.1);
      expect(r({ silueta, ojos: "rasgados" }).ojo.arriba).toBeLessThan(b.ojo.arriba * .85);
      expect(r({ silueta, ojos: "caídos" }).ojo.inclina).toBeLessThan(-.002);
    }
  });

  it.each(siluetas.flatMap(silueta => narices.map(nariz => [silueta, nariz] as const)))("ninguna mezcla de %s con nariz %s rompe la boca abierta ni deja puntos sin medida", (silueta, nariz) => {
    for (const a of extremos.filter(e => e.nariz === nariz)) {
      const c = cabezaDe("voz", { ...a, silueta, expresion: "sonriente" }), { cara } = modelarCabeza(c, true), { boca, zBoca, zNariz } = rasgosDe(c.apariencia, c.gesto), n = cara.columnas;
      expect([...cara.v, ...cara.n].flat().every(Number.isFinite)).toBe(true);
      // El labio superior no alcanza la base de la nariz.
      for (let t = 0; t <= 1; t += .05) expect(bordesLabios(boca, zBoca, t * boca.ancho).techo).toBeLessThan(zNariz - .004);
      for (let i = 0; i < cara.v.length; i++) {
        const p = cara.v[i], q = cara.v[i % n === n - 1 ? i - n + 1 : i + 1];
        if (p[1] < -.08 && Math.abs(p[0]) < boca.ancho * .7 && Math.abs(p[2] - zBoca) < .012) expect(Math.abs(p[2] - q[2])).toBeLessThan(.0018);
      }
    }
  });

  it.each(["trompeta", "trombon", "saxofon"] as const)("cualquier forma de labios llega a la boquilla de %s", tipo => {
    for (const labios of formasLabios) for (const nariz of ["romana", "ancha", "aguileña"] as const) {
      const montaje = montajeMusico(musico(tipo, { labios, nariz }), true, true)!, rostro = montaje.cuerpo.find(p => p.cabeza)!, { llevar } = marcoDeCabeza(rostro);
      const { cara } = modelarCabeza(rostro.cabeza!, true);
      const labio = Math.min(...cara.v.filter(p => Math.abs(p[0]) < .006 && Math.abs(p[2] - 1.575) < .006).map(p => llevar(p)[1]));
      const boquilla = Math.max(...montaje.instrumento.flatMap(p => p.vertices.map(v => v[1])));
      expect(Math.abs(labio - boquilla)).toBeLessThan(.008);
    }
  });

  it("el modo clásico también muestra cada opción", () => {
    const dibujo = (a: Apariencia) => JSON.stringify(piezasLocales(musico("voz", a), true).map(p => p.vertices));
    expect(new Set(variantes.map(dibujo)).size).toBe(variantes.length - 2);
  });
});
