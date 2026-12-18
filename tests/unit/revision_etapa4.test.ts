// Correcciones de la revisión de código de la Etapa 4: una prueba por fallo, más los casos que
// no tenían prueba. El perfil de esta prueba es INVENTADO: no representa a ningún producto.
import { describe, expect, it } from "vitest";
import type { ConfiguracionArreglo } from "../../compartido/core/arreglo.ts";
import { promedioEnBanda, type BandaFrecuencia } from "../../compartido/core/bandas.ts";
import { corteVertical, perfilFrenteFondo } from "../../compartido/core/corte.ts";
import { directividadDesdePolar, directividadLinea, type Directividad } from "../../compartido/core/elemento.ts";
import type { Mapa } from "../../compartido/core/mapa.ts";
import {
  cuadraticaArreglo, fuentesDeArreglo, nivelesEnPuntos, puntosBandaArreglo, trayectos, type Trayecto,
} from "../../compartido/core/motor_arreglo.ts";
import {
  diferenciaDeFase, directividadDesdePerfil, interpolarFase, leerPerfilArreglo, leerPerfilDatos, opcionesDesdePerfil,
  type PerfilArreglo,
} from "../../compartido/core/perfil_arreglo.ts";
import { polarOmnidireccional } from "../../compartido/core/polar.ts";
import { procedencia } from "../../compartido/core/resultado.ts";
import { resumenUniformidad } from "../../compartido/core/uniformidad.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const C = 343;
const g = (x: number) => (x * Math.PI) / 180;
const omni = polarOmnidireccional(1000);
const basicas = { nivelEje: 0, distanciaReferencia: 1, escala: "relativa" as const };
const curva = (angulos: number[], ganancia: number[], fase: number[]) => ({ angulos_grados: angulos, ganancia_db: ganancia, fase_grados: fase });

function columna(n: number, extra: Partial<ConfiguracionArreglo> = {}): ConfiguracionArreglo {
  return {
    nombre: "L", colgado: { x: 0, y: 0, z: 7 }, azimut: 0, inclinacionSuperior: 0,
    angulos: Array(n - 1).fill(0), altura: 0.35, retrocesoCentro: 0, ...extra,
  };
}

/** Perfil inventado con dos bandas; la fase a 180° de azimut cruza ±180° entre 1 y 2 kHz. */
function perfilDePrueba(): PerfilArreglo {
  // Cada banda con su propia curva vertical (objetos distintos), para poder cambiar una sola.
  const vertical = () => curva([-90, 0, 90], [0, 0, 0], [0, 0, 0]);
  return {
    formato: "msound-perfil-arreglo", version: 1,
    modelo: "PRUEBA-2", fabricante: "Inventado", fuente: "Datos inventados para pruebas automáticas",
    elemento: { altura_m: 0.3, retroceso_centro_acustico_m: 0, bisagra: "delantera" },
    angulos_permitidos_grados: [0, 1, 2],
    nivel_eje: { valor_db: 97, distancia_m: 1, escala: "calibrada", condicion: "Inventada" },
    latencia_s: 0.0012,
    directividad: {
      referencia_fase: "Centro acústico",
      bandas: [
        { frecuencia_hz: 1000, horizontal: curva([-180, 0, 180], [0, 0, 0], [170, 0, 170]), vertical: vertical() },
        { frecuencia_hz: 2000, horizontal: curva([-180, 0, 180], [0, 0, 0], [-170, 0, -170]), vertical: vertical() },
      ],
    },
  };
}

