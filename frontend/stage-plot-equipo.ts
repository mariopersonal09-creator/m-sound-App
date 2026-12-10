import { esBateria, estaturaInicial, medidasIniciales, musicoVisible, type Elemento } from "./stage-plot-modelo.ts";
import { capsulaDeVoz, limitesPiezas, montarMusico } from "./stage-plot-poses.ts";
import { alFrenteDelTubo, figuraSaxofonista, giroDelPabellon } from "./stage-plot-saxofonista.ts";
import { esDBR12, piesParal } from "./stage-plot-marcas.ts";
import { cruz, escalar, giroZ, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { cascosBateria, referenciaDeEquipo } from "./stage-plot-backline.ts";

export interface Pieza {
  vertices: Vector[];
  caras: number[][];
  color: string;
  brillo?: number;
  planta?: "equipo" | "soporte";
  golpe?: true;
}

const carasCubo = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const metal = "#738092";
const negro = "#101824";
const chasis = "#2f3b4e";
const dorado = "#b9904d";
const visibleEnPlanta = (pieza: Pieza, planta: NonNullable<Pieza["planta"]> = "equipo"): Pieza => ({ ...pieza, planta });
const superficieDeGolpe = (pieza: Pieza): Pieza => ({ ...pieza, golpe: true });

export function caja(x: number, y: number, z: number, ancho: number, fondo: number, alto: number, color: string, brillo = 0): Pieza {
  const a = x - ancho / 2, b = x + ancho / 2, c = y - fondo / 2, d = y + fondo / 2, techo = z + alto;
  return { color, brillo, caras: carasCubo, vertices: [[a, c, z], [b, c, z], [b, d, z], [a, d, z], [a, c, techo], [b, c, techo], [b, d, techo], [a, d, techo]] };
}

function barra(inicio: Vector, fin: Vector, ancho: number, color = metal): Pieza {
  const eje = unidad(restar(fin, inicio));
  const guia: Vector = Math.abs(eje[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u = escalar(unidad(cruz(guia, eje)), ancho / 2);
  const v = escalar(cruz(eje, unidad(u)), ancho / 2);
  const marco = (p: Vector) => [restar(restar(p, u), v), sumar(restar(p, v), u), sumar(sumar(p, u), v), sumar(restar(p, u), v)];
  return { color, caras: carasCubo, vertices: [...marco(inicio), ...marco(fin)] };
}

// Una superficie larga debe poder quedar detrás de herrajes pequeños a distintas profundidades de cámara.
function dividirFrente(pieza: Pieza, franjas: number): Pieza {
  const [a, b, , , d, c] = pieza.vertices;
  pieza.caras = pieza.caras.filter((_, i) => i !== 2);
  for (let i = 0; i < franjas; i++) {
    const t = i / franjas, u = (i + 1) / franjas;
    const indice = pieza.vertices.length;
    pieza.vertices.push(sumar(a, escalar(restar(d, a), t)), sumar(b, escalar(restar(c, b), t)),
      sumar(b, escalar(restar(c, b), u)), sumar(a, escalar(restar(d, a), u)));
    pieza.caras.push([indice, indice + 1, indice + 2, indice + 3]);
  }
  return pieza;
}

function cilindro(centro: Vector, radioX: number, radioY: number, largo: number, color: string, frontal = false, conicidad = 1, brillo = 0): Pieza {
  const lados = 16;
  const indices = Array.from({ length: lados }, (_, i) => i);
  const vertices: Vector[] = [];
  for (const nivel of [0, 1]) for (const i of indices) {
    const angulo = i * Math.PI * 2 / lados;
    const factor = nivel === 0 ? 1 : conicidad;
    const [x, y, z] = [radioX * Math.cos(angulo) * factor, radioY * Math.sin(angulo) * factor, largo * nivel];
    vertices.push(sumar(centro, frontal ? [x, -z, y] : [x, y, z]));
  }
  const caras = [indices.slice().reverse(), indices.map(i => i + lados)];
  for (const i of indices) {
    const j = (i + 1) % lados;
    caras.push([i, j, j + lados, i + lados]);
  }
  return { color, brillo, vertices, caras };
}

interface PanelAltavoz {
  x: number;
  z: number;
  radioX: number;
  radioZ: number;
  y: number;
  color: string;
}

function superficieAltavoz(exterior: PanelAltavoz, interiores: readonly PanelAltavoz[] = [], circular = false): Pieza[] {
  const lados = circular ? 16 : 4;
  const borde = (p: PanelAltavoz, recto: boolean): Vector[] => Array.from({ length: lados }, (_, i) => {
    const a = (i / lados + (circular ? 0 : .125)) * 2 * Math.PI;
    const x = Math.cos(a), z = Math.sin(a);
    const escala = recto ? Math.max(Math.abs(x), Math.abs(z)) : 1;
    return [p.x + p.radioX * x / escala, p.y, p.z + p.radioZ * z / escala];
  });
  const paneles = [exterior, ...interiores];
  return paneles.map((p, i) => {
    const vertices = borde(p, !circular || i === 0);
    const interior = paneles[i + 1];
    if (!interior) return { vertices, caras: [vertices.map((_, j) => j)], color: p.color };
    const caras = vertices.map((_, j) => {
      const k = (j + 1) % lados;
      return [j, k, k + lados, j + lados];
    });
    return { vertices: [...vertices, ...borde(interior, !circular)], caras, color: p.color };
  });
}

function altavoz(tipo: "pa" | "sub" | "monitor"): Pieza[] {
  if (tipo === "monitor") {
    const cuna = caja(0, 0, 0, 1, 1, 1, chasis);
    cuna.vertices[4][2] = 0.40;
    cuna.vertices[5][2] = 0.40;
    cuna.caras = cuna.caras.filter(cara => cara !== carasCubo[1]);
    const panel = (x1: number, x2: number, y1: number, y2: number, color: string): Pieza => ({
      color, caras: [[0, 1, 2, 3]], vertices: [
        [x1, y1, .7 + .6 * y1], [x2, y1, .7 + .6 * y1],
        [x2, y2, .7 + .6 * y2], [x1, y2, .7 + .6 * y2],
      ],
    });
    const piezas = [cuna,
      panel(-.5, -.44, -.5, .5, "#515b67"), panel(.44, .5, -.5, .5, "#515b67"),
      panel(-.44, .44, -.5, -.43, "#515b67"), panel(-.44, .44, .43, .5, "#515b67"),
    ];
    for (let i = 0; i < 8; i++) piezas.push(panel(-.44, .44, -.43 + i * .1075, -.43 + (i + 1) * .1075, i % 2 ? "#26303a" : "#303a46"));
    return piezas;
  }
  const gabinete = caja(0, 0, 0, 1, 1, 1, "#353b43");
  // El relieve y el marco comparten sus bordes. Así el pintor no dibuja franjas por encima del cono.
  gabinete.caras = gabinete.caras.filter(cara => cara !== carasCubo[2]);
  const panel = (z: number, radioZ: number, color: string, radioX = .455, y = -.5, x = 0): PanelAltavoz =>
    ({ x, z, radioX, radioZ, y, color });
  const piezas = [gabinete,
    ...superficieAltavoz(panel(.5, .5, "#343b45", .5), [panel(.5, .452, "#171d24")]).slice(0, -1),
  ];
  const pa = tipo === "pa";
  const centro = pa ? .345 : .575;
  piezas.push(...superficieAltavoz(panel(centro, pa ? .297 : .377, "#171d24"), [
    panel(centro, pa ? .255 : .332, "#5c6875", .394, -.509),
    panel(centro, pa ? .232 : .302, "#343e47", .354, -.52),
    panel(centro, pa ? .088 : .128, "#767f88", .135, -.517),
    panel(centro, pa ? .063 : .102, "#505862", .105, -.525),
  ], true));
  if (pa) {
    piezas.push(...superficieAltavoz(panel(.797, .155, "#171d24"), [
      panel(.78, .096, "#596674", .365, -.507),
      panel(.78, .072, "#35424e", .298, -.518),
      panel(.78, .036, "#0a1017", .144, -.509),
    ]));
  } else {
    for (const x of [-.2275, .2275]) piezas.push(...superficieAltavoz(panel(.123, .075, "#171d24", .2275, -.5, x), [
      panel(.123, .051, "#525c67", .189, -.512, x),
      panel(.123, .034, "#080c11", .156, -.522, x),
    ]));
  }
  for (const x of [-.424, .424]) for (const z of [.067, .933]) {
    piezas.push(cilindro([x, -.506, z], .010, .008, .012, "#78838c", true));
  }
  return piezas;
}

function yamahaDBR12({ ancho, fondo, alto, alturaSoporte }: Elemento): Pieza[] {
  const base = alturaSoporte ?? 0;
  const cuerpo = caja(0, 0, base, ancho, fondo, alto, "#32363a");
  // Los hombros delanteros son anchos y el dorso se estrecha.
  for (const vertice of cuerpo.vertices) {
    if (vertice[1] > 0) vertice[0] *= .66;
    else vertice[1] *= .96;
  }
  const piezas: Pieza[] = [dividirFrente(cuerpo, 12)];
  // Cada franja de la rejilla lleva su propio relieve para que los detalles pequeños
  // conserven su profundidad en la cámara oblicua del editor.
  const frente = -fondo / 2;
  for (let i = 0; i < 21; i++) {
    const t = (i + .5) / 21;
    const z = base + alto * (.049 + .904 * i / 21);
    const anchoRejilla = ancho * (i === 0 || i === 20 ? .84 : .9);
    piezas.push(caja(0, frente + fondo * .012, z, anchoRejilla, fondo * .015, alto * .904 / 21, "#262a2c"));
    // Perforaciones en filas alternadas. El cambio de tono deja ver la silueta del woofer y la guía de ondas.
    const posiciones: Vector[] = [], huecos: number[][] = [];
    for (let j = -6; j <= 6; j++) {
      const x = (j + (i % 2 ? .25 : -.25)) * ancho * .061;
      const sobreCono = (x / (ancho * .39)) ** 2 + ((t - .36) / .285) ** 2 <= 1;
      const sobreBocina = t > .67 && t < .91 && Math.abs(x) < ancho * .32;
      if (!sobreCono && !sobreBocina) continue;
      const k = posiciones.length, rx = ancho * .017, rz = alto * .006;
      const y = frente + fondo * .002, centroZ = z + alto * .022;
      posiciones.push([x-rx,y,centroZ], [x,y,centroZ-rz], [x+rx,y,centroZ], [x,y,centroZ+rz]);
      huecos.push([k,k+1,k+2,k+3]);
    }
    if (huecos.length) piezas.push({ vertices: posiciones, caras: huecos, color: "#494d4f" });
  }
  // Placa pequeña en el centro inferior de la rejilla.
  const sello: Vector = [0, frente, base + alto * .086];
  piezas.push(cilindro([0, frente + fondo * .001, sello[2]], ancho * .023, ancho * .023, fondo * .001, "#d4d5d1", true));
  for (let i = 0; i < 3; i++) {
    const angulo = i * Math.PI * 2 / 3;
    const radio = ancho * .018;
    piezas.push(barra(sello, [radio * Math.sin(angulo), frente, sello[2] + radio * Math.cos(angulo)], ancho * .004, "#393c3e"));
  }
  for (const lado of [-1, 1]) {
    // Cavidad y empuñadura en la parte alta de cada costado.
    const x = lado * ancho * .419;
    piezas.push(caja(x, -fondo * .04, base + alto * .70, ancho * .052, fondo * .27, alto * .18, "#151719"),
      caja(x + lado * ancho * .019, -fondo * .04, base + alto * .824, ancho * .044, fondo * .25, alto * .036, "#55595c"));
  }
  // Rebaje esquemático de la manija superior solicitada, al ras de la tapa.
  const tapa = base + alto;
  cuerpo.caras = cuerpo.caras.filter(cara => cara !== carasCubo[1]);
  const borde = cuerpo.vertices.slice(4, 8);
  const hueco: Vector[] = [[-ancho * .22, 0, tapa], [ancho * .22, 0, tapa],
    [ancho * .22, fondo * .22, tapa], [-ancho * .22, fondo * .22, tapa]];
  piezas.push({ vertices: [...borde, ...hueco], caras: [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]], color: cuerpo.color },
    caja(0, fondo * .11, tapa - alto * .04, ancho * .44, fondo * .22, alto * .02, "#191c1e"),
    caja(0, fondo * .11, tapa - alto * .013, ancho * .44, fondo * .066, alto * .013, "#62676a"));
  if (alturaSoporte !== undefined) {
    const collar = Math.min(.36, base * .42);
    piezas.push(cilindro([0, 0, .015], .024, .024, base * .60 - .015, "#4e5356"),
      cilindro([0, 0, base * .60], .0175, .0175, base * .40, "#858c90"),
      cilindro([0, 0, collar], .042, .042, Math.min(.048, base * .08), "#33383b"));
    for (const [x, y] of piesParal) {
      piezas.push(barra([0, 0, collar], [x, y, .018], .028, "#60666b"),
        barra([0, 0, collar * .28], [x * .57, y * .57, collar * .43 + .01], .013, "#474c50"),
        caja(x, y, 0, .04, .04, .025, "#202427"));
    }
  }
  return piezas;
}

function bateria(): Pieza[] {
  const cascos = "#9a4733";
  const parches = "#e0cab1";
  const piezas = [
    cilindro([0.07, 0.08, 0.24], 0.185, 0.235, 0.42, cascos, true),
    cilindro([0.07, -0.34, 0.24], 0.189, 0.238, 0.023, metal, true),
    cilindro([0.07, -0.364, 0.24], 0.168, 0.209, 0.006, "#20252b", true),
    cilindro([0.07, -0.371, 0.24], 0.05, 0.061, 0.008, parches, true),
    cilindro([-0.01, 0.40, 0.29], 0.16, 0.1, 0.04, negro),
  ];
  for (const [x, y, z, r, h] of [[-0.27, -0.021, 0.42, 0.125, 0.08], [-0.04, 0.08, 0.48, 0.113, 0.13], [0.20, 0.09, 0.48, 0.125, 0.14], [0.36, 0.29, 0.32, 0.145, 0.20]]) {
    piezas.push(cilindro([x, y, z], r, r * 1.06, h, cascos));
    piezas.push(cilindro([x, y, z + h], r * 1.02, r * 1.08, 0.012, metal));
    piezas.push(superficieDeGolpe(cilindro([x, y, z + h + 0.013], r * 0.88, r * 0.94, 0.006, parches)));
    piezas.push(barra([x, y, 0], [x, y, z], 0.015));
  }
  for (const [x, y, z, r] of [[-0.35, -0.24, 0.68, 0.153], [0.34, -0.24, 0.79, 0.163], [-0.27, 0.25, 0.82, 0.17]]) {
    piezas.push(barra([x, y, 0], [x, y, z + 0.03], 0.011));
    piezas.push(superficieDeGolpe(cilindro([x, y, z], r, r * 1.12, 0.013, dorado, false, 0.95)));
    piezas.push(cilindro([x, y, z + 0.014], r * 0.25, r * 0.27, 0.021, "#ddbd79", false, 0.6));
    for (const pie of [-0.08, 0.08]) piezas.push(barra([x, y, 0.07], [x + pie, y + 0.07, 0.025], 0.009));
  }
  return piezas;
}

function guitarra(bajo: boolean, conSoporte = true): Pieza[] {
  const contorno = [[-0.17, 0.107], [-0.105, 0.080], [-0.02, 0.073], [0.089, 0.080], [0.172, 0.108],
    [0.204, 0.153], [0.198, 0.20], [0.16, 0.25], [0.152, 0.28], [0.17, 0.315],
    [0.173, 0.365], [0.15, 0.397], [0.131, 0.39], [0.115, 0.35], [0.08, 0.332],
    [0.045, 0.35], [-0.046, 0.38], [-0.081, 0.398], [-0.112, bajo ? 0.505 : 0.46],
    [-0.136, bajo ? 0.516 : 0.47], [-0.166, 0.421], [-0.174, 0.369], [-0.145, 0.307],
    [-0.147, 0.271], [-0.197, 0.215], [-0.209, 0.169], [-0.203, 0.133]];
  const n = contorno.length;
  const cuerpo: Pieza = { color: bajo ? "#a85e33" : "#31748a", vertices: [], caras: [], brillo: 0.07 };
  for (const [y, escala] of [[-0.12, 0.94], [-0.104, 1], [-0.056, 1], [-0.04, 0.94]]) {
    for (const [x, z] of contorno) cuerpo.vertices.push([x * escala, y, 0.26 + (z - 0.26) * escala]);
  }
  const cara = contorno.map((_, i) => i);
  cuerpo.caras.push(cara.map(i => i + 3 * n).reverse());
  // Dividir la tapa en bandas mantiene visibles puente, cuerdas y pastillas sobre los recortes del cuerpo.
  const borde = cuerpo.vertices.slice(0, n);
  const niveles = [...new Set(borde.map(v => v[2]))].sort((a, b) => a - b);
  for (let k = 1; k < niveles.length; k++) {
    const z0 = niveles[k - 1], z1 = niveles[k], mitad = (z0 + z1) / 2;
    const cortes: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = borde[i], b = borde[(i + 1) % n];
      if ((a[2] < mitad) === (b[2] < mitad)) continue;
      const pendiente = (b[0] - a[0]) / (b[2] - a[2]);
      cortes.push([a[0] + pendiente * (z0 - a[2]), a[0] + pendiente * (z1 - a[2])]);
    }
    cortes.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (let j = 0; j + 1 < cortes.length; j += 2) {
      const [izq, der] = cortes.slice(j, j + 2);
      const p = cuerpo.vertices.length;
      cuerpo.vertices.push([izq[0], -0.12, z0], [der[0], -0.12, z0], [der[1], -0.12, z1], [izq[1], -0.12, z1]);
      cuerpo.caras.push(der[0] - izq[0] < 1e-8 ? [p, p + 2, p + 3] : [p, p + 1, p + 2, p + 3]);
    }
  }
  for (let nivel = 0; nivel < 3; nivel++) for (let i = 0; i < n; i++) {
    const a = nivel * n + i, b = nivel * n + (i + 1) % n;
    cuerpo.caras.push([a, a + n, b + n, b]);
  }
  const clavijero = caja(0.007, -0.08, 0.854, bajo ? 0.09 : 0.074, 0.052, 0.139, "#bf9464");
  for (const v of clavijero.vertices.slice(4)) { v[0] = v[0] * 0.76 + (bajo ? 0.005 : -0.025); v[2] -= v[0] * 0.22; }
  const piezas = [visibleEnPlanta(cuerpo), dividirFrente(caja(0, -0.081, 0.34, 0.064, 0.064, 0.53, "#b78856"), 12),
    dividirFrente(caja(0, -0.118, 0.355, 0.062, 0.014, 0.507, "#4b332d"), 16), clavijero,
    caja(0, -0.128, 0.17, 0.098, 0.018, 0.022, metal)];
  const cuerdas = bajo ? 4 : 6;
  for (let i = 0; i < cuerdas; i++) {
    const t = i / (cuerdas - 1), x = 0.052 * (t - 0.5);
    const inicio: Vector = [x * 1.35, -0.146, 0.181], fin: Vector = [x * 0.90, -0.146, 0.86];
    const tramo = escalar(restar(fin, inicio), 1 / 6);
    for (let j = 0; j < 6; j++)
      piezas.push(barra(sumar(inicio, escalar(tramo, j)), sumar(inicio, escalar(tramo, j + 1)), 0.0027, "#cfcbc1"));
    const lado = bajo && i >= 2 ? 1 : -1;
    const z = 0.875 + (bajo ? i % 2 * 0.075 : i * 0.020);
    const clavija = lado * 0.042 - (bajo ? 0 : i * 0.003);
    piezas.push(caja(clavija, -0.081, z, 0.038, 0.014, 0.008, metal),
      caja(clavija + lado * 0.018, -0.081, z - 0.004, 0.015, 0.028, 0.015, metal));
  }
  for (let traste = 1; traste <= (bajo ? 24 : 22); traste++) {
    const z = 0.86 - 0.678 * (1 - 2 ** (-traste / 12));
    piezas.push(caja(0, -0.13, z, 0.061, 0.004, 0.003, "#a49b8c"));
  }
  for (const z of bajo ? [0.225, 0.305] : [0.218, 0.279, 0.328]) {
    piezas.push(caja(0, -0.133, z, 0.111, 0.019, bajo || z === 0.218 ? 0.033 : 0.014, bajo ? negro : "#dbd2b7"));
  }
  for (const z of bajo ? [0.17, 0.22, 0.27] : [0.205, 0.26])
    piezas.push(cilindro([0.112, -0.12, z], 0.015, 0.011, 0.025, bajo ? metal : "#dacdaf", true));
  if (!conSoporte) return piezas;
  for (const lado of [-1, 1]) {
    const pie = lado * 0.235, cuna = lado * 0.112;
    piezas.push(visibleEnPlanta(barra([0, 0.16, 0.29], [pie, -0.22, 0.016], 0.028, negro), "soporte"),
      barra([cuna, 0.07, 0.11], [cuna, -0.14, 0.085], 0.026, chasis),
      barra([cuna, -0.14, 0.081], [cuna, -0.15, 0.13], 0.023, negro),
      barra([0, 0.16, 0.29], [cuna, 0.07, 0.11], 0.025, chasis));
  }
  piezas.push(visibleEnPlanta(barra([0, 0.16, 0.29], [0, 0.33, 0.013], 0.028, negro), "soporte"),
    barra([0, 0.16, 0.29], [0, -0.04, 0.41], 0.03, chasis));
  return piezas;
}

function teclado(): Pieza[] {
  const piezas = [caja(0, 0, 0.808, 1, 1, 0.15, negro), caja(0, 0.05, 0.942, 0.98, 0.7, 0.045, "#913b3e"),
    caja(0, 0.21, 0.985, 0.23, 0.25, 0.012, "#35475a"), barra([-0.34, -0.3, 0.03], [0.33, -0.24, 0.82], 0.025),
    barra([0.34, 0.29, 0.03], [-0.33, 0.23, 0.82], 0.025), barra([-0.48, 0.29, 0.035], [0.47, 0.29, 0.035], 0.028)];
  for (let i = 0; i < 17; i++) {
    const x = -0.455 + i * 0.056;
    piezas.push(caja(x, -0.28, 0.948, 0.052, 0.37, 0.038, "#e7e5d9"));
    if (i % 7 !== 2 && i % 7 !== 6 && i < 16) piezas.push(caja(x + 0.029, -0.174, 0.986, 0.027, 0.18, 0.014, negro));
  }
  return piezas;
}

function truss(elemento: Elemento): Pieza[] {
  const vertical = elemento.alto > elemento.ancho;
  const normalizar = (t: number, i: number): Vector => {
    const [a, b] = [[-0.44, -0.44], [0.44, -0.44], [0.44, 0.44], [-0.44, 0.44]][i];
    return vertical ? [a, b, t] : [t - 0.5, a, b + 0.5];
  };
  const piezas: Pieza[] = [];
  const escala: Vector = [elemento.ancho, elemento.fondo, elemento.alto];
  const grosor = Math.min(...escala) * 0.13;
  // En una torre, los travesaños de los extremos quedan dentro de su altura: apoyan en el piso y no lo atraviesan.
  const margen = vertical ? grosor * 0.35 : 0;
  const punto = (t: number, i: number): Vector => {
    const p = normalizar(t, i).map((v, indice) => v * escala[indice]) as Vector;
    if (vertical) p[2] = margen + t * (elemento.alto - 2 * margen);
    return p;
  };
  const divisiones = Math.min(18, Math.max(2, Math.round(Math.max(...escala) / 0.65)));
  for (let i = 0; i < 4; i++) piezas.push(barra(punto(0, i), punto(1, i), grosor, "#9ca7ac"));
  for (let n = 0; n <= divisiones; n++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const t = n / divisiones;
    piezas.push(barra(punto(t, i), punto(t, j), grosor * 0.7, metal));
    if (n < divisiones && i % 2 === 0) piezas.push(barra(punto(t, n % 2 ? j : i), punto((n + 1) / divisiones, n % 2 ? i : j), grosor * 0.60));
  }
  return piezas;
}

/** Con `trono` en falso se omite el banco: lo pone el montaje del baterista, a su estatura. */
function bateriaElectronica(malla: boolean, td17: boolean, trono = true): Pieza[] {
  const goma = "#232b37";
  const soporte = "#909eae";
  const piezas = [
    barra([-0.43, -0.13, 0.03], [-0.43, -0.13, 0.59], 0.029, soporte), barra([0.43, -0.13, 0.03], [0.43, -0.13, 0.59], 0.029, soporte),
    barra([-0.43, 0.29, 0.03], [-0.43, 0.29, 0.59], 0.029, soporte), barra([0.43, 0.29, 0.03], [0.43, 0.29, 0.59], 0.029, soporte),
    barra([-0.43, -0.13, 0.59], [0.43, -0.13, 0.59], 0.025, soporte), barra([-0.43, -0.13, 0.59], [-0.43, 0.29, 0.59], 0.025, soporte),
    barra([0.43, -0.13, 0.59], [0.43, 0.29, 0.59], 0.025, soporte), caja(0, 0.20, 0.03, 0.14, 0.19, 0.045, negro),
    // Torre del bombo: el parche mira al baterista y el pedal queda de su lado.
    caja(0, 0.19, 0.04, 0.16, 0.08, 0.27, chasis), cilindro([0, 0.248, 0.23], 0.063, 0.062, 0.018, goma, true),
    caja(-0.38, 0.25, 0.63, 0.19, 0.20, 0.087, negro), caja(-0.38, 0.26, 0.718, 0.116, 0.080, 0.009, "#49b9dd", 0.25),
  ];
  if (trono) piezas.push(cilindro([0, 0.42, 0.35], 0.11, 0.10, 0.05, goma), barra([0, 0.42, 0.04], [0, 0.42, 0.35], 0.025));
  const pads = [[-0.23, 0.10, 0.54], [-0.17, -0.12, 0.65], [0.09, -0.14, 0.66], [0.29, 0.14, 0.57]];
  if (malla && !td17) pads.push([0.25, -0.14, 0.63]);
  for (const [i, [x, y, z]] of pads.entries()) {
    const radio = td17 && i === 0 ? 0.122 : malla ? 0.101 : 0.082;
    const anclaje: Vector = y < 0 ? [x, -0.13, 0.59] : [Math.sign(x) * 0.43, y, 0.59];
    piezas.push(caja(anclaje[0], anclaje[1], 0.568, 0.045, 0.047, 0.044, negro),
      barra(anclaje, [x, y, z - 0.025], 0.018, soporte), barra([x, y, z - 0.025], [x, y, z], 0.023, chasis));
    piezas.push(cilindro([x, y, z], radio, radio * 1.15, malla ? 0.068 : 0.043, negro));
    piezas.push(superficieDeGolpe(cilindro([x, y, z + (malla ? 0.069 : 0.044)], radio * 0.82, radio * 0.94, 0.005, malla ? "#c0c7cc" : "#454c58")));
    if (td17) for (let k = 0; k < 6; k++) {
      const angulo = k * Math.PI / 3;
      piezas.push(caja(x + radio * 0.91 * Math.cos(angulo), y + radio * 1.04 * Math.sin(angulo), z + 0.018,
        0.012, 0.015, 0.052, metal));
    }
  }
  const platos = [[-0.37, -0.21, 0.8], [0.36, -0.23, 0.91], [-0.32, 0.16, 0.73]];
  if (malla) platos.push([0.34, 0.22, 0.87]);
  for (const [i, [x, y, z]] of platos.entries()) {
    const hiHat = td17 && i === 2;
    const anclaje: Vector = [Math.sign(x) * 0.43, y < 0 ? -0.13 : y, 0.59];
    if (hiHat) {
      piezas.push(barra([x, y, 0.024], [x, y, z + 0.04], 0.015, soporte),
        caja(x, y + 0.054, 0.004, 0.045, 0.115, 0.022, negro));
      for (const [dx, dy] of [[-0.072, -0.06], [0.072, -0.06], [0, 0.09]])
        piezas.push(visibleEnPlanta(barra([x, y, 0.10], [x + dx, y + dy, 0.01], 0.012), "soporte"));
    } else {
      piezas.push(barra(anclaje, [anclaje[0], anclaje[1], z - 0.068], 0.017, soporte),
        barra([anclaje[0], anclaje[1], z - 0.068], [x, y, z + 0.028], 0.014, soporte));
    }
    const radio = td17 && i === 3 ? 0.15 : hiHat ? 0.11 : 0.133;
    // Las baquetas van a los pads y al hi-hat (el tercer plato), no a los platos altos.
    const plato = cilindro([x, y, z], radio, radio * 1.1, 0.018, "#323c49", false, 0.91);
    piezas.push(i === 2 ? superficieDeGolpe(plato) : plato);
    piezas.push(cilindro([x, y, z + 0.02], 0.042, 0.048, 0.019, goma, false, 0.68));
  }
  for (const x of [-0.43, 0.43]) for (const y of [-0.13, 0.29])
    piezas.push(visibleEnPlanta(caja(x, y, 0, 0.062, 0.082, 0.034, negro), "soporte"));
  piezas.push(barra([-0.43, 0.25, 0.59], [-0.38, 0.25, 0.636], 0.026, chasis),
    caja(0, 0.33, 0.005, 0.061, 0.16, 0.032, metal), barra([0, 0.30, 0.038], [0, 0.262, 0.228], 0.012),
    cilindro([0, 0.275, 0.23], 0.022, 0.023, 0.027, "#bcae99", true));
  if (trono) for (const [dx, dy] of [[-0.09, -0.045], [0.09, -0.045], [0, 0.073]])
    piezas.push(visibleEnPlanta(barra([0, 0.42, 0.12], [dx, 0.42 + dy, 0.012], 0.017), "soporte"));
  return piezas;
}

function multipad(): Pieza[] {
  const piezas = [caja(0, 0, 0.87, 0.97, 0.91, 0.10, chasis), caja(0, 0.32, 0.975, 0.41, 0.14, 0.012, "#82b9dd", 0.14),
    barra([0, 0, 0.056], [0, 0, 0.87], 0.048), ...tripode()];
  for (const x of [-0.29, 0, 0.29]) for (const y of [-0.30, -0.095, 0.11]) {
    piezas.push(caja(x, y, 0.971, 0.261, 0.178, 0.028, y < 0 ? negro : "#414a59"));
  }
  return piezas;
}

/** Gira 180° las piezas del brazo y la cápsula de un micrófono de voz, sin tocar las patas. */
function haciaElCantante(piezas: Pieza[]): Pieza[] {
  return piezas.map(pieza => ({ ...pieza, vertices: pieza.vertices.map(punto => giroZ(punto, 180)) }));
}

function tripode(): Pieza[] {
  return [[-0.44, -0.25, 0.025], [0.44, -0.25, 0.025], [0, 0.44, 0.025]].map(pie => barra([0, 0, 0.08], pie as Vector, 0.036, chasis));
}

function tripodeMedido(ancho: number, fondo: number, altura: number): Pieza[] {
  const pies: Vector[] = [[-ancho * 0.42, -fondo * 0.34, 0.025], [ancho * 0.42, -fondo * 0.34, 0.025], [0, fondo * 0.44, 0.025]];
  return [barra([0, 0, 0.035], [0, 0, altura], 0.023), ...pies.flatMap(pie => [
    visibleEnPlanta(barra([0, 0, 0.10], pie, 0.018), "soporte"),
    visibleEnPlanta(caja(pie[0], pie[1], 0, 0.038, 0.038, 0.023, negro), "soporte"),
  ])];
}

function microfono(tipo: Elemento["tipo"], modelo?: string): Pieza[] {
  if (tipo === "voz") {
    // Se modela hacia el frente y se gira 180°: con giro 0 la cápsula mira al cantante, detrás del pie.
    const [cx, cy, z] = capsulaDeVoz;
    const x = -cx;
    const brazo = [barra([0, 0, 0.70], [x, -0.29, z], 0.034), cilindro([x, -0.23, z], 0.018, 0.012, 0.16, negro, true, 1.65)];
    const capsula = modelo === "Shure SM58" ? [cilindro([x, -0.39, z], 0.030, 0.013, 0.020, metal, true, 1.55),
      cilindro([x, -0.41, z], 0.047, 0.020, 0.025, "#a6a9a8", true),
      cilindro([x, -cy, z], 0.047, 0.020, 0.022, metal, true, 0.52)]
      : [cilindro([x, -0.39, z], 0.032, 0.014, 0.032, "#35383e", true, 1.40),
        cilindro([x, -0.422, z], 0.045, 0.020, 0.047, "#35383e", true, 0.82)];
    return [...tripode(), barra([0, 0, 0.04], [0, 0, 0.70], 0.040), ...haciaElCantante([...brazo, ...capsula])];
  }
  if (tipo === "micInalambrico") return [cilindro([0, 0, 0], 0.24, 0.24, 0.76, negro, false, 1.3),
    cilindro([0, 0, 0.71], 0.36, 0.36, 0.067, "#3fb4cb"), cilindro([0, 0, 0.777], 0.45, 0.45, 0.16, metal),
    cilindro([0, 0, 0.937], 0.45, 0.45, 0.063, "#a1aab7", false, 0.68)];
  if (modelo === "Shure BETA 98H/C") return [caja(0, 0.12, 0, 0.62, 0.36, 0.14, negro),
    barra([0, 0.19, 0.09], [0, 0.30, 0.54], 0.038, chasis), barra([0, 0.30, 0.54], [0, 0.08, 0.86], 0.038, chasis),
    barra([0, 0.08, 0.86], [0, -0.23, 0.92], 0.038, chasis), barra([0, -0.23, 0.92], [0, -0.40, 0.84], 0.085, negro)];
  if (tipo === "micPinza") return [caja(0, 0.15, 0, 0.76, 0.5, 0.12, negro), caja(0, 0.25, 0.12, 0.46, 0.18, 0.18, chasis),
    barra([0, 0.25, 0.22], [0, 0.13, 0.55], 0.098), barra([0, 0.13, 0.55], [0, -0.13, 0.77], 0.085),
    barra([0, -0.13, 0.77], [0, -0.46, 0.86], 0.18, "#9aa6b0")];
  const aereo = tipo === "micAereo";
  const brazo: Vector = aereo ? [0.18, -0.37, 0.96] : [0.10, -0.30, 0.90];
  const soporte = [...tripode(), barra([0, 0, 0.05], [0, 0, aereo ? 0.87 : 0.69], 0.037),
    barra([0, 0.17, aereo ? 0.82 : 0.60], brazo, 0.029)];
  const x = brazo[0];
  if (modelo === "AKG D112 MkII") return [...soporte, barra(brazo, [x, -0.34, 0.91], 0.056, negro),
    cilindro([x, -0.33, 0.91], 0.11, 0.135, 0.08, chasis, true),
    cilindro([x, -0.41, 0.91], 0.11, 0.135, 0.012, "#6a946c", true),
    cilindro([x, -0.422, 0.91], 0.11, 0.135, 0.065, metal, true, 0.65)];
  if (modelo === "Sennheiser e 609 silver") return [...soporte,
    barra(brazo, [x, -0.33, 0.84], 0.035, negro), caja(x, -0.33, 0.70, 0.095, 0.043, 0.15, negro),
    caja(x, -0.354, 0.71, 0.086, 0.008, 0.13, metal)];
  if (modelo === "Shure BETA 52A") return [...soporte,
    barra(brazo, [x, -0.35, 0.93], 0.065, negro),
    cilindro([x, -0.34, 0.93], 0.112, 0.136, 0.14, "#596575", true),
    cilindro([x, -0.47, 0.93], 0.12, 0.14, 0.015, "#6196af", true)];
  if (modelo === "Shure SM81") return [...soporte, barra(brazo, [x, -0.49, 0.79], 0.031, metal),
    barra([x, -0.485, 0.798], [x, -0.503, 0.772], 0.034, "#738088")];
  if (modelo === "Shure SM57") return [...soporte, barra(brazo, [x, -0.45, 0.92], 0.047, chasis),
    barra([x, -0.448, 0.92], [x, -0.50, 0.928], 0.057, negro)];
  return [...soporte,
    barra(brazo, [brazo[0], -0.47, aereo ? 0.84 : 0.92], 0.061, negro),
    barra([brazo[0], -0.467, aereo ? 0.843 : 0.915], [brazo[0], -0.497, aereo ? 0.818 : 0.93], 0.073, "#b8d7df")];
}

function luminaria(tipo: Elemento["tipo"]): Pieza[] {
  const cubierta = "#252e41";
  const lente = "#8bdafa";
  if (tipo === "blinder" || tipo === "barraLed") {
    const piezas = [caja(0, 0, 0, 1, 1, 1, cubierta), caja(0, -0.492, 0.07, 0.96, 0.03, 0.86, negro)];
    const blinder = tipo === "blinder";
    const posiciones = blinder ? [-0.24, 0.24] : [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4];
    for (const x of posiciones) for (const z of blinder ? [0.29, 0.72] : [0.51]) {
      piezas.push(cilindro([x, -0.511, z], blinder ? 0.18 : 0.062, 0.175, 0.04, blinder ? "#f4c680" : lente, true, 0.98, 0.38));
    }
    return piezas;
  }
  const par = tipo === "parLed";
  const wash = tipo === "wash";
  const piezas = [caja(0, 0.10, 0, 0.87, 0.70, par ? 0.10 : 0.22, negro),
    ...[-0.38, 0.38].map(x => barra([x, 0.16, 0.13], [x, 0.14, 0.72], 0.09, cubierta)),
    cilindro([0, 0.34, 0.61], 0.38, 0.32, 0.81, cubierta, true, wash || par ? 1.045 : 0.91),
    cilindro([0, -0.469, 0.61], wash || par ? 0.38 : 0.30, 0.257, 0.035, negro, true),
  ];
  if (wash || par) {
    piezas.push(cilindro([0, -0.506, 0.61], 0.080, 0.059, 0.027, lente, true, 0.96, 0.36));
    for (let i = 0; i < 6; i++) {
      const angulo = i * Math.PI / 3;
      piezas.push(cilindro([0.211 * Math.cos(angulo), -0.506, 0.61 + 0.152 * Math.sin(angulo)], 0.072, 0.053, 0.027,
        wash ? "#b49afa" : "#7bd6ea", true, 0.95, 0.33));
    }
  } else piezas.push(cilindro([0, -0.506, 0.61], 0.225, 0.183, 0.032, lente, true, 0.95, 0.54));
  return piezas;
}

function acordeonCorona(): Pieza[] {
  const piezas = [dividirFrente(caja(-0.354, 0, 0.035, 0.28, 0.88, 0.91, "#9c403e"), 12),
    dividirFrente(caja(0.356, 0, 0.035, 0.265, 0.88, 0.91, "#9c403e"), 12)];
  // Secciones transversales alternas forman las caras inclinadas de cada pliegue.
  const fuelle: Pieza = { vertices: [], caras: [], color: "#65433c" };
  const pliegues = 12;
  for (let i = 0; i <= 2 * pliegues; i++) {
    const x = -0.226 + i * 0.456 / (2 * pliegues);
    const exterior = i % 2 === 1;
    const f = exterior ? 0.408 : 0.34, h = exterior ? 0.433 : 0.37;
    fuelle.vertices.push([x, -f, 0.49 - h], [x, f, 0.49 - h], [x, f, 0.49 + h], [x, -f, 0.49 + h]);
    if (i === 0) continue;
    for (let j = 0; j < 4; j++) {
      const a = (i - 1) * 4 + j, b = (i - 1) * 4 + (j + 1) % 4;
      fuelle.caras.push([a, b, b + 4, a + 4]);
    }
    if (exterior) piezas.push(caja(x, -f, 0.49 - h, 0.007, 0.012, 2 * h, "#d6b18e"));
  }
  piezas.push(fuelle, dividirFrente(caja(-0.405, -0.459, 0.083, 0.164, 0.044, 0.80, "#492f30"), 12),
    dividirFrente(caja(-0.275, -0.448, 0.095, 0.079, 0.033, 0.77, "#d0bca1"), 12));
  for (let i = 0; i < 10; i++)
    piezas.push(caja(-0.275, -0.469, 0.13 + 0.072 * i, 0.061, 0.008, 0.025, "#554445"));
  for (const [fila, cantidad] of [10, 11, 10].entries()) for (let i = 0; i < cantidad; i++) {
    piezas.push(cilindro([-0.456 + fila * 0.052, -0.482, 0.128 + (fila === 1 ? 0 : 0.035) + i * 0.069],
      0.018, 0.023, 0.018, "#f1e6d0", true));
  }
  for (const x of [0.33, 0.40]) for (let i = 0; i < 6; i++)
    piezas.push(cilindro([x, -0.441, 0.23 + i * 0.102], 0.02, 0.024, 0.03, "#e9d9bd", true));
  for (const x of [-0.39, 0.38]) for (const y of [-0.29, 0.28])
    piezas.push(caja(x, y, 0, 0.081, 0.12, 0.036, negro));
  return piezas;
}

function instrumentoRegional(tipo: Elemento["tipo"]): Pieza[] {
  if (tipo === "acordeon") {
    const piezas = [caja(0, 0, 0.06, 0.57, 0.78, 0.82, "#313143"), caja(-0.38, 0, 0.025, 0.24, 0.94, 0.94, "#b74b42"),
      caja(0.38, 0, 0.025, 0.24, 0.94, 0.94, "#b74b42")];
    for (let i = 0; i < 10; i++) {
      piezas.push(caja(-0.255 + 0.056 * i, 0, 0.084, 0.015, 0.84, 0.82, "#716b78"));
      piezas.push(caja(0.388, -0.485, 0.09 + i * 0.079, 0.12, 0.028, 0.029, "#f4e7c5"));
    }
    for (const x of [-0.425, -0.374, -0.329]) for (const z of [0.20, 0.34, 0.48, 0.62, 0.76]) {
      piezas.push(cilindro([x, -0.472, z], 0.013, 0.024, 0.027, "#e9dbc6", true));
    }
    return piezas;
  }
  if (tipo === "guacharaca") {
    const piezas = [cilindro([0, 0.03, 0.04], 0.36, 0.33, 0.91, "#b77d41")];
    for (let i = 0; i < 16; i++) piezas.push(cilindro([0, 0.03, 0.07 + i * 0.052], 0.37, 0.34, 0.012, i % 2 ? "#6e4827" : "#d0a468"));
    piezas.push(barra([0.30, -0.39, 0.35], [0.21, -0.27, 0.79], 0.075, metal));
    return piezas;
  }
  if (tipo === "cajaVallenata") return [cilindro([0, 0, 0.03], 0.36, 0.36, 0.9, "#864d38", false, 1.23),
    cilindro([0, 0, 0.915], 0.495, 0.495, 0.061, metal), cilindro([0, 0, 0.977], 0.45, 0.45, 0.021, "#deccb0")];
  const piezas = [...tripode(), barra([0, 0, 0.05], [0, 0, 0.73], 0.043), barra([-0.28, 0, 0.66], [0.27, 0, 0.66], 0.043)];
  for (const [x, r] of [[-0.24, 0.213], [0.23, 0.227]]) {
    piezas.push(cilindro([x, 0.05, 0.57], r, r * 1.68, 0.14, dorado), cilindro([x, 0.05, 0.712], r * 1.02, r * 1.72, 0.022, metal),
      cilindro([x, 0.05, 0.735], r * 0.91, r * 1.55, 0.008, "#ddd4bf"));
  }
  piezas.push(barra([0, 0.16, 0.70], [0, 0.16, 0.88], 0.035), caja(0, 0.16, 0.88, 0.19, 0.29, 0.108, chasis));
  return piezas;
}

function viento(trombon: boolean, conSoporte = true): Pieza[] {
  const tubo = trombon ? 0.105 : 0.11;
  const piezas = [barra([-0.15, 0.45, 0.60], [-0.15, -0.32, 0.60], tubo, dorado), barra([-0.15, 0.45, 0.60], [0.20, 0.45, 0.57], tubo, dorado),
    barra([0.20, 0.45, 0.57], [0.20, -0.32, 0.57], tubo, "#d8b26e"),
    cilindro([0.20, -0.20, 0.57], 0.088, 0.081, 0.26, dorado, true, 2.95),
    cilindro([0.20, -0.461, 0.57], 0.266, 0.25, 0.015, "#e5c077", true),
    cilindro([0.20, -0.477, 0.57], 0.21, 0.194, 0.01, "#6e4c2a", true),
    cilindro([-0.15, 0.35, 0.6], 0.093, 0.079, 0.07, metal, true)];
  if (trombon) {
    for (const x of [-0.29, -0.12]) piezas.push(barra([x, 0.23, 0.24], [x, -0.47, 0.24], tubo, "#d4ac62"));
    piezas.push(barra([-0.29, -0.47, 0.24], [-0.12, -0.47, 0.24], tubo, dorado));
    return piezas;
  }
  for (const y of [-0.05, 0.10, 0.25]) piezas.push(cilindro([0, y, 0.34], 0.089, 0.052, 0.39, dorado),
    cilindro([0, y, 0.731], 0.127, 0.065, 0.045, metal));

  if (!conSoporte) return piezas;
  // Campana hacia abajo, encajada sobre el cono del soporte.
  const trompeta = piezas.map(pieza => ({ ...pieza,
    vertices: pieza.vertices.map(([x, y, z]): Vector => [(x - 0.20) * 0.84, (0.57 - z) * 0.94, 0.12 + (y + 0.487) * 0.885]),
  }));
  return [...tripode().map(pieza => visibleEnPlanta(pieza, "soporte")), cilindro([0, 0, 0.025], 0.16, 0.15, 0.06, chasis),
    cilindro([0, 0, 0.086], 0.217, 0.224, 0.035, negro),
    cilindro([0, 0, 0.119], 0.16, 0.17, 0.15, negro, false, 0.39),
    ...trompeta.map(pieza => visibleEnPlanta(pieza))];
}

function congas(tres: boolean): Pieza[] {
  const orden = tres ? [[-0.26, 0.17], [0.26, 0.17], [0, -0.23]] : [[-0.24, 0], [0.24, 0]];
  const radio = tres ? 0.17 : 0.185;
  const profundidad = tres ? 0.216 : 0.41;
  return orden.flatMap(([x, y], i) => {
    const h = [0.82, 0.97, 0.90][i];
    return [cilindro([x, y, 0], radio * 0.8, profundidad * 0.64, 0.035, chasis),
      cilindro([x, y, 0.035], radio, profundidad * 0.77, h - 0.035, "#875231", false, 1.19),
      cilindro([x, y, h], radio * 1.22, profundidad, 0.022, metal), cilindro([x, y, h + 0.023], radio * 1.06, profundidad * 0.91, 0.006, "#d9c4a2")];
  });
}

function congasLP({ ancho, fondo, alto, alturaSoporte = 0.20 }: Elemento): Pieza[] {
  const [sx, sy] = [ancho / 0.82, fondo / 0.60];
  const unión = alturaSoporte + alto * 0.60;
  const piezas = tripodeMedido(ancho * 0.89, fondo, unión);
  for (const [i, diametro] of [11.75, 12.5].entries()) {
    const x = (i === 0 ? -0.205 : 0.205) * sx, y = -0.054 * sy;
    const r = diametro * 0.0254 / 2;
    const base = alturaSoporte;
    const aro = base + alto * 0.976;
    piezas.push(
      barra([0, 0, unión - 0.11], [x, y + r * sy * 0.76, unión], 0.027),
      caja(x, y + r * sy * 0.78, unión - 0.023, 0.052, 0.033, 0.058, metal),
      cilindro([x, y, base], r * sx * 0.6, r * sy * 0.6, alto * 0.58, "#9c5630", false, 1.82),
      cilindro([x, y, base + alto * 0.58], r * sx * 1.092, r * sy * 1.092, alto * 0.396, "#aa6437", false, 0.895),
      visibleEnPlanta(cilindro([x, y, aro], r * sx * 1.07, r * sy * 1.07, alto * 0.018, metal)),
      cilindro([x, y, aro + alto * 0.018], r * sx * 0.96, r * sy * 0.96, alto * 0.006, "#dbc39c"),
    );
    for (let lug = 0; lug < 6; lug++) {
      const angulo = lug * Math.PI / 3;
      const dx = Math.cos(angulo) * r * sx, dy = Math.sin(angulo) * r * sy;
      piezas.push(barra([x + dx * 1.035, y + dy * 1.035, aro], [x + dx * 1.09, y + dy * 1.09, aro - alto * 0.18], 0.009));
    }
  }
  return piezas;
}

function tecladoMontage({ ancho, fondo, alto, alturaSoporte = 0.84 }: Elemento): Pieza[] {
  const y = fondo * 0.02;
  const cuerpo = fondo * 0.46 / 0.56;
  const z = alturaSoporte;
  const piezas = [visibleEnPlanta(caja(0, y, z, ancho, cuerpo, alto * 0.86, "#171d28"))];
  for (const x of [-ancho * 0.31, ancho * 0.31]) {
    piezas.push(visibleEnPlanta(caja(x, 0, 0, 0.040, fondo, 0.034, chasis), "soporte"),
      caja(x, 0, z - 0.028, 0.036, cuerpo * 0.94, 0.028, chasis));
  }
  for (const ejeY of [fondo * 0.11, fondo * 0.23]) for (const lado of [-1, 1]) {
    piezas.push(barra([lado * ancho * 0.31, ejeY, 0.034], [-lado * ancho * 0.31, ejeY, z - 0.022], 0.026, metal));
  }
  piezas.push(visibleEnPlanta(caja(ancho * 0.12, -fondo * 0.30, 0, 0.074, fondo * 0.36, 0.038, chasis), "soporte"),
    caja(ancho * 0.12, -fondo * 0.34, 0.034, 0.044, fondo * 0.21, 0.011, metal),
    caja(ancho * 0.065, y + cuerpo * 0.24, z + alto * 0.86, ancho * 0.15, cuerpo * 0.29, alto * 0.052, "#5b879b"));
  const paso = ancho * 0.87 / 52;
  for (let tecla = 0; tecla < 52; tecla++) {
    const x = (tecla - 25.5) * paso;
    piezas.push(caja(x, y - cuerpo * 0.225, z + alto * 0.84, paso * 0.95, cuerpo * 0.52, alto * 0.075, "#eae7dc"));
    if (tecla < 51 && ![1, 4].includes(tecla % 7)) {
      piezas.push(caja(x + paso * 0.5, y - cuerpo * 0.108, z + alto * 0.915, paso * 0.60, cuerpo * 0.286, alto * 0.085, negro));
    }
  }
  for (let i = 0; i < 8; i++) piezas.push(caja(ancho * (-0.37 + i * 0.028), y + cuerpo * 0.21, z + alto * 0.86, 0.008, cuerpo * 0.09, alto * 0.058, metal));
  return piezas;
}

function bomboMedido(x: number, y: number, z: number, diametro: number, fondo: number, color: string): Pieza[] {
  const r = diametro / 2;
  const eje: Vector = [x, y + fondo / 2, z + r];
  const frente: Vector = [x, y - fondo / 2 + 0.012, z + r];
  const piezas = [visibleEnPlanta(cilindro(eje, r, r, fondo, color, true)),
    cilindro(eje, r, r, 0.014, metal, true), cilindro(frente, r, r, 0.013, metal, true),
    cilindro([frente[0], frente[1] - 0.013, frente[2]], r * 0.92, r * 0.92, 0.003, "#282935", true),
    cilindro([frente[0] + r * 0.45, frente[1] - 0.016, frente[2] - r * 0.35], r * 0.16, r * 0.16, 0.002, negro, true)];
  for (const lado of [-1, 1]) piezas.push(visibleEnPlanta(barra([x + lado * r * 0.72, y - fondo * 0.20, z + r * 0.38],
    [x + lado * r * 0.96, y - fondo * 0.30, 0.022], 0.019), "soporte"));
  return piezas;
}

function tamborMedido(x: number, y: number, z: number, diametro: number, alto: number, color: string): Pieza[] {
  const r = diametro / 2;
  const aro = Math.min(0.012, alto * 0.14), parche = 0.002;
  const piezas = [cilindro([x, y, z], r * 0.985, r * 0.985, alto, color),
    cilindro([x, y, z], r, r, aro, metal), visibleEnPlanta(cilindro([x, y, z + alto - aro], r, r, aro, metal)),
    superficieDeGolpe(cilindro([x, y, z + alto - parche], r * 0.925, r * 0.925, parche, "#ebdcca"))];
  for (let lug = 0; lug < 8; lug++) {
    const a = lug * Math.PI / 4;
    piezas.push(barra([x + r * Math.cos(a), y + r * Math.sin(a), z + alto * 0.24],
      [x + r * Math.cos(a), y + r * Math.sin(a), z + alto * 0.76], 0.009));
  }
  return piezas;
}

function patasTom(x: number, y: number, radio: number, soporte: number): Pieza[] {
  return [-2.6, -0.55, 1.57].map(a => {
    const dx = Math.cos(a) * radio, dy = Math.sin(a) * radio;
    return visibleEnPlanta(barra([x + dx * 1.11, y + dy * 1.11, 0.019], [x + dx * 0.94, y + dy * 0.94, soporte + 0.085], 0.017), "soporte");
  });
}

function kitMedido(modelo: keyof typeof cascosBateria, elemento: Elemento): Pieza[] {
  const [[bombo, fondo], [tom1, h1], [tom2, h2], [floor, hf], [redoblante, hr]] = cascosBateria[modelo];
  const acabado = modelo === "yamaha" ? "#604134" : "#273b51";
  const piezas = [
    ...bomboMedido(0.055, -0.13, 0.015, bombo, fondo, acabado),
    ...tamborMedido(-0.115, -0.165, 0.63, tom1, h1, acabado), ...tamborMedido(0.205, -0.16, 0.64, tom2, h2, acabado),
    ...tamborMedido(0.43, 0.28, 0.24, floor, hf, acabado), ...patasTom(0.43, 0.28, floor / 2, 0.24),
    ...tamborMedido(-0.42, 0.245, 0.58, redoblante, hr, acabado),
    ...tripodeMedido(0.40, 0.43, 0.58).map(pieza => ({ ...pieza, vertices: pieza.vertices.map(p => sumar(p, [-0.42, 0.245, 0])) })),
    barra([0.055, -0.13, 0.557], [-0.115, -0.165, 0.65], 0.027), barra([0.055, -0.13, 0.557], [0.205, -0.16, 0.65], 0.027),
  ];
  return piezas.map(pieza => ({ ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [x * elemento.ancho / 1.30, y * elemento.fondo / 1.16, z * elemento.alto / (0.64 + h2)]) }));
}

