// Día 23: formato del perfil comercial. El perfil de esta prueba es INVENTADO y solo sirve
// para comprobar el código; no representa a ningún producto.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ubicarElementos } from "../../compartido/core/arreglo.ts";
import { configuracionDesdePerfil, directividadDesdePerfil, leerPerfilArreglo, type PerfilArreglo } from "../../compartido/core/perfil_arreglo.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const g = (x: number) => (x * Math.PI) / 180;
const curva = (angulos: number[], ganancia: number[], fase: number[]) => ({ angulos_grados: angulos, ganancia_db: ganancia, fase_grados: fase });

function perfilDePrueba(): PerfilArreglo {
  return {
    formato: "msound-perfil-arreglo", version: 1,
    modelo: "PRUEBA-1", fabricante: "Inventado", fuente: "Datos inventados para pruebas automáticas",
    elemento: { altura_m: 0.3, retroceso_centro_acustico_m: 0.05, bisagra: "delantera" },
    angulos_permitidos_grados: [0, 1, 2, 3, 5, 7.5, 10],
    nivel_eje: { valor_db: 0, distancia_m: 1, escala: "relativa", condicion: "Inventada" },
    latencia_s: 0,
    directividad: {
      referencia_fase: "Centro acústico, t = r/c",
      bandas: [
        { frecuencia_hz: 1000, horizontal: curva([-90, 0, 90], [-6, 0, -6], [-30, 0, -30]), vertical: curva([-30, 0, 30], [-3, 0, -3], [0, 0, 0]) },
        { frecuencia_hz: 4000, horizontal: curva([-90, 0, 90], [-12, 0, -12], [-90, 0, -90]), vertical: curva([-30, 0, 30], [-9, 0, -9], [0, 0, 0]) },
      ],
    },
  };
}
const leer = (p: unknown) => leerPerfilArreglo(JSON.stringify(p));

describe("perfil comercial", () => {
  it("la plantilla del repositorio está vacía: informa cada dato que falta y no se puede usar", () => {
    const texto = readFileSync(new URL("../../perfiles/plantilla_perfil.json", import.meta.url), "utf8");
    const l = leerPerfilArreglo(texto);
    expect(l.perfil).toBeUndefined();
    expect(l.errores).toEqual([]);
    expect(l.faltantes).toEqual([
      "modelo", "fabricante", "fuente", "elemento.altura_m", "elemento.retroceso_centro_acustico_m", "elemento.bisagra",
      "angulos_permitidos_grados", "nivel_eje.valor_db", "nivel_eje.distancia_m", "nivel_eje.escala", "nivel_eje.condicion",
      "latencia_s", "directividad.referencia_fase", "directividad.bandas",
    ]);
  });

  it("un perfil completo se lee sin faltantes ni errores", () => {
    const l = leer(perfilDePrueba());
    expect(l.faltantes).toEqual([]);
    expect(l.errores).toEqual([]);
    expect(l.perfil?.modelo).toBe("PRUEBA-1");
  });

  it("detecta datos inválidos", () => {
    const p = perfilDePrueba();
    p.elemento.altura_m = -1;
    (p.elemento as { bisagra: string }).bisagra = "trasera";
    p.directividad.bandas[1].frecuencia_hz = 500;
    p.directividad.bandas[0].horizontal.ganancia_db = [-6, 1, -6];
    const l = leer(p);
    expect(l.perfil).toBeUndefined();
    expect(l.errores).toEqual(expect.arrayContaining([
      "elemento.altura_m: debe ser mayor que 0.",
      "elemento.bisagra: por ahora solo se admite \"delantera\".",
      "directividad.bandas[1].frecuencia_hz: las frecuencias deben ser positivas y crecientes.",
      "directividad.bandas[0].horizontal: debe estar normalizada al eje (0 dB y 0° en 0°).",
    ]));
    expect(leerPerfilArreglo("{no es json").errores).toEqual(["El archivo no es JSON válido."]);
  });

  it("directividad compleja: en una banda da su ganancia y su fase; entre bandas interpola en log(f)", () => {
    const d = directividadDesdePerfil(perfilDePrueba());
    const enEje = d.preparar(0, 0, 343);
    expect(enEje(1000)).toEqual({ re: 1, im: 0 });
    const a45 = d.preparar(g(45), 0, 343);
    const v = a45(1000); // −3 dB y −15°
    expect(20 * Math.log10(Math.hypot(v.re, v.im))).toBeCloseTo(-3, 10);
    expect(Math.atan2(v.im, v.re) * 180 / Math.PI).toBeCloseTo(-15, 10);
    const m = a45(2000); // a mitad de camino en log(f): −4,5 dB y −30°
    expect(20 * Math.log10(Math.hypot(m.re, m.im))).toBeCloseTo(-4.5, 10);
    expect(Math.atan2(m.im, m.re) * 180 / Math.PI).toBeCloseTo(-30, 10);
    // fuera de las bandas se usa la extrema
    expect(a45(100)).toEqual(a45(1000));
    // modelo separable: horizontal + vertical
    const w = d.preparar(g(90), g(-30), 343)(4000);
    expect(20 * Math.log10(Math.hypot(w.re, w.im))).toBeCloseTo(-21, 10);
    expect(d.procedencia.origen).toBe("perfil_fabricante");
  });

  it("la configuración toma la geometría y los ángulos permitidos del perfil", () => {
    const cfg = configuracionDesdePerfil(perfilDePrueba(), "P", { x: 0, y: 0, z: 6 }, 0, 0, [g(2), g(7.5)]);
    expect(cfg.altura).toBe(0.3);
    expect(cfg.retrocesoCentro).toBe(0.05);
    expect(ubicarElementos(cfg)).toHaveLength(3);
    expect(() => ubicarElementos({ ...cfg, angulos: [g(4)] })).toThrow(/no es un ángulo permitido/);
  });

  it("un perfil incompleto no se puede convertir en directividad", () => {
    const p = perfilDePrueba() as unknown as Record<string, unknown>;
    p.latencia_s = "FALTA";
    expect(() => directividadDesdePerfil(p as unknown as PerfilArreglo)).toThrow(ErrorDeEntrada);
    expect(() => directividadDesdePerfil(p as unknown as PerfilArreglo)).toThrow(/Falta latencia_s/);
  });
});
