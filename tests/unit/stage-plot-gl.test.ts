import { describe, expect, it } from "vitest";
import { piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { crearCamara, vistaInicial, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { construirEscenario, tocar } from "../../frontend/stage-plot-gl.ts";
import { construirMalla, type Malla } from "../../frontend/stage-plot-gl-malla.ts";
import { elementoNuevo, planoNuevo, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas } from "../../frontend/stage-plot-poses.ts";

const colores = { losa: "#222c39", piso: "#2b2f36", frente: "#00b4ff" };
function revisar(m: Malla) {
  const n = m.posicion.length / 3;
  expect(n).toBeGreaterThan(0);
  expect([m.normal.length, m.uv.length, m.color.length / 4 * 3, m.material.length / 4 * 3]).toEqual([n * 3, n * 3, n * 3, n * 3]);
  expect(m.posicion.every(Number.isFinite) && m.uv.every(Number.isFinite)).toBe(true);
  expect(m.indices.every(i => i < n)).toBe(true);
  let desviada = 0;
  for (let i = 0; i < n; i++) desviada = Math.max(desviada, Math.abs(Math.hypot(m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2]) - 1));
  expect(desviada).toBeLessThan(.01);
  // Los grupos cubren todos los triángulos una sola vez.
  expect(m.grupos.reduce((s, g) => s + g.cuenta, 0)).toBe(m.indices.length);
}

describe("Mallas del 3D realista", () => {
  it.each(["voz","acordeon","bajo","guitarra"] as const)("mantiene una malla válida en el primer plano de %s",tipo=>{
    const e={...elementoNuevo(tipo,1,1),musico:{visible:true,estatura:1.75}};
    const piezas=piezasLocales(e,true,true);
    const cara=piezas.filter(p=>p.acabado==="rostro" || p.acabado==="nariz" || p.ladoOjo || p.unionMuneca || p.yema);
    expect(cara.some(p=>p.superficieOcular)).toBe(true);
    expect(cara.some(p=>p.ladoOjo && !p.superficieOcular)).toBe(true);
    revisar(construirMalla(cara,250));
    if(tipo==="voz"){
      const m=construirMalla(piezas.filter(p=>p.frente==="rejilla"),250);
      revisar(m);
      expect(m.grupos.some(g=>g.textura?.clave.startsWith("micro-") && g.textura.repetir)).toBe(true);
    }
    if(tipo==="bajo" || tipo==="guitarra"){
      const graves=new Set(piezas.filter(p=>p.entorchada).map(p=>p.numeroCuerda));
      expect(graves.size).toBe(tipo==="bajo" ? 4 : 3);
      for(const pieza of [piezas.find(p=>p.numeroCuerda===0)!,piezas.find(p=>p.traste===6)!]){
        const m=construirMalla([pieza],250);
        revisar(m);
        const normales=new Set<string>();
        for(let i=0;i<m.normal.length;i+=3) normales.add(m.normal.slice(i,i+3).join());
        expect(normales.size).toBeGreaterThan(6);
      }
    }
  });

  it.each(Object.keys(tipos) as Tipo[])("%s conserva las medidas de su modelo", tipo => {
    const piezas = piezasLocales(elementoNuevo(tipo, 0, 0)), malla = construirMalla(piezas);
    revisar(malla);
    const { min, max } = limitesPiezas(piezas);
    for (let k = 0; k < 3; k++) {
      expect(Math.abs(malla.min[k] - min[k])).toBeLessThan(.02);
      // La coronilla dibujada suma el volumen del pelo y la talla de la cabeza (7,6 cabezas).
      expect(Math.abs(malla.max[k] - max[k])).toBeLessThan(k === 2 && tipo === "saxofonista" ? .03 : .02);
    }
  });

  it("la tarima llega al borde y baja hasta el piso", () => {
    const m = construirEscenario({ plano: { ...planoNuevo(), ancho: 8, fondo: 5, alturaEscenario: .6 }, colores, paneles: [], cables: [{ ruta: [[1, 1, 0], [2, 1, 0], [2, 1, 0], [2, 2, 0]], color: 1 }] });
    revisar(m);
    expect(m.max[2]).toBeLessThan(.03);
    expect(m.min[2]).toBeCloseTo(-.6);
    expect(m.min[0]).toBeGreaterThan(-.03);
    expect(m.max[0]).toBeLessThan(8.03);
  });
});

describe("Cámara y selección del 3D realista", () => {
  const plano = { ...planoNuevo(), ancho: 8, fondo: 6 };
  const cerca = { ...elementoNuevo("cajon", 4, 1), id: "cerca" }, lejos = { ...elementoNuevo("pa", 4, 5), id: "lejos", giro: 35 };
  const puestos = [lejos, cerca].map(elemento => ({ elemento, malla: construirMalla(piezasLocales(elemento)) }));

  it.each(["perspectiva", "frente"] as const)("la lente repite la proyección en %s", modo => {
    const c = crearCamara(plano, { ...vistaInicial, modo }, 900, 600), l = c.lente!;
    for (const p of [[0, 0, 0], [8, 6, 1], [3, 2, 2.4]] as Vector[]) {
      const d = p.map((x, i) => x - l.origen[i]), punto = (a: Vector) => a.reduce((s, x, i) => s + x * d[i], 0);
      const k = l.foco / (l.distancia ?? -punto(l.atras)), q = c.proyectar(p)!;
      expect(l.cx + punto(l.derecha) * k).toBeCloseTo(q[0], 6);
      expect(l.cy - punto(l.arriba) * k).toBeCloseTo(q[1], 6);
    }
  });

  it("el clic elige el equipo más cercano y el espacio vacío no elige nada", () => {
    const c = crearCamara({ ...plano, elementos: [lejos, cerca] }, { ...vistaInicial, modo: "frente" }, 900, 600);
    const en = (p: Vector) => { const q = c.proyectar(p)!; return tocar(puestos, c.lente!, [q[0], q[1]])?.id; };
    expect(en([4, 1, .2])).toBe("cerca");
    expect(en([4, 5, lejos.alto * .9])).toBe("lejos");
    expect(en([1, 3, 2])).toBeUndefined();
  });

  it("al encuadrar en perspectiva, la tarima queda completa y centrada en el lienzo", () => {
    for (const azimut of [-.8, 0, .47, 2]) {
      const c = crearCamara(plano, { ...vistaInicial, azimut }, 900, 600);
      const xs: number[] = [];
      for (const x of [0, 8]) for (const y of [0, 6]) {
        const q = c.proyectar([x, y, 0])!;
        xs.push(q[0]);
        expect(q[0]).toBeGreaterThan(0); expect(q[0]).toBeLessThan(900);
        expect(q[1]).toBeGreaterThan(0); expect(q[1]).toBeLessThan(600);
      }
      expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 450)).toBeLessThan(60);
    }
  });
});
