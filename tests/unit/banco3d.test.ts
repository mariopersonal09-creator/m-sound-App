import { describe, expect, it } from "vitest";
import { analizarPlano, encoger, seCruzan } from "../../frontend/banco3d-analisis.ts";
import type { Vector } from "../../frontend/stage-plot-espacio.ts";
import { enMovimiento, movimiento } from "../../frontend/stage-plot-dinamica.ts";
import { piezasLocales, equipo } from "../../frontend/stage-plot-equipo.ts";
import { traccion } from "../../frontend/stage-plot-equilibrio.ts";
import { elementoNuevo, planoDemostracion3d, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

it("una cinta simétrica reparte la carga y la tensión crece al inclinarla",()=>{
  const carga={kg:4,centro:[0,0,0] as Vector};
  const vertical=traccion(carga,[[-1,0,0],[-1,0,1],[1,0,1],[1,0,0]]);
  const oblicua=traccion(carga,[[-1,0,0],[0,0,1],[1,0,0]]);
  expect(vertical.inicio).toBeCloseTo(19.62,7);
  expect(vertical.fin).toBeCloseTo(vertical.inicio,7);
  expect(oblicua.inicio).toBeCloseTo(19.62*Math.SQRT2,7);
  expect(oblicua.vertical).toBeCloseTo(39.24,7);
});

it.each(["acordeon","guitarra","bajo"] as const)("%s conserva fuerzas y momentos al girar sobre una tarima",tipo=>{
  for(const estatura of [1.2,1.75,2.2]) for(const silueta of ["hombre","mujer"] as const){
    const e={...elementoNuevo(tipo,4,3),z:.4,giro:71,musico:{estatura,apariencia:{silueta}}};
    const p={...planoNuevo(),elementos:[e]};
    const b=analizarPlano(p).elementos[0].equilibrio!;
    expect(b.tiras).toHaveLength(tipo==="acordeon"?2:1);
    expect(b.margen).toBeGreaterThan(0);
    expect(b.pieIzquierdo).toBeGreaterThan(0);
    expect(b.pieIzquierdo).toBeLessThan(1);
    expect(b.suelo).toEqual([b.centroConjunto[0],b.centroConjunto[1],e.z]);
    expect(b.tiras.reduce((s,t)=>s+t.vertical,b.apoyoBajos)).toBeCloseTo(b.kg*9.81,7);
    expect(b.momento).toBeCloseTo(0,7);
    for(const t of b.tiras){
      expect(t.inicio).toBeGreaterThan(0);
      expect(t.fin).toBeGreaterThan(0);
    }
    expect(analizarPlano(p,false).elementos[0].equilibrio).toBeUndefined();
  }
});

const cubo = (cx: number, cy: number, cz: number, lado: number): Vector[] => {
  const m = lado / 2, puntos: Vector[] = [];
  for (const x of [-m, m]) for (const y of [-m, m]) for (const z of [-m, m]) puntos.push([cx + x, cy + y, cz + z]);
  return puntos;
};

describe("Banco 3D · detector de cruces (GJK)", () => {
  it("distingue cubos que se cruzan, se tocan y están separados", () => {
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(0.5, 0.2, 0.1, 1))).toBe(true);
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(3, 0, 0, 1))).toBe(false);
    expect(seCruzan(cubo(0, 0, 0, 1), cubo(1.2, 1.2, 1.2, 1))).toBe(false);
    // Contenido por completo.
    expect(seCruzan(cubo(0, 0, 0, 2), cubo(0.1, 0, 0, 0.2))).toBe(true);
  });

  it("detecta el cruce en diagonal que una caja alineada a los ejes daría por falso", () => {
    const barra = (a: Vector, b: Vector, r: number): Vector[] => [
      [a[0] - r, a[1], a[2]], [a[0] + r, a[1], a[2]], [a[0], a[1] - r, a[2]], [a[0], a[1] + r, a[2]],
      [b[0] - r, b[1], b[2]], [b[0] + r, b[1], b[2]], [b[0], b[1] - r, b[2]], [b[0], b[1] + r, b[2]],
    ];
    // Dos barras diagonales cuyas cajas se solapan pero que no se tocan.
    expect(seCruzan(barra([0, 0, 0], [1, 1, 0], 0.02), barra([0, 0.6, 0], [0.4, 1, 0], 0.02))).toBe(false);
    expect(seCruzan(barra([0, 0, 0], [1, 1, 0], 0.02), barra([0, 1, 0], [1, 0, 0], 0.02))).toBe(true);
  });

  it("ignora los roces menores que la holgura al encoger las piezas", () => {
    const a = cubo(0, 0, 0, 1), b = cubo(0.999, 0, 0, 1);
    expect(seCruzan(a, b)).toBe(true);
    expect(seCruzan(encoger(a, 0.003), encoger(b, 0.003))).toBe(false);
  });
});

