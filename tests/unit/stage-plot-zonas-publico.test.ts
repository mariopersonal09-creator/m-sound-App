import { describe, expect, it } from "vitest";
import { dibujar3d } from "../../frontend/stage-plot-3d.ts";
import { crearCamara, vistaInicial, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { distribuirHoja } from "../../frontend/stage-plot-hoja.ts";
import { dimensionesDelPlano, rotuloPublico, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import {
  cabeEnPlano, elementoNuevo, enPublico, franjaPublico, leerPlano, limitesEncuadre, limitesPlano, planoNuevo, rectanguloAlrededor,
  rectangulosPublico, type Plano,
} from "../../frontend/stage-plot-modelo.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";
import { recortarDelante } from "../../frontend/stage-plot-zonas-3d.ts";

const reabrir = (plano: unknown) => leerPlano(JSON.stringify(plano));
/** El caso del informe de fallas (puntos 12 y 16): tarima de 6 × 4 m, 20 m de público y 3 m alrededor. */
const informe = (cambios: Partial<Plano> = {}): Plano => ({
  ...planoNuevo(), ancho: 6, fondo: 4, publico: 20, ladoIzquierdo: 3, ladoDerecho: 3, atras: 3, adelante: 3, ...cambios,
});

describe("formatos anteriores", () => {
  it("un plano de la versión 2 con `lados` abre con el mismo espacio a cada lado y se guarda en la versión 3", () => {
    const viejo = { ...planoNuevo(), version: 2, ancho: 8, fondo: 5, publico: 10, lados: 3, atras: 2 };
    delete (viejo as Partial<Plano>).ladoIzquierdo;
    const plano = reabrir(viejo);
    expect(plano).toMatchObject({ version: 3, ladoIzquierdo: 3, ladoDerecho: 3, atras: 2, publico: 10 });
    expect("lados" in plano).toBe(false);
    expect("formaPublico" in plano).toBe(false);
    expect(limitesPlano(plano)).toEqual({ x0: -3, x1: 11, y0: -10, y1: 7 });
    expect(reabrir(plano)).toEqual(plano);
  });

  it("el público de la versión 2 conserva su forma frontal y el espacio de adelante sigue compartiendo piso", () => {
    const plano = reabrir({ ...planoNuevo(), version: 2, ancho: 8, fondo: 5, publico: 10, adelante: 3 });
    expect(rectangulosPublico(plano)).toEqual([{ x0: 0, x1: 8, y0: -10, y1: -3 }]);
    expect(reabrir({ ...plano, publico: 2 }).publico).toBe(2);
    expect(rectangulosPublico({ ...plano, publico: 2 })).toEqual([]);
    expect(limitesPlano({ ...plano, publico: 2 }).y0).toBe(-3);
  });

  it("los lados por separado mandan sobre `lados` y se validan", () => {
    const plano = reabrir({ ...planoNuevo(), lados: 3, ladoDerecho: 5 });
    expect([plano.ladoIzquierdo, plano.ladoDerecho]).toEqual([3, 5]);
    expect(() => reabrir({ ...planoNuevo(), ladoIzquierdo: -1 })).toThrow("El espacio a la izquierda");
    expect(() => reabrir({ ...planoNuevo(), ladoDerecho: 51 })).toThrow("El espacio a la derecha");
    expect(() => reabrir({ ...planoNuevo(), version: 4 })).toThrow("versiones 1 a 3");
  });

  it("la forma, el lado y el ancho del público se validan y se descartan cuando no aplican", () => {
    expect(() => reabrir({ ...informe(), formaPublico: "circular" })).toThrow("forma de la zona de público");
    expect(() => reabrir({ ...informe(), formaPublico: "lateral", ladoPublico: "arriba" })).toThrow("lado del público");
    expect(() => reabrir({ ...informe(), anchoPublico: 0.5 })).toThrow("El ancho del público");
    expect(reabrir({ ...informe(), formaPublico: "frontal", ladoPublico: "izquierda" })).not.toHaveProperty("ladoPublico");
    expect(reabrir({ ...informe(), formaPublico: "frontal" })).not.toHaveProperty("formaPublico");
    expect(reabrir({ ...informe(), formaPublico: "alrededor", anchoPublico: 30 })).not.toHaveProperty("anchoPublico");
    const sinPublico = reabrir({ ...informe(), publico: undefined, formaPublico: "lateral", anchoPublico: 10 });
    expect([sinPublico.formaPublico, sinPublico.anchoPublico]).toEqual([undefined, undefined]);
  });
});

describe("zonas de público", () => {
  it("frontal: del ancho del plano o del ancho pedido, centrado en la tarima", () => {
    expect(rectangulosPublico(informe())).toEqual([{ x0: -3, x1: 9, y0: -20, y1: -3 }]);
    expect(rectangulosPublico(informe({ anchoPublico: 30 }))).toEqual([{ x0: -12, x1: 18, y0: -20, y1: -3 }]);
    expect(limitesPlano(informe({ anchoPublico: 30 }))).toEqual({ x0: -12, x1: 18, y0: -20, y1: 7 });
  });

  it("lateral: a un costado, más allá del espacio de ese lado", () => {
    const derecha = informe({ formaPublico: "lateral", ladoDerecho: 5 });
    expect(rectangulosPublico(derecha)).toEqual([{ x0: 11, x1: 26, y0: -3, y1: 7 }]);
    const izquierda = informe({ formaPublico: "lateral", ladoPublico: "izquierda", anchoPublico: 12 });
    expect(rectangulosPublico(izquierda)).toEqual([{ x0: -20, x1: -3, y0: -4, y1: 8 }]);
    // Sin público delante, el frente llega solo al espacio de adelante.
    expect(limitesPlano(izquierda)).toEqual({ x0: -20, x1: 9, y0: -4, y1: 8 });
    expect(enPublico(izquierda, -10, 2)).toBe(true);
    expect(enPublico(izquierda, 3, -2)).toBe(false);
  });

  it("alrededor: un anillo de cuatro bloques que no se pisan y rodea el espacio de trabajo", () => {
    const plano = informe({ formaPublico: "alrededor" });
    const bloques = rectangulosPublico(plano);
    expect(bloques).toEqual([
      { x0: -20, x1: 26, y0: -20, y1: -3 }, { x0: -20, x1: 26, y0: 7, y1: 24 },
      { x0: -20, x1: -3, y0: -3, y1: 7 }, { x0: 9, x1: 26, y0: -3, y1: 7 },
    ]);
    const area = (r: { x0: number; x1: number; y0: number; y1: number }) => (r.x1 - r.x0) * (r.y1 - r.y0);
    const total = limitesPlano(plano);
    expect(bloques.reduce((suma, r) => suma + area(r), 0) + area(rectanguloAlrededor(plano))).toBeCloseTo(area(total), 9);
    expect(cabeEnPlano(plano, 0, 22)).toBe(true);
    expect(enPublico(plano, 3, 2)).toBe(false);
  });
});

describe("encuadre", () => {
  it("prioriza la tarima y lo que la rodea: del público entra una franja", () => {
    const plano = informe();
    const cuadro = limitesEncuadre(plano);
    const franja = franjaPublico(rectanguloAlrededor(plano));
    expect(franja).toBeCloseTo(1.8, 9);
    expect(cuadro).toEqual({ x0: -3, x1: 9, y0: -3 - franja, y1: 7 });
    expect(limitesEncuadre(informe({ publico: undefined }))).toEqual(rectanguloAlrededor(plano));
    // En el anillo solo cuenta la franja de delante (con sus esquinas): las otras achicarían la tarima sin decir nada nuevo.
    expect(limitesEncuadre(informe({ formaPublico: "alrededor" }))).toEqual({ x0: -3 - franja, x1: 9 + franja, y0: -3 - franja, y1: 7 });
    expect(limitesEncuadre(informe({ formaPublico: "lateral" }))).toEqual({ x0: -3, x1: 9 + franja, y0: -3, y1: 7 });
  });

  it("en pantalla no crece por equipos lejanos; en el documento sí, para no perderlos en papel", () => {
    const plano = informe({ elementos: [{ ...elementoNuevo("pa", 3, -15), id: "delay" }] });
    expect(limitesEncuadre(plano).y0).toBeCloseTo(-4.8, 9);
    expect(limitesEncuadre(plano, true).y0).toBeLessThan(-15);
  });

  it("a 1024 × 576 la tarima de 6 × 4 m ocupa buena parte de la planta, y el público queda al alcance", () => {
    // El lienzo de Planta 2D a esa ventana mide unos 418 × 300 px.
    const vista = vistaPlano(informe(), 418, 300);
    // Antes la escala salía de todo el plano: 12 m de ancho y 27 m de largo en 342 × 225 px.
    const escalaVieja = Math.min(342 / 12, 225 / 27);
    expect(vista.escala).toBeGreaterThan(escalaVieja * 2);
    expect(vista.ancho).toBeGreaterThan(100);
    expect(vista.arriba + vista.alto + vista.publico!).toBeGreaterThan(300);
    expect(vista.publico! / vista.escala).toBeCloseTo(20, 9);
    expect([vista.ladoIzq! / vista.escala, vista.ladoDer! / vista.escala, vista.atras! / vista.escala].map(v => Math.round(v * 1e9) / 1e9)).toEqual([3, 3, 3]);
  });

  it("la cámara 3D se ajusta igual con 20 m de público que con una franja corta", () => {
    const tamano = (plano: Plano) => {
      const camara = crearCamara(plano, vistaInicial, 1024, 576);
      const puntos = ([[0, 0, 0], [6, 0, 0], [6, 4, 0], [0, 4, 0]] as Vector[]).map(p => camara.proyectar(p)!);
      return Math.max(...puntos.map(p => p[0])) - Math.min(...puntos.map(p => p[0]));
    };
    expect(tamano(informe())).toBeCloseTo(tamano(informe({ publico: 4.8 })), 6);
    expect(tamano(informe())).toBeGreaterThan(tamano(informe({ publico: undefined })) * 0.8);
    // Una escucha a 20 m no aleja la cámara: queda en el borde del encuadre (solo su altura cuenta).
    const conEscucha = informe({ retardos: { referencia: "", grupo: "", temperatura: 20, margenMs: 0, escucha: { x: 3, y: -20, z: 1 } } });
    expect(tamano(conEscucha)).toBeGreaterThan(tamano(informe()) * 0.9);
  });

  it("la hoja se escala al encuadre: 20 m de público no achican la lámina", () => {
    expect(distribuirHoja(informe()).mmPorMetro).toBeCloseTo(distribuirHoja(informe({ publico: 4.8 })).mmPorMetro, 9);
    expect(distribuirHoja(informe()).mmPorMetro).toBeGreaterThan(distribuirHoja(informe({ publico: undefined })).mmPorMetro * 0.8);
  });
});

describe("dibujo y textos", () => {
  const ctxFalso = () => {
    const textos: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (datos, clave: string) => clave in datos ? datos[clave]
        : clave === "measureText" ? (t: string) => ({ width: t.length * 6 })
        : clave === "fillText" ? (t: string) => { textos.push(t); }
        : clave.startsWith("create") ? () => ({ addColorStop() {} })
        : clave === "getTransform" ? () => ({ a: 1 })
        : clave === "canvas" ? { width: 1024, height: 576 } : () => undefined,
      set: (datos, clave: string, valor) => { datos[clave] = valor; return true; },
    });
    return { ctx: ctx as unknown as CanvasRenderingContext2D, textos };
  };

  it("el rótulo de la planta dice la forma y la medida y avisa que el público sigue fuera del cuadro", () => {
    const { ctx } = ctxFalso();
    const plano = informe();
    const rotulo = rotuloPublico(ctx, vistaPlano(plano, 900, 500), plano, 900, 500, false)!;
    expect(rotulo.nombre).toBe("PÚBLICO · frontal hasta 20 m");
    expect(rotulo.aviso).toBe("sigue fuera del cuadro");
    expect(rotulo.caja.y + rotulo.caja.alto).toBeLessThanOrEqual(500);
    const lateral = informe({ formaPublico: "lateral", ladoPublico: "izquierda" });
    const vertical = rotuloPublico(ctx, vistaPlano(lateral, 420, 300), lateral, 420, 300, false)!;
    expect(vertical.vertical).toBe(true);
    expect(vertical.caja.alto).toBeGreaterThan(vertical.caja.ancho);
    expect(rotuloPublico(ctx, vistaPlano(informe({ publico: undefined }), 900, 500), informe({ publico: undefined }), 900, 500, false)).toBeUndefined();
  });

  it("el resumen de medidas nombra cada lado y la forma del público, en español y en el documento", () => {
    expect(dimensionesDelPlano(informe({ ladoDerecho: 5 }))).toBe("6 × 4 m · Tarima 0,65 m · público frontal hasta 20 m · izquierda 3 m · derecha 5 m · atrás 3 m · adelante 3 m");
    expect(dimensionesDelPlano(informe({ formaPublico: "lateral", anchoPublico: 12 }))).toContain("público lateral derecha 12 m × hasta 20 m");
    expect(dimensionesDelPlano(informe({ formaPublico: "alrededor" }))).toContain("alrededor (360°) hasta 20 m");
  });

  it("la comparación de versiones nombra los cambios de forma, ancho y cada lado", () => {
    expect(compararPlanos(informe(), informe({ formaPublico: "lateral", ladoPublico: "izquierda", anchoPublico: 12, ladoDerecho: 4 }))).toEqual([
      "Forma del público: frontal → lateral izquierda.", "Ancho del público: todo el plano → 12 m.", "Espacio a la derecha: 3 m → 4 m.",
    ]);
  });

  it("el 3D dibuja el público y lo recorta si pasa por detrás de la cámara", () => {
    const { ctx, textos } = ctxFalso();
    dibujar3d(ctx, informe(), vistaInicial, { ancho: 1024, alto: 576 } as never);
    expect(textos).toContain("PÚBLICO · frontal hasta 20 m");
    const camara = crearCamara(informe(), vistaInicial, 1024, 576);
    const enorme: Vector[] = [[-500, -500, 0], [500, -500, 0], [500, 500, 0], [-500, 500, 0]];
    const recortado = recortarDelante(camara, enorme);
    expect(recortado.length).toBeGreaterThanOrEqual(3);
    expect(recortado.every(p => camara.proyectar(p))).toBe(true);
    // De frente el piso se ve de canto: no lleva rótulo.
    const frente = ctxFalso();
    dibujar3d(frente.ctx, informe(), { ...vistaInicial, modo: "frente" }, { ancho: 1024, alto: 576 } as never);
    expect(frente.textos).not.toContain("PÚBLICO · frontal hasta 20 m");
  });

  it("con los nombres resumidos solo se nombra la banda y lo seleccionado, sin el grupo", () => {
    const bateria = { ...elementoNuevo("bateria", 3, 3), id: "bat", etiqueta: "Batería", grupo: "Ritmo" };
    const monitor = { ...elementoNuevo("monitor", 3, 1), id: "mon", etiqueta: "Monitor 1" };
    const nombres = (elementos: Plano["elementos"], opciones: object) => {
      const { ctx, textos } = ctxFalso();
      dibujar3d(ctx, informe({ elementos }), vistaInicial, { ancho: 1024, alto: 576, etiquetas: true, ...opciones } as never);
      return textos;
    };
    expect(nombres([bateria, monitor], {})).toEqual(expect.arrayContaining(["Batería · Ritmo", "Monitor 1"]));
    const resumidos = nombres([bateria, monitor], { soloPrincipales: true });
    expect(resumidos).toContain("Batería");
    expect(resumidos).not.toContain("Monitor 1");
    expect(nombres([bateria, monitor], { soloPrincipales: true, seleccionado: "mon" }).some(t => t.startsWith("Monitor 1"))).toBe(true);
    // Un plano sin instrumentos nombra todo: si no, quedaría mudo.
    expect(nombres([monitor], { soloPrincipales: true })).toContain("Monitor 1");
  });

  it("sin gente dibujada, la zona del público no achica la tarima", () => {
    const ancho = (conZonas: boolean) => {
      const camara = crearCamara(informe(), vistaInicial, 1024, 576, [], conZonas);
      return camara.proyectar([6, 0, 0])![0] - camara.proyectar([0, 0, 0])![0];
    };
    expect(ancho(false)).toBeGreaterThan(ancho(true) * 1.3);
  });
});
