import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { camaraSobre, cruz, escalar, producto, restar, sumar, unidad, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { montajeMusico, piezasLocales, type Pieza } from "../../frontend/stage-plot-equipo.ts";
import { construirMalla } from "../../frontend/stage-plot-gl-malla.ts";
import { CELDAS, nivelPara, pixelEn, simplificar } from "../../frontend/stage-plot-gl-niveles.ts";
import { elementoNuevo, instrumentosOrquesta, planoNuevo, posturaDeMusico, tipos, type Apariencia, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

const con = (tipo: Tipo, estatura = 1.75, postura?: "pie" | "sentado"): Elemento =>
  ({ ...elementoNuevo(tipo, 5, 5), musico: { visible: true, estatura, ...(postura ? { postura } : {}) } });
const media = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length);
const aro = (p: Pieza, k: number) => p.vertices.slice(k * p.anilloSuave!, (k + 1) * p.anilloSuave!);

describe("manos: izquierda y derecha", () => {
  // Con la palma hacia abajo y los dedos al frente, el pulgar de la izquierda queda a la derecha.
  it.each((Object.keys(tipos) as Tipo[]).filter(t => posturaDeMusico(t)))("%s: cada mano es del lado de su brazo", tipo => {
    const piezas = piezasLocales({ ...con(tipo), x: 0, y: 0 }, true, true), palmas = piezas.filter(p => p.unionMuneca === "inicio" && p.anilloSuave);
    expect(palmas).toHaveLength(2);
    palmas.forEach((p, i) => {
      const dedos = piezas.slice(piezas.indexOf(p) + 1, piezas.indexOf(p) + 5), bases = dedos.map(d => media(aro(d, 0))), centro = media(aro(p, 3));
      const ancho = unidad(restar(aro(p, 3)[0], centro));
      let eje = unidad(cruz(ancho, restar(aro(p, 3)[2], centro)));
      if (producto(eje, restar(media(aro(p, 4)), centro)) < 0) eje = escalar(eje, -1);
      const izquierda = producto(cruz(cruz(eje, ancho), eje), restar(bases[0], bases[3])) > 0;
      expect(izquierda, i ? "mano derecha" : "mano izquierda").toBe(i === 0);
    });
  });
});

describe("baquetas", () => {
  it.each(["bateria", "bateriaCompacta", "bateriaMalla", "timbales", "pad"] as const)("%s: los brazos no se cruzan y la baqueta sale hacia el golpe", tipo => {
    const m = montajeMusico({ ...con(tipo), x: 0, y: 0 }, true, true)!;
    expect(m.puntas).toHaveLength(2);
    m.puntas!.forEach((punta, i) => {
      const lado = i ? -1 : 1, mano = m.manosCentro[i];
      expect(lado * mano[0], "cada mano de su lado").toBeGreaterThan(.08);
      // En la batería hay golpes más abiertos que el hombro; en timbales y pad la mano queda por fuera.
      if (tipo === "timbales" || tipo === "pad") expect(lado * (mano[0] - punta[0]), "la mano va por fuera del golpe").toBeGreaterThan(-.005);
      expect(Math.hypot(...restar(mano, punta))).toBeLessThan(.42);
    });
  });
});

describe("instrumentos de orquesta", () => {
  it.each(instrumentosOrquesta)("%s: apoya en el piso, toca con las dos manos y no se cruza, en todas las tallas", tipo => {
    for (const estatura of [1.2, 1.5, 1.75, 2.2]) for (const apariencia of [{}, { silueta: "mujer", prenda: "falda" }] as Apariencia[]) {
      const e = con(tipo, estatura); e.musico!.apariencia = apariencia;
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] }), [ficha] = informe.elementos;
      const piso = Math.min(...ficha.esquinas.map(v => v[2]));
      expect(piso, `${estatura}`).toBeGreaterThanOrEqual(-.005); expect(piso).toBeLessThan(.005);
      expect(informe.avisos).toEqual([]);
      expect(informe.internos, `${estatura}`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, `${estatura} ${c.que}`).toBeLessThan(.03);
    }
  });
  it.each(instrumentosOrquesta)("%s: solo, en su soporte, cabe en las medidas del catálogo y toca el piso", tipo => {
    const e = { ...elementoNuevo(tipo, 0, 0) }, { min, max } = limitesPiezas(piezasLocales(e, true, true));
    expect(min[2]).toBeGreaterThanOrEqual(-.001); expect(min[2]).toBeLessThan(.005);
    expect(max[0] - min[0]).toBeLessThan(e.ancho * 1.1); expect(max[1] - min[1]).toBeLessThan(e.fondo * 1.1);
    expect(max[2]).toBeLessThan(e.alto * 1.1); expect(max[2]).toBeGreaterThan(e.alto * .9);
  });
});

