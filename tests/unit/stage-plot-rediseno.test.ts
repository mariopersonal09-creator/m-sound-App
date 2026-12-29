import { describe, expect, it } from "vitest";
import { elementoNuevo, disenosMusico, barbas, gorros, musicoVisible, planoNuevo, siluetas, type Apariencia, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { conjuntos, crearConjunto, escenarios, planoDeEscenario } from "../../frontend/stage-plot-conjuntos.ts";
import { repartirPersonas } from "../../frontend/stage-plot-reparto.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { ACABADO, construirMalla } from "../../frontend/stage-plot-gl-malla.ts";
import { marcoDeCabeza, modelarCabeza, rasgosDe, tallaDeCabeza, zonaDeBarba } from "../../frontend/stage-plot-cabeza.ts";
import { tocadoDe } from "../../frontend/stage-plot-tocado.ts";
import { calzadoDe } from "../../frontend/stage-plot-zapato.ts";
import type { Pieza } from "../../frontend/stage-plot-equipo.ts";

const luminancia = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const con = (tipo: Tipo, apariencia: Apariencia = {}, visible = true) =>
  piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible, estatura: 1.75, apariencia } }, true, true);
const instrumento = (tipo: Tipo, x = 0, y = 0): Elemento => ({ ...elementoNuevo(tipo, x, y), musico: { visible: true } });
const clave = (e: Elemento) => JSON.stringify(e.musico?.apariencia);

describe("ropa clara y personas distintas", () => {
  it("ningún diseño ni músico de escenario va de negro", () => {
    const vestidos = [...disenosMusico.map(d => d.apariencia), ...escenarios.flatMap(s => planoDeEscenario(s).elementos).filter(e => musicoVisible(e)).map(e => e.musico!.apariencia!)];
    expect(vestidos.length).toBeGreaterThan(30);
    for (const a of vestidos) {
      expect(luminancia(a.camisa!), `camisa ${a.camisa}`).toBeGreaterThan(.13);
      if (a.prenda !== "vestido") expect(luminancia(a.pantalon!), `pantalón ${a.pantalon}`).toBeGreaterThan(.13);
    }
  });
  it("en un mismo escenario no se repite la persona ni la camisa del vecino", () => {
    for (const s of escenarios) {
      const m = planoDeEscenario(s).elementos.filter(e => musicoVisible(e));
      expect(new Set(m.map(clave)).size, s.id).toBe(m.length);
      for (const a of m) for (const b of m) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 1.5)
        expect(a.musico!.apariencia!.camisa, `${s.id}: ${a.etiqueta} y ${b.etiqueta}`).not.toBe(b.musico!.apariencia!.camisa);
    }
  });
  it("cada músico agregado recibe una persona distinta y los que ya estaban no cambian", () => {
    const presentes: Elemento[] = [instrumento("bajo", 1, 1)];
    for (const [i, tipo] of (["guitarra", "guitarra", "teclado", "bateria", "congas", "trompeta", "trombon", "acordeon", "guacharaca", "voz", "voz", "bongo"] as Tipo[]).entries()) {
      const nuevo = instrumento(tipo, 1 + i * .8, 2);
      repartirPersonas(presentes, [nuevo]);
      presentes.push(nuevo);
    }
    expect(presentes[0].musico).toEqual({ visible: true });
    expect(new Set(presentes.slice(1).map(clave)).size).toBe(12);
  });
  it("respeta la apariencia elegida y solo cambia repetidos cuando se le pide", () => {
    const elegido = instrumento("bajo"); elegido.musico!.apariencia = { camisa: "#c0483f" };
    const copia = { ...instrumento("bajo", 1), musico: { visible: true, apariencia: { camisa: "#c0483f" } } };
    repartirPersonas([elegido], [copia]);
    expect(copia.musico.apariencia).toEqual({ camisa: "#c0483f" });
    repartirPersonas([elegido], [copia], true);
    expect(copia.musico.apariencia).not.toEqual({ camisa: "#c0483f" });
    const sinFigura = elementoNuevo("guitarra", 0, 0); repartirPersonas([], [sinFigura, elementoNuevo("monitor", 0, 0)]);
    expect(sinFigura.musico).toBeUndefined();
  });
  it("agregar dos veces el mismo grupo no crea gemelos", () => {
    const plano = planoNuevo();
    for (let i = 0; i < 2; i++) {
      const nuevos = crearConjunto(conjuntos.find(c => c.id === "cantante")!, plano, 2 + i * 2, 2);
      repartirPersonas(plano.elementos, nuevos, true);
      plano.elementos.push(...nuevos);
    }
    const voces = plano.elementos.filter(e => musicoVisible(e));
    expect(voces).toHaveLength(2);
    expect(clave(voces[0])).not.toBe(clave(voces[1]));
  });
});

