// Día 15: curva por frecuencia en un punto y nivel por bandas de tercio de octava.
import { describe, expect, it } from "vitest";
import { bandasTercioOctava, bandaTercio, frecuenciasDeBanda, promedioEnBanda } from "../../compartido/core/bandas.ts";
import {
  curvaEnPunto, frecuenciasLogaritmicas, nivelEnBanda, sumaEnPunto, type FuenteCoherente,
} from "../../compartido/core/interferencia.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const TRES = 10 * Math.log10(2);

function caja(nombre: string, x: number, extra: Partial<FuenteCoherente> = {}): FuenteCoherente {
  return {
    nombre, posicion: { x, y: 0, z: 0 }, orientacion: { azimut: 0, elevacion: 0 },
    polar: polarOmnidireccional(1000), nivelEje: 0, distanciaReferencia: 1, escala: "relativa",
    retardo: 0, fasePropia: 0, polaridadInvertida: false, ...extra,
  };
}
const receptor = { x: 0, y: 10, z: 0 };
const una = [caja("A", -1)];
const dos = [caja("A", -1), caja("B", 1)];

describe("frecuencias logarítmicas", () => {
  it("1 punto por octava de 100 a 800 Hz: 100, 200, 400, 800", () => {
    expect([...frecuenciasLogaritmicas(100, 800, 1)]).toEqual([100, 200, 400, 800]);
  });
  it("rechaza un rango invertido", () => {
    expect(() => frecuenciasLogaritmicas(800, 100, 1)).toThrow(ErrorDeEntrada);
  });
});

describe("curva en un punto", () => {
  it("coincide punto a punto con la suma a una frecuencia", () => {
    const conRetardo = [dos[0], { ...dos[1], retardo: 0.001 }];
    const fs = frecuenciasLogaritmicas(50, 5000, 12);
    const curva = curvaEnPunto(conRetardo, receptor, fs, "coherente");
    fs.forEach((f, i) => expect(curva.niveles[i]).toBe(sumaEnPunto(conRetardo, receptor, f, "coherente").nivel));
  });

  it("una sola caja en campo libre da una curva plana", () => {
    const curva = curvaEnPunto(una, receptor, frecuenciasLogaritmicas(20, 20000, 3), "coherente");
    for (const n of curva.niveles) expect(n).toBeCloseTo(curva.niveles[0], 12);
  });
});

describe("bandas de tercio de octava", () => {
  it("centros exactos en base 10, con 1000 Hz incluido", () => {
    const b = bandasTercioOctava(100, 1000);
    expect(b).toHaveLength(11);
    expect(b[10].centro).toBe(1000);
    expect(b[0].centro).toBeCloseTo(100, 10);
    expect(bandaTercio(1).centro).toBeCloseTo(1258.925, 3);
  });

  it("límites a ±1/6 de década: superior/inferior = 10^(1/10)", () => {
    const b = bandaTercio(0);
    expect(b.superior / b.inferior).toBeCloseTo(10 ** 0.1, 12);
    expect(Math.sqrt(b.inferior * b.superior)).toBeCloseTo(1000, 9);
  });

  it("los puntos de muestreo quedan dentro de la banda, en escala logarítmica", () => {
    const b = bandaTercio(0), fs = frecuenciasDeBanda(b, 4);
    for (const f of fs) expect(f > b.inferior && f < b.superior).toBe(true);
    expect(fs[1] / fs[0]).toBeCloseTo(fs[3] / fs[2], 12);
  });

  it("rosa pesa igual cada punto; blanca pesa más los agudos", () => {
    const b = bandaTercio(0);
    const sube = (f: number) => f; // valor creciente con f
    expect(promedioEnBanda(b, "blanca", 8, sube)).toBeGreaterThan(promedioEnBanda(b, "rosa", 8, sube));
    expect(promedioEnBanda(b, "rosa", 8, () => 2)).toBeCloseTo(2, 14);
  });
});

describe("nivel por banda", () => {
  it("una caja: el nivel de la banda es el de cualquier frecuencia (rosa y blanca)", () => {
    const f1000 = sumaEnPunto(una, receptor, 1000, "coherente").nivel;
    expect(nivelEnBanda(una, receptor, bandaTercio(0), "coherente", "rosa").nivel).toBeCloseTo(f1000, 12);
    expect(nivelEnBanda(una, receptor, bandaTercio(0), "coherente", "blanca").nivel).toBeCloseTo(f1000, 12);
  });

  it("peine denso (50 ms) en la banda de 4 kHz: la suma coherente se acerca a +3,01 dB", () => {
    const conRetardo = [dos[0], { ...dos[1], retardo: 0.05 }];
    const unaCaja = sumaEnPunto(una, receptor, 4000, "coherente").nivel;
    const banda = nivelEnBanda(conRetardo, receptor, bandaTercio(6), "coherente", "rosa");
    expect(Math.abs(banda.nivel - unaCaja - TRES)).toBeLessThan(0.3);
  });

  it("en fase (0 ms): la banda conserva los +6,02 dB", () => {
    const unaCaja = sumaEnPunto(una, receptor, 1000, "coherente").nivel;
    expect(nivelEnBanda(dos, receptor, bandaTercio(0), "coherente", "rosa").nivel - unaCaja)
      .toBeCloseTo(20 * Math.log10(2), 10);
  });

  it("incoherente: +3,01 dB en cualquier banda", () => {
    const unaCaja = sumaEnPunto(una, receptor, 1000, "coherente").nivel;
    expect(nivelEnBanda(dos, receptor, bandaTercio(-10), "incoherente", "rosa").nivel - unaCaja).toBeCloseTo(TRES, 10);
  });

  it("declara la excitación elegida y rechaza una desconocida", () => {
    const n = nivelEnBanda(dos, receptor, bandaTercio(0), "coherente", "rosa");
    expect(n.procedencia.supuestos.join(" ")).toMatch(/ruido rosa/);
    expect(() => nivelEnBanda(dos, receptor, bandaTercio(0), "coherente", "verde" as never)).toThrow(/Excitación/);
  });
});
