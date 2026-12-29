import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Elemento, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { arrastrarEn3d, apoyarEnTarimas, capturarPosturas, girarConCarga, moverEnGrupo, redimensionar, restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";
import { asentarPorticos, crearPortico, desnivelDeTorres, editarPortico, errorDePortico, estaArmado, medidasInicialesPortico, piezasDe, porticoDe, porticosDe, separarPortico, type PedidoPortico } from "../../frontend/stage-plot-portico.ts";
import { agruparSeleccion, bloqueDeSeleccion, copiarEnEspejo, duplicarSeleccion, eliminarSeleccion, moverSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";

const pedido: PedidoPortico = { ...medidasInicialesPortico, x: 5, y: 4, giro: 0 };
const escenario = (cambios: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ancho: 10, fondo: 6, alturaEscenario: 0.65, rejilla: false, elementos: [], ...cambios });
const con = (plano: Plano, cambios: Partial<PedidoPortico> = {}) => { plano.elementos.push(...crearPortico(plano, { ...pedido, ...cambios })); return porticosDe(plano).at(-1)!; };
const mover = (plano: Plano, e: Elemento, dx: number, dy: number) => restaurarPosturas(plano, moverSeleccion(plano, new Set([e.id]), [dx, dy]));
const controles = (plano: Plano) => revisarPlano(plano).map(h => h.control);

describe("pórtico por medidas", () => {
  it("crea tres piezas con el ancho exterior y la altura libre pedidos", () => {
    const plano = escenario();
    const { izquierda, derecha, travesano, grupo } = con(plano);
    expect(plano.elementos).toHaveLength(3);
    expect(grupo).toBe("Estructura de frente");
    expect(izquierda.x - izquierda.ancho / 2).toBeCloseTo(2.5, 6);
    expect(derecha.x + derecha.ancho / 2).toBeCloseTo(7.5, 6);
    expect(travesano.ancho).toBe(5);
    expect(travesano.z - izquierda.z).toBeCloseTo(3.5, 6);
    expect(izquierda.z).toBe(0);
  });

  it.each([0, 30, 90, 217])("no se cruza consigo mismo con giro %i", giro => {
    for (const cambios of [{}, { anchoExterior: 1.2, alturaLibre: 1.5 }, { profundidad: 0.6, seccion: 0.6, torreAncho: 0.5, torreFondo: 0.5 }]) {
      const plano = escenario({ ancho: 14, fondo: 14 });
      const portico = con(plano, { x: 7, y: 7, giro, ...cambios });
      expect(analizarPlano(plano).cruces).toEqual([]);
      expect(estaArmado(portico)).toBe(true);
    }
  });

  it.each([["anchoExterior", Number.NaN], ["anchoExterior", -2], ["anchoExterior", 1], ["alturaLibre", 0], ["torreAncho", 5], ["seccion", Number.NaN], ["x", Number.NaN]] as const)(
    "señala %s cuando vale %s y no toca el plano", (campo, valor) => {
      const plano = escenario(), antes = JSON.stringify(plano);
      const malo = { ...pedido, [campo]: valor };
      if (campo === "anchoExterior" && valor === 1) Object.assign(malo, { torreAncho: 0.4 });
      expect(errorDePortico(plano, malo)?.campo).toBe(campo);
      expect(() => crearPortico(plano, malo)).toThrow();
      expect(JSON.stringify(plano)).toBe(antes);
    });

  it("explica la diferencia de nivel si una torre queda fuera de la tarima", () => {
    const plano = escenario({ ladoIzquierdo: 5 });
    const error = errorDePortico(plano, { ...pedido, x: 1 });
    expect(error?.mensaje).toContain("pisos distintos");
    expect(errorDePortico(plano, { ...pedido, x: 2.6 })).toBeUndefined();
    // La base de la torre pisa el filo.
    expect(errorDePortico(plano, { ...pedido, x: 2.4 })?.mensaje).toContain("parte en un nivel");
  });

  it("fuera de la tarima apoya en el piso del recinto", () => {
    const plano = escenario({ adelante: 6 });
    const { izquierda, travesano } = con(plano, { y: -3 });
    expect(izquierda.z).toBeCloseTo(-0.65, 6);
    expect(travesano.z).toBeCloseTo(2.85, 6);
  });

  it("no permite que se salga del espacio", () => {
    expect(errorDePortico(escenario(), { ...pedido, x: 1 })?.mensaje).toContain("Falta espacio");
    expect(errorDePortico(escenario(), { ...pedido, anchoExterior: 12 })?.campo).toBe("anchoExterior");
  });

  it("editar conserva las piezas y deja el plano igual si hay un error", () => {
    const plano = escenario(), portico = con(plano);
    portico.travesano.notas = "Con faldón";
    const ids = plano.elementos.map(e => e.id);
    expect(editarPortico(plano, portico, { anchoExterior: 6, alturaLibre: 4 })).toBeUndefined();
    expect(plano.elementos.map(e => e.id)).toEqual(ids);
    expect(portico.travesano).toMatchObject({ ancho: 6, z: 4, notas: "Con faldón" });
    expect(estaArmado(portico)).toBe(true);
    const antes = JSON.stringify(plano);
    expect(editarPortico(plano, portico, { anchoExterior: 30 })).toBeDefined();
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("guardar y abrir conserva la unión, y un plano sin ella no la adquiere", () => {
    const plano = escenario();
    con(plano);
    const abierto = leerPlano(JSON.stringify(plano));
    expect(abierto.elementos).toEqual(plano.elementos);
    expect(porticosDe(abierto)).toHaveLength(1);
    const viejo = structuredClone(plano);
    for (const e of viejo.elementos) delete e.estructura;
    expect(porticosDe(leerPlano(JSON.stringify(viejo)))).toEqual([]);
  });

  it("rechaza una pieza de pórtico mal escrita", () => {
    const plano = escenario();
    con(plano);
    const roto = JSON.parse(JSON.stringify(plano));
    roto.elementos[0].estructura.pieza = "techo";
    expect(() => leerPlano(JSON.stringify(roto))).toThrow("estructura");
  });

  it("se mueve completo y rígido al cruzar el borde de la tarima, en planta y en 3D", () => {
    for (const con3d of [false, true]) {
      const plano = escenario({ adelante: 6 }), portico = con(plano);
      const { izquierda, derecha, travesano } = portico;
      if (con3d) arrastrarEn3d(plano, izquierda, [izquierda.x, -3, izquierda.z], izquierda.z);
      else mover(plano, travesano, 0, -7);
      expect(izquierda.y).toBeCloseTo(-3, 6);
      expect([izquierda.z, derecha.z]).toEqual([-0.65, -0.65]);
      expect(travesano.z).toBeCloseTo(2.85, 6);
      expect(estaArmado(portico)).toBe(true);
    }
  });

  it("arrastrar una pieza hacia arriba no desarma el pórtico", () => {
    const plano = escenario(), portico = con(plano);
    arrastrarEn3d(plano, portico.travesano, [5.5, 4, 9], portico.travesano.z);
    expect(portico.travesano).toMatchObject({ x: 5.5, z: 3.5 });
    expect(estaArmado(portico)).toBe(true);
  });

  it("cancelar un arrastre lo devuelve exactamente", () => {
    const plano = escenario({ adelante: 6 }), portico = con(plano), antes = JSON.stringify(plano);
    const posturas = capturarPosturas(plano, portico.derecha);
    arrastrarEn3d(plano, portico.derecha, [3, -2, 0], 0);
    restaurarPosturas(plano, posturas);
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("gira como unidad", () => {
    const plano = escenario({ ancho: 12, fondo: 12 }), portico = con(plano, { x: 6, y: 6 });
    expect(girarConCarga(plano, portico.izquierda, 90)).toBe(true);
    apoyarEnTarimas(plano, portico.izquierda);
    expect(estaArmado(portico)).toBe(true);
    expect(portico.travesano).toMatchObject({ x: 6, y: 6, giro: 90 });
  });

  it("una torre a cada lado del borde queda avisada, no separada", () => {
    const plano = escenario({ ladoIzquierdo: 5 }), portico = con(plano);
    mover(plano, portico.travesano, -4, 0);
    expect(estaArmado(portico)).toBe(true);
    expect(desnivelDeTorres(plano, portico)).toBeCloseTo(0.65, 6);
    expect(controles(plano)).toContain("portico-desnivel");
  });

  it("sube con una tarima que carga sus torres", () => {
    const plano = escenario(), tarima = { ...elementoNuevo("tarima", 5, 4), ancho: 6, fondo: 2, alto: 0.4, z: 0 };
    plano.elementos.push(tarima);
    const portico = con(plano);
    expect(portico.izquierda.z).toBeCloseTo(0.4, 6);
    const [x0, y0] = [tarima.x, tarima.y];
    tarima.y = 3;
    moverEnGrupo(plano, tarima, x0, y0);
    expect(portico.travesano.y).toBeCloseTo(3, 6);
    expect(estaArmado(portico)).toBe(true);
    plano.elementos = eliminarSeleccion(plano, new Set([tarima.id]));
    const despues = porticosDe(plano)[0];
    expect(despues.izquierda.z).toBe(0);
    expect(estaArmado(despues)).toBe(true);
  });

  it("al reducir el escenario pasa entero al borde", () => {
    const plano = escenario(), portico = con(plano, { x: 7 });
    expect(redimensionar(plano, () => { plano.ancho = 7; })).toBe(3);
    expect(estaArmado(portico)).toBe(true);
    leerPlano(JSON.stringify(plano));
  });

  it("al cambiar la altura de la tarima sigue apoyado en el piso", () => {
    const plano = escenario({ adelante: 6 }), portico = con(plano, { y: -3 });
    redimensionar(plano, () => { plano.alturaEscenario = 1.2; });
    expect(portico.izquierda.z).toBeCloseTo(-1.2, 6);
    expect(estaArmado(portico)).toBe(true);
  });

  it("la copia es otro pórtico, independiente del original", () => {
    const plano = escenario(), original = con(plano);
    const equipos = bloqueDeSeleccion(plano, new Set([original.travesano.id]));
    const copias = duplicarSeleccion(plano, equipos, ["a", "b", "c"])!;
    plano.elementos.push(...copias);
    const [uno, dos] = porticosDe(plano);
    expect(dos.id).not.toBe(uno.id);
    expect(dos.grupo).not.toBe(uno.grupo);
    expect(estaArmado(dos)).toBe(true);
    const antes = JSON.stringify(piezasDe(uno));
    expect(editarPortico(plano, dos, { alturaLibre: 5 })).toBeUndefined();
    mover(plano, dos.travesano, 0.2, 0);
    expect(JSON.stringify(piezasDe(uno))).toBe(antes);
    expect(porticosDe(leerPlano(JSON.stringify(plano)))).toHaveLength(2);
  });

  it("copiar una sola pieza no la une al pórtico original", () => {
    const plano = escenario(), { izquierda } = con(plano);
    const [copia] = duplicarSeleccion(plano, [izquierda], ["a"])!;
    expect(copia.estructura).toBeUndefined();
  });

  it("en espejo, la torre izquierda pasa a ser la derecha", () => {
    const plano = escenario({ ancho: 14 }), original = con(plano, { x: 3, giro: 20 });
    const copias = copiarEnEspejo(plano, piezasDe(original));
    plano.elementos.push(...copias);
    const copia = porticosDe(plano)[1];
    expect(copia.travesano.x).toBeCloseTo(11, 6);
    expect(copia.travesano.giro).toBe(340);
    expect(estaArmado(copia)).toBe(true);
    expect(copia.izquierda.etiqueta).toBe("Torre izq.");
    expect(() => copiarEnEspejo(plano, piezasDe(original))).toThrow("Ya hay");
  });

  it("separar deja tres truss sueltos en el mismo sitio", () => {
    const plano = escenario(), portico = con(plano), antes = plano.elementos.map(({ x, y, z }) => [x, y, z]);
    plano.elementos = separarPortico(plano, portico);
    expect(plano.elementos.map(({ x, y, z }) => [x, y, z])).toEqual(antes);
    expect(plano.elementos.every(e => !e.grupo && !e.estructura)).toBe(true);
    mover(plano, plano.elementos[0], 0, 1);
    expect(plano.elementos[1].y).toBe(4);
  });

  it("sacar las piezas del grupo también deshace el pórtico; agruparlo con otros equipos no", () => {
    const plano = escenario(), portico = con(plano), ids = new Set(plano.elementos.map(e => e.id));
    expect(agruparSeleccion(plano, ids).every(e => !e.estructura)).toBe(true);
    plano.elementos = agruparSeleccion(plano, ids, "Techo");
    expect(porticoDe(plano, plano.elementos.find(e => e.id === portico.travesano.id))?.grupo).toBe("Techo");
  });

  it("la revisión avisa si está incompleto o desarmado y lo puede corregir", () => {
    const plano = escenario(), portico = con(plano);
    expect(controles(plano).filter(c => c.startsWith("portico"))).toEqual([]);
    portico.travesano.z = 5;
    const hallazgo = revisarPlano(plano).find(h => h.control === "portico-desarmado")!;
    hallazgo.correccion!.aplicar(plano);
    expect(estaArmado(portico)).toBe(true);
    plano.elementos = plano.elementos.filter(e => e.id !== portico.izquierda.id);
    revisarPlano(plano).find(h => h.control === "portico-incompleto")!.correccion!.aplicar(plano);
    expect(controles(plano)).not.toContain("portico-incompleto");
  });

  it("asentar un pórtico ya apoyado no cambia nada", () => {
    const plano = escenario();
    con(plano);
    const antes = JSON.stringify(plano);
    asentarPorticos(plano);
    expect(JSON.stringify(plano)).toBe(antes);
  });
});
