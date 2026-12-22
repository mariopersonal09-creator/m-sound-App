import { describe, expect, it } from "vitest";
import { caja } from "../../frontend/stage-plot-equipo.ts";
import { sombrasEnPlano } from "../../frontend/stage-plot-sombras.ts";
import { contiene, giroZ, type Vector } from "../../frontend/stage-plot-espacio.ts";

describe("sombras del montaje 3D", () => {
  it("deja libre el espacio entre dos zapatos y respeta su giro", () => {
    const pies = [-.28,.28].map(x => caja(x,0,0,.11,.26,.08,"#111111"));
    for (const p of pies) p.vertices = p.vertices.map(v => giroZ(v, 38));
    const antes = structuredClone(pies);
    const { contacto } = sombrasEnPlano(pies, 0);
    expect(contacto).toHaveLength(2);
    expect(contacto.every(c => !contiene([0,0],c))).toBe(true);
    const [x,y] = giroZ([.28,.11,0],38);
    expect(contiene([x,y],contacto[1])).toBe(true);
    expect(pies).toEqual(antes);
  });

  it("un gabinete a un metro proyecta al fondo y a la derecha sin mancha de contacto", () => {
    const { contacto, proyectada } = sombrasEnPlano([caja(1,2,1,.4,.2,.5,"#ffffff")], 0);
    expect(contacto).toEqual([]);
    expect(proyectada[0]).toHaveLength(6);
    expect(Math.min(...proyectada[0].map(v=>v[0]))).toBeCloseTo(.8+.48);
    expect(Math.max(...proyectada[0].map(v=>v[1]))).toBeCloseTo(2.1+.64*1.5);
  });

  it("la misma pieza conserva su sombra relativa en el recinto y sobre la tarima", () => {
    const sombras = (z: number) => sombrasEnPlano([caja(3,2,z,.6,.4,.8,"#ffffff")],z);
    const baja = sombras(-.65), alta = sombras(0);
    for (const capa of ["contacto","proyectada"] as const) {
      expect(baja[capa][0].map(([x,y,z]) => [x,y,z+.65])).toEqual(alta[capa][0]);
    }
  });

  it("descarta las piezas bajo el piso y las proyecciones sin área", () => {
    const p = caja(0,0,-2,1,1,.5,"#111111");
    const linea: Vector[] = [[0,0,0],[0,0,0],[1,1,0],[2,2,0]];
    expect(sombrasEnPlano([p,{...p,vertices:linea}],0)).toEqual({contacto:[],proyectada:[]});
  });
});