describe("1. fase del perfil por el camino más corto", () => {
  it("diferencia envuelta a ±180°", () => {
    expect(diferenciaDeFase(170, -170)).toBe(20);
    expect(diferenciaDeFase(-170, 170)).toBe(-20);
    expect(diferenciaDeFase(10, 350)).toBe(-20);
    expect(diferenciaDeFase(0, 180)).toBe(180);
  });

  it("entre ángulos: de 170° a −170° pasa por 180°, no por 0°", () => {
    expect(Math.abs(interpolarFase([0, 10], [170, -170], 5))).toBeCloseTo(180, 10);
  });

  it("en una muestra devuelve su dato aunque la vecina esté desenrollada", () => {
    expect(interpolarFase([-60, 0, 60], [200, 0, 30], 0)).toBe(0);
    expect(interpolarFase([0, 90, 180], [-170, 170, 0], 90)).toBe(170);
  });

  it("entre bandas: a √2 kHz la fase es ±180° y D apunta al lado negativo", () => {
    const d = directividadDesdePerfil(perfilDePrueba()).preparar(Math.PI, 0, C)(1000 * Math.SQRT2);
    expect(d.re).toBeCloseTo(-1, 10);
    expect(d.im).toBeCloseTo(0, 10);
  });
});

describe("2. mensaje del límite según el cálculo", () => {
  const fuentes = fuentesDeArreglo(columna(24), { ...basicas, directividad: directividadLinea(0.35, omni) });
  const banda: BandaFrecuencia = { centro: 7943, inferior: 7079, superior: 8913 };
  const espectro = { tipo: "banda" as const, banda, excitacion: "rosa" as const };

  it("el corte dice «Corte» y aconseja su propio paso", () => {
    const corte = { origen: { x: 0, y: 0 }, azimut: 0, uMin: -1, uMax: 30, zMin: 0, zMax: 10, paso: 0.05 };
    try {
      corteVertical(fuentes, corte, espectro, "coherente", C);
      expect.unreachable("debía pasar del límite");
    } catch (error) {
      expect(error).toBeInstanceOf(ErrorDeEntrada);
      expect((error as ErrorDeEntrada).campo).toBe("Corte");
      expect((error as Error).message).toMatch(/^Corte: .*Aumenta el paso del corte/);
    }
  });

  it("una página puede pedir un límite menor que el del núcleo", () => {
    const corte = { origen: { x: 0, y: 0 }, azimut: 0, uMin: 0, uMax: 10, zMin: 0, zMax: 5, paso: 0.5 };
    expect(() => corteVertical(fuentes, corte, espectro, "coherente", C, 1000)).toThrow(/el máximo es 1\.000\./);
    expect(() => corteVertical(fuentes, { ...corte, paso: 5 }, espectro, "coherente", C, 1_000_000)).not.toThrow();
  });

  it("por defecto sigue diciendo «Malla»", () => {
    const muchos = Array.from({ length: 300_000 }, (_, k) => ({ x: 0, y: 3 + k * 1e-4, z: 1.2 }));
    expect(() => nivelesEnPuntos(fuentes, muchos, espectro, "coherente", C)).toThrow(/^Malla: .*paso de la malla/);
  });
});

describe("4. el perfil aporta nivel, escala y latencia", () => {
  it("opcionesDesdePerfil usa el nivel en el eje, su distancia, su escala y la latencia de cada elemento", () => {
    const op = opcionesDesdePerfil(perfilDePrueba(), 3);
    expect(op.nivelEje).toBe(97);
    expect(op.distanciaReferencia).toBe(1);
    expect(op.escala).toBe("calibrada");
    expect(op.retardos).toEqual([0.0012, 0.0012, 0.0012]);
    const fuentes = fuentesDeArreglo(columna(3, { altura: 0.3 }), op);
    expect(fuentes.every(f => f.retardo === 0.0012 && f.nivelEje === 97 && f.escala === "calibrada")).toBe(true);
    expect(() => opcionesDesdePerfil(perfilDePrueba(), 0)).toThrow(/entero mayor o igual que 1/);
  });
});

