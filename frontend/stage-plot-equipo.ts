import { ajustarManos, microDeReferencia } from "./stage-plot-interpretacion.ts";
import { percusionMenor } from "./stage-plot-menor.ts";
import { cortinillaConBase, djembeConBase, MEDIDAS_CORTINILLA, MEDIDAS_DJEMBE } from "./stage-plot-percusion-mano.ts";
import { figuraDeOrquesta, instrumentoEnParal } from "./stage-plot-orquesta.ts";
import type { Juntas } from "./stage-plot-figura.ts";
import type { Cabeza } from "./stage-plot-cabeza.ts";
import { balancear, movimiento } from "./stage-plot-dinamica.ts";
import { pielDeAnillos, tramo } from "./stage-plot-humano.ts";
import { correaCuello, correasMusico, type Busto } from "./stage-plot-correas.ts";
import { metalDeViento, TUBOS_JUNTOS, saxofon3d, torno, vestirMicrofono } from "./stage-plot-metales.ts";
import type { DetallePanel } from "./stage-plot-paneles.ts";
import { guitarrasElectricas } from "./stage-plot-guitarras.ts";
import { acabadoReferencia } from "./stage-plot-acabados-comerciales.ts";
import { vestirGabinete } from "./stage-plot-gabinetes.ts";
import { acusticaDePie, comoGuitarra, aparienciaCompleta, esDeOrquesta, esBateria, estaturaInicial, medidasIniciales, musicoVisible, type Elemento } from "./stage-plot-modelo.ts";
import { capsulaDeVoz, limitesPiezas, montarMusico } from "./stage-plot-poses.ts";
import { alFrenteDelTubo, figuraSaxofonista, giroDelPabellon } from "./stage-plot-saxofonista.ts";
import { esDBR12, piesParal } from "./stage-plot-marcas.ts";
import { cruz, escalar, giroZ, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { cascosBateria, medidasKit, referenciaDeEquipo } from "./stage-plot-backline.ts";
import { zonaDeImagen } from "./stage-plot-modulos.ts";
import { piezasLineArray } from "./stage-plot-line-array-3d.ts";
import { piezasDeEstructura } from "./stage-plot-estructuras.ts";
import { piezasDeEfecto } from "./stage-plot-efectos.ts";
import { piezasDeVideo } from "./stage-plot-video.ts";

export interface Pieza {
  parteGuitarra?: "fondo" | "aros" | "tapa" | "varetaje";
  /** Pieza del cuerpo de respaldo: el visor realista la cambia por la persona modelada. */
  figura?: { juntas: import("./stage-plot-figura.ts").Juntas; instrumento: Pieza[]; correas?: (b: import("./stage-plot-correas.ts").Busto) => Pieza[] };
  detalleArreglo?: "marco" | "costado" | "puente";
  tejidoSombrero?: "ala" | "copa" | "cinta";
  piernaFlexionada?: boolean;
  cinturaSentada?: string;
  canaLabrada?: boolean;
  /** Pata de trípode: en 3D es un tubo redondo de 2,2 cm que toca el piso, sin importar la escala del equipo. */
  pata?: boolean;
  /** Cuero del zapato: mate, sin el brillo de un plástico. */
  cuero?: boolean;
  melena?: boolean;
  /** Sombrero o gafas: el visor realista los cambia por los que calzan la cabeza. */
  tocado?: boolean;
  anclajesCorrea?: [number,number];
  clavijero?:boolean;
  traccion?:import("./stage-plot-equilibrio.ts").Traccion;
  fuelle?:boolean;
  correaMusico?: "banda" | "ribete" | "hebilla" | "broche";
  vertices: Vector[];
  caras: number[][];
  color: string;
  brillo?: number;
  pulido?: boolean;
  tuboRecto?: boolean;
  tuboCurvo?: boolean;
  pasoPerfil?: number;
  torneado?: boolean;
  tudel?: boolean;
  numeroCuerda?: number;
  entorchada?: boolean;
  traste?: number;
  diapason?: boolean;
  incrustacion?: boolean;
  /** Fondo que sobresale de la caja y también se apoya en el cuerpo del músico. */
  fondoApoyado?: boolean;
  apoyoTraste?: number;
  respaldo?: "dorso del mástil" | "borde de bajos" | "borde de agudos";
  boton?: string;
  dedoBoton?: 0 | 2;
  digitacion?: { cuerda: number; traste?: number } | { boton: string };
  contactoMano?: "piston" | "vara" | "apoyo" | "trinche";
  bordePabellon?: number;
  conectorMicro?: boolean;
  ladosCilindro?: number;
  panel3d?: "conexiones" | "borde" | "asa" | "placa" | "rack" | "esquina";
  frente?: "rejilla" | "tejido" | "jack" | "xlr" | "perilla" | "piloto" | "respiradero";
  pintura?: boolean;
  superficie?: DetallePanel;
  botonera?: "agudos" | "bajos";
  campanaPlato?: boolean;
  salidasModulo?: readonly number[];
  pedalBombo?: boolean;
  pisadera?: "charles" | "bombo";
  tensor?: boolean;
  aroConga?: boolean;
  radioInterior?: number;
  tapa?: { bajo:boolean; anclas:Vector[]; modelo?:string };
  herraje?: "simple"|"doble"|"dobleMetal"|"dobleNegra"|"pastillaBajo"|"puenteBajo"|"puente"|"puenteMadera";
  mandoInstrumento?: boolean;
  ejeVeta?: [number,number];
  material?: "madera" | "laca" | "goma" | "bronce" | "cromo" | "parche" | "malla" | "cuerda";
  planta?: "equipo" | "soporte";
  golpe?: true;
  /** Radio del parche o zona de teclas bajo la mano, en metros. */
  apoyoMano?: number;
  /** Vértices por sección de una superficie humana de contorno suave. */
  anilloSuave?: number;
  capaOjo?: number;
  ladoOjo?: number;
  superficieOcular?: boolean;
  /** Intensidad de cada vértice del relieve de los ojos y los labios. */
  luzFacial?: number[];
  unionSien?: "inicio" | "fin";
  texturaCabello?: "rizado" | "ondulado" | "rapado";
  unionCuello?: "inicio" | "fin";
  sombraAros?: number[];
  yema?: boolean;
  pulgar?: boolean;
  apoyoPiston?: boolean;
  pulsa?: "tecla" | "parche";
  caraContacto?: "tecla" | "parche";
  acabado?: "rostro" | "pelo" | "tela" | "oreja" | "nariz";
  /** Datos para esculpir la cabeza del dibujo realista; va en la pieza del rostro. */
  cabeza?: Cabeza;
  /** Pelo pegado al cráneo, que la cabeza esculpida reemplaza. */
  cueroCabelludo?: true;
  prenda?: "camisa" | "pantalon";
  manga?: "brazo" | "antebrazo";
  /** Borde compartido entre la piel del antebrazo y la palma. */
  unionMuneca?: "inicio" | "fin";
  /** Qué hace la mano: teclas, tubo, vara, mástil… Lo usa el dibujo de la mano articulada. */
  gestoMano?: string;
  puno?: "manga" | "ribete";
  moduloLed?: number;
  /** Parte de la imagen que muestra el módulo, cuando no es la cuadrícula de 12 × 5. */
  zonaLed?: [number, number, number, number];
}

const carasCubo = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const metal = "#738092";
const negro = "#101824";
const chasis = "#2f3b4e";
const dorado = "#b9904d";
// Acabados de la paleta de equipo. Se asignan antes de incorporar al músico.
const acabados = new Map<string,Pieza["material"]>();
for (const tono of ["#95522f","#a75e36","#ad673d","#9c5630","#aa6437","#895337","#d6a46c",
  "#b77846","#9a4733","#b78856","#4b332d","#bf9464","#b77d41","#b87e45"]) acabados.set(tono,"madera");
for (const tono of [metal,"#c7c4bc","#a49b8c","#a6a9a8","#a1aab7"]) acabados.set(tono,"cromo");
for (const tono of ["#ebdcca","#d9c4a2","#dbc39c","#e0cab1"]) acabados.set(tono,"parche");
acabados.set(dorado,"bronce");
acabados.set("#ddbd79","bronce");
acabados.set("#c0c7cc","malla");
acabados.set("#cfcbc1","cuerda");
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
function dividirFrente(pieza: Pieza, franjas: number, reverso=false): Pieza {
  const cara=reverso ? carasCubo[4] : carasCubo[2];
  const [a,b,c,d]=cara.map(i=>pieza.vertices[i]);
  pieza.caras=pieza.caras.filter(f=>!f.every((indice,j)=>indice===cara[j]));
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
  return { color, brillo, vertices, caras, ladosCilindro: lados };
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

// Los dos laterales de la cuña son trapezoidales. El hueco del asa
// comparte borde con el panel para que la carcasa nunca tape el receso.
function monitorDetallado(ancho:number,alto:number):Pieza[] {
  const [cuna,...piezas]=altavoz("monitor",ancho,alto);
  const grafito="#232932";
  for (const pieza of piezas) {
    if (pieza.frente) continue;
    pieza.color="#353c46";
    pieza.pintura=true;
    pieza.panel3d="borde";
  }
  piezas.push({...cuna,caras:[carasCubo[0],carasCubo[4]],pintura:true,color:grafito});
  for(const [indice,tipo] of [[2,"conexiones"],[3,"asa"],[5,"asa"]] as const){
    const exterior=carasCubo[indice].map(i=>cuna.vertices[i]);
    const rect=(r:number,s:number,relieve:number):Vector[] =>
      [[-r,-s],[r,-s],[r,s],[-r,s]].map(([u,v]):Vector=>{
        if(indice===2) return [u,-.5+relieve,.2+v];
        const lado=indice===3?1:-1;
        return [lado*(.5-relieve),.09+lado*u,.355+v];
      });
    const anillo=(fuera:Vector[],dentro:Vector[],color:string,pintura=false)=>{
      piezas.push({vertices:[...fuera,...dentro],color,pintura,caras:fuera.map((_,i)=>{
        const j=(i+1)%4;
        return [i,j,j+4,i+4];
      })});
    };
    const r=indice===2 ? .14 : .21, s=indice===2 ? .121 : .193;
    const marco=rect(r,s,0), borde=rect(r-.012,s-.019,.005);
    const hueco=rect(r-.024,s-.036,indice===2 ? .019 : .042);
    anillo(exterior,marco,grafito,true);
    anillo(marco,borde,"#505864");
    anillo(borde,hueco,"#0f1318");
    piezas.push({vertices:hueco,caras:[[0,1,2,3]],color:"#12181c",panel3d:tipo});
  }
  return piezas;
}

function altavoz(tipo: "pa" | "sub" | "monitor", ancho: number, alto: number): Pieza[] {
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
    // Dos paños contiguos sobre la pendiente. El cono queda a la izquierda como en planta.
    const rejilla = "#202730";
    const marco = (x: number, radioX: number): PanelAltavoz =>
      ({ x, z: 0, radioX, radioZ: .43, y: 0, color: rejilla });
    const cono = marco(-.16, .28), bocina = marco(.28, .16);
    const frente = [
      ...superficieAltavoz(cono, [
        { ...cono, radioX: .245, radioZ: .286, color: "#69737d" },
        { ...cono, radioX: .224, radioZ: .261, color: "#343e49" },
        { ...cono, radioX: .195, radioZ: .228, color: "#505a65" },
        { ...cono, radioX: .093, radioZ: .108, color: "#202833" },
      ], true),
      ...superficieAltavoz(bocina, [
        { ...bocina, radioX: .123, radioZ: .183, color: "#687582" },
        { ...bocina, radioX: .105, radioZ: .161, color: "#414c58" },
        { ...bocina, radioX: .043, radioZ: .056, color: negro },
      ]),
    ];
    for (const pieza of frente) {
      pieza.frente = "rejilla";
      pieza.vertices = pieza.vertices.map(([x, , y]) => [x, y, .7 + .6 * y]);
      piezas.push(pieza);
    }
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
  // Radio físico limitado por el ancho del bafle y el espacio libre bajo la bocina.
  const radio = Math.min(.394 * ancho, (pa ? .255 : .332) * alto);
  const cono = (factor: number, color: string, y: number) =>
    panel(centro, radio * factor / alto, color, radio * factor / ancho, y);
  piezas.push(...superficieAltavoz(panel(centro, pa ? .297 : .377, "#171d24"), [
    cono(1, "#5c6875", -.509), cono(.9, "#343e47", -.52),
    cono(.35, "#767f88", -.517), cono(.27, "#505862", -.525),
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
  for (const pieza of piezas.slice(2)) pieza.frente = "rejilla";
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

/** Batería de cinco piezas para diestro, en metros y con medidas de catálogo:
 * bombo 22 × 18″, toms de 10 y 12″, tom de piso 16 × 16″, redoblante 14 × 5,5″,
 * hi-hat de 14″, crash de 16″ y ride de 20″. El baterista mira hacia −y, así que
 * su derecha es −x: ahí van el tom de piso y el ride, y el hi-hat va a su izquierda. */
const CAJA_BATERIA: Vector = [2, 1.6, 1.65];
const BOMBO_BATERIA = { x: -.14, atras: -.24, fondo: .457, r: .28, z: .285 };

interface KitAcustico {
  cascos: string;
  redoblante: string;
  /** Profundidad de redoblante, toms de 10 y 12″ y tom de piso. */
  altos: readonly [number, number, number, number];
  /** Además de hi-hat, crash de 16″ y ride: crash y china de 18″ y splash de 10″. */
  platillosDeMas?: boolean;
}

function bateria(detalle = false, conBanco = true): Pieza[] {
  return setAcustico(detalle, conBanco, { cascos: "#9a4733", redoblante: "#a9adb0", altos: [.14, .203, .229, .406] })
    .map(p => ({ ...p, vertices: p.vertices.map(([x, y, z]): Vector => [x / CAJA_BATERIA[0], (y + .04) / CAJA_BATERIA[1], z / CAJA_BATERIA[2]]) }));
}

/** El set en metros, con el cuero de cada tambor a la misma altura aunque cambie la profundidad del casco. */
function setAcustico(detalle: boolean, conBanco: boolean, kit: KitAcustico): Pieza[] {
  const { cascos } = kit, parches = "#e0cab1", oscuro = "#20252b", goma = "#202427";
  const piezas: Pieza[] = [];
  const { x: bx, atras, fondo, r: br, z: bz } = BOMBO_BATERIA, frente = atras - fondo;
  const tripie = (x: number, y: number, radio: number, giro: number, alto = .24) => {
    for (let j = 0; j < 3; j++) {
      const a = giro + j * Math.PI * 2 / 3, u = x + radio * Math.cos(a), v = y + radio * Math.sin(a);
      piezas.push(barra([x, y, alto], [u, v, .014], .014, metal));
      if (detalle) piezas.push(barra([x, y, alto * .42], [(x + u) / 2, (y + v) / 2, alto * .5], .009, metal), cilindro([u, v, 0], .013, .013, .022, goma));
    }
  };
  // Bombo: casco entre dos aros, parche frontal con respiradero y dos patas.
  piezas.push(cilindro([bx, atras - .018, bz], br * .975, br * .975, fondo - .036, cascos, true),
    cilindro([bx, atras, bz], br, br, .032, cascos, true), cilindro([bx, frente + .032, bz], br, br, .032, cascos, true),
    cilindro([bx, atras + .001, bz], br * .93, br * .93, .004, parches, true));
  const parcheFrontal = cilindro([bx, frente + .003, bz], br * .93, br * .93, .005, oscuro, true);
  if (detalle) parcheFrontal.material = "parche";
  piezas.push(parcheFrontal, { ...cilindro([bx + .125, frente - .001, bz - .115], .058, .058, .003, "#101217", true), ...(detalle ? { frente: "respiradero" as const } : {}) });
  for (const lado of [-1, 1]) {
    piezas.push(barra([bx + lado * br * .80, frente + .13, bz - .10], [bx + lado * (br + .055), frente + .035, .012], .015, metal));
    if (detalle) piezas.push(cilindro([bx + lado * (br + .055), frente + .035, 0], .014, .014, .024, goma));
  }
  if (detalle) for (let j = 0; j < 10; j++) {
    const a = (j + .5) * Math.PI / 5, x = bx + br * 1.012 * Math.cos(a), z = bz + br * 1.012 * Math.sin(a);
    if (z < .03) continue;
    piezas.push(barra([x, frente + .002, z], [x, frente + .115, z], .008, metal), barra([x, atras - .002, z], [x, atras - .115, z], .008, metal),
      cilindro([x, frente + .175, z], .010, .010, .055, metal, true), cilindro([x, atras - .12, z], .010, .010, .055, metal, true));
  }
  // Pedal del bombo, bajo el pie derecho. La maza queda junto al parche.
  const pisadera = (x: number, desde: number, largo: number, maza: boolean) => {
    const tabla = caja(x, desde + largo / 2, .008, .088, largo, .020, metal);
    const pisadera = maza ? "bombo" : "charles";
    tabla.pisadera = pisadera;
    piezas.push(maza ? { ...tabla, pedalBombo: true } : tabla);
    if (detalle) for (let j = 0; j < 5; j++) piezas.push({ ...caja(x, desde + .05 + j * .042, .0275, .064, .010, .002, goma), pisadera });
  };
  pisadera(bx - .025, -.180, .305, true);
  for (const lado of [-1, 1]) piezas.push(barra([bx + lado * .062, -.214, .01], [bx + lado * .062, -.214, .175], .012, metal));
  piezas.push(barra([bx - .068, -.214, .17], [bx + .068, -.214, .17], .012, metal), barra([bx, -.214, .17], [bx, -.210, .30], .008, metal),
    cilindro([bx, -.190, .305], .024, .024, .040, parches, true));

  // Redoblante, tom de 10″, tom de 12″ y tom de piso.
  const tambores: [number, number, number, number, number][] = ([[.085, -.085, .715, .178], [.030, -.405, .828, .127],
    [-.300, -.405, .834, .1525], [-.515, -.030, .651, .203]] as const).map(([x, y, techo, r], i) => [x, y, techo - kit.altos[i], r, kit.altos[i]]);
  for (const [i, [x, y, z, r, h]] of tambores.entries()) {
    const tono = i ? cascos : kit.redoblante;
    piezas.push(cilindro([x, y, z], r * .965, r * .965, h - .004, tono), cilindro([x, y, z], r, r, .012, metal),
      cilindro([x, y, z + h - .016], r, r, .016, metal), superficieDeGolpe(cilindro([x, y, z + h - .010], r * .93, r * .93, .012, parches)));
    if (detalle) for (let j = 0, n = i === 0 || i === 3 ? 8 : 6; j < n; j++) {
      const a = (j + .5) * Math.PI * 2 / n, u = x + r * .99 * Math.cos(a), v = y + r * .99 * Math.sin(a);
      piezas.push({ ...barra([u, v, z + .006], [u, v, z + h - .008], .006, metal), tensor: true }, cilindro([u, v, z + h * .36], .009, .009, h * .28, metal));
    }
  }
  // Base del redoblante: poste, canasta de tres brazos y trípode.
  const [sx, sy, sz] = tambores[0];
  piezas.push(cilindro([sx, sy, .10], .012, .012, sz - .15, metal));
  for (let j = 0; j < 3; j++) { const a = Math.PI / 2 + j * Math.PI * 2 / 3; piezas.push(barra([sx, sy, sz - .055], [sx + .150 * Math.cos(a), sy + .150 * Math.sin(a), sz - .008], .013, metal)); }
  tripie(sx, sy, .165, -Math.PI / 2);
  // Los dos toms salen de un poste sobre el bombo.
  piezas.push(cilindro([bx, -.415, bz + br - .012], .017, .017, .185, metal), barra([bx, -.415, .725], [.030 - .117, -.405, .725], .017, metal), barra([bx, -.415, .725], [-.300 + .142, -.405, .725], .017, metal));
  const [fx, fy, , fr] = tambores[3];
  for (const a of [-.45, 1.75, 3.75]) {
    const u = fx + fr * 1.05 * Math.cos(a), v = fy + fr * 1.05 * Math.sin(a);
    piezas.push(barra([u, v, .40], [u + .016 * Math.cos(a), v + .016 * Math.sin(a), .014], .012, metal), cilindro([u + .016 * Math.cos(a), v + .016 * Math.sin(a), 0], .013, .013, .022, goma));
  }

  // Platillos: borde, curva y campana. Crash y ride miran un poco al baterista.
  const platillo = (x: number, y: number, z: number, r: number, inclina = 0, boca = false) => {
    const plato = cilindro([x, y, z], r, r, boca ? -.012 : .014, dorado, false, .42, .95);
    if (boca) plato.caras = plato.caras.map(c => c.slice().reverse());
    const partes = [boca ? plato : superficieDeGolpe(plato), cilindro([x, y, z + (boca ? -.020 : .012)], r * .21, r * .21, boca ? .010 : .014, "#ddbd79", false, .6)];
    if (detalle && !boca) partes.push(cilindro([x, y, z + .026], .015, .015, .010, negro), cilindro([x, y, z + .036], .007, .007, .020, metal), barra([x - .017, y, z + .048], [x + .017, y, z + .048], .008, metal));
    const c = Math.cos(inclina), n = Math.sin(inclina);
    for (const p of partes) p.vertices = p.vertices.map(([a, b, d]): Vector => [a, y + (b - y) * c + (d - z) * n, z - (b - y) * n + (d - z) * c]);
    piezas.push(...partes);
  };
  const hx = .365, hy = -.165;
  platillo(hx, hy, .866, .178); platillo(hx, hy, .860, .178, 0, true);
  piezas.push(cilindro([hx, hy, .05], .012, .012, .70, metal), cilindro([hx, hy, .75], .006, .006, .20, metal));
  tripie(hx, hy, .17, -Math.PI / 2, .22);
  pisadera(hx, -.130, .290, false);
  for (const [x, y, z, r, giro] of [[.430, -.575, .985, .203, .4], [-.565, -.470, .905, .254, 2.4]]) {
    platillo(x, y, z, r, .10);
    piezas.push(cilindro([x, y, .16], .013, .013, z * .55, metal), cilindro([x, y, .16 + z * .55], .008, .008, z * .45 - .16, metal));
    tripie(x, y, .21, giro, .30);
  }
  if (kit.platillosDeMas) {
    // Bases con jirafa: el pie queda en el piso libre y el brazo lleva el platillo sobre el set.
    const jirafa = (px: number, py: number, codo: number, [x, y, z]: Vector, giro: number, pie: number) => {
      piezas.push(cilindro([px, py, .14], .013, .013, codo - .14, metal), barra([px, py, codo], [x, y, z], .014, metal));
      tripie(px, py, pie, giro, .26);
    };
    platillo(-.350, -.620, 1.080, .229, .10); jirafa(-.620, -.780, .900, [-.350, -.620, 1.080], .5, .17);
    platillo(.000, -.650, 1.000, .127, .10); jirafa(.250, -.770, .860, [.000, -.650, 1.000], -.5, .15);
    // China: plana al centro y con el borde vuelto hacia arriba.
    const [cx, cy, cz] = [-.765, -.110, 1.060];
    piezas.push(superficieDeGolpe(cilindro([cx, cy, cz], .172, .172, .024, dorado, false, 1.33, .95)),
      cilindro([cx, cy, cz + .024], .050, .046, .018, "#ddbd79", false, .8));
    jirafa(cx - .03, cy, .800, [cx, cy, cz], 2.1, .18);
  }
  if (conBanco) piezas.push(cilindro([0, .36, .44], .165, .165, .085, negro), cilindro([0, .36, .10], .016, .016, .34, metal)), tripie(0, .36, .19, Math.PI / 2, .22);
  return piezas;
}

// Poste, arandela, eje y palomilla. Los perfiles están en coordenadas
// locales del clavijero y siguen el giro del instrumento al tocar.
function afinador(inicio:Vector, i:number, bajo:boolean, calibre:number, tres=false):Pieza[] {
  const lado = tres ? (i<3 ? -1 : 1) : bajo && i>=2 ? 1 : -1;
  const z = tres ? .882+(i<3 ? i : 5-i)*.038 : bajo ? .888 + (i===1 || i===2 ? .065 : 0) : .876+i*.019;
  const x = tres ? lado*.020 : bajo ? lado*.021+.003 : -.014-i*.003;
  const r = bajo ? .006 : .004;
  const piezas:Pieza[] = [];
  const perfil = (filas:number[][],horizontal=false)=>{
    const anillos=filas.map(([t,a,b])=>Array.from({length:12},(_,j):Vector=>{
      const u=Math.cos(j*Math.PI/6)*a, v=Math.sin(j*Math.PI/6)*b;
      return horizontal ? [x+lado*t,-.0925+u,z+lado*v] : [x+u,-t,z+v];
    }));
    piezas.push({...pielDeAnillos(anillos,metal),pulido:true});
  };
  perfil([[.105,.014,.0056],[.11,.014,.0056],[.115,.011,.0045],[.116,.008,.0035]]);
  perfil([[.115,r,.002],[.136,r,.002],[.138,r*1.2,.0025],[.141,r,.002]]);
  perfil([[.141,r*.65,.0013],[.143,r*.54,.0011]]);
  piezas.push(caja(x,-.144,z-.00022,r*.87,.0012,.00044,"#343a42"));
  // Palomilla de guitarra: 17 × 11 mm. La del bajo es más grande.
  const largo = bajo ? .036 : .032, k = bajo ? 1 : .62;
  perfil([[0,.0055*(bajo ? 1.45 : 1),.0028],[largo,.0055*(bajo ? 1.45 : 1),.0028]],true);
  perfil([[-.003,.008,.003],[0,.011,.004],[.003,.014,.006],[.006,.015,.008],[.011,.015,.0085],[.015,.013,.008],
    [.017,.009,.006],[.018,.005,.003]].map(([t,a,b])=>[largo+t*(bajo ? 1 : .8),a*k,b*k]),true);
  const punto=(t:number):Vector=>[x-lado*(r+.0007)*Math.cos(t),-.132+t*.001,z+(r+.0007)*.43*Math.sin(t)];
  const fin=punto(0);
  const tramos=Math.ceil((z-inicio[2])/.018);
  let a=inicio;
  for(let j=1;j<=tramos;j++){
    const b=sumar(inicio,escalar(restar(fin,inicio),j/tramos));
    piezas.push(barra(a,b,calibre,"#cfcbc1"));
    a=b;
  }
  const vueltas=Array.from({length:25},(_,k)=>{
    const t=k*Math.PI/8, centro=punto(t);
    return Array.from({length:6},(_,j):Vector=>{
      const u=calibre*.5*Math.cos(j*Math.PI/3);
      return sumar(centro,[-lado*u*Math.cos(t),-lado*calibre*.63*Math.sin(j*Math.PI/3),u*.43*Math.sin(t)]);
    });
  });
  piezas.push({...pielDeAnillos(vueltas,"#cfcbc1"),pulido:true});
  return piezas;
}

/** Caja de la vihuela mexicana: sin recortes, corta y redondeada. Tantos puntos como la de guitarra, para los anclajes de la correa. */
const CONTORNO_VIHUELA = [[-.150, .112], [-.095, .082], [-.01, .073], [.085, .082], [.148, .112], [.180, .155], [.180, .200], [.160, .245],
  [.128, .285], [.122, .315], [.135, .345], [.148, .380], [.140, .420], [.112, .448], [.075, .464], [.040, .470], [0, .472], [-.040, .470],
  [-.075, .464], [-.112, .448], [-.140, .420], [-.148, .380], [-.135, .345], [-.122, .315], [-.128, .285], [-.160, .245], [-.182, .190], [-.178, .145]];
/** El requinto: la misma caja pequeña con el recorte del lado de los agudos. */
const CONTORNO_REQUINTO = CONTORNO_VIHUELA.map((p, i) => [[.118, .392], [.080, .385], [.056, .412], [.040, .465]][i - 12] ?? p);

/** Lo que distingue a cada cuerda pequeña, según las fotos de referencia. El mástil se recoge por encima de donde pisa la mano. */
// La guitarra se estrecha al ponerla en las manos: la caja se dibuja más ancha para que el resonador quede redondo.
const CENTRO_BANJO = [0, .223] as const, ANCHO_BANJO = 1.31;
const pequenas = {
  banjo: { contorno: Array.from({ length: 28 }, (_, i) => { const a = (222 + i * 360 / 28) * Math.PI / 180; return [Math.cos(a) * .176 * ANCHO_BANJO, CENTRO_BANJO[1] + Math.sin(a) * .176]; }),
    cuerdas: 5, recoge: .92, tapa: "#6a3a22", puente: "#b98a55", mango: "#6a3a22", clavijas: "#d3d6d8", hondura: 1.1, aros: [[.94, -.032], [.80, -.026], [.4, -.022], [.02, -.021]], boca: [], estrella: 1, filete: [] },
  vihuela: { contorno: CONTORNO_VIHUELA, cuerdas: 5, recoge: .34, tapa: "#e8cd95", puente: "#6b3f1f", mango: "#9a5a30", clavijas: "#6a3c1f",
    hondura: 1.75, aros: [[.94, .02], [.82, .06], [.5, .11], [.04, .135]], boca: [[.082, "#3b2416"], [.072, "#e9d9ac"], [.066, "#4a2d18"], [.052, "#1d130c"]] as const,
    estrella: 1, filete: ["#5a3820", "#8a6238"] },
  requinto: { contorno: CONTORNO_REQUINTO, cuerdas: 6, recoge: .54, tapa: "#ead9ae", puente: "#5a2f18", mango: "#6e3620", clavijas: "#efe6cf",
    hondura: 2.4, aros: [[.94, .072], [.82, .076], [.5, .079], [.04, .08]], boca: [[.125, "#241a14"], [.108, "#a8842e"], [.08, "#241a14"], [.064, "#1d130c"]] as const,
    estrella: .7, filete: ["#1f160f", "#3f5a48"] },
};
type Pequena = keyof typeof pequenas;
const esPequena = (tipo: string): tipo is Pequena => tipo in pequenas;

/** Banjo de cinco cuerdas: aro de 11 pulgadas y resonador de 35 cm. Parche, aro tensor con ganchos, tapa de atrás y clavija de la quinta. */
function adornosDeBanjo(contorno: number[][], detalle: boolean): Pieza[] {
  const [, cz] = CENTRO_BANJO, n = contorno.length, lados = detalle ? 40 : 20;
  const circulo = (r: number, y: number) => Array.from({ length: lados }, (_, i): Vector => { const a = i * 2 * Math.PI / lados; return [Math.cos(a) * r * ANCHO_BANJO, y, cz + Math.sin(a) * r]; });
  const disco = (r: number, y: number, color: string): Pieza => ({ color, vertices: [[0, y, cz], ...circulo(r, y)], caras: Array.from({ length: lados }, (_, i) => [0, 1 + i, 1 + (i + 1) % lados]) });
  const fondo: Pieza = { material: "madera", color: pequenas.banjo.mango, brillo: .12, vertices: [], caras: [] };
  for (const [escala, y] of pequenas.banjo.aros) for (const [x, z] of contorno) fondo.vertices.push([x * escala, y, cz + (z - cz) * escala]);
  for (let k = 0; k + 1 < pequenas.banjo.aros.length; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n;
    fondo.caras.push([a, a + n, b + n, b]);
  }
  const aro = circulo(.1435, -.1255), piezas = [fondo, disco(.160, -.1212, "#96999a"), disco(.1425, -.1224, "#e2d2aa"),
    ...aro.map((p, i) => barra(p, aro[(i + 1) % lados], .0065, "#b4b7b8"))];
  const ganchos = detalle ? 24 : 12;
  for (let i = 0; i < ganchos; i++) {
    const a = (i + .5) * 2 * Math.PI / ganchos, p = (r: number, y: number): Vector => [Math.cos(a) * r * ANCHO_BANJO, y, cz + Math.sin(a) * r];
    piezas.push(barra(p(.146, -.127), p(.155, -.1215), .0055, "#d3d6d8"));
  }
  // La quinta cuerda nace a mitad del mástil, en su propia clavija.
  piezas.push(caja(-.040, -.128, .690, .020, .010, .010, metal), caja(-.052, -.128, .686, .010, .012, .018, "#efe6cf"));
  // Cordal: de la culata al puente.
  piezas.push(caja(0, -.130, cz - .140, .030, .008, .050, "#b4b7b8"));
  return piezas;
}

/** Fondo (abombado en quilla en la vihuela), boca en estrella y filete. */
function adornosDeCaja(contorno: number[][], { aros, boca, estrella, filete, mango }: typeof pequenas[Pequena], detalle: boolean): Pieza[] {
  const n = contorno.length;
  const fondo: Pieza = { material: "madera", color: mango, brillo: .12, fondoApoyado: true, vertices: [], caras: [] };
  for (const [escala, y] of aros) for (const [x, z] of contorno) fondo.vertices.push([x * escala, y, .26 + (z - .26) * (escala * .35 + .61)]);
  for (let k = 0; k + 1 < aros.length; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n;
    fondo.caras.push([a, a + n, b + n, b]);
  }
  const disco = (radios: readonly number[], y: number, color: string): Pieza => {
    const puntos = 16, vertices: Vector[] = [[0, y, .30]];
    for (let i = 0; i < puntos; i++) {
      const t = i * 2 * Math.PI / puntos, r = radios[i % radios.length];
      vertices.push([Math.cos(t) * r, y, .30 + Math.sin(t) * r * .8]);
    }
    return { color, vertices, caras: Array.from({ length: puntos }, (_, i) => [0, 1 + i, 1 + (i + 1) % puntos]) };
  };
  // Anillos de la boca, de afuera hacia adentro; con estrella < 1 salen las ocho puntas.
  const piezas = [fondo, ...boca.map(([radio, color], i) => disco(i === boca.length - 1 ? [radio] : [radio, radio * estrella], -.1215 - i * .001, color))];
  if (detalle) for (let i = 0; i < n; i++) {
    const [a, b] = [contorno[i], contorno[(i + 1) % n]].map(([x, z]): Vector => [x * .935, -.1188, .26 + (z - .26) * .935]);
    piezas.push(barra(a, b, .005, filete[i % 2]));
  }
  return piezas;
}

function guitarra(bajo: boolean, conSoporte = true, detalle = false, pequena?: Pequena, modelo = ""): Pieza[] {
  const propia = pequena && pequenas[pequena];
  const marca = bajo || propia || guitarrasElectricas[modelo]?.base3d ? undefined : guitarrasElectricas[modelo];
  const contorno = propia || marca ? (propia ?? marca)!.contorno.map(p => [...p]) : [[-0.17, 0.107], [-0.105, 0.080], [-0.02, 0.073], [0.089, 0.080], [0.172, 0.108],
    [0.204, 0.153], [0.198, 0.20], [0.16, 0.25], [0.152, 0.28], [0.17, 0.315],
    [0.173, 0.365], [0.15, 0.397], [0.131, 0.39], [0.115, 0.35], [0.08, 0.332],
    [0.045, 0.35], [-0.046, 0.38], [-0.081, 0.398], [-0.112, bajo ? 0.505 : 0.46],
    [-0.136, bajo ? 0.516 : 0.47], [-0.166, 0.421], [-0.174, 0.369], [-0.145, 0.307],
    [-0.147, 0.271], [-0.197, 0.215], [-0.209, 0.169], [-0.203, 0.133]];
  // Redondear los dos lóbulos y los recortes con arcos cuadráticos.
  // La tangente de salida de cada arco enlaza con la del siguiente.
  if (detalle) {
    const guia = contorno.slice();
    contorno.length = 0;
    guia.forEach(([x,z],i) => {
      const a = guia[(i+guia.length-1)%guia.length], b = guia[(i+1)%guia.length];
      for (let j=0;j<4;j++) {
        const t=j/4, u=(1-t)**2/2, v=t*t/2;
        contorno.push([x+u*(a[0]-x)+v*(b[0]-x),z+u*(a[1]-z)+v*(b[1]-z)]);
      }
    });
  }
  const n = contorno.length, banjo = pequena === "banjo", centroZ = banjo ? CENTRO_BANJO[1] : .26, enTres = banjo || marca?.clavijas === "tres";
  const cuerpo: Pieza = { material: marca?.laca ? "laca" : "madera", ejeVeta: detalle ? [10,66] : [2,13], color: propia ? propia.tapa : marca ? marca.color : bajo ? "#a85e33" : "#31748a", vertices: [], caras: [], brillo: 0.07 };
  // En el canto trasero, entre el cuerno superior y el botón de la culata.
  if(detalle) cuerpo.anclajesCorrea=[2*n+19*4,2*n+2*4];
  for (const [y, escala] of [[-0.12, 0.94], [-0.104, 1], [-0.056, 1], [-0.04, 0.94]]) {
    for (const [x, z] of contorno) cuerpo.vertices.push([x * escala, propia ? -.12 + (y + .12) * propia.hondura : y, centroZ + (z - centroZ) * escala]);
  }
  const cara = contorno.map((_, i) => i);
  cuerpo.caras.push(cara.map(i => i + 3 * n).reverse());
  // Dividir la tapa en bandas mantiene visibles puente, cuerdas y pastillas sobre los recortes del cuerpo.
  const borde = cuerpo.vertices.slice(0, n);
  if(detalle && !propia) cuerpo.tapa={bajo,...(marca ? { modelo } : {}),anclas:[0,24,72].map((i):Vector=>[i,(borde[i][0]+.25)*1536,(.55-borde[i][2])*1536])};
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
  const clavijero = caja(0.007, -0.0925, 0.854, bajo ? 0.09 : 0.074, 0.027, 0.139, marca?.cabeza ?? "#bf9464");
  if (!enTres) for (const v of clavijero.vertices.slice(4)) { v[0] = v[0] * 0.76 + (bajo ? 0.005 : -0.025); v[2] -= v[0] * 0.22; }
  const piezas = [visibleEnPlanta(cuerpo), dividirFrente(caja(0, -0.0985, 0.34, 0.064, 0.029, 0.53, "#b78856"), 12),
    dividirFrente(caja(0, -0.124, 0.355, 0.062, 0.026, 0.507, marca?.diapason ?? "#4b332d"), 24), clavijero,
    caja(0, -0.128, 0.17, 0.098, 0.018, 0.022, propia ? propia.puente : metal)];
  if(detalle) {
    piezas[4].herraje=propia?"puenteMadera":bajo?"puenteBajo":"puente";
    piezas[1].respaldo="dorso del mástil";
    piezas[2].diapason=true;
    clavijero.clavijero=true;
    dividirFrente(piezas[1],28,true);
    dividirFrente(clavijero,10);
    piezas.push(caja(0,-.136,.857,.064,.019,.005,"#e7dcc8"));
  }
  const cuerdas = propia ? propia.cuerdas : bajo ? 4 : 6;
  const posicionTraste = (n:number) => .86 - .678 * (1 - 2 ** (-n / 12));
  const frenteTraste = -.141;
  for (let i = 0; i < cuerdas; i++) {
    const t = i / (cuerdas - 1), x = 0.052 * (t - 0.5);
    const inicio: Vector = [x * 1.35, -0.146, 0.181], fin: Vector = [x * 0.90, -0.146, 0.86];
    const divisiones = detalle ? 24 : 6;
    const calibre = (bajo ? .0032 : .0025) - t*.00125;
    // Con músico, la cuerda cambia de pendiente en la corona del traste.
    const traste = detalle && !conSoporte ? (i===Math.floor(cuerdas/2)-1 ? 6 : i===Math.ceil(cuerdas/2) ? 8 : 0) : 0;
    const fraccion = (posicionTraste(traste)+.0015-inicio[2])/(fin[2]-inicio[2]);
    const corte = Math.round(fraccion*divisiones);
    const corona = sumar(inicio,escalar(restar(fin,inicio),fraccion));
    corona[1] = frenteTraste-calibre/2;
    const punto = (j:number) => !traste ? sumar(inicio,escalar(restar(fin,inicio),j/divisiones))
      : j<=corte ? sumar(inicio,escalar(restar(corona,inicio),j/corte))
      : sumar(corona,escalar(restar(fin,corona),(j-corte)/(divisiones-corte)));
    for (let j = 0; j < divisiones; j++) {
      if (banjo && i === 0 && punto(j + 1)[2] > .70) break;
      const parte = barra(punto(j),punto(j+1),calibre,"#cfcbc1");
      if (traste && j===corte) parte.apoyoTraste=traste;
      if (detalle) {
        parte.numeroCuerda = i;
        parte.entorchada = bajo || i<3;
      }
      piezas.push(parte);
    }
    if (banjo && i === 0) continue;
    if (detalle) {
      piezas.push(...afinador(fin,i,bajo,(bajo ? .0032 : .0025)-t*.00125, enTres));
      continue;
    }
    const tres = enTres, lado = (bajo && i >= 2) || (tres && i >= 3) ? 1 : -1;
    const z = 0.875 + (bajo ? i % 2 * 0.075 : tres ? (i < 3 ? i : 5 - i) * .038 : i * 0.020);
    const clavija = lado * 0.042 - (bajo || tres ? 0 : i * 0.003);
    piezas.push(caja(clavija, -0.081, z, 0.038, 0.014, 0.008, metal),
      caja(clavija + lado * 0.018, -0.081, z - 0.004, 0.015, 0.028, 0.015, metal));
  }
  for (let traste = 1; traste <= (bajo ? 24 : 22); traste++) {
    const z = posicionTraste(traste);
    piezas.push({...caja(0, frenteTraste+.002, z, 0.061, 0.004, 0.003, "#a49b8c"),traste});
    if(detalle && !propia && [3,5,7,9,12,15,17,19,21,24].includes(traste)){
      const centro=posicionTraste(traste-.5);
      for(const x of traste%12?[0]:[-.013,.013])
        piezas.push({...cilindro([x,-.137,centro],.0045,.0033,.001,"#e7dcc8",true),incrustacion:true});
    }
  }
  for (const [z, clase] of marca?.pastillas ?? []) {
    piezas.push(caja(0, -.133, z, .111, .019, clase === "simple" ? .014 : .033, clase === "dobleMetal" ? "#c9cdd0" : clase === "dobleNegra" ? negro : "#eee7d7"));
    if (detalle) piezas.at(-1)!.herraje = clase;
  }
  for (const z of propia || marca ? [] : bajo ? [0.225, 0.305] : [0.218, 0.279, 0.328]) {
    piezas.push(caja(0, -0.133, z, 0.111, 0.019, bajo || z === 0.218 ? 0.033 : 0.014, bajo ? negro : "#dbd2b7"));
    if(detalle) piezas.at(-1)!.herraje=bajo?"pastillaBajo":z===.218?"doble":"simple";
  }
  for (const [x, z] of marca?.mandos ?? (propia ? [] : bajo ? [0.17, 0.22, 0.27] : [0.205, 0.26]).map(z => [.112, z]))
    piezas.push({...cilindro([x, -0.12, z], 0.015, 0.011, 0.025, bajo ? metal : "#dacdaf", true),mandoInstrumento:detalle});
  if (propia) {
    const costados: Pieza = { material: "madera", color: propia.mango, vertices: cuerpo.vertices.map(v => [...v] as Vector), caras: cuerpo.caras.splice(-3 * n), brillo: .1 };
    for (const p of piezas) if (p.color === metal && p.vertices.every(v => v[2] > .8)) p.color = propia.clavijas;
    for (const p of piezas.slice(1)) for (const v of p.vertices) if (v[2] > .68) v[2] = .68 + (v[2] - .68) * propia.recoge;
    for (const p of [piezas[1], piezas[3]]) p.color = propia.mango;
    piezas.push(costados, ...(banjo ? adornosDeBanjo(contorno, detalle) : adornosDeCaja(contorno, propia, detalle)));
    // El requinto lleva el clavijero calado.
    if (pequena === "requinto") for (const x of [-.015, .015]) piezas.push(caja(x - .015, -.108, .68 + (.885 - .68) * propia.recoge, .011, .004, .06, "#1d130c"));
  }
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

function amplificacion(tipo: "cabezoteBajo" | "gabineteBajo" | "ampliGuitarra"): Pieza[] {
  const cabeza = tipo === "cabezoteBajo", combo = tipo === "ampliGuitarra";
  const alto = combo ? .94 : 1;
  const cuerpo = caja(0, 0, 0, 1, 1, alto, "#252931");
  cuerpo.caras = cuerpo.caras.filter(c => c !== carasCubo[2]);
  const marco = { x: 0, y: -.5, z: alto / 2, radioX: .5, radioZ: alto / 2, color: "#373e48" };
  const interior = { ...marco, radioX: .46, radioZ: alto / 2 - .04 };
  const piezas = [cuerpo, ...superficieAltavoz(marco, [interior]).slice(0, -1)];
  const corte = cabeza ? .04 : combo ? .74 : .96;
  // Paños contiguos, sin caras superpuestas que tapen los conos al girar.
  if (!cabeza) {
    const filas = combo ? 1 : 4, paso = (corte - .04) / filas;
    for (let i = 0; i < filas; i++) for (const x of [-.23, .23]) {
      const paño = { ...marco, x, z: .04 + paso * (i + .5), radioX: .23, radioZ: paso / 2,
        color: combo ? "#a57f60" : "#202832" };
      const aro = (r: number, color: string) => ({ ...paño, radioX: r * (combo ? .209 : .19),
        radioZ: r * (combo ? .243 : .103), color });
      const rejilla = superficieAltavoz(paño, [aro(1, combo ? "#49382e" : "#53606c"),
        aro(.87, combo ? "#725540" : "#303946"), aro(.36, combo ? "#3c302b" : negro)], true);
      for (const p of rejilla) p.frente = combo ? "tejido" : "rejilla";
      piezas.push(...rejilla);
    }
  }
  if (combo || cabeza) {
    const radioZ = (alto - .04 - corte) / 2;
    for (let i = 0; i < 8; i++) {
      const celda = { ...marco, x: (i - 3.5) * .115, z: corte + radioZ, radioX: .0575, radioZ,
        color: combo ? "#d6b073" : "#909ba4" };
      const r = i === 7 ? .019 : .034;
      piezas.push(...superficieAltavoz(celda, [{ ...celda, radioX: r,
        radioZ: r * (combo ? 1.16 : 3.33), color: i === 7 ? "#ff6b3f" : negro }], true));
      piezas[piezas.length-1].frente = i === 0 ? "jack" : i === 7 ? "piloto" : "perilla";
    }
  }
  if (combo) {
    for (const x of [-.125, .125]) piezas.push(caja(x, 0, alto, .052, .15, .06, metal));
    piezas.push(caja(0, 0, .968, .23, .12, .032, negro));
  } else if (cabeza) {
    for (const x of [-.24, .24]) for (let i = 0; i < 5; i++)
      piezas.push(caja(x, -.22 + .11 * i, .99, .31, .045, .01, negro));
  }
  return piezas;
}

function conexiones(tipo: "di" | "caja" | "energia"): Pieza[] {
  const di = tipo === "di", energia = tipo === "energia";
  const piezas = [caja(0, 0, 0, 1, 1, .85, negro),
    caja(0, 0, .85, .85, .96, .1, di ? "#30739a" : energia ? "#456950" : "#485764")];
  for (const x of [-.46, .46]) piezas.push(caja(x, 0, .85, .08, 1, .15, chasis));
  if (di) {
    piezas.push(caja(0, .12, .95, .52, .09, .05, "#bfd5df"));
    for (const x of [-.21, .21]) piezas.push({...cilindro([x, -.36, .95], .07, .054, .05, negro), frente:"jack"});
  } else if (energia) {
    for (const x of [-.27, 0, .27]) {
      piezas.push(caja(x, 0, .95, .21, .49, .04, negro));
      for (const dx of [-.04, .04]) piezas.push(caja(x + dx, 0, .99, .024, .19, .01, metal));
    }
  } else {
    for (const x of [-.28, 0, .28]) for (const y of [-.21, .21])
      piezas.push({...cilindro([x, y, .95], .104, .13, .05, negro), frente:"xlr"});
  }
  return piezas;
}

function cajonPeruano(): Pieza[] {
  const nogal = "#895337", arce = "#d6a46c";
  const cuerpo = caja(0, .012, .034, 1, .976, .928, nogal);
  cuerpo.caras = cuerpo.caras.filter(c => c !== carasCubo[4]);
  const piezas = [cuerpo, caja(0, -.493, .034, 1, .034, .928, arce),
    caja(0, 0, .962, 1, 1, .015, "#b77846"),
    caja(0, 0, .977, .91, .91, .023, "#342e2d")];
  for (const x of [-.39, .39]) for (const y of [-.39, .39])
    piezas.push(caja(x, y, 0, .14, .14, .034, negro));
  // Abertura trasera inscrita en el panel, circular a 32 × 49 cm.
  const dorso = { x: 0, y: -.5, z: .498, radioX: .5, radioZ: .464, color: nogal };
  for (const pieza of superficieAltavoz(dorso, [
    { ...dorso, y: -.501, z: .63, radioX: .19, radioZ: .124, color: "#ba8252" },
    { ...dorso, y: -.501, z: .63, radioX: .16, radioZ: .105, color: "#231c19" },
  ], true)) {
    pieza.vertices = pieza.vertices.map(([x, y, z]) => [-x, -y, z]);
    piezas.push(pieza);
  }
  return piezas;
}

// Cubrir únicamente los bordes entre los controles. Una tapa completa
// atraviesa las teclas o los pads al ordenar las caras por su centro.
function marcoPanel(base: Pieza, xs: number[], ys: number[]) {
  base.caras = base.caras.filter(c => c !== carasCubo[1]);
  const z = base.vertices[4][2];
  for (const [j,y] of ys.entries()) for (const [i,x] of xs.entries()) {
    const k = base.vertices.push([x,y,z])-1;
    if (i && j && !(i%2===0 && j%2===0)) base.caras.push([k-xs.length-1,k-xs.length,k,k-1]);
  }
}

/** Piano de cola de salón. Metros, graves a +X, teclado a +Y.
 * La altura de catálogo incluye la tapa abierta en esta representación. */
function pianoCola(detalle=false): Pieza[] {
  const laca="#191c23", borde="#30343c", oro="#c69b51", laton="#e4bd75";
  const piezas:Pieza[]=[];
  const bloque=(x:number,y:number,z:number,a:number,f:number,h:number,c=laca)=>{
    const p=caja(x,y,z,a,f,h,c,.28); piezas.push(p); return p;
  };
  // Secciones transversales de la cola, con cintura en el lado de los agudos.
  const perfil=[
    [-.93,.37,.418],[-.918,.255,.514],[-.88,.13,.612],[-.8,.006,.697],
    [-.70,-.079,.735],[-.58,-.145,.745],[-.43,-.202,.745],[-.30,-.235,.745],
    [-.15,-.266,.745],[0,-.317,.745],[.13,-.405,.745],[.25,-.551,.745],
    [.33,-.659,.745],[.408,-.725,.745],[.49,-.745,.745],[.676,-.745,.745],
  ];
  const tapa=(x:number,y:number):Vector=>[.745+(x-.745)*.9,y,1.0+(.745-x)*.42];
  for(let i=1;i<perfil.length;i++){
    const [y,a,b]=perfil[i-1], [Y,A,B]=perfil[i];
    const tramo=(z:number,h:number,color:string,abierta=false)=>{
      const p=bloque(0,0,0,1,1,1,color);
      p.vertices=p.vertices.map(([x,t,v]):Vector=>{
        const X=t<0 ? (x<0?a:b) : (x<0?A:B), py=t<0?y:Y;
        if(!abierta) return [X,py,z+v*h];
        const [xx,yy,zz]=tapa(X,py); return [xx,yy,zz+v*h];
      });
    };
    tramo(.624,.216,laca); tramo(.84,.016,"#bd8440"); tramo(0,.024,laca,true);
    for (const [x,X] of [[a,A],[b,B]]) {
      const p=bloque(0,0,.84,1,1,.157,laca);
      p.vertices=p.vertices.map(([u,t,z]):Vector=>{
        const left=x===a;
        return [(t<0?x:X)+(left?(u<0?0:.03):(u<0?-.03:0)),t<0?y:Y,z];
      });
      if(detalle) piezas.push(barra([x,y,.995],[X,Y,.995],.007,oro));
    }
  }
  piezas.push(barra([-.50,.39,.877],tapa(-.58,.36),.021,borde));
  for (const [x,y] of [[-.631,.644],[.631,.644],[.37,-.752]]) {
    bloque(x,y,0,.077,.066,.047,oro);
    bloque(x,y,.047,.06,.06,.045,laton);
    const pata=bloque(x,y,.092,.103,.103,.499);
    for (const v of pata.vertices.slice(0,4)) {v[0]=x+(v[0]-x)*.59;v[1]=y+(v[1]-y)*.59;}
    bloque(x,y,.591,.144,.144,.045,borde);
  }
  bloque(0,.802,.632,1.49,.256,.065);
  bloque(0,.691,.697,1.435,.052,.255);
  bloque(0,.721,.753,1.28,.008,.008,"#9f3335");
  for(const s of [-1,1]){
    bloque(s*.682,.806,.696,.126,.248,.086);
    bloque(s*.093,.659,.111,.037,.059,.52);
    piezas.push(barra([s*.093,.64,.15],[s*.13,.425,.64],.014,borde));
  }
  bloque(0,.664,.074,.264,.102,.063);
  for(const x of [-.076,0,.076]){
    bloque(x,.773,.021,.041,.206,.015,laton);
    bloque(x,.683,.036,.017,.017,.037,oro);
    bloque(x,.666,.136,.008,.008,.489,oro);
  }
  const paso=1.226/52;
  for(let i=0;i<52;i++){
    const x=(25.5-i)*paso;
    bloque(x,.822,.697,paso*.964,.193,.048,"#f3f0e5").superficie="marfil";
    if(i<51 && ![1,4].includes(i%7)) bloque(x-paso/2,.784,.745,.013,.113,.014,"#101216").superficie="ebano";
  }
  // Atril inclinado, travesaños, cuerdas y bisagras.
  bloque(0,.588,.974,1.34,.081,.028);
  bloque(0,.621,1,.68,.04,.018,borde);
  const atril=bloque(0,.585,1,.644,.02,.198);
  for(const v of atril.vertices.slice(4)) v[1]-=.072;
  if(detalle){
    for(let i=0;i<53;i++){
      const x=.595-i*.0225;
      const fin=perfil.find(([,a,b])=>x>a+.045 && x<b-.045);
      if(fin) piezas.push(barra([x,.56,.868],[x,fin[0]+.045,.868],.0026,i<17?"#e2ae6a":"#dbd2b8"));
    }
    for(const x of [.6,.25,-.12,-.49]){
      const fin=perfil.find(([,a,b])=>x>a+.05 && x<b-.05)!;
      piezas.push(barra([x,.597,.887],[x,fin[0]+.045,.887],.034,oro));
    }
    for(const y of [-.41,.02,.454]) bloque(.727,y,.993,.027,.102,.023,laton);
  }
  return piezas.map(p=>({...p,vertices:p.vertices.map(([x,y,z]):Vector=>[x/1.49,y/1.86,z/1.65])}));
}

function teclado(detalle=false): Pieza[] {
  const piezas = [caja(0, 0, 0.808, 1, 1, 0.14, negro), caja(0, 0.153, 0.948, 0.98, 0.494, 0.039, "#913b3e"),
    caja(0, 0.21, 0.985, 0.23, 0.25, 0.012, "#35475a"),
    ...[-1,1].flatMap(lado => [
      barra([lado*.34, lado*.023, .02], [-lado*.33, lado*.023, .805], .025),
      visibleEnPlanta(caja(lado*.34, 0, 0, .032, .87, .034, chasis), "soporte"),
      caja(-lado*.33, 0, .78, .032, .77, .028, chasis),
    ]),
    barra([0,-.085,.418],[0,.085,.418],.046)];
  // Dividir la base por teclas y profundidad evita que una sola cara
  // oculte la digitación cuando se mira desde el público.
  const base = piezas[0];
  base.caras = base.caras.filter(c => c !== carasCubo[1]);
  if (detalle) marcoPanel(base, [-.5,-.465,.465,.5], [-.5,-.465,-.095,-.094,.4,.5]);
  else for (let j = 0; j <= 10; j++) for (let i = 0; i <= 17; i++) {
    const k = base.vertices.push([i / 17 - .5, j / 10 - .5, .948]) - 1;
    if (i && j) base.caras.push([k-19, k-18, k, k-1]);
  }
  if(detalle){
    piezas[1].superficie="teclado";
    piezas.splice(2,1);
    // El teclado de presentación tiene 88 notas, de La a Do. Dividir
    // las blancas en el cambio de ancho deja libres las teclas negras.
    const paso=.93/52;
    const negra=(i:number)=>i>=0 && i<51 && ![1,4].includes(i%7);
    for(let i=0;i<52;i++){
      const x=paso*(i-25.5);
      const izq=negra(i-1)?.31:0,der=negra(i)?.31:0;
      piezas.push({...caja(x,-.388,.948,paso*.966,.154,.038,"#e7e5d9"),superficie:"marfil"},
        {...caja(x+paso*(izq-der)/2,-.203,.948,paso*(.966-izq-der),.216,.038,"#e7e5d9"),superficie:"marfil"});
      if(negra(i)) piezas.push({...caja(x+paso/2,-.2,.948,paso*.58,.21,.052,negro),superficie:"ebano"});
    }
    return piezas;
  }
  for (let i = 0; i < 17; i++) {
    const x = -0.455 + i * 0.056;
    piezas.push(caja(x, -0.28, 0.948, 0.052, 0.37, 0.038, "#e7e5d9"));
    if (i % 7 !== 2 && i % 7 !== 6 && i < 16) piezas.push(caja(x + 0.029, -0.174, 0.986, 0.027, 0.18, 0.014, negro));
  }
  return piezas;
}

function truss(elemento: Elemento, detalle = false): Pieza[] {
  const vertical = elemento.alto > elemento.ancho;
  const normalizar = (t: number, i: number): Vector => {
    const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i];
    return vertical ? [a * lado(0), b * lado(1), t] : [t - 0.5, a * lado(1), b * lado(2) + 0.5];
  };
  const piezas: Pieza[] = [];
  const escala: Vector = [elemento.ancho, elemento.fondo, elemento.alto];
  const grosor = Math.min(...escala) * 0.13;
  // Tubos, uniones y extremos quedan dentro de las medidas: dos tramos que se tocan no se atraviesan.
  const lado = (eje: number) => Math.min(0.44, 0.5 - 0.575 * grosor / escala[eje]);
  const margen = grosor * 0.35;
  const punto = (t: number, i: number): Vector => {
    const p = normalizar(t, i).map((v, indice) => v * escala[indice]) as Vector;
    if (vertical) p[2] = margen + t * (elemento.alto - 2 * margen);
    else p[0] = (t - 0.5) * (elemento.ancho - 2 * margen);
    return p;
  };
  const divisiones = Math.min(18, Math.max(2, Math.round(Math.max(...escala) / 0.65)));
  const tubo = (a: Vector, b: Vector, diametro: number, color = metal) =>
    detalle ? torno(a, b, [[0, diametro / 2], [1, diametro / 2]], color, 8) : barra(a, b, diametro, color);
  for (let i = 0; i < 4; i++) {
    piezas.push(tubo(punto(0, i), punto(1, i), grosor, "#aeb9c2"));
    if (detalle) {
      const largo = Math.min(.1, grosor * 1.15 / Math.max(...escala));
      for (const t of [0, 1 - largo]) {
        piezas.push(torno(punto(t, i), punto(t + largo, i),
          [[0, grosor * .51], [.15, grosor * .57], [.85, grosor * .57], [1, grosor * .51]], "#778794", 8));
      }
    }
  }
  for (let n = 0; n <= divisiones; n++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const t = n / divisiones;
    piezas.push(tubo(punto(t, i), punto(t, j), grosor * 0.7, metal));
    if (n < divisiones && (detalle || i % 2 === 0)) piezas.push(tubo(punto(t, n % 2 ? j : i), punto((n + 1) / divisiones, n % 2 ? i : j), grosor * 0.60));
  }
  return piezas;
}

/** Con `trono` en falso se omite el banco: lo pone el montaje del baterista, a su estatura. */
/** Batería electrónica para diestro: hi-hat, caja y módulo a la izquierda del
 * baterista (+x) y tom de piso a su derecha (−x). */
function bateriaElectronica(malla: boolean, td17: boolean, trono = true, detalle = false): Pieza[] {
  const goma = "#232b37";
  const soporte = "#909eae";
  // El brazo sale del extremo del rack hacia el baterista. Dejar libres
  // el recorrido del charles y la salida de los dos conectores traseros.
  const mx = .398, my = .402;
  const anchoModulo = .188, fondoModulo = .155;
  const modulo = caja(mx, my, .61, anchoModulo, fondoModulo, .068, negro);
  modulo.salidasModulo = [.885, .79];
  const pantalla = detalle ? caja(mx, my, .678, .176, .143, .004, "#49b9dd")
    : caja(mx, my, .678, .116, .08, .004, "#49b9dd");
  if (detalle) {
    pantalla.superficie = "modulo";
    modulo.pintura = true;
  }
  const pata = (x:number,y:number) => detalle ? cilindro([x,y,.03],.012,.015,.56,soporte)
    : barra([x,y,.03],[x,y,.59],.029,soporte);
  const piezas = [
    pata(-.43,-.13), pata(.43,-.13), pata(-.43,.29), pata(.43,.29),
    barra([-0.43, -0.13, 0.59], [0.43, -0.13, 0.59], 0.025, soporte), barra([-0.43, -0.13, 0.59], [-0.43, 0.29, 0.59], 0.025, soporte),
    barra([0.43, -0.13, 0.59], [0.43, 0.29, 0.59], 0.025, soporte), caja(0, 0.20, 0.03, 0.14, 0.19, 0.045, negro),
    // Torre del bombo: el parche mira al baterista y el pedal queda de su lado.
    caja(0, 0.19, 0.04, 0.16, 0.08, 0.27, chasis), cilindro([0, 0.248, 0.23], 0.063, 0.062, 0.018, goma, true),
    modulo, pantalla,
  ];
  if (detalle) {
    for (const posicion of modulo.salidasModulo) {
      const toma = cilindro([mx+(posicion-.5)*anchoModulo,my-fondoModulo/2,.644],.007,.009,.004,metal,true);
      toma.frente="jack";
      piezas.push(toma);
    }
    for (const x of [-.43,.43]) for (const y of [-.13,.29]) {
      piezas.push(cilindro([x,y,.555],.021,.026,.051,negro),
        cilindro([x,y,.552],.018,.022,.006,metal),
        cilindro([x,y,.034],.017,.021,.021,goma),
        cilindro([x,y-.025,.58],.006,.007,.008,metal,true));
    }
    for (const p of piezas) if (p.color===soporte) p.material="cromo";
  }
  if (trono) {
    const asiento = cilindro([0,.42,.35],.11,.10,.05,goma);
    if (detalle) {
      asiento.material="goma";
      piezas.push(cilindro([0,.42,.343],.098,.089,.007,negro),
        cilindro([0,.42,.04],.011,.014,.31,metal), cilindro([0,.42,.20],.018,.022,.024,negro));
    } else piezas.push(barra([0,.42,.04],[0,.42,.35],.025));
    piezas.push(asiento);
  }
  const pads = [[0.23, 0.10, 0.54], [0.17, -0.12, 0.65], [-0.09, -0.14, 0.66], [-0.29, 0.14, 0.57]];
  if (malla && !td17) pads.push([-0.25, -0.14, 0.63]);
  for (const [i, [x, y, z]] of pads.entries()) {
    const radio = td17 && i === 0 ? 0.122 : malla ? 0.101 : 0.082;
    const anclaje: Vector = y < 0 ? [x, -0.13, 0.59] : [Math.sign(x) * 0.43, y, 0.59];
    piezas.push(caja(anclaje[0], anclaje[1], 0.568, 0.045, 0.047, 0.044, negro),
      barra(anclaje, [x, y, z - 0.025], 0.018, soporte), barra([x, y, z - 0.025], [x, y, z], 0.023, chasis));
    piezas.push(cilindro([x, y, z], radio, radio * 1.15, malla ? 0.068 : 0.043, negro));
    piezas.push(superficieDeGolpe(cilindro([x, y, z + (malla ? 0.069 : 0.044)], radio * 0.82, radio * 0.94, 0.005, malla ? "#c0c7cc" : "#454c58")));
    if (detalle) piezas[piezas.length-2].material="goma";
    if (td17 || detalle) for (let k = 0; k < 6; k++) {
      const angulo = k * Math.PI / 3;
      piezas.push(caja(x + radio * 0.91 * Math.cos(angulo), y + radio * 1.04 * Math.sin(angulo), z + 0.018,
        0.012, 0.015, malla ? .052 : .026, metal));
      if (detalle) {
        const tornillo = cilindro([x+radio*.91*Math.cos(angulo),y+radio*1.04*Math.sin(angulo),z+(malla ? .07 : .044)],
          .005,.006,.005,metal);
        tornillo.tensor = true;
        piezas.push(tornillo);
      }
    }
  }
  const platos = [[0.37, -0.21, 0.8], [-0.36, -0.23, 0.91], [td17 ? .375 : .32, 0.16, 0.73]];
  if (malla) platos.push([-0.34, 0.22, 0.87]);
  for (const [i, [x, y, z]] of platos.entries()) {
    const hiHat = td17 && i === 2;
    const anclaje: Vector = [Math.sign(x) * 0.43, y < 0 ? -0.13 : y, 0.59];
    if (hiHat) {
      piezas.push(detalle ? cilindro([x,y,.024],.007,.009,z-.024,metal)
        : barra([x, y, 0.024], [x, y, z + 0.04], 0.015, soporte),
        caja(x, y + 0.054, 0.004, 0.045, 0.115, 0.022, negro));
      if (detalle) {
        piezas.push(cilindro([x,y,.028],.012,.015,.34,metal),
          cilindro([x,y,.35],.016,.02,.033,goma),
          barra([x,y,.37],[x+.031,y,.37],.008,metal),
          caja(x,y+.061,.026,.037,.089,.006,metal));
        for (let j=0;j<6;j++) piezas.push(caja(x,y+.034+j*.012,.032,.031,.004,.002,goma));
      }
      for (const [dx, dy] of [[-0.072, -0.06], [0.072, -0.06], [0, 0.09]])
        piezas.push(visibleEnPlanta(barra([x, y, 0.10], [x + dx, y + dy, 0.01], 0.012), "soporte"));
    } else {
      piezas.push(barra(anclaje, [anclaje[0], anclaje[1], z - 0.068], 0.017, soporte),
        barra([anclaje[0], anclaje[1], z - 0.068], [x, y, detalle ? z : z + 0.028], 0.014, soporte));
    }
    const radio = td17 && i === 3 ? 0.15 : hiHat ? 0.11 : 0.133;
    // Las baquetas van a los pads y al hi-hat (el tercer plato), no a los platos altos.
    const plato = cilindro([x, y, z], radio, radio * 1.1, 0.018, "#323c49", false, 0.91);
    if (detalle) { plato.material="goma"; plato.superficie="plato"; }
    piezas.push(i === 2 ? superficieDeGolpe(plato) : plato);
    piezas.push(cilindro([x, y, z + 0.02], 0.042, 0.048, 0.019, goma, false, 0.68));
    if (detalle) {
      const campana = piezas[piezas.length-1];
      campana.material="goma";
      const fijacion = [cilindro([x,y,z+.039],.018,.021,.008,negro),
        cilindro([x,y,z+.047],.012,.014,.006,metal),
        cilindro([x,y,z+.053],.004,.005,hiHat ? .061 : .014,metal),
        barra([x-.016,y,z+.057],[x+.016,y,z+.057],.007,metal)];
      for (const pieza of [campana,...fijacion]) pieza.campanaPlato = i!==2;
      piezas.push(...fijacion);
    }
  }
  for (const x of [-0.43, 0.43]) for (const y of [-0.13, 0.29])
    piezas.push(visibleEnPlanta(caja(x, y, 0, 0.062, 0.082, 0.034, negro), "soporte"));
  piezas.push(barra([.43,.29,.59], [mx,my,.614], .023, metal),
    { ...caja(0, 0.33, 0.005, 0.061, 0.16, 0.032, metal), pedalBombo:true }, barra([0, 0.30, 0.038], [0, 0.262, 0.228], 0.012),
    cilindro([0, 0.275, 0.23], 0.022, 0.023, 0.027, "#bcae99", true));
  if (detalle) {
    // Eje de la maza entre dos montantes y pisadera estriada.
    piezas.push(caja(0,.34,.037,.051,.122,.005,goma),
      barra([-.041,.29,.092],[.041,.29,.092],.011,metal),
      caja(0,.395,.042,.049,.023,.005,metal));
    for (const x of [-.035,.035]) piezas.push(
      cilindro([x,.29,.01],.006,.007,.084,metal),
      cilindro([x,.29,.084],.009,.011,.015,negro));
    for (let k=0;k<7;k++) piezas.push(caja(0,.303+k*.011,.042,.04,.004,.002,metal));
  }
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
  return [[-0.44, -0.25, 0.025], [0.44, -0.25, 0.025], [0, 0.44, 0.025]].map(pie => ({ ...barra([0, 0, 0.08], pie as Vector, 0.036, chasis), pata: true }));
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

function acordeonCorona(detalle=false): Pieza[] {
  const piezas = [dividirFrente(caja(-0.354, 0, 0.035, 0.28, 0.88, 0.91, "#9c403e"), 12),
    dividirFrente(caja(0.356, 0, 0.035, 0.265, 0.88, 0.91, "#9c403e"), 12)];
  if(detalle){
    piezas[0]={...caja(-.354,0,.035,.28,.88,.91,"#9c403e"),superficie:"agudos",respaldo:"borde de agudos"};
    piezas[1]={...caja(.356,0,.035,.265,.88,.91,"#9c403e"),superficie:"bajos",respaldo:"borde de bajos"};
  }
  // Secciones transversales alternas forman las caras inclinadas de cada pliegue.
  const fuelle: Pieza = { vertices: [], caras: [], color: "#65433c", fuelle:true };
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
    if (exterior) {
      piezas.push(caja(x, -f, 0.49 - h, 0.007, 0.012, 2 * h, detalle?"#ae8c6c":"#d6b18e"));
      if(detalle){
        piezas.push(caja(x,0,.49+h,.007,f*2,.008,"#ceae8c"));
        for(const z of [.49-h,.49+h-.043]) piezas.push(caja(x,-f-.008,z,.011,.023,.044,metal));
      }
    }
  }
  if(detalle) piezas.push(fuelle);
  else piezas.push(fuelle, dividirFrente(caja(-0.405, -0.459, 0.083, 0.164, 0.044, 0.80, "#492f30"), 12),
    dividirFrente(caja(-0.275, -0.448, 0.095, 0.079, 0.033, 0.77, "#d0bca1"), 12));
  if(!detalle) for (let i = 0; i < 10; i++)
    piezas.push(caja(-0.275, -0.469, 0.13 + 0.072 * i, 0.061, 0.008, 0.025, "#554445"));
  for (const [fila, cantidad] of [10, 11, 10].entries()) for (let i = 0; i < cantidad; i++) {
    piezas.push({...cilindro([-0.456 + fila * 0.052, -0.482, 0.128 + (fila === 1 ? 0 : 0.035) + i * 0.069],
      0.018, 0.023, 0.018, "#f1e6d0", true), boton:`agudos · fila ${fila+1} · botón ${cantidad-i}`,
      dedoBoton:fila!==2 ? undefined : cantidad-i===4 ? 0 : cantidad-i===5 ? 2 : undefined});
  }
  for (const [fila,x] of [0.33, 0.40].entries()) for (let i = 0; i < 6; i++)
    piezas.push({...cilindro([x, -0.441, 0.23 + i * 0.102], 0.02, 0.024, 0.03, "#e9d9bd", true),
      boton:`bajos · fila ${fila+1} · botón ${6-i}`,
      dedoBoton:fila!==0 ? undefined : 6-i===3 ? 0 : 6-i===4 ? 2 : undefined});
  if(detalle) for(const p of piezas) if(p.ladosCilindro) {
    p.superficie="nacar";
    p.botonera=p.vertices[0][0]>0 ? "bajos" : "agudos";
    for(const v of p.vertices) {
      if(v[0]>0) v[0]+=.018;
      else v[1]+=.035;
    }
  }
  for (const x of [-0.39, 0.38]) for (const y of [-0.29, 0.28])
    piezas.push(caja(x, y, 0, 0.081, 0.12, 0.036, negro));
  return piezas;
}

function instrumentoRegional(tipo: Elemento["tipo"]): Pieza[] {
  if (tipo === "acordeon") {
    const piezas = [caja(0, 0, 0.06, 0.57, 0.78, 0.82, "#313143"), caja(-0.38, 0, 0.025, 0.24, 0.94, 0.94, "#b74b42"),
      caja(0.38, 0, 0.025, 0.24, 0.94, 0.94, "#b74b42")];
    for (let i = 0; i < 10; i++) {
      piezas.push(caja(-.234 + .052 * i, 0, .055, .012, .84, .856, "#cfaa87"));
      piezas.push(caja(.388, -.485, .09 + i * .079, .12, .028, .029, "#f4e7c5"));
    }
    for (const x of [-.38, .38]) for (const y of [-.33, .33])
      piezas.push(caja(x, y, .965, .16, .035, .02, "#d6bc97"));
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

function viento(trombon: boolean, conSoporte = true, detalle = false): Pieza[] {
  const tubo = trombon ? 0.105 : 0.11;
  const piezas = [barra([-0.15, 0.45, 0.60], [-0.15, -0.32, 0.60], tubo, dorado), barra([-0.15, 0.45, 0.60], [0.20, 0.45, 0.57], trombon ? .068 : tubo, dorado),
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
  const trompeta = (detalle ? metalDeViento(false,true) : piezas).map(pieza => ({ ...pieza,
    vertices: pieza.vertices.map(([x, y, z]): Vector => [(x - 0.20) * 0.84, (0.57 - z) * 0.94, 0.12 + (y + 0.487) * 0.885]),
  }));
  return [...tripode().map(pieza => visibleEnPlanta(pieza, "soporte")), cilindro([0, 0, 0.025], 0.16, 0.15, 0.06, chasis),
    cilindro([0, 0, 0.086], 0.217, 0.224, 0.035, negro),
    ...(detalle ? [] : [cilindro([0, 0, 0.119], 0.16, 0.17, 0.15, negro, false, 0.39)]),
    ...trompeta.map(pieza => visibleEnPlanta(pieza))];
}

// Casco abombado de una sola pieza. El perfil sigue los radios del modelo
// de medición y su circunferencia máxima, sin cortes horizontales en la veta.
function cascoConga(x:number,y:number,h:number,rx:number,ry:number):Pieza{
  const n=40,vertices:Vector[]=[],caras:number[][]=[];
  for(let j=0;j<=14;j++){
    const t=j/14;
    const r=t<=.7 ? 1-.35*((.7-t)/.7)**2 : 1-.12*((t-.7)/.3)**2;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,k=j*n+i,l=j*n+(i+1)%n;
      vertices.push([x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),.035+t*(h-.035)]);
      if(j<14) caras.push([k,l,l+n,k+n]);
    }
  }
  return {vertices,caras,color:"#995635",material:"madera",ejeVeta:[0,14*n]};
}

function congas(tres: boolean,detalle=false,parejas?: number): Pieza[] {
  const orden = tres ? [[-0.26, 0.17], [0.26, 0.17], [0, -0.23]] : [[-0.24, 0], [0.24, 0]];
  const radio = tres ? 0.17 : 0.185;
  const profundidad = tres ? 0.216 : 0.41;
  return orden.flatMap(([x, y], i) => {
    const h = parejas ?? [0.82, 0.97, 0.90][i];
    const cuerpo = (z: number, fin: number, inicio: number, final: number, color: string) =>
      cilindro([x, y, z], radio * 1.22 * inicio, profundidad * inicio, fin - z, color, false, final / inicio);
    return [cilindro([x, y, 0], radio * 0.8, profundidad * 0.64, 0.035, chasis),
      ...(detalle ? [cascoConga(x,y,h,radio*1.22,profundidad)] : [
      cuerpo(.035, h * .58, .65, .98, "#95522f"),
      cuerpo(h * .58, h * .78, .98, 1, "#a75e36"),
      cuerpo(h * .78, h, 1, .88, "#ad673d")]),
      ...(detalle?Array.from({length:6},(_,j)=>{
        const a=Math.PI*j/3;
        const u=x+radio*1.235*Math.cos(a),v=y+profundidad*1.01*Math.sin(a);
        const z=h*.77;
        return [
          cilindro([u,v,z-.027],.022,.036,.009,"#282624"),
          cilindro([u,v,z-.023],.021,.034,.036,metal),
          cilindro([u,v,z+.013],.014,.024,.012,"#35383b"),
          cilindro([u,v,z+.025],.016,.026,.014,metal),
          cilindro([x+radio*1.16*Math.cos(a),y+profundidad*.95*Math.sin(a),h-.024],.014,.025,.024,metal)
        ];
      }).flat():[]),
      ...Array.from({ length: 6 }, (_, j) => {
        const a = Math.PI * j / 3;
        if(detalle){
          const punto=(t:number):Vector=>[x+radio*(1.235-.075*t)*Math.cos(a),
            y+profundidad*(1.01-.06*t)*Math.sin(a),h*(.77+.23*t)];
          return Array.from({length:7},(_,k)=>({
            ...barra(punto(k/7),punto((k+1)/7),.011,"#adb7c0"),tensor:true
          }));
        }
        return barra([x + radio * 1.2 * Math.cos(a), y + profundidad * .98 * Math.sin(a), h * .77],
          [x + radio * 1.16 * Math.cos(a), y + profundidad * .95 * Math.sin(a), h], .017, "#c7c4bc");
      }).flat(),
      {...cilindro([x, y, h], radio * 1.22, profundidad, 0.022, metal), aroConga:true}, {...cilindro([x, y, h + 0.023], radio * 1.06, profundidad * 0.91, 0.006, "#d9c4a2"), caraContacto:"parche" as const}];
  });
}

/** De pie, las dos congas cuelgan a la misma altura de un paral central, como en la referencia. */
function congasEnParal(alto: number, detalle=false): Pieza[] {
  const pie = 1 - Math.min(.92, .74 / alto), corte = .75, k = (corte - pie) / corte;
  // Dos tambores iguales; el casco se acorta por debajo de los herrajes y el aro conserva su medida.
  const tambores = congas(false, detalle, .97).map(p => ({ ...p,
    vertices: p.vertices.map(([x, y, z]): Vector => [x, y, z >= corte ? z : corte - (corte - z) * k]) }));
  const pata = (v: Pieza) => visibleEnPlanta(v, "soporte"), union = pie + .16;
  return [...tambores, cilindro([0, .02, .09], .019, .034, union + .08 - .09, metal),
    cilindro([0, .02, .20], .030, .054, .045, negro), cilindro([0, .02, union - .03], .030, .054, .07, negro),
    ...[-1, 1].map(l => barra([0, .02, union], [l * .10, .01, union + .03], .030, metal)),
    ...[[-.30, -.36], [.30, -.36], [0, .37]].flatMap(([x, y]) => [
      pata(barra([0, .02, .23], [x, y, .018], .026, metal)), barra([0, .02, .10], [x * .55, .02 + (y - .02) * .55, .115], .016, metal),
      pata(cilindro([x, y, 0], .022, .040, .026, negro))])];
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
      visibleEnPlanta({...cilindro([x, y, aro], r * sx * 1.07, r * sy * 1.07, alto * 0.018, metal), aroConga:true}),
      {...cilindro([x, y, aro + alto * 0.018], r * sx * 0.96, r * sy * 0.96, alto * 0.006, "#dbc39c"), caraContacto:"parche"},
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
    piezas.push({...caja(x, y - cuerpo * 0.225, z + alto * 0.84, paso * 0.95, cuerpo * 0.52, alto * 0.075, "#eae7dc"), caraContacto:"tecla"});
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
  // El parche queda 1,5 mm sobre el aro: a la misma altura, las dos caras se rayan en 3D.
  const piezas = [cilindro([x, y, z], r * 0.985, r * 0.985, alto - 0.003, color),
    cilindro([x, y, z], r, r, aro, metal), visibleEnPlanta(cilindro([x, y, z + alto - aro - 0.0015], r, r, aro, metal)),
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

/** Baterías de los riders: el set acústico real con los cascos y platillos que pide cada uno.
 * Los planos guardados con la huella anterior, sin platillos, también se dibujan a tamaño real. */
function kitDeRider(modelo: keyof typeof cascosBateria, elemento: Elemento, detalle: boolean): Pieza[] {
  const [, [, h1], [, h2], [, hf], [, hr]] = cascosBateria[modelo], [ancho, fondo, alto] = medidasKit[modelo];
  const anterior = elemento.ancho === 1.30 && elemento.fondo === 1.16;
  const [kx, ky, kz] = anterior ? [1, 1, 1] : [elemento.ancho / ancho, elemento.fondo / fondo, elemento.alto / alto];
  return setAcustico(detalle, false, { cascos: modelo === "yamaha" ? "#604134" : "#273b51", redoblante: modelo === "yamaha" ? "#604134" : "#273b51",
    altos: [hr, h1, h2, hf], platillosDeMas: modelo === "yamaha" })
    .map((p, i) => {
      // En la planta se ven el bombo, los parches, los platillos y las patas que llegan al piso.
      const zs = p.vertices.map(v => v[2]), bajo = Math.min(...zs), pata = p.vertices.length === 8 && bajo < .02 && Math.max(...zs) > .1;
      const pieza = i === 0 || p.golpe ? visibleEnPlanta(p) : pata ? visibleEnPlanta(p, "soporte") : p;
      return { ...pieza, vertices: p.vertices.map(([x, y, z]): Vector => [x * kx, (y + .04) * ky, z * kz]) };
    });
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

// Casco abierto por debajo. Las secciones cortas dejan visibles las
// cuerdas y los tensores al girar el instrumento en el visor.
function cascoRegional(x:number, rx:number, ry:number, z:number, alto:number, pie:number, color:string): Pieza {
  const n=48, vertices:Vector[]=[], caras:number[][]=[];
  for(let j=0;j<=8;j++){
    const t=j/8, radio=pie+(1-pie)*t+.025*Math.sin(Math.PI*t);
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n, u=j*n+i, v=j*n+(i+1)%n;
      vertices.push([x+rx*radio*Math.cos(a),ry*radio*Math.sin(a),z+alto*t]);
      if(j<8) caras.push([u,v,v+n,u+n]);
    }
  }
  return {vertices,caras,color,material:"madera",ejeVeta:[0,8*n]};
}

// Construir la sección circular en metros para que el alto del tambor
// no estire la cuerda de las vueltas horizontales.
function sogaAlegre(ruta:Vector[], escala:Vector):Pieza {
  const puntos=ruta.map(([x,y,z]):Vector=>[x*escala[0],y*escala[1],z*escala[2]]);
  let guia:Vector=[1,0,0];
  const filas=puntos.map((p,i)=>{
    const eje=unidad(restar(puntos[i+1] ?? p,puntos[i-1] ?? p));
    if(i===0 && Math.abs(eje[0])>.9) guia=[0,1,0];
    const v=unidad(cruz(eje,guia));
    guia=cruz(v,eje);
    return Array.from({length:8},(_,j):Vector=>{
      const a=j*Math.PI/4;
      const [x,y,z]=sumar(p,escalar(sumar(escalar(guia,Math.cos(a)),escalar(v,Math.sin(a))),.0024));
      return [x/escala[0],y/escala[1],z/escala[2]];
    });
  });
  return {...pielDeAnillos(filas,"#cfb583"),tensor:true};
}

function percusionRegional(tipo:"bongo"|"tamborAlegre"|"cajaVallenata", escala:Vector): Pieza[] {
  const alegre=tipo==="tamborAlegre", par=tipo==="bongo";
  const piezas:Pieza[]=par ? [...tripode(),cilindro([0,0,.045],.019,.025,.775,metal),
    caja(0,0,.794,.118,.12,.022,negro),
    cilindro([0,0,.68],.029,.037,.041,negro),barra([0,0,.70],[.079,0,.70],.012),
    caja(0,0,.816,.24,.105,.043,"#895337")] : [];
  // Radios circulares a las medidas nominales del bongó (62 x 48 cm).
  const radio=alegre ? .48 : .495;
  const tambores=par ? [[-.24,.218,.282],[.24,.175,.226]] : [[0,radio,radio]];
  for (const [x,rx,ry] of tambores) {
    const base=par ? .785 : 0, h=par ? .96 : alegre ? .912 : .915;
    const pie=par ? .84 : alegre ? .64 : .72, alto=h-base;
    const anillo=(z:number,r:number,grosor:number,color:string):Pieza=>
      ({ ...cilindro([x,0,z],rx*r,ry*r,grosor,color),aroConga:true,radioInterior:.914,material:alegre?"madera":"cromo" });
    const banda=par ? .012 : .022;
    piezas.push(cascoRegional(x,rx*.91,ry*.91,base+banda,alto-banda,pie,alegre?"#96502c":par?"#ab602d":"#88422c"),
      anillo(base,pie*.94,banda,alegre?"#66381e":metal),
      anillo(h,1,par ? .025 : .059,alegre?"#734224":metal));
    const nivel=h+(par ? .025 : .059);
    const tono=alegre ? "#b59573" : x<0 ? "#c6a67e" : "#ceb895";
    const parche=cilindro([x,0,nivel],rx*.914,ry*.914,1-nivel,tono,false,.985);
    parche.material="parche";
    parche.caraContacto="parche";
    piezas.push(parche);
    const posicion=(a:number,r:number,z:number):Vector=>[x+rx*r*Math.cos(a),ry*r*Math.sin(a),z];
    if (alegre) {
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        piezas.push({...barra(posicion(a,.78,.395),posicion(a,.945,.602),.048,"#5e321e"),material:"madera"});
        for(const lado of [-1,1]){
          const p=posicion(a+lado*.066,.927,.503);
          const q=posicion(a+lado*.29,1.013,.944);
          const ruta=Array.from({length:7},(_,j)=>sumar(p,escalar(restar(q,p),j/6)));
          ruta.push(posicion(a+lado*Math.PI/10,1.015,.955));
          piezas.push(sogaAlegre(ruta,escala));
        }
        for(const z of [.483,.493,.503]){
          const r=.78+.165*(z-.395)/.207+.068;
          // Cada vuelta abraza el frente de la cuña y sigue hasta la siguiente.
          piezas.push(sogaAlegre([posicion(a-.076,r-.013,z),posicion(a-.05,r,z),
            posicion(a+.05,r,z),posicion(a+.076,r-.013,z),
            posicion(a+Math.PI/5-.076,r-.013,z)],escala));
        }
      }
    } else {
      const cantidad=par?4:6;
      for(let i=0;i<cantidad;i++){
        const a=(i+(par ? .5 : .25))*Math.PI*2/cantidad;
        const z=base+alto*(par ? .19 : .48);
        const punto=(t:number)=>posicion(a,.9+.056*t,z+t*(h-z));
        const r=par ? .016 : .03;
        const desde=par ? .026 : .076;
        const final=punto(1), inicio=punto(desde/(h-z));
        const varilla=cilindro(inicio,r*.32,r*.37,h-z-desde,metal);
        for(const v of varilla.vertices.slice(varilla.ladosCilindro)) {
          v[0]+=final[0]-inicio[0];
          v[1]+=final[1]-inicio[1];
        }
        varilla.tensor=true;
        piezas.push(varilla);
        const [u,v]=punto(0), [m,n]=punto(1);
        const altura=par ? .038 : .088;
        const anclaje=posicion(a,.77,z+altura*.22);
        piezas.push(barra(anclaje,[u,v,anclaje[2]],r*1.61,"#444342"),
          cilindro([u,v,z-.012],r*1.52,r*1.55,altura,metal),
          cilindro([u,v,z+desde],r*.87,r,.006,negro),
          cilindro([u,v,z+desde+.006],r*.8,r*.95,.008,metal),
          cilindro([u,v,z-.022],r,r,.012,negro),
          cilindro([m,n,h-(par ? .009 : .025)],r,r*1.2,par ? .028 : .071,metal),
          cilindro([m,n,h+(par ? .019 : .046)],r*.67,r*.8,par ? .006 : .013,"#383d44"));
      }
    }
  }
  return piezas;
}

function bongo(): Pieza[] {
  return [...tripode(), barra([0, 0, 0.045], [0, 0, 0.74], 0.048), caja(0, 0, 0.72, 0.36, 0.16, 0.075, chasis),
    ...[[-0.24, 0.218, 0.39], [0.24, 0.175, 0.32]].flatMap(([x, r, d]) => [
      cilindro([x, 0, 0.74], r * 0.84, d * 0.84, 0.22, "#925230", false, 1.17), cilindro([x, 0, 0.96], r, d, 0.025, metal),
      cilindro([x, 0, 0.986], r * 0.9, d * 0.9, 0.014, "#e2cc9d"),
    ])];
}

function guacharaca3d(): Pieza[] {
  const anillo=(z:number,r:number)=>Array.from({length:16},(_,i):Vector=>{
    const a=i*Math.PI/8;
    return [r*Math.cos(a),.03+r*.13/.12*Math.sin(a),z];
  });
  const filas=[anillo(.04,.298),anillo(.052,.327),anillo(.115,.327)];
  for(let j=0;j<29;j++){
    const z=.12+j*.026;
    filas.push(anillo(z,.331),anillo(z+.008,.358),anillo(z+.014,.358));
  }
  filas.push(anillo(.882,.327),anillo(.936,.327),anillo(.95,.296));
  const cuerpo=pielDeAnillos(filas,"#b77d41");
  cuerpo.ejeVeta=[0,cuerpo.vertices.length-16];
  cuerpo.canaLabrada=true;
  // En cada surco hay una pared en sombra, una arista lisa y el
  // descenso al siguiente corte. La luz queda fija en la madera.
  cuerpo.sombraAros=filas.map((_,i)=>i<3 || i>=90 ? [.81,.95,1][i%3] : [.56,1.04,.91][i%3]);
  const piezas=[cuerpo];
  for(const z of [.069,.092,.888,.911])
    piezas.push({...cilindro([0,.03,z],.332,.36,.009,"#523623"),canaLabrada:true});
  // El montaje en manos sustituye la última pieza por el trinche articulado.
  piezas.push(barra([.30,-.39,.35],[.21,-.27,.79],.075,metal));
  return piezas;
}

function campana3d(): Pieza[] {
  // El borde se repliega hacia el fondo para cerrar la chapa sin tapar la boca.
  const seccion=(y:number,rx:number,rz:number)=>Array.from({length:24},(_,i):Vector=>{
    const a=i*Math.PI/12;
    const curva=(v:number)=>Math.sign(v)*Math.abs(v)**.42;
    return [rx*curva(Math.cos(a)),y,.49+rz*curva(Math.sin(a))];
  });
  const cuerpo=pielDeAnillos([seccion(.47,.26,.235),seccion(.42,.31,.269),seccion(.1,.365,.32),
    seccion(-.21,.42,.39),seccion(-.465,.482,.445),seccion(-.49,.488,.451),
    seccion(-.5,.476,.438),seccion(-.493,.452,.41),seccion(-.18,.382,.344),
    seccion(.11,.317,.282),seccion(.425,.246,.201)],"#68717b");
  cuerpo.bordePabellon=6;
  cuerpo.pulido=true;
  cuerpo.sombraAros=[.68,.76,.86,.9,1,1.28,1.35,.6,.31,.13,.05];
  return [cuerpo,caja(0,.299,.73,.225,.225,.073,negro),
    cilindro([0,.30,.8],.089,.062,.091,metal),cilindro([0,.30,.89],.041,.028,.067,metal),
    barra([-.114,.30,.959],[.114,.30,.959],.052,metal)];
}

function timbales3d():Pieza[]{
  const piezas=[...tripode(),cilindro([0,0,.05],.014,.025,.684,metal),
    cilindro([0,0,.42],.022,.04,.036,negro),barra([-.28,0,.61],[.27,0,.61],.028)];
  for(const [x,r] of [[-.24,.203],[.23,.216]]){
    const ry=r*1.16/.63;
    const aro=(z:number,f:number,h:number,color:string):Pieza=>({
      ...cilindro([x,.05,z],r*f,ry*f,h,color),aroConga:true,radioInterior:.923
    });
    const casco=cilindro([x,.05,.577],r,ry,.135,"#c79a54");
    casco.anilloSuave=casco.ladosCilindro;
    casco.ladosCilindro=undefined;
    casco.pulido=true;
    piezas.push(casco,aro(.57,1.014,.009,metal),aro(.712,1.035,.023,metal),
      cilindro([x,.05,.735],r*.955,ry*.955,.008,"#ebdcca"));
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      const u=x+r*1.037*Math.cos(a), v=.05+ry*1.037*Math.sin(a);
      piezas.push(cilindro([u,v,.604],.013,.023,.034,metal),
        cilindro([u,v,.638],.006,.011,.077,metal),
        cilindro([u,v,.711],.012,.022,.024,metal),
        cilindro([u,v,.735],.008,.014,.005,"#39404a"));
    }
  }
  piezas.push(barra([0,0,.68],[0,.33,.857],.019),barra([0,.33,.857],[0,.33,.932],.019),
    // La boca mira al timbalero, que la golpea; el público ve el costado y el fondo de la campana.
    ...campana3d().map(p=>({...p,vertices:p.vertices.map(([x,y,z]):Vector=>{
      const [u,v]=giroZ([x*.183,y*.38,0],150);
      return [u,.16+v,.874+z*.118];
    })})));
  return piezas;
}

function monitoreo3d():Pieza[]{
  const cuerpo=caja(0,0,.027,.82,.76,.373,"#202731");
  cuerpo.pintura=true;
  cuerpo.superficie="inEar";
  const piezas=[cuerpo];
  for(const lado of [-1,1]){
    const x=lado*.33;
    for(const y of [-.28,.28]) piezas.push(cilindro([x,y,0],.033,.033,.027,negro));
    piezas.push(cilindro([x,.25,.4],.033,.033,.035,metal),
      cilindro([x,.25,.435],.026,.026,.051,negro));
    const antena=cilindro([x,.25,.486],.015,.015,.494,"#20242b",false,.69);
    antena.material="goma";
    for(const v of antena.vertices.slice(16)){v[0]+=lado*.102;v[1]+=.061;}
    piezas.push(antena);
  }
  return piezas;
}

function campana(): Pieza[] {
  const cuerpo = caja(0, 0, 0, 1, 0.97, 0.85, "#535769");
  for (const v of cuerpo.vertices) if (v[1] > 0) v[0] *= 0.64;
  return [cuerpo, caja(0, -0.491, 0.108, 0.82, 0.022, 0.58, "#141820"), caja(0, 0.27, 0.85, 0.23, 0.27, 0.15, metal)];
}

function saxofon(enManos = false, detalle = false): Pieza[] {
  // La boquilla es la misma en los dos modelos: la séptima pieza del saxo en las manos.
  if (detalle) return [...(enManos ? [saxofon(true)[6]] : []), ...saxofon3d(enManos)];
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
  if(enManos){
    // El pico se aplana entre los labios y se ensancha hacia el tudel.
    // La escala vertical del saxo difiere de las dos escalas horizontales.
    const secciones=[[-.017,.026,.005],[0,.030,.006],[.033,.034,.012],[.082,.04,.019],[.11,.043,.021]];
    piezas.push(pielDeAnillos(secciones.map(([avance,ancho,alto])=>
      Array.from({length:16},(_,j):Vector=>{
        const t=j*Math.PI/8, u=ancho*Math.cos(t);
        const caida=.06*(Math.max(0,avance)/.11)**1.55;
        return [-.35+avance/1.1-.74*u,-.11+avance+.67*u,.95-caida+alto*Math.sin(t)];
      })),negro));
  } else piezas.push(barra([-0.25, 0, 0.89], [-0.35, -0.11, 0.95], 0.095, negro));
  piezas.push(cilindro([0.24, -0.20, 0.29], 0.091, 0.093, 0.22, dorado, false, 2.55),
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
    case "pa": case "sub": case "monitor": return altavoz(elemento.tipo, elemento.ancho, elemento.alto);
    case "bateria": return bateria();
    case "bateriaCompacta": case "bateriaMalla": return bateriaElectronica(elemento.tipo === "bateriaMalla", elemento.modeloComercial === "Roland TD-17KVX2");
    case "pad": return multipad();
    case "guitarra": case "bajo": return guitarra(elemento.tipo === "bajo");
    case "pianoCola": return pianoCola();
    case "teclado": return teclado();
    case "voz": return elemento.modeloComercial ? microfono("voz", elemento.modeloComercial) : [barra([0, 0, 0.04], [0, 0, 0.70], 0.040),
      ...haciaElCantante([barra([0, 0, 0.70], [-0.06, -0.28, 0.94], 0.043), barra([-0.06, -0.29, 0.933], [-0.067, -0.46, 0.961], 0.102, "#a3c9d8")]),
      ...[[-0.44, -0.24, 0.025], [0.44, -0.24, 0.025], [0, 0.46, 0.025]].map(p => ({ ...barra([0, 0, 0.065], p as Vector, 0.047, chasis), pata: true }))];
    case "congas": return elemento.musico?.postura === "sentado" ? congas(false) : congasEnParal(elemento.alto);
    case "percusion": case "congasTres": return congas(elemento.tipo === "congasTres");
    case "bongo": return bongo();
    case "campana": return campana();
    case "acordeon": return elemento.modeloComercial === "HOHNER Corona III" ? acordeonCorona() : instrumentoRegional(elemento.tipo);
    case "cajaVallenata": case "timbales": case "guacharaca": return instrumentoRegional(elemento.tipo);
    case "trompeta": case "trombon": return viento(elemento.tipo === "trombon");
    case "saxofon": return saxofon();
    case "micInstrumento": case "micJirafaCorta": case "micAereo": case "micPinza": case "micInalambrico": return microfono(elemento.tipo, elemento.modeloComercial);
    case "parLed": case "beam": case "wash": case "blinder": case "barraLed": return luminaria(elemento.tipo);
    // Elipsoidal: lámpara atrás, tubo angosto, portalente delantero y horquilla.
    case "leko": return [caja(0, 0.08, 0, 0.6, 0.3, 0.1, negro),
      ...[-0.36, 0.36].map(x => barra([x, 0.08, 0.08], [x, 0.08, 0.64], 0.07, chasis)),
      cilindro([0, 0.5, 0.62], 0.34, 0.30, 0.30, negro, true, 0.8), cilindro([0, 0.2, 0.62], 0.24, 0.20, 0.34, chasis, true),
      cilindro([0, -0.17, 0.62], 0.36, 0.30, 0.30, negro, true), cilindro([0, -0.48, 0.62], 0.28, 0.23, 0.02, "#e8d9a8", true, 0.96, 0.5)];
    // Seguidor: cañón largo sobre un pie con trípode.
    case "seguidor": return [...[[-0.46, -0.3], [0.46, -0.3], [0, 0.34]].map(([x, y]) => barra([x, y, 0.03], [0, 0, 0.22], 0.05, chasis)),
      barra([0, 0, 0.18], [0, 0, 0.74], 0.07, chasis),
      cilindro([0, 0.38, 0.84], 0.30, 0.11, 0.78, "#252e41", true), cilindro([0, 0.5, 0.84], 0.36, 0.13, 0.12, negro, true),
      cilindro([0, -0.40, 0.84], 0.34, 0.12, 0.08, negro, true), cilindro([0, -0.48, 0.84], 0.26, 0.09, 0.02, "#e8d9a8", true, 0.96, 0.5)];
    case "maquinaHumo": return [caja(0, 0.04, 0, 0.94, 0.9, 0.74, chasis), caja(0, 0.04, 0.74, 0.5, 0.1, 0.26, negro),
      cilindro([0, -0.40, 0.4], 0.2, 0.2, 0.1, metal, true, 0.8), cilindro([0, -0.49, 0.4], 0.1, 0.1, 0.01, negro, true)];
    // Consola sobre su mesa: tablero, faders y dos pantallas al fondo.
    case "consolaLuces": return [...[-0.46, 0.46].flatMap(x => [-0.42, 0.42].map(y => barra([x, y, 0], [x, y, 0.66], 0.04, chasis))),
      caja(0, 0, 0.66, 1, 1, 0.05, chasis), caja(0, -0.06, 0.71, 0.86, 0.76, 0.1, negro),
      ...[-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map(x => caja(x, -0.22, 0.81, 0.05, 0.16, 0.02, "#b4a6ff")),
      ...[-0.22, 0.22].map(x => caja(x, 0.28, 0.81, 0.38, 0.06, 0.19, "#3f8fb4"))];
    case "inEar": return [caja(0, 0, 0, 0.82, 0.76, 0.4, negro), caja(0, -0.385, 0.13, 0.49, 0.03, 0.14, "#578291"),
      caja(0, -0.402, 0.166, 0.32, 0.017, 0.058, "#75d2b1", 0.28),
      ...[-0.33, 0.33].map(x => barra([x, 0.25, 0.36], [x * 1.3, 0.32, 0.98], 0.037, chasis))];
    case "bombo": case "bomboAlto": {
      const alto = elemento.tipo === "bomboAlto";
      const z = alto ? 0.69 : 0.51, radio = alto ? 0.26 : 0.41;
      return [cilindro([0, 0.43, z], 0.46, radio, 0.85, "#813d37", true),
        cilindro([0, -0.425, z], 0.48, radio * 1.01, 0.04, metal, true),
        cilindro([0, -0.466, z], 0.422, radio * 0.91, 0.01, "#dbcab7", true),
        ...[-0.31, 0.31].flatMap(x => [
          barra([x, 0.18, z - radio * 0.66], [x * 1.24, 0.25, 0.035], 0.04),
          visibleEnPlanta(cilindro([x * 1.24, .25, 0], .035, .035, .041, negro), "soporte"),
        ])];
    }
    case "tom": case "tomPiso": case "redoblante": case "redoblanteAlto": case "timbalSolo": {
      const sobreMesa = elemento.tipo === "tom";
      const tomPiso = elemento.tipo === "tomPiso";
      const base = sobreMesa ? 0.04 : tomPiso ? 0.32 : 0.76;
      const cuerpo = elemento.tipo === "timbalSolo" ? dorado : elemento.tipo.startsWith("redoblante") ? metal : "#884736";
      return [cilindro([0, 0, base], 0.46, 0.46, 0.94 - base, cuerpo), cilindro([0, 0, 0.94], 0.49, 0.49, 0.043, metal),
        cilindro([0, 0, 0.984], 0.451, 0.451, 0.016, "#e2d1b7"),
        ...(sobreMesa ? [] : tomPiso ? [[-0.34, -0.27], [0.34, -0.27], [0, 0.40]].flatMap(([x, y]) => [
          barra([x, y, 0.045], [x, y, 0.60], 0.033),
          visibleEnPlanta(cilindro([x,y,0], .032, .032, .054, negro), "soporte"),
        ])
          : [...tripode(), barra([0, 0, 0.06], [0, 0, base], 0.037)])];
    }
    case "platillo": case "hiHat": {
      const hiHat = elemento.tipo === "hiHat";
      return [...tripode(), barra([0, 0, 0.07], [0, 0, 0.97], 0.033),
        cilindro([0, 0, 0.92], 0.46, 0.46, 0.026, dorado, false, 0.94),
        cilindro([0, 0, hiHat ? 0.881 : 0.948], hiHat ? 0.447 : 0.15, hiHat ? 0.447 : 0.15, 0.028, "#d4b371", false, 0.85)];
    }
    case "cajon": return cajonPeruano();
    case "tamborAlegre": return [cilindro([0, 0, 0.02], 0.28, 0.28, 0.89, "#9a5338", false, 1.55),
      cilindro([0, 0, 0.912], 0.48, 0.48, 0.067, "#8c7465"), cilindro([0, 0, 0.980], 0.433, 0.433, 0.02, "#ead2aa"),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = i * Math.PI / 4;
        const x = Math.cos(a), y = Math.sin(a);
        return [barra([x * 0.36, y * 0.36, 0.46], [x * 0.44, y * 0.44, 0.92], 0.025, "#d6bf8c"),
          barra([x * 0.34, y * 0.34, 0.43], [x * 0.42, y * 0.42, 0.62], 0.063, "#68432d")];
      }).flat()];
    // El modelo está en metros: se divide por las medidas de catálogo para que siga el tamaño del elemento.
    case "toys": return percusionMenor().map(p => ({ ...p, vertices: p.vertices.map(([x, y, z]): Vector => [x / .42, y / .28, z / .17]) }));
    case "djembe": case "cortinilla": {
      const djembe = elemento.tipo === "djembe", [ancho, fondo, alto] = djembe ? MEDIDAS_DJEMBE : MEDIDAS_CORTINILLA;
      return (djembe ? djembeConBase() : cortinillaConBase()).map(p => ({ ...p, vertices: p.vertices.map(([x, y, z]): Vector => [x / ancho, y / fondo, z / alto]) }));
    }
    case "cabezoteBajo": case "gabineteBajo": case "ampliGuitarra": return amplificacion(elemento.tipo);
    case "alfombra": return [caja(0, 0, 0, 1, 1, 0.25, "#1f2935"), caja(0, 0, 0.25, 0.97, 0.97, 0.21, "#334154")];
    case "pistaBaile": {
      // Módulos de madera de cerca de 1 m en dos tonos, dentro de un perfil de aluminio.
      const base = caja(0, 0, 0, 1, 1, 1, "#8f969c"), borde = [.05 / elemento.ancho, .05 / elemento.fondo].map(b => Math.min(.1, b));
      const [bx, by] = [.5 - borde[0], .5 - borde[1]];
      const marco = base.vertices.push([-bx, -by, 1], [bx, -by, 1], [bx, by, 1], [-bx, by, 1]) - 4;
      base.caras = [...carasCubo.filter(c => c !== carasCubo[1]), ...[0, 1, 2, 3].map(i => [4 + i, 4 + (i + 1) % 4, marco + (i + 1) % 4, marco + i])];
      const nx = Math.max(1, Math.min(30, Math.round(elemento.ancho))), ny = Math.max(1, Math.min(30, Math.round(elemento.fondo)));
      const tonos = ["#a9794a", "#8a5c36"].map((color): Pieza => ({ color, brillo: 0, material: "madera", vertices: [], caras: [] }));
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const { vertices, caras } = tonos[(i + j) % 2], x = (k: number) => bx * (2 * k / nx - 1), y = (k: number) => by * (2 * k / ny - 1);
        const k = vertices.push([x(i), y(j), 1], [x(i + 1), y(j), 1], [x(i + 1), y(j + 1), 1], [x(i), y(j + 1), 1]) - 4;
        caras.push([k, k + 1, k + 2, k + 3]);
      }
      return [base, ...tonos.filter(t => t.caras.length)];
    }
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
      if (elemento.pantalla) {
        // Los módulos llegan hasta el borde: la pantalla mide justo lo que suman.
        const { columnas, filas } = elemento.pantalla, junta = .003, piezas: Pieza[] = [marco];
        for (let j = 0; j < filas; j++) for (let i = 0; i < columnas; i++) {
          const modulo = { ...panel, x: (i + .5) / columnas - .5, z: (j + .5) / filas, radioX: .5 / columnas, radioZ: .5 / filas, color: "#17202b" };
          const [borde, pixeles] = superficieAltavoz(modulo, [{ ...modulo, radioX: modulo.radioX - junta / elemento.ancho, radioZ: modulo.radioZ - junta / elemento.alto, color: "#1c2c40" }]);
          piezas.push(borde, { ...pixeles, brillo: .08, moduloLed: j * columnas + i, zonaLed: zonaDeImagen(elemento.pantalla, i, filas - 1 - j) });
        }
        return piezas;
      }
      const piezas = [marco, ...superficieAltavoz(panel, [{ ...panel, radioX: .474, radioZ: .475 }]).slice(0, -1)];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
        const nivel = Math.sin(i * 0.39 + j * 0.67) ** 4;
        const color = "#" + [21 + 16 * nivel, 37 + 33 * nivel, 56 + 48 * nivel]
          .map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
        const modulo = { ...panel, x: (i - 5.5) * .079, z: (j + .5) * .19 + .025, radioX: .0395, radioZ: .095, color: "#17202b" };
        const [junta, pixeles] = superficieAltavoz(modulo, [{ ...modulo, radioX: .0386, radioZ: .093, y: -.5075, color }]);
        piezas.push(junta, { ...pixeles, brillo: .08, moduloLed:j*12+i });
      }
      return piezas;
    }
    case "truss": return truss(elemento);
    case "luz": return [caja(0, 0, 0, 0.9, 0.9, 0.93, chasis), cilindro([0, -0.46, 0.51], 0.32, 0.30, 0.08, "#7acde8", true, 0.98, 0.52)];
    case "tarima": {
      const base = caja(0, 0, 0, 1, 1, .96, "#20293b");
      const piso = caja(0, 0, .96, 1, 1, .04, "#566377");
      // El pintor ordena por profundidad media. Una cara única tapa los pies y
      // soportes del fondo cuando la cámara mira la tarima de lado.
      base.caras = base.caras.filter(c => c !== carasCubo[1]);
      piso.caras = piso.caras.filter(c => c !== carasCubo[0] && c !== carasCubo[1]);
      const nx = Math.min(16, Math.ceil(elemento.ancho / .22));
      const ny = Math.min(16, Math.ceil(elemento.fondo / .22));
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const k = piso.vertices.push([i / nx - .5, j / ny - .5, 1]) - 1;
        if (i && j) piso.caras.push([k - nx - 2, k - nx - 1, k, k - 1]);
      }
      return [base, piso];
    }
    case "caja": case "di": case "energia": return conexiones(elemento.tipo);
    default: return [caja(0, 0, 0, 1, 1, 1, "#516373"), caja(0, -0.501, 0.43, 0.45, 0.012, 0.19, "#9ecda0")];
  }
}

function saxofonEnParal(tenor: boolean, detalle = false): Pieza[] {
  const altura = tenor ? .78 : .65;
  const apoyo: Vector = [.032, -.006, .19 + altura * .09];
  return [
    ...saxofon(false, detalle).map(p => visibleEnPlanta({ ...p, vertices: p.vertices.map(([x,y,z]): Vector => [x*.35,y*.29,.19+z*altura]) })),
    barra([0,0,.024], apoyo, .022, chasis),
    ...[[-.17,-.11],[.17,-.11],[0,.18]].map(([x,y]) => visibleEnPlanta(barra([0,0,.075],[x,y,.014],.021,metal),"soporte")),
  ];
}

function modeloMedido(elemento: Elemento, detalle = false): Pieza[] | undefined {
  if (elemento.tipo === "saxofonista") return saxofonEnParal(elemento.saxo === "tenor");
  if (esDBR12(elemento)) return yamahaDBR12(elemento);
  if (elemento.tipo === "lineArray" && elemento.arreglo) return piezasLineArray(elemento.arreglo);
  const referencia = referenciaDeEquipo(elemento);
  const modelo = referencia?.modelo;
  if (modelo === "yamaha" || modelo === "dw") return kitDeRider(modelo, elemento, detalle);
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
type MontajeMusical = ReturnType<typeof montarMusico> | ReturnType<typeof figuraDeOrquesta> | ReturnType<typeof figuraSaxofonista>;
type ModeloLocal = { clave: string; piezas: Pieza[]; musico?: MontajeMusical; huellas?: Huella[] };
const cacheBase = new WeakMap<Elemento, ModeloLocal>();
const cacheCurvas = new WeakMap<Elemento, ModeloLocal>();
const plantaDeHerrajes = new Set<Elemento["tipo"]>(["basePlatillo", "baseHiHat", "baseRedoblante", "baseTeclado", "baseCongas",
  "baseGuitarra", "pedalBombo", "pedalSustain", "mesaPercusion", "voz", "micAereo", "micInstrumento", "micJirafaCorta"]);

/** Una cabeza móvil o un PAR colgado queda con su base arriba, contra la estructura. */
const invertida = (e: Elemento) => Boolean(e.colgadoDe) && (e.tipo === "beam" || e.tipo === "wash" || e.tipo === "parLed" || e.tipo === "leko");

/** Altura del equipo cuando se toca sentado. El atril del bongó baja a su mínimo usual; las congas van sin
 *  soporte, en el piso; a su altura de pie taparían la cara y el codo quedaría por encima del hombro. */
const altoSentado: Partial<Record<Elemento["tipo"], number>> = { bongo: .80, congas: .80, congasTres: .80, percusion: .86 };
/** De pie, estos equipos van en un soporte que se ajusta a quien los toca. */
const soporteRegulable: Partial<Record<Elemento["tipo"], number>> = { pad: 1.11, timbales: 1.43, bongo: 1.0, congas: 1.1 };
/** Sentado, el soporte baja a la medida del músico: antebrazo casi a nivel y muslos libres por debajo. */
const ALTO_TECLADO_SENTADO = .82, SOPORTE_TECLADO_SENTADO = .66;
const alturaDeUso = (e: Elemento): Elemento => {
  // Los músicos bajitos bajan el soporte; los altos usan la misma medida.
  const talla = Math.max(.72, Math.min(1, (e.musico?.estatura ?? estaturaInicial) / estaturaInicial));
  if (e.musico?.postura !== "sentado") {
    const regulable = soporteRegulable[e.tipo];
    return regulable && talla < 1 ? { ...e, alto: Math.min(e.alto, regulable * talla) } : e;
  }
  const tope = altoSentado[e.tipo];
  if (tope !== undefined) return referenciaDeEquipo(e)?.modelo === "lp290b" ? { ...e, alturaSoporte: Math.min(e.alturaSoporte ?? .20, .035) } : { ...e, alto: Math.min(e.alto, tope * talla) };
  if (e.tipo !== "teclado") return e;
  const s = Math.max(.72, Math.min(1.1, (e.musico.estatura ?? estaturaInicial) / estaturaInicial));
  // Un modelo con ficha mide solo el cuerpo: lo que baja es su soporte.
  return referenciaDeEquipo(e)?.modelo === "montage" ? { ...e, alturaSoporte: Math.min(e.alturaSoporte ?? .84, SOPORTE_TECLADO_SENTADO * s) } : { ...e, alto: Math.min(e.alto, ALTO_TECLADO_SENTADO * s) };
};

const vectoresDe = (j: Juntas) => [...j.hombros, ...j.codos, ...j.muñecas, j.boca, j.coronilla, j.frente, j.pelvis];
/** Las piezas del cuerpo quedan como respaldo: el visor realista pone en su lugar a la persona modelada. */
function marcarFigura(montaje?: { cuerpo: Pieza[]; manos: Pieza[]; instrumento: Pieza[]; asiento?: Pieza[]; juntas?: Juntas }, correas?: (b: Busto) => Pieza[]) {
  if (!montaje?.juntas) return;
  // Copia sin enlaces de vuelta: las piezas se siguen pudiendo comparar y guardar como texto.
  const juntas = { ...montaje.juntas, apariencia: aparienciaCompleta(montaje.juntas.apariencia), zapatos: montaje.juntas.zapatos.map(p => ({ ...p })), manos: montaje.juntas.manos.map(m => m.map(p => ({ ...p }))) };
  const figura = { juntas, instrumento: montaje.instrumento };
  // La función no hace parte de los datos: dos figuras iguales se siguen comparando iguales.
  if (correas) Object.defineProperty(figura, "correas", { value: correas });
  for (const p of [...montaje.cuerpo, ...montaje.manos]) p.figura = figura;
}

function modeloLocal(original: Elemento, mostrarMusicos = true, detalle = false): ModeloLocal {
  const cache = detalle ? cacheCurvas : cacheBase, visible = musicoVisible(original, mostrarMusicos);
  let elemento = visible ? alturaDeUso(comoGuitarra(original)) : comoGuitarra(original);
  if (visible && elemento.tipo === "saxofonista" && elemento.musico?.estatura) {
    const k = elemento.musico.estatura / elemento.alto;
    elemento = { ...elemento, alto: elemento.musico.estatura, ancho: elemento.ancho*k, fondo: elemento.fondo*k };
  }
  const { ancho, fondo, alto, alturaSoporte, referencia } = elemento;
  const clave = [acusticaDePie(elemento), ancho, fondo, alto, alturaSoporte, original.tipo, elemento.tipo, referencia, elemento.modeloComercial, elemento.saxo, JSON.stringify(elemento.musico), JSON.stringify(elemento.arreglo), JSON.stringify(elemento.pantalla), visible, invertida(elemento)].join("|");
  const personalizar = (modelo: ModeloLocal) => {
    const ajuste = elemento.musico?.interpretacion, m = modelo.musico;
    if (!m || !ajuste) return;
    if (ajuste.fase !== undefined) m.juntas.fase = ajuste.fase;
    if (ajuste.complexion || ajuste.avance || (elemento.tipo === "trompeta" && ajuste.fase !== undefined))
      m.juntas.torsoPersonalizado = true;
    ajustarManos(m.juntas, ajuste);
    if (ajuste.micro && elemento.tipo !== "voz") modelo.piezas.push(...microDeReferencia(m.juntas,ajuste,m.instrumento));
  };
  let registro = cache.get(original);
  if (!registro || clave !== registro.clave) {
    const { tipo, musico } = elemento;
    if (esDeOrquesta(tipo)) {
      const montaje = visible ? figuraDeOrquesta(elemento, detalle) : undefined;
      const instrumento = montaje?.instrumento ?? instrumentoEnParal(elemento, detalle);
      const correas = detalle && montaje && acusticaDePie(elemento) ? correasMusico(elemento, montaje.instrumento, montaje.cuerpo) : [];
      registro = { clave, piezas: montaje ? [...instrumento, ...montaje.asiento, ...montaje.cuerpo, ...montaje.manos, ...correas] : instrumento, musico: montaje };
      personalizar(registro);
      marcarFigura(montaje, correas.length && montaje ? b => correasMusico(elemento, montaje.instrumento, montaje.cuerpo, b) : undefined);
      cache.set(original, registro);
      return registro;
    }
    if (tipo === "saxofonista" && visible) {
      const montaje = figuraSaxofonista(elemento, saxofon(true, detalle),detalle);
      registro = { clave, piezas: [...montaje.cuerpo, ...montaje.manos, ...montaje.correa, ...montaje.instrumento], musico: montaje };
      personalizar(registro);
      marcarFigura(montaje, b => correaCuello(montaje.ojal, montaje.juntas.s, b));
      cache.set(original, registro);
      return registro;
    }
    if (tipo === "saxofon" && visible) {
      // El saxofón suelto toma la figura del saxofonista, con la estatura elegida.
      const base = medidasIniciales("saxofonista"), talla = (musico?.estatura ?? estaturaInicial) / estaturaInicial;
      const montaje = figuraSaxofonista({ ...elemento, ancho: base.ancho * talla, fondo: base.fondo * talla, alto: base.alto * talla }, saxofon(true, detalle),detalle);
      registro = { clave, piezas: [...montaje.cuerpo, ...montaje.manos, ...montaje.correa, ...montaje.instrumento], musico: montaje };
      personalizar(registro);
      marcarFigura(montaje, b => correaCuello(montaje.ojal, montaje.juntas.s, b));
      cache.set(original, registro);
      return registro;
    }
    const medido = detalle && tipo === "lineArray" && elemento.arreglo ? piezasLineArray(elemento.arreglo, true)
      : tipo === "saxofonista" ? saxofonEnParal(elemento.saxo === "tenor", detalle) : modeloMedido(elemento, detalle);
    // Ya vienen en metros, como el truss: no se escalan.
    const estructura = piezasDeEstructura(elemento, medidas => truss(medidas, detalle)) ?? piezasDeEfecto(elemento) ?? piezasDeVideo(elemento);
    let formasBase = () => formas(elemento);
    if (detalle && tipo === "truss") formasBase = () => truss(elemento, true);
    if (detalle && tipo === "saxofon") formasBase = () => saxofon(false, true);
    if(detalle && (tipo==="bongo" || tipo==="tamborAlegre" || tipo==="cajaVallenata"))
      formasBase=()=>percusionRegional(tipo,[ancho,fondo,alto]);
    if(detalle && tipo==="guacharaca") formasBase=guacharaca3d;
    if(detalle && tipo==="timbales") formasBase=timbales3d;
    if(detalle && tipo==="campana") formasBase=campana3d;
    if(detalle && tipo==="inEar") formasBase=monitoreo3d;
    if(detalle && tipo==="monitor") formasBase=()=>monitorDetallado(ancho,alto);
    if(detalle && tipo==="pianoCola") formasBase=()=>pianoCola(true);
    if(detalle && tipo==="teclado" && !medido) formasBase=()=>teclado(true);
    if(detalle && tipo==="acordeon") formasBase=()=>acordeonCorona(true);
    if (tipo==="congas" || tipo==="congasTres" || tipo==="percusion") formasBase=()=>tipo==="congas" && musico?.postura!=="sentado" ? congasEnParal(alto,detalle) : congas(tipo==="congasTres",detalle);
    if (tipo === "guitarra" || tipo === "bajo") formasBase = () => guitarra(tipo === "bajo", !visible, detalle, esPequena(original.tipo) ? original.tipo : undefined, elemento.modeloComercial);
    if (visible && tipo === "trompeta") formasBase = () => detalle ? metalDeViento(false) : viento(false,false).map(p => {
      // La versión sencilla junta los tubos igual que la detallada.
      const xs = p.vertices.map(v => v[0]), min = Math.min(...xs), max = Math.max(...xs), corre = (x: number) => Math.abs(x) > .1 ? x * (TUBOS_JUNTOS - 1) : 0;
      return { ...p, vertices: p.vertices.map(([x, y, z]): Vector => [x + corre(max - min < .28 ? (min + max) / 2 : x), y, z]) };
    });
    if (!visible && detalle && tipo === "trompeta") formasBase = () => viento(false,true,true);
    if (detalle && tipo === "trombon") formasBase = () => metalDeViento(true);
    if (tipo === "bateria" && !medido) formasBase = () => bateria(detalle, !musico);
    if ((musico || detalle) && (tipo === "bateriaMalla" || tipo === "bateriaCompacta") && !medido)
      formasBase = () => bateriaElectronica(tipo === "bateriaMalla", elemento.modeloComercial === "Roland TD-17KVX2", !musico, detalle);
    let instrumento = medido ?? estructura ?? formasBase().map(pieza => tipo === "truss" ? pieza : {
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [x * ancho, y * fondo, z * alto]),
    });
    // Media vuelta sobre el eje que mira al público: la lente sigue al frente y las caras conservan su orientación.
    if (invertida(elemento)) instrumento = instrumento.map(pieza => ({
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [-x, y, alto - z]),
    }));
    if (detalle) instrumento = instrumento.map(p => {
      if (!p.pata) return p;
      const medio = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length), [x, y] = medio(p.vertices.slice(4));
      return { ...tramo(medio(p.vertices.slice(0, 4)), [x, y, .0125], .011, .0125, p.color), planta: p.planta };
    });
    for (const pieza of instrumento) {
      const acabado = acabados.get(pieza.color);
      if (acabado) pieza.material = acabado;
    }
    if (elemento.modeloComercial) acabadoReferencia(elemento.modeloComercial,instrumento);
    if(detalle && (tipo==="voz" || tipo==="micInalambrico" || tipo==="micInstrumento" || tipo==="micAereo"))
      instrumento=vestirMicrofono(elemento,instrumento);
    if(detalle && tipo==="pad" && !medido){
      marcoPanel(instrumento[0], [-.485,-.4205,-.1595,-.1305,.1305,.1595,.4205,.485].map(x=>x*ancho),
        [-.455,-.389,-.211,-.184,-.006,.021,.199,.213,.421,.455].map(y=>y*fondo));
      instrumento[1]={...caja(0,.317*fondo,.97*alto,.88*ancho,.208*fondo,.017*alto,"#242b32"),superficie:"multipad"};
      for(const pad of instrumento.slice(-9)) pad.superficie="pad";
    }
    if (tipo === "micAereo" && !medido) {
      // Añadir al final para conservar los índices de cápsula y conector.
      for (const [x,y] of [[-.44,-.25],[.44,-.25],[0,.44]])
        instrumento.push(visibleEnPlanta(cilindro([x*ancho,y*fondo,0],.018,.018,.014*alto,negro),"soporte"));
    }
    // Las teclas quedan del lado del intérprete, en el fondo local, con músico o sin él.
    if (tipo === "teclado") instrumento = instrumento.map(pieza => ({
      ...pieza, vertices: pieza.vertices.map(([x, y, z]): Vector => [-x, -y, z]),
    }));
    const montaje = tipo !== "saxofonista" && (visible || (musico && esBateria(tipo)))
      ? montarMusico(elemento, instrumento, Boolean(medido) && tipo !== "bateria", detalle) : undefined;
    // Resolver la profundidad del mango entre los dedos sin modificar las cotas de la baqueta.
    const baquetas = montaje?.baquetas.map(p=>{
      if (!detalle || !p.anilloSuave) return p;
      const n = p.anilloSuave;
      const a = p.vertices.slice(0,n), b = p.vertices.slice(-n);
      const filas = [0,.38,.68,.8,.86,.89,.92,.95,.98,1].map(t=>
        a.map((v,j)=>sumar(v,escalar(restar(b[j],v),t))));
      return pielDeAnillos(filas,p.color);
    }) ?? [];
    const correas=detalle && visible && montaje ? correasMusico(elemento,montaje.instrumento,montaje.cuerpo) : [];
    const piezas = montaje ? [...montaje.instrumento, ...montaje.asiento,
      ...(visible ? [...montaje.cuerpo, ...montaje.manos, ...baquetas,...correas] : [])] : instrumento;
    const paso=detalle && visible && movimiento(elemento);
    if(paso && montaje) balancear(paso,piezas,montaje.cuerpo,[...montaje.manosCentro,...montaje.contactos,...vectoresDe(montaje.juntas)]);
    registro = { clave, piezas, musico: visible ? montaje : undefined };
    personalizar(registro);
    if(visible) marcarFigura(montaje,correas.length && montaje ? b=>correasMusico(elemento,montaje.instrumento,montaje.cuerpo,b) : undefined);
    cache.set(original, registro);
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

export function montajeMusico(elemento: Elemento, mostrarMusicos = true, detalle = false) {
  return musicoVisible(elemento, mostrarMusicos) ? modeloLocal(elemento, mostrarMusicos, detalle).musico : undefined;
}

export function limitesMontaje(elemento: Elemento, giro = 0, mostrarMusicos = true) {
  const { piezas } = modeloLocal(elemento, mostrarMusicos, musicoVisible(elemento, mostrarMusicos));
  return limitesPiezas(giro === 0 ? piezas : piezas.map(p => ({ ...p, vertices: p.vertices.map(v => giroZ(v, giro)) })));
}

export function usaProyeccionMusico(e: Elemento, mostrarMusicos = true) {
  if (e.tipo === "pianoCola") return true;
  if (e.tipo === "saxofonista") return !musicoVisible(e, mostrarMusicos);
  return musicoVisible(e, mostrarMusicos) || Boolean(e.musico && (esBateria(e.tipo) || ["guitarra","vihuela","requinto","banjo","bajo","trompeta"].includes(e.tipo)));
}

export function proyeccionesDelMontaje(elemento: Elemento, mostrarMusicos = true) {
  const { piezas, musico } = modeloLocal(elemento, mostrarMusicos, musicoVisible(elemento, mostrarMusicos));
  return piezas.map(p => ({
    puntos: contornoSuperior(p.vertices), color: p.color, z: limitesPiezas([p]).max[2],
    humano: musico?.cuerpo.includes(p) || musico?.manos.includes(p),
  })).filter(p => p.puntos.length >= 3).sort((a,b) => a.z - b.z);
}

export function huellasDeEquipo(elemento: Elemento, mostrarMusicos = true): Huella[] {
  const registro = modeloLocal(elemento, mostrarMusicos, musicoVisible(elemento, mostrarMusicos));
  registro.huellas ??= registro.piezas.filter(pieza => registro.musico || pieza.planta || plantaDeHerrajes.has(elemento.tipo)).map(pieza => ({
    vertices: contornoSuperior(pieza.vertices), soporte: pieza.planta === "soporte" || plantaDeHerrajes.has(elemento.tipo),
  })).filter(huella => huella.vertices.length > 2).sort((a, b) => Number(b.soporte) - Number(a.soporte));
  return registro.huellas;
}

export function piezasLocales(elemento: Elemento, mostrarMusicos = true, vista3d = true): Pieza[] {
  const curvas = vista3d && (esDeOrquesta(elemento.tipo) || ["timbales","campana","guacharaca","inEar","trompeta","trombon","saxofon","saxofonista","voz","micInalambrico","micInstrumento","micAereo","cajaVallenata","tamborAlegre","bongo","monitor","guitarra","bajo","congas","congasTres","percusion","bateria","teclado","pianoCola","acordeon","bateriaMalla","bateriaCompacta","pad"].includes(elemento.tipo));
  const estructura = elemento.tipo === "truss" || elemento.tipo === "lineArray";
  const base = modeloLocal(elemento, mostrarMusicos, curvas || (vista3d && (estructura || musicoVisible(elemento,mostrarMusicos)))).piezas;
  const gabinete = vista3d && !esDBR12(elemento) && ["pa","sub","ampliGuitarra","gabineteBajo","cabezoteBajo"].includes(elemento.tipo);
  return gabinete ? vestirGabinete(elemento,base) : base;
}

export function equipo(elemento: Elemento, mostrarMusicos = true, vista3d = false): Pieza[] {
  // Mismas operaciones que sumar(giroZ(punto, giro), posición), con el seno y el coseno calculados una vez.
  const radianes = elemento.giro * Math.PI / 180, coseno = Math.cos(radianes), seno = Math.sin(radianes);
  const { x, y, z } = elemento;
  return piezasLocales(elemento, mostrarMusicos, vista3d).map(pieza => ({
    ...pieza, vertices: pieza.vertices.map((punto): Vector => [
      (punto[0] * coseno - punto[1] * seno) + x, (punto[0] * seno + punto[1] * coseno) + y, punto[2] + z,
    ]),
  }));
}
