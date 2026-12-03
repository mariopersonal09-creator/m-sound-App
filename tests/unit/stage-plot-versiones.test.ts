import { describe, expect, it } from "vitest";
import { compararPlanos, crearVersion, leerVersiones, MAX_VERSIONES } from "../../app/stage-plot-versiones.ts";
import { elementoNuevo, leerPlano, planoNuevo, salidaNueva } from "../../app/stage-plot-modelo.ts";

const copia = <T>(valor: T): T => JSON.parse(JSON.stringify(valor));

describe("versiones del plano", () => {
  it("una versión guarda el plano tal como estaba y se puede abrir de nuevo", () => {
    const plano = planoNuevo();
    plano.elementos.push(elementoNuevo("bajo", 3, 2));
    const version = crearVersion(plano, "  Propuesta 1  ", "enviada", new Date("2026-12-02T10:00:00Z"));
    plano.elementos.push(elementoNuevo("teclado", 5, 2));
    expect(version.nombre).toBe("Propuesta 1");
    expect(version.fecha).toBe("2026-12-02T10:00:00.000Z");
    expect(leerPlano(version.contenido).elementos).toHaveLength(1);
  });

  it("al leer la lista descarta lo dañado y respeta el máximo", () => {
    const buena = crearVersion(planoNuevo(), "Buena");
    const texto = JSON.stringify([
      buena,
      { ...buena, id: "x", estado: "inventado" },
      { ...buena, id: "y", fecha: "no es fecha" },
      { ...buena, id: "z", contenido: "{}" },
      "basura",
      ...Array.from({ length: MAX_VERSIONES + 5 }, (_, i) => ({ ...buena, id: `v${i}` })),
    ]);
    const leidas = leerVersiones(texto);
    expect(leidas[0].nombre).toBe("Buena");
    expect(leidas.length).toBeLessThanOrEqual(MAX_VERSIONES);
    expect(leidas.every(version => version.estado === "borrador")).toBe(true);
    expect(leerVersiones(null)).toEqual([]);
    expect(leerVersiones("no es json")).toEqual([]);
  });
});

describe("comparar dos versiones", () => {
  it("dos planos iguales no tienen cambios", () => {
    const plano = planoNuevo();
    plano.elementos.push(elementoNuevo("bajo", 3, 2));
    expect(compararPlanos(plano, copia(plano))).toEqual([]);
  });

  it("describe elementos añadidos, quitados, movidos, girados y cambios de canales", () => {
    const antes = planoNuevo();
    const bajo = elementoNuevo("bajo", 3, 2);
    const teclado = elementoNuevo("teclado", 6, 2);
    antes.elementos.push(bajo, teclado);
    const despues = copia(antes);
    despues.elementos = despues.elementos.filter(elemento => elemento.id !== teclado.id);
    despues.elementos[0].x = 4.5;
    despues.elementos[0].giro = 90;
    despues.elementos[0].entradas = [{ canal: 3, senal: "Bajo DI" }];
    despues.elementos.push(elementoNuevo("guitarra", 8, 3));
    const cambios = compararPlanos(antes, despues);
    expect(cambios.some(c => c.startsWith("Añadido"))).toBe(true);
    expect(cambios.some(c => c.startsWith("Quitado"))).toBe(true);
    expect(cambios.some(c => c.startsWith("Movido") && c.includes("4,5"))).toBe(true);
    expect(cambios.some(c => c.includes("90°"))).toBe(true);
    expect(cambios.some(c => c.startsWith("Canales de") && c.includes("3 Bajo DI"))).toBe(true);
  });

  it("detecta cambios del escenario, las salidas y las notas", () => {
    const antes = planoNuevo();
    const despues = copia(antes);
    despues.ancho = 12;
    despues.notas = "Traer extensiones";
    despues.salidas = [{ ...salidaNueva(1), nombre: "Voz", destino: "Cantante" }];
    const cambios = compararPlanos(antes, despues);
    expect(cambios.some(c => c.startsWith("Escenario"))).toBe(true);
    expect(cambios).toContain("Notas de montaje modificadas.");
    expect(cambios.some(c => c.startsWith("Salidas de monitor") && c.includes("Cantante"))).toBe(true);
  });
});
