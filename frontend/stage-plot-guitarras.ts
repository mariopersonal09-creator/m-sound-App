/**
 * Lo que distingue a cada guitarra del banco. El mismo contorno arma el símbolo del plano y la malla 3D.
 * Puntos [x, z] en la escala de la figura base: x sobre 0,85 m de ancho y z sobre 1,15 m de alto, vista de frente
 * y con el mástil arriba. Cada contorno tiene 27 puntos, en el mismo orden, porque la correa se engancha en dos de ellos.
 * Son siluetas dibujadas a ojo a partir de la forma conocida de cada modelo, no planos del fabricante.
 */
export type Punto = readonly [number, number];
export interface GuitarraElectrica {
  contorno: readonly Punto[];
  color: string;
  /** Pintura lisa; sin ella se ve la veta. */
  laca?: boolean;
  /** Clavijas: seis en línea o tres por lado. */
  clavijas: "linea" | "tres";
  cabeza: string;
  diapason?: string;
  pastillas: readonly (readonly [z: number, clase: "simple" | "doble" | "dobleMetal" | "dobleNegra"])[];
  mandos: readonly Punto[];
  golpeador?: { puntos: readonly Punto[]; color: string };
  /** Bocas en efe de las de cuerpo hueco. */
  efes?: boolean;
  bigsby?: boolean;
  filete?: string;
  /** La figura 3D de siempre ya es esta guitarra. */
  base3d?: boolean;
}

const base: Punto[] = [[-.17, .107], [-.105, .080], [-.02, .073], [.089, .080], [.172, .108], [.204, .153], [.198, .20], [.16, .25], [.152, .28], [.17, .315],
  [.173, .365], [.15, .397], [.131, .39], [.115, .35], [.08, .332], [.045, .35], [-.046, .38], [-.081, .398], [-.112, .46], [-.136, .47],
  [-.166, .421], [-.174, .369], [-.145, .307], [-.147, .271], [-.197, .215], [-.209, .169], [-.203, .133]];
const lesPaul: Punto[] = [[-.14, .092], [-.08, .077], [0, .073], [.08, .077], [.14, .092], [.182, .125], [.196, .175], [.175, .225], [.145, .258], [.128, .288],
  [.138, .322], [.142, .355], [.126, .382], [.098, .368], [.072, .34], [.045, .345], [-.046, .432], [-.078, .432], [-.112, .418], [-.138, .392],
  [-.148, .355], [-.140, .318], [-.128, .288], [-.145, .258], [-.175, .225], [-.196, .175], [-.182, .125]];
const golpeadorStrat: Punto[] = [[-.05, .205], [-.10, .24], [-.108, .30], [-.135, .36], [-.128, .43], [-.095, .38], [-.04, .355], [.04, .335], [.085, .318], [.12, .345],
  [.145, .37], [.14, .32], [.125, .27], [.14, .215], [.115, .165], [.075, .17], [.055, .205]];
const golpeadorLesPaul: Punto[] = [[.05, .34], [.078, .335], [.108, .30], [.098, .255], [.07, .235], [.05, .245]];
const mandosGibson: Punto[] = [[.098, .205], [.13, .165], [.075, .158], [.108, .122]];