function platilloMedido(elemento: Elemento, diametro: number): Pieza[] {
  const { ancho, fondo, alturaSoporte: h = 1.25, alto } = elemento;
  const hiHat = elemento.tipo === "hiHat";
  const envolvente = Math.max(0.46, diametro);
  const [rx, ry] = [diametro * ancho / envolvente / 2, diametro * fondo / (envolvente + (hiHat ? 0 : 0.15)) / 2];
  const y = hiHat ? 0 : -fondo * 0.11;
  const piezas = tripodeMedido(ancho * 0.84, fondo * 0.86, hiHat ? h + alto : h * 0.86);
  if (hiHat) piezas.push(visibleEnPlanta(caja(0, -fondo * 0.29, 0, 0.085, fondo * 0.39, 0.038, chasis), "soporte"),
    cilindro([0, 0, h], rx, ry, 0.006, dorado));
  else piezas.push(visibleEnPlanta(barra([0, fondo * 0.08, h * 0.80], [0, y, h], 0.017), "soporte"),
    barra([0, -fondo * 0.02, h * 0.77], [0, -fondo * 0.02, h * 0.86], 0.038, chasis));
  piezas.push(visibleEnPlanta(cilindro([0, y, h + alto * 0.33], rx, ry, alto * 0.21, dorado, false, 0.96)),
    cilindro([0, y, h + alto * 0.54], rx * 0.24, ry * 0.24, alto * 0.46, "#dabb76", false, 0.63));
  return piezas;
}

