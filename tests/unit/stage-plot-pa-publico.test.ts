import { afterEach, describe, expect, it } from "vitest";
import { dimensionesDelPlano, rotuloFrente, usarUnidad, conUnidad } from "../../frontend/stage-plot-lienzo.ts";
import { arregloInicial, detalleArreglo, type RolPA } from "../../frontend/stage-plot-line-array.ts";
import { elementoNuevo, espacioQueTapaPublico, planoNuevo, rectangulosPublico, type Elemento, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { envolventeConvexa, pisaPoligono } from "../../frontend/stage-plot-zonas-3d.ts";

const equipo = (id: string, tipo: Tipo, x: number, y: number, extra: Partial<Elemento> = {}): Elemento => ({ ...elementoNuevo(tipo, x, y), id, etiqueta: id, ...extra });
const plano = (elementos: Elemento[], extra: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ...extra, elementos });
const de = (p: Plano, control: string) => revisarPlano(p).filter(h => h.control === control);
const rol = (r: RolPA) => ({ rol: r });

describe("revisión del PA con line arrays y roles", () => {
  const lados = { ladoIzquierdo: 3, ladoDerecho: 3 };

  it("avisa si los line arrays no quedan en espejo o están todos a un lado", () => {
    expect(de(plano([equipo("i", "lineArray", -1, .5), equipo("d", "lineArray", 11, .5)], lados), "pa-asimetrico")).toEqual([]);
    expect(de(plano([equipo("i", "lineArray", -1, .5), equipo("d", "lineArray", 11, 3)], lados), "pa-asimetrico")).toHaveLength(1);
    expect(de(plano([equipo("i", "lineArray", -1, .5), equipo("d", "lineArray", -1, 2)], lados), "pa-asimetrico")).toHaveLength(1);
  });

  it("no cuenta como PA principal un front fill o un side fill, por rol o por mezcla", () => {
    const base = [equipo("i", "pa", 1, 1), equipo("d", "pa", 9, 1)];
    expect(de(plano([...base, equipo("ff", "pa", 4, .4, rol("frontFill"))]), "pa-asimetrico")).toEqual([]);
    expect(de(plano([...base, equipo("sf", "pa", .5, 3, rol("sideFill"))]), "pa-asimetrico")).toEqual([]);
    const conMezcla = plano([...base, equipo("ff", "pa", 4, .4)], { salidas: [{ id: "s", nombre: "FF", tipo: "frontfill", elementoId: "ff" } as NonNullable<Plano["salidas"]>[number]] });
    expect(de(conMezcla, "pa-asimetrico")).toEqual([]);
  });

  it("empareja bien varias cajas por lado aunque se hayan agregado en otro orden", () => {
    const p = plano([equipo("la-i", "lineArray", 1, 1), equipo("pa-i", "pa", 2, 1), equipo("pa-d", "pa", 8, 1), equipo("la-d", "lineArray", 9, 1)]);
    expect(de(p, "pa-asimetrico")).toEqual([]);
  });

  it("avisa de la voz delante de un line array y sigue el giro de la caja", () => {
    expect(de(plano([equipo("la", "lineArray", 1, 3), equipo("voz", "voz", 1, 1)]), "voz-delante-del-pa")).toHaveLength(1);
    expect(de(plano([equipo("la", "lineArray", 1, 3, { giro: 180 }), equipo("voz", "voz", 1, 1)]), "voz-delante-del-pa")).toEqual([]);
    expect(de(plano([equipo("sf", "pa", .5, 3, { giro: 90, ...rol("sideFill") }), equipo("voz", "voz", 5, 3)]), "voz-delante-del-pa")).toEqual([]);
  });

  it("un side fill con rol monitorea, sea monitor o caja PA; un front fill no", () => {
    for (const tipo of ["monitor", "pa"] as const) {
      const p = plano([equipo("sf", tipo, .5, 3, { giro: 90, ...rol("sideFill") }), equipo("voz", "voz", 5, 3)]);
      for (const control of ["sin-monitores", "musico-sin-monitor", "monitor-sin-musico"]) expect(de(p, control)).toEqual([]);
    }
    const p = plano([equipo("ff", "monitor", 5, .3, rol("frontFill")), equipo("voz", "voz", 5, 3)]);
    expect(de(p, "sin-monitores")).toHaveLength(1);
    expect(de(p, "monitor-no-apunta")).toEqual([]);
  });
});

