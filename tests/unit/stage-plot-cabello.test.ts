import { describe, expect, it } from "vitest";
import { mechonesDe } from "../../frontend/stage-plot-cabello.ts";
import { esculpir, rasgosDe, rayaDe, superficieDePelo, type Cabeza } from "../../frontend/stage-plot-cabeza.ts";
import { cruz, producto, restar, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { aparienciaInicial, estilosCabello, siluetas, type Apariencia } from "../../frontend/stage-plot-modelo.ts";

const cabeza = (apariencia: Apariencia = {}): Cabeza => ({ apariencia: { ...aparienciaInicial, ...apariencia }, gesto: { canta: false, sonrie: false, concentrado: false, viento: false, mirada: [0, 0] }, neutros: [] });
const conMechones = estilosCabello.filter(e => e !== "rapado" && e !== "sin cabello");

describe("Mechones del cabello", () => {
  it.each(conMechones)("%s: las cintas miran hacia afuera y no tienen valores inválidos", cabello => {
    const m = mechonesDe(cabeza({ cabello }), true);
    expect(m.indices.length).toBeGreaterThan(3000);
    expect([...m.v, ...m.n].flat().every(Number.isFinite)).toBe(true);
    // El motor descarta las caras de espaldas: al revés, el peinado entero desaparece.
    let afuera = 0;
    for (let i = 0; i < m.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => m.v[m.indices[i + k]]);
      // Basta una esquina: la cara oculta de un mechón delgado comparte bordes con la de arriba.
      const cara = cruz(restar(b, a), restar(c, a));
      if ([0, 1, 2].some(k => producto(cara, m.n[m.indices[i + k]]) >= 0)) afuera++;
    }
    expect(afuera / (m.indices.length / 3)).toBeGreaterThan(.95);
  });

  it("no pone mechones bajo un sombrero ni en el pelo rapado, y de lejos usa menos", () => {
    expect(mechonesDe(cabeza({ gorro: "gorra" }), true).v).toHaveLength(0);
    expect(mechonesDe(cabeza({ cabello: "rapado" }), true).v).toHaveLength(0);
    expect(mechonesDe(cabeza({ cabello: "largo" }), false).v.length).toBeLessThan(mechonesDe(cabeza({ cabello: "largo" }), true).v.length / 3);
  });

  it.each(["corto", "ondulado", "largo", "recogido"] as const)("%s: el pelo se hunde en la raya y levanta a los lados", cabello => {
    const pelo = superficieDePelo(cabeza({ cabello })), [frente, coronilla] = rayaDe(cabello)!, corte = cruz(frente, coronilla), l = Math.hypot(...corte);
    const radio = (s: number) => {
      const d = frente.map((x, i) => x * .55 + coronilla[i] * .45 + s * corte[i] / l) as Vector, m = Math.hypot(...d), { p } = pelo(d.map(x => x / m) as Vector);
      return Math.hypot(p[0], p[1], p[2] - 1.635);
    };
    expect(Math.min(radio(-.14), radio(.14)) - radio(0)).toBeGreaterThan(.002);
  });

  it("el rizado y la cola alta van sin raya", () => {
    expect(rayaDe("rizado")).toBeUndefined();
    expect(rayaDe("cola alta")).toBeUndefined();
  });

  it.each(siluetas)("%s: el afro es redondo y no solo un cráneo más grande", silueta => {
    const pelo = superficieDePelo(cabeza({ silueta, cabello: "afro" })), radios = ([[0, 0, 1], [.7, 0, .7], [-.7, 0, .7], [0, .7, .7], [.6, .6, .5], [-.6, .6, .5], [0, 1, .1]] as Vector[]).map(d => {
      const l = Math.hypot(...d), { p } = pelo(d.map(x => x / l) as Vector);
      return Math.hypot(p[0], p[1] - .010, p[2] - 1.663);
    });
    expect(Math.max(...radios) - Math.min(...radios)).toBeLessThan(.012);
    expect(Math.min(...radios)).toBeGreaterThan(.125);
  });

  it("entre trenza y trenza queda a la vista el cuero cabelludo", () => {
    // Un corte por encima de la cabeza, a mitad de camino entre la frente y la nuca.
    const xs = mechonesDe(cabeza({ cabello: "trenzas" }), true).v.filter(v => v[2] > 1.66 && Math.abs(v[1] - .04) < .003).map(v => v[0]).sort((a, b) => a - b);
    expect(xs.slice(1).filter((x, i) => x - xs[i] > .005).length).toBeGreaterThanOrEqual(4);
  });

  it.each(["trenzas", "rizos definidos"] as const)("%s: bajo un sombrero solo asoma lo que cuelga", cabello => {
    const { v } = mechonesDe(cabeza({ cabello, gorro: "sombrero vueltiao" }), true);
    expect(v.length).toBeGreaterThan(1000);
    expect(Math.max(...v.map(p => p[2]))).toBeLessThan(1.69);
    expect(mechonesDe(cabeza({ cabello: "afro", gorro: "gorra" }), true).v).toHaveLength(0);
  });

  it("el moño queda envuelto y la cola lleva mechones hasta la punta", () => {
    const atras = (cabello: "recogido" | "cola alta") => mechonesDe(cabeza({ cabello }), true).v.filter(v => v[1] > .115);
    expect(Math.max(...atras("recogido").map(v => v[1]))).toBeGreaterThan(.148);
    expect(Math.min(...atras("cola alta").map(v => v[2]))).toBeLessThan(1.50);
  });

  it.each(siluetas)("%s: la patilla se apoya en la piel y no queda enterrada", silueta => {
    const c = cabeza({ silueta, cabello: "corto" }), pelo = superficieDePelo(c), piel = esculpir(rasgosDe(c.apariencia, c.gesto), c.gesto);
    for (const lado of [-1, 1]) for (let g = 60; g <= 100; g += 10) {
      const a = lado * g * Math.PI / 180, en = (q: number): Vector => [Math.cos(q) * Math.sin(a), -Math.cos(q) * Math.cos(a), Math.sin(q)];
      let alto = 1, bajo = -.9;
      for (let k = 0; k < 14; k++) { const q = (alto + bajo) / 2; if (pelo(en(q)).e > .010) alto = q; else bajo = q; }
      expect(piel(...pelo(en(alto)).p)).toBeGreaterThan(0);
    }
  });
});