export const guitarrasElectricas: Record<string, GuitarraElectrica> = {
  "Yamaha Pacifica PAC112V": { contorno: base, color: "#4f93ad", laca: true, clavijas: "linea", cabeza: "#bf9464",
    pastillas: [[.218, "doble"], [.279, "simple"], [.328, "simple"]], mandos: [[.112, .205], [.112, .26]], golpeador: { puntos: golpeadorStrat, color: "#eee7d7" }, base3d: true },
  "Fender Stratocaster": { contorno: [[-.165, .105], [-.10, .080], [-.02, .073], [.085, .079], [.165, .105], [.198, .15], [.192, .2], [.158, .25], [.15, .28], [.166, .315],
    [.172, .365], [.152, .402], [.128, .398], [.112, .358], [.08, .335], [.045, .35], [-.046, .38], [-.078, .398], [-.108, .468], [-.134, .482],
    [-.165, .435], [-.172, .372], [-.145, .31], [-.145, .272], [-.192, .215], [-.204, .168], [-.198, .13]],
    color: "#c9782f", clavijas: "linea", cabeza: "#d9b071", pastillas: [[.222, "simple"], [.275, "simple"], [.328, "simple"]],
    mandos: [[.10, .245], [.113, .205], [.12, .165]], golpeador: { puntos: golpeadorStrat, color: "#f3efe2" } },
  "Fender Telecaster": { contorno: [[-.145, .095], [-.085, .077], [0, .073], [.085, .077], [.145, .095], [.182, .13], [.190, .18], [.172, .23], [.150, .262], [.142, .292],
    [.152, .33], [.15, .368], [.125, .388], [.095, .372], [.075, .345], [.045, .342], [-.046, .41], [-.075, .425], [-.115, .425], [-.148, .405],
    [-.163, .37], [-.158, .33], [-.145, .297], [-.15, .262], [-.174, .228], [-.19, .18], [-.182, .13]],
    color: "#a88644", clavijas: "linea", cabeza: "#dcb473", diapason: "#d6a862", pastillas: [[.212, "simple"], [.325, "simple"]],
    mandos: [[.125, .235], [.125, .185]], golpeador: { color: "#25272a", puntos: [[-.05, .215], [-.085, .24], [-.10, .30], [-.125, .345], [-.10, .385], [-.045, .37], [.045, .335], [.085, .318],
      [.118, .30], [.115, .262], [.08, .25], [.05, .215]] } },
  "Fender Jazzmaster": { contorno: [[-.16, .118], [-.10, .088], [-.02, .073], [.07, .073], [.15, .088], [.195, .12], [.205, .165], [.180, .212], [.152, .245], [.158, .29],
    [.172, .34], [.16, .388], [.13, .395], [.108, .36], [.08, .338], [.045, .35], [-.046, .385], [-.085, .415], [-.118, .462], [-.145, .465],
    [-.17, .43], [-.172, .385], [-.15, .335], [-.150, .298], [-.190, .25], [-.208, .20], [-.198, .155]],
    color: "#2f5f8a", laca: true, clavijas: "linea", cabeza: "#d9b071", pastillas: [[.222, "doble"], [.318, "doble"]], mandos: [[.125, .195], [.14, .15]],
    golpeador: { color: "#7a3a28", puntos: [[-.05, .20], [-.105, .225], [-.12, .29], [-.135, .36], [-.14, .42], [-.10, .405], [-.045, .36], [.04, .335], [.09, .325], [.135, .36],
      [.145, .31], [.125, .255], [.16, .19], [.165, .125], [.11, .115], [.07, .165]] } },
  "Gibson Les Paul": { contorno: lesPaul, color: "#c8802c", clavijas: "tres", cabeza: "#2a2522", pastillas: [[.222, "dobleMetal"], [.312, "dobleMetal"]], mandos: mandosGibson,
    golpeador: { puntos: golpeadorLesPaul, color: "#efe3c4" }, filete: "#f0e4c2" },
  "Epiphone Les Paul": { contorno: lesPaul, color: "#2f2c2f", laca: true, clavijas: "tres", cabeza: "#2a2522", pastillas: [[.222, "dobleMetal"], [.312, "dobleMetal"]], mandos: mandosGibson,
    golpeador: { puntos: golpeadorLesPaul, color: "#efe3c4" }, filete: "#f0e4c2" },
  "Gibson SG": { contorno: [[-.145, .095], [-.085, .077], [0, .073], [.085, .077], [.145, .095], [.185, .13], [.196, .18], [.170, .235], [.145, .27], [.138, .31],
    [.150, .37], [.157, .43], [.138, .434], [.105, .385], [.07, .357], [.045, .365], [-.046, .365], [-.07, .357], [-.105, .39], [-.140, .44],
    [-.160, .434], [-.152, .375], [-.138, .31], [-.145, .27], [-.170, .235], [-.196, .18], [-.185, .13]],
    color: "#8e2a26", clavijas: "tres", cabeza: "#2a2522", pastillas: [[.222, "dobleMetal"], [.312, "dobleMetal"]], mandos: mandosGibson,
    golpeador: { color: "#232427", puntos: [[-.045, .215], [-.095, .235], [-.105, .29], [-.118, .36], [-.085, .345], [-.045, .345], [.045, .345], [.085, .345], [.118, .36], [.105, .29],
      [.095, .235], [.06, .215]] } },
  "Gibson ES-335": { contorno: [[-.17, .095], [-.10, .068], [0, .058], [.10, .068], [.17, .095], [.218, .14], [.232, .195], [.198, .255], [.158, .292], [.152, .325],
    [.172, .365], [.172, .415], [.145, .445], [.105, .43], [.075, .385], [.045, .375], [-.046, .375], [-.075, .385], [-.105, .43], [-.145, .445],
    [-.172, .415], [-.172, .365], [-.152, .325], [-.158, .292], [-.198, .255], [-.232, .195], [-.218, .14]],
    color: "#a93a2c", clavijas: "tres", cabeza: "#2a2522", pastillas: [[.222, "dobleMetal"], [.312, "dobleMetal"]], mandos: [[.125, .165], [.16, .135], [.09, .13], [.125, .10]],
    golpeador: { puntos: golpeadorLesPaul, color: "#232427" }, efes: true, filete: "#f0e4c2" },
  "Ibanez RG550": { contorno: [[-.15, .105], [-.095, .082], [-.02, .075], [.075, .082], [.15, .105], [.185, .15], [.180, .20], [.150, .25], [.142, .285], [.155, .325],
    [.170, .39], [.160, .438], [.140, .428], [.112, .362], [.075, .328], [.045, .345], [-.046, .365], [-.08, .395], [-.118, .475], [-.144, .512],
    [-.160, .49], [-.163, .40], [-.142, .315], [-.140, .275], [-.178, .215], [-.188, .165], [-.18, .13]],
    color: "#a88c1f", laca: true, clavijas: "linea", cabeza: "#a88c1f", diapason: "#d6a862", pastillas: [[.218, "dobleNegra"], [.28, "simple"], [.315, "dobleNegra"]],
    mandos: [[.118, .215], [.128, .165]], golpeador: { color: "#25272a", puntos: [[-.05, .215], [-.085, .245], [-.09, .30], [-.10, .345], [-.045, .345], [.045, .33], [.09, .32], [.12, .345],
      [.125, .29], [.12, .245], [.145, .19], [.13, .145], [.095, .16], [.065, .205]] } },
  "PRS Custom 24": { contorno: [[-.15, .098], [-.09, .078], [0, .073], [.09, .078], [.15, .098], [.184, .135], [.188, .185], [.160, .235], [.142, .268], [.145, .305],
    [.158, .35], [.15, .392], [.128, .395], [.105, .36], [.075, .34], [.045, .35], [-.046, .375], [-.08, .392], [-.112, .435], [-.14, .442],
    [-.162, .41], [-.164, .36], [-.145, .31], [-.142, .27], [-.172, .23], [-.190, .18], [-.182, .132]],
    color: "#2f8a63", clavijas: "tres", cabeza: "#2f8a63", pastillas: [[.222, "dobleNegra"], [.312, "dobleNegra"]], mandos: [[.115, .215], [.13, .165], [.09, .145]], filete: "#ead2a0" },
  "Gretsch G5420T": { contorno: [[-.17, .095], [-.10, .068], [0, .058], [.10, .068], [.17, .095], [.218, .14], [.232, .195], [.198, .255], [.160, .292], [.150, .325],
    [.165, .362], [.160, .40], [.135, .41], [.098, .385], [.072, .35], [.045, .35], [-.046, .455], [-.09, .452], [-.135, .432], [-.165, .395],
    [-.172, .355], [-.158, .32], [-.160, .292], [-.198, .255], [-.224, .225], [-.232, .185], [-.214, .135]],
    color: "#bf6625", clavijas: "tres", cabeza: "#d9742a", pastillas: [[.222, "dobleMetal"], [.312, "dobleMetal"]], mandos: [[.135, .155], [.165, .125], [.12, .35]],
    golpeador: { puntos: golpeadorLesPaul, color: "#e9d28f" }, efes: true, bigsby: true, filete: "#f0e4c2" },
};

/** Eje de cada efe: de arriba hacia abajo, por el lado derecho; la otra es su reflejo. */
export const EFE: readonly Punto[] = [[.128, .285], [.115, .27], [.135, .225], [.15, .18], [.138, .165]];

/** Curva cerrada que pasa por el medio de cada lado: redondea las esquinas igual que la malla 3D. */
export function trazar(camino: { moveTo(x: number, y: number): void; quadraticCurveTo(a: number, b: number, x: number, y: number): void; closePath(): void },
  puntos: readonly Punto[], mapa: (p: Punto) => Punto = p => p) {
  const q = puntos.map(mapa), medio = (i: number): Punto => { const a = q[i % q.length], b = q[(i + 1) % q.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  camino.moveTo(...medio(q.length - 1));
  q.forEach((p, i) => camino.quadraticCurveTo(...p, ...medio(i)));
  camino.closePath();
}