function bongo(): Pieza[] {
  return [...tripode(), barra([0, 0, 0.045], [0, 0, 0.74], 0.048), caja(0, 0, 0.72, 0.36, 0.16, 0.075, chasis),
    ...[[-0.24, 0.218, 0.39], [0.24, 0.175, 0.32]].flatMap(([x, r, d]) => [
      cilindro([x, 0, 0.74], r * 0.84, d * 0.84, 0.22, "#925230", false, 1.17), cilindro([x, 0, 0.96], r, d, 0.025, metal),
      cilindro([x, 0, 0.986], r * 0.9, d * 0.9, 0.014, "#e2cc9d"),
    ])];
}

function campana(): Pieza[] {
  const cuerpo = caja(0, 0, 0, 1, 0.97, 0.85, "#535769");
  for (const v of cuerpo.vertices) if (v[1] > 0) v[0] *= 0.64;
  return [cuerpo, caja(0, -0.491, 0.108, 0.82, 0.022, 0.58, "#141820"), caja(0, 0.27, 0.85, 0.23, 0.27, 0.15, metal)];
}

function saxofon(enManos = false): Pieza[] {
  // En las manos, la culata y la campana giran alrededor del pie del tubo hacia el frente del músico.
  const alPabellon = ([x, y, z]: Vector): Vector => {
    if (!enManos) return [x, y, z];
    const [dx, dy] = giroZ([x + 0.13, y - 0.04, 0], giroDelPabellon);
    return [dx - 0.13, dy + 0.04, z];
  };
  const ruta: Vector[] = [[-0.25, 0, 0.89], [-0.17, 0.04, 0.82], [-0.13, 0.04, 0.27], ...([[-0.07, 0.07, 0.12],
    [0.09, -0.02, 0.09], [0.23, -0.16, 0.18], [0.24, -0.20, 0.34]] as Vector[]).map(alPabellon)];
  const piezas: Pieza[] = [];
  if (enManos) {
    // Tramos que comparten anillos: no quedan costuras y cada tramo tiene su propia envolvente convexa.
    const lados = 12;
    const anillos = ruta.map((centro,i) => {
      const eje = unidad(restar(ruta[Math.min(i + 1, ruta.length - 1)], ruta[Math.max(0, i - 1)]));
      const u = unidad(cruz([0,1,0], eje)), v = cruz(eje,u);
      const radio = .057 + i * .005;
      return Array.from({ length: lados }, (_, j) => {
        const a = 2 * Math.PI * j / lados;
        return sumar(centro, sumar(escalar(u, radio * Math.cos(a)), escalar(v, radio * Math.sin(a))));
      });
    });
    const caras = Array.from({ length: lados }, (_, j) => {
      const k = (j + 1) % lados;
      return [j, k, k + lados, j + lados];
    });
    for (let i = 1; i < anillos.length; i++) piezas.push({ vertices: [...anillos[i - 1], ...anillos[i]], caras, color: dorado });
  } else piezas.push(...ruta.slice(0, -1).map((p, i) => barra(p, ruta[i + 1], 0.13 + i * 0.006, dorado)));
  piezas.push(barra([-0.25, 0, 0.89], [-0.35, -0.11, 0.95], 0.095, negro),
    cilindro([0.24, -0.20, 0.29], 0.091, 0.093, 0.22, dorado, false, 2.55),
    cilindro([0.24, -0.20, 0.511], 0.24, 0.247, 0.02, "#e3b66a"),
    cilindro([0.24, -0.20, 0.533], 0.187, 0.192, 0.005, "#72502f"));
  if (enManos) {
    // El eje de la campana apunta hacia la derecha del músico y hacia el público.
    const angulo = Math.PI / 6;
    for (const pieza of piezas.slice(-3)) pieza.vertices = pieza.vertices.map(([x,y,z]): Vector => [
      .24 + (x-.24)*Math.cos(angulo) + (z-.29)*Math.sin(angulo), y,
      .29 - (x-.24)*Math.sin(angulo) + (z-.29)*Math.cos(angulo),
    ]).map(alPabellon);
  }
  for (const z of [0.36, 0.45, 0.54, 0.63, 0.72]) {
    const llave = cilindro([-0.128, -0.038, z], 0.056, 0.024, 0.04, metal, true);
    piezas.push(enManos ? { ...llave, vertices: llave.vertices.map(alFrenteDelTubo) } : llave);
  }
  return piezas;
}

