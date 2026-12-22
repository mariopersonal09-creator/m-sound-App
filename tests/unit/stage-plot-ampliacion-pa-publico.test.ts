import { describe, expect, it } from "vitest";
import { crearSistemaPA, sistemasPA } from "../../frontend/stage-plot-conjuntos.ts";
import { detallePublico, descripcionPublico, dimensionesDelPlano, rotuloFrente } from "../../frontend/stage-plot-lienzo.ts";
import { arregloDeModelo, catalogoComercial, fichaComercial, medidasDBR12, medidasDeFabricante, nombreComercial } from "../../frontend/stage-plot-marcas.ts";
import { arregloInicial } from "../../frontend/stage-plot-line-array.ts";
import { aforoEstimado, bloquesDeGente, bloquesPreferenciales, cabeEnPlano, espacioQueTapaPublico, formasPublico, leerPlano, planoNuevo, rectangulosPublico, type Plano, type Rectangulo } from "../../frontend/stage-plot-modelo.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const plano = (extra: Partial<Plano> = {}): Plano => ({ ...planoNuevo(), ...extra });
const area = (rs: Rectangulo[]) => rs.reduce((s, r) => s + (r.x1 - r.x0) * (r.y1 - r.y0), 0);
const sePisan = (a: Rectangulo, b: Rectangulo) => a.x0 < b.x1 - 1e-6 && b.x0 < a.x1 - 1e-6 && a.y0 < b.y1 - 1e-6 && b.y0 < a.y1 - 1e-6;

