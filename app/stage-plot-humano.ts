import { cruz, escalar, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { aparienciaCompleta, coloresCabello, tonosPiel, type Apariencia } from "./stage-plot-modelo.ts";

const zapatos = "#26292d";
type Colores = { piel: string; camisa: string; pantalon: string; cabello: string };
function colores(a?: Apariencia): Colores {
  const c = aparienciaCompleta(a);
  return { piel: tonosPiel[c.piel], camisa: c.camisa, pantalon: c.pantalon, cabello: coloresCabello[c.colorCabello] };
}
type Brazo = { mano: Vector; codo: Vector; muñeca?: Vector };
export interface PoseHumana {
  origen: [number, number];
  escala: Vector;
  sentado?: boolean;
  /** Metros (en la talla base) que baja la cadera bajo el cojín de 0,549 m, p. ej. al sentarse en un cajón. */
  bajada?: number;
  /** Metros que los pies avanzan hacia el frente cuando está sentado. */
  avancePies?: number;
  /** Altura de las rodillas sentado (talla base); por defecto 0,625 m. */
  alturaRodillas?: number;
  brazos: [Brazo, Brazo];
  apariencia?: Apariencia;
}

type Anillo = [x: number, y: number, z: number, radioX: number, radioY: number];
function pielDeAnillos(anillos: Vector[][], color: string): Pieza {
  const n = anillos[0].length, ultimo = (anillos.length - 1) * n;
  const base = Array.from({ length: n }, (_, j) => j);
  const caras = [base.slice().reverse(), base.map(j => ultimo + j)];
  for (let i = 0; i < anillos.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    caras.push([a, b, b + n, a + n]);
  }
  return { vertices: anillos.flat(), caras, color };
}

function volumen(perfil: Anillo[], color: string): Pieza {
  return pielDeAnillos(perfil.map(([x,y,z,rx,ry]) => Array.from({ length: 12 }, (_, i): Vector => {
    const a = i * Math.PI / 6;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a), z];
  })), color);
}

export function tramo(a: Vector, b: Vector, r1: number, r2: number, color: string): Pieza {
  const eje = unidad(restar(b, a));
  const u = unidad(cruz(eje, Math.abs(eje[2]) < .9 ? [0,0,1] : [0,1,0])), v = cruz(eje,u);
  const aro = (p: Vector, r: number) => Array.from({ length: 10 }, (_, j) => {
    const angulo = j * Math.PI / 5;
    return sumar(p, sumar(escalar(u, r * Math.cos(angulo)), escalar(v, r * Math.sin(angulo))));
  });
  return pielDeAnillos([aro(a,r1), aro(b,r2)], color);
}

export function segmentosDelBrazo(hombro: Vector, codo: Vector, muñeca: Vector, escala: number, c: Colores = colores()) {
  const manga = sumar(codo,escalar(restar(muñeca,codo),.72));
  return [tramo(hombro,codo,.074*escala,.055*escala,c.camisa), tramo(codo,manga,.055*escala,.041*escala,c.camisa),
    tramo(manga,muñeca,.037*escala,.019*escala,c.piel)];
}

/** Disco delgado (ala de sombrero, visera). */
const disco = (y: number, z: number, rx: number, ry: number, grosor: number, color: string) =>
  volumen([[0,y,z,rx,ry],[0,y,z+grosor,rx,ry]], color);

function cabezaYAccesorios(a: Required<Apariencia>, c: Colores): Pieza[] {
  const piezas: Pieza[] = [];
  if (a.cabello !== "sin cabello") piezas.push(volumen([[0,.015,1.656,.090,.098],[0,.013,1.698,.090,.097],
    [0,.013,1.733,.071,.076],[0,.011,1.75,.027,.033]], c.cabello));
  if (a.cabello === "largo") piezas.push(volumen([[0,.040,1.705,.089,.080],[0,.055,1.62,.094,.074],
    [0,.062,1.52,.090,.058],[0,.064,1.44,.074,.040]], c.cabello));
  if (a.cabello === "recogido") piezas.push(volumen([[0,.092,1.655,.026,.024],[0,.108,1.685,.043,.038],
    [0,.104,1.718,.028,.026]], c.cabello));
  const copa = (alto: number, color: string) => volumen([[0,.012,1.672,.097,.105],[0,.012,1.672 + alto*.75,.090,.097],
    [0,.012,1.672 + alto,.062,.068]], color);
  switch (a.gorro) {
    case "gorra":
      piezas.push(copa(.095, c.camisa), disco(-.118,1.690,.078,.070,.008,c.camisa));
      break;
    case "sombrero vueltiao":
      piezas.push(disco(.012,1.686,.215,.215,.010,"#dccca4"), copa(.125,"#dccca4"),
        volumen([[0,.012,1.698,.099,.106],[0,.012,1.722,.096,.103]], "#1d1b19"));
      break;
    case "sombrero de ala":
      piezas.push(disco(.012,1.688,.165,.170,.009,"#2b2a28"), copa(.120,"#2b2a28"),
        volumen([[0,.012,1.699,.098,.106],[0,.012,1.716,.095,.103]], "#5b4636"));
      break;
    case "boina":
      piezas.push(volumen([[0,.012,1.676,.098,.105],[0,.004,1.733,.114,.120],[0,.004,1.768,.056,.058]], "#2f3136"));
      break;
  }
  return piezas;
}