function formas(elemento: Elemento): Pieza[] {
  switch (elemento.tipo) {
    case "pa": case "sub": case "monitor": return altavoz(elemento.tipo);
    case "bateria": return bateria();
    case "bateriaCompacta": case "bateriaMalla": return bateriaElectronica(elemento.tipo === "bateriaMalla", elemento.modeloComercial === "Roland TD-17KVX2");
    case "pad": return multipad();
    case "guitarra": case "bajo": return guitarra(elemento.tipo === "bajo");
    case "teclado": return teclado();
    case "voz": return elemento.modeloComercial ? microfono("voz", elemento.modeloComercial) : [barra([0, 0, 0.04], [0, 0, 0.70], 0.040),
      ...haciaElCantante([barra([0, 0, 0.70], [-0.06, -0.28, 0.94], 0.043), barra([-0.06, -0.29, 0.933], [-0.067, -0.46, 0.961], 0.102, "#a3c9d8")]),
      ...[[-0.44, -0.24, 0.025], [0.44, -0.24, 0.025], [0, 0.46, 0.025]].map(p => barra([0, 0, 0.065], p as Vector, 0.047, chasis))];
    case "percusion": case "congas": case "congasTres": return congas(elemento.tipo === "congasTres");
    case "bongo": return bongo();
    case "campana": return campana();
    case "acordeon": return elemento.modeloComercial === "HOHNER Corona III" ? acordeonCorona() : instrumentoRegional(elemento.tipo);
    case "cajaVallenata": case "timbales": case "guacharaca": return instrumentoRegional(elemento.tipo);
    case "trompeta": case "trombon": return viento(elemento.tipo === "trombon");
    case "saxofon": return saxofon();
    case "micInstrumento": case "micJirafaCorta": case "micAereo": case "micPinza": case "micInalambrico": return microfono(elemento.tipo, elemento.modeloComercial);
    case "parLed": case "beam": case "wash": case "blinder": case "barraLed": return luminaria(elemento.tipo);
    case "inEar": return [caja(0, 0, 0, 0.82, 0.76, 0.4, negro), caja(0, -0.385, 0.13, 0.49, 0.03, 0.14, "#578291"),
      caja(0, -0.402, 0.166, 0.32, 0.017, 0.058, "#75d2b1", 0.28),
      ...[-0.33, 0.33].map(x => barra([x, 0.25, 0.36], [x * 1.3, 0.32, 0.98], 0.037, chasis))];
    case "bombo": case "bomboAlto": {
      const alto = elemento.tipo === "bomboAlto";
      const z = alto ? 0.69 : 0.51, radio = alto ? 0.26 : 0.41;
      return [cilindro([0, 0.43, z], 0.46, radio, 0.85, "#813d37", true),
        cilindro([0, -0.425, z], 0.48, radio * 1.01, 0.04, metal, true),
        cilindro([0, -0.466, z], 0.422, radio * 0.91, 0.01, "#dbcab7", true),
        ...[-0.31, 0.31].map(x => barra([x, 0.18, z - radio * 0.66], [x * 1.24, 0.25, 0.035], 0.04))];
    }
    case "tom": case "tomPiso": case "redoblante": case "redoblanteAlto": case "timbalSolo": {
      const sobreMesa = elemento.tipo === "tom";
      const tomPiso = elemento.tipo === "tomPiso";
      const base = sobreMesa ? 0.04 : tomPiso ? 0.32 : 0.76;
      const cuerpo = elemento.tipo === "timbalSolo" ? dorado : elemento.tipo.startsWith("redoblante") ? metal : "#884736";
      return [cilindro([0, 0, base], 0.46, 0.46, 0.94 - base, cuerpo), cilindro([0, 0, 0.94], 0.49, 0.49, 0.043, metal),
        cilindro([0, 0, 0.984], 0.451, 0.451, 0.016, "#e2d1b7"),
        ...(sobreMesa ? [] : tomPiso ? [[-0.34, -0.27], [0.34, -0.27], [0, 0.40]].map(([x, y]) => barra([x, y, 0.045], [x, y, 0.60], 0.033))
          : [...tripode(), barra([0, 0, 0.06], [0, 0, base], 0.037)])];
    }
    case "platillo": case "hiHat": {
      const hiHat = elemento.tipo === "hiHat";
      return [...tripode(), barra([0, 0, 0.07], [0, 0, 0.97], 0.033),
        cilindro([0, 0, 0.92], 0.46, 0.46, 0.026, dorado, false, 0.94),
        cilindro([0, 0, hiHat ? 0.881 : 0.948], hiHat ? 0.447 : 0.15, hiHat ? 0.447 : 0.15, 0.028, "#d4b371", false, 0.85)];
    }
    case "cajon": return [caja(0, 0, 0, 1, 1, 1, "#8c5834"), caja(0, -0.499, 0.04, 0.94, 0.022, 0.91, "#bf986f"),
      cilindro([0, 0.501, 0.65], 0.17, 0.15, 0.009, negro, true)];
    case "tamborAlegre": return [cilindro([0, 0, 0.02], 0.28, 0.28, 0.89, "#9a5338", false, 1.55),
      cilindro([0, 0, 0.912], 0.48, 0.48, 0.067, "#8c7465"), cilindro([0, 0, 0.980], 0.433, 0.433, 0.02, "#ead2aa"),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = i * Math.PI / 4;
        const x = Math.cos(a), y = Math.sin(a);
        return [barra([x * 0.36, y * 0.36, 0.46], [x * 0.44, y * 0.44, 0.92], 0.025, "#d6bf8c"),
          barra([x * 0.34, y * 0.34, 0.43], [x * 0.42, y * 0.42, 0.62], 0.063, "#68432d")];
      }).flat()];
    case "toys": return [caja(-0.18, 0.04, 0.02, 0.43, 0.78, 0.47, dorado), cilindro([0.27, -0.04, 0.025], 0.16, 0.26, 0.87, "#b87e45")];
    case "cabezoteBajo": return [caja(0, 0, 0, 1, 1, 1, negro), caja(0, -0.50, 0.17, 0.91, 0.015, 0.62, metal),
      ...[-0.32, -0.20, -0.08, 0.04, 0.16, 0.28].map(x => cilindro([x, -0.513, 0.49], 0.034, 0.12, 0.019, negro, true))];
    case "gabineteBajo": case "ampliGuitarra": {
      const bajo = elemento.tipo === "gabineteBajo";
      const piezas = [caja(0, 0, 0, 1, 1, 1, negro), caja(0, -0.497, 0.06, 0.905, 0.016, 0.875, bajo ? chasis : "#947569")];
      for (const z of bajo ? [0.18, 0.39, 0.60, 0.81] : [0.45]) for (const x of [-0.22, 0.22]) {
        piezas.push(cilindro([x, -0.509, z], 0.18, bajo ? 0.086 : 0.23, 0.013, bajo ? "#16212c" : "#564842", true));
      }
      if (!bajo) piezas.push(caja(0, -0.475, 0.925, 0.90, 0.04, 0.054, metal));
      return piezas;
    }
    case "alfombra": return [caja(0, 0, 0, 1, 1, 0.25, "#1f2935"), caja(0, 0, 0.25, 0.97, 0.97, 0.21, "#334154")];
    case "basePlatillo": case "baseHiHat": case "baseRedoblante": case "sillaBateria": case "atril": case "mesaPercusion": case "baseCongas": {
      const piezas = [...tripode(), barra([0, 0, 0.06], [0, 0, 0.88], 0.046)];
      if (elemento.tipo === "sillaBateria") piezas.push(cilindro([0, 0, 0.86], 0.47, 0.47, 0.14, negro));
      if (elemento.tipo === "atril") piezas.push(caja(0, 0.11, 0.70, 0.96, 0.15, 0.30, negro), caja(0, 0.01, 0.69, 0.96, 0.28, 0.04, metal));
      if (elemento.tipo === "mesaPercusion") piezas.push(caja(0, 0, 0.86, 1, 1, 0.14, negro));
      if (elemento.tipo === "baseCongas") for (const x of [-0.23, 0.23]) piezas.push(barra([0, 0, 0.60], [x, -0.27, 0.97], 0.048));
      if (elemento.tipo === "baseRedoblante") for (const x of [-0.35, 0.35]) piezas.push(barra([0, 0, 0.84], [x, 0.13, 0.99], 0.05));
      if (elemento.tipo === "basePlatillo") piezas.push(barra([0, 0.22, 0.72], [0, -0.40, 0.99], 0.033));
      if (elemento.tipo === "baseHiHat") piezas.push(caja(0, -0.23, 0, 0.21, 0.42, 0.08, negro));
      return piezas;
    }
    case "pedalBombo": return [caja(0, 0, 0, 0.92, 0.92, 0.095, metal), caja(0, -0.06, 0.10, 0.51, 0.64, 0.08, negro),
      barra([0, 0.29, 0.14], [0, 0.20, 0.85], 0.073), caja(0, 0.16, 0.81, 0.29, 0.22, 0.16, "#c9c3b9")];
    case "pedalSustain": return [caja(0, 0, 0, 1, 1, 0.45, negro), caja(0, -0.13, 0.45, 0.58, 0.60, 0.38, metal)];
    case "baseTeclado": return [barra([-0.43, 0.31, 0.02], [0.39, 0.31, 0.98], 0.043), barra([0.43, 0.31, 0.02], [-0.39, 0.31, 0.98], 0.043),
      ...[-0.40, 0.40].flatMap(x => [barra([x, -0.46, 0.035], [x, 0.46, 0.035], 0.045), barra([x, -0.45, 0.97], [x, 0.45, 0.97], 0.045)])];
    case "baseGuitarra": return [...tripode(), barra([0, 0.10, 0.075], [0, 0.10, 0.95], 0.042), barra([-0.36, -0.22, 0.25], [0.36, -0.22, 0.25], 0.064)];
    case "soporteTom": return [barra([0, 0.32, 0.035], [0, 0.32, 0.69], 0.13), barra([0, 0.32, 0.69], [0.27, -0.35, 0.95], 0.12)];
    case "pataTom": return [barra([0, 0.37, 0.046], [0, 0, 0.24], 0.10), barra([0, 0, 0.24], [0, 0, 0.95], 0.10)];
    case "led": {
      const marco = caja(0, 0, 0, 1, 1, 1, "#252d38");
      marco.caras = marco.caras.filter(cara => cara !== carasCubo[2]);
      const panel: PanelAltavoz = { x: 0, z: .5, radioX: .5, radioZ: .5, y: -.5, color: "#252d38" };
      const piezas = [marco, ...superficieAltavoz(panel, [{ ...panel, radioX: .474, radioZ: .475 }]).slice(0, -1)];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
        const nivel = Math.sin(i * 0.39 + j * 0.67) ** 4;
        const color = "#" + [21 + 16 * nivel, 37 + 33 * nivel, 56 + 48 * nivel]
          .map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
        const modulo = { ...panel, x: (i - 5.5) * .079, z: (j + .5) * .19 + .025, radioX: .0395, radioZ: .095, color: "#17202b" };
        const [junta, pixeles] = superficieAltavoz(modulo, [{ ...modulo, radioX: .0386, radioZ: .093, y: -.5075, color }]);
        piezas.push(junta, { ...pixeles, brillo: .08 });
      }
      return piezas;
    }
    case "truss": return truss(elemento);
    case "luz": return [caja(0, 0, 0, 0.9, 0.9, 0.93, chasis), cilindro([0, -0.46, 0.51], 0.32, 0.30, 0.08, "#7acde8", true, 0.98, 0.52)];
    case "tarima": return [caja(0, 0, 0, 1, 1, 0.96, "#20293b"), caja(0, 0, 0.96, 1, 1, 0.04, "#566377")];
    case "caja": case "di": case "energia": {
      const acento = elemento.tipo === "energia" ? "#9ccb8f" : "#6aa2bb";
      return [caja(0, 0, 0, 1, 1, 0.95, chasis), caja(0, 0, 0.95, 0.78, 0.74, 0.05, acento),
        ...[-0.25, 0, 0.25].map(x => cilindro([x, -0.1, 1], 0.075, 0.11, 0.016, negro))];
    }
    default: return [caja(0, 0, 0, 1, 1, 1, "#516373"), caja(0, -0.501, 0.43, 0.45, 0.012, 0.19, "#9ecda0")];
  }
}