describe("catálogo de PA", () => {
  const pa = catalogoComercial.filter(f => ["pa", "lineArray", "sub", "monitor"].includes(f.tipo));

  it("no repite modelos y cada uno trae medidas que coinciden con su descripción", () => {
    expect(new Set(catalogoComercial.map(nombreComercial)).size).toBe(catalogoComercial.length);
    expect(pa.length).toBeGreaterThanOrEqual(34);
    for (const f of pa) {
      const m = nombreComercial(f) === "Yamaha DBR12" ? medidasDBR12 : medidasDeFabricante[nombreComercial(f)];
      expect(m, nombreComercial(f)).toBeDefined();
      expect(f.uso).toContain([m.ancho, m.alto, m.fondo].map(v => Math.round(v * 1000)).join(" × ") + " mm");
      expect(f.ficha).toMatch(/^https:\/\//);
    }
  });

  it("todas las medidas pertenecen a un modelo del catálogo", () => {
    for (const nombre of Object.keys(medidasDeFabricante)) expect(fichaComercial(nombre), nombre).toBeDefined();
  });

  it("la VRX trae su curvatura fija de 15° y las demás conservan los ángulos", () => {
    expect(arregloDeModelo(arregloInicial("volado", 4), "JBL VRX932LAP").angulos).toEqual([15, 15, 15]);
    expect(arregloDeModelo(arregloInicial("volado", 4), "RCF HDL 6-A").angulos).toEqual(arregloInicial("volado", 4).angulos);
  });
});

describe("sistemas de PA completos", () => {
  it.each(sistemasPA)("$nombre queda en espejo, apoyado y sin avisos de PA", sistema => {
    for (const zona of [{}, { ladoIzquierdo: 3, ladoDerecho: 3 }]) {
      const p = plano(zona);
      p.elementos = crearSistemaPA(sistema, p);
      expect(p.elementos).toHaveLength(2 * (sistema.subs + 1));
      const [izq, der] = p.elementos.filter(e => e.rol === "principal");
      expect(izq.x + der.x).toBeCloseTo(p.ancho, 3);
      expect([izq.y, izq.z]).toEqual([der.y, der.z]);
      expect(izq.x < 0).toBe("ladoIzquierdo" in zona);
      const cima = Math.max(...p.elementos.filter(e => e.tipo === "sub").map(e => e.z + e.alto));
      expect(izq.z).toBeGreaterThanOrEqual(cima - 0.002);
      for (const e of p.elementos) expect(cabeEnPlano(p, e.x, e.y)).toBe(true);
      expect(revisarPlano(p).filter(h => ["pa-asimetrico", "revisar-apoyo", "sin-monitores"].includes(h.control) || h.control.includes("cruce"))).toEqual([]);
      expect(leerPlano(JSON.stringify(p)).elementos).toEqual(p.elementos);
    }
  });
});

describe("formas de público", () => {
  it("cada forma tiene los bloques de sus lados, sin pisarse entre sí ni con el espacio de trabajo", () => {
    const cuantos = { frontal: 1, lateral: 1, esquina: 2, tresLados: 3, dosCostados: 2, alrededor: 4 };
    for (const forma of formasPublico) for (const ladoPublico of [undefined, "izquierda"] as const) {
      const p = plano({ publico: 20, ladoIzquierdo: 2, ladoDerecho: 1, atras: 1, adelante: 3, ...(ladoPublico ? { ladoPublico } : {}), ...(forma === "frontal" ? {} : { formaPublico: forma }) });
      const bloques = rectangulosPublico(p);
      expect(bloques, forma).toHaveLength(cuantos[forma]);
      bloques.forEach((a, i) => {
        expect(sePisan(a, { x0: -2, x1: 11, y0: -3, y1: 7 })).toBe(false);
        bloques.slice(i + 1).forEach(b => expect(sePisan(a, b)).toBe(false));
      });
    }
  });

  it("la esquina sigue el costado elegido", () => {
    expect(rectangulosPublico(plano({ publico: 10, formaPublico: "esquina" }))).toEqual([{ x0: 0, x1: 20, y0: -10, y1: 0 }, { x0: 10, x1: 20, y0: 0, y1: 6 }]);
    expect(rectangulosPublico(plano({ publico: 10, formaPublico: "esquina", ladoPublico: "izquierda" }))[0]).toEqual({ x0: -10, x1: 10, y0: -10, y1: 0 });
  });

  it("avisa cuando a un lado con público no le queda sitio", () => {
    expect(espacioQueTapaPublico(plano({ publico: 3, formaPublico: "tresLados", ladoDerecho: 4 }))).toBe(4);
    expect(espacioQueTapaPublico(plano({ publico: 3, formaPublico: "tresLados", atras: 4 }))).toBe(0);
    expect(espacioQueTapaPublico(plano({ publico: 3, formaPublico: "esquina", ladoIzquierdo: 4 }))).toBe(0);
  });

  it("los nombres de cada forma salen en el documento y el frente no miente", () => {
    expect(descripcionPublico(plano({ publico: 9, formaPublico: "esquina" }))).toBe("de frente y a la derecha hasta");
    expect(descripcionPublico(plano({ publico: 9, formaPublico: "tresLados" }))).toBe("por tres lados hasta");
    expect(rotuloFrente(plano({ publico: 9, formaPublico: "dosCostados" }))).toBe("FRENTE");
    expect(rotuloFrente(plano({ publico: 9, formaPublico: "tresLados" }))).toBe("FRENTE · PÚBLICO");
  });
});

describe("pasillo, zona preferencial y aforo", () => {
  it("calcula el aforo con el área sin pasillo", () => {
    expect(aforoEstimado(plano({ publico: 10 }))).toBe(0);
    expect(aforoEstimado(plano({ publico: 10, tipoPublico: "dePie" }))).toBe(200);
    expect(aforoEstimado(plano({ publico: 10, tipoPublico: "sentado", pasilloPublico: 2 }))).toBe(80);
    expect(aforoEstimado(plano({ publico: 10, tipoPublico: "mesas", densidadPublico: 0.5, adelante: 2 }))).toBe(40);
  });

  it("el pasillo quita su franja en todas las formas y un pasillo más ancho que el público lo deja vacío", () => {
    for (const forma of formasPublico) {
      const p = plano({ publico: 10, pasilloPublico: 2, ...(forma === "frontal" ? {} : { formaPublico: forma }) });
      expect(area(rectangulosPublico(p)) - area(bloquesDeGente(p)), forma).toBeCloseTo(rectangulosPublico(p).length * 20, 6);
    }
    expect(bloquesDeGente(plano({ publico: 10, anchoPublico: 3, pasilloPublico: 4 }))).toEqual([]);
  });

  it("la preferencial va pegada al comienzo del público y no pasa de su final", () => {
    expect(bloquesPreferenciales(plano({ publico: 10, adelante: 2, preferencial: 3 }))).toEqual([{ x0: 0, x1: 10, y0: -5, y1: -2 }]);
    expect(area(bloquesPreferenciales(plano({ publico: 10, preferencial: 50 })))).toBe(100);
    expect(bloquesPreferenciales(plano({ preferencial: 3 }))).toEqual([]);
  });

  it("se guardan, se leen, se comparan y salen en las medidas", () => {
    const p = plano({ publico: 10, formaPublico: "tresLados", tipoPublico: "sentado", densidadPublico: 1.2, pasilloPublico: 2, preferencial: 4 });
    expect(leerPlano(JSON.stringify(p))).toMatchObject({ formaPublico: "tresLados", tipoPublico: "sentado", densidadPublico: 1.2, pasilloPublico: 2, preferencial: 4 });
    expect(detallePublico(p)).toMatch(/^ · sentado · pasillo 2 m · preferencial 4 m · ≈ \d+ personas$/);
    expect(dimensionesDelPlano(p)).toContain("público por tres lados hasta 10 m · sentado");
    expect(compararPlanos(plano({ publico: 10 }), p).join(" ")).toMatch(/tres lados.*sentado \(1,2 personas\/m²\).*Pasillo.*Zona preferencial/);
    expect(() => leerPlano(JSON.stringify({ ...p, formaPublico: "rara" }))).toThrow(/forma/);
    expect(() => leerPlano(JSON.stringify({ ...p, tipoPublico: "rara" }))).toThrow(/tipo de público/);
    expect(leerPlano(JSON.stringify({ ...p, publico: 0 }))).not.toHaveProperty("tipoPublico");
  });
});
