// Día 17: comparar la predicción con una medición (simulada) en un receptor.
import { describe, expect, it } from "vitest";
import { bandasTercioOctava } from "../../compartido/core/bandas.ts";
import { impulsoConReferenciaComun } from "../../compartido/core/barrido.ts";
import { compararPorBandas, respuestaEnFrecuencias } from "../../compartido/core/comparacion.ts";
import { envolver } from "../../compartido/core/fase.ts";
import { nulosIdeales, type FuenteCoherente } from "../../compartido/core/interferencia.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";
import { BANDA, capturaSimulada, LEAD, RATE, SWEEP } from "./ayudas_captura.ts";

// Dos cajas omnidireccionales a 3,43 m (480 muestras = 10 ms) y 3,773 m (528 muestras = 11 ms)
// del receptor. Distancias elegidas para caer en muestras enteras con c = 343 m/s y 48 kHz.
const LATENCIA = 211; // muestras, valor de PRUEBA (no es la latencia de ninguna cadena real)
const r1 = 480 * 343 / RATE, r2 = 528 * 343 / RATE;
function caja(nombre: string, y: number, extra: Partial<FuenteCoherente> = {}): FuenteCoherente {
  return {
    nombre, posicion: { x: 0, y, z: 0 }, orientacion: { azimut: 0, elevacion: 0 }, polar: polarOmnidireccional(1000),
    nivelEje: 0, distanciaReferencia: 1, escala: "relativa", retardo: 0, fasePropia: 0, polaridadInvertida: false, ...extra,
  };
}
const receptor = { x: 0, y: 0, z: 0 };
const fuentes = [caja("A", -r1), caja("B", -r2)];
const captura = capturaSimulada([[LATENCIA + 480, 1 / r1], [LATENCIA + 528, 1 / r2]]);
// 50 ms de impulso: contiene las dos llegadas y nada más (en una sala real, cortaría las reflexiones).
const impulso = impulsoConReferenciaComun(captura, SWEEP, RATE, LEAD, BANDA, 0.05);
const bandas = bandasTercioOctava(125, 8000);

describe("respuesta en frecuencia de un impulso", () => {
  it("impulso unitario en la muestra 48 a 48 kHz: magnitud 1 y fase −2π·f·1 ms", () => {
    const h = new Float64Array(200); h[48] = 1;
    const fs = [100, 440, 1000, 5000];
    const r = respuestaEnFrecuencias(h, 48000, fs);
    fs.forEach((f, i) => {
      expect(r.cuadratica[i]).toBeCloseTo(1, 12);
      expect(r.fase[i]).toBeCloseTo(envolver(-2 * Math.PI * f * 0.001), 9);
    });
  });

  it("rechaza frecuencias por encima de fs/2 e impulsos vacíos", () => {
    expect(() => respuestaEnFrecuencias([1], 48000, [24000])).toThrow(ErrorDeEntrada);
    expect(() => respuestaEnFrecuencias([], 48000, [100])).toThrow(/no tiene muestras/);
  });
});

describe("predicción frente a medición simulada (dos cajas, 1 ms)", () => {
  it("la medición recuperada encuentra el primer mínimo en 500 Hz, como predice el modelo", () => {
    const fs = Float64Array.from({ length: 201 }, (_, i) => 400 + i); // 400 a 600 Hz cada 1 Hz
    const { cuadratica } = respuestaEnFrecuencias(impulso.samples, RATE, fs);
    const minimo = fs[cuadratica.indexOf(Math.min(...cuadratica))];
    expect(minimo).toBe(nulosIdeales(0.001, 600).frecuencias[0]);
  });

  it("por tercios de 125 Hz a 8 kHz, predicción y medición coinciden a menos de 0,5 dB", () => {
    const comp = compararPorBandas(fuentes, receptor, impulso.samples, RATE, bandas, "coherente", "rosa");
    expect(comp.filas).toHaveLength(bandas.length);
    expect(comp.maximaAbsoluta).toBeLessThan(0.5);
    expect(comp.procedencia.origen).toBe("medicion");
    expect(comp.procedencia.supuestos.join(" ")).toMatch(/forma/);
  });

  it("detecta un modelo equivocado: con una polaridad invertida la diferencia supera 6 dB", () => {
    const mal = [fuentes[0], { ...fuentes[1], polaridadInvertida: true }];
    const comp = compararPorBandas(mal, receptor, impulso.samples, RATE, bandas, "coherente", "rosa");
    expect(comp.maximaAbsoluta).toBeGreaterThan(6);
  });

  it("detecta un retardo mal declarado: con 0,5 ms de más en B la diferencia supera 3 dB", () => {
    const mal = [fuentes[0], { ...fuentes[1], retardo: 0.0005 }];
    const comp = compararPorBandas(mal, receptor, impulso.samples, RATE, bandas, "coherente", "rosa");
    expect(comp.maximaAbsoluta).toBeGreaterThan(3);
  });

  it("rechaza listas de bandas vacías", () => {
    expect(() => compararPorBandas(fuentes, receptor, impulso.samples, RATE, [], "coherente", "rosa")).toThrow(/Bandas/);
  });
});
