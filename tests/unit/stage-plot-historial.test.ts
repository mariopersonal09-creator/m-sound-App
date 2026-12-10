import { describe, expect, it } from "vitest";
import { Historial } from "../../frontend/stage-plot-historial.ts";

describe("deshacer y rehacer", () => {
  it("vuelve atrás y adelante en orden", () => {
    const h = new Historial();
    for (const estado of ["a", "b", "c"]) h.registrar(estado);
    expect(h.deshacer()).toBe("b");
    expect(h.deshacer()).toBe("a");
    expect(h.deshacer()).toBeUndefined();
    expect(h.rehacer()).toBe("b");
    expect(h.rehacer()).toBe("c");
    expect(h.rehacer()).toBeUndefined();
  });

  it("no anota estados repetidos y un cambio nuevo descarta lo que se podía rehacer", () => {
    const h = new Historial();
    h.registrar("a");
    h.registrar("a");
    expect(h.puedeDeshacer).toBe(false);
    h.registrar("b");
    h.deshacer();
    h.registrar("c");
    expect(h.puedeRehacer).toBe(false);
    expect(h.deshacer()).toBe("a");
  });

  it("funde lo escrito seguido en un solo paso y separa tras una pausa", () => {
    const h = new Historial();
    h.registrar("");
    h.registrar("h", { escribiendo: true, ahora: 1000 });
    h.registrar("ho", { escribiendo: true, ahora: 1200 });
    h.registrar("hola", { escribiendo: true, ahora: 1900 });
    h.registrar("hola mundo", { escribiendo: true, ahora: 9000 });
    expect(h.deshacer()).toBe("hola");
    expect(h.deshacer()).toBe("");
  });

  it("limita la cantidad de pasos guardados", () => {
    const h = new Historial(3);
    for (let i = 0; i < 10; i++) h.registrar(String(i));
    expect([h.deshacer(), h.deshacer(), h.deshacer(), h.deshacer()]).toEqual(["8", "7", "6", undefined]);
  });
});