describe("medidas del diseño", { timeout: 30_000 }, () => {
  it.each(siluetas)("%s: la figura mide entre 7,5 y 7,6 cabezas", silueta => {
    const rostro = con("teclado", { silueta, cabello: "sin cabello" }).find(p => p.cabeza)!, m = marcoDeCabeza(rostro, tallaDeCabeza(rostro)), { cara } = modelarCabeza(rostro.cabeza!, true);
    const medio = Array.from({ length: cara.filas }, (_, i) => cara.v[i * cara.columnas + cara.columnas / 2]);
    const menton = Math.min(...medio.filter(v => v[1] < -.070).map(v => v[2])), coronilla = Math.max(...cara.v.map(v => v[2]));
    const a = m.llevar([0, -.02, coronilla]), b = m.llevar([0, -.02, menton]), cabezas = 1.75 / Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    expect(cabezas).toBeGreaterThan(7.5);
    expect(cabezas).toBeLessThan(7.61);
  });
  const calibre = (p: Pieza) => {
    const n = p.anilloSuave ?? p.ladosCilindro!, aros = p.vertices.length / n;
    return Array.from({ length: aros }, (_, j) => { const a = p.vertices.slice(j * n, (j + 1) * n), c = [0, 1, 2].map(k => a.reduce((s, v) => s + v[k], 0) / n); return 2 * Math.max(...a.map(v => Math.hypot(...v.map((x, k) => x - c[k])))); });
  };
  it("las piezas finas tienen el grosor que se lee desde lejos", () => {
    for (const tipo of ["timbales", "bateria"] as Tipo[]) for (const palo of con(tipo).filter(p => p.color === "#ceb18b" && p.anilloSuave))
      expect(Math.max(...calibre(palo))).toBeCloseTo(.021, 3);
    expect(Math.max(...calibre(con("trompeta").find(p => p.tudel)!))).toBeCloseTo(.018, 3);
  });
  it("cada material conserva su brillo: el metal es lo que más refleja", () => {
    const rangos: Partial<Record<number, [number, number]>> = { [ACABADO.metal]: [.15, .55], [ACABADO.laca]: [.20, .55], [ACABADO.pelo]: [.60, .70], [ACABADO.piel]: [.50, .75], [ACABADO.tela]: [.80, .95] };
    for (const [tipo, apariencia] of [["trompeta", { cabello: "rizado" }], ["guitarra", { cabello: "rapado" }], ["acordeon", { cabello: "trenzas" }], ["congas", { cabello: "largo" }]] as [Tipo, Apariencia][]) {
      const m = construirMalla(con(tipo, apariencia), 60).material;
      const vistos = new Set<number>();
      for (let i = 0; i < m.length; i += 4) vistos.add(Math.round(m[i + 2] / 16) * 1000 + m[i]);
      for (const v of vistos) {
        const rango = rangos[Math.floor(v / 1000)];
        if (!rango) continue;
        expect(v % 1000 / 255, `${tipo}: acabado ${Math.floor(v / 1000)}`).toBeGreaterThan(rango[0] - .01);
        expect(v % 1000 / 255, `${tipo}: acabado ${Math.floor(v / 1000)}`).toBeLessThan(rango[1] + .01);
      }
    }
  });
});