describe("5. perfil del frente al fondo", () => {
  const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadDesdePolar(omni) });
  const espectro = { tipo: "frecuencia" as const, frecuencia: 1000 };

  it("siempre llega al fondo, aunque el paso no divida el tramo", () => {
    const p = perfilFrenteFondo(fuentes, { origen: { x: 0, y: 0 }, azimut: 0, desde: 3, hasta: 30, paso: 0.4, alturaOido: 1.2 }, espectro, "coherente", C);
    expect(p.distancias[p.distancias.length - 1]).toBe(30);
    expect(p.distancias[p.distancias.length - 2]).toBeCloseTo(29.8, 9);
  });

  it("si un extremo cae sobre un elemento, la caída usa el primer punto con nivel", () => {
    const z = fuentes[0].posicion.z;
    const p = perfilFrenteFondo(fuentes, { origen: { x: 0, y: 0 }, azimut: 0, desde: 0, hasta: 10, paso: 1, alturaOido: z }, espectro, "coherente", C);
    expect(p.niveles[0]).toBeNaN();
    expect(p.caidaFrenteFondo).toBeCloseTo(p.niveles[1] - p.niveles[10], 12);
    expect(p.caidaFrenteFondo).toBeCloseTo(20 * Math.log10(10), 9);
  });
});

describe("6. mapas con nulos totales", () => {
  const mapa = (niveles: number[]): Mapa => ({
    xs: Float64Array.of(0, 1, 2, 3, 4), ys: Float64Array.of(0, 1), niveles: Float64Array.from(niveles),
    frecuencia: 1000, minimo: Number.NaN, maximo: Number.NaN, procedencia: procedencia("modelo_ideal", "relativa", []),
  });

  it("todo en nulo: sin mínimo ni máximo (NaN) y dispersión NaN, en vez de ±∞", () => {
    const r = resumenUniformidad(mapa(Array(10).fill(-Infinity)), { minimo: -30, maximo: 0 });
    expect(r.minimo).toBeNaN();
    expect(r.maximo).toBeNaN();
    expect(r.dispersion).toBeNaN();
    expect(r.porcentajeNulos).toBe(100);
  });

  it("más del 10 % en nulo: P10 = −∞ y la dispersión es +∞; el mínimo sigue siendo finito", () => {
    const r = resumenUniformidad(mapa([-Infinity, -Infinity, -Infinity, -10, -10, -12, -12, -14, -14, -16]), { minimo: -30, maximo: 0 });
    expect(r.p10).toBe(-Infinity);
    expect(r.dispersion).toBe(Infinity);
    expect(r.minimo).toBe(-16);
  });
});

describe("7. mensajes de error más claros", () => {
  const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadDesdePolar(omni) });

  it("el corte nombra el inicio y el final, no «distancia mínimo»", () => {
    const corte = { origen: { x: 0, y: 0 }, azimut: 0, uMin: Number.NaN, uMax: 10, zMin: 0, zMax: 5, paso: 0.5 };
    expect(() => corteVertical(fuentes, corte, { tipo: "frecuencia", frecuencia: 1000 }, "coherente")).toThrow(/Distancia del corte, inicio \(m\)/);
  });

  it("un NaN en el perfil es un error, no un dato que falta", () => {
    const p = perfilDePrueba();
    p.elemento.altura_m = Number.NaN;
    const l = leerPerfilDatos(p);
    expect(l.faltantes).toEqual([]);
    expect(l.errores).toContain("elemento.altura_m: debe ser un número.");
    expect(() => directividadDesdePerfil(p)).toThrow(/elemento\.altura_m: debe ser un número/);
  });

  it("un «FALTA» dentro de una banda es un dato que falta, no un error", () => {
    const p = perfilDePrueba() as unknown as { directividad: { bandas: { vertical: { fase_grados: unknown } }[] } };
    p.directividad.bandas[1].vertical.fase_grados = "FALTA";
    const l = leerPerfilArreglo(JSON.stringify(p));
    expect(l.errores).toEqual([]);
    expect(l.faltantes).toEqual(["directividad.bandas[1].vertical.fase_grados"]);
  });
});

