import { describe, expect, it } from "vitest";
import {
  aplicarArreglo, arregloInicial, clonarArreglo, conCajas, etiquetaConRol, geometriaArreglo, leerAngulos, leerArreglo, rolesDe, rolesPA,
} from "../../frontend/stage-plot-line-array.ts";
import { piezasLineArray } from "../../frontend/stage-plot-line-array-3d.ts";
import { encuadresDetalle } from "../../frontend/stage-plot-primer-plano.ts";
import { elementoNuevo, inventarioPlano, leerPlano, planoNuevo, tipos } from "../../frontend/stage-plot-modelo.ts";
import { catalogoComercial, medidasDeFabricante, nombreComercial } from "../../frontend/stage-plot-marcas.ts";
import { duplicarSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { encajeDeMezcla } from "../../frontend/stage-plot-revision.ts";
import { calcularRetardos } from "../../frontend/stage-plot-colocacion.ts";

const caja = { ancho: 0.7, alto: 0.3, fondo: 0.45 };

describe("geometría del line array", () => {
  it.each(["volado", "apilado"] as const)("el detalle del arreglo %s sigue el orden de sus cajas", montaje => {
    const e = elementoNuevo("lineArray", 5, 3);
    for (const n of [1, 6, 4]) {
      e.arreglo = arregloInicial(montaje, n);
      aplicarArreglo(e);
      const antes = JSON.stringify(e);
      const { piezas, tomas } = encuadresDetalle(e, false);
      expect(piezas.filter(p => p.detalleArreglo === "puente")).toHaveLength(n - 1);
      expect(piezas.filter(p => p.frente === "rejilla")).toHaveLength(n);
      expect(piezas.every(p => p.vertices.every(v => v.every(Number.isFinite)))).toBe(true);
      expect(tomas.some(t => t.nombre === "Marco")).toBe(montaje === "volado");
      expect(tomas.some(t => t.nombre === "Puente")).toBe(n > 1);
      expect(tomas.some(t => t.nombre === "Herrajes")).toBe(true);
      expect(JSON.stringify(e)).toBe(antes);
    }
  });

  it("con ángulos en cero es una columna recta de cajas", () => {
    const g = geometriaArreglo({ montaje: "volado", cajas: 4, caja, angulos: [0, 0, 0], inclinacion: 0 });
    expect(g.alto).toBeCloseTo(1.2, 6);
    expect(g.fondo).toBeCloseTo(0.45, 6);
    expect(g.ancho).toBe(0.7);
    expect(g.apertura).toBe(0);
    // La primera caja de un volado es la de arriba y mira al público (−y).
    expect(g.cajas[0].frenteArriba[1]).toBeCloseTo(1.2, 6);
    expect(g.cajas[0].frenteArriba[0]).toBeLessThan(g.cajas[0].fondoArriba[0]);
  });

  it("al abrir ángulos la curva baja hacia el público, se acorta y gana fondo", () => {
    const recto = geometriaArreglo({ montaje: "volado", cajas: 8, caja, angulos: Array(7).fill(0), inclinacion: 0 });
    const curvo = geometriaArreglo({ montaje: "volado", cajas: 8, caja, angulos: [1, 2, 3, 4, 5, 6, 8], inclinacion: 0 });
    expect(curvo.apertura).toBe(29);
    expect(curvo.alto).toBeLessThan(recto.alto);
    expect(curvo.fondo).toBeGreaterThan(recto.fondo);
    expect(curvo.cajas.at(-1)!.inclinacion).toBe(29);
    // Curva en J: la caja de abajo apunta hacia el piso y su frente se recoge detrás del de la primera (y mayor).
    expect(curvo.cajas.at(-1)!.frenteAbajo[0]).toBeGreaterThan(curvo.cajas[0].frenteArriba[0]);
  });

  it("las cajas vecinas comparten la unión: no se cruzan por detrás", () => {
    const g = geometriaArreglo({ montaje: "volado", cajas: 3, caja, angulos: [10, 10], inclinacion: 5 });
    for (let i = 0; i + 1 < g.cajas.length; i++) {
      expect(g.cajas[i].frenteAbajo[0]).toBeCloseTo(g.cajas[i + 1].frenteArriba[0], 6);
      expect(g.cajas[i].frenteAbajo[1]).toBeCloseTo(g.cajas[i + 1].frenteArriba[1], 6);
      expect(g.cajas[i].fondoAbajo[0]).toBeCloseTo(g.cajas[i + 1].fondoArriba[0], 6);
      expect(g.cajas[i].fondoAbajo[1]).toBeCloseTo(g.cajas[i + 1].fondoArriba[1], 6);
    }
  });

  it("apilado: la primera caja es la de abajo y la curva sube", () => {
    const g = geometriaArreglo({ montaje: "apilado", cajas: 3, caja, angulos: [5, 5], inclinacion: 0 });
    expect(g.cajas[0].frenteAbajo[1]).toBeCloseTo(0, 6);
    expect(g.cajas[2].inclinacion).toBe(-10);
    expect(g.cajas[2].frenteArriba[1]).toBeGreaterThan(g.cajas[0].frenteArriba[1]);
  });

  it("la huella queda centrada en el equipo", () => {
    const g = geometriaArreglo(arregloInicial());
    const ys = g.cajas.flatMap(c => [c.frenteArriba[0], c.frenteAbajo[0], c.fondoArriba[0], c.fondoAbajo[0]]);
    expect(Math.min(...ys)).toBeCloseTo(-g.fondo / 2, 6);
    expect(Math.max(...ys)).toBeCloseTo(g.fondo / 2, 6);
  });

  it("las piezas 3D caben en la huella y el alto del equipo, salvo el bumper encima", () => {
    const e = elementoNuevo("lineArray", 5, 3);
    const piezas = piezasLineArray(e.arreglo!);
    const vertices = piezas.flatMap(p => p.vertices);
    expect(Math.max(...vertices.map(v => Math.abs(v[0])))).toBeLessThanOrEqual(e.ancho / 2 * 1.02 + 0.013);
    expect(Math.max(...vertices.map(v => Math.abs(v[1])))).toBeLessThanOrEqual(e.fondo / 2 + 0.01);
    expect(Math.min(...vertices.map(v => v[2]))).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.max(...vertices.map(v => v[2]))).toBeLessThanOrEqual(e.alto + 0.07);
    expect(piezas.filter(p => p.frente === "rejilla")).toHaveLength(e.arreglo!.cajas);
  });
});