function saxofonEnParal(tenor: boolean): Pieza[] {
  const altura = tenor ? .78 : .65;
  const apoyo: Vector = [.032, -.006, .19 + altura * .09];
  return [
    ...saxofon().map(p => visibleEnPlanta({ ...p, vertices: p.vertices.map(([x,y,z]): Vector => [x*.35,y*.29,.19+z*altura]) })),
    barra([0,0,.024], apoyo, .022, chasis),
    ...[[-.17,-.11],[.17,-.11],[0,.18]].map(([x,y]) => visibleEnPlanta(barra([0,0,.075],[x,y,.014],.021,metal),"soporte")),
  ];
}

function modeloMedido(elemento: Elemento): Pieza[] | undefined {
  if (elemento.tipo === "saxofonista") return saxofonEnParal(elemento.saxo === "tenor");
  if (esDBR12(elemento)) return yamahaDBR12(elemento);
  const referencia = referenciaDeEquipo(elemento);
  const modelo = referencia?.modelo;
  if (modelo === "yamaha" || modelo === "dw") return kitMedido(modelo, elemento);
  if (modelo === "montage") return tecladoMontage(elemento);
  if (modelo === "lp290b") return congasLP(elemento);
  const { tipo, ancho, fondo, alto, alturaSoporte } = elemento;
  if (referencia?.casco && (tipo === "platillo" || tipo === "hiHat")) return platilloMedido(elemento, referencia.casco[0]);
  if (tipo === "bombo" && referencia?.casco) return bomboMedido(0, 0, 0, ancho, fondo, "#80483a").map(pieza => ({
    ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [x, y, z * alto / ancho]),
  }));
  if (tipo === "bomboAlto" && alturaSoporte !== undefined) return [
    ...bomboMedido(0, 0, alturaSoporte, ancho, fondo, "#80483a").filter(pieza => pieza.planta !== "soporte").map(pieza => ({
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [x, y, alturaSoporte + (z - alturaSoporte) * alto / ancho]),
    })),
    ...[-1, 1].flatMap(lado => {
      const x = lado * ancho * 0.34;
      return [visibleEnPlanta(caja(x, 0, 0, 0.044, fondo, 0.032, chasis), "soporte"),
        barra([x, -fondo * 0.32, 0.03], [0, fondo * 0.23, alturaSoporte], 0.027),
        barra([x, fondo * 0.32, 0.03], [0, -fondo * 0.23, alturaSoporte], 0.027)];
    }), caja(0, 0, alturaSoporte - 0.032, ancho * 0.55, fondo * 0.74, 0.032, chasis),
  ];
  if (tipo === "tom" && referencia?.casco) return tamborMedido(0, 0, 0, Math.min(ancho, fondo), alto, "#80483a");
  if (alturaSoporte !== undefined && (tipo === "tomPiso" || tipo === "redoblante" || tipo === "redoblanteAlto")) {
    const diametro = (referencia?.casco?.[0] ?? Math.min(ancho, fondo)) * Math.min(ancho, fondo) /
      (referencia?.casco ? Math.max(referencia.casco[0], 0.46) : Math.min(ancho, fondo));
    const soporte = tipo === "tomPiso" ? patasTom(0, 0, diametro / 2, alturaSoporte) : tripodeMedido(ancho, fondo, alturaSoporte);
    return [...soporte, ...tamborMedido(0, 0, alturaSoporte, diametro, alto, tipo === "tomPiso" ? "#80483a" : "#626d77")];
  }
  return undefined;
}

