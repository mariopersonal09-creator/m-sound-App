// Día 37: impulso con lazo de referencia, sobre capturas SIMULADAS.
import { describe, expect, it } from "vitest";
import { nivelDbfs, procesarToma } from "../../compartido/core/captura.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";
import { BANDA, capturaSimulada, LEAD, RATE, SWEEP } from "./ayudas_captura.ts";

const p = { rate: RATE, barrido: SWEEP, espera: LEAD, banda: BANDA };
const DIEZ_MS = 480; // 3,43 m a 343 m/s

describe("toma con lazo de referencia", () => {
  it("con latencias de interfaz distintas, la llegada medida es la misma: 10 ms para 3,43 m", () => {
    for (const latencia of [50, 211, 1000]) { // latencias realistas de interfaz y navegador
      const lazo = capturaSimulada([[latencia, 0.5]], 1e-5, 1);
      const mic = capturaSimulada([[latencia + DIEZ_MS, 0.3]], 1e-5, 2);
      const t = procesarToma(mic, lazo, p);
      expect(t.conLazo).toBe(true);
      expect(t.latenciaLazo).toBeCloseTo(latencia / RATE, 9);
      expect(t.llegada * 1000).toBeCloseTo(10, 6);
      expect(t.avisos).toEqual([]);
    }
  });

  it("el impulso queda referido al PICO del lazo: el pico del micrófono está en la muestra de 10 ms", () => {
    const t = procesarToma(capturaSimulada([[700 + DIEZ_MS, 0.3]]), capturaSimulada([[700, 0.5]], 1e-5, 3), p);
    let pico = 0;
    t.impulso.forEach((x, i) => { if (Math.abs(x) > Math.abs(t.impulso[pico])) pico = i; });
    expect(pico).toBe(DIEZ_MS);
    // el detector cruza el umbral unas muestras antes del pico; la llegada ya viene corregida
    expect(t.indiceLlegada).toBeLessThanOrEqual(DIEZ_MS);
    expect(t.indiceLlegada).toBeGreaterThanOrEqual(DIEZ_MS - 3);
    expect(t.llegada * RATE).toBe(DIEZ_MS);
  });

  it("detecta la primera llegada aunque una reflexión sea más fuerte (±2 muestras)", () => {
    // El umbral es relativo al pico MÁS FUERTE (la reflexión): sobre el directo cae a otra altura
    // que en el lazo, y el adelanto no se cancela del todo. Resolución: ±2 muestras (±0,04 ms).
    const mic = capturaSimulada([[300 + DIEZ_MS, 0.2], [300 + DIEZ_MS + 240, 0.35]]);
    const t = procesarToma(mic, capturaSimulada([[300, 0.5]], 1e-5, 4), p);
    expect(Math.abs(t.llegada * RATE - DIEZ_MS)).toBeLessThanOrEqual(2);
  });

  it("sin lazo: procesa, pero avisa que los tiempos incluyen la latencia", () => {
    const t = procesarToma(capturaSimulada([[211 + DIEZ_MS, 0.3]]), null, p);
    expect(t.conLazo).toBe(false);
    // sin lazo: incluye la latencia (211) y el adelanto del detector (unas 2 muestras)
    expect(Math.abs(t.llegada * RATE - (211 + DIEZ_MS))).toBeLessThanOrEqual(2);
    expect(t.avisos[0]).toMatch(/Sin lazo de referencia/);
    expect(t.procedencia.supuestos[0]).toMatch(/latencia desconocida/);
  });

  it("errores con el nombre del canal: lazo sin señal, micrófono saturado y canales invertidos", () => {
    const mic = capturaSimulada([[200 + DIEZ_MS, 0.3]]);
    expect(() => procesarToma(mic, new Float32Array(mic.length), p)).toThrow(/^Lazo: .*poca señal.*cable de retorno/);
    const saturado = capturaSimulada([[200, 70]]); // barrido de −36 dBFS (0,0158) × 70 ≈ 1,1: satura
    expect(() => procesarToma(saturado, capturaSimulada([[200, 0.5]]), p)).toThrow(/^Micrófono: .*saturación/);
    try { procesarToma(saturado, null, p); } catch (e) { expect(e).toBeInstanceOf(ErrorDeEntrada); }
    const invertida = procesarToma(capturaSimulada([[200, 0.5]]), capturaSimulada([[200 + DIEZ_MS, 0.3]], 1e-5, 5), p);
    expect(invertida.avisos[0]).toMatch(/ANTES que el lazo/);
  });

  it("avisa si el lazo llega casi en la muestra 0 (referencia recortada)", () => {
    const t = procesarToma(capturaSimulada([[DIEZ_MS, 0.3]]), capturaSimulada([[0, 0.5]], 1e-5, 6), p);
    expect(t.avisos[0]).toMatch(/casi en la muestra 0/);
  });

  it("valida los parámetros", () => {
    const mic = capturaSimulada([[200, 0.3]]);
    expect(() => procesarToma(mic, null, { ...p, umbralLlegada: 0 })).toThrow(/entre 0 y 1/);
    expect(() => procesarToma(mic, null, { ...p, espera: 1.5 })).toThrow(/entero/);
    expect(() => procesarToma(mic, mic.subarray(1), p)).toThrow(/mismo largo/);
  });
});

describe("medidor de nivel", () => {
  it("pico y valor eficaz en dBFS", () => {
    const seno = Float32Array.from({ length: 4800 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 1000 * i) / 48000));
    const n = nivelDbfs(seno);
    expect(n.pico).toBeCloseTo(20 * Math.log10(0.5), 3);
    expect(n.rms).toBeCloseTo(20 * Math.log10(0.5 / Math.SQRT2), 3);
    expect(nivelDbfs(new Float32Array(10))).toEqual({ pico: -Infinity, rms: -Infinity });
  });
});
