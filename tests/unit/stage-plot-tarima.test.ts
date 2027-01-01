import { describe, expect, it } from "vitest";
import { redimensionar } from "../../frontend/stage-plot-movimiento.ts";
import { sobreTarimas } from "../../frontend/stage-plot-3d.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { construirEscenario } from "../../frontend/stage-plot-gl.ts";
import { detrasDeTarima } from "../../frontend/stage-plot-espacio.ts";
import { aforoEstimado, cabeEnPlano, elementoNuevo, enEscenario, leerPlano, limitesEncuadre, limitesPlano, pisoEn, planoNuevo, recortarPlano, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { longitudCota } from "../../frontend/stage-plot-cotas.ts";
import { cotasDeMontaje } from "../../frontend/stage-plot-guia.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";
import { atajosPasarela, avanceDelCentro, bordeTarima, cuerpoTarima, formasPasarela, formasTarima, piezasDeAtajo, poligonosTarima, type Pasarela, type Tarima } from "../../frontend/stage-plot-tarima.ts";

const plano = (cambios: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 10, fondo: 8, alturaEscenario: 1, ...cambios });
const area = (p: readonly (readonly [number, number])[]) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + (x * v - u * y) / 2; }, 0);
/** Área encerrada por el borde: solo sale bien si el borde está completo, sin tramos interiores ni repetidos. */
const areaDelBorde = (t: Tarima) => bordeTarima(t).reduce((s, { a, b }) => s + (a[0] * b[1] - b[0] * a[1]) / 2, 0);

describe("forma de la tarima", () => {
  it("sin forma ni pasarelas el borde son los cuatro lados de siempre y solo el primero mira al público", () => {
    const borde = bordeTarima(plano());
    expect(borde.map(({ a, b }) => [a, b])).toEqual([[[0, 0], [10, 0]], [[10, 0], [10, 8]], [[10, 8], [0, 8]], [[0, 8], [0, 0]]]);
    expect(borde.map(l => l.frente)).toEqual([true, false, false, false]);
  });
  it("cada forma cabe en su ancho y fondo, gira igual y tiene el área esperada", () => {
    const esperada = { rectangular: 80, redondeada: 80 - (4 - Math.PI) * 4, ovalada: Math.PI * 20, rombo: 40, octagonal: 80 - 2 * (8 * (1 - Math.SQRT1_2)) ** 2 };
    for (const forma of formasTarima) {
      const cuerpo = cuerpoTarima(plano(forma === "rectangular" ? {} : { forma }));
      for (const [x, y] of cuerpo) expect(x >= -1e-9 && x <= 10 + 1e-9 && y >= -1e-9 && y <= 8 + 1e-9).toBe(true);
      expect(Math.abs(area(cuerpo) / esperada[forma] - 1)).toBeLessThan(.004);
    }
  });
  it("el hueco que deja la forma es piso del recinto", () => {
    for (const forma of ["redondeada", "ovalada", "rombo", "octagonal"] as const) {
      const p = plano({ forma });
      expect(enEscenario(p, 5, 4)).toBe(true);
      expect(enEscenario(p, .1, .1)).toBe(false);
      expect(pisoEn(p, .1, .1)).toBe(-1);
      expect(cabeEnPlano(p, .1, .1)).toBe(true);
    }
  });
  it("al cambiar la forma lo que queda afuera baja al piso, y al volver sube", () => {
    const p = plano(), e = elementoNuevo("monitor", .6, .6);
    p.elementos.push(e);
    redimensionar(p, () => { p.forma = "rombo"; });
    expect(e.z).toBe(-1);
    redimensionar(p, () => { delete p.forma; });
    expect(e.z).toBe(0);
  });
});