describe("Banco 3D · análisis del plano", () => {
  it("informa el cruce entre dos equipos superpuestos y no lo inventa si están separados", () => {
    const plano = planoNuevo();
    const a = elementoNuevo("monitor", 2, 1.5), b = elementoNuevo("monitor", 2.1, 1.5);
    plano.elementos = [a, b];
    const junto = analizarPlano(plano);
    expect(junto.cruces).toHaveLength(1);
    expect(junto.cruces[0]).toMatchObject({ a: a.id, b: b.id });
    b.x = 4;
    expect(analizarPlano(plano).cruces).toHaveLength(0);
  });

  it("el ejemplo 3D no tiene equipos cruzados ni bajo el piso", () => {
    const r = analizarPlano(planoDemostracion3d());
    expect(r.cruces.map(c => `${c.nombreA} × ${c.nombreB}`)).toEqual([]);
    expect(r.avisos.map(a => `${a.nombre}: ${a.texto}`)).toEqual([]);
  });

  it("una torre de truss apoya en el piso y mide exactamente su altura", () => {
    const torre = { ...elementoNuevo("truss", 2, 1.5), ancho: 0.30, alto: 3.05 };
    const z = equipo(torre).flatMap(p => p.vertices.map(v => v[2]));
    expect(Math.min(...z)).toBeCloseTo(0, 6);
    expect(Math.max(...z)).toBeCloseTo(3.05, 6);
  });

  it("mide las piezas reales y avisa cuando algo sale de la tarima", () => {
    const plano = planoNuevo();
    const sub = elementoNuevo("sub", 0.05, 1);
    plano.elementos = [sub];
    const r = analizarPlano(plano);
    expect(r.elementos[0].medidas.every(m => m > 0)).toBe(true);
    expect(r.elementos[0].esquinas).toHaveLength(8);
    expect(r.avisos.some(a => a.texto.startsWith("sale de la tarima"))).toBe(true);
  });
});

describe("Equilibrio durante cuatro pulsos",()=>{
  for(const tipo of ["acordeon","guitarra","bajo"] as const) it(tipo+" conserva el apoyo y responde al tempo",()=>{
    const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.75}}]};
    const original=JSON.stringify(plano);
    const suelas=(p:ReturnType<typeof planoNuevo>)=>piezasLocales(p.elementos[0]).flatMap(q=>q.vertices.filter(v=>v[2]===0));
    const pies=suelas(plano);
    expect(pies.length).toBeGreaterThan(0);
    const medir=(fase:number,bpm:number)=>{
      const p=enMovimiento(plano,fase,bpm);
      const r=analizarPlano(p);
      expect(r.internos).toHaveLength(0);
      expect(r.contactos.filter(c=>c.yema && c.distancia<.001)).toHaveLength(6);
      expect(suelas(p)).toEqual(pies);
      const b=r.elementos[0].equilibrio!;
      expect(b.margen).toBeGreaterThan(0);
      expect(b.momento).toBeCloseTo(0,6);
      expect(b.tiras.every(t=>t.inicio>=0&&t.fin>=0)).toBe(true);
      return b;
    };
    const alto=medir(.125,120),lento=medir(.125,60),bajo=medir(.375,120);
    const fuerza=(b:typeof alto)=>b.tiras.reduce((s,t)=>s+t.vertical,b.apoyoBajos);
    expect(fuerza(alto)).toBeLessThan(fuerza(bajo));
    expect(fuerza(alto)-alto.kg*9.81).toBeCloseTo(4*(fuerza(lento)-alto.kg*9.81),6);
    expect(alto.pieIzquierdo).not.toBeCloseTo(lento.pieIzquierdo,4);
    expect(medir(.75,100).tiras[0].inicio).not.toBeCloseTo(alto.tiras[0].inicio,4);
    expect(JSON.stringify(plano)).toBe(original);
  });
});

describe("Medidas de los músicos de pie",()=>{
  for(const tipo of ["acordeon","guitarra","bajo"] as const) it(tipo+" usa el recorrido completo y conserva la fuerza total",()=>{
    const plano={...planoNuevo(),elementos:[{...elementoNuevo(tipo,5,3),musico:{visible:true,estatura:1.6}}]};
    const ajustes={[tipo]:{cadera:22,caja:6,fuelle:64,musico:81,instrumento:5}};
    const muestra=(fase:number)=>movimiento(enMovimiento(plano,fase,100,ajustes).elementos[0])!;
    expect(Math.abs(muestra(.25).lateral-muestra(.75).lateral)).toBeCloseTo(.022,8);
    expect(muestra(.125).altura-muestra(.375).altura).toBeCloseTo(.006,8);
    expect(muestra(.25).fuelle-muestra(.75).fuelle).toBeCloseTo(tipo==="acordeon"?.064:0,8);
    const medir=(fase:number,bpm:number)=>analizarPlano(enMovimiento(plano,fase,bpm,ajustes)).elementos[0].equilibrio!;
    const b=medir(.125,100);
    expect(b.masaMusico).toBe(81);
    expect(b.reaccion).toBeCloseTo(81*9.81+5*(9.81+muestra(.125).az),7);
    expect(b.momento).toBeCloseTo(0,6);
    // Al invertir el balanceo, la aceleración vertical es cero. El cambio
    // de tensión con el tempo se debe exclusivamente a la inercia lateral.
    expect(medir(.25,60).tiras[0].inicio).not.toBeCloseTo(medir(.25,140).tiras[0].inicio,5);
  });
});

it("la compensación automática del fuelle respeta una medida explícita de cadera",()=>{
  const p={...planoNuevo(),elementos:[elementoNuevo("acordeon",5,3)]};
  const paso=(fuelle:number,cadera?:number)=>movimiento(enMovimiento(p,.25,100,{acordeon:{fuelle,cadera}}).elementos[0])!;
  const cerrado=paso(0),abierto=paso(90);
  expect(abierto.lateral+.45*abierto.fuelle*abierto.instrumento/(abierto.musico+abierto.instrumento)).toBeCloseTo(cerrado.lateral,9);
  expect(Math.abs(paso(90,0).lateral)).toBe(0);
});
