import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { colgar, enEjesDe, medioAncho, medioTramo, soporteDe } from "../../frontend/stage-plot-colgado.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, inventarioPlano, leerPlano, planoNuevo, type Elemento, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { errorDePantalla, medidasPantalla, pantallaPara, repartoDeModulos, zonaDeImagen, type PantallaLed } from "../../frontend/stage-plot-modulos.ts";
import { crearPortico, medidasInicialesPortico, porticosDe } from "../../frontend/stage-plot-portico.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { cambiarPantalla, cantidadDeLuces, lucesDe, porDondeChoca, repartirLuces, tramosLibres } from "../../frontend/stage-plot-sitio.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const de = (columnas: number, filas: number, ancho = 0.5, alto = 0.5): PantallaLed => ({ columnas, filas, modulo: { ancho, alto } });
function conPortico(anchoExterior = 6, alturaLibre = 4, giro = 0) {
  const plano: Plano = { ...planoNuevo(), ancho: 14, fondo: 8, rejilla: false, elementos: [] };
  plano.elementos.push(...crearPortico(plano, { ...medidasInicialesPortico, anchoExterior, alturaLibre, x: 7, y: 4, giro }));
  return { plano, soporte: porticosDe(plano)[0].travesano };
}
function poner(plano: Plano, soporte: Elemento, e: Elemento, largo = 0) {
  e.giro = soporte.giro;
  expect(colgar(plano, e, soporte, largo)).toBeUndefined();
  plano.elementos.push(e);
  return e;
}
const led = (pantalla: PantallaLed, x = 5, y = 4): Elemento => ({ ...elementoNuevo("led", x, y), pantalla, ...medidasPantalla(pantalla) });
const lugares = (plano: Plano, soporte: Elemento) => lucesDe(plano, soporte).map(e => ({ l: enEjesDe(soporte, e.x, e.y)[0], m: medioAncho(soporte, e) })).sort((a, b) => a.l - b.l);

