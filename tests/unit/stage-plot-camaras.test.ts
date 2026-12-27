import { describe, expect, it } from "vitest";
import { cajaDeElementos, camaraComun, camaraDe, camaraSugerida, copiarVista, leerCamaras } from "../../frontend/stage-plot-camaras.ts";
import { crearCamara, type Vista3d } from "../../frontend/stage-plot-espacio.ts";
import { usarIdioma } from "../../frontend/stage-plot-idioma.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { identificarOpcion, planoParaCliente } from "../../frontend/stage-plot-presentacion.ts";
import { compararPlanos, crearVersion, leerVersiones } from "../../frontend/stage-plot-versiones.ts";

const vista: Vista3d = { modo: "perspectiva", azimut: -0.8, elevacion: 0.4, zoom: 1.9 };
function montaje(altura = 1): Plano {
  const plano = planoNuevo();
  plano.elementos.push(elementoNuevo("bajo", 3, 2), { ...elementoNuevo("truss", 5, 5), alto: altura });
  return plano;
}
const proyectar = (plano: Plano, v: Vista3d) => crearCamara(plano, v, 1200, 720).proyectar([2, 1, 0.5]);

describe("cámaras de presentación", () => {
  it("al reabrir una versión el encuadre es el mismo, aunque el plano haya seguido cambiando", () => {
    const plano = montaje();
    plano.camaras = { lateral: copiarVista(vista) };
    const antes = proyectar(plano, camaraDe(plano, "lateral"));
    const version = crearVersion(plano, "A");
    plano.camaras.lateral!.azimut = 1;
    plano.elementos.push(elementoNuevo("led", 5, 4));
    const abierto = leerPlano(leerVersiones(JSON.stringify([version]))[0].contenido);
    expect(proyectar(abierto, camaraDe(abierto, "lateral"))).toEqual(antes);
  });

  it("un plano anterior abre sin cámaras y usa las sugeridas", () => {
    const abierto = leerPlano(JSON.stringify(montaje()));
    expect("camaras" in abierto).toBe(false);
    expect(camaraDe(abierto, "publico")).toEqual(camaraSugerida(abierto, "publico"));
    expect(camaraSugerida(abierto, "detalle").enfoque).toBeDefined();
    expect(camaraSugerida(planoNuevo(), "detalle").enfoque).toBeUndefined();
  });

  it("rechaza cámaras dañadas", () => {
    expect(() => leerCamaras({ publico: { ...vista, zoom: 99 } })).toThrow();
    expect(() => leerCamaras({ publico: { ...vista, azimut: null } })).toThrow();
    expect(() => leerCamaras({ publico: { ...vista, modo: "otro" } })).toThrow();
    expect(() => leerCamaras({ detalle: { ...vista, enfoque: { min: [1, 1, 1], max: [0, 2, 2] } } })).toThrow();
    expect(leerCamaras({ otra: vista })).toEqual({});
  });

  it("dos opciones de distinto tamaño se ven con una sola cámara", () => {
    const a = montaje(1), b = montaje(6);
    expect(proyectar(a, camaraDe(a, "publico"))).not.toEqual(proyectar(b, camaraDe(b, "publico")));
    const punto: [number, number, number] = [5, 5, 6];
    for (const clave of ["publico", "lateral"] as const) {
      const comun = camaraComun([a, b], clave, 1200, 720);
      // El orden de las opciones no cambia la cámara, y la más alta cabe entera.
      expect(camaraComun([b, a], clave, 1200, 720).proyectar(punto)).toEqual(comun.proyectar(punto));
      expect(comun.proyectar(punto)![1]).toBeGreaterThan(0);
    }
    b.camaras = { lateral: vista };
    const atras = camaraComun([a, b], "lateral", 1200, 720).haciaCamara;
    expect(atras).toEqual(crearCamara(b, vista, 1200, 720).haciaCamara);
  });

  it("un detalle guardado mira la misma zona en las dos opciones", () => {
    const a = montaje(1), b = montaje(6), enfoque = cajaDeElementos([a.elementos[0]])!;
    a.camaras = { detalle: { ...vista, enfoque } };
    expect(camaraComun([a, b], "detalle", 1200, 720).proyectar([3, 2, 1])).toEqual(crearCamara(b, a.camaras.detalle!, 1200, 720).proyectar([3, 2, 1]));
  });

  it("con una sola cámara guardada, las otras dos siguen siendo las sugeridas", () => {
    const a = montaje();
    a.camaras = { publico: vista };
    expect(camaraDe(a, "publico")).toEqual(vista);
    expect(camaraDe(a, "lateral")).toEqual(camaraSugerida(a, "lateral"));
  });

  it("acercarse a un equipo deja sus bordes dentro del cuadro", () => {
    const a = montaje(), enfoque = cajaDeElementos([a.elementos[0]])!;
    const camara = crearCamara(a, { ...vista, zoom: 1, enfoque }, 1200, 720);
    for (const punto of [enfoque.min, enfoque.max]) {
      const [x, y] = camara.proyectar(punto)!;
      expect(x > 0 && x < 1200 && y > 0 && y < 720).toBe(true);
    }
  });
});