describe("pasarelas", () => {
  const recta: Pasarela = { forma: "recta", x: 5, ancho: 2, largo: 6 };
  it("el borde de cada pieza empalma con cada forma, sin tramos interiores ni huecos", () => {
    for (const forma of formasTarima) for (const pieza of formasPasarela) for (const [x, ancho] of [[5, 2], [5, 10], [1, 2], [5, 14]] as const) {
      const t: Tarima = { ancho: 10, fondo: 8, ...(forma === "rectangular" ? {} : { forma }), pasarelas: [{ forma: pieza, x, ancho, largo: 3 }] };
      // Área real de la unión, por muestreo: 0,1 m basta para notar un tramo de más o de menos.
      const paso = .1, piezas = poligonosTarima(t);
      const dentro = (u: number, v: number) => piezas.some(p => p.every((a, i) => { const b = p[(i + 1) % p.length]; return (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]) >= 0; }));
      let suma = 0;
      for (let u = -4 + paso / 2; u < 14; u += paso) for (let v = -4 + paso / 2; v < 8; v += paso) if (dentro(u, v)) suma += paso * paso;
      expect(Math.abs(areaDelBorde(t) - suma), `${forma} + ${pieza} de ${ancho} m en ${x}`).toBeLessThan(.6);
    }
  });
  it("sobre la pasarela el piso es el de la tarima; a su lado, el del recinto", () => {
    const p = plano({ pasarelas: [recta] });
    expect([pisoEn(p, 5, -5.9), pisoEn(p, 3.9, -3), pisoEn(p, 5, 0)]).toEqual([0, -1, 0]);
    expect(cabeEnPlano(p, 5, -6.1)).toBe(false);
  });
  it("entra en los límites y en el encuadre, también si se abre más que la tarima", () => {
    const p = plano({ pasarelas: [recta, { forma: "recta", x: 5, ancho: 14, largo: 2, desde: 6 }] });
    expect(limitesPlano(p)).toEqual({ x0: -2, x1: 12, y0: -8, y1: 8 });
    expect(limitesEncuadre(p)).toEqual({ x0: -2, x1: 12, y0: -8, y1: 8 });
    expect(avanceDelCentro(p)).toBe(-8);
  });
  it("no se cuenta público encima de la pasarela", () => {
    const p = plano({ publico: 10, tipoPublico: "dePie" });
    expect(aforoEstimado(p)).toBe(200);
    expect(aforoEstimado({ ...p, pasarelas: [recta] })).toBe(200 - 24);
  });
  it("el 3D cierra las paredes y la normal del tablero mira hacia arriba", () => {
    const p = plano({ forma: "ovalada", pasarelas: piezasDeAtajo("pasarelaRedonda", { ancho: 10 }) });
    const malla = construirEscenario({ plano: p, cables: [], paneles: [], colores: { losa: "#444444", piso: "#222222", frente: "#3399ff" } });
    expect(malla.min[1]).toBeCloseTo(-9.5, 1);
    expect(malla.max[2]).toBeCloseTo(0, 6);
    expect(malla.min[2]).toBeCloseTo(-1, 6);
    expect([...malla.posicion].every(Number.isFinite)).toBe(true);
  });
  it("un cable que cruza baja al recinto y vuelve a subir", () => {
    const p = plano({ pasarelas: [recta] });
    const ruta = sobreTarimas([[5, 4, 0], [5, -5, 0]], [], p);
    expect(ruta.every(([, , z]) => z === 0)).toBe(true);
    const cruza = sobreTarimas([[2, -3, 0], [8, -3, 0]], [], p);
    expect(cruza.some(([x, , z]) => z === 0 && x >= 4 - 1e-6 && x <= 6 + 1e-6)).toBe(true);
    expect([cruza[0][2], cruza.at(-1)![2]]).toEqual([-1, -1]);
  });
  it("lo que está delante, junto a la pasarela, no se dibuja detrás de la tarima", () => {
    const p = plano({ pasarelas: [recta] }), camara = { posicion: [5, -20, 6] as [number, number, number], haciaCamara: undefined };
    expect(detrasDeTarima(p, camara as never, [1, -4], [2, -3])).toBe(false);
    expect(detrasDeTarima(p, camara as never, [1, 9], [2, 10])).toBe(true);
  });
});