describe("revisión del PA según la forma del público", () => {
  it("lateral: el espejo va entre el frente y el fondo, para los dos lados", () => {
    for (const [ladoPublico, x, giro] of [[undefined, 9, 90], ["izquierda", 1, -90]] as const) {
      const zona = { publico: 20, formaPublico: "lateral" as const, ...(ladoPublico ? { ladoPublico } : {}) };
      expect(de(plano([equipo("a", "pa", x, 1, { giro }), equipo("b", "pa", x, 5, { giro })], zona), "pa-asimetrico")).toEqual([]);
      expect(de(plano([equipo("a", "pa", x, 1, { giro }), equipo("b", "pa", x, 2, { giro })], zona), "pa-asimetrico")).toHaveLength(1);
    }
  });

  it("alrededor: no exige espejo", () => {
    expect(de(plano([equipo("a", "pa", 1, 1), equipo("b", "pa", 2, 5, { giro: 180 })], { publico: 20, formaPublico: "alrededor" }), "pa-asimetrico")).toEqual([]);
  });
});

describe("público sin sitio por el espacio alrededor", () => {
  it("lo detecta en cada forma y propone una distancia que sí deja público", () => {
    const casos: Partial<Plano>[] = [{ publico: 3, adelante: 3 }, { publico: 2, formaPublico: "lateral", ladoDerecho: 3 },
      { publico: 2, formaPublico: "lateral", ladoPublico: "izquierda", ladoIzquierdo: 4 }, { publico: 5, formaPublico: "alrededor", adelante: 1, atras: 6 }];
    for (const zona of casos) {
      const p = plano([], zona), [hallazgo] = de(p, "publico-sin-sitio");
      expect(hallazgo).toBeDefined();
      hallazgo.correccion!.aplicar(p);
      expect(espacioQueTapaPublico(p)).toBe(0);
      expect(rectangulosPublico(p)).toHaveLength(zona.formaPublico === "alrededor" ? 4 : 1);
    }
    expect(de(plano([], { publico: 20, adelante: 3 }), "publico-sin-sitio")).toEqual([]);
    expect(de(plano([], { publico: 2, formaPublico: "lateral", ladoIzquierdo: 3 }), "publico-sin-sitio")).toEqual([]);
  });

  it("las medidas del plano no anuncian un público que no existe", () => {
    expect(dimensionesDelPlano(plano([], { publico: 3, adelante: 3 }))).not.toContain("público");
  });
});

describe("rótulos y documentos", () => {
  afterEach(() => usarUnidad("m"));

  it("con público lateral el frente no dice PÚBLICO", () => {
    expect(rotuloFrente(plano([]))).toBe("FRENTE · PÚBLICO");
    expect(rotuloFrente(plano([], { publico: 20 }))).toBe("FRENTE · PÚBLICO");
    expect(rotuloFrente(plano([], { publico: 20, formaPublico: "alrededor" }))).toBe("FRENTE · PÚBLICO");
    expect(rotuloFrente(plano([], { publico: 20, formaPublico: "lateral" }))).toBe("FRENTE");
  });

  it("la altura del line array sigue la unidad elegida", () => {
    expect(detalleArreglo(arregloInicial(), 4, 2, "es")).toContain("borde superior 6 m");
    usarUnidad("ft");
    expect(detalleArreglo(arregloInicial(), 4, 2, "es", conUnidad)).toContain("borde superior 19′ 8″");
  });

  it("sabe si un rótulo pisa la silueta de la tarima", () => {
    const rombo = envolventeConvexa([[50, 0], [100, 50], [50, 100], [0, 50], [50, 50]]);
    expect(rombo).toHaveLength(4);
    expect(pisaPoligono({ x: 40, y: 40, ancho: 10, alto: 10 }, rombo)).toBe(true);
    // Dentro del rectángulo que lo contiene, pero fuera del rombo.
    expect(pisaPoligono({ x: 0, y: 0, ancho: 15, alto: 10 }, rombo)).toBe(false);
    expect(pisaPoligono({ x: 200, y: 0, ancho: 15, alto: 10 }, rombo)).toBe(false);
  });
});
