import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { dibujar3d, sobreTarimas } from "../../frontend/stage-plot-3d.ts";
import { aplicarCamara, limitarCamara } from "../../frontend/stage-plot-camara-2d.ts";
import { crearCamara, detrasDeTarima, vistaInicial } from "../../frontend/stage-plot-espacio.ts";
import { guiasDeArrastre } from "../../frontend/stage-plot-guias.ts";
import { distribuirHoja } from "../../frontend/stage-plot-hoja.ts";
import { coordenadasEscenario, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, leerPlano, limitesPlano, pisoEn, planoNuevo, recortarPlano, zDeApoyo, zSobreTarima, type Elemento, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { apoyarEnTarimas, arrastrarEn3d, editarTarima, girarConCarga, moverEnGrupo, redimensionar } from "../../frontend/stage-plot-movimiento.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { bloqueDeSeleccion, duplicarSeleccion, eliminarSeleccion, moverSeleccion, ordenarSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const pieza = (tipo: Tipo, id: string, x: number, y: number, cambios: Partial<Elemento> = {}): Elemento => ({ ...elementoNuevo(tipo, x, y), id, ...cambios });
/** Tarima de 8 × 5 m a 0,65 m del piso, con 3 m a cada lado, 2 m atrás y 10 m de público. */
const montaje = (...elementos: Elemento[]): Plano => ({ ...planoNuevo(), ancho: 8, fondo: 5, publico: 10, ladoIzquierdo: 3, ladoDerecho: 3, atras: 2, elementos });
const reabrir = (plano: unknown) => leerPlano(JSON.stringify(plano));
const mover = (plano: Plano, id: string, d: [number, number]) => {
  for (const { id: cual, ...postura } of moverSeleccion(plano, new Set([id]), d)) Object.assign(plano.elementos.find(e => e.id === cual)!, postura);
  return plano.elementos.find(e => e.id === id)!;
};

describe("límites con zonas a los lados y atrás", () => {
  it("guarda y reabre equipos en los cuatro lados, a nivel del piso", () => {
    const plano = montaje(pieza("truss", "izq", -2, 2, { z: -0.65 }), pieza("truss", "der", 10, 2, { z: -0.65 }),
      pieza("energia", "atras", 4, 6, { z: -0.65 }), pieza("pa", "frente", 4, -5, { z: -0.65 }), pieza("voz", "voz", 4, 2));
    plano.cotas = [{ a: [-3, 7], b: [11, -10] }];
    plano.retardos = { referencia: "frente", grupo: "", temperatura: 20, margenMs: 0, escucha: { x: -2, y: -9, z: 0.95 } };
    expect(reabrir(plano)).toEqual(plano);
  });

  it.each([[-3.01, 2], [11.01, 2], [4, 7.01], [4, -10.01]])("rechaza (%d; %d), fuera de las zonas", (x, y) => {
    expect(() => reabrir(montaje(pieza("pa", "p", x, y)))).toThrow("debe ser");
  });

  it("no deja bajar del piso: 0 sobre la tarima y −0,65 alrededor", () => {
    expect(() => reabrir(montaje(pieza("pa", "p", 4, 2, { z: -0.1 })))).toThrow("Z debe ser");
    expect(() => reabrir(montaje(pieza("pa", "p", -1, 2, { z: -0.66 })))).toThrow("Z debe ser");
    expect(Object.is(pisoEn({ ancho: 8, fondo: 5, alturaEscenario: 0 }, -1, 0), 0)).toBe(true);
  });

  it("rechaza medidas de zona inválidas", () => {
    for (const valor of [-1, 51, "3", null]) {
      expect(() => reabrir({ ...montaje(), lados: valor })).toThrow("El espacio a los lados");
      expect(() => reabrir({ ...montaje(), atras: valor })).toThrow("El espacio de atrás");
    }
  });

  it("sin zonas, los bordes y el formato siguen iguales", () => {
    const plano = { ...planoNuevo(), elementos: [pieza("pa", "p", 2, 0)] };
    expect(reabrir(plano)).toEqual(plano);
    expect(Object.keys(reabrir(plano)).sort()).toEqual(Object.keys(plano).sort());
    expect(() => reabrir({ ...plano, elementos: [pieza("pa", "p", -0.01, 1)] })).toThrow("X debe ser");
    expect(() => reabrir({ ...plano, elementos: [pieza("pa", "p", 1, 6.01)] })).toThrow("Y debe ser");
  });

  it("un plano guardado con la zona de público y cajas a la altura de la tarima abre igual", () => {
    const plano = { ...planoNuevo(), publico: 20, elementos: [pieza("pa", "p", 4, -10)] };
    expect(reabrir(plano)).toEqual(plano);
  });
});

describe("espacio de adelante", () => {
  const { publico: _, ...sinPublico } = montaje(pieza("sub", "s", 4, -2, { z: -0.65 }));
  const conAdelante: Plano = { ...sinPublico, adelante: 3 };

  it("admite equipos delante de la tarima sin zona de público, en el piso", () => {
    expect(reabrir(conAdelante)).toEqual(conAdelante);
    expect(() => reabrir({ ...conAdelante, elementos: [pieza("sub", "s", 4, -3.01, { z: -0.65 })] })).toThrow("Y debe ser");
    for (const adelante of [-1, 51, "3", null]) expect(() => reabrir({ ...conAdelante, adelante })).toThrow("El espacio de adelante");
    expect(mover({ ...conAdelante, elementos: [pieza("sub", "s", 4, 1)] }, "s", [0, -3])).toMatchObject({ y: -2, z: -0.65 });
    expect(analizarPlano(conAdelante).avisos).toEqual([]);
  });

  it("con zona de público, el plano llega hasta la mayor de las dos", () => {
    expect(limitesPlano({ ...conAdelante, publico: 10 }).y0).toBe(-10);
    expect(limitesPlano({ ...conAdelante, publico: 2 }).y0).toBe(-3);
    const plano: Plano = { ...conAdelante, publico: 10, elementos: [pieza("pa", "p", 4, -8, { z: -0.65 }), pieza("sub", "s", 4, -2, { z: -0.65 })] };
    redimensionar(plano, () => { delete plano.publico; });
    expect(plano.elementos.map(e => [e.y, e.z])).toEqual([[-3, -0.65], [-2, -0.65]]);
  });

  it("se ve en la planta, la hoja y la comparación de versiones", () => {
    const vista = vistaPlano(conAdelante, 900, 700);
    expect(vista.publico! / vista.escala).toBeCloseTo(3, 9);
    expect(distribuirHoja({ ...conAdelante, adelante: 30 }).mmPorMetro).toBeLessThan(distribuirHoja(conAdelante).mmPorMetro);
    expect(compararPlanos(sinPublico, conAdelante)).toEqual(["Espacio de adelante: 0 m → 3 m."]);
    expect(recortarPlano({ ...conAdelante, areaImpresion: { x: 0, y: 0, ancho: 8, fondo: 5 } }).adelante).toBeUndefined();
  });
});

describe("apoyo en el piso real", () => {
  it("baja al salir de la tarima y vuelve a subir al entrar", () => {
    const plano = montaje(pieza("pa", "p", 1, 2));
    expect(mover(plano, "p", [-3, 0])).toMatchObject({ x: -2, z: -0.65 });
    expect(mover(plano, "p", [4, 0])).toMatchObject({ x: 2, z: 0 });
  });

  it("respeta una altura puesta a mano", () => {
    expect(mover(montaje(pieza("truss", "t", 4, 2, { z: 4 })), "t", [-6, 0]).z).toBe(4);
  });

  it("no deja un equipo enterrado al entrar con una altura manual por debajo de la tarima", () => {
    expect(mover(montaje(pieza("pa", "p", -2, 2, { z: -0.3 })), "p", [4, 0]).z).toBe(0);
  });

  it("una tarima auxiliar baja al piso con su carga, también al duplicar y en 3D", () => {
    const nuevo = () => montaje(pieza("tarima", "t", 1.5, 2.5, { ancho: 1, fondo: 1, alto: 0.3 }), pieza("sub", "s", 1.5, 2.5, { z: 0.3 }));
    const a = nuevo();
    mover(a, "t", [-3, 0]);
    expect(a.elementos.map(e => [e.x, e.z])).toEqual([[-1.5, -0.65], [-1.5, expect.closeTo(-0.35, 9)]]);
    expect(reabrir(a)).toEqual(a);
    const b = nuevo();
    arrastrarEn3d(b, b.elementos[0], [-1.5, 2.5, 0], 0);
    expect(b.elementos.map(e => [e.x, e.z])).toEqual([[-1.5, -0.65], [-1.5, expect.closeTo(-0.35, 9)]]);
    arrastrarEn3d(b, b.elementos[0], [1.5, 2.5, 0], 0);
    expect(b.elementos.map(e => [e.x, e.z])).toEqual([[1.5, 0], [1.5, 0.3]]);
    const c = montaje(pieza("tarima", "t", 7.6, 2.5, { ancho: 0.5, fondo: 0.5, alto: 0.3 }), pieza("sub", "s", 7.6, 2.5, { z: 0.3 }));
    const copia = duplicarSeleccion(c, c.elementos, ["t2", "s2"])!;
    expect(copia[0].x).toBeGreaterThan(8);
    expect(copia.map(e => e.z)).toEqual([-0.65, expect.closeTo(-0.35, 9)]);
  });

  it("una tarima al lado, a la misma altura, prolonga el escenario", () => {
    const plano = montaje(pieza("tarima", "t", -1, 2, { ancho: 2, fondo: 2, alto: 0.65, z: -0.65 }), pieza("pa", "p", 2, 2));
    expect(mover(plano, "p", [-3, 0])).toMatchObject({ x: -1, z: 0 });
    expect(zSobreTarima(plano, plano.elementos[1])).toBeUndefined();
    expect(mover(plano, "p", [0, 2.5]).z).toBe(-0.65);
  });

  it("en la vista de frente la altura no baja del piso del lugar", () => {
    const plano = montaje(pieza("pa", "p", -1, 2, { z: 1 }));
    arrastrarEn3d(plano, plano.elementos[0], [-1, 2, -5], 1);
    expect(plano.elementos[0].z).toBe(-0.65);
    arrastrarEn3d(plano, plano.elementos[0], [2, 2, -5], 1);
    expect(plano.elementos[0].z).toBe(0);
  });

  it("los campos y el giro de un grupo llegan a las zonas y cambian de piso", () => {
    const plano = montaje(pieza("pa", "a", 0.5, 2, { grupo: "G" }), pieza("pa", "b", 2.5, 2, { grupo: "G" }));
    plano.elementos[0].x = -1.5;
    moverEnGrupo(plano, plano.elementos[0], 0.5, 2);
    apoyarEnTarimas(plano, plano.elementos[0]);
    expect(plano.elementos.map(e => [e.x, e.z])).toEqual([[-1.5, -0.65], [0.5, 0]]);
    expect(girarConCarga(plano, plano.elementos[0], 180)).toBe(true);
    apoyarEnTarimas(plano, plano.elementos[0]);
    expect(plano.elementos.map(e => [e.x, e.z])).toEqual([[0.5, 0], [-1.5, -0.65]]);
  });
});

describe("cambiar medidas con equipos alrededor", () => {
  it("quitar las zonas lleva todo al borde de la tarima y a su nivel", () => {
    const plano = montaje(pieza("pa", "a", -2, 2, { z: -0.65 }), pieza("tarima", "t", 4, 6.5, { z: -0.65, alto: 0.3 }), pieza("sub", "s", 4, 6.5, { z: -0.35 }), pieza("truss", "v", 10, 2, { z: 3 }));
    expect(redimensionar(plano, () => { delete plano.ladoIzquierdo; delete plano.ladoDerecho; delete plano.atras; })).toBe(4);
    expect(plano.elementos.map(e => [e.x, e.y, e.z])).toEqual([[0, 2, 0], [4, 5, 0], [4, 5, 0.3], [8, 2, 3]]);
    expect(reabrir(plano)).toEqual(plano);
  });

  it("al cambiar la altura de la tarima, lo del piso sigue en el piso", () => {
    const plano = montaje(pieza("pa", "a", -2, 2, { z: -0.65 }), pieza("pa", "b", 2, 2), pieza("pa", "colgado", -2, 3, { z: 2 }),
      pieza("tarima", "t", 10, 2, { z: -0.65, alto: 0.3 }), pieza("sub", "s", 10, 2, { z: -0.35 }));
    redimensionar(plano, () => { plano.alturaEscenario = 1.2; });
    expect(plano.elementos.map(e => e.z)).toEqual([-1.2, 0, 2, -1.2, expect.closeTo(-0.9, 9)]);
    redimensionar(plano, () => { plano.alturaEscenario = 0; });
    expect(plano.elementos.map(e => e.z)).toEqual([0, 0, 2, 0, 0.3]);
    expect(reabrir(plano).elementos).toHaveLength(5);
  });

  it("la escucha del piso conserva su altura sobre él; la del escenario no cambia", () => {
    const conEscucha = (y: number): Plano => ({ ...montaje(pieza("pa", "p", 4, 1)), retardos: { referencia: "p", grupo: "", temperatura: 20, margenMs: 0, escucha: { x: 4, y, z: 0.95 } } });
    const abajo = conEscucha(-8), arriba = conEscucha(2);
    for (const plano of [abajo, arriba]) redimensionar(plano, () => { plano.alturaEscenario = 1.2; });
    expect([abajo.retardos!.escucha!.z, arriba.retardos!.escucha!.z]).toEqual([0.4, 0.95]);
    expect(reabrir(abajo)).toEqual(abajo);
    redimensionar(abajo, () => { abajo.alturaEscenario = 0.65; });
    expect(abajo.retardos!.escucha!.z).toBe(0.95);
    redimensionar(abajo, () => { abajo.ladoIzquierdo = abajo.ladoDerecho = 5; });
    expect(abajo.retardos!.escucha!.z).toBe(0.95);
  });

  it("al ensanchar o angostar la tarima, lo que cambia de piso se apoya de nuevo", () => {
    const plano = montaje(pieza("pa", "a", 9, 2, { z: -0.65 }));
    redimensionar(plano, () => { plano.ancho = 10; });
    expect(plano.elementos[0]).toMatchObject({ x: 9, z: 0 });
    redimensionar(plano, () => { plano.ancho = 8; });
    expect(plano.elementos[0]).toMatchObject({ x: 9, z: -0.65 });
  });

  it("sin zonas no cambia ninguna altura", () => {
    const plano = { ...planoNuevo(), elementos: [pieza("tarima", "t", 9, 5, { alto: 0.3 }), pieza("sub", "s", 9, 5, { z: 0.3 }), pieza("pa", "p", 2, 2, { z: 1.1 })] };
    redimensionar(plano, () => { plano.ancho = 6; plano.alturaEscenario = 1; });
    expect(plano.elementos.map(e => [e.x, e.z])).toEqual([[6, 0], [6, 0.3], [2, 1.1]]);
  });
});

describe("planta, hoja y 3D", () => {
  const plano = montaje();

  it("la planta encuadra las zonas alrededor y deja el público al alcance del desplazamiento", () => {
    const vista = vistaPlano(plano, 900, 700);
    const esquinas = [[vista.izquierda - vista.ladoIzq!, vista.arriba - vista.atras!], [vista.izquierda + vista.ancho + vista.ladoDer!, vista.arriba + vista.alto + vista.publico!]];
    // Los lados y el fondo entran en el cuadro; el público de 10 m sigue más abajo.
    expect(esquinas[0][0]).toBeGreaterThanOrEqual(0);
    expect(esquinas[0][1]).toBeGreaterThanOrEqual(0);
    expect(esquinas[1][0]).toBeLessThanOrEqual(900);
    expect(esquinas[1][1]).toBeGreaterThan(700);
    const [a, b] = esquinas.map(([x, y]) => coordenadasEscenario(vista, x, y));
    expect([a.x, a.y, b.x, b.y].map(v => Math.round(v * 1e9) / 1e9)).toEqual([-3, 7, 11, -10]);
    const hasta = limitarCamara(vista, 900, 700, { zoom: 1, dx: 0, dy: -1e6 });
    expect(esquinas[1][1] + hasta.dy).toBeLessThanOrEqual(700);
    const { dx, dy } = limitarCamara(vista, 900, 700, { zoom: 4, dx: 1e6, dy: 1e6 });
    const cerca = aplicarCamara(vista, 900, 700, { zoom: 4, dx, dy });
    expect(cerca.izquierda - cerca.ladoIzq!).toBeGreaterThan(0);
    expect(cerca.arriba - cerca.atras!).toBeGreaterThan(0);
  });

  it("la hoja reserva el espacio de las zonas", () => {
    expect(distribuirHoja(plano).mmPorMetro).toBeLessThan(distribuirHoja({ ...plano, ladoIzquierdo: undefined, ladoDerecho: undefined, atras: undefined }).mmPorMetro);
  });

  it("el recorte de impresión sigue siendo de la tarima", () => {
    const recorte = recortarPlano({ ...montaje(pieza("pa", "p", -2, 2)), areaImpresion: { x: 0, y: 0, ancho: 8, fondo: 5 } });
    expect([recorte.ladoIzquierdo, recorte.atras, recorte.elementos.length]).toEqual([undefined, undefined, 0]);
  });

  it("las guías miden al borde de la tarima y al final de la zona", () => {
    const { distancias } = guiasDeArrastre(montaje(pieza("pa", "p", 9.5, 2)), new Set(["p"]), 30)!;
    const radio = elementoNuevo("pa", 0, 0).ancho / 2;
    expect(distancias[0].metros).toBeCloseTo(1.5 - radio, 9);
    expect(distancias[1].metros).toBeCloseTo(1.5 - radio, 9);
  });

  it("decide qué tapa la tarima según el lado de la cámara", () => {
    const camara = crearCamara(plano, vistaInicial, 900, 600);
    const tapa = (min: number[], max: number[], c = camara) => detrasDeTarima(plano, c, min, max);
    expect(tapa([3, 5.5], [4, 6.5])).toBe(true);
    expect(tapa([3, -3], [4, -2])).toBe(false);
    expect(tapa([3, 2], [4, 3])).toBe(false);
    expect(tapa([-2, 6], [9, 6.5])).toBe(true);
    const atras = crearCamara(plano, { ...vistaInicial, azimut: Math.PI }, 900, 600);
    expect(tapa([3, 5.5], [4, 6.5], atras)).toBe(false);
    expect(tapa([3, -3], [4, -2], atras)).toBe(true);
  });

  it("un cable baja de la tarima al piso en el borde", () => {
    expect(sobreTarimas([[2, 2, 0], [-2, 2, 0]], [], { ancho: 8, fondo: 5, alturaEscenario: 0.65 }))
      .toEqual([[2, 2, 0], [0, 2, 0], [0, 2, -0.65], [-2, 2, -0.65]]);
    expect(sobreTarimas([[2, 2, 0], [-2, 2, 0]], [])).toEqual([[2, 2, 0], [-2, 2, 0]]);
  });
});

describe("revisión", () => {
  const avisos = (...elementos: Elemento[]) => analizarPlano(montaje(...elementos)).avisos.map(a => a.texto);

  it("acepta torres en el piso y un truss que cruza por encima de la tarima", () => {
    expect(avisos(pieza("truss", "i", -1, 2, { ancho: 0.3, alto: 4, z: -0.65 }), pieza("truss", "a", 4, 2, { ancho: 10.4, z: 3.35 }))).toEqual([]);
  });

  it("avisa si algo sale de la zona, vuela desde la tarima o se mete en ella", () => {
    expect(avisos(pieza("truss", "t", -2.5, 2, { ancho: 2, z: -0.65 }))[0]).toContain("sale de la zona que rodea la tarima");
    expect(avisos(pieza("tarima", "t", 0.5, 2, { ancho: 2, fondo: 1 }))[0]).toBe("sale de la tarima 50 cm");
    const choque = montaje(pieza("tarima", "t", -0.5, 2, { ancho: 2, fondo: 1, z: -0.65 }));
    expect(revisarPlano(choque).map(h => h.control)).toContain("choca-con-tarima");
  });

  it("la comparación de versiones nombra los cambios", () => {
    expect(compararPlanos({ ...montaje(), ladoIzquierdo: undefined, ladoDerecho: undefined }, { ...montaje(), atras: 4 })).toEqual(["Espacio a la izquierda: 0 m → 3 m.", "Espacio a la derecha: 0 m → 3 m.", "Espacio de atrás: 2 m → 4 m."]);
  });
});

describe("tarimas y grupos que cruzan el borde", () => {
  const cargada = (x: number) => montaje(pieza("tarima", "t", x, 2.5, { ancho: 2, fondo: 2, alto: 0.3, z: -0.65 }), pieza("sub", "s", x + 0.7, 2.5, { z: -0.35 }));
  const alturas = (plano: Plano) => plano.elementos.map(e => e.z);

  it("si la carga entra antes que su tarima, la tarima sube al escenario y siguen juntas", () => {
    const plano = cargada(-1.5);
    mover(plano, "t", [1, 0]);
    expect(alturas(plano)).toEqual([0, 0.3]);
    expect(reabrir(plano)).toEqual(plano);
    mover(plano, "t", [-1, 0]);
    expect(alturas(plano)).toEqual([-0.65, expect.closeTo(-0.35, 9)]);
  });

  it("lo mismo al girar y en un solo arrastre 3D de ida y vuelta", () => {
    const giro = montaje(pieza("tarima", "t", -0.5, 2.5, { ancho: 2, fondo: 2, alto: 0.3, z: -0.65 }), pieza("sub", "s", -0.5, 3.3, { z: -0.35 }));
    expect(girarConCarga(giro, giro.elementos[0], 270)).toBe(true);
    apoyarEnTarimas(giro, giro.elementos[0]);
    expect(alturas(giro)).toEqual([0, 0.3]);
    const plano = cargada(-1.5);
    for (const x of [-0.5, 3, -0.5, -2.5]) arrastrarEn3d(plano, plano.elementos[0], [x, 2.5, -0.65], -0.65);
    expect(plano.elementos.map(e => [e.x, e.z])).toEqual([[-2.5, -0.65], [expect.closeTo(-1.8, 9), expect.closeTo(-0.35, 9)]]);
  });

  it("al subir un equipo en 3D, su grupo también se apoya en el piso que le toca", () => {
    const plano = montaje(pieza("pa", "a", -2, 2, { z: -0.65, grupo: "G" }), pieza("pa", "b", -1, 2, { z: -0.65, grupo: "G" }));
    arrastrarEn3d(plano, plano.elementos[0], [1, 2, 0.5], -0.65);
    expect(alturas(plano)).toEqual([0.5, 0]);
  });

  it("arrastrar en 3D la carga agrupada con su tarima no la deja flotando", () => {
    const plano = montaje(pieza("tarima", "t", 1, 2.5, { ancho: 1, fondo: 1, alto: 0.3, grupo: "G" }), pieza("sub", "s", 1, 2.5, { z: 0.3, grupo: "G" }));
    for (const x of [-1, -1.5]) arrastrarEn3d(plano, plano.elementos[1], [x, 2.5, 0.3], 0.3);
    expect(alturas(plano)).toEqual([-0.65, expect.closeTo(-0.35, 9)]);
  });

  it("al angostar una tarima, lo que deja de estar encima baja al piso", () => {
    const plano = cargada(-1.5);
    editarTarima(plano, plano.elementos[0], "ancho", 0.6);
    expect(alturas(plano)).toEqual([-0.65, -0.65]);
  });

  it("sin zonas, un equipo agrupado recupera su altura manual al volver de un arrastre vertical", () => {
    const plano: Plano = { ...planoNuevo(), rejilla: false, elementos: [pieza("tarima", "t", 2, 3, { alto: 0.3, grupo: "G" }), pieza("pa", "p", 2, 3, { z: 0.95, grupo: "G" })] };
    arrastrarEn3d(plano, plano.elementos[1], [2, 3, 0.35], 0.95);
    expect(plano.elementos[1].z).toBe(0.3);
    arrastrarEn3d(plano, plano.elementos[1], [2.5, 3, 0.95], 0.95);
    expect(plano.elementos[1].z).toBe(0.95);
  });

  it("el borde calculado no pierde decimales", () => {
    const plano: Plano = { ...planoNuevo(), ancho: 6.1, ladoIzquierdo: 0.1, ladoDerecho: 0.1, rejilla: false, elementos: [pieza("pa", "a", 5.7, 2, { grupo: "G" }), pieza("pa", "b", 5.1, 2, { grupo: "G" })] };
    moverEnGrupo(plano, plano.elementos[0], 4.1, 2);
    apoyarEnTarimas(plano, plano.elementos[0]);
    expect(plano.elementos[1].x).toBe(6.2);
    expect(reabrir(plano).elementos).toHaveLength(2);
  });

  it("ninguna secuencia de cambios deja un plano que no se pueda volver a abrir", () => {
    let semilla = 20261220;
    const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 2 ** 32; };
    const entre = (a: number, b: number) => Math.round((a + azar() * (b - a)) * 100) / 100;
    const uno = <T,>(lista: readonly T[]) => lista[Math.floor(azar() * lista.length)];
    for (let i = 0; i < 250; i++) {
      const plano: Plano = { ...planoNuevo(), ancho: entre(3, 12), fondo: entre(3, 8), alturaEscenario: uno([0, 0.3, 0.65, 1.2]), rejilla: azar() < 0.5,
        publico: entre(1, 20), ladoIzquierdo: entre(0.1, 8), ladoDerecho: entre(0.1, 8), atras: entre(0.1, 6), adelante: entre(0.1, 6), elementos: [] };
      const punto = (): [number, number] => { const l = limitesPlano(plano); return [entre(l.x0, l.x1), entre(l.y0, l.y1)]; };
      for (let j = 0; j < 7; j++) {
        const e = pieza(j < 2 ? "tarima" : uno(["pa", "sub", "truss"] as const), `e${j}`, ...punto(), { giro: uno([0, 30, 90]), ...(azar() < 0.4 ? { grupo: "G" } : {}) });
        if (j < 2) Object.assign(e, { ancho: entre(0.5, 3), fondo: entre(0.5, 3), alto: uno([0.2, 0.65]) });
        else if (azar() < 0.6) Object.assign(e, { x: plano.elementos[j % 2].x, y: plano.elementos[j % 2].y });
        e.z = zDeApoyo(plano, e);
        plano.elementos.push(e);
      }
      for (let paso = 0; paso < 10 && plano.elementos.length; paso++) {
        const e = uno(plano.elementos), ids = new Set([e.id, uno(plano.elementos).id]), [x, y] = punto();
        const posar = (posturas: ReturnType<typeof moverSeleccion> = []) => { for (const { id, ...p } of posturas) Object.assign(plano.elementos.find(o => o.id === id)!, p); };
        const accion = uno(["mover", "ordenar", "duplicar", "eliminar", "girar", "campo", "3d", "tarima", "medidas"] as const);
        if (accion === "mover") posar(moverSeleccion(plano, ids, [entre(-6, 6), entre(-6, 6)]));
        if (accion === "ordenar") posar(ordenarSeleccion(plano, ids, uno(["izquierda", "derecha", "frente", "fondo"] as const)));
        if (accion === "duplicar" && plano.elementos.length < 20) {
          const bloque = bloqueDeSeleccion(plano, ids);
          plano.elementos.push(...duplicarSeleccion(plano, bloque, bloque.map((_, k) => `c${i}-${paso}-${k}`)) ?? []);
        }
        if (accion === "eliminar") plano.elementos = eliminarSeleccion(plano, new Set([e.id]));
        if (accion === "girar" && girarConCarga(plano, e, uno([0, 45, 90, 270]))) apoyarEnTarimas(plano, e);
        if (accion === "campo") { const [a, b] = [e.x, e.y]; e.x = x; moverEnGrupo(plano, e, a, b); apoyarEnTarimas(plano, e); }
        if (accion === "3d") { const z = e.z; arrastrarEn3d(plano, e, [x, y, z], z); arrastrarEn3d(plano, e, [...punto(), z + uno([0, 1, -1])], z); }
        if (accion === "tarima" && e.tipo === "tarima") editarTarima(plano, e, uno(["ancho", "fondo", "alto"] as const), entre(0.3, 2));
        if (accion === "medidas") redimensionar(plano, () => { plano.ancho = entre(2, 12); plano.alturaEscenario = entre(0, 2); plano.ladoIzquierdo = entre(0.1, 5); plano.ladoDerecho = entre(0.1, 5); });
        expect(() => reabrir(plano), `${i}.${paso} ${accion}`).not.toThrow();
      }
    }
  });
});

it("la luz del escenario se pinta sobre la tarima; la del piso de alrededor, antes que ella", () => {
  const orden = (plano: Plano) => {
    const trazos: string[] = [], degradado = { addColorStop() {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (datos, clave: string) => clave in datos ? datos[clave]
        : clave === "measureText" ? () => ({ width: 10 })
        : clave.startsWith("create") ? (...a: number[]) => { if (a.length === 6 && a[0] === 0 && a[5] === 1) trazos.push("luz"); return degradado; }
        : clave === "fill" ? () => { trazos.push("cara"); } : () => undefined,
    });
    dibujar3d(ctx as never, plano, vistaInicial, { ancho: 900, alto: 600, haces: true } as never);
    return trazos;
  };
  const par = (y: number) => orden(montaje(pieza("parLed", "l", 4, y, { z: 3 })));
  const antes = (trazos: string[]) => trazos.slice(0, trazos.indexOf("luz")).filter(t => t === "cara").length;
  expect(par(4)).toContain("luz");
  expect(antes(par(4))).toBeGreaterThan(antes(par(-2)));
});
