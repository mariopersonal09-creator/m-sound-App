import { afterEach, expect, it, vi } from "vitest";
import { VisorStage3d } from "../../frontend/stage-plot-visor.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

afterEach(() => { vi.unstubAllGlobals(); });

function iniciar(multiple = false) {
  vi.stubGlobal("ResizeObserver", class { observe() {} });
  vi.stubGlobal("requestAnimationFrame", () => 1);
  let top = 80;
  const lienzo = Object.assign(new EventTarget(), {
    dataset: {}, focus() {}, setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top }),
  });
  const plano = planoNuevo(), monitor = elementoNuevo("monitor", 2, 1);
  plano.elementos = [monitor];
  let elegido = "";
  const mover = vi.fn(), finalizar = vi.fn(), alternar = vi.fn();
  const visor = new VisorStage3d(lienzo as unknown as HTMLCanvasElement, {
    plano: () => plano, seleccionado: () => elegido, resaltados: () => new Set(),
    seleccionar(id = "") { elegido = id; top = 148; },
    multiple: () => multiple, marcado: () => false, alternar, mover, finalizar,
  });
  // Cámara plana de prueba para medir los desplazamientos sin depender de WebGL.
  Object.assign(visor, { escena: { seleccionar: () => monitor, camara: {
    desproyectar: ([x, y]: number[]) => [x / 100, y / 100, 0],
  } } });
  function dedo(accion: string, id: number, x: number, y = 180) {
    lienzo.dispatchEvent(Object.assign(new Event("pointer" + accion), {
      pointerType: "touch", pointerId: id, isPrimary: id === 1, button: 0, clientX: x, clientY: y,
    }));
  }
  return { visor, dedo, mover, finalizar, alternar, elegido: () => elegido, monitor };
}

it("tocar y arrastrar conserva el ancla aunque el lienzo baje 68 px", () => {
  const { dedo, mover, finalizar } = iniciar();
  dedo("down", 1, 100);
  dedo("move", 1, 101);
  expect(mover).not.toHaveBeenCalled();
  dedo("move", 1, 110);
  dedo("up", 1, 110);
  expect(mover.mock.calls[0][1][0]).toBeCloseTo(2.1);
  expect(mover.mock.calls[0][1][1]).toBe(1);
  expect(finalizar.mock.calls[0][2]).toBe(false);
});

it("el segundo dedo cancela el arrastre, duplica el zoom y no gira ni suelta el equipo en otra posición", () => {
  const { visor, dedo, mover, finalizar, elegido } = iniciar();
  const inicial = { ...visor.vista };
  dedo("down", 1, 100);
  dedo("move", 1, 110);
  dedo("down", 2, 210);
  dedo("move", 2, 310);
  dedo("up", 2, 310);
  dedo("move", 1, 30);
  dedo("up", 1, 30);
  expect(visor.vista).toEqual({ ...inicial, zoom: inicial.zoom * 2 });
  expect(elegido()).toBe("");
  expect(mover).toHaveBeenCalledTimes(1);
  expect(finalizar.mock.calls[0][2]).toBe(true);
});

it("la selección múltiple en 3D se alterna al soltar, nunca al pellizcar ni al cancelar", () => {
  const { dedo, alternar, monitor } = iniciar(true);
  dedo("down", 1, 100);
  dedo("down", 2, 200);
  dedo("move", 2, 270);
  dedo("up", 1, 100);
  dedo("up", 2, 270);
  dedo("down", 1, 100);
  dedo("cancel", 1, 100);
  expect(alternar).not.toHaveBeenCalled();
  dedo("down", 1, 100);
  dedo("up", 1, 100);
  expect(alternar).toHaveBeenCalledExactlyOnceWith(monitor);
});
