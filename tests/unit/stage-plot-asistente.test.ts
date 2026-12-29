import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

describe("asistente de montaje", () => {
  it("aplica el ángulo al equipo indicado en una solicitud con varias referencias", () => {
    const { elementos } = prepararAdiciones("Agrega un teclado a la izquierda girado a 270° y dos monitores a 45 grados", planoNuevo());
    expect(elementos.map(e => e.giro)).toEqual([270, 45, 45]);
  });
  it("interpreta el ejemplo visible, separa unidades y mantiene los modelos al guardar", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones("Agrega dos Shure SM58 al frente y una batería al fondo", plano);
    expect(plano.elementos).toHaveLength(0);
    expect(elementos.map(e => e.tipo)).toEqual(["voz", "voz", "bateria"]);
    expect(elementos[0].modeloComercial).toBe("Shure SM58");
    expect(elementos[0].y).toBeLessThan(elementos[2].y);
    expect(elementos[0].x).not.toBe(elementos[1].x);
    expect(leerPlano(JSON.stringify({ ...plano, elementos })).elementos).toEqual(elementos);
  });
  it("combina referencias del rider con iluminación y posiciones relativas al público", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones("Pon el teclado Yamaha Montage 8 a la izquierda del escenario, 2 luces PAR LED a la derecha\ny un acordeón HOHNER Corona III al centro", plano);
    expect(elementos.map(e => e.tipo)).toEqual(["teclado", "parLed", "parLed", "acordeon"]);
    expect(elementos[0].referencia).toContain("Yamaha MONTAGE 8");
    expect(elementos[0].alturaSoporte).toBeGreaterThan(0);
    expect(elementos[0].x).toBeLessThan(elementos[1].x);
  });
  it("distribuye monitores a cada lado y admite equipos personalizados con su nombre original", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones('2 monitores, uno a cada lado; un «Theremín de Andrés» al fondo y a la derecha', plano);
    expect(elementos.map(e => e.tipo)).toEqual(["monitor", "monitor", "otro"]);
    expect(elementos[0].x).toBeLessThan(plano.ancho * 0.3);
    expect(elementos[1].x).toBeGreaterThan(plano.ancho * 0.7);
    expect(elementos[2].etiqueta).toBe("Theremín de Andrés");
  });
  it("reutiliza un instrumento genérico para una referencia nueva solo al elegir esa opción", () => {
    const orden = "Agrega dos guitarras Fender Stratocaster al frente y un SM58";
    expect(() => prepararAdiciones(orden, planoNuevo())).toThrow("Agregar equipos");
    const { elementos } = prepararAdiciones(orden, planoNuevo(), true);
    expect(elementos.map(e => e.tipo)).toEqual(["guitarra", "guitarra", "voz"]);
    expect(elementos[0].etiqueta).toBe("guitarras Fender Stratocaster");
    expect(elementos[2].modeloComercial).toBe("Shure SM58");
  });
  it("admite nombres completos de backline con conjunciones y cantidades pospuestas", () => {
    const { elementos } = prepararAdiciones("Congas LP Classic 11¾″ y 12½″ + microfonos SM 57 x2", planoNuevo());
    expect(elementos).toHaveLength(3);
    expect(elementos[0].referencia).toContain("Congas LP Classic");
    expect(elementos[2].modeloComercial).toBe("Shure SM57");
  });
  it("conserva el plano completo ante texto desconocido, cantidades inválidas o falta de espacio", () => {
    const plano = planoNuevo();
    plano.elementos = [elementoNuevo("monitor", 1, 2)];
    const original = JSON.stringify(plano);
    for (const orden of ["", "un bajo y un aparato desconocido", "quita el bajo", "no agregues una batería", "0 monitores", "100 monitores"])
      expect(() => prepararAdiciones(orden, plano)).toThrow();
    expect(JSON.stringify(plano)).toBe(original);
  });
});

describe("pedidos por partes en el editor", () => {
  it("agrega solo lo conocido y deja cantidades, posición y giro para el segundo paso", () => {
    const plano = planoNuevo();
    const primera = prepararAdiciones("Un SM58 y dos guitarras Fender Stratocaster al frente, un Theremín Lunar a 30 grados", plano, false, true);
    expect(primera.elementos.map(e => e.modeloComercial)).toEqual(["Shure SM58"]);
    expect(primera.pendientes).toEqual(["dos guitarras Fender Stratocaster al frente", "un Theremín Lunar a 30 grados"]);
    plano.elementos.push(...primera.elementos);
    const resto = prepararAdiciones(primera.pendientes.join("\n"), plano, true, true);
    expect(resto.elementos.map(e => e.tipo)).toEqual(["guitarra", "guitarra", "otro"]);
    expect(resto.elementos[2].giro).toBe(30);
    expect(resto.elementos[0].y).toBeLessThan(plano.fondo / 2);
    expect(resto.pendientes).toEqual([]);
  });
  it("no inserta nada si todo es desconocido y sigue rechazando cantidades inválidas", () => {
    const plano = planoNuevo();
    expect(prepararAdiciones("un Theremín Lunar", plano, false, true)).toMatchObject({ elementos: [], pendientes: ["un Theremín Lunar"] });
    expect(() => prepararAdiciones("un SM58 y 0 monitores", plano, false, true)).toThrow();
  });
});
