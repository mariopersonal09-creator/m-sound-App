import { describe, expect, it } from "vitest";
import { canalesDeHoja, distribuirHoja, leerHoja, referenciasHoja } from "../../app/stage-plot-hoja.ts";
import { elementoNuevo, leerPlano, planoDemostracion3d, planoEjemplo, planoNuevo, planoVisible, recortarPlano } from "../../app/stage-plot-modelo.ts";

describe("Hoja técnica en planta", () => {
  it("abre el plano anterior sin inventar datos y conserva el cajetín escrito", () => {
    const plano = planoNuevo();
    expect(leerPlano(JSON.stringify(plano))).not.toHaveProperty("hoja");
    plano.hoja = { revision: "Ensayo", contacto: "Producción", fecha: "2028-02-29", escala: "50", orientacion: "horizontal", papel: "carta" };
    expect(leerPlano(JSON.stringify(plano)).hoja).toEqual(plano.hoja);
    expect(leerHoja({ contacto: "", fecha: "", revision: "" })).toEqual({});
  });
  it.each([{ fecha: "2026-02-29" }, { fecha: "hoy" }, { papel: "oficio" }, { escala: 50 }, { orientacion: "apaisado" }, { contacto: 42 }, { revision: "x".repeat(61) }, { contacto: "a\nb" }, null])("rechaza datos inválidos %j", hoja => {
    expect(() => leerPlano(JSON.stringify({ ...planoNuevo(), hoja }))).toThrow();
  });
  it.each([["50", 200], ["100", 100]] as const)("mantiene la distancia física para diez metros a 1:%s", (escala, mm) => {
    const d = distribuirHoja({ ...planoEjemplo(), hoja: { escala, orientacion: "horizontal" } });
    expect(d.cabe).toBe(true);
    expect(10 * d.mmPorMetro).toBe(mm);
  });
  it("rechaza la escala fija que desborda y encaja el recorte", () => {
    const plano = planoNuevo();
    plano.hoja = { escala: "50", orientacion: "vertical" };
    expect(distribuirHoja(plano).cabe).toBe(false);
    plano.areaImpresion = { x: 1, y: 0, ancho: 8, fondo: 4 };
    expect(distribuirHoja(recortarPlano(plano)).cabe).toBe(true);
  });
  it.each(["vertical", "horizontal"] as const)("respeta las dimensiones de carta y pagina toda la leyenda en %s", orientacion => {
    const plano = { ...planoNuevo(), hoja: { orientacion, papel: "carta" as const }, elementos: Array.from({ length: 100 }, () => elementoNuevo("voz", 2, 2)) };
    const d = distribuirHoja(plano);
    expect(d.ancho + 20).toBeCloseTo(orientacion === "vertical" ? 215.9 : 279.4);
    expect(d.alto + 20).toBeCloseTo(orientacion === "vertical" ? 279.4 : 215.9);
    expect(d.cabe).toBe(true);
    expect(d.primera + (d.paginas - 1) * d.porAnexo).toBeGreaterThanOrEqual(100);
    expect(d.primera + (d.paginas - 2) * d.porAnexo).toBeLessThan(100);
  });
  it("elige la orientación por las dimensiones impresas y respeta la elección guardada", () => {
    const ancho = planoNuevo();
    const fondo = { ...ancho, ancho: 6, fondo: 10 };
    const cuadrado = { ...ancho, fondo: 10 };
    expect(distribuirHoja(ancho).orientacion).toBe("horizontal");
    expect(distribuirHoja(fondo).orientacion).toBe("vertical");
    expect(distribuirHoja(cuadrado).orientacion).toBe("vertical");
    expect(distribuirHoja(recortarPlano({ ...ancho, areaImpresion: { x: 1, y: 0, ancho: 3, fondo: 5 } })).orientacion).toBe("vertical");
    const guardado = leerPlano(JSON.stringify({ ...ancho, hoja: { orientacion: "vertical" } }));
    expect(distribuirHoja(guardado).orientacion).toBe("vertical");
    expect(ancho).not.toHaveProperty("hoja");
  });
  it("en automático, cambia de orientación si la otra permite la escala fija", () => {
    const plano = { ...planoNuevo(), ancho: 7.5, fondo: 6.5, hoja: { escala: "50" as const } };
    const d = distribuirHoja(plano);
    expect(d).toMatchObject({ orientacion: "vertical", cabe: true, mmPorMetro: 20 });
    expect(distribuirHoja({ ...plano, ancho: 10, fondo: 8 }).cabe).toBe(false);
  });
  it("usa la leyenda lateral para ampliar el dibujo del ejemplo ancho", () => {
    const plano = planoDemostracion3d();
    const automatica = distribuirHoja(plano);
    const vertical = distribuirHoja({ ...plano, hoja: { orientacion: "vertical" } });
    expect(automatica.orientacion).toBe("horizontal");
    expect(automatica.leyenda.x).toBeGreaterThan(automatica.anchoGrafico);
    expect(automatica.mmPorMetro).toBeGreaterThan(vertical.mmPorMetro);
    expect(automatica.primera + automatica.porAnexo).toBeGreaterThanOrEqual(plano.elementos.length);
    const angosto = distribuirHoja({ ...plano, ancho: 18, fondo: 3 });
    expect(angosto.leyenda.x).toBe(0);
    expect(angosto.anchoGrafico).toBe(angosto.ancho);
  });
  it("conserva las letras de los equipos dentro de un recorte y al ocultar capas", () => {
    const plano = planoEjemplo();
    plano.areaImpresion = { x: 1, y: 3, ancho: 3, fondo: 2.5 };
    const recorte = recortarPlano(plano);
    const referencias = referenciasHoja(plano, recorte);
    expect(referencias.map(r => r.letra)).toEqual(["C", "F"]);
    expect(referencias[0].equipo).toBe(plano.elementos[2]);
    expect(recorte.elementos[0]).not.toBe(referencias[0].equipo);
    plano.capas = ["montaje"];
    expect(referenciasHoja(plano, recortarPlano(planoVisible(plano))).map(r => r.letra)).toEqual(["F"]);
  });
  it("continúa la numeración alfabética después de Z y distingue los cien equipos", () => {
    const plano = { ...planoNuevo(), elementos: Array.from({ length: 100 }, () => elementoNuevo("voz", 2, 2)) };
    const letras = referenciasHoja(plano, plano).map(r => r.letra);
    expect(letras.slice(24, 28)).toEqual(["Y", "Z", "AA", "AB"]);
    expect(letras.at(-1)).toBe("CV");
    expect(new Set(letras).size).toBe(100);
  });
  it.each([
    [[], ""], [[3], "CH 3"], [[5, 4, 4], "CH 4–5"], [[3, 2, 1], "CH 1–3"], [[1, 8, 4], "CH 1·4+1"],
  ] as const)("rotula los canales de la hoja %j sin confundirlos con letras de equipo", (canales, texto) => {
    expect(canalesDeHoja(canales.map(canal => ({ canal })))).toBe(texto);
  });
});

