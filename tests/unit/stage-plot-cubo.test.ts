import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { colgar, colgadosDe, conColgados, medioTramo, soporteElegido } from "../../frontend/stage-plot-colgado.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { girarConCarga, redimensionar } from "../../frontend/stage-plot-movimiento.ts";
import { crearPortico, editarPortico, errorDePortico, estaArmado, medidasDePortico, medidasInicialesCubo, medidasInicialesPortico, piezasDe, porticosDe, separarPortico, type PedidoPortico } from "../../frontend/stage-plot-portico.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { copiarEnEspejo, duplicarSeleccion, moverSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";

const escenario = (cambios: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 14, fondo: 14, alturaEscenario: 0.65, rejilla: false, elementos: [], ...cambios });
const pedido: PedidoPortico = { ...medidasInicialesPortico, anchoExterior: 6, fondoExterior: 4, alturaLibre: 4, x: 7, y: 7, giro: 0 };
const con = (plano: Plano, cambios: Partial<PedidoPortico> = {}) => { plano.elementos.push(...crearPortico(plano, { ...pedido, ...cambios })); return porticosDe(plano).at(-1)!; };
const deEstructura = (plano: Plano) => revisarPlano(plano).map(h => h.control).filter(c => c.startsWith("portico"));

describe("cubo por medidas", () => {
  it("arma cuatro torres y un marco de techo con las medidas exteriores pedidas", () => {
    const plano = escenario(), cubo = con(plano), piezas = piezasDe(cubo), torres = piezas.filter(e => e.alto > e.ancho);
    expect(piezas).toHaveLength(8);
    expect(cubo.grupo).toBe("Estructura con techo");
    expect(torres).toHaveLength(4);
    const borde = (eje: "x" | "y", lado: "ancho" | "fondo", signo: number) => Math.max(...torres.map(t => signo * t[eje] + t[lado] / 2)) * signo;
    expect([borde("x", "ancho", -1), borde("x", "ancho", 1), borde("y", "fondo", -1), borde("y", "fondo", 1)].map(n => +n.toFixed(4))).toEqual([4, 10, 5, 9]);
    expect(piezas.filter(e => !torres.includes(e)).map(e => e.z)).toEqual([4, 4, 4, 4]);
    expect(new Set(piezas.map(e => e.etiqueta)).size).toBe(8);
    expect(medidasDePortico(cubo)).toEqual(pedido);
  });

  it.each([0, 30, 90, 217])("no se cruza consigo mismo y se lee igual con giro %i", giro => {
    for (const cambios of [{}, { profundidad: 0.6, seccion: 0.6 }, { torreAncho: 0.5, torreFondo: 0.5 }, { fondoExterior: 1.4, seccion: 0.3 }]) {
      const plano = escenario(), cubo = con(plano, { giro, ...cambios });
      expect(analizarPlano(plano).cruces).toEqual([]);
      expect(estaArmado(cubo)).toBe(true);
      expect(deEstructura(plano)).toEqual([]);
      const medidas = medidasDePortico(cubo);
      for (const [clave, valor] of Object.entries({ ...pedido, giro, ...cambios })) expect(medidas[clave as keyof PedidoPortico], clave).toBeCloseTo(valor as number, 4);
    }
  });

  it("explica las medidas que no sirven y las torres a distinto nivel, sin tocar el plano", () => {
    const plano = escenario();
    expect(errorDePortico(plano, { ...pedido, fondoExterior: 1 })?.campo).toBe("fondoExterior");
    expect(errorDePortico(plano, { ...pedido, fondoExterior: Number.NaN })?.campo).toBe("fondoExterior");
    expect(errorDePortico(plano, { ...pedido, fondoExterior: 20 })?.mensaje).toContain("Falta espacio");
    const conZona = escenario({ adelante: 6 });
    expect(errorDePortico(conZona, { ...pedido, y: -.5 })?.mensaje).toContain("pisos distintos");
    expect(plano.elementos).toEqual([]);
  });

  it("la medida inicial cabe en cualquier tarima", () => {
    for (const [ancho, fondo] of [[3, 2], [6, 4], [10, 6.3], [20, 14]]) {
      const plano = escenario({ ancho, fondo });
      expect(errorDePortico(plano, { ...medidasInicialesCubo(plano), x: ancho / 2, y: fondo / 2, giro: 0 }), `${ancho}×${fondo}`).toBeUndefined();
    }
  });

  it("cambiar el fondo conserva las piezas y lo colgado", () => {
    const plano = escenario(), cubo = con(plano), luz = { ...elementoNuevo("wash", 7, 7) }, viga = cubo.atras!.travesano;
    plano.elementos.push(luz);
    expect(colgar(plano, luz, viga, 0)).toBeUndefined();
    const ids = piezasDe(cubo).map(e => e.id);
    expect(conColgados(plano, () => editarPortico(plano, cubo, { fondoExterior: 6, alturaLibre: 5 }))).toBeUndefined();
    expect(piezasDe(porticosDe(plano)[0]).map(e => e.id)).toEqual(ids);
    expect(medidasDePortico(cubo)).toMatchObject({ fondoExterior: 6, alturaLibre: 5, x: 7, y: 7 });
    expect(luz.y).toBeCloseTo(viga.y, 6);
    expect(colgadosDe(plano, viga)).toEqual([luz]);
  });

  it("se puede colgar de las cuatro vigas, solo entre las torres", () => {
    const plano = escenario(), { travesano, izquierda, atras } = con(plano);
    expect([travesano, atras!.travesano, atras!.lateralIzquierdo, atras!.lateralDerecho].map(v => +medioTramo(plano, v).toFixed(4))).toEqual([2.7, 2.7, 1.7, 1.7]);
    expect(soporteElegido(plano, atras!.lateralDerecho)).toBe(atras!.lateralDerecho);
    expect(soporteElegido(plano, izquierda)).toBe(travesano);
  });

  it("se mueve, gira y pasa al borde completo", () => {
    const plano = escenario(), cubo = con(plano);
    restaurarPosturas(plano, moverSeleccion(plano, new Set([cubo.atras!.lateralDerecho.id]), [1, -1]));
    expect(medidasDePortico(cubo)).toMatchObject({ x: 8, y: 6 });
    girarConCarga(plano, cubo.izquierda, 45);
    expect(estaArmado(cubo)).toBe(true);
    redimensionar(plano, () => { plano.ancho = 10; });
    expect(estaArmado(cubo)).toBe(true);
  });

  it("se guarda, se duplica y se copia en espejo como otro cubo", () => {
    const plano = escenario({ ancho: 24 }), cubo = con(plano, { x: 5, giro: 20 });
    expect(porticosDe(leerPlano(JSON.stringify(plano)))[0].atras).toBeDefined();
    plano.elementos.push(...copiarEnEspejo(plano, piezasDe(cubo)));
    const espejo = porticosDe(plano).find(p => p.id !== cubo.id)!;
    expect(estaArmado(espejo)).toBe(true);
    expect(medidasDePortico(espejo)).toMatchObject({ x: 19, giro: 340, fondoExterior: 4 });
    const piezas = piezasDe(cubo), copias = duplicarSeleccion(plano, piezas, piezas.map((_, i) => `c${i}`))!;
    plano.elementos.push(...copias);
    expect(porticosDe(plano)).toHaveLength(3);
  });

  it("si le falta una torre lo avisa, y separado deja ocho piezas sueltas", () => {
    const plano = escenario(), cubo = con(plano);
    expect(separarPortico(plano, cubo).filter(e => !e.grupo && !e.estructura)).toHaveLength(8);
    cubo.atras!.derecha.x += .5;
    expect(deEstructura(plano)).toEqual(["portico-desarmado"]);
    plano.elementos = plano.elementos.filter(e => e !== cubo.atras!.derecha);
    expect(deEstructura(plano)).toEqual(["portico-incompleto"]);
  });
});