describe("avisos del borde con forma propia", () => {
  const avisos = (p: Plano, x: number, y: number) => {
    const e = { ...elementoNuevo("monitor", x, y) };
    e.z = pisoEn(p, x, y);
    return analizarPlano({ ...p, elementos: [e] }, false).avisos.filter(a => a.exceso !== undefined || a.choque !== undefined);
  };
  it("no avisa sobre la pasarela, sí cuando sobresale o se mete en la tarima", () => {
    const p = plano({ pasarelas: [{ forma: "recta", x: 5, ancho: 2, largo: 6 }] });
    expect(avisos(p, 5, -3)).toEqual([]);
    expect(avisos(p, 5.9, -3)[0]?.exceso).toBeGreaterThan(.1);
    expect(avisos(p, 6.1, -3)[0]?.choque).toBeGreaterThan(.1);
    expect(avisos(plano({ forma: "rombo" }), 5, 4)).toEqual([]);
  });
});

describe("guía técnica", () => {
  it("acota el largo, el ancho y la separación de cada pieza", () => {
    const largos = cotasDeMontaje(plano({ pasarelas: piezasDeAtajo("pasarelaRedonda", { ancho: 10 }) })).map(longitudCota);
    expect(largos).toEqual([10, 8, 6, 2, 4, 4, 5.5]);
  });
  it("al angostar la tarima el centro de la pieza se corre con ella y el plano se puede volver a abrir", () => {
    const p = plano({ pasarelas: [{ forma: "recta", x: 9, ancho: 2, largo: 3 }] });
    redimensionar(p, () => { p.ancho = 6; });
    expect(p.pasarelas![0].x).toBe(6);
    expect(leerPlano(JSON.stringify(p)).pasarelas).toEqual(p.pasarelas);
  });
});

describe("guardar y abrir", () => {
  const ida = (p: Plano) => leerPlano(JSON.stringify(p));
  it("los planos de antes siguen iguales y no ganan campos", () => {
    const leido = ida(plano());
    expect("forma" in leido || "pasarelas" in leido).toBe(false);
  });
  it("conserva forma y pasarelas, y lo que está sobre ellas", () => {
    for (const atajo of atajosPasarela) {
      const p = plano({ forma: "octagonal", pasarelas: piezasDeAtajo(atajo, { ancho: 10 }) });
      const r = poligonosTarima(p)[1];
      p.elementos.push(elementoNuevo("voz", r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length));
      const leido = ida(p);
      expect(leido.forma).toBe("octagonal");
      expect(leido.pasarelas).toEqual(p.pasarelas);
      expect(leido.elementos[0].z).toBe(0);
    }
  });
  it("rechaza formas y medidas que no existen", () => {
    expect(() => ida(plano({ forma: "estrella" as never }))).toThrow("forma de la tarima");
    expect(() => ida(plano({ pasarelas: [{ forma: "recta", x: 5, ancho: 2, largo: 900 }] }))).toThrow("Pasarela 1");
    expect(() => ida(plano({ pasarelas: [{ forma: "rara" as never, x: 5, ancho: 2, largo: 9 }] }))).toThrow("forma desconocida");
  });
  it("el área de impresión recorta la forma y deja afuera las pasarelas", () => {
    const p = plano({ forma: "rombo", pasarelas: [{ forma: "recta", x: 5, ancho: 2, largo: 3 }] });
    const entero = recortarPlano({ ...p, areaImpresion: { x: 0, y: 0, ancho: 10, fondo: 8 } });
    expect([entero.forma, entero.pasarelas]).toEqual(["rombo", undefined]);
    const medio = recortarPlano({ ...p, areaImpresion: { x: 5, y: 0, ancho: 5, fondo: 8 } });
    expect(area(cuerpoTarima(medio))).toBeCloseTo(20, 6);
    expect([enEscenario(medio, .1, 4), enEscenario(medio, 4.9, .1)]).toEqual([true, false]);
  });
  it("la comparación de versiones nombra el cambio", () => {
    const cambios = compararPlanos(plano(), plano({ forma: "ovalada", pasarelas: [{ forma: "recta", x: 5, ancho: 2, largo: 6 }] }));
    expect(cambios.join(" ")).toContain("Forma de la tarima: rectangular → ovalada");
    expect(cambios.join(" ")).toContain("recta de 2 × 6 m");
  });
});
