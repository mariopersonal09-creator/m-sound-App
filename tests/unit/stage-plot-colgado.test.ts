import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Elemento, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { arrastrarEn3d, capturarPosturas, girarConCarga, restaurarPosturas } from "../../frontend/stage-plot-movimiento.ts";
import { acomodarMovidos, altoColgado, colgar, colgarConLugar, colgadosDe, conColgados, enEjesDe, excesoDelTramo, huecoLibre, puedeColgar, repartirColgados, soporteDe } from "../../frontend/stage-plot-colgado.ts";
import { crearPortico, editarPortico, medidasInicialesPortico, porticosDe } from "../../frontend/stage-plot-portico.ts";
import { bloqueDeSeleccion, copiarEnEspejo, duplicarSeleccion, eliminarSeleccion, moverSeleccion } from "../../frontend/stage-plot-seleccion.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

function montaje(tiposColgados: Tipo[] = ["beam"], alturaLibre = 4) {
  const plano: Plano = { ...planoNuevo(), ancho: 14, fondo: 8, alturaEscenario: 0.65, rejilla: false, adelante: 8, elementos: [] };
  plano.elementos.push(...crearPortico(plano, { ...medidasInicialesPortico, anchoExterior: 6, alturaLibre, x: 4, y: 5, giro: 0 }));
  const portico = porticosDe(plano)[0];
  const colgados = tiposColgados.map(tipo => {
    const e = elementoNuevo(tipo, portico.travesano.x, portico.travesano.y);
    expect(colgar(plano, e, portico.travesano, huecoLibre(plano, portico.travesano, e))).toBeUndefined();
    plano.elementos.push(e);
    return e;
  });
  return { plano, portico, colgados };
}
const relativa = (soporte: Elemento, e: Elemento) => [...enEjesDe(soporte, e.x, e.y), e.z - soporte.z, ((e.giro - soporte.giro) % 360 + 360) % 360].map(v => Math.round(v * 1e4) / 1e4 + 0);
const controles = (plano: Plano) => revisarPlano(plano).map(h => h.control).filter(c => c.startsWith("colgado"));

describe("line array en su torre", () => {
  it("recién colgado no aparece como separado", () => {
    const plano: Plano = { ...planoNuevo(), ancho: 12, fondo: 8 };
    const torre = elementoNuevo("torreSonido", 3, 2), linea = elementoNuevo("lineArray", 3, 2);
    plano.elementos = [torre, linea];
    expect(colgar(plano, linea, torre)).toBeUndefined();
    expect(revisarPlano(plano).filter(h => h.control === "colgado-separado")).toEqual([]);
    linea.z -= .5;
    expect(revisarPlano(plano).filter(h => h.control === "colgado-separado")).toHaveLength(1);
  });
});

