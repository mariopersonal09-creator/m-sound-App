import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256, sha256Propio, uuid } from "../../frontend/huella.ts";

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

describe("huellas sin crypto.subtle", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("coincide con SHA-256 en todos los largos alrededor de un bloque y en un plano grande", () => {
    for (const largo of [...Array(200).keys(), 4096, 1_000_003]) {
      const datos = Uint8Array.from({ length: largo }, (_, i) => (i * 131 + largo) & 255);
      expect(hex(sha256Propio(datos))).toBe(createHash("sha256").update(datos).digest("hex"));
    }
  });

  it("da lo mismo con y sin crypto.subtle, y el ID es un UUID válido", async () => {
    const con = await sha256("acordeón 🎶"), real = globalThis.crypto;
    vi.stubGlobal("crypto", { getRandomValues: (a: Uint8Array<ArrayBuffer>) => real.getRandomValues(a) });
    expect(await sha256("acordeón 🎶")).toBe(con);
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