describe("sombreros, zapatos y barba", () => {
  it("los tocados tienen mallas sanas y dejan ver las cejas", () => {
    for (const silueta of siluetas) for (const gorro of gorros) {
      const cabeza = con("teclado", { silueta, gorro, gafas: true }).find(p => p.cabeza)!.cabeza!, puestos = tocadoDe(cabeza, true);
      expect(puestos.length).toBeGreaterThan(gorro === "ninguno" ? 0 : 1);
      for (const t of puestos) {
        expect(t.v.flat().every(Number.isFinite)).toBe(true);
        expect(t.n.every(n => Math.abs(Math.hypot(...n) - 1) < 1e-3)).toBe(true);
        expect(Math.max(...t.indices)).toBeLessThan(t.v.length);
      }
      // Sobre los ojos (z 1,636) queda libre la frente: nada del sombrero baja de la ceja, salvo las gafas.
      const sombrero = puestos.filter(t => t.acabado === "tela" || t.acabado === "paja").flatMap(t => t.v).filter(v => v[1] < -.06 && Math.abs(v[0]) < .04);
      if (gorro !== "ninguno") expect(Math.min(...sombrero.map(v => v[2]))).toBeGreaterThan(1.656);
    }
  });
  it("la ropa decide el calzado", () => {
    expect(calzadoDe("chaleco", "#5b3a24", false)).toBe("cordones");
    expect(calzadoDe("guayabera", "#9a6a3a", false)).toBe("mocasin");
    expect(calzadoDe("camiseta", "#e6e3dc", false)).toBe("tenis");
    expect(calzadoDe("elegante", "#c9a34a", true)).toBe("bailarina");
  });
  it("la barba no tapa los labios, no sube a la nariz y no le sale a la mujer", () => {
    const gesto = { canta: false, sonrie: false, concentrado: false, viento: false, mirada: [0, 0] as [number, number] };
    const zona = (silueta: "hombre" | "mujer", barba: Apariencia["barba"]) => {
      const { apariencia } = con("teclado", { silueta, barba }).find(p => p.cabeza)!.cabeza!, r = rasgosDe(apariencia, gesto);
      return (x: number, z: number, y = -.09) => zonaDeBarba(barba, r, x, y, z);
    };
    for (const barba of barbas.slice(1)) {
      const h = zona("hombre", barba), m = zona("mujer", barba);
      expect(h(0, 1.575), `${barba}: labios`).toBeLessThan(.05);
      expect(h(0, 1.62), `${barba}: nariz`).toBe(0);
      expect(Math.max(...Array.from({ length: 60 }, (_, i) => h(.012, 1.50 + i * .002)))).toBeGreaterThan(.8);
      expect(Math.max(...Array.from({ length: 60 }, (_, i) => m(.012, 1.50 + i * .002)))).toBe(0);
    }
  });
});

describe("camisa e instrumento", () => {
  it.each([["violonchelo", ["#8b8f96", "#6fa283"]], ["guitarraClasica", ["#8b8f96", "#6fa283", "#cbc5ba", "#e0a526"]], ["viola", ["#c0483f"]]] as [Tipo, string[]][])(
    "%s: el reparto no da una camisa que se confunda con la madera", (tipo, confunden) => {
      const presentes: Elemento[] = [];
      for (let i = 0; i < 4; i++) { const e = instrumento(tipo, i * 1.5, 1); repartirPersonas(presentes, [e]); presentes.push(e); }
      for (const e of presentes) expect(confunden).not.toContain(e.musico!.apariencia!.camisa);
      expect(new Set(presentes.map(clave)).size).toBe(4);
    });
});
