// Visor 3D: escena a partir de los escenarios de ejemplo. GEOMETRÍAS INVENTADAS.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { corteVertical, type MallaCorte } from "../../compartido/core/corte.ts";
import { copiarEscenario, leerEscenario, type Escenario } from "../../compartido/core/escenario.ts";
import { fuentesArreglo, fuentesInterferencia, reproducirArregloAB } from "../../compartido/core/escenario_motor.ts";
import { mapaVariasCajas } from "../../compartido/core/mapa_multi.ts";
import { esquinasCorte, prepararVisor } from "../../compartido/core/visor3d_escena.ts";

function ejemplo(nombre: string): Escenario {
  const l = leerEscenario(readFileSync(new URL(`../../escenarios/${nombre}.msound.json`, import.meta.url), "utf8"));
  if (!l.escenario) throw new Error(l.errores.join(" "));
  return l.escenario;
}

const iguales = (a: Float64Array, b: Float64Array) => {
  expect(a.length).toBe(b.length);
  a.forEach((x, i) => expect(Object.is(x, b[i]) || x === b[i]).toBe(true));
};

describe("visor 3D: caso 10–13 (retardos)", () => {
  const v = prepararVisor(ejemplo("10m-frente-a-13-43m"));

  it("muestra las dos cajas y los dos receptores, sin orientación ni mapa, y lo dice", () => {
    expect(v.A.cajas).toHaveLength(2);
    expect(v.A.cajas.every(c => c.orientacion === undefined)).toBe(true);
    expect(v.A.receptores).toHaveLength(2);
    expect(v.A.planta).toBeUndefined();
    expect(v.referencia).toBeUndefined();
    expect(v.avisos.join(" ")).toMatch(/zona de audiencia/);
    expect(v.A.avisos.join(" ")).toMatch(/orientación/);
  });

  it("B conserva las posiciones y trae sus retardos", () => {
    expect(v.B).toBeDefined();
    expect(v.B!.cajas.map(c => c.posicion)).toEqual(v.A.cajas.map(c => c.posicion));
    expect(v.B!.cajas.some(c => c.retardo > 0)).toBe(true);
  });
});

describe("visor 3D: P2 (dos cajas)", () => {
  const e = ejemplo("p2-dos-cajas");
  const v = prepararVisor(e);

  it("pinta la audiencia con mapaVariasCajas, igual que el motor, aunque falte rangoNivel", () => {
    expect(e.analisis.rangoNivel).toBeUndefined();
    const zona = e.audiencia[0];
    for (const cual of ["A", "B"] as const) {
      const m = mapaVariasCajas(fuentesInterferencia(e, cual), zona.malla, e.analisis.espectro!, e.analisis.modoSuma!, e.ambiente.velocidadSonido);
      const s = v[cual]!;
      iguales(s.planta!.niveles, m.niveles);
      expect(s.planta!.maximo).toBe(m.maximo);
    }
  });

  it("la referencia de color es el máximo común de A y B; las cajas traen su orientación", () => {
    expect(v.referencia).toBe(Math.max(v.A.planta!.maximo, v.B!.planta!.maximo));
    expect(v.A.cajas.every(c => c.orientacion !== undefined)).toBe(true);
    expect(v.avisos.join(" ")).toMatch(/corte/);
  });
});

describe("visor 3D: P3 (arreglo recta frente a J)", () => {
  const e = ejemplo("p3-recta-frente-a-j");
  const v = prepararVisor(e);

  it("ubica un elemento por ángulo más uno, colgados desde el punto del archivo", () => {
    const f = e.variantes.A.fuentes[0];
    if (f.tipo !== "arreglo") throw new Error("se esperaba un arreglo");
    expect(v.A.elementos).toHaveLength(f.configuracion.angulos.length + 1);
    expect(v.A.elementos[0].aristaSuperior).toEqual(f.configuracion.colgado);
    expect(v.A.elementos.map(el => el.centro)).toEqual(fuentesArreglo(e, "A").map(x => x.posicion));
  });

  it("el mapa coincide con el que usa la comparación A/B del motor", () => {
    const ab = reproducirArregloAB(e);
    expect(v.A.planta!.maximo).toBeCloseTo(ab.a.maximo, 9);
    expect(v.B!.planta!.maximo).toBeCloseTo(ab.b.maximo, 9);
    expect(v.A.planta!.minimo).toBeCloseTo(ab.a.minimo, 9);
    expect(v.referencia).toBe(Math.max(ab.a.maximo, ab.b.maximo));
  });

  it("con un corte guardado lo calcula con corteVertical y lo incluye en el encuadre", () => {
    const con = copiarEscenario(e);
    const corte: MallaCorte = { origen: { x: 0, y: 0 }, azimut: 0, uMin: 1, uMax: 20, zMin: 0, zMax: 10, paso: 1 };
    con.analisis.corte = corte;
    const w = prepararVisor(con);
    const r = corteVertical(fuentesArreglo(con, "B"), corte, e.analisis.espectro!, e.analisis.modoSuma!, e.ambiente.velocidadSonido);
    iguales(w.B!.corte!.niveles, r.niveles);
    expect(w.avisos.join(" ")).not.toMatch(/corte/);
    for (const p of esquinasCorte(corte)) {
      expect(p.z).toBeLessThanOrEqual(w.encuadre.max.z);
      expect(p.y).toBeLessThanOrEqual(w.encuadre.max.y);
    }
  });
});

describe("visor 3D: casos sin datos", () => {
  it("un corte con cajas puntuales no se inventa: queda un aviso", () => {
    const e = copiarEscenario(ejemplo("p2-dos-cajas"));
    e.analisis.corte = { origen: { x: 0, y: 0 }, azimut: 0, uMin: 1, uMax: 5, zMin: 0, zMax: 3, paso: 1 };
    const v = prepararVisor(e);
    expect(v.A.corte).toBeUndefined();
    expect(v.A.avisos.join(" ")).toMatch(/solo calcula cortes de arreglos/);
  });

  it("solo con variante A: no hay B y se avisa", () => {
    const e = copiarEscenario(ejemplo("p2-dos-cajas"));
    delete e.variantes.B;
    const v = prepararVisor(e);
    expect(v.B).toBeUndefined();
    expect(v.referencia).toBe(v.A.planta!.maximo);
    expect(v.avisos.join(" ")).toMatch(/solo tiene la variante A/);
  });

  it("preparar el visor no cambia el escenario", () => {
    const e = ejemplo("p3-recta-frente-a-j");
    const antes = JSON.stringify(e);
    prepararVisor(e);
    expect(JSON.stringify(e)).toBe(antes);
  });

  it("un escenario inválido se rechaza con el mensaje de la validación", () => {
    const e = copiarEscenario(ejemplo("p2-dos-cajas"));
    e.audiencia[0].malla = { ...e.audiencia[0].malla, paso: 0.001 };
    expect(() => prepararVisor(e)).toThrow(/Aumenta el paso/);
  });
});
