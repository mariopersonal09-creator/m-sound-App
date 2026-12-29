import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { elementoEnPunto, rotuloDeEquipoEnPlanta, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, planoNuevo, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { dibujarSimbolo, esEstructura, familiaDe, minimoVisualPlanta, tamanoDeSimbolo } from "../../frontend/stage-plot-planta.ts";

function registrarDibujo(tipo: Tipo, impreso: boolean) {
  const operaciones: [PropertyKey, unknown[]][] = [];
  const ctx = new Proxy({}, {
    get: (_, operacion) => (...args: unknown[]) => operaciones.push([operacion, args]),
  }) as CanvasRenderingContext2D;
  dibujarSimbolo(ctx, elementoNuevo(tipo, 1, 1), 56, 50, { color: "#224466", impreso });
  return operaciones;
}

describe("rótulos en Planta 2D", () => {
  it("mantiene el nombre principal y el canal visibles; el modelo y Z acompañan la selección", () => {
    const bajo = {
      ...elementoNuevo("bajo", 1, 1), modeloComercial: "Yamaha TRBX304", z: .3, entradas: [{ canal: 3, senal: "Bajo DI" }],
    };
    expect(rotuloDeEquipoEnPlanta(bajo)).toEqual({ nombre: "Bajo", detalle: "", canales: "CH 3" });
    expect(rotuloDeEquipoEnPlanta(bajo, true)).toEqual({ nombre: "Bajo", detalle: "Yamaha TRBX304 · Z 0,3 m", canales: "CH 3" });
    expect(rotuloDeEquipoEnPlanta({ ...bajo, etiqueta: "Yamaha TRBX304" }).nombre).toBe("Bajo");
  });
  it("conserva el nombre que escribió el músico y resume los canales contiguos", () => {
    const voz = {
      ...elementoNuevo("voz", 1, 1), etiqueta: "Voz principal de la banda", modeloComercial: "Shure SM58",
      entradas: [{ canal: 5, senal: "Voz L" }, { canal: 6, senal: "Voz R" }],
    };
    expect(rotuloDeEquipoEnPlanta(voz)).toEqual({ nombre: voz.etiqueta, detalle: "", canales: "CH 5–6" });
  });
});

describe("símbolos de la planta", () => {
  beforeEach(() => {
    vi.stubGlobal("Path2D", class {
      comandos: unknown[];
      constructor(datos?: string) { this.comandos = [datos]; }
      roundRect(...args: unknown[]) { this.comandos.push(args); }
      ellipse(...args: unknown[]) { this.comandos.push(args); }
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([false, true])("traza símbolos distintos a la misma escala en cada paleta (tinta: %s)", impreso => {
    const especialidades = (Object.keys(tipos) as Tipo[]).filter(tipo =>
      ["viento", "percusionMenor", "soporte", "conexion", "microfono"].includes(familiaDe(tipo)));
    expect(especialidades).toHaveLength(33);
    const trazos = especialidades.map(tipo => {
      const operaciones = registrarDibujo(tipo, impreso);
      expect(operaciones.filter(op => op[0] === "stroke").length).toBeGreaterThan(1);
      expect(operaciones.some(op => op[0] === "fillText")).toBe(false);
      return JSON.stringify(operaciones);
    });
    expect(new Set(trazos).size).toBe(especialidades.length);
  });

  it.each([
    ["guitarra", "bajo"], ["pa", "sub", "monitor"], ["congas", "congasTres", "timbales", "bongo"],
    ["energia", "di", "caja"],
    ["cajaVallenata", "redoblante", "tom", "tomPiso", "bombo", "tamborAlegre", "djembe"],
    ["luz", "parLed", "beam", "wash", "blinder", "barraLed"], ["ampliGuitarra", "gabineteBajo", "cabezoteBajo"],
    ["platillo", "hiHat"], ["tarima", "alfombra"], ["bateria", "bateriaCompacta", "bateriaMalla"],
  ].map(tipos => [tipos as Tipo[]]))("usa geometrías distintas al dibujar %j al mismo tamaño", tipos => {
    const trazos = tipos.map(tipo => JSON.stringify(registrarDibujo(tipo, false)));
    expect(new Set(trazos).size).toBe(tipos.length);
  });

  it("cada tipo tiene un símbolo y los instrumentos principales no caen en la caja genérica", () => {
    for (const tipo of Object.keys(tipos) as Tipo[]) expect(familiaDe(tipo)).toBeTruthy();
    for (const tipo of ["bateria", "guitarra", "bajo", "teclado", "voz", "pa", "sub", "monitor", "tarima", "truss", "led", "congas"] as Tipo[]) {
      expect(familiaDe(tipo)).not.toBe("caja");
    }
  });

  it("las estructuras van a su tamaño real y los equipos pequeños se agrandan sin deformarse demasiado", () => {
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 4, fondo: 3 };
    expect(esEstructura("tarima")).toBe(true);
    expect(tamanoDeSimbolo(tarima, 50, 34, 128)).toEqual([200, 150]);
    const micro = { ...elementoNuevo("voz", 1, 1), ancho: 0.2, fondo: 0.2 };
    expect(tamanoDeSimbolo(micro, 50, 34, 128)).toEqual([34, 34]);
    expect(tamanoDeSimbolo(micro, 50, minimoVisualPlanta("voz", 34), 128)).toEqual([49, 49]);
    expect(minimoVisualPlanta("inEar", 34)).toBe(49);
    expect(minimoVisualPlanta("teclado", 34)).toBe(34);
    expect(micro.ancho).toBe(.2);
  });

  it("al tocar un equipo sobre una tarima gana el equipo, y fuera de él la tarima", () => {
    const plano = planoNuevo();
    const batería = elementoNuevo("bateria", 5, 3);
    const tarima = { ...elementoNuevo("tarima", 5, 3), ancho: 5, fondo: 4 };
    plano.elementos.push(batería, tarima);
    const vista = vistaPlano(plano, 900, 600);
    const px = (x: number, y: number) => [vista.izquierda + x * vista.escala, vista.arriba + vista.alto - y * vista.escala] as const;
    expect(elementoEnPunto(plano, vista, ...px(5, 3))).toBe(batería);
    expect(elementoEnPunto(plano, vista, ...px(3, 4.6))).toBe(tarima);
    expect(elementoEnPunto(plano, vista, ...px(5, 3), tarima.id)).toBe(batería);
  });
});
