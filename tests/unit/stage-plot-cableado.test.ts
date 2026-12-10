import { describe, expect, it } from "vitest";
import { ajustesCableado, filasDePatch, longitudDeCable, puertoDisponible, rutasDeCableado, soltarPatchSinCaja } from "../../frontend/stage-plot-cableado.ts";
import { elementoNuevo, leerPlano, planoNuevo, planoVisible, recortarPlano } from "../../frontend/stage-plot-modelo.ts";

function ejemplo() {
  const caja = elementoNuevo("caja", 6, 5);
  const teclas = { ...elementoNuevo("teclado", 2, 2), z: 0.5 };
  teclas.entradas = [4, 8, 9, 10].map((canal, i) => ({ canal, senal: "Línea", patch: { cajaId: caja.id, puerto: i + 1 } }));
  const voz = elementoNuevo("voz", 3, 4);
  voz.entradas = [{ canal: 1, senal: "Voz", patch: { cajaId: caja.id, puerto: 9 } }, { canal: 2, senal: "Libre" }];
  const plano = { ...planoNuevo(), elementos: [teclas, voz, caja] };
  return { plano, caja, voz, teclas };
}

describe("patch de cableado", () => {
  it("acepta planos sin patch y aplica el margen de un metro", () => {
    const plano = leerPlano(JSON.stringify(planoNuevo()));
    expect(plano.cableado).toBeUndefined();
    expect(ajustesCableado(plano)).toEqual({ visible: false, margenM: 1 });
  });

  it("reserva un puerto por caja y permite editar el puerto de la misma entrada", () => {
    const { plano, caja, voz } = ejemplo();
    expect(puertoDisponible(plano, caja.id, voz.entradas[0], 9)).toBe(9);
    expect(puertoDisponible(plano, caja.id, voz.entradas[0], 2)).toBeUndefined();
    expect(puertoDisponible(plano, caja.id, voz.entradas[0], 2.2)).toBeUndefined();
    expect(puertoDisponible(plano, caja.id, voz.entradas[0])).toBe(5);
    expect(puertoDisponible(plano, "otra", voz.entradas[0], 2)).toBe(2);
  });

  it("guarda y valida el margen, la visibilidad y la ocupación de puertos", () => {
    const { plano, caja, voz } = ejemplo();
    const guardado = { ...plano, cableado: { margenM: 2.25, visible: true } };
    expect(leerPlano(JSON.stringify(guardado))).toEqual(guardado);
    expect(() => leerPlano(JSON.stringify({ ...guardado, cableado: { margenM: null } }))).toThrow("margen");
    voz.entradas[0].patch = { cajaId: caja.id, puerto: 1 };
    expect(() => leerPlano(JSON.stringify(guardado))).toThrow("Patch duplicado");
    voz.entradas[0].patch = { cajaId: caja.id, puerto: 1000 };
    expect(() => leerPlano(JSON.stringify(guardado))).toThrow("puerto");
  });

  it("al quitar la caja conserva las entradas y suelta los vínculos también al abrir", () => {
    const { plano, caja, voz, teclas } = ejemplo();
    const elementos = plano.elementos.filter(e => e !== caja);
    const filtrados = soltarPatchSinCaja(elementos);
    expect(filtrados[0].entradas.map(e => e.canal)).toEqual([4, 8, 9, 10]);
    expect(teclas.entradas[0].patch).toBeDefined();
    expect(leerPlano(JSON.stringify({ ...plano, elementos })).elementos[1].entradas).toEqual([
      { canal: voz.entradas[0].canal, senal: "Voz" }, { canal: 2, senal: "Libre" },
    ]);
  });

  it("ordena por puerto y estima cada cable con el desnivel y el margen", () => {
    const { plano, caja, teclas } = ejemplo();
    expect(filasDePatch(plano).map(fila => fila.puerto)).toEqual([1, 2, 3, 4, 9]);
    expect(filasDePatch(plano)[0].metros).toBe(8.5);
    expect(longitudDeCable(caja, teclas, 2)).toBe(9.5);
  });

  it("agrupa los canales de un recorrido ortogonal y oculta rutas con cualquier extremo fuera de la vista", () => {
    const { plano, caja } = ejemplo();
    const rutas = rutasDeCableado(plano);
    expect(rutas).toHaveLength(2);
    expect(rutas[0].canales).toBe("4·8–10");
    expect(rutas[0].puntos.at(-1)).toEqual([caja.x, caja.y]);
    const tramos = rutas[0].puntos.slice(1).map((p, i) => [Math.abs(p[0] - rutas[0].puntos[i][0]), Math.abs(p[1] - rutas[0].puntos[i][1])]);
    expect(tramos.every(([dx, dy]) => dx === 0 || dy === 0)).toBe(true);
    expect(tramos.reduce((suma, [dx, dy]) => suma + dx + dy, 0)).toBe(7);
    expect(rutasDeCableado(planoVisible({ ...plano, capas: ["backline"] }))).toEqual([]);
    expect(rutasDeCableado(recortarPlano({ ...plano, areaImpresion: { x: 1, y: 1, ancho: 4, fondo: 4 } }))).toEqual([]);
  });
});