describe("pantalla LED por módulos", () => {
  it("de 6 × 3 a 8 × 3 pasa de 18 a 24 módulos y de 3 a 4 m", () => {
    const plano = planoNuevo(), e = led(de(6, 3));
    plano.elementos.push(e);
    const montaje = () => inventarioPlano(plano).find(g => g.grupo === "montaje")!.modelos[0];
    expect([e.ancho, e.alto, montaje().unidades]).toEqual([3, 1.5, 18]);
    expect(cambiarPantalla(plano, e, de(8, 3))).toEqual([]);
    expect([e.ancho, e.alto, e.x, e.z, montaje().unidades]).toEqual([4, 1.5, 5, 0, 24]);
    expect(montaje().nombre).toBe("Módulo de pantalla LED");
    expect(repartoDeModulos(montaje().pantallas)).toBe("módulos de 0,50 × 0,50 m · 1 pantalla (8 × 3)");
    expect(repartoDeModulos([de(8, 3), de(2, 6)], "en")).toBe("modules of 0.50 × 0.50 m · 2 screens (8 × 3 + 2 × 6)");
  });

  it("guarda y abre los módulos; el tamaño siempre sale de ellos y los planos anteriores quedan iguales", () => {
    const plano = planoNuevo();
    plano.elementos.push({ ...led(de(6, 3)), ancho: 9 }, elementoNuevo("led", 5, 2));
    const [a, b] = leerPlano(JSON.stringify(plano)).elementos;
    expect([a.ancho, a.pantalla]).toEqual([3, de(6, 3)]);
    expect([b.ancho, b.alto, "pantalla" in b]).toEqual([4.25, 1.6, false]);
    const mala = structuredClone(plano) as unknown as { elementos: Record<string, unknown>[] };
    mala.elementos[0].pantalla = { columnas: 2.5, filas: 3, modulo: { ancho: 0.5, alto: 0.5 } };
    expect(() => leerPlano(JSON.stringify(mala))).toThrow("números enteros");
    mala.elementos[0].pantalla = null;
    expect(() => leerPlano(JSON.stringify(mala))).toThrow("faltan los módulos");
    mala.elementos[0] = { ...elementoNuevo("truss", 5, 4), pantalla: de(1, 1) };
    expect(() => leerPlano(JSON.stringify(mala))).toThrow("solo una pantalla LED");
  });

  it("rechaza tamaños y cantidades fuera de rango sin tocar la pantalla", () => {
    expect(errorDePantalla(de(8, 3))).toBeUndefined();
    expect(errorDePantalla(de(0, 3))).toContain("de 1 a 40");
    expect(errorDePantalla(de(NaN, 3))).toContain("de 1 a 40");
    expect(errorDePantalla(de(3, 3, 0.05))).toContain("0,10");
    expect(errorDePantalla(de(40, 11))).toContain("400");
    const plano = planoNuevo(), e = led(de(6, 3)), antes = { ...e };
    expect(() => cambiarPantalla(plano, e, de(0, 3))).toThrow();
    expect(e).toEqual(antes);
    expect(pantallaPara(4, 1.6)).toEqual(de(8, 3));
  });

  it("dibuja un módulo por pieza, dentro de las medidas y con la imagen completa y sin deformar", () => {
    const piezas = piezasLocales(led(de(8, 3))), modulos = piezas.filter(p => p.moduloLed !== undefined), caja = limitesPiezas(piezas);
    expect(modulos).toHaveLength(24);
    expect(caja.max[0] - caja.min[0]).toBeCloseTo(4, 6);
    expect(caja.max[2] - caja.min[2]).toBeCloseTo(1.5, 6);
    const [x0, y0] = zonaDeImagen(de(8, 3), 0, 0), [, , x1, y1] = zonaDeImagen(de(8, 3), 7, 2);
    expect((x1 - x0) * 1440 / ((y1 - y0) * 600)).toBeCloseTo(4 / 1.5, 6);
    expect(Math.max(x1 - x0, y1 - y0)).toBeCloseTo(1, 6);
  });

  it("colgada conserva la cara superior y, si no cabe, dice cuánto falta y dónde", () => {
    const { plano, soporte } = conPortico(4.6, 3), e = poner(plano, soporte, led(de(6, 3)));
    expect(cambiarPantalla(plano, e, de(6, 4))).toEqual([]);
    expect(e.z + e.alto).toBeCloseTo(soporte.z, 6);
    const antes = { ...e }, libre = 2 * medioTramo(plano, soporte);
    expect(() => cambiarPantalla(plano, e, de(10, 4))).toThrow(/^Faltan [\d,]+ m de ancho entre las torres de «.+»: hay [\d,]+ m y la pantalla mediría 5,00 m\.$/);
    expect(libre).toBeLessThan(5);
    expect(() => cambiarPantalla(plano, e, de(6, 7))).toThrow("le faltan 0,5 m de altura");
    expect(e).toEqual(antes);
    expect(soporteDe(plano, e)).toBe(soporte);
  });

  it("suelta avisa con qué se cruza, por qué lado y por dónde se sale", () => {
    const plano = planoNuevo(), e = led(de(6, 3)), torre: Elemento = { ...elementoNuevo("truss", 6.85, 4), ancho: 0.3, fondo: 0.3, alto: 3 };
    plano.elementos.push(e, torre);
    expect(cambiarPantalla(plano, e, de(8, 3))).toEqual(["Se cruza 0,30 m por la derecha con «Truss»."]);
    expect(revisarPlano(plano).find(h => h.control === "equipos-encimados")?.mensaje).toContain("entra 0,30 m por la derecha en «Pantalla LED»");
    plano.elementos = [e];
    e.x = 1.5;
    expect(cambiarPantalla(plano, e, de(8, 3))).toEqual(["Se sale 0,50 m por la izquierda del espacio del plano."]);
  });

  it("el lado se mide desde el frente de la pantalla, también girada", () => {
    const e = { ...led(de(4, 3)), giro: 90 }, luz = { ...elementoNuevo("luz", 5, 5) };
    expect(porDondeChoca(e, luz)?.lado).toBe("derecha");
    expect(porDondeChoca(e, { ...luz, y: 7 })).toBeUndefined();
    expect(porDondeChoca({ ...e, giro: 0 }, { ...luz, y: 4, z: 1.4 })?.lado).toBe("arriba");
  });

  it("la comparación de versiones nombra el cambio", () => {
    const plano = planoNuevo();
    plano.elementos.push(led(de(6, 3)));
    const nuevo = leerPlano(JSON.stringify(plano));
    cambiarPantalla(nuevo, nuevo.elementos[0], de(8, 3));
    expect(compararPlanos(plano, nuevo).join(" ")).toContain("módulos de la pantalla");
  });
});