type Huella = { vertices: Vector[]; soporte: boolean };
type MontajeMusical = ReturnType<typeof montarMusico> | ReturnType<typeof figuraSaxofonista>;
type ModeloLocal = { clave: string; piezas: Pieza[]; musico?: MontajeMusical; huellas?: Huella[] };
const cache = new WeakMap<Elemento, ModeloLocal>();
const plantaDeHerrajes = new Set<Elemento["tipo"]>(["basePlatillo", "baseHiHat", "baseRedoblante", "baseTeclado", "baseCongas",
  "baseGuitarra", "pedalBombo", "pedalSustain", "mesaPercusion", "voz", "micAereo", "micInstrumento", "micJirafaCorta"]);

function modeloLocal(elemento: Elemento, mostrarMusicos = true): ModeloLocal {
  const { ancho, fondo, alto, alturaSoporte, referencia } = elemento;
  const visible = musicoVisible(elemento, mostrarMusicos);
  const clave = [ancho, fondo, alto, alturaSoporte, elemento.tipo, referencia, elemento.modeloComercial, elemento.saxo, JSON.stringify(elemento.musico), visible].join("|");
  let registro = cache.get(elemento);
  if (!registro || clave !== registro.clave) {
    const { tipo, musico } = elemento;
    if (tipo === "saxofonista" && visible) {
      const montaje = figuraSaxofonista(elemento, saxofon(true));
      registro = { clave, piezas: [...montaje.cuerpo, ...montaje.manos, ...montaje.correa, ...montaje.instrumento], musico: montaje };
      cache.set(elemento, registro);
      return registro;
    }
    if (tipo === "saxofon" && visible) {
      // El saxofón suelto toma la figura del saxofonista, con la estatura elegida.
      const base = medidasIniciales("saxofonista"), talla = (musico?.estatura ?? estaturaInicial) / estaturaInicial;
      const montaje = figuraSaxofonista({ ...elemento, ancho: base.ancho * talla, fondo: base.fondo * talla, alto: base.alto * talla }, saxofon(true));
      registro = { clave, piezas: [...montaje.cuerpo, ...montaje.manos, ...montaje.correa, ...montaje.instrumento], musico: montaje };
      cache.set(elemento, registro);
      return registro;
    }
    const medido = modeloMedido(elemento);
    let formasBase = () => formas(elemento);
    if (visible && (tipo === "guitarra" || tipo === "bajo")) formasBase = () => guitarra(tipo === "bajo", false);
    if (visible && tipo === "trompeta") formasBase = () => viento(false, false);
    if (musico && tipo === "bateria" && !medido) formasBase = () => bateria().filter((_, i) => i !== 4);
    if (musico && (tipo === "bateriaMalla" || tipo === "bateriaCompacta") && !medido)
      formasBase = () => bateriaElectronica(tipo === "bateriaMalla", elemento.modeloComercial === "Roland TD-17KVX2", false);
    let instrumento = medido ?? formasBase().map(pieza => tipo === "truss" ? pieza : {
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [x * ancho, y * fondo, z * alto]),
    });
    // Las teclas quedan del lado del intérprete, en el fondo local, con músico o sin él.
    if (tipo === "teclado") instrumento = instrumento.map(pieza => ({
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [-x, -y, z]),
    }));
    const montaje = tipo !== "saxofonista" && (visible || (musico && esBateria(tipo)))
      ? montarMusico(elemento, instrumento, Boolean(medido)) : undefined;
    const piezas = montaje ? [...montaje.instrumento, ...montaje.asiento,
      ...(visible ? [...montaje.cuerpo, ...montaje.manos, ...montaje.baquetas] : [])] : instrumento;
    registro = { clave, piezas, musico: visible ? montaje : undefined };
    cache.set(elemento, registro);
  }
  return registro;
}