export function figuraHumana(pose: PoseHumana) {
  const apariencia = aparienciaCompleta(pose.apariencia), c = colores(pose.apariencia);
  const { piel, camisa, pantalon } = c;
  const bajada = pose.sentado ? pose.bajada ?? 0 : 0, avance = pose.sentado ? pose.avancePies ?? 0 : 0;
  const piezas: Pieza[] = [];
  for (const lado of [-1,1]) {
    const pie = lado * .137, paso = lado * .043;
    const basePie = piezas.length;
    piezas.push(volumen([[pie, paso, 0, .060,.121],[pie,paso-.006,.034,.067,.135],
      [pie,paso+.022,.080,.057,.096],[pie,paso+.040,.101,.045,.058]], zapatos));
    if (pose.sentado) {
      // El borde inferior del muslo descansa sobre el cojín a 0,549 m.
      const cadera: Vector = [lado*.092,.084,.648 - bajada], rodilla: Vector = [lado*.145,-.205,pose.alturaRodillas ?? .625];
      piezas[basePie].vertices = piezas[basePie].vertices.map(v => sumar(v,[0,-.20-avance,0]));
      piezas.push(tramo(cadera,rodilla,.095,.072,pantalon), tramo(rodilla,[pie,paso-.166-avance,.085],.068,.052,pantalon));
      continue;
    }
    piezas.push(volumen([[pie,paso+.034,.071,.053,.060],[pie,paso+.028,.22,.060,.070],
      [lado*.111,paso+.010,.50,.068,.080],[lado*.105,.066,.74,.081,.096],
      [lado*.081,.075,.93,.088,.107],[lado*.075,.080,1.00,.081,.090]], pantalon));
  }
  const inicioTorso = piezas.length;
  piezas.push(volumen([[0,.077,.87,.153,.102],[0,.071,.98,.166,.118],
    [0,.070,1.14,.154,.116],[0,.056,1.31,.184,.131],
    [0,.061,1.405,.214,.115],[0,.054,1.449,.187,.094],[0,.041,1.48,.080,.067]], camisa));
  piezas.push(volumen([[0,.041,1.44,.059,.061],[0,.026,1.535,.056,.062]], piel));
  piezas.push(volumen([[0,-.005,1.504,.043,.060],[0,-.014,1.534,.066,.077],
    [0,-.009,1.581,.084,.091],[0,-.002,1.642,.091,.100],
    [0,.010,1.700,.085,.091],[0,.014,1.733,.060,.066]], piel));
  piezas.push(...cabezaYAccesorios(apariencia, c));

  if (pose.sentado) {
    for (const p of piezas.slice(inicioTorso)) p.vertices = p.vertices.map(([x,y,z]) => [x,y,Math.max(.58,z-.39)-bajada]);
  }
  const [sx,sy,sz] = pose.escala;
  const transformar = ([x,y,z]: Vector): Vector => [x*sx + pose.origen[0], y*sy + pose.origen[1], z*sz];
  for (const pieza of piezas) pieza.vertices = pieza.vertices.map(transformar);
  const manos: Pieza[] = [];
  for (const [i,lado] of [1,-1].entries()) {
    const hombro = transformar([lado*.178,.054,pose.sentado ? 1.01 - bajada : 1.40]);
    const { mano, codo, muñeca = mano } = pose.brazos[i];
    piezas.push(...segmentosDelBrazo(hombro,codo,muñeca,sz,c));
    if (muñeca !== mano) manos.push(tramo(muñeca,mano,.017*sz,.019*sz,piel));
    manos.push(volumen([[mano[0],mano[1],mano[2]-.023*sz,.016*sz,.017*sz],
      [mano[0],mano[1],mano[2],.028*sz,.024*sz],[mano[0],mano[1],mano[2]+.025*sz,.017*sz,.016*sz]],piel));
  }
  return { cuerpo: piezas, manos, boca: transformar([0,-.098,pose.sentado ? 1.185 - bajada : 1.575]),
    coronilla: transformar([0,.011,pose.sentado ? 1.36 - bajada : 1.75]) };
}