describe("edición del arreglo", () => {
  it("cambiar la cantidad de cajas conserva los ángulos y repite el último", () => {
    const a = { ...arregloInicial("volado", 3), angulos: [2, 4] };
    expect(conCajas(a, 5).angulos).toEqual([2, 4, 4, 4]);
    expect(conCajas(a, 2).angulos).toEqual([2]);
    expect(conCajas(a, 1).angulos).toEqual([]);
    expect(conCajas(a, 99).cajas).toBe(24);
  });

  it("lee ángulos con espacios, punto y coma y coma decimal", () => {
    expect(leerAngulos("1 2,5; 3°", 3)).toEqual([1, 2.5, 3]);
    expect(() => leerAngulos("1 2", 3)).toThrow(/3 ángulos/);
    expect(() => leerAngulos("1 20", 2)).toThrow(/entre 0° y 15°/);
  });

  it("el elemento nuevo cuelga con el borde superior a 6 m y toma la huella del arreglo", () => {
    const e = elementoNuevo("lineArray", 5, 3);
    expect(e.arreglo?.cajas).toBe(6);
    expect(e.z + e.alto).toBeCloseTo(6, 5);
    const g = geometriaArreglo(e.arreglo!);
    expect([e.ancho, e.fondo, e.alto]).toEqual([g.ancho, g.fondo, g.alto]);
  });

  it("duplicar un line array no comparte la lista de ángulos con el original", () => {
    const plano = planoNuevo();
    const e = elementoNuevo("lineArray", 3, 3);
    plano.elementos.push(e);
    const [copia] = duplicarSeleccion(plano, [e], ["copia"])!;
    copia.arreglo!.angulos[0] = 9;
    expect(e.arreglo!.angulos[0]).not.toBe(9);
    expect(clonarArreglo(e.arreglo!)).toEqual(e.arreglo);
  });
});

describe("guardado y reapertura", () => {
  const guardar = (plano: ReturnType<typeof planoNuevo>) => JSON.stringify(plano);

  it("conserva el arreglo, el rol y la orientación, y recalcula las medidas", () => {
    const plano = planoNuevo();
    const e = elementoNuevo("lineArray", 2, 1);
    e.arreglo = conCajas(e.arreglo!, 10);
    aplicarArreglo(e);
    e.giro = -12;
    e.rol = "principal";
    const delay = elementoNuevo("pa", 8, 1);
    delay.rol = "delay";
    plano.elementos.push(e, delay);
    const texto = guardar(plano).replace(/"alto":\s*[\d.]+/, '"alto":9');
    const leido = leerPlano(texto);
    const la = leido.elementos[0];
    expect(la.arreglo).toEqual(e.arreglo);
    expect(la.rol).toBe("principal");
    expect(la.giro).toBe(-12);
    expect(la.alto).toBeCloseTo(e.alto, 6);
    expect(leido.elementos[1].rol).toBe("delay");
  });

  it("rechaza un line array sin configuración, ángulos fuera de rango o un rol que no corresponde", () => {
    const plano = planoNuevo();
    const e = elementoNuevo("lineArray", 2, 1);
    plano.elementos.push(e);
    const sinArreglo = JSON.parse(guardar(plano));
    delete sinArreglo.elementos[0].arreglo;
    expect(() => leerPlano(JSON.stringify(sinArreglo))).toThrow(/configuración del line array/);
    const angulo = JSON.parse(guardar(plano));
    angulo.elementos[0].arreglo.angulos[0] = 30;
    expect(() => leerPlano(JSON.stringify(angulo))).toThrow(/ángulo 1/);
    const rol = JSON.parse(guardar(plano));
    rol.elementos[0].rol = "cuna";
    expect(() => leerPlano(JSON.stringify(rol))).toThrow(/rol/);
    const ajeno = JSON.parse(guardar(plano));
    ajeno.elementos[0].tipo = "pa";
    expect(() => leerPlano(JSON.stringify(ajeno))).toThrow(/solo un line array/);
  });

  it("valida el arreglo campo por campo", () => {
    expect(() => leerArreglo({ montaje: "volado", cajas: 2, caja, angulos: [1, 2], inclinacion: 0 }, "E")).toThrow(/un ángulo por cada unión/);
    expect(() => leerArreglo({ montaje: "suelto", cajas: 2, caja, angulos: [1], inclinacion: 0 }, "E")).toThrow(/volado o apilado/);
  });
});