function contornoSuperior(vertices: Vector[]): Vector[] {
  const puntos = vertices.map(([x, y]): Vector => [x, y, 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cadena = (orden: Vector[]) => {
    const borde: Vector[] = [];
    for (const p of orden) {
      while (borde.length >= 2 && cruz(restar(borde.at(-1)!, borde.at(-2)!), restar(p, borde.at(-1)!))[2] <= 0.00000001) borde.pop();
      borde.push(p);
    }
    return borde.slice(0, -1);
  };
  return [...cadena(puntos), ...cadena(puntos.reverse())];
}

export function montajeMusico(elemento: Elemento, mostrarMusicos = true) {
  return musicoVisible(elemento, mostrarMusicos) ? modeloLocal(elemento, mostrarMusicos).musico : undefined;
}

export function limitesMontaje(elemento: Elemento, giro = 0, mostrarMusicos = true) {
  const { piezas } = modeloLocal(elemento, mostrarMusicos);
  return limitesPiezas(giro === 0 ? piezas : piezas.map(p => ({ ...p, vertices: p.vertices.map(v => giroZ(v, giro)) })));
}

export function usaProyeccionMusico(e: Elemento, mostrarMusicos = true) {
  if (e.tipo === "saxofonista") return !musicoVisible(e, mostrarMusicos);
  return musicoVisible(e, mostrarMusicos) || Boolean(e.musico && (esBateria(e.tipo) || ["guitarra","bajo","trompeta"].includes(e.tipo)));
}

export function proyeccionesDelMontaje(elemento: Elemento, mostrarMusicos = true) {
  const { piezas, musico } = modeloLocal(elemento, mostrarMusicos);
  return piezas.map(p => ({
    puntos: contornoSuperior(p.vertices), color: p.color, z: limitesPiezas([p]).max[2],
    humano: musico?.cuerpo.includes(p) || musico?.manos.includes(p),
  })).filter(p => p.puntos.length >= 3).sort((a,b) => a.z - b.z);
}

export function huellasDeEquipo(elemento: Elemento, mostrarMusicos = true): Huella[] {
  const registro = modeloLocal(elemento, mostrarMusicos);
  registro.huellas ??= registro.piezas.filter(pieza => registro.musico || pieza.planta || plantaDeHerrajes.has(elemento.tipo)).map(pieza => ({
    vertices: contornoSuperior(pieza.vertices), soporte: pieza.planta === "soporte" || plantaDeHerrajes.has(elemento.tipo),
  })).filter(huella => huella.vertices.length > 2).sort((a, b) => Number(b.soporte) - Number(a.soporte));
  return registro.huellas;
}

export function equipo(elemento: Elemento, mostrarMusicos = true): Pieza[] {
  return modeloLocal(elemento, mostrarMusicos).piezas.map(pieza => ({
    ...pieza, vertices: pieza.vertices.map(punto => sumar(giroZ(punto, elemento.giro), [elemento.x, elemento.y, elemento.z])),
  }));
}
