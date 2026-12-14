// Día 39: el modo simulado de la página produce tomas que el núcleo procesa bien.
// (La grabación real con Web Audio no se puede probar aquí: se prueba con el equipo de Mario.)
import { describe, expect, it } from "vitest";
import { makeSweep, sweepBand } from "../../compartido/core/barrido.ts";
import { procesarToma } from "../../compartido/core/captura.ts";
import { grabacionSimulada } from "../../frontend/medicion_audio.ts";

const RATE = 48000, BANDA = sweepBand(RATE), BARRIDO = makeSweep(RATE, 1, -30, BANDA);
const ESPERA = Math.round(RATE * 0.35);
const reproduccion = new Float32Array(ESPERA + BARRIDO.length);
reproduccion.set(BARRIDO, ESPERA);

describe("modo simulado", () => {
  it("dos canales: la latencia simulada se cancela y queda la llegada acústica (10 ms)", () => {
    const g = grabacionSimulada(reproduccion, RATE, 0.5, { latencia: 336, llegadas: [[480, 0.3]], ruido: 1e-5, semilla: 3 });
    expect(g.canalesRecibidos).toBe(2);
    const t = procesarToma(g.canales[0], g.canales[1], { rate: RATE, barrido: BARRIDO, espera: ESPERA, banda: BANDA });
    expect(t.llegada * RATE).toBe(480);
    expect(t.latenciaLazo! * RATE).toBe(336);
  });

  it("es determinista: la misma semilla da la misma grabación", () => {
    const s = { latencia: 100, llegadas: [[200, 0.2]] as [number, number][], ruido: 1e-4, semilla: 9 };
    const a = grabacionSimulada(reproduccion, RATE, 0.2, s), b = grabacionSimulada(reproduccion, RATE, 0.2, s);
    expect(Array.from(a.canales[0].slice(0, 2000))).toEqual(Array.from(b.canales[0].slice(0, 2000)));
  });
});
