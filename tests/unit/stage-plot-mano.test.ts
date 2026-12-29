import { describe, expect, it } from "vitest";
import { piezasLocales, type Pieza } from "../../frontend/stage-plot-equipo";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "../../frontend/stage-plot-espacio";
import { ANTEBRAZO, HUMERO } from "../../frontend/stage-plot-humano";
import { colorMano, corteMano, mallaMano, posarMano, resolverMano, unasMano } from "../../frontend/stage-plot-mano";
import { aparienciaInicial, elementoNuevo, type Elemento } from "../../frontend/stage-plot-modelo";
import { ejeBrazo, formaBrazo } from "../../frontend/stage-plot-brazo";
import { vestirMusico } from "../../frontend/stage-plot-ropa";

type Tipo = Elemento["tipo"];
const media = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length), largo = (v: Vector) => Math.hypot(...v);
const piezas = (tipo: Tipo, estatura: number, apariencia: object = {}, postura?: "pie" | "sentado") =>
  piezasLocales({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura, ...(postura ? { postura } : {}), apariencia: { ...aparienciaInicial, ...apariencia } } } as Elemento, true, true);

/** Las manos del músico, resueltas con las mismas medidas que usa la ropa dibujada. */
function manos(todas: Pieza[]) {
  const palmas = todas.filter(p => p.unionMuneca === "inicio"); let u = 0;
  return todas.flatMap((p, i) => {
    if (p.manga !== "brazo") return [];
    const n = p.anilloSuave!, bola = todas[i + 1], palma = palmas[u++], zs = bola.vertices.map(v => v[2]), sz = (Math.max(...zs) - Math.min(...zs)) / .076;
    const codo = media(bola.vertices), alto = media(p.vertices.slice(5 * n, 6 * n)), hombro = sumar(alto, escalar(unidad(restar(codo, alto)), -.08 * sz));
    const k = todas.indexOf(palma), humero = largo(restar(codo, hombro));
    return [{ r: resolverMano(palma, todas.slice(k + 1, k + 6), hombro, codo, humero, ANTEBRAZO * sz, sz), hombro, humero, sz }];
  });
}

const INSTRUMENTOS = ["guitarra", "bajo", "teclado", "trompeta", "trombon", "saxofonista", "congas", "bongo", "bateria", "timbales", "acordeon", "guacharaca", "cajaVallenata", "cajon", "pad",
  "violin", "viola", "violonchelo", "contrabajo", "guitarraClasica", "clarinete", "flauta"] as Tipo[];
const grados = (x: number) => x * 180 / Math.PI;

describe("mano dibujada de los músicos", () => {
  it("mide la mano real más 10 % y sus dos niveles de malla están sanos", () => {
    const { v, caras, finas } = mallaMano(), z = v.map(p => p[2]);
    expect(-Math.min(...z)).toBeGreaterThan(.186 * 1.08);
    expect(-Math.min(...z)).toBeLessThan(.186 * 1.15);
    for (const l of [caras, finas]) expect(l.flat().every(i => i >= 0 && i < v.length)).toBe(true);
    expect(finas.length).toBeGreaterThan(caras.length * 3.5);
    for (const fina of [true, false]) expect(corteMano(fina)).toBeTruthy();
    expect(colorMano([200, 150, 120], false).flat().every(c => c >= 0 && c <= 255)).toBe(true);
  });

  for (const tipo of INSTRUMENTOS) it(`${tipo}: el codo va caído junto al cuerpo y el brazo no se ve largo`, () => {
    // Hasta dónde se aparta el codo del centro del pecho, con 1,75 m. Solo los metales lo suben.
    const lados: Partial<Record<Tipo, number>> = { bateria: .43, bajo: .38, guitarra: .355, timbales: .37,
      // El violonchelista rodea el mango. La figura dibujada se vigila aparte, a 34 cm, en stage-plot-personas.
      violonchelo: .395, flauta: .36 };
    for (const estatura of [1.75, 1.95]) for (const { r, hombro, humero, sz } of manos(piezas(tipo, estatura))) {
      expect(humero / sz).toBeCloseTo(HUMERO, 2);
      expect(largo(restar(r.muneca, r.codo)) / sz).toBeCloseTo(ANTEBRAZO, 2);
      expect(Math.abs(r.codo[0]) / sz, "separación").toBeLessThan(lados[tipo] ?? .34);
      expect((hombro[2] - r.codo[2]) / sz, "caída").toBeGreaterThan(tipo === "trompeta" ? .02 : tipo === "bateria" ? .05 : tipo === "trombon" ? .07
        // El brazo del arco va casi a la altura de la cuerda; el de la guitarra clásica descansa sobre el aro.
        : tipo === "violin" || tipo === "viola" ? .05 : tipo === "guitarraClasica" ? .05 : .12);
    }
  });

  for (const tipo of INSTRUMENTOS) it(`${tipo}: las yemas llegan a su apoyo y la muñeca no se tuerce`, () => {
    for (const estatura of [1.2, 1.75, 2.2]) {
      const l = manos(piezas(tipo, estatura));
      expect(l.length).toBe(2);
      for (const { r, hombro, humero, sz } of l) {
        for (const d of r.dedos) expect(Math.abs(d.falta) * r.talla).toBeLessThan(.0025 * Math.max(1, sz));
        // Una muñeca real llega a 70°; con la estatura media ninguna pasa de 50.
        expect(Math.abs(grados(r.extension))).toBeLessThan(estatura === 1.75 ? 50 : 70);
        expect(Math.abs(grados(r.desvio))).toBeLessThan(36);
        // El codo se acomoda, pero el brazo no se estira.
        expect(largo(restar(r.codo, hombro))).toBeCloseTo(humero, 4);
        expect(largo(restar(r.muneca, r.codo))).toBeLessThan((ANTEBRAZO + .006) * sz);
        for (const p of [...posarMano(r, false), ...unasMano(r, [200, 150, 120]).v]) expect(p.every(Number.isFinite)).toBe(true);
      }
    }
  });
});

