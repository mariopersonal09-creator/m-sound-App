import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { calcularRetardos } from "../../frontend/stage-plot-colocacion.ts";
import { limitarCamara } from "../../frontend/stage-plot-camara-2d.ts";
import { guiasDeArrastre } from "../../frontend/stage-plot-guias.ts";
import { coordenadasEscenario, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { coordenada, elementoNuevo, leerPlano, planoNuevo, recortarPlano, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { moverSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

/** Dúo en auditorio: tarima de 8 × 5 m, PA en el borde, refuerzo a 10 m y escucha a 20 m, con 343 m/s. */
function casoA(): Plano {
  const voz = { ...elementoNuevo("voz", 3, 2), id: "voz", entradas: [{ canal: 1, senal: "Voz femenina" }] };
  const guitarra = { ...elementoNuevo("guitarra", 5, 2), id: "guitarra", entradas: [{ canal: 2, senal: "Guitarra clásica" }] };
  const pa = { ...elementoNuevo("pa", 4, 0), id: "pa", z: 1.5 };
  const refuerzo = { ...elementoNuevo("pa", 4, -10), id: "refuerzo", z: 1.5, grupo: "Refuerzo" };
  return {
    ...planoNuevo(), ancho: 8, fondo: 5, publico: 20, elementos: [voz, guitarra, pa, refuerzo],
    retardos: { referencia: "pa", grupo: "Refuerzo", temperatura: (343 - 331.3) / 0.606, margenMs: 0, escucha: { x: 4, y: -20, z: 1.5 } },
  };
}
const refuerzoDe = (plano: Plano) => calcularRetardos(plano).find(f => f.caja.id === "refuerzo")!;
const reabrir = (plano: Plano) => leerPlano(JSON.stringify(plano));

describe("retardo en el punto de escucha", () => {
  it("caso A: 29,15 ms, 23,32 ms al acercar el refuerzo a Y = −8 y los mismos datos al reabrir", () => {
    const plano = reabrir(casoA());
    expect(refuerzoDe(plano).retardo).toBeCloseTo(10 / 343 * 1000, 9);
    expect(calcularRetardos(plano)[0]).toMatchObject({ distancia: 20, retardo: 0 });
    const movido = reabrir({ ...plano, elementos: plano.elementos.map(e => e.id === "refuerzo" ? { ...e, y: -8 } : e) });
    expect(refuerzoDe(movido).retardo).toBeCloseTo(8 / 343 * 1000, 9);
    expect(plano.elementos.flatMap(e => e.entradas.map(x => [x.canal, x.senal]))).toEqual([[1, "Voz femenina"], [2, "Guitarra clásica"]]);
    expect(reabrir(plano)).toEqual(plano);
  });

  it.each([[8, -20, 28.06], [0, -14, 25.957], [8, -12, 23.84]])("escucha lateral en (%d; %d)", (x, y, ms) => {
    const plano = casoA();
    plano.retardos!.escucha = { x, y, z: 1.5 };
    expect(refuerzoDe(plano).retardo).toBeCloseTo(ms, 2);
  });

  it("retrasa la referencia cuando es ella la que llega primero y no le suma el margen", () => {
    const plano = casoA();
    plano.retardos = { ...plano.retardos!, margenMs: 2, escucha: { x: 4, y: 0, z: 1.5 } };
    const [pa, refuerzo] = calcularRetardos(plano);
    expect(pa.retardo).toBeCloseTo(10 / 343 * 1000, 9);
    expect(refuerzo.retardo).toBeCloseTo(2, 9);
  });

  it("no repite la referencia si pertenece al grupo", () => {
    const plano = casoA();
    plano.elementos.find(e => e.id === "pa")!.grupo = "Refuerzo";
    expect(calcularRetardos(plano).map(f => f.caja.id)).toEqual(["pa", "refuerzo"]);
  });

  it("sin escucha conserva la estimación entre cajas", () => {
    const plano = casoA();
    delete plano.retardos!.escucha;
    const filas = calcularRetardos(plano);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ distancia: 10 });
  });
});

describe("zona de público", () => {
  it("un plano sin zona abre igual y sigue rechazando Y negativa", () => {
    const plano = { ...planoNuevo(), elementos: [elementoNuevo("pa", 2, 0)] };
    expect(reabrir(plano)).toEqual(plano);
    expect("publico" in reabrir(plano)).toBe(false);
    plano.elementos[0].y = -1;
    expect(() => reabrir(plano)).toThrow("Y debe ser");
  });

  it("rechaza lo que queda fuera de la zona", () => {
    const lejos = casoA();
    lejos.elementos[3].y = -20.5;
    expect(() => reabrir(lejos)).toThrow("Y debe ser");
    const escucha = casoA();
    escucha.retardos!.escucha!.y = -21;
    expect(() => reabrir(escucha)).toThrow("La escucha: Y");
    expect(() => reabrir({ ...casoA(), publico: -1 })).toThrow("La zona de público");
    expect(() => reabrir({ ...casoA(), publico: 101 })).toThrow("La zona de público");
  });

  it("admite cotas en la zona", () => {
    const plano: Plano = { ...casoA(), cotas: [{ a: [4, 0], b: [4, -10] }] };
    expect(reabrir(plano).cotas).toEqual(plano.cotas);
  });

  it("deja arrastrar hasta el final de la zona y no más", () => {
    const plano = casoA();
    const [cambio] = moverSeleccion(plano, new Set(["refuerzo"]), [0, -50]);
    expect(cambio.y).toBeGreaterThan(-20);
    expect(cambio.y).toBeLessThan(-19);
    expect(coordenada(-30, 5, true, -20)).toBe(-20);
    expect(Object.is(coordenada(-0.05, 5, true, -20), 0)).toBe(true);
  });

  it("la planta encuadra la tarima, deja el público al alcance y sus coordenadas vuelven exactas", () => {
    const plano = casoA(), vista = vistaPlano(plano, 900, 700);
    const final = vista.arriba + vista.alto + vista.publico!;
    expect(vista.arriba).toBeGreaterThan(0);
    // 20 m de público no achican la tarima: se ve una franja y el resto queda fuera del cuadro.
    expect(vista.ancho).toBeGreaterThan(600);
    expect(vista.arriba + vista.alto).toBeLessThan(700);
    expect(final).toBeGreaterThan(700);
    const punto = coordenadasEscenario(vista, vista.izquierda + 4 * vista.escala, final);
    expect(punto.x).toBeCloseTo(4, 9);
    expect(punto.y).toBeCloseTo(-20, 9);
    const camara = limitarCamara(vista, 900, 700, { zoom: 4, dx: 0, dy: -1e6 });
    const centrada = { ...camara };
    expect(Math.abs(centrada.dy)).toBeGreaterThan(final - 700 / 2);
  });

  it("las guías miden al borde de la tarima y al final de la zona", () => {
    const { distancias } = guiasDeArrastre(casoA(), new Set(["refuerzo"]), 30)!;
    const fondo = elementoNuevo("pa", 0, 0).fondo;
    expect(distancias[2].metros).toBeCloseTo(10 - fondo / 2, 9);
    expect(distancias[3].metros).toBeCloseTo(10 - fondo / 2, 9);
  });

  it("el área de impresión sigue siendo de la tarima", () => {
    const recorte = recortarPlano({ ...casoA(), areaImpresion: { x: 0, y: 0, ancho: 8, fondo: 5 } });
    expect(recorte.publico).toBeUndefined();
    expect(recorte.elementos.some(e => e.id === "refuerzo")).toBe(false);
  });

  it("no acusa al refuerzo de salirse de la tarima ni de desbalancear el PA", () => {
    const controles = revisarPlano(casoA()).filter(h => h.elementos.includes("refuerzo")).map(h => h.control);
    expect(controles).not.toContain("fuera-de-tarima");
    expect(controles).not.toContain("pa-asimetrico");
  });

  it("un PA adelantado conserva los avisos de realimentación y de simetría", () => {
    const plano: Plano = { ...planoNuevo(), ancho: 8, fondo: 5, publico: 20, elementos: [
      { ...elementoNuevo("pa", 1, -0.5), id: "izq" }, { ...elementoNuevo("pa", 6, -0.5), id: "der" },
      { ...elementoNuevo("voz", 1, -2), id: "voz" }, { ...elementoNuevo("pa", 1.5, -10), id: "refuerzo" }] };
    const hallazgos = revisarPlano(plano);
    expect(hallazgos.find(h => h.control === "voz-delante-del-pa")?.elementos).toEqual(["voz", "izq"]);
    expect(hallazgos.filter(h => h.control === "pa-asimetrico").map(h => h.elementos)).toEqual([["izq", "der"]]);
  });

  it("el análisis 3D usa los bordes de la zona, y solo si existe", () => {
    const avisos = (y: number, publico?: number) => analizarPlano({ ...casoA(), publico, elementos: [{ ...elementoNuevo("pa", 4, y), id: "r" }] }).avisos.map(a => a.texto);
    expect(avisos(-10, 20)).toEqual([]);
    expect(avisos(-20, 20)[0]).toContain("sale de la zona de público");
    expect(avisos(-10)[0]).toContain("sale de la tarima");
  });

  it("la comparación de versiones nombra el cambio", () => {
    expect(compararPlanos({ ...casoA(), publico: 25 }, casoA())).toEqual(["Zona de público: 25 m → 20 m."]);
  });
});
