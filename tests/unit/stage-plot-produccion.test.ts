import { describe, expect, it } from "vitest";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";
import { calcularRetardos } from "../../frontend/stage-plot-colocacion.ts";
import { leerFicha, proponerFicha } from "../../frontend/stage-plot-ficha.ts";
import { doc, pantalla, usarIdioma } from "../../frontend/stage-plot-idioma.ts";
import { nombreRiderEnIngles } from "../../frontend/stage-plot-backline.ts";
import { situarEtiqueta } from "../../frontend/stage-plot-lienzo.ts";

const ficha = {formato:"msound-ficha-musico",version:1,musico:"María",instrumento:"teclado",referencia:"Yamaha MONTAGE 8",
  microfono:"Shure SM58",monitor:"cuna",canales:[{canal:1,senal:"L"},{canal:2,senal:"R"}]};

describe("retardos del montaje", () => {
  it("usa X, Y y Z en metros, temperatura y margen, manteniendo el PA en cero", () => {
    const p = planoNuevo(), pa = elementoNuevo("pa",0,0), fill = elementoNuevo("pa",3,4);
    pa.grupo = fill.grupo = "Línea 1"; fill.z = 12;
    const otro = elementoNuevo("teclado",2,2); otro.grupo = pa.grupo;
    p.elementos = [pa,fill,otro]; p.retardos = {referencia:pa.id,grupo:pa.grupo,temperatura:20,margenMs:2};
    const guardado = JSON.stringify(p), filas = calcularRetardos(leerPlano(guardado));
    expect(filas).toHaveLength(2); expect(filas[0].retardo).toBe(0);
    expect(filas[1].distancia).toBe(13); expect(filas[1].retardo).toBeCloseTo(13000 / 343.42 + 2, 10);
    expect(JSON.stringify(p)).toBe(guardado);
    fill.z = 0; fill.x = fill.y = 0;
    expect(calcularRetardos(p)[1].retardo).toBe(2);
    p.retardos.referencia = "faltante";
    expect(calcularRetardos(p)).toEqual([]); expect(() => leerPlano(JSON.stringify(p))).toThrow();
  });
  it("conserva los planos anteriores y rechaza datos de configuración inválidos", () => {
    const p = planoNuevo(); expect(leerPlano(JSON.stringify(p)).retardos).toBeUndefined();
    const r = {referencia:"",grupo:"",temperatura:20,margenMs:0};
    for (const cambio of [{temperatura:null},{temperatura:-274},{margenMs:-1},{extra:0}])
      expect(() => leerPlano(JSON.stringify({...p,retardos:{...r,...cambio}}))).toThrow();
  });
});

describe("ficha local del músico", () => {
  it("propone sin mutar el plano y protege los canales libres solicitados", () => {
    const p = planoNuevo(), voz = elementoNuevo("voz",1,1);
    voz.entradas = [{canal:1,senal:"Voz"}]; p.elementos = [voz];
    const antes = JSON.stringify(p), r = proponerFicha(leerFicha(JSON.stringify(ficha)),p);
    expect(r.entradas.map(c => c.canal)).toEqual([3,2]); expect(r.monitor).toBe("monitor"); expect(r.mezcla).toBe(1);
    expect(JSON.stringify(p)).toBe(antes);
  });
  it("separa las señales de voz del instrumento, pero no en una ficha de voz", () => {
    const canales = [{canal:8,senal:"Guitarra prueba"},{canal:9,senal:"Voz prueba"},{canal:10,senal:"Coros"},{canal:11,senal:"Invocación"}];
    const p = planoNuevo();
    const guitarra = proponerFicha(leerFicha(JSON.stringify({...ficha,instrumento:"guitarra",canales})),p);
    expect(guitarra.entradas.map(c => c.voz)).toEqual([false,true,true,false]);
    const voz = proponerFicha(leerFicha(JSON.stringify({...ficha,instrumento:"voz",canales})),p);
    expect(voz.entradas.some(c => c.voz)).toBe(false);
  });
  it("rechaza propiedades desconocidas, prototipos, tipos, números y tamaños inválidos", () => {
    for (const cambio of [{extra:1},{version:2},{instrumento:"__proto__"},{monitor:"otro"},{musico:" "},{referencia:"a".repeat(71)},
      {canales:[{canal:"1",senal:"L"}]},{canales:[{canal:1000,senal:"L"}]},{canales:[ficha.canales[0],ficha.canales[0]]},
      {canales:[{...ficha.canales[0],otro:true}]}]) expect(() => leerFicha(JSON.stringify({...ficha,...cambio}))).toThrow();
    expect(() => leerFicha(" ".repeat(32769))).toThrow();
    expect(() => leerFicha(JSON.stringify(ficha).replace('{"formato"', '{"__proto__":{},"formato"'))).toThrow();
  });
});
it("traduce el documento y conserva los nombres comerciales", () => {
  try { usarIdioma("en"); expect(doc("respaldo")).toBe("Spare"); expect(pantalla("respaldo")).toBe("Respaldo");
    expect(nombreRiderEnIngles("Cabezote Ampeg SVT-4 PRO")).toBe("Ampeg SVT-4 PRO bass head");
    expect(nombreRiderEnIngles("Yamaha MONTAGE 8")).toBeUndefined();
  } finally { usarIdioma("es"); }
});
it("desplaza rótulos amontonados hasta encontrar un espacio libre dentro de la hoja", () => {
  const ocupadas = [{x:150,y:98,ancho:25,alto:20}];
  for (let i=0; i<25; i++) {
    const r = situarEtiqueta(160,104,67,18,340,{arriba:8,abajo:240},ocupadas);
    expect(r).toBeDefined();
    expect(ocupadas.some(c => r!.x < c.x+c.ancho && r!.x+r!.ancho > c.x && r!.y < c.y+c.alto && r!.y+r!.alto > c.y)).toBe(false);
    ocupadas.push(r!);
  }
});
