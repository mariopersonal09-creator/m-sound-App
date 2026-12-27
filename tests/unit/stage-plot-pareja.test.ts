import { describe, expect, it } from "vitest";
import { crearSistemaPA, sistemasPA } from "../../frontend/stage-plot-conjuntos.ts";
import { conCajas, repartoDeCajas } from "../../frontend/stage-plot-line-array.ts";
import { elementoNuevo, inventarioPlano, leerPlano, planoNuevo, type Elemento, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { cambiarArreglo, editarArreglos, ladosDe, parejaDe, separarPareja, unirPareja } from "../../frontend/stage-plot-pareja.ts";
import { colgar, soporteDe } from "../../frontend/stage-plot-colgado.ts";
import { crearPortico, medidasInicialesPortico, porticosDe } from "../../frontend/stage-plot-portico.ts";
import { copiarEnEspejo, duplicarSeleccion, eliminarSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

/** Lado izquierdo con un arreglo de 6 cajas y un subgrave, copiado al derecho. */
function dosLados() {
  const plano: Plano = { ...planoNuevo(), ancho: 10, fondo: 8, ladoIzquierdo: 3, ladoDerecho: 3, elementos: [] };
  const pa: Elemento = { ...elementoNuevo("lineArray", -1.5, 1), etiqueta: "PA izq.", modeloComercial: "RCF HDL 6-A", rol: "principal", grupo: "PA izquierdo" };
  const sub: Elemento = { ...elementoNuevo("sub", -1.5, 2.5), etiqueta: "Sub izq.", modeloComercial: "RCF SUB 8004-AS", rol: "subs", grupo: "PA izquierdo" };
  pa.z = 4;
  plano.elementos.push(pa, sub);
  const copias = copiarEnEspejo(plano, [pa, sub]);
  plano.elementos.push(...copias);
  return { plano, izquierdo: pa, derecho: copias[0] };
}
const audio = (plano: Plano) => inventarioPlano(plano).find(g => g.grupo === "audio")!;
const cuenta = (plano: Plano) => Object.fromEntries(audio(plano).modelos.map(m => [m.tipo, m.unidades]));
const reparto = (plano: Plano) => repartoDeCajas(audio(plano).modelos.find(m => m.tipo === "lineArray")!.arreglos);

describe("PA a los dos lados", () => {
  it("duplicar al lado opuesto deja unidos los dos arreglos y se conserva al guardar", () => {
    const { plano, izquierdo, derecho } = dosLados();
    expect(parejaDe(plano, izquierdo)).toBe(derecho);
    expect(parejaDe(plano, derecho)).toBe(izquierdo);
    expect(derecho.etiqueta).toBe("PA der.");
    const abierto = leerPlano(JSON.stringify(plano));
    expect(parejaDe(abierto, abierto.elementos.find(e => e.id === izquierdo.id))?.id).toBe(derecho.id);
  });

  it("de 6 + 6 a 6 + 4 quedan 10 cajas, dos marcos y dos subgraves; al deshacer vuelven las 12", () => {
    const { plano, derecho } = dosLados();
    expect(cuenta(plano)).toEqual({ lineArray: 12, sub: 2 });
    expect(audio(plano).cantidad).toBe(14);
    const antes = JSON.stringify(plano);
    editarArreglos(plano, ladosDe(plano, derecho, false), a => conCajas(a, 4));
    expect(cuenta(plano)).toEqual({ lineArray: 10, sub: 2 });
    expect(audio(plano).cantidad).toBe(12);
    expect(audio(plano).modelos.filter(m => m.tipo === "lineArray")).toHaveLength(1);
    expect(reparto(plano)).toBe("2 arreglos (6 + 4 cajas) · 2 marcos de colgar");
    expect(cuenta(leerPlano(antes))).toEqual({ lineArray: 12, sub: 2 });
  });

  it("el cambio a los dos lados conserva la altura del borde superior de cada uno", () => {
    const { plano, izquierdo, derecho } = dosLados();
    derecho.z += 0.5;
    const bordes = [izquierdo, derecho].map(e => e.z + e.alto);
    editarArreglos(plano, ladosDe(plano, izquierdo, true), a => conCajas(a, 4));
    expect(cuenta(plano).lineArray).toBe(8);
    [izquierdo, derecho].forEach((e, i) => expect(e.z + e.alto).toBeCloseTo(bordes[i], 2));
    expect(izquierdo.arreglo).toEqual(derecho.arreglo);
    expect(izquierdo.arreglo).not.toBe(derecho.arreglo);
  });

  it("si un lado no admite el cambio, ninguno cambia", () => {
    const { plano, izquierdo, derecho } = dosLados();
    editarArreglos(plano, [derecho], a => conCajas(a, 4));
    const antes = JSON.stringify(plano);
    expect(() => editarArreglos(plano, ladosDe(plano, izquierdo, true), a => {
      if (a.cajas === 4) throw new Error("No cabe.");
      return conCajas(a, 8);
    })).toThrow("PA der.: No cabe. No cambió ninguno de los dos lados.");
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("colgados de su pórtico, los dos lados siguen enganchados al cambiar las cajas", () => {
    const plano: Plano = { ...planoNuevo(), ancho: 20, fondo: 8, rejilla: false, elementos: [] };
    plano.elementos.push(...crearPortico(plano, { ...medidasInicialesPortico, anchoExterior: 4, alturaLibre: 6, x: 4, y: 4, giro: 0 }));
    const travesano = porticosDe(plano)[0].travesano, pa = elementoNuevo("lineArray", 4, 4);
    expect(colgar(plano, pa, travesano)).toBeUndefined();
    plano.elementos.push(pa);
    plano.elementos.push(...copiarEnEspejo(plano, [...plano.elementos]));
    const lados = ladosDe(plano, pa, true);
    expect(lados).toHaveLength(2);
    const borde = pa.z + pa.alto;
    editarArreglos(plano, lados, a => conCajas(a, 8));
    for (const lado of lados) {
      expect(soporteDe(plano, lado)).toBeDefined();
      expect(lado.z + lado.alto).toBeCloseTo(borde, 2);
    }
    expect(soporteDe(plano, lados[0])).not.toBe(soporteDe(plano, lados[1]));
  });

  it("un plano anterior no adquiere pareja al abrirse, y se puede unir y separar", () => {
    const plano = planoNuevo();
    const [a, b, c] = [1, 2, 3].map(x => elementoNuevo("lineArray", x, 1));
    plano.elementos.push(a, b, c);
    const abierto = leerPlano(JSON.stringify(plano));
    expect(abierto.elementos.some(e => "parejaDe" in e)).toBe(false);
    unirPareja(plano, a, b);
    unirPareja(plano, a, c);
    expect(parejaDe(plano, a)).toBe(c);
    expect("parejaDe" in b).toBe(false);
    separarPareja(plano, c);
    expect(plano.elementos.some(e => "parejaDe" in e)).toBe(false);
    expect(() => unirPareja(plano, a, a)).toThrow();
  });

  it("si falta el otro lado se edita solo, y una unión de un solo sentido no vale", () => {
    const { plano, izquierdo, derecho } = dosLados();
    plano.elementos = eliminarSeleccion(plano, new Set([derecho.id]));
    expect(ladosDe(plano, izquierdo, true)).toEqual([izquierdo]);
    const otro = elementoNuevo("lineArray", 5, 1);
    plano.elementos.push(otro);
    izquierdo.parejaDe = otro.id;
    expect(parejaDe(plano, izquierdo)).toBeUndefined();
  });

  it("duplicar los dos lados forma otra pareja; copiar uno ya unido no roba la suya", () => {
    const { plano, izquierdo, derecho } = dosLados();
    const copias = duplicarSeleccion(plano, [izquierdo, derecho], ["n1", "n2"])!;
    expect(copias.map(e => e.parejaDe)).toEqual(["n2", "n1"]);
    derecho.y += 2;
    const sola = copiarEnEspejo(plano, [izquierdo])[0];
    expect(sola.parejaDe).toBeUndefined();
    expect(parejaDe(plano, izquierdo)).toBe(derecho);
  });

  it("los sistemas de PA con line array nacen unidos", () => {
    const plano = { ...planoNuevo(), ancho: 10, ladoIzquierdo: 3, ladoDerecho: 3 };
    for (const sistema of sistemasPA) {
      const elementos = crearSistemaPA(sistema, plano), arreglos = elementos.filter(e => e.arreglo);
      expect(arreglos).toHaveLength(sistema.arreglo ? 2 : 0);
      if (arreglos.length) expect(parejaDe({ elementos }, arreglos[0])).toBe(arreglos[1]);
    }
  });

  it("el inventario separa cajas genéricas de distinto tamaño, y solo cuenta marcos en lo volado", () => {
    const plano = planoNuevo(), a = elementoNuevo("lineArray", 1, 1), b = elementoNuevo("lineArray", 4, 1);
    plano.elementos.push(a, b);
    cambiarArreglo(plano, b, { ...b.arreglo!, montaje: "apilado" });
    expect(reparto(plano)).toBe("2 arreglos (6 + 6 cajas) · 1 marco de colgar");
    expect(repartoDeCajas([a.arreglo!, b.arreglo!], "en")).toBe("2 arrays (6 + 6 boxes) · 1 flying frame");
    cambiarArreglo(plano, b, { ...b.arreglo!, caja: { ...b.arreglo!.caja, ancho: 1 } });
    expect(audio(plano).modelos.map(m => m.unidades)).toEqual([6, 6]);
  });

  it("la comparación de versiones nombra la unión", () => {
    const { plano, izquierdo } = dosLados(), antes = leerPlano(JSON.stringify(plano));
    separarPareja(plano, izquierdo);
    expect(compararPlanos(antes, plano).join(" ")).toContain("line array del otro lado");
  });
});
