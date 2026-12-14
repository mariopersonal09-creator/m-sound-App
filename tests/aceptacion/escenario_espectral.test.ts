// Aceptación de la Etapa 5A (día 27): interferencias y arreglos reproducidos desde el archivo.
// GEOMETRÍAS Y ELEMENTOS SINTÉTICOS; el perfil de la última prueba es INVENTADO.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bandaTercio } from "../../compartido/core/bandas.ts";
import { escribirEscenario, leerEscenario, validarEscenario, type Escenario } from "../../compartido/core/escenario.ts";
import { fuentesArreglo, fuentesInterferencia, polarDesdeRecurso, reproducirArregloAB } from "../../compartido/core/escenario_motor.ts";
import { curvaEnPunto, frecuenciasLogaritmicas, sumaEnPunto } from "../../compartido/core/interferencia.ts";
import { gananciaPolar, polarGaussiana } from "../../compartido/core/polar.ts";

const abrir = (ruta: string): Escenario => {
  const l = leerEscenario(readFileSync(new URL(ruta, import.meta.url), "utf8"));
  expect(l.errores).toEqual([]);
  return l.escenario!;
};
const reabrir = (e: Escenario): Escenario => leerEscenario(escribirEscenario(e)).escenario!;
const g = (x: number) => (x * Math.PI) / 180;

describe("P2 desde el archivo: dos cajas", () => {
  const e = abrir("../../escenarios/p2-dos-cajas.msound.json");
  const receptor = e.receptores[0].posicion;

  it("A en fase: +6,02 dB coherente y +3,01 dB incoherente", () => {
    const fuentes = fuentesInterferencia(e, "A");
    expect(sumaEnPunto(fuentes, receptor, 1000, "coherente").respectoAMasFuerte.toFixed(2)).toBe("6.02");
    expect(sumaEnPunto(fuentes, receptor, 1000, "incoherente").respectoAMasFuerte.toFixed(2)).toBe("3.01");
  });

  it("B con 1 ms: el mínimo más profundo entre 400 y 600 Hz está en 500 Hz, también tras reabrir", () => {
    for (const esc of [e, reabrir(e)]) {
      const fs = frecuenciasLogaritmicas(400, 600, 2000);
      const curva = curvaEnPunto(fuentesInterferencia(esc, "B"), receptor, fs, "coherente");
      const i = curva.niveles.indexOf(Math.min(...curva.niveles));
      expect(Math.abs(fs[i] - 500)).toBeLessThan(0.2);
    }
  });
});

describe("P3 desde el archivo: columna recta frente a curva en J", () => {
  const e = abrir("../../escenarios/p3-recta-frente-a-j.msound.json");

  it("la polar sintética se rehace exacta desde sus parámetros", () => {
    const desdeArchivo = polarDesdeRecurso(e.recursos.polares[0]);
    const directa = polarGaussiana(1000, g(100), g(40));
    for (const az of [0, 0.3, 1, 2.5]) expect(gananciaPolar(desdeArchivo, az, 0.2)).toBe(gananciaPolar(directa, az, 0.2));
  });

  it("reproduce la comparación de la Etapa 4: P90−P10 de 11,9 dB frente a 6,1 dB, y la J con mayor mínimo", () => {
    const r = reproducirArregloAB(e);
    expect(r.a.dispersion).toBeCloseTo(11.89, 1);
    expect(r.b.dispersion).toBeCloseTo(6.08, 1);
    expect(r.b.minimo).toBeGreaterThan(r.a.minimo);
    expect(r.condiciones).toContain("Suma: Coherente (misma señal).");
    expect(r.procedencia.comparacion.supuestos.join(" ")).toMatch(/Excitación guardada en el escenario: ruido rosa/);
  });

  it("la banda se guarda con sus límites exactos y reabrir da las mismas cifras", () => {
    expect(e.analisis.espectro).toEqual({ tipo: "banda", banda: bandaTercio(3), excitacion: "rosa" });
    const a = reproducirArregloAB(e), b = reproducirArregloAB(reabrir(e));
    expect(b.a).toEqual(a.a);
    expect(b.b).toEqual(a.b);
  });

  it("8 elementos por variante, con la geometría guardada", () => {
    expect(fuentesArreglo(e, "A")).toHaveLength(8);
    expect(fuentesArreglo(e, "B")[7].orientacion.elevacion).toBeCloseTo(g(-2 - 25), 12);
  });
});

describe("arreglo con perfil comercial incluido en el archivo", () => {
  const curva = (fase: number) => ({ angulos_grados: [-90, 0, 90], ganancia_db: [-6, 0, -6], fase_grados: [fase, 0, fase] });
  const perfil = {
    formato: "msound-perfil-arreglo", version: 1, modelo: "PRUEBA-3", fabricante: "Inventado", fuente: "Datos inventados para pruebas",
    elemento: { altura_m: 0.3, retroceso_centro_acustico_m: 0.05, bisagra: "delantera" },
    angulos_permitidos_grados: [0, 2, 5],
    nivel_eje: { valor_db: 97, distancia_m: 1, escala: "calibrada", condicion: "Inventada" },
    latencia_s: 0.001,
    directividad: { referencia_fase: "Centro acústico", bandas: [{ frecuencia_hz: 1000, horizontal: curva(-30), vertical: curva(0) }] },
  };
  const base = (): Escenario => {
    const e = abrir("../../escenarios/p3-recta-frente-a-j.msound.json");
    e.recursos.perfiles = [{ id: "prueba", perfil: perfil as never }];
    for (const v of [e.variantes.A, e.variantes.B!]) {
      const f = v.fuentes[0] as Extract<Escenario["variantes"]["A"]["fuentes"][number], { tipo: "arreglo" }>;
      f.perfilId = "prueba";
      delete f.configuracion.altura; delete f.configuracion.retrocesoCentro;
      f.configuracion.angulos = [0, 2, 5].map(g);
      f.elementos = { directividad: { tipo: "perfil" }, retardos: [0, 0.0005, 0, 0] }; // 3 ángulos = 4 elementos
    }
    return e;
  };

  it("toma la geometría, el nivel, la escala y la latencia del perfil, y suma los retardos del archivo", () => {
    const e = base();
    expect(validarEscenario(e)).toEqual([]);
    const f = fuentesArreglo(e, "A");
    expect(f).toHaveLength(4);
    expect(f.map(x => x.retardo)).toEqual([0.001, 0.0015, 0.001, 0.001]);
    expect(f.every(x => x.nivelEje === 97 && x.escala === "calibrada")).toBe(true);
    // Centro del 1.er elemento con H = 0,30 m y retroceso 0,05 m del perfil, inclinado −6°:
    // z = 7 + (H/2)·(−cos e) − d·sen e
    const e0 = g(-6);
    expect(f[0].posicion.z).toBeCloseTo(7 - 0.15 * Math.cos(e0) - 0.05 * Math.sin(e0), 12);
  });

  it("no deja repetir en la configuración lo que viene del perfil, ni usar ángulos no permitidos", () => {
    const e = base();
    (e.variantes.A.fuentes[0] as { configuracion: { altura?: number } }).configuracion.altura = 0.35;
    expect(validarEscenario(e)).toContain("variantes.A.fuentes[0].configuracion: con perfilId, la altura, el retroceso y los ángulos permitidos salen del perfil: no los repitas aquí.");
    const e2 = base();
    (e2.variantes.B!.fuentes[0] as { configuracion: { angulos: number[] } }).configuracion.angulos = [g(3)];
    expect(validarEscenario(e2).join(" ")).toMatch(/3\.00° no es un ángulo permitido/);
  });
});
