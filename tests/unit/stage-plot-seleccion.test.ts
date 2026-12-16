import { describe, expect, it } from "vitest";
import { elementoNuevo, leerPlano, MAX_ELEMENTOS, planoNuevo, type Elemento } from "../../frontend/stage-plot-modelo.ts";
import { agruparSeleccion, bloqueDeSeleccion, duplicarSeleccion, eliminarSeleccion, moverSeleccion, ordenarSeleccion, unidadesDeSeleccion } from "../../frontend/stage-plot-seleccion.ts";

const ids = (...equipos: Elemento[]) => new Set(equipos.map(equipo => equipo.id));
const caja = (x: number, y: number, cambios: Partial<Elemento> = {}): Elemento =>
  ({ ...elementoNuevo("pa", x, y), ancho: 1, fondo: 1, ...cambios });
const escenario = (...elementos: Elemento[]) => ({ ...planoNuevo(), elementos });

describe("selección múltiple de equipos", () => {
  it("mueve la tarima girada, su carga y los integrantes del grupo de la carga como una sola unidad", () => {
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 4, fondo: 1, giro: 90 };
    const carga = caja(5, 4.4, { grupo: "PA", z: tarima.alto });
    const pareja = caja(7, 2, { grupo: "PA" });
    const foco = caja(2, 2);
    const plano = escenario(tarima, carga, pareja, foco);
    expect(unidadesDeSeleccion(plano, ids(carga, tarima, foco))).toHaveLength(2);
    expect(bloqueDeSeleccion(plano, ids(tarima), false)).toEqual([tarima]);
    const cambio = moverSeleccion(plano, ids(tarima, foco), [10, 0]);
    expect(cambio.map(({ x, z }) => [x, z])).toEqual([[7.5, 0], [7.5, 0.3], [9.5, 0], [4.5, 0]]);
    expect(plano.elementos.map(equipo => equipo.x)).toEqual([5, 5, 7, 2]);
  });

  it("mantiene una huella girada dentro y permite corregir equipos antiguos que sobresalen", () => {
    const rotado = caja(3, 3, { ancho: 2, giro: 90 });
    const fuera = caja(0, 3);
    const plano = escenario(rotado, fuera);
    expect(moverSeleccion(plano, ids(rotado), [0, 10])[0].y).toBe(5);
    expect(moverSeleccion(plano, ids(fuera, rotado), [-1, 0])).toEqual([]);
    expect(moverSeleccion(plano, ids(fuera, rotado), [1, 0]).map(equipo => equipo.x)).toEqual([4, 1]);
  });

  it("recalcula el apoyo al mover solo la carga y conserva alturas manuales", () => {
    const tarima = elementoNuevo("tarima", 5, 3);
    const carga = caja(5, 3, { z: tarima.alto });
    const elevada = caja(4.5, 3, { z: 2 });
    expect(moverSeleccion(escenario(tarima, carga, elevada), ids(carga, elevada), [3, 0]).map(equipo => equipo.z)).toEqual([0, 2]);
  });

  it.each([["izquierda", "x", 1.5], ["centro", "x", 5], ["derecha", "x", 8.5], ["frente", "y", 1.5], ["fondo", "y", 5.5]] as const)(
    "alinea por %s", (orden, eje, esperado) => {
      const a = caja(2, 2), b = caja(8, 5);
      const posturas = ordenarSeleccion(escenario(a, b), ids(a, b), orden)!;
      const valores = [a, b].map(e => (posturas.find(p => p.id === e.id) ?? e)[eje]);
      const centros = orden === "centro";
      const bordeMenor = orden === "izquierda" || orden === "frente";
      expect(valores.map(valor => valor + (centros ? 0 : bordeMenor ? -0.5 : 0.5))).toEqual([esperado, esperado]);
    },
  );

  it("deja espacios iguales entre huellas de distintos tamaños sin variar los extremos", () => {
    const a = caja(1, 2), b = caja(4, 2, { ancho: 2 }), c = caja(8, 2);
    const resultado = ordenarSeleccion(escenario(a, b, c), ids(a, b, c), "x")!;
    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({ id: b.id, x: 4.5 });
    expect(ordenarSeleccion(escenario(a, b), ids(a, b), "x")).toBeUndefined();
    const abajo = caja(4, 1), medio = caja(4, 2, { fondo: 2 }), arriba = caja(4, 5);
    expect(ordenarSeleccion(escenario(abajo, medio, arriba), ids(abajo, medio, arriba), "y")?.[0]).toMatchObject({ id: medio.id, y: 3 });
  });

  it("alinea la tarima y el grupo de su carga sin alterar sus distancias internas", () => {
    const referencia = caja(2, 1);
    const tarima = elementoNuevo("tarima", 5, 4);
    const carga = caja(5, 4, { z: tarima.alto, grupo: "PA" });
    const pareja = caja(7, 4.5, { grupo: "PA" });
    const plano = escenario(referencia, tarima, carga, pareja);
    const alineados = ordenarSeleccion(plano, ids(referencia, tarima, carga), "frente")!;
    expect(alineados.map(({ id, x, y, z }) => [id, x, y, z])).toEqual([
      [tarima.id, 5, 1.4, 0], [carga.id, 5, 1.4, 0.3], [pareja.id, 7, 1.9, 0],
    ]);
  });

  it("rechaza la operación completa si la huella alineada quedaría por fuera o si falta espacio", () => {
    const a = caja(0.6, 2), b = caja(2, 3, { ancho: 2.8 }), c = caja(3, 2, { ancho: 3 });
    a.x = 0;
    const plano = escenario(a, b, c);
    expect(ordenarSeleccion(plano, ids(a, b), "izquierda")).toBeUndefined();
    expect(ordenarSeleccion(plano, ids(a, b, c), "x")).toBeUndefined();
    expect([a.x, b.x, c.x]).toEqual([0, 2, 3]);
  });

  it("reagrupa equipos sin introducir campos ni cambiar el plano de origen", () => {
    const a = caja(2, 2, { grupo: "Anterior" }), b = caja(4, 3);
    const plano = escenario(a, b);
    const elementos = agruparSeleccion(plano, ids(a, b), "Nuevo");
    expect(leerPlano(JSON.stringify({ ...plano, elementos })).elementos.map(e => e.grupo)).toEqual(["Nuevo", "Nuevo"]);
    expect(a.grupo).toBe("Anterior");
  });

  it("duplica grupos y cargas con otro nombre de grupo, IDs nuevos y sin canales repetidos", () => {
    const tarima = elementoNuevo("tarima", 5, 3);
    const carga = caja(5, 3, { grupo: "PA", z: tarima.alto, entradas: [{ canal: 1, senal: "PA" }] });
    const pareja = caja(3, 2, { grupo: "PA" });
    const plano = escenario(tarima, carga, pareja);
    const copias = duplicarSeleccion(plano, bloqueDeSeleccion(plano, ids(tarima)), ["a", "b", "c"])!;
    expect(copias.map(e => e.id)).toEqual(["a", "b", "c"]);
    expect(copias[1].grupo).toBe(copias[2].grupo);
    expect(copias[1].grupo).not.toBe("PA");
    expect(copias[1].entradas).toEqual([]);
    expect(copias[1].z).toBe(tarima.alto);
    expect(copias[1].x).toBe(copias[0].x);
    expect(leerPlano(JSON.stringify({ ...plano, elementos: [...plano.elementos, ...copias] })).elementos).toHaveLength(6);
    expect(duplicarSeleccion(escenario(...Array.from({ length: MAX_ELEMENTOS }, () => caja(3, 3))), [carga], ["nueva"])).toBeUndefined();
  });

  it("al eliminar una tarima, su carga sigue en el plano y baja al siguiente apoyo", () => {
    const alta = { ...elementoNuevo("tarima", 5, 3), alto: 0.6 };
    const baja = elementoNuevo("tarima", 5, 3);
    const carga = caja(5, 3, { z: alta.alto });
    const plano = escenario(alta, baja, carga);
    expect(eliminarSeleccion(plano, ids(alta)).map(e => e.z)).toEqual([0, 0.3]);
    expect(eliminarSeleccion(plano, ids(alta, baja))[0].z).toBe(0);
    expect(eliminarSeleccion(plano, ids(alta, carga))).toEqual([baja]);
    expect(carga.z).toBe(0.6);
  });
});
