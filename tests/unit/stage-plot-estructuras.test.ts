import { describe, expect, it } from "vitest";
import { colgar, esSoporte, soporteCercano } from "../../frontend/stage-plot-colgado.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { peldanosDe } from "../../frontend/stage-plot-estructuras.ts";
import { crearPortico, editarPortico, estaArmado, medidasInicialesPortico, piezasDe, porticoDe } from "../../frontend/stage-plot-portico.ts";
import { elementoNuevo, leerPlano, planoNuevo, zDeApoyo, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";

const nuevas: Tipo[] = ["escalera", "rampa", "baranda", "vallaPublico", "vallaPeatonal", "casaConsolas", "carpa", "carpaCerrada", "camaraVideo", "switcher", "techoDosAguas", "techoArco",
  "techoInclinado", "torreSonido", "torreLuces", "arcoEntrada", "marcoPantalla"];

describe("estructuras y accesorios de tarima", () => {
  it.each(nuevas)("%s: ocupa sus medidas, también al cambiarlas, y se guarda", tipo => {
    for (const escala of [1, 1.6]) {
      const e = elementoNuevo(tipo, 1, 1);
      Object.assign(e, { ancho: e.ancho * escala, fondo: e.fondo * escala, alto: e.alto * escala });
      const { min, max } = limitesPiezas(piezasLocales(e, true, true));
      for (const [i, medida] of [e.ancho, e.fondo, e.alto].entries()) {
        expect(max[i] - min[i], `eje ${i}`).toBeGreaterThan(medida * 0.8);
        expect(max[i] - min[i], `eje ${i}`).toBeLessThan(medida + 0.03);
      }
      expect(min[2]).toBeGreaterThan(-0.03);
    }
    const plano = { ...planoNuevo(), elementos: [elementoNuevo(tipo, 1, 1)] };
    expect(leerPlano(JSON.stringify(plano)).elementos[0].tipo).toBe(tipo);
  });

  it("la escalera saca sus peldaños de la altura", () => {
    expect([peldanosDe(0.6), peldanosDe(1.0), peldanosDe(0.1)]).toEqual([3, 5, 1]);
  });

  it("un techo no se sube a la tarima que cubre", () => {
    const plano = planoNuevo(), tarima = elementoNuevo("tarima", 4, 3);
    plano.elementos.push(tarima);
    expect(zDeApoyo(plano, elementoNuevo("techoArco", 4, 3))).toBe(0);
    expect(zDeApoyo(plano, elementoNuevo("monitor", 4, 3))).toBeCloseTo(tarima.alto);
  });

  it("un techo sobre el escenario no se marca como encimado con lo que cubre", () => {
    const plano: Plano = planoNuevo();
    const techo = Object.assign(elementoNuevo("techoDosAguas", plano.ancho / 2, plano.fondo / 2), { ancho: plano.ancho, fondo: plano.fondo });
    plano.elementos.push(techo, elementoNuevo("bateria", plano.ancho / 2, plano.fondo / 2), elementoNuevo("monitor", 2, 1));
    expect(revisarPlano(plano).filter(h => h.elementos?.includes(techo.id) && /encimados|tarima/.test(h.control))).toEqual([]);
  });

  it.each(["torreSonido", "marcoPantalla"] as const)("%s: el equipo se cuelga bajo su viga", tipo => {
    const plano = planoNuevo(), soporte = elementoNuevo(tipo, 3, 3);
    const equipo = elementoNuevo(tipo === "torreSonido" ? "lineArray" : "led", 3, 3);
    if (tipo === "marcoPantalla") equipo.ancho = 4;
    equipo.alto = 1.5;
    plano.elementos.push(soporte, equipo);
    expect(esSoporte(soporte)).toBe(true);
    expect(colgar(plano, equipo, soporte, 0)).toBeUndefined();
    expect(equipo.z + equipo.alto).toBeLessThanOrEqual(soporte.alto - 0.3 + 1e-6);
    expect(soporteCercano(plano, equipo)).toBe(soporte);
  });
});

describe("estructura por medidas con refuerzo", () => {
  const pedido = { ...medidasInicialesPortico, anchoExterior: 6, x: 4, y: 3, giro: 0, intermedia: true };

  it.each([["tres torres", pedido, 4, "torreCentro"], ["cubo con viga central", { ...pedido, fondoExterior: 4 }, 9, "travesanoMedio"]] as const)(
    "%s: se arma, se guarda, se edita y se reconoce", (_, datos, cuantas, pieza) => {
      const plano = planoNuevo();
      plano.elementos.push(...crearPortico(plano, datos));
      const leido = leerPlano(JSON.stringify(plano));
      const portico = porticoDe(leido, leido.elementos[0])!;
      expect(piezasDe(portico)).toHaveLength(cuantas);
      expect(leido.elementos.some(e => e.estructura?.pieza === pieza)).toBe(true);
      expect(estaArmado(portico)).toBe(true);
      expect(editarPortico(leido, portico, { anchoExterior: 7 })).toBeUndefined();
      expect(estaArmado(porticoDe(leido, leido.elementos[0])!)).toBe(true);
    });

  it("con torre central, lo colgado va a un lado de ella", () => {
    const plano = planoNuevo();
    plano.elementos.push(...crearPortico(plano, pedido));
    const viga = plano.elementos.find(e => e.estructura?.pieza === "travesano")!, luz = elementoNuevo("parLed", 4, 3);
    plano.elementos.push(luz);
    expect(colgar(plano, luz, viga, 0)).toBeUndefined();
    expect(Math.abs(luz.x - 4)).toBeGreaterThanOrEqual((pedido.torreAncho + luz.ancho) / 2 - 1e-6);
  });
});