describe("luces en el espacio disponible", () => {
  it("cambia la cantidad y las reparte con el mismo espacio, sin cruces", () => {
    for (const giro of [0, 30]) {
      const { plano, soporte } = conPortico(6, 4, giro), luz = poner(plano, soporte, elementoNuevo("beam", 7, 4), 1);
      luz.entradas = [{ canal: 1, senal: "DMX" }];
      const { nuevas } = cantidadDeLuces(plano, soporte, luz, 6), l = lugares(plano, soporte), medio = medioTramo(plano, soporte);
      expect([nuevas.length, l.length, new Set(plano.elementos.map(e => e.id)).size]).toEqual([5, 6, 9]);
      expect(nuevas.every(e => !e.entradas.length)).toBe(true);
      const huecos = [l[0].l - l[0].m + medio, ...l.slice(1).map((x, i) => x.l - x.m - l[i].l - l[i].m), medio - l[5].l - l[5].m];
      for (const h of huecos) expect(h).toBeCloseTo(huecos[0], 4);
      expect(analizarPlano(plano).cruces).toEqual([]);
      expect(() => leerPlano(JSON.stringify(plano))).not.toThrow();
      const { quitadas } = cantidadDeLuces(plano, soporte, luz, 2);
      expect([quitadas.length, lucesDe(plano, soporte).length, plano.elementos.includes(luz)]).toEqual([4, 2, true]);
    }
  });

  it("deja la pantalla en su sitio y usa los dos lados", () => {
    const { plano, soporte } = conPortico(8), pantalla = poner(plano, soporte, led(de(6, 3))), x = pantalla.x;
    const luz = poner(plano, soporte, elementoNuevo("wash", 7, 4), 2.5);
    cantidadDeLuces(plano, soporte, luz, 4);
    const l = lugares(plano, soporte);
    expect(pantalla.x).toBe(x);
    expect(l.map(({ l }) => Math.sign(l))).toEqual([-1, -1, 1, 1]);
    expect(l.every(({ l, m }) => Math.abs(l) - m >= 1.5)).toBe(true);
    expect(tramosLibres(plano, soporte)).toHaveLength(2);
    expect(analizarPlano(plano).cruces).toEqual([]);
  });

  it("si no caben, dice dónde y cuánto falta, y no cambia nada", () => {
    const { plano, soporte } = conPortico(6);
    poner(plano, soporte, led(de(8, 3)));
    const luz = poner(plano, soporte, elementoNuevo("beam", 7, 4), 2.4), antes = JSON.stringify(plano);
    expect(() => cantidadDeLuces(plano, soporte, luz, 8)).toThrow(/^No caben 8 luces entre las torres de «.+»: quedan [\d,]+ m libres porque ahí también cuelga «Pantalla LED» y harían falta [\d,]+ m\.$/);
    expect(() => cantidadDeLuces(plano, soporte, luz, 0)).toThrow("desde 1");
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("avisa cuando dos luces se tocan y ofrece repartirlas; con espacio no avisa", () => {
    const { plano, soporte } = conPortico(), a = poner(plano, soporte, elementoNuevo("beam", 7, 4), 0);
    const b = poner(plano, soporte, elementoNuevo("beam", 7, 4), a.ancho - 0.1);
    const avisos = () => revisarPlano(plano).filter(h => h.control === "luces-se-tocan");
    expect(avisos()).toHaveLength(1);
    expect(avisos()[0].mensaje).toContain("se pisan 10 cm");
    colgar(plano, b, soporte, a.ancho);
    expect(avisos()[0].mensaje).toContain("se tocan");
    avisos()[0].correccion!.aplicar(plano);
    expect(avisos()).toEqual([]);
    expect(repartirLuces(plano, soporte)).toBeUndefined();
  });
});
