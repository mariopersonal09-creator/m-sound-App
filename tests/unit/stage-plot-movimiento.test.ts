import { describe, expect, it } from "vitest";
import { apoyarEnTarimas, arrastrarEn3d, capturarPosturas, moverEnGrupo, restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";
import { elementoNuevo, planoNuevo, salidaNueva } from "../../frontend/stage-plot-modelo.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

function conTarima() {
  const plano = planoNuevo();
  const tarima = elementoNuevo("tarima", 5, 3);
  const caja = elementoNuevo("pa", 1, 3);
  plano.elementos.push(tarima, caja);
  return { plano, tarima, caja };
}

describe("arrastre en 3D sobre tarimas", () => {
  it("el equipo se queda encima durante todos los pasos del arrastre", () => {
    const { plano, tarima, caja } = conTarima();
    // El visor sigue pidiendo la altura inicial (0) en cada paso de un arrastre horizontal.
    for (const x of [3, 4.5, 5, 5.25]) arrastrarEn3d(plano, caja, [x, 3, 0], 0);
    expect(caja.z).toBe(tarima.alto);
    arrastrarEn3d(plano, caja, [1, 3, 0], 0);
    expect(caja.z).toBe(0);
  });

  it("si empezó encima, baja al salir y vuelve a subir al regresar", () => {
    const { plano, tarima, caja } = conTarima();
    caja.x = 5;
    caja.z = tarima.alto;
    arrastrarEn3d(plano, caja, [1, 3, tarima.alto], tarima.alto);
    expect(caja.z).toBe(0);
    arrastrarEn3d(plano, caja, [5, 3, tarima.alto], tarima.alto);
    expect(caja.z).toBe(tarima.alto);
  });

  it("cuando el puntero cambia la altura (vista de frente) manda el puntero", () => {
    const { plano, caja } = conTarima();
    arrastrarEn3d(plano, caja, [5, 3, 1.5], 0);
    expect(caja.z).toBe(1.5);
  });

  it("respeta una altura puesta a mano", () => {
    const { plano, caja } = conTarima();
    caja.z = 1.2;
    arrastrarEn3d(plano, caja, [5, 3, 1.2], 1.2);
    expect(caja.z).toBe(1.2);
  });
});

describe("cancelar un arrastre", () => {
  it("restaura posición y altura de todo el grupo, aunque el movimiento se haya recortado en el borde", () => {
    const plano = planoNuevo();
    const a = { ...elementoNuevo("pa", 7, 2), grupo: "delay" };
    const b = { ...elementoNuevo("pa", 9, 2), grupo: "delay" };
    const tarima = { ...elementoNuevo("tarima", 8, 2), ancho: 1 };
    plano.elementos.push(a, b, tarima);
    const antes = capturarPosturas(plano, a);
    a.x = 10;
    moverEnGrupo(plano, a, 7, 2);
    apoyarEnTarimas(plano, a);
    expect([a.x, a.z]).toEqual([8, tarima.alto]);
    restaurarPosturas(plano, antes);
    expect([a.x, a.y, a.z, b.x, b.y, b.z]).toEqual([7, 2, 0, 9, 2, 0]);
  });

  it("restaura también el giro", () => {
    const { plano, caja } = conTarima();
    const antes = capturarPosturas(plano, caja);
    caja.giro = 90;
    restaurarPosturas(plano, antes);
    expect(caja.giro).toBe(0);
  });
});

describe("comparar versiones con mezclas vinculadas", () => {
  it("avisa cuando una mezcla pierde el vínculo con un equipo eliminado", () => {
    const plano = planoNuevo();
    const monitor = elementoNuevo("monitor", 1, 1);
    plano.elementos.push(monitor);
    plano.salidas = [{ ...salidaNueva(1), elementoId: monitor.id }];
    const despues = structuredClone(plano);
    despues.elementos = [];
    delete despues.salidas![0].elementoId;
    expect(compararPlanos(plano, despues).some(cambio => cambio.startsWith("Salidas de monitor") && cambio.includes("equipo Monitor"))).toBe(true);
  });
});
