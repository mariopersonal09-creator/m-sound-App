// Día 14: suma coherente e incoherente de dos cajas en un punto.
import { describe, expect, it } from "vitest";
import { exponencial, fase, magnitud, multiplicar, sumar } from "../../compartido/core/complejo.ts";
import { diferenciaDeFase, envolver } from "../../compartido/core/fase.ts";
import {
  contribuciones, nulosIdeales, presionDe, sumaEnPunto, type FuenteCoherente,
} from "../../compartido/core/interferencia.ts";
import { polarGaussiana, polarOmnidireccional } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const SEIS = 20 * Math.log10(2); // 6,0206 dB
const TRES = 10 * Math.log10(2); // 3,0103 dB

function caja(nombre: string, x: number, y: number, extra: Partial<FuenteCoherente> = {}): FuenteCoherente {
  return {
    nombre, posicion: { x, y, z: 0 }, orientacion: { azimut: 0, elevacion: 0 },
    polar: polarOmnidireccional(1000), nivelEje: 0, distanciaReferencia: 1, escala: "relativa",
    retardo: 0, fasePropia: 0, polaridadInvertida: false, ...extra,
  };
}
const receptor = { x: 0, y: 10, z: 0 };

describe("números complejos", () => {
  it("e^{jπ/2} = j, |3+4j| = 5 y (1+j)(1−j) = 2", () => {
    const j = exponencial(Math.PI / 2);
    expect(j.re).toBeCloseTo(0, 15);
    expect(j.im).toBeCloseTo(1, 15);
    expect(magnitud({ re: 3, im: 4 })).toBe(5);
    expect(multiplicar({ re: 1, im: 1 }, { re: 1, im: -1 })).toEqual({ re: 2, im: 0 });
    expect(sumar({ re: 1, im: 2 }, { re: 3, im: -2 })).toEqual({ re: 4, im: 0 });
  });
});

describe("una caja", () => {
  it("nivel = L_eje − 20·log₁₀(r/r₀): a 10 m, −20 dB", () => {
    const s = sumaEnPunto([caja("A", 0, 0)], receptor, 1000, "coherente");
    expect(s.nivel).toBeCloseTo(-20, 12);
    expect(s.porCaja[0].llegada).toBeCloseTo(10 / 343, 15);
  });

  it("la fase baja con la frecuencia: −2π·f·r/c (exponente negativo)", () => {
    const [k] = contribuciones([caja("A", 0, 0)], receptor);
    const f = 37;
    expect(fase(presionDe(k, f))).toBeCloseTo(envolver(-2 * Math.PI * f * 10 / 343), 12);
  });

  it("aplica la polar: a 45° de una gaussiana de 90° hay −6,02 dB más", () => {
    const polar = polarGaussiana(1000, Math.PI / 2, Math.PI / 2);
    const enEje = sumaEnPunto([caja("A", 0, 0, { polar })], { x: 0, y: 10, z: 0 }, 1000, "coherente");
    const a45 = sumaEnPunto([caja("A", 0, 0, { polar })], { x: 10 * Math.SQRT1_2, y: 10 * Math.SQRT1_2, z: 0 }, 1000, "coherente");
    expect(enEje.nivel - a45.nivel).toBeCloseTo(SEIS, 9);
  });
});

