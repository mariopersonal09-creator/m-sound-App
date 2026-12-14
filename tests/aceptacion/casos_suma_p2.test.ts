// Aceptación P2: los tres casos de suma del briefing, con sus cifras exactas.
// «Dos contribuciones iguales en fase dan +6,02 dB respecto a una. Independientes dan
//  +3,01 dB. Con 1 ms de diferencia, igual amplitud e igual fase inicial, el primer nulo
//  ideal cae a 500 Hz.»
import { describe, expect, it } from "vitest";
import { frecuenciasLogaritmicas, curvaEnPunto, nulosIdeales, sumaEnPunto, type FuenteCoherente } from "../../compartido/core/interferencia.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";

const caja = (nombre: string, x: number, retardo = 0): FuenteCoherente => ({
  nombre, posicion: { x, y: 0, z: 0 }, orientacion: { azimut: 0, elevacion: 0 }, polar: polarOmnidireccional(1000),
  nivelEje: 0, distanciaReferencia: 1, escala: "relativa", retardo, fasePropia: 0, polaridadInvertida: false,
});
const receptor = { x: 0, y: 8, z: 0 };

describe("Aceptación P2: casos de suma", () => {
  it("en fase: +6,02 dB", () => {
    expect(sumaEnPunto([caja("A", -2), caja("B", 2)], receptor, 1000, "coherente").respectoAMasFuerte.toFixed(2)).toBe("6.02");
  });

  it("independientes: +3,01 dB", () => {
    expect(sumaEnPunto([caja("A", -2), caja("B", 2)], receptor, 1000, "incoherente").respectoAMasFuerte.toFixed(2)).toBe("3.01");
  });

  it("1 ms, igual amplitud e igual fase: el primer nulo ideal cae a 500 Hz", () => {
    expect(nulosIdeales(0.001, 1000).frecuencias[0]).toBe(500);
    // y el mínimo más profundo de la curva calculada entre 400 y 600 Hz está en 500 Hz
    const fs = frecuenciasLogaritmicas(400, 600, 2000);
    const curva = curvaEnPunto([caja("A", -2), caja("B", 2, 0.001)], receptor, fs, "coherente");
    const i = curva.niveles.indexOf(Math.min(...curva.niveles));
    expect(Math.abs(fs[i] - 500)).toBeLessThan(0.2);
  });
});