describe("equipo a la altura de quien lo toca", () => {
  it.each(["teclado", "congas", "congasTres", "percusion", "bongo"] as const)("%s sentado: las manos quedan entre la cadera y el pecho", tipo => {
    for (const estatura of [1.3, 1.75, 2.0]) {
      const m = montajeMusico({ ...con(tipo, estatura, "sentado"), x: 0, y: 0 }, true, true)!, s = estatura / 1.75;
      for (const mano of m.manosCentro) { expect(mano[2] / s).toBeLessThan(1.02); expect(mano[2] / s).toBeGreaterThan(.55); }
    }
  });
  it("bajar el equipo no cambia el plano guardado", () => {
    const e = con("teclado", 1.75, "sentado"), antes = JSON.stringify(e);
    piezasLocales(e, true, true);
    expect(JSON.stringify(e)).toBe(antes);
  });
});

describe("niveles de detalle", () => {
  const malla = construirMalla(piezasLocales({ ...con("violin"), x: 0, y: 0 }, true, true), 90);
  it("cada nivel pesa menos que el anterior y conserva la figura", () => {
    let previo = malla.indices.length;
    for (const celda of CELDAS.slice(1)) {
      const { indices, grupos } = simplificar(malla, celda);
      expect(indices.length).toBeLessThan(previo * .85);
      expect(grupos.reduce((n, g) => n + g.cuenta, 0)).toBe(indices.length);
      expect(indices.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(malla.posicion.length / 3);
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const i of indices) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], malla.posicion[i * 3 + k]); max[k] = Math.max(max[k], malla.posicion[i * 3 + k]); }
      for (let k = 0; k < 3; k++) { expect(min[k] - malla.min[k]).toBeLessThan(celda * 1.5); expect(malla.max[k] - max[k]).toBeLessThan(celda * 1.5); }
      previo = indices.length;
    }
  });
  it("de cerca usa la malla completa; de lejos, la más liviana cuya celda cabe en un píxel", () => {
    expect(nivelPara(.001)).toBe(0); expect(nivelPara(.006)).toBe(1); expect(nivelPara(1)).toBe(CELDAS.length - 1);
    for (const m of [.002, .007, .015, .05]) expect(CELDAS[nivelPara(m)]).toBeLessThanOrEqual(m);
  });
  it("no dibuja lo que queda fuera de la imagen", () => {
    const cubo = (x: number): Vector[] => [0, 1].flatMap(a => [0, 1].flatMap(b => [0, 1].map((c): Vector => [x + a, b, c])));
    const { lente } = camaraSobre(cubo(0), { modo: "perspectiva", azimut: 0, elevacion: .2, zoom: 1 }, 800, 600);
    expect(pixelEn(lente!, cubo(0), 800, 600)).toBeGreaterThan(0);
    expect(pixelEn(lente!, cubo(60), 800, 600)).toBeUndefined();
  });
});

describe("poses corregidas con las guías de forma", () => {
  const juntas = (tipo: Tipo, estatura = 1.75) => piezasLocales({ ...con(tipo, estatura), x: 0, y: 0 }, true, true).find(p => p.figura)!.figura!.juntas;
  it("la mano del arco del violinista queda por debajo del hombro", () => {
    for (const estatura of [1.5, 1.75, 1.95]) { const j = juntas("violin", estatura); expect((j.hombros[1][2] - j.muñecas[1][2]) / j.s).toBeGreaterThan(.06); }
  });
});