describe("equipos colgados", () => {
  it.each(["lineArray", "beam", "wash", "parLed", "blinder", "luz", "barraLed"] as Tipo[])("%s queda pegado bajo el travesaño, sin cruzarse", tipo => {
    const { plano, portico, colgados: [e] } = montaje([tipo], 6);
    expect(e.z + altoColgado(e)).toBeCloseTo(portico.travesano.z, 5);
    expect(analizarPlano(plano).cruces).toEqual([]);
    expect(controles(plano)).toEqual([]);
  });

  it("no cuelga lo que no cabe ni lo que no se cuelga", () => {
    const { plano, portico } = montaje([]);
    const pantalla = { ...elementoNuevo("led", 4, 5), ancho: 5.6 }, antes = { ...pantalla };
    expect(colgar(plano, pantalla, portico.travesano)).toContain("más ancho");
    expect(pantalla).toEqual(antes);
    expect(colgar(plano, { ...elementoNuevo("led", 4, 5), ancho: 3, alto: 4.5 }, portico.travesano)).toContain("No cabe colgado");
    expect(puedeColgar(elementoNuevo("bateria", 1, 1))).toBe(false);
    expect(colgar(plano, elementoNuevo("beam", 1, 1), portico.izquierda)).toContain("tendido");
  });

  it("acompaña al pórtico al moverlo, girarlo, cambiar de nivel y editarlo", () => {
    const { plano, portico, colgados } = montaje(["beam", "wash", "parLed"]);
    const antes = colgados.map(e => relativa(portico.travesano, e));
    const igual = () => expect(colgados.map(e => relativa(portico.travesano, e))).toEqual(antes);
    restaurarPosturas(plano, moverSeleccion(plano, new Set([portico.izquierda.id]), [2, -8]));
    expect(portico.travesano.z).toBeCloseTo(3.35, 6);
    igual();
    expect(girarConCarga(plano, portico.derecha, 40)).toBe(true);
    igual();
    arrastrarEn3d(plano, portico.travesano, [6, 5, 9], portico.travesano.z);
    expect(portico.travesano.z).toBeCloseTo(4, 6);
    igual();
    conColgados(plano, () => expect(editarPortico(plano, portico, { alturaLibre: 5 })).toBeUndefined());
    expect(portico.travesano.z).toBeCloseTo(5, 6);
    igual();
    expect(controles(plano)).toEqual([]);
  });

  it("cancelar un arrastre de la estructura devuelve también lo colgado", () => {
    const { plano, portico } = montaje(["beam", "wash"]), antes = JSON.stringify(plano);
    const posturas = capturarPosturas(plano, portico.travesano);
    arrastrarEn3d(plano, portico.travesano, [6, -3, 1], portico.travesano.z);
    restaurarPosturas(plano, posturas);
    expect(JSON.stringify(plano)).toBe(antes);
  });

  it("mover la estructura no arrastra al resto del grupo del equipo colgado", () => {
    const { plano, portico, colgados: [e] } = montaje();
    const otro = { ...elementoNuevo("beam", 12, 2), grupo: "Luces" };
    e.grupo = "Luces";
    plano.elementos.push(otro);
    expect(bloqueDeSeleccion(plano, new Set([portico.travesano.id])).map(x => x.id)).not.toContain(otro.id);
  });

  it("al arrastrarlo solo sigue en la estructura o se suelta", () => {
    const { plano, portico, colgados: [e] } = montaje();
    arrastrarEn3d(plano, e, [5, 5.2, e.z], e.z);
    expect(acomodarMovidos(plano, [e])).toEqual([]);
    expect(e).toMatchObject({ x: 5, y: 5, colgadoDe: portico.travesano.id });
    arrastrarEn3d(plano, e, [5, 1, e.z], e.z);
    expect(acomodarMovidos(plano, [e])[0].paso).toBe("suelto");
    expect(e.colgadoDe).toBeUndefined();
    arrastrarEn3d(plano, e, [4, 5.1, e.z - 0.3], e.z);
    expect(acomodarMovidos(plano, [e])[0].paso).toBe("colgado");
    expect(e.z + e.alto).toBeCloseTo(portico.travesano.z, 6);
  });

  it("un equipo en el piso, bajo el pórtico, no se engancha", () => {
    const { plano } = montaje([]), e = elementoNuevo("beam", 4, 5);
    plano.elementos.push(e);
    expect(acomodarMovidos(plano, [e])).toEqual([]);
    expect(e.colgadoDe).toBeUndefined();
  });

  it("reparte con el mismo espacio y sin encimar", () => {
    const { plano, portico, colgados } = montaje(["beam", "wash", "parLed", "beam"]);
    expect(repartirColgados(plano, portico.travesano)).toBeUndefined();
    const orden = [...colgados].sort((a, b) => a.x - b.x);
    const huecos = orden.slice(1).map((e, i) => e.x - e.ancho / 2 - orden[i].x - orden[i].ancho / 2);
    for (const h of huecos) expect(h).toBeCloseTo(huecos[0], 4);
    for (const e of colgados) expect(excesoDelTramo(plano, portico.travesano, e)).toBeCloseTo(0, 5);
    expect(analizarPlano(plano).cruces).toEqual([]);
  });

  it("hace lugar repartiendo si todos caben; si no caben, nada cambia", () => {
    const { plano, portico, colgados } = montaje(["beam", "wash", "beam", "wash", "parLed"], 6);
    repartirColgados(plano, portico.travesano);
    const array = elementoNuevo("lineArray", portico.travesano.x, portico.travesano.y);
    expect(huecoLibre(plano, portico.travesano, array)).toBeUndefined();
    expect(colgarConLugar(plano, portico.travesano, array)).toEqual({ repartidos: true });
    plano.elementos.push(array);
    expect(colgadosDe(plano, portico.travesano)).toHaveLength(colgados.length + 1);
    expect(analizarPlano(plano).cruces).toEqual([]);
    expect(controles(plano)).toEqual([]);
    const antes = JSON.stringify(plano), pantalla = { ...elementoNuevo("led", 4, 5), ancho: 4 };
    const intacta = JSON.stringify(pantalla);
    expect(colgarConLugar(plano, portico.travesano, pantalla).motivo).toContain("No queda espacio");
    expect(JSON.stringify(plano)).toBe(antes);
    expect(JSON.stringify(pantalla)).toBe(intacta);
  });

  it("duplicar el pórtico copia lo colgado y lo une a la copia", () => {
    const { plano, portico, colgados } = montaje(["beam", "lineArray"], 6);
    const equipos = bloqueDeSeleccion(plano, new Set([portico.izquierda.id]));
    expect(equipos).toHaveLength(5);
    const copias = duplicarSeleccion(plano, equipos, equipos.map((_, i) => `c${i}`))!;
    plano.elementos.push(...copias);
    const copia = porticosDe(plano)[1];
    expect(colgadosDe(plano, copia.travesano)).toHaveLength(2);
    expect(colgadosDe(plano, portico.travesano)).toEqual(colgados);
    const array = copias.find(e => e.tipo === "lineArray")!;
    array.arreglo!.cajas = 1;
    expect(colgados[1].arreglo!.cajas).not.toBe(1);
  });

  it("copia al lado opuesto solo si allá hay de dónde colgar", () => {
    const { plano, portico, colgados: [e] } = montaje();
    expect(() => copiarEnEspejo(plano, [e])).toThrow("no hay una estructura");
    // La interfaz copia entonces la estructura de la que cuelga: debe traer el equipo ya colgado de la copia.
    const conjunto = bloqueDeSeleccion(plano, new Set([portico.travesano.id])), completo = copiarEnEspejo(plano, conjunto);
    expect(conjunto).toContain(e);
    expect(completo[conjunto.indexOf(e)].colgadoDe).toBe(completo[conjunto.indexOf(portico.travesano)].id);
    plano.elementos.push(...copiarEnEspejo(plano, [portico.izquierda, portico.derecha, portico.travesano]));
    const [copia] = copiarEnEspejo(plano, [e]);
    plano.elementos.push(copia);
    expect(copia.x).toBeCloseTo(14 - e.x, 6);
    expect(soporteDe(plano, copia)).toBe(porticosDe(plano)[1].travesano);
    expect(controles(plano)).toEqual([]);
  });

  it("al borrar o acortar la estructura avisa y conserva los equipos", () => {
    const { plano, portico, colgados: [a, b, c] } = montaje(["beam", "beam", "beam"]);
    repartirColgados(plano, portico.travesano);
    conColgados(plano, () => editarPortico(plano, portico, { anchoExterior: 2 }));
    expect(controles(plano).filter(x => x === "colgado-fuera-del-tramo")).toHaveLength(2);
    plano.elementos = eliminarSeleccion(plano, new Set([portico.izquierda.id, portico.derecha.id, portico.travesano.id]));
    expect(plano.elementos.map(e => e.id)).toEqual([a.id, b.id, c.id]);
    const abierto = leerPlano(JSON.stringify(plano));
    const hallazgos = revisarPlano(abierto).filter(h => h.control === "colgado-sin-soporte");
    expect(hallazgos).toHaveLength(3);
    hallazgos.forEach(h => h.correccion!.aplicar(abierto));
    expect(controles(abierto)).toEqual([]);
    expect(abierto.elementos.every(e => e.z === 0)).toBe(true);
  });

  it("guardar y abrir conserva la unión; la comparación de versiones la nombra", () => {
    const { plano, colgados: [e] } = montaje();
    const abierto = leerPlano(JSON.stringify(plano));
    expect(abierto.elementos.find(o => o.id === e.id)!.colgadoDe).toBe(e.colgadoDe);
    const suelto = structuredClone(plano);
    delete suelto.elementos.find(o => o.id === e.id)!.colgadoDe;
    expect(compararPlanos(plano, suelto).join(" ")).toContain("estructura de la que cuelga");
  });

  it("una cabeza móvil colgada queda con la base arriba y dentro de su altura", () => {
    const { colgados: [e] } = montaje(["wash"]);
    const suelta = { ...e, id: "x" };
    delete suelta.colgadoDe;
    const rango = (equipo: Elemento) => { const z = piezasLocales(equipo, true, false).flatMap(p => p.vertices.map(v => v[2])); return [Math.min(...z), Math.max(...z)]; };
    const [minA, maxA] = rango(suelta), [minB, maxB] = rango(e);
    expect(minB).toBeCloseTo(e.alto - maxA, 6);
    expect(maxB).toBeCloseTo(e.alto - minA, 6);
  });
});
