import { describe, expect, it } from "vitest";
import { situarRotuloDeGrupo } from "../../frontend/stage-plot-lienzo.ts";

type Caja = { x: number; y: number; ancho: number; alto: number };
const cruzan = (a: Caja, b: Caja) => a.x < b.x + b.ancho && a.x + a.ancho > b.x && a.y < b.y + b.alto && a.y + a.alto > b.y;
const zona = { arriba: 4, abajo: 370 };

describe("rótulos de grupo en la planta", () => {
  it("con espacio, el rótulo va pegado arriba del marco", () => {
    expect(situarRotuloDeGrupo({ x: 100, y: 100, ancho: 80, alto: 60 }, 90, 18, 520, zona, [], []))
      .toEqual({ x: 100, y: 82, ancho: 90, alto: 18 });
  });

  it("cinco grupos apretados en una tarima pequeña no se tapan entre sí ni a los equipos", () => {
    // Medidas parecidas al conjunto vallenato con 3 m alrededor y público, a 1024 × 576.
    const marcos = [[205, 125, 50, 60], [235, 130, 45, 60], [225, 105, 60, 55], [270, 105, 55, 65], [190, 160, 140, 35]]
      .map(([x, y, ancho, alto]) => ({ x, y, ancho, alto }));
    const ocupadas: Caja[] = marcos.map(m => ({ x: m.x + 7, y: m.y + 7, ancho: m.ancho - 14, alto: m.alto - 14 }));
    const equipos = [...ocupadas], rotulos: Caja[] = [];
    for (const [i, marco] of marcos.entries()) {
      const r = situarRotuloDeGrupo(marco, [88, 68, 128, 56, 108][i], 18, 520, zona, ocupadas, rotulos);
      expect([...equipos, ...rotulos].some(otra => cruzan(r, otra))).toBe(false);
      ocupadas.push(r); rotulos.push(r);
    }
  });

  it("si todo está ocupado, al menos no tapa el rótulo de otro grupo", () => {
    const lleno = { x: 0, y: 0, ancho: 520, alto: 374 };
    const otro = { x: 100, y: 82, ancho: 90, alto: 18 };
    const r = situarRotuloDeGrupo({ x: 100, y: 100, ancho: 80, alto: 60 }, 90, 18, 520, zona, [lleno, otro], [otro]);
    expect(cruzan(r, otro)).toBe(false);
  });
});