describe("piel de la mano", () => {
  it("la base del pulgar no se arruga al cerrarlo", () => {
    const { pesos } = mallaMano(), { caras } = corteMano(true);
    for (const tipo of ["voz", "trompeta", "guitarra", "saxofonista"] as Tipo[]) for (const { r } of manos(piezas(tipo, 1.75))) {
      const v = posarMano(r, true), normal = caras.map(q => unidad(cruz(restar(v[q[2]], v[q[0]]), restar(v[q[3]], v[q[1]])))), lados = new Map<string, number>(); let pliegues = 0;
      caras.forEach((q, c) => q.forEach((a, k) => {
        const b = q[(k + 1) % q.length], lado = Math.min(a, b) + "," + Math.max(a, b), otra = lados.get(lado);
        if (otra === undefined) lados.set(lado, c); else if (pesos[4][a] > .02 && producto(normal[c], normal[otra]) < -.2) pliegues++;
      }));
      expect(pliegues).toBeLessThanOrEqual(3);
    }
  });
});

describe("escote y cuello de la camisa", () => {
  for (const silueta of ["hombre", "mujer"]) for (const tipo of ["guitarra", "teclado", "trompeta"] as Tipo[]) it(`${tipo}, ${silueta}: el pecho es piel cosida al cuello y la camisa abre en V`, () => {
    const de = (corte: string) => vestirMusico(piezas(tipo, 1.75, { silueta, corte }), 90).prendas;
    const prendas = de("camisa"), pecho = prendas.find(p => p.tipo === "piel" && p.v.length === 49 * 20)!; // 20 filas de 48 y el cierre de cada una al final
    expect(pecho).toBeTruthy();
    // Sube del pecho al cuello sin saltos entre filas.
    for (let k = 1; k < 20; k++) for (let j = 0; j < 48; j++) expect(largo(restar(pecho.v[k * 48 + j], pecho.v[(k - 1) * 48 + j]))).toBeLessThan(.024);
    // Solo la camisa abierta lleva la vista interior del escote (2 lados × 27 × 5 puntos).
    const vista = (l: typeof prendas) => l.some(p => p.tipo === "tela" && p.v.length === 270);
    expect(vista(prendas)).toBe(true);
    expect(vista(de("elegante"))).toBe(false);
  });
});

