import { describe, expect, it } from "vitest";
import { acercarCamara, aplicarCamara, camaraEncuadrada, centroYDistancia, factorDeRueda, limitarCamara, rectanguloEntre } from "../../frontend/stage-plot-camara-2d.ts";
import { coordenadasEscenario, distanciaEntre, elementoEnPunto, elementosEnRectangulo, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

describe("cámara de planta", () => {
  const plano = planoNuevo();
  const base = vistaPlano(plano, 600, 360);
  const aplicar = (camara = camaraEncuadrada) => aplicarCamara(base, 600, 360, camara);

  it("encuadra en la vista original y conserva el punto bajo la rueda", () => {
    const punto = [205, 115] as const;
    const antes = coordenadasEscenario(base, ...punto);
    const camara = acercarCamara(base, 600, 360, camaraEncuadrada, punto, punto, 2);
    expect(aplicar()).toEqual(base);
    expect(aplicar(camara).escala).toBe(base.escala * 2);
    expect(coordenadasEscenario(aplicar(camara), ...punto)).toEqual(antes);
  });

  it("escala y desplaza alrededor del centro del pellizco", () => {
    const inicio = centroYDistancia([200, 160], [300, 160]);
    const fin = centroYDistancia([170, 180], [370, 180]);
    const camara = acercarCamara(base, 600, 360, camaraEncuadrada, inicio.centro, fin.centro, fin.distancia / inicio.distancia);
    expect(camara.zoom).toBe(2);
    expect(coordenadasEscenario(aplicar(camara), ...fin.centro)).toEqual(coordenadasEscenario(base, ...inicio.centro));
  });

  it("limita el zoom y deja parte del escenario a la vista después de un desplazamiento extremo", () => {
    const ancla = [300, 180] as const;
    expect(acercarCamara(base, 600, 360, camaraEncuadrada, ancla, ancla, 99).zoom).toBe(8);
    expect(acercarCamara(base, 600, 360, camaraEncuadrada, ancla, ancla, 0.01).zoom).toBe(0.65);
    const vista = aplicar(limitarCamara(base, 600, 360, { zoom: 3, dx: 1e6, dy: -1e6 }));
    expect(vista.izquierda).toBeCloseTo(536);
    expect(vista.arriba + vista.alto).toBeCloseTo(64);
    expect(factorDeRueda(3, 1, 360)).toBe(factorDeRueda(48, 0, 360));
  });

  it("usa las mismas coordenadas para selección y medición con zoom y desplazamiento", () => {
    const equipo = elementoNuevo("teclado", 5, 3);
    const montaje = { ...plano, elementos: [equipo] };
    const vista = aplicar({ zoom: 2, dx: 48, dy: -26 });
    const dibujado = (x: number, y: number) => [vista.izquierda + x * vista.escala, vista.arriba + vista.alto - y * vista.escala] as const;
    const [x, y] = dibujado(5, 3);
    expect(elementoEnPunto(montaje, vista, x, y, undefined, false)).toBe(equipo);
    expect(elementosEnRectangulo(montaje, vista, rectanguloEntre([x + 3, y + 3], [x - 3, y - 3]))).toEqual([equipo.id]);
    const a = coordenadasEscenario(vista, ...dibujado(4, 4)), b = coordenadasEscenario(vista, ...dibujado(7, 0));
    expect(distanciaEntre([a.x, a.y], [b.x, b.y])).toBeCloseTo(5);
  });

  it("selecciona los símbolos que se separan en pantalla aunque compartan ancla", () => {
    const a = elementoNuevo("pa", 5, 3), b = { ...elementoNuevo("sub", 5, 3), z: 1 };
    const montaje = { ...plano, elementos: [a, b] };
    const vista = aplicar({ zoom: 2, dx: 40, dy: 10 });
    const x = vista.izquierda + 5 * vista.escala, y = vista.arriba + vista.alto - 3 * vista.escala;
    expect(elementosEnRectangulo(montaje, vista, { x: x - 35, y: y - 6, ancho: 30, alto: 12 })).toEqual([a.id]);
  });
});