describe("lo que recibe el cliente", () => {
  it("quita canales, notas, consumos, cables y retardos sin tocar el plano", () => {
    const plano = montaje();
    Object.assign(plano.elementos[0], { notas: "Cobrar aparte", vatios: 500, circuito: "C1" });
    plano.notas = "Costo interno";
    plano.retardos = { referencia: "", grupo: "", temperatura: 25, margenMs: 0 };
    const antes = JSON.stringify(plano), texto = JSON.stringify(planoParaCliente(plano));
    expect(texto).not.toMatch(/Cobrar|Costo|C1|vatios|retardos|canal/);
    expect(planoParaCliente(plano).elementos).toHaveLength(2);
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("identifica la opción, la revisión y la fecha en los dos idiomas", () => {
    const version = crearVersion(montaje(), "Compacto", "enviada", new Date("2026-12-22T15:00:00Z"));
    const opcion = { plano: montaje(), version };
    expect(identificarOpcion(opcion, "A").titulo).toBe("Opción A · Compacto");
    expect(identificarOpcion(opcion, "A").datos).toMatch(/^Revisión 1 · Enviada · 22 (de )?dic\.? (de )?2026$/);
    expect(identificarOpcion({ plano: montaje() }, "A").datos).toContain("Sin guardar como versión");
    usarIdioma("en");
    expect(identificarOpcion(opcion, "B")).toEqual({ titulo: "Option B · Compacto", datos: "Revision 1 · Sent · Dec 22, 2026" });
    usarIdioma("es");
  });

  it("cada versión tiene su número y las antiguas lo reciben por fecha", () => {
    const una = crearVersion(planoNuevo(), "1", "borrador", new Date("2026-01-01")), dos = crearVersion(planoNuevo(), "2", "borrador", new Date("2026-02-01"));
    const sin = ({ numero: _n, ...v }: typeof una) => v;
    const leidas = leerVersiones(JSON.stringify([sin(dos), sin(una)]));
    expect(leidas.map(v => [v.nombre, v.numero])).toEqual([["2", 2], ["1", 1]]);
    const tres = crearVersion(planoNuevo(), "3", "borrador", new Date("2026-03-01"), leidas);
    expect(tres.numero).toBe(3);
    expect(leerVersiones(JSON.stringify([tres, leidas[1]])).map(v => v.numero)).toEqual([3, 1]);
  });

  it("«Qué cambió» nombra las cámaras", () => {
    const a = montaje(), b = leerPlano(JSON.stringify(a));
    b.camaras = { publico: vista };
    expect(compararPlanos(a, b)).toEqual(["Otros ajustes del plano: cámaras de presentación."]);
  });
});
