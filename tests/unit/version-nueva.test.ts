import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { vigilarVersion, type EstadoVersion } from "../../frontend/version-nueva.ts";

const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url), "utf8");

/** Navegador simulado: un trabajador activo y, si se pide, otro en espera. */
function navegador({ controlada = true, enEspera = false } = {}) {
  const trabajador = () => Object.assign(new EventTarget(), { postMessage: vi.fn() });
  const registro = Object.assign(new EventTarget(), {
    waiting: enEspera ? trabajador() : null as ReturnType<typeof trabajador> | null,
    installing: null as ReturnType<typeof trabajador> | null,
    update: vi.fn(async () => {}),
  });
  const sw = Object.assign(new EventTarget(), { controller: controlada ? {} : null, ready: Promise.resolve(registro) });
  return {
    sw: sw as unknown as ServiceWorkerContainer, registro,
    cambiaControlador: () => sw.dispatchEvent(new Event("controllerchange")),
    descarga() {
      const nuevo = registro.installing = trabajador();
      registro.dispatchEvent(new Event("updatefound"));
      registro.installing = null; registro.waiting = nuevo;
      nuevo.dispatchEvent(new Event("statechange"));
    },
  };
}
const vistaDe = () => ({ mostrar: vi.fn<(e: EstadoVersion) => void>(), recargar: vi.fn() });

describe("aviso de versión nueva", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("avisa si ya hay una versión en espera al abrir la página", async () => {
    const n = navegador({ enEspera: true }), vista = vistaDe();
    await vigilarVersion(n.sw, vista);
    expect(vista.mostrar.mock.calls).toEqual([["lista"]]);
    expect(vista.recargar).not.toHaveBeenCalled();
  });

  it("avisa si la versión llega con la página abierta", async () => {
    const n = navegador(), vista = vistaDe();
    await vigilarVersion(n.sw, vista);
    expect(vista.mostrar).not.toHaveBeenCalled();
    n.descarga();
    expect(vista.mostrar.mock.calls).toEqual([["lista"]]);
  });

  it("no avisa en la primera visita, cuando apenas se guarda la aplicación", async () => {
    const n = navegador({ controlada: false }), vista = vistaDe();
    await vigilarVersion(n.sw, vista);
    n.cambiaControlador();
    expect(vista.mostrar).not.toHaveBeenCalled();
    expect(vista.recargar).not.toHaveBeenCalled();
  });

  it("al actualizar, activa la versión y recarga una sola vez", async () => {
    const n = navegador({ enEspera: true }), vista = vistaDe();
    (await vigilarVersion(n.sw, vista)).actualizar();
    expect(n.registro.waiting!.postMessage).toHaveBeenCalledWith({ tipo: "activar" });
    expect(vista.recargar).not.toHaveBeenCalled();
    n.cambiaControlador();
    expect(vista.recargar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(vista.mostrar.mock.calls.flat()).not.toContain("fallo");
  });

  it("si se actualizó desde otra pestaña, avisa pero no recarga sola", async () => {
    const n = navegador(), vista = vistaDe();
    await vigilarVersion(n.sw, vista);
    n.cambiaControlador();
    expect(vista.mostrar).toHaveBeenLastCalledWith("recargar");
    expect(vista.recargar).not.toHaveBeenCalled();
  });

  it("si la versión no entra, lo dice y permite reintentar", async () => {
    const n = navegador({ enEspera: true }), vista = vistaDe(), vigia = await vigilarVersion(n.sw, vista);
    vigia.actualizar();
    vi.advanceTimersByTime(10_000);
    expect(vista.mostrar).toHaveBeenLastCalledWith("fallo");
    vigia.actualizar();
    n.cambiaControlador();
    expect(vista.recargar).toHaveBeenCalledTimes(1);
  });

  it("buscar sin conexión no lanza errores", async () => {
    const n = navegador(), vigia = await vigilarVersion(n.sw, vistaDe());
    n.registro.update.mockRejectedValueOnce(new TypeError("sin red"));
    await expect(vigia.buscar()).resolves.toBeUndefined();
  });

  it("está en todas las herramientas", () => {
    for (const pagina of ["index", "calculadoras", "interferencias", "arreglo", "asistente", "escenario", "visor3d", "medicion", "cuenta", "stage-plot"]) {
      const guion = leer(`frontend/${pagina}.html`).match(/dist\/frontend\/([\w-]+)\.js"/)![1];
      expect(leer(`frontend/${guion}.ts`), pagina).toContain('import "./version-nueva.ts";');
    }
  });
});

describe("copia sin conexión", () => {
  function trabajador() {
    const oyentes: Record<string, (e: unknown) => void> = {}, skipWaiting = vi.fn(), addAll = vi.fn();
    runInNewContext(`const version = "v2"; const rutas = ["index.html"];\n${leer("scripts/sin-conexion.js")}`, {
      self: { addEventListener: (tipo: string, f: (e: unknown) => void) => { oyentes[tipo] = f; }, skipWaiting },
      caches: { open: async () => ({ addAll }) }, URL,
      Request: class { url: string; cache?: string; constructor(url: string, o: { cache?: string }) { this.url = url; this.cache = o.cache; } },
    });
    return { oyentes, skipWaiting, addAll };
  }

  it("solo entra cuando la persona lo pide", async () => {
    const { oyentes, skipWaiting, addAll } = trabajador(), esperas: Promise<unknown>[] = [];
    oyentes.install({ waitUntil: (p: Promise<unknown>) => esperas.push(p) });
    await Promise.all(esperas);
    expect(addAll.mock.calls[0][0]).toMatchObject([{ url: "index.html", cache: "no-cache" }]);
    oyentes.message({ data: { tipo: "otro" }, waitUntil() {} });
    oyentes.message({ data: null, waitUntil() {} });
    expect(skipWaiting).not.toHaveBeenCalled();
    oyentes.message({ data: { tipo: "activar" }, waitUntil() {} });
    expect(skipWaiting).toHaveBeenCalledTimes(1);
  });
});
