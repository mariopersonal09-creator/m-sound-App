import { describe, expect, it } from "vitest";
import { bancoMusicos, medidasPerfil, planoPerfil } from "../../frontend/stage-plot-banco-musicos.ts";
import { instrumentos, leerPerfiles } from "../../frontend/stage-plot-biblioteca-musicos.ts";
import { leerPlano, posturaDeMusico } from "../../frontend/stage-plot-modelo.ts";
import { montajeMusico } from "../../frontend/stage-plot-equipo.ts";

describe("Banco compartido de intérpretes",()=>{
  const perfiles=[...bancoMusicos().values()].flat();
  it("cubre todos los puestos y sus posturas, sin duplicados",()=>{
    expect(leerPerfiles(JSON.stringify(perfiles))).toHaveLength(perfiles.length);
    for (const tipo of instrumentos) {
      const puestos=perfiles.filter(p=>p.instrumento===tipo);
      if (posturaDeMusico(tipo)==="ambas") expect(puestos.map(p=>p.musico.postura)).toEqual(["pie","sentado"]);
      else expect(puestos).toHaveLength(1);
    }
  });
  it.each(perfiles)("reabre y calcula el montaje de $nombre",p=>{
    const e=leerPlano(JSON.stringify(planoPerfil(p))).elementos[0];
    expect(montajeMusico(e,true,true)).toBeDefined();
    expect(medidasPerfil(p)).not.toMatch(/NaN|Infinity/);
    const copia=planoPerfil(p).elementos[0];
    expect(copia.id).not.toBe(e.id);
    expect(copia.musico?.apariencia).not.toBe(p.musico.apariencia);
  });
});