describe("forma del brazo y su relación con la mano", () => {
  const sz = 1, hombro: Vector = [.18, 0, 1.40], codo: Vector = [.18, 0, 1.115], muneca: Vector = [.18, -.24, 1.115];
  for (const mujer of [false, true]) it(`${mujer ? "mujer" : "hombre"}: el antebrazo tiene músculo y se afina hasta una muñeca aplanada`, () => {
    const eje = ejeBrazo([.17, 0, 1.43], hombro, codo, muneca, sz), forma = formaBrazo(eje, largo(restar(hombro, [.17, 0, 1.43])), sz, mujer);
    // Los dos anchos de una sección, medidos por diámetros opuestos.
    const anchos = (s: number) => {
      const t = eje.tangente(s), u = unidad(restar([1, 0, 0], escalar(t, t[0]))), w = cruz(t, u);
      const d = Array.from({ length: 24 }, (_, k) => { const v = sumar(escalar(u, Math.cos(k * Math.PI / 24)), escalar(w, Math.sin(k * Math.PI / 24))); return forma.radio(s, v) + forma.radio(s, escalar(v, -1)); });
      return [Math.max(...d), Math.min(...d)];
    };
    const musculo = anchos(eje.codo + .07), fina = anchos(eje.total - .005);
    expect(musculo[0]).toBeGreaterThan(fina[0] * 1.3);
    expect(fina[0]).toBeGreaterThan(mujer ? .044 : .050); expect(fina[0]).toBeLessThan(.064);
    expect(fina[0] / fina[1]).toBeGreaterThan(1.15);
  });
  it("con la mano abierta, del codo al dedo medio: ni brazo largo ni mano chica", () => {
    // Codo a la punta de los dedos: 44 a 47 cm con 1,75 m, aunque la mano mida 10 % más.
    // La izquierda del cantante va abierta; la derecha cierra los dedos sobre el atril.
    for (const { r, sz: k } of manos(piezas("voz", 1.75)).slice(0, 1)) {
      const punta = Math.max(...posarMano(r, false).map(p => largo(restar(p, r.codo)))) / k;
      expect(punta).toBeGreaterThan(.38); expect(punta).toBeLessThan(.475);
    }
  });
  it("el cajonero separa los codos y baja los antebrazos entre las rodillas", () => {
    for (const silueta of ["hombre", "mujer"]) for (const estatura of [1.5, 1.75, 1.95]) for (const { r, sz: k } of manos(piezas("cajon", estatura, { silueta }))) {
      expect(Math.abs(r.codo[0]) / k).toBeGreaterThan(.13); expect(r.codo[2]).toBeGreaterThan(r.muneca[2]);
    }
  });
  it("sentado, el bongó baja: los parches no quedan a la altura del hombro", () => {
    for (const { r, hombro: h, sz: k } of manos(piezas("bongo", 1.75, {}, "sentado"))) expect((h[2] - r.muneca[2]) / k).toBeGreaterThan(.12);
  });
});

describe("correas y puños sobre la ropa", () => {
  for (const silueta of ["hombre", "mujer"]) for (const tipo of ["guitarra", "bajo", "acordeon"] as Tipo[]) it(`${tipo}, ${silueta}: la correa apoya en el hombro sin flotar`, () => {
    const { prendas, resto } = vestirMusico(piezas(tipo, 1.75, { silueta, corte: "camiseta" }), 90);
    const tela = prendas.filter(p => p.tipo === "tela").flatMap(p => p.v).filter(v => v[2] > 1.36);
    for (const correa of resto.filter(p => p.correaMusico === "banda")) {
      const altos = correa.vertices.filter(v => v[2] > Math.max(...correa.vertices.map(q => q[2])) - .02);
      for (const v of altos) expect(Math.min(...tela.map(q => largo(restar(q, v))))).toBeLessThan(.020);
    }
  });
  it("el puño de la camisa ciñe la muñeca: menos de 1,2 cm de aire", () => {
    for (const tipo of ["guitarra", "trompeta", "saxofonista"] as Tipo[]) {
      const todas = piezas(tipo, 1.75, { corte: "elegante" }), l = manos(todas), tela = vestirMusico(todas, 90).prendas.filter(p => p.tipo === "tela").flatMap(p => p.v);
      for (const { r } of l) {
        const eje = unidad(restar(r.codo, r.muneca)), aro = tela.map(v => restar(v, r.muneca)).filter(v => Math.abs(producto(v, eje) - .012) < .004 && largo(v) < .07);
        expect(aro.length).toBeGreaterThan(10);
        for (const v of aro) expect(largo(restar(v, escalar(eje, producto(v, eje))))).toBeLessThan(.046);
      }
    }
  });
});