describe("casos del briefing (P2)", () => {
  const dos = [caja("A", -1, 0), caja("B", 1, 0)]; // equidistantes del receptor en x = 0

  it("dos contribuciones iguales en fase: +6,02 dB respecto a una", () => {
    const una = sumaEnPunto([dos[0]], receptor, 1000, "coherente").nivel;
    const s = sumaEnPunto(dos, receptor, 1000, "coherente");
    expect(s.nivel - una).toBeCloseTo(SEIS, 10);
    expect(s.respectoAMasFuerte).toBeCloseTo(SEIS, 10);
  });

  it("dos contribuciones independientes: +3,01 dB, a cualquier frecuencia", () => {
    for (const f of [50, 500, 1234.5]) {
      expect(sumaEnPunto(dos, receptor, f, "incoherente").respectoAMasFuerte).toBeCloseTo(TRES, 10);
    }
  });

  it("1 ms de diferencia, igual amplitud e igual fase: primer nulo en 500 Hz", () => {
    const conRetardo = [dos[0], { ...dos[1], retardo: 0.001 }];
    expect(sumaEnPunto(conRetardo, receptor, 500, "coherente").nivel).toBeLessThan(-250);
    expect(sumaEnPunto(conRetardo, receptor, 1000, "coherente").respectoAMasFuerte).toBeCloseTo(SEIS, 9);
    expect(nulosIdeales(0.001, 3000).frecuencias).toEqual([500, 1500, 2500]);
  });

  it("con 1 ms, el peine sigue |1 + e^{−j2πfΔt}| = 2·|cos(π·f·Δt)|", () => {
    const conRetardo = [dos[0], { ...dos[1], retardo: 0.001 }];
    for (const f of [100, 250, 333, 777]) {
      const esperado = 20 * Math.log10(2 * Math.abs(Math.cos(Math.PI * f * 0.001)));
      expect(sumaEnPunto(conRetardo, receptor, f, "coherente").respectoAMasFuerte).toBeCloseTo(esperado, 9);
    }
  });

  it("polaridad invertida a igual distancia: nulo en todas las frecuencias", () => {
    const invertida = [dos[0], { ...dos[1], polaridadInvertida: true }];
    for (const f of [63, 1000, 8000]) expect(sumaEnPunto(invertida, receptor, f, "coherente").nivel).toBeLessThan(-250);
    expect(nulosIdeales(0, 20000, Math.PI).enTodas).toBe(true);
    expect(nulosIdeales(0.001, 3000, Math.PI).frecuencias).toEqual([1000, 2000, 3000]);
  });

  it("la fase entre las dos cajas coincide con la calculadora de fase (core/fase.ts)", () => {
    const pares = [dos[0], { ...dos[1], retardo: 0.0004, fasePropia: 0.3 }];
    const s = sumaEnPunto(pares, receptor, 440, "coherente");
    const esperado = diferenciaDeFase({ frecuencia: 440, diferenciaTiempo: 0.0004, fase1: 0, fase2: 0.3 });
    expect(envolver(s.porCaja[1].fase - s.porCaja[0].fase)).toBeCloseTo(esperado.envuelta, 10);
  });
});

describe("caso 10 m frente a 13,43 m", () => {
  // A a 10 m del receptor y B a 13,43 m: Δt = 3,43/343 = 10 ms.
  const a = caja("A", 0, 0), b = caja("B", 0, -3.43);
  const amplitudes = [1 / 10, 1 / 13.43];

  it("sin ajuste: mínimo en 50 Hz y máximo en 100 Hz (amplitudes distintas: no hay nulo total)", () => {
    const min = sumaEnPunto([a, b], receptor, 50, "coherente").nivel;
    const max = sumaEnPunto([a, b], receptor, 100, "coherente").nivel;
    expect(min).toBeCloseTo(20 * Math.log10(amplitudes[0] - amplitudes[1]), 8);
    expect(max).toBeCloseTo(20 * Math.log10(amplitudes[0] + amplitudes[1]), 8);
    expect(nulosIdeales(0.01, 200).frecuencias.map(f => Math.round(f * 1e9) / 1e9)).toEqual([50, 150]);
  });

  it("con +10 ms en la caja de 10 m: suman en fase en todas las frecuencias", () => {
    const alineada = { ...a, retardo: 0.01 };
    for (const f of [50, 123, 1000, 7777]) {
      expect(sumaEnPunto([alineada, b], receptor, f, "coherente").nivel)
        .toBeCloseTo(20 * Math.log10(amplitudes[0] + amplitudes[1]), 8);
    }
  });
});

describe("procedencia y errores", () => {
  it("declara la suma coherente, la escala relativa y la polar sintética", () => {
    const s = sumaEnPunto([caja("A", 0, 0)], receptor, 1000, "coherente");
    expect(s.procedencia.origen).toBe("modelo_ideal");
    expect(s.procedencia.escala).toBe("relativa");
    expect(s.procedencia.supuestos.join(" ")).toMatch(/Suma coherente/);
    expect(s.procedencia.supuestos.join(" ")).toMatch(/Omnidireccional/);
  });

  it("rechaza entradas inválidas con un mensaje que nombra el campo", () => {
    expect(() => sumaEnPunto([], receptor, 1000, "coherente")).toThrow(ErrorDeEntrada);
    expect(() => sumaEnPunto([caja("A", 0, 10)], receptor, 1000, "coherente")).toThrow(/coincide con la posición de la caja A/);
    expect(() => sumaEnPunto([caja("A", 0, 0)], receptor, 0, "coherente")).toThrow(/Frecuencia/);
    expect(() => sumaEnPunto([caja("A", 0, 0)], receptor, 1000, "otro" as never)).toThrow(/Modo de suma/);
    expect(() => sumaEnPunto([caja("A", 0, 0, { retardo: -1 })], receptor, 1000, "coherente")).toThrow(/retardo/);
    expect(() => sumaEnPunto([caja("A", 0, 0, { fasePropia: Number.NaN })], receptor, 1000, "coherente")).toThrow(/fase propia/);
    expect(() => nulosIdeales(0.001, 0)).toThrow(ErrorDeEntrada);
  });
});
