import { describe, expect, it } from "vitest";
import { elementoNuevo, planoNuevo, zSobreTarima } from "../../frontend/stage-plot-modelo.ts";

function escenario() {
  const plano = planoNuevo();
  const baja = { ...elementoNuevo("tarima", 3, 3), ancho: 2, fondo: 2, alto: 0.3, z: 0 };
  const alta = { ...elementoNuevo("tarima", 7, 3), ancho: 2, fondo: 2, alto: 0.6, z: 0 };
  const bateria = { ...elementoNuevo("bateria", 3, 3), z: 0 };
  plano.elementos.push(baja, alta, bateria);
  return { plano, baja, alta, bateria };
}

describe("apoyo sobre tarimas auxiliares", () => {
  it("un equipo en el piso que entra a una tarima sube a su cima", () => {
    const { plano, bateria } = escenario();
    expect(zSobreTarima(plano, bateria)).toBe(0.3);
  });

  it("usa la altura propia de cada tarima", () => {
    const { plano, bateria } = escenario();
    bateria.x = 7;
    expect(zSobreTarima(plano, bateria)).toBe(0.6);
  });

  it("al salir de la tarima vuelve al piso", () => {
    const { plano, bateria } = escenario();
    bateria.z = 0.3;
    bateria.x = 5;
    expect(zSobreTarima(plano, bateria)).toBe(0);
  });

  it("no cambia nada si ya está a la altura correcta o fuera de toda tarima", () => {
    const { plano, bateria } = escenario();
    bateria.z = 0.3;
    expect(zSobreTarima(plano, bateria)).toBeUndefined();
    bateria.z = 0;
    bateria.x = 5;
    expect(zSobreTarima(plano, bateria)).toBeUndefined();
  });

  it("respeta una Z puesta a mano que no coincide con ninguna cima", () => {
    const { plano, bateria } = escenario();
    bateria.z = 1.2;
    expect(zSobreTarima(plano, bateria)).toBeUndefined();
    bateria.x = 5;
    expect(zSobreTarima(plano, bateria)).toBeUndefined();
  });

  it("tiene en cuenta el giro de la tarima y la Z de la propia tarima", () => {
    const { plano, baja, bateria } = escenario();
    baja.ancho = 4;
    baja.fondo = 1;
    baja.giro = 90;
    baja.z = 0.1;
    bateria.x = 3;
    bateria.y = 4.8;
    expect(zSobreTarima(plano, bateria)).toBe(0.4);
    bateria.y = 5.2;
    expect(zSobreTarima(plano, bateria)).toBeUndefined();
  });

  it("las tarimas no se apoyan entre sí", () => {
    const { plano, baja } = escenario();
    expect(zSobreTarima(plano, baja)).toBeUndefined();
  });
});
