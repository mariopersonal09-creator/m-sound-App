import { describe, expect, it } from "vitest";
import { conjuntos, crearConjunto, escenarios, planoDeEscenario } from "../../frontend/stage-plot-conjuntos.ts";
import { fichaComercial } from "../../frontend/stage-plot-marcas.ts";
import { leerPlano, planoNuevo, tieneMusico } from "../../frontend/stage-plot-modelo.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

describe("Pre-posiciones y pre-escenarios", () => {
  it("el micrófono de pinza del saxofonista queda en la campana, sin atravesarla", () => {
    const plano = { ...planoNuevo(), ancho: 6, fondo: 6 };
    for (const giro of [0, 90, -135]) {
      const elementos = crearConjunto(conjuntos.find(c => c.id === "saxofonista")!, plano, 3, 3, giro);
      const [saxo, pinza] = elementos;
      const aro = limitesPiezas(equipo(saxo).filter(p => p.color === "#e3b66a"));
      const clip = limitesPiezas(equipo(pinza).slice(0, 1));
      const centro = (c: typeof aro, k: number) => (c.min[k] + c.max[k]) / 2;
      // El clip se apoya en el borde del aro y el cuello de ganso sube sobre la boca de la campana.
      expect(Math.hypot(centro(clip, 0) - centro(aro, 0), centro(clip, 1) - centro(aro, 1)), `giro ${giro}`).toBeLessThan(.12);
      expect(clip.min[2] - aro.max[2], `giro ${giro}`).toBeGreaterThan(-.005);
      expect(clip.min[2] - aro.max[2], `giro ${giro}`).toBeLessThan(.02);
      expect(analizarPlano({ ...plano, elementos }).cruces, `giro ${giro}`).toEqual([]);
    }
  });

  it.each(conjuntos.map(c => [c.nombre, c] as const))("%s: se agrega en grupo, con canales libres y se abre de nuevo", (_, c) => {
    const plano = planoNuevo();
    plano.elementos.push(...crearConjunto(c, plano, 5, 3));
    plano.elementos.push(...crearConjunto(c, plano, 2, 3, 90));
    const grupos = [...new Set(plano.elementos.map(e => e.grupo))];
    expect(grupos).toEqual([c.nombre, `${c.nombre} 2`]);
    const canales = plano.elementos.flatMap(e => e.entradas.map(x => x.canal));
    expect(new Set(canales).size).toBe(canales.length);
    for (const e of plano.elementos) {
      if (e.modeloComercial) expect(fichaComercial(e.modeloComercial)?.tipo).toBe(e.tipo);
      expect(e.x).toBeGreaterThanOrEqual(0); expect(e.x).toBeLessThanOrEqual(plano.ancho);
      expect(e.y).toBeGreaterThanOrEqual(0); expect(e.y).toBeLessThanOrEqual(plano.fondo);
    }
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
  });

  it.each(escenarios.map(e => [e.nombre, e] as const))("%s: plano válido dentro del escenario", (_, escenario) => {
    const plano = planoDeEscenario(escenario);
    expect(plano.ancho).toBe(escenario.ancho);
    expect(plano.elementos.length).toBeGreaterThan(3);
    expect(plano.elementos.filter(e => e.tipo === "pa")).toHaveLength(2);
    for (const e of plano.elementos) {
      expect(e.x - e.ancho / 2).toBeGreaterThan(-0.3);
      expect(e.x + e.ancho / 2).toBeLessThan(plano.ancho + 0.3);
    }
    const canales = plano.elementos.flatMap(e => e.entradas.map(x => x.canal)).sort((a, b) => a - b);
    expect(canales).toEqual(canales.map((_, i) => i + 1));
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
  });

  it.each(escenarios.map(e => [e.nombre, e] as const))("%s: cada músico visible lleva una camisa distinta", (_, escenario) => {
    const camisas = planoDeEscenario(escenario).elementos.filter(e => tieneMusico(e)).map(e => e.musico?.apariencia?.camisa);
    expect(camisas.length).toBeGreaterThan(0);
    expect(camisas).not.toContain(undefined);
    expect(new Set(camisas).size).toBe(camisas.length);
  });

  it("el quinteto de jazz trae a los cinco músicos, el pianista sentado y nadie se cruza con otro", () => {
    const plano = planoDeEscenario(escenarios.find(e => e.id === "quinteto-jazz")!), musicos = plano.elementos.filter(e => tieneMusico(e));
    expect(musicos.map(e => e.tipo).sort()).toEqual(["bateria", "contrabajo", "saxofonista", "teclado", "voz"]);
    expect(musicos.find(e => e.tipo === "teclado")!.musico!.postura).toBe("sentado");
    expect(plano.elementos.flatMap(e => e.entradas)).toHaveLength(10);
    // La alfombra va debajo de la batería: ese contacto es el único permitido.
    expect(analizarPlano(plano).cruces.filter(c => ![c.nombreA, c.nombreB].includes("Alfombra de batería"))).toEqual([]);
    expect(analizarPlano(plano).internos).toEqual([]);
  });
});