describe("8. frecuencias por banda según la directividad", () => {
  it("coherente con polar fija: igual que la regla de la Etapa 3; incoherente: solo la directividad", () => {
    const b: BandaFrecuencia = { centro: 1000, inferior: 891, superior: 1122 };
    // 10 ms de dispersión: 16·231·0,01 = 36,96 → 37 frecuencias (por encima del mínimo de 16)
    expect(puntosBandaArreglo(b, 0.01, 0, "coherente")).toBe(37);
    expect(puntosBandaArreglo(b, 0.01, 0, "incoherente")).toBe(16);
    expect(puntosBandaArreglo(b, 0.01, 0.001, "coherente")).toBe(Math.ceil(16 * 231 * 0.011));
    expect(puntosBandaArreglo(b, 0.01, 0.005, "incoherente")).toBe(Math.ceil(16 * 231 * 0.005));
  });

  it("un elemento en una banda ancha (2–8 kHz, 30° abajo): coincide con un cálculo muy fino", () => {
    const fuentes = fuentesDeArreglo(columna(1), { ...basicas, directividad: directividadLinea(0.35, omni) });
    const centro = fuentes[0].posicion;
    const punto = { x: 0, y: centro.y + 10 * Math.cos(g(30)), z: centro.z - 10 * Math.sin(g(30)) };
    const banda: BandaFrecuencia = { centro: 4000, inferior: 2000, superior: 8000 };
    const [t] = trayectos(fuentes, punto, C);
    const fino = 10 * Math.log10(promedioEnBanda(banda, "rosa", 8192, f => cuadraticaArreglo([t], f, "coherente")));
    const motor = nivelesEnPuntos(fuentes, [punto], { tipo: "banda", banda, excitacion: "rosa" }, "coherente", C).niveles[0];
    expect(Math.abs(motor - fino)).toBeLessThan(0.05);
  });
});

describe("casos que no tenían prueba", () => {
  it("signo de la elevación dentro del motor, con una directividad asimétrica", () => {
    // Inventada: −20 dB hacia arriba del eje, 0 dB hacia abajo.
    const asimetrica: Directividad = {
      nombre: "Asimétrica (prueba)", independienteDeFrecuencia: true,
      preparar: (_az, el) => { const v = { re: el > 0 ? 0.1 : 1, im: 0 }; return () => v; },
      procedencia: procedencia("modelo_ideal", "relativa", ["Solo para pruebas."]),
    };
    const fuentes = fuentesDeArreglo(columna(1, { inclinacionSuperior: g(-20) }), { ...basicas, directividad: asimetrica });
    const c = fuentes[0].posicion;
    const enDireccion = (gradosEl: number) => ({ x: 0, y: c.y + 10 * Math.cos(g(gradosEl)), z: c.z + 10 * Math.sin(g(gradosEl)) });
    const [arriba, abajo] = nivelesEnPuntos(fuentes, [enDireccion(-20 + 30), enDireccion(-20 - 30)], { tipo: "frecuencia", frecuencia: 1000 }, "coherente", C).niveles;
    expect(arriba).toBeCloseTo(-20 - 20, 9); // −20 dB por distancia y −20 dB por la directividad
    expect(abajo).toBeCloseTo(-20, 9);
  });

  it("el motor usa la fase de la directividad: 1 + j da |P|² = 2, no 4", () => {
    const base = { nombre: "x", amplitud: 1, llegada: 0, faseInicial: 0, distancia: 1, escalaDirectividad: 0 };
    const ts: Trayecto[] = [
      { ...base, directividad: () => ({ re: 1, im: 0 }) },
      { ...base, directividad: () => ({ re: 0, im: 1 }) },
    ];
    expect(cuadraticaArreglo(ts, 1000, "coherente")).toBeCloseTo(2, 12);
  });

  it("un perfil complejo pasa por fuentesDeArreglo y su fase cambia la suma", () => {
    const perfil = perfilDePrueba();
    const fuentes = fuentesDeArreglo(columna(1, { altura: 0.3 }), opcionesDesdePerfil(perfil, 1));
    const ts = trayectos(fuentes, { x: 0, y: -10, z: fuentes[0].posicion.z }, C); // detrás: azimut 180°
    expect(ts[0].directividad(1000).re).toBeCloseTo(Math.cos(g(170)), 10);
    expect(ts[0].escalaDirectividad).toBeCloseTo(0.3 / C, 15);
  });
});