describe("Profundidad del rostro", () => {
  it.each(siluetas)("%s: la cara gira hacia la sien, la nariz nace de la frente y el mentón no deja escalón ni costura", silueta => {
    const c = cabeza({ silueta }), f = esculpir(rasgosDe(c.apariencia, c.gesto), c.gesto);
    const frente = (x: number, z: number) => { let y = -.15; while (f(x, y, z) > 0) y += .0001; return y; };
    // Hacia atrás es +y: con todo en el mismo plano, el rostro parece una máscara pegada al cráneo.
    expect(frente(.060, 1.647) - frente(0, 1.660)).toBeGreaterThan(.025);
    const raiz = frente(0, 1.645) - frente(0, 1.660);
    // Nariz romana: la frente continúa en el dorso, sin hundido ni escalón.
    expect(raiz).toBeGreaterThan(-.0045); expect(raiz).toBeLessThan(.0010);
    const borde = Array.from({ length: 9 }, (_, i) => {
      let bajo = 1;
      for (let y = -.085; y < -.035; y += .003) for (let z = 1.51; z < 1.57; z += .0003) if (f(i * .005, y, z) <= 0) { bajo = Math.min(bajo, z - 1.51); break; }
      return bajo;
    });
    for (let i = 1; i < borde.length; i++) expect(borde[i] - borde[i - 1]).toBeLessThan(i < (silueta === "mujer" ? 6 : 7) ? .0042 : .0080); // Lejos del mentón la quijada sube en V; en la mujer, antes.
    for (const [y, z] of [[-.07, 1.531], [-.05, 1.531]]) expect(Math.abs(f(.0004, y, z) - f(0, y, z)) / .0004).toBeLessThan(.03);
  });
});

describe("Nariz según el canon", () => {
  it.each(siluetas)("%s: ancho, proyección y ángulo con el labio", silueta => {
    const c = cabeza({ silueta }), r = rasgosDe(c.apariencia, c.gesto), f = esculpir(r, c.gesto);
    const frente = (x: number, z: number) => { let y = -.15; while (f(x, y, z) > 0) y += .0001; return y; };
    const perfil = Array.from({ length: 116 }, (_, i): [number, number] => { const z = r.zNariz - .003 + i * .0005; return [frente(0, z), z]; });
    const punta = perfil.reduce((a, b) => b[0] < a[0] ? b : a), raiz = [frente(0, 1.645), 1.645];
    // El ala termina donde el perfil horizontal se quiebra contra la mejilla.
    let ala = 0, quiebre = 0;
    for (let x = .009; x < .024; x += .0004) { const z = r.zNariz + .006, q = 2 * frente(x, z) - frente(x - .0015, z) - frente(x + .0015, z); if (q > quiebre) { quiebre = q; ala = x; } }
    const lagrimales = r.ojo.x - r.ojo.ancho;
    // Nariz fina, como en las láminas de Mario: el ala queda por dentro del lagrimal, hasta 3,5 mm.
    expect(lagrimales - ala).toBeGreaterThan(-.0015); expect(lagrimales - ala).toBeLessThan(.0035);
    const proyeccion = (frente(ala + .003, r.zNariz + .006) - punta[0]) / Math.hypot(punta[0] - raiz[0], punta[1] - raiz[1]);
    expect(proyeccion).toBeGreaterThan(.45); expect(proyeccion).toBeLessThan(.70);
    const en = (z: number): [number, number] => [frente(0, z), z], [a, b, d] = [en(r.zNariz + .002), en(r.zNariz - .003), en(r.zNariz - .013)];
    const u = [a[0] - b[0], a[1] - b[1]], v = [d[0] - b[0], d[1] - b[1]], angulo = Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI;
    // Promedio en jóvenes de Cali: 118° y 116°.
    expect(angulo).toBeGreaterThan(88); expect(angulo).toBeLessThan(122);
  });
});
