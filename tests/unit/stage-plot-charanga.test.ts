import { describe, expect, it } from "vitest";
import { inventarioRider } from "../../frontend/stage-plot-backline.ts";
import { planoCharanga } from "../../frontend/stage-plot-charanga.ts";
import { soporteDe } from "../../frontend/stage-plot-colgado.ts";
import { leerPlano, listaCanales, musicoVisible, rectangulosPublico } from "../../frontend/stage-plot-modelo.ts";
import { parejaDe } from "../../frontend/stage-plot-pareja.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";

describe("Orquesta tropical: montaje desde un rider", () => {
  const plano = planoCharanga();

  it("se abre de nuevo igual y la revisión solo pide lo que el rider no trae", () => {
    expect(leerPlano(JSON.stringify(plano))).toEqual(JSON.parse(JSON.stringify(plano)));
    expect(revisarPlano(plano).map(h => h.control)).toEqual(["sin-caja-escenario", "consumo-sin-anotar"]);
  });

  it("los canales son los del rider, con los vacíos 6, 7, 8, 21 y 22", () => {
    expect(listaCanales(plano).map(({ entrada: { canal, senal, microfono } }) => [canal, senal, microfono])).toEqual([
      [1, "Bombo", "Shure BETA 52A"], [2, "Timbal hi", "Shure SM57"], [3, "Timbal lo", "Shure SM57"], [4, "Campana timbal", "Shure SM57"],
      [5, "Aéreo timbal", "Shure SM81"], [9, "Conga hi", "Shure BETA 57A"], [10, "Conga lo", "Shure SM58"], [11, "Bongó", "Shure BETA 57A"],
      [12, "Campana", "Shure SM57"], [13, "Güiro", "Shure SM57"], [14, "Bajo", undefined], [15, "Key L", undefined], [16, "Key R", undefined],
      [17, "Flauta", "Shure BETA 57A"], [18, "Trompeta", "Shure BETA 57A"], [19, "Violín", undefined], [20, "Keytar", undefined],
      [23, "Talkback timbal", "Shure SM58"], [24, "Voz 1", "Shure BETA 58A"], [25, "Voz 2", "Shure BETA 58A"], [26, "Voz 3", "Shure BETA 58A"],
    ]);
  });

  it("las 16 mezclas van en el orden del rider y apuntan a su equipo", () => {
    const equipo = new Map(plano.elementos.map(e => [e.id, e.etiqueta]));
    expect(plano.salidas!.map(s => equipo.get(s.elementoId ?? ""))).toEqual(["Monitor voz 1", "Monitor voz 2", "Monitor voz 3", "Side fill R", "Side fill L",
      "Monitor percusión L", "Monitor percusión R", "Sub de monitores 2×18″", "In-ear voz 1", "In-ear voz 2", "In-ear voz 3", "Monitor flauta y trompeta",
      undefined, "Sub izq. 1", "PA izq.", "PA der."]);
  });

  it("todo el backline del rider está colocado, sin repetidos", () => {
    for (const e of inventarioRider(plano)!.equipos) expect(e.colocados, e.nombre).toBe(e.rider);
  });

  it("sonido de concierto: arrays colgados a los lados, dos subgraves apilados por lado y público al frente", () => {
    const [izquierda, derecha] = plano.elementos.filter(e => e.tipo === "lineArray");
    expect(izquierda.x).toBeLessThan(0);
    expect(derecha.x).toBeGreaterThan(plano.ancho);
    expect(parejaDe(plano, izquierda)).toBe(derecha);
    for (const array of [izquierda, derecha]) expect(soporteDe(plano, array)?.grupo).toBe(array.grupo);
    const subs = plano.elementos.filter(e => e.rol === "subs");
    expect(subs.map(s => [Math.sign(s.x - plano.ancho / 2), s.z])).toEqual([-1, 1].flatMap(lado => [0, 0.7].map(z => [lado, z - plano.alturaEscenario])));
    for (const sub of subs) {
      expect(sub.y + sub.fondo / 2).toBeLessThan(0);
      expect(sub.y - sub.fondo / 2).toBeGreaterThan(-plano.adelante!);
    }
    expect(rectangulosPublico(plano)).toHaveLength(1);
  });

  it("once músicos, cada uno con su persona y su camisa", () => {
    const musicos = plano.elementos.filter(e => musicoVisible(e)).map(e => e.musico!.apariencia!);
    expect(musicos).toHaveLength(11);
    expect(new Set(musicos.map(m => m.camisa)).size).toBe(11);
    expect(new Set(musicos.map(({ camisa: _c, pantalon: _p, ...persona }) => JSON.stringify(persona))).size).toBe(11);
  });
});