import { datosPortada, vistasRider } from "../../app/stage-plot-hoja.ts";
import { esTipoSalida } from "../../app/stage-plot-modelo.ts";

describe("Rider completo", () => {
  it("guarda el lugar en el cajetín y rechaza textos inválidos", () => {
    const plano = planoNuevo();
    plano.hoja = { lugar: "Salón Los Almendros", contacto: "Producción" };
    expect(leerPlano(JSON.stringify(plano)).hoja).toEqual(plano.hoja);
    expect(() => leerHoja({ lugar: "x".repeat(121) })).toThrow();
    expect(() => leerHoja({ lugar: "Salón\u0007" })).toThrow();
  });

  it("la portada solo muestra lo que escribió el usuario, en orden y con la fecha en el idioma del documento", () => {
    expect(datosPortada(planoNuevo(), "es")).toEqual([]);
    const plano = { hoja: { fecha: "2026-12-06", lugar: "Salón", contacto: "", revision: "v2" } };
    expect(datosPortada(plano, "es")).toEqual([
      { clave: "fecha", valor: "6 de diciembre de 2026" }, { clave: "lugar", valor: "Salón" }, { clave: "revision", valor: "v2" },
    ]);
    expect(datosPortada(plano, "en")[0].valor).toBe("December 6, 2026");
  });

  it("usa las mismas vistas fijas del banco 3D: público (0°, 18°) y tres cuartos (43°, 22°)", () => {
    const grados = (r: number) => Math.round(r * 180 / Math.PI);
    expect([grados(vistasRider.publico.azimut), grados(vistasRider.publico.elevacion)]).toEqual([0, 18]);
    expect([grados(vistasRider.tresCuartos.azimut), grados(vistasRider.tresCuartos.elevacion)]).toEqual([43, 22]);
  });

  it("admite la mezcla principal como tipo de salida y sigue abriendo los tipos anteriores", () => {
    for (const tipo of ["principal", "cuna", "inear", "sidefill", "otro"]) expect(esTipoSalida(tipo)).toBe(true);
    expect(esTipoSalida("pa")).toBe(false);
  });
});