describe("roles y mezclas", () => {
  it("cada tipo ofrece solo sus roles", () => {
    expect(rolesDe("pa")).toContain("frontFill");
    expect(rolesDe("lineArray")).toContain("principal");
    expect(rolesDe("sub")).toEqual(["subs", "drumFill"]);
    expect(rolesDe("monitor")).toContain("cuna");
    expect(rolesDe("inEar")).toEqual(["inEar"]);
    expect(rolesDe("guitarra")).toEqual([]);
    expect(Object.keys(rolesPA)).toEqual(expect.arrayContaining(["principal", "subs", "frontFill", "outFill", "delay", "sideFill", "drumFill", "cuna", "inEar"]));
  });

  it("la etiqueta toma el nombre del rol solo si no se escribió a mano", () => {
    expect(etiquetaConRol("Caja PA", ["Caja PA"], "frontFill", "Caja PA")).toBe("Front fill");
    expect(etiquetaConRol("Front fill", ["Caja PA", "Front fill"], "delay", "Caja PA")).toBe("Delay");
    expect(etiquetaConRol("Front fill", ["Caja PA", "Front fill"], undefined, "Caja PA")).toBe("Caja PA");
    expect(etiquetaConRol("FF centro", ["Caja PA"], "frontFill", "Caja PA")).toBe("FF centro");
  });

  it("las mezclas de PA aceptan el line array y rechazan equipos que no reproducen esa mezcla", () => {
    const la = elementoNuevo("lineArray", 1, 1), sub = elementoNuevo("sub", 1, 1), pa = elementoNuevo("pa", 1, 1);
    expect(encajeDeMezcla("principal", la)).toBe("altavoz");
    expect(encajeDeMezcla("delay", la)).toBe("altavoz");
    expect(encajeDeMezcla("frontfill", pa)).toBe("altavoz");
    expect(encajeDeMezcla("subs", sub)).toBe("altavoz");
    expect(encajeDeMezcla("subs", la)).toBeUndefined();
    expect(encajeDeMezcla("drumfill", sub)).toBe("altavoz");
  });

  it("guarda una mezcla de delay vinculada a una caja", () => {
    const plano = planoNuevo();
    const delay = elementoNuevo("pa", 5, 3);
    plano.elementos.push(delay);
    plano.salidas = [{ id: "s1", nombre: "Delay 1", tipo: "delay", destino: "Torre FOH", elementoId: delay.id, notas: "" }];
    const leido = leerPlano(JSON.stringify(plano));
    expect(leido.salidas?.[0]).toMatchObject({ tipo: "delay", elementoId: delay.id });
  });

  it("un line array puede ser la referencia de retardos", () => {
    const plano = planoNuevo();
    const la = elementoNuevo("lineArray", 1, 1);
    const delay = elementoNuevo("pa", 1, 5);
    delay.grupo = "Delays";
    delay.z = la.z;
    plano.elementos.push(la, delay);
    plano.retardos = { referencia: la.id, grupo: "Delays", temperatura: 20, margenMs: 0 };
    const [fila] = calcularRetardos(plano);
    expect(fila.distancia).toBeCloseTo(4, 6);
    expect(() => leerPlano(JSON.stringify(plano))).not.toThrow();
  });
});

describe("catálogo", () => {
  it("el tipo line array se encuentra con «line array» y «arreglo»", () => {
    expect(tipos.lineArray.nombre).toBe("Line array");
  });

  it("los modelos de PA traen medidas de fabricante y la ficha de su sitio oficial", () => {
    for (const nombre of ["RCF HDL 20-A", "NEXO GEO M10", "RCF SUB 8006-AS"]) {
      const ficha = catalogoComercial.find(f => nombreComercial(f) === nombre);
      expect(ficha, nombre).toBeDefined();
      expect(ficha!.ficha).toMatch(/^https:\/\/www\.(rcf\.it|nexo-sa\.com)\//);
      expect(medidasDeFabricante[nombre]).toBeDefined();
    }
    expect(medidasDeFabricante["RCF HDL 20-A"]).toEqual({ ancho: 0.705, alto: 0.294, fondo: 0.445 });
  });

  it("el inventario cuenta las cajas del arreglo", () => {
    const plano = planoNuevo();
    plano.elementos.push(elementoNuevo("lineArray", 1, 1));
    const audio = inventarioPlano(plano).find(g => g.grupo === "audio")!;
    expect(audio.modelos[0]).toMatchObject({ nombre: "Line array", unidades: 6 });
  });
});
