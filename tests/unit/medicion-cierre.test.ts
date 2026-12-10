import { afterEach, describe, expect, it, vi } from "vitest";
import { grabar } from "../../frontend/medicion_audio.ts";

describe("Medición · la entrada de audio no queda abierta", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("cierra la pista si no se puede crear el AudioContext", async () => {
    const stop = vi.fn();
    const flujo = { getTracks: () => [{ stop }], getAudioTracks: () => [{ stop, getSettings: () => ({}) }] };
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: vi.fn(async () => flujo) } });
    vi.stubGlobal("AudioContext", class { constructor() { throw new Error("frecuencia no admitida"); } });
    await expect(grabar({ rate: 48000, reproduccion: new Float32Array(10), cola: 0, urlWorklet: "x.js" })).rejects.toThrow("frecuencia no admitida");
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
