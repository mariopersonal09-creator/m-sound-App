import { acusticaDePie, estaturaInicial, medidasIniciales, type Elemento, type InstrumentoOrquesta } from "./stage-plot-modelo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { caja, type Pieza } from "./stage-plot-equipo.ts";
import { figuraHumana, pielDeAnillos, prepararFigura, puntoHombro, segmentosDelBrazo, tramo, HUMERO, ANTEBRAZO, type PiernaSentada, type PoseHumana } from "./stage-plot-humano.ts";
import { inclinarTorso, posturaEscena, type PosturaEscena } from "./stage-plot-postura.ts";
import { torno } from "./stage-plot-metales.ts";
import { seCruzan } from "./stage-plot-cruces.ts";
import { opcionesCodo } from "./stage-plot-poses.ts";

// Instrumentos de orquesta. Cada uno se construye en metros en su propio marco: S va de la base a la
// cabeza, N sale por la cara de las cuerdas o las llaves y W = S × N queda del lado agudo. La postura solo
// decide dónde se apoya ese marco en el cuerpo; los puntos de cada dedo salen del instrumento ya puesto.


/** Medidas reales de lutería en metros (4/4; el contrabajo, 3/4). */
interface Cuerda {
  caja: number; anchos: [abajo: number, cintura: number, arriba: number]; aros: number; arco: number; puente: number; mango: number; cabeza: number;
  diapason: number; cejuela: number; ancho: number; altura: number; grueso: number; pica: number; tono: string; clasica?: true; acustica?: Acustica;
}
/** Lo que distingue a una acústica de cuerdas de acero. Largos en metros. */
interface Acustica { madera: string; filete: string; golpeador: string; pala: string; palaTaylor?: true; recorte?: true; electrificada?: true }
export const luteria: Record<Exclude<InstrumentoOrquesta, "clarinete" | "flauta" | "bombardino">, Cuerda> = {
  violin: { caja: .356, anchos: [.208, .112, .168], aros: .031, arco: .015, puente: .161, mango: .130, cabeza: .105, diapason: .270, cejuela: .024, ancho: .042, altura: .033, grueso: .019, pica: 0, tono: "#93482a" },
  viola: { caja: .395, anchos: [.234, .130, .188], aros: .038, arco: .017, puente: .185, mango: .148, cabeza: .120, diapason: .310, cejuela: .026, ancho: .046, altura: .037, grueso: .021, pica: 0, tono: "#7f4128" },
  violonchelo: { caja: .755, anchos: [.440, .232, .342], aros: .118, arco: .026, puente: .355, mango: .280, cabeza: .190, diapason: .580, cejuela: .032, ancho: .062, altura: .088, grueso: .030, pica: .22, tono: "#7a3f25" },
  contrabajo: { caja: 1.11, anchos: [.665, .370, .500], aros: .200, arco: .027, puente: .510, mango: .450, cabeza: .250, diapason: .850, cejuela: .043, ancho: .088, altura: .155, grueso: .040, pica: .09, tono: "#744027" },
  guitarraClasica: { caja: .485, anchos: [.370, .236, .280], aros: .095, arco: .002, puente: .100, mango: .265, cabeza: .190, diapason: .420, cejuela: .052, ancho: .062, altura: .010, grueso: .023, pica: 0, tono: "#c39058", clasica: true },
};
// Largo, ancho mayor y hondo de la caja, tiro y cejuela son de ficha; cintura, hombros y pala se estimaron de la forma conocida.
// Las tres unen el mástil en el traste 14: de ahí salen el largo libre del mástil y el lugar del puente.
const GRAN_AUDITORIO = { caja: .508, anchos: [.406, .244, .292], aros: .108, arco: .002, puente: .223, mango: .361, cabeza: .170, diapason: .444, cejuela: .0445, ancho: .056, altura: .010, grueso: .021, pica: 0, clasica: true } as const;
export const acusticas: Record<string, Cuerda> = {
  "Taylor 214ce": { ...GRAN_AUDITORIO, anchos: [.406, .244, .292], tono: "#bd8743", acustica: { madera: "#6b3a26", filete: "#f3ead2", golpeador: "#54301f", pala: "#2a2522", palaTaylor: true, recorte: true, electrificada: true } },
  "Taylor 814ce": { ...GRAN_AUDITORIO, anchos: [.406, .244, .292], tono: "#c29258", acustica: { madera: "#54291f", filete: "#8a5030", golpeador: "#6a3523", pala: "#2a2522", palaTaylor: true, recorte: true, electrificada: true } },
  "Martin D-28": { ...GRAN_AUDITORIO, anchos: [.397, .273, .292], aros: .114, puente: .221, mango: .358, cabeza: .172, diapason: .442, tono: "#b57f3e", acustica: { madera: "#54291f", filete: "#f3ead2", golpeador: "#1e1c1c", pala: "#3a201a" } },
};
/** Las medidas de la caja del elemento: las de su modelo si es una acústica del banco. */
const cuerdaDe = (e: Elemento): Cuerda => acusticas[e.tipo === "guitarraClasica" ? e.modeloComercial ?? "" : ""] ?? luteria[e.tipo as keyof typeof luteria];
/** Centro de la boca, desde la base de la caja. */
const bocaDe = (c: Cuerda) => c.caja * (c.acustica ? .70 : .655);
const ebano = "#33292a", cuerdaClara = "#cfcbc1", plata = "#b9c0c6", granadillo = "#3b3540", arce = "#8a4a28";

type Marco = { o: Vector; s: Vector; n: Vector; w: Vector; q: number };
/** Marco ortogonal: `o` es la base de la caja; `q`, la talla del instrumento. */
function marco(o: Vector, s: Vector, n: Vector, q = 1): Marco {
  const S = unidad(s), N = unidad(restar(n, escalar(S, producto(n, S))));
  return { o, s: S, n: N, w: cruz(S, N), q };
}
const en = (m: Marco, s: number, w = 0, n = 0): Vector => sumar(m.o, sumar(escalar(m.s, s * m.q), sumar(escalar(m.w, w * m.q), escalar(m.n, n * m.q))));
const hacia = (m: Marco, s: number, w: number, n: number): Vector => sumar(escalar(m.s, s), sumar(escalar(m.w, w), escalar(m.n, n)));
/** Piel de anillos con cantos vivos: cada arista decide si se suaviza y la malla no se vuelve a dividir. */
const solida = (anillos: Vector[][], color: string): Pieza => ({ ...pielDeAnillos(anillos, color), anilloSuave: undefined, ejeVeta: [0, anillos[0].length] });
/** Curva suave que pasa por todos los puntos (Catmull-Rom). */
const porPuntos = (p: Vector[], n = 3) => p.slice(1).flatMap((b, i) => {
  const a = p[i], x = p[i - 1] ?? a, y = p[i + 2] ?? b;
  return Array.from({ length: n }, (_, k): Vector => { const t = (k + (i ? 1 : 0)) / (i ? n : n - 1); return [0, 1, 2].map(e => .5 * (2 * a[e] + (b[e] - x[e]) * t + (2 * x[e] - 5 * a[e] + 4 * b[e] - y[e]) * t * t + (3 * a[e] - x[e] - 3 * b[e] + y[e]) * t ** 3)) as Vector; });
});
/** Tubo de sección redonda por una ruta, con el marco transportado. */
function tubo(ruta: Vector[], radio: number | number[], color: string, lados = 10): Pieza {
  let u: Vector = [0, 0, 1];
  return pielDeAnillos(ruta.map((p, i) => {
    const eje = unidad(restar(ruta[i + 1] ?? p, ruta[i - 1] ?? p));
    if (Math.abs(producto(u, eje)) > .95) u = Math.abs(eje[0]) < .9 ? [1, 0, 0] : [0, 1, 0];
    u = unidad(restar(u, escalar(eje, producto(u, eje))));
    const v = cruz(eje, u), r = typeof radio === "number" ? radio : radio[i];
    return Array.from({ length: lados }, (_, j) => { const a = j * 2 * Math.PI / lados; return sumar(p, sumar(escalar(u, r * Math.cos(a)), escalar(v, r * Math.sin(a)))); });
  }), color);
}

const suave = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Medio ancho de la caja a la altura t (0 abajo, 1 en el mango). Con puntas en las CC, salvo la guitarra. */
function contorno({ anchos: [a, c, b], clasica }: Cuerda, bajo: boolean) {
  const [A, C, B] = [a / 2, c / 2, b / 2];
  return (t: number) => {
    const elipse = (r: number, x: number) => r * Math.sqrt(Math.max(.012, 1 - x * x));
    if (t < .21) return elipse(A, (.21 - t) / .21);
    if (clasica) return t < .60 ? A + (C - A) * suave((t - .24) / .36) : t < .81 ? C + (B - C) * suave((t - .60) / .21) : elipse(B, (t - .81) / .205);
    if (t < .385) return A - (A - C) * .30 * suave((t - .21) / .175);
    // La C une las dos puntas; el contorno es continuo y las puntas quedan como arista.
    if (t < .655) { const x = (t - .52) / .135; return C + ((x < 0 ? A - (A - C) * .30 : B - (B - C) * .22) - C) * Math.abs(x) ** 3.2; }
    const hombro = bajo ? .74 : .80;
    if (t < hombro) return B - (B - C) * .22 * (1 - suave((t - .655) / (hombro - .655)));
    // El contrabajo cae de hombros hacia el mango; los demás cierran en curva.
    const x = (t - hombro) / (1 - hombro); return bajo ? B * (1 - .80 * suave(x) ** 1.1) : elipse(B, Math.min(1, x * .985));
  };
}

/** Medio ancho del lado agudo: igual al otro, salvo el recorte que deja libres los trastes altos. */
function contornoAgudo(c: Cuerda, bajo: boolean) {
  const W = contorno(c, bajo);
  if (!c.acustica?.recorte) return W;
  return (t: number) => t < .845 ? W(t) : Math.min(W(t), .031 + (W(.845) - .031) * (1 - Math.min(1, (t - .845) / .12)) ** 1.9);
}

// Corte de referencia. Las dimensiones internas son hipótesis visuales en metros.
function cajaClasica(m:Marco,c:Cuerda,cortes:number[],W:(t:number)=>number,borde:number,fino:boolean):Pieza[] {
  const partes:Pieza[] = [], centro=c.caja*.655, z=c.aros+.0065+c.arco;
  const perfil = [...cortes.map(t=>[W(t)+borde,t*c.caja]),...cortes.slice().reverse().map(t=>[-W(t)-borde,t*c.caja])];
  // Acotar el paso angular de la boca también junto al talón y la culata.
  const contorno=perfil.flatMap(([x,y],i)=>{
    const [u,v]=perfil[(i+1)%perfil.length];
    const a=Math.atan2(y-centro,x),b=Math.atan2(v-centro,u);
    const n=Math.max(1,Math.ceil(Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/(fino ? .07 : .13)));
    return Array.from({length:n},(_,j)=>[x+(u-x)*j/n,y+(v-y)*j/n]);
  });
  const bordeEn=(h:number,k=1)=>contorno.map(([x,y])=>en(m,y,x*k,h));
  const boca=(r:number,h:number)=>contorno.map(([x,y])=>{
    const a=Math.atan2(y-centro,x);
    return en(m,centro+r*Math.sin(a),r*Math.cos(a),h);
  });
  function banda(a:Vector[],b:Vector[],color:string,parteGuitarra:Pieza["parteGuitarra"]){
    const n=a.length;
    partes.push({vertices:[...a,...b],caras:a.map((_,i)=>[i,(i+1)%n,n+(i+1)%n,n+i]),color,parteGuitarra,material:"madera"});
  }
  const madera="#452822", interior="#70402c", tapa="#bb803d", h=z-.003;
  banda(bordeEn(-.003),bordeEn(0),madera,"fondo");
  for(const nivel of [-.003,0]){
    const vertices=bordeEn(nivel), n=vertices.length;
    vertices.push(en(m,centro,0,nivel));
    partes.push({vertices,caras:contorno.map((_,i)=>nivel===0?[n,i,(i+1)%n]:[n,(i+1)%n,i]),color:nivel===0?interior:"#321c1a",parteGuitarra:"fondo",material:"laca"});
  }
  banda(bordeEn(0),bordeEn(h),madera,"aros");
  banda(bordeEn(h,.982),bordeEn(0,.982),interior,"aros");
  banda(bordeEn(h),bordeEn(z),"#291b18","tapa");
  banda(bordeEn(z),boca(.060,z),tapa,"tapa");
  banda(boca(.046,h),bordeEn(h),"#cd965c","tapa");
  banda(boca(.046,z),boca(.046,h),"#815032","tapa");
  const radios=[.060,.058,.056,.054,.051,.049,.046];
  ["#36241a","#c99951","#402b1e","#936239","#362b1a","#dfbb7f"].forEach((color,i)=>
    banda(boca(radios[i],z),boca(radios[i+1],z),color,"tapa"));
  if(fino){
    // Vista posterior de la tapa izquierda de la referencia. Sin atribución al instrumento real.
    function barra(x:number,y:number,X:number,Y:number,r:number,alto:number,arco=0){
      const anillos=Array.from({length:19},(_,i)=>{
        const t=i/18, u=x+(X-x)*t,v=y+(Y-y)*t+4*arco*t*(1-t);
        const a=Math.atan2(Y-y+4*arco*(1-2*t),X-x);
        const punto=(k:number,d:number)=>en(m,v+k*r*Math.cos(a),u-k*r*Math.sin(a),h-d);
        const f=alto*(.32+.68*Math.sin(Math.PI*t));
        return [punto(-1,0),punto(-.7,f),punto(.7,f),punto(1,0)];
      });
      partes.push({...solida(anillos,"#e6b477"),parteGuitarra:"varetaje",material:"madera"});
    }
    barra(-.114,.400,.114,.400,.004,.013,-.012);
    barra(-.114,.248,.114,.248,.004,.012,.012);
    for(const l of [-1,1])barra(.061*l,.257,.063*l,.390,.004,.009);
    barra(0,.025,0,.257,.004,.009);
    barra(-.129,.071,.129,.071,.003,.006,.027);
    barra(-.105,.188,.105,.188,.003,.006,-.018);
    barra(-.036,.220,.036,.220,.003,.005);
  }
  return partes;
}


/** Misma postura, perfil y puntos de captación que el instrumento en el plano, relativos a la base. */
export function geometriaAcustica(q=1, ensayo=true) {
  const c=luteria.guitarraClasica, ancho=contorno(c,false);
  const m=marco([0,0,0],ensayo?[.68,-.10,.73]:[.74,-.10,.67],[-.10,-1,.12],q);
  const puente=ensayo ? .160:c.puente, cara=c.aros+.0065+c.arco;
  const area=Array.from({length:256},(_,i)=>2*ancho((i+.5)/256)*c.caja/256).reduce((a,b)=>a+b,0)*q*q;
  return {q,area,profundidad:c.aros*q,radio:.046*q,normal:m.n,
    puntos:{traste12:en(m,puente+.325,0,c.aros+c.arco+.015),roseta:en(m,c.caja*.655,0,cara+.0018),puente:en(m,puente,0,cara+.008)},
    fuentes:[en(m,c.caja*.655,0,cara),en(m,puente,0,cara),en(m,puente,0,0)]};
}

function cuerpoDeCuerda(m: Marco, c: Cuerda, bajo: boolean, fino: boolean): Pieza[] {
  const W = contorno(c, bajo), D = contornoAgudo(c, bajo), H = c.aros, G = Math.min(.006, .004 + c.caja * .003), L = c.caja, borde = Math.min(.005, c.caja * .010);
  const base = c.clasica ? Array.from({ length: 25 }, (_, i) => (1 - Math.cos(Math.PI * i / 24)) / 2).concat(c.acustica?.recorte ? [.835, .86, .875, .89, .915] : []).sort((a, b) => a - b)
    : [0, .005, .016, .034, .06, .10, .15, .21, .28, .34, .365, .384, .386, .398, .42, .47, .52, .57, .615, .64, .654, .656, .67, .70, .73, .76, .79, .82, .85, .88, .91, .935, .955, .973, .988, 1];
  // De cerca, un corte más entre cada par: el contorno se lee curvo y las puntas de la C siguen vivas.
  const cortes = fino ? base.flatMap((t, i) => i && t - base[i - 1] > .008 ? [(t + base[i - 1]) / 2, t] : [t]) : base;
  if (c.clasica && c.mango === .325) return cajaClasica(m,c,cortes,W,borde,fino);
  const puntos = fino ? 9 : 7;
  // Tapa y fondo abombados con el borde volado; entre los dos, los aros un poco metidos.
  const plato = (n0: number, sentido: 1 | -1, color: string): Pieza => ({ ...solida(cortes.map(t => {
    const r = W(t) + borde, d = D(t) + borde, largo = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** .55, fila = (altura: (x: number) => number) =>
      Array.from({ length: puntos }, (_, i) => { const x = -Math.cos(Math.PI * i / (puntos - 1)); return [x * (x > 0 ? d : r), n0 + altura(x)] as const; });
    const curva = fila(x => sentido * (G + c.arco * largo * Math.cos(x * Math.PI / 2) ** 1.4)), plana = fila(() => 0);
    const [arriba, abajo] = sentido > 0 ? [curva, plana] : [plana, curva];
    return [...arriba, ...abajo.reverse()].map(([w, n]) => en(m, t * L, w, n));
  }), color), material: "laca" });
  const aros: Pieza = { ...solida(cortes.map(t => {
    const r = Math.max(.004, W(t) - .001), d = Math.max(.004, D(t) - .001), lados = Array.from({ length: 4 }, (_, i) => i / 3);
    return [...lados.map(k => en(m, t * L, -r + (r + d) * k, H + .0005)), ...lados.map(k => en(m, t * L, d - (r + d) * k, -.0005))];
  }), c.acustica?.madera ?? arce), material: "laca" };
  const piezas = [aros, plato(0, -1, c.acustica?.madera ?? (bajo ? "#7c4324" : arce)), plato(H, 1, c.tono)];
  if (c.acustica) {
    // Filete: un cordón por el canto de la tapa. Cierra en la culata y en el tacón.
    const canto = [...cortes.map(t => en(m, t * L, -W(t) - borde, H + G * .5)), ...cortes.slice().reverse().map(t => en(m, t * L, D(t) + borde, H + G * .5))];
    piezas.push({ ...tubo([...canto, canto[0]], .0028 * m.q, c.acustica.filete, 6), material: "laca" });
  }
  return piezas;
}

/** Altura de la cuerda k (0 la más grave) en la posición s, medida desde el fondo de la caja. */
const cuerdasDe = (c: Cuerda) => c.clasica ? 6 : 4;
function cuerdaEn(c: Cuerda, k: number, s: number): [w: number, n: number] {
  const n = cuerdasDe(c), x = k / (n - 1) - .5, fin = c.caja + c.mango, t = (s - c.puente) / (fin - c.puente);
  const alto = c.aros + c.arco + .006, curva = c.clasica ? 0 : (1 - 4 * x * x) * .10 * c.ancho;
  return [x * (c.ancho * .80 + (c.cejuela * .72 - c.ancho * .80) * t), alto + (c.altura + curva) * (1 - t) + (c.clasica ? .008 : .010 + .16 * c.cejuela) * t];
}
/** Cara del diapasón bajo las cuerdas, en s. */
const caraDiapason = (c: Cuerda, s: number) => cuerdaEn(c, 1, s)[1] - (c.clasica ? .004 : .0025 + .012 * (c.caja + c.mango - s) * c.altura / .033 * .2);

/** Pala de tres por lado, clavijas de metal, trastes, puente de ébano con sus clavijas y golpeador. */
function herrajesDeAcustica(m: Marco, c: Cuerda, a: Acustica, nCab: number, loncha: (s: number, a: number, n0: number, n1: number) => Vector[], piezas: Pieza[], fino: boolean) {
  const fin = c.caja + c.mango, k = c.cabeza, tiro = fin - c.puente, cara = c.aros + .006 + c.arco, caida = .22;
  const perfil: readonly (readonly [number, number])[] = a.palaTaylor ? [[0, .047], [.022, .062], [.10, .070], [k - .014, .074], [k - .004, .050], [k, .016]] : [[0, .047], [.026, .060], [k, .072]];
  piezas.push({ ...solida(perfil.map(([d, w]) => loncha(fin + d, w, nCab - .010 - d * caida, nCab + .006 - d * caida)), a.pala), material: "laca" });
  for (const lado of [-1, 1]) for (const [i, d] of [.045, .085, .125].entries()) {
    const n = nCab - .002 - d * caida, ancho = .034 + .002 * i, cuerda = lado < 0 ? i : 5 - i;
    piezas.push({ ...tubo([en(m, fin + d, lado * (ancho - .004), n), en(m, fin + d, lado * (ancho + .010), n)], .0028 * m.q, plata, 8), material: "cromo" },
      { ...tubo([en(m, fin + d, lado * (ancho + .010), n), en(m, fin + d, lado * (ancho + .019), n)], [.0075 * m.q, .0065 * m.q], plata, 10), material: "cromo" });
    if (fino) piezas.push({ ...tubo([en(m, fin + d, lado * .019, n + .004), en(m, fin + d, lado * .019, n + .014)], .0035 * m.q, plata, 8), material: "cromo" },
      { ...tubo([en(m, fin, ...cuerdaEn(c, cuerda, fin)), en(m, fin + d, lado * .019, n + .011)], .0006 * m.q, cuerdaClara, 6), material: "cuerda" });
  }
  if (fino) {
    const altura = (s: number) => caraDiapason(c, s) + .0008, medio = (s: number) => (c.cejuela + (c.ancho - c.cejuela) * (fin - s) / c.diapason) * .48;
    const enTraste = (n: number) => c.puente + tiro * 2 ** (-n / 12);
    for (let n = 1; n <= 20; n++) { const s = enTraste(n); piezas.push({ ...tubo([en(m, s, -medio(s), altura(s)), en(m, s, medio(s), altura(s))], .0010 * m.q, plata, 6), traste: n, material: "cromo" }); }
    for (const n of [3, 5, 7, 9, 12, 15, 17]) { const s = enTraste(n - .5); for (const w of n === 12 ? [-.011, .011] : [0]) piezas.push({ ...tubo([en(m, s, w, altura(s) - .002), en(m, s, w, altura(s) - .0002)], .0032 * m.q, "#ece4d2", 12), material: "laca" }); }
  }
  // Puente de panza: más hondo en el centro, con la cejuela de hueso.
  piezas.push({ ...solida([-.076, -.045, 0, .045, .076].map(w => ([[-.014 - (Math.abs(w) < .05 ? .006 : 0), 0], [.013, 0], [.010, .008], [-.012, .008]] as const).map(([s, n]) => en(m, c.puente + s, w, cara - .001 + n * (Math.abs(w) > .05 ? .55 : 1)))), ebano), material: "madera" });
  piezas.push({ ...solida([-.036, .036].map(w => ([[-.0016, .006], [.0016, .006], [.0016, .0105], [-.0016, .0105]] as const).map(([s, n]) => en(m, c.puente + s, w, cara + n))), "#f5e5c8"), material: "laca" });
  // Golpeador en gota, del lado agudo de la boca. Sigue el abombado de la tapa.
  const boca = bocaDe(c), W = contornoAgudo(c, false);
  const nivel = (s: number, w: number) => c.aros + Math.min(.006, .004 + c.caja * .003) + c.arco * Math.sin(Math.PI * s / c.caja) ** .55 * Math.max(0, Math.cos(w / (W(s / c.caja) + .005) * Math.PI / 2)) ** 1.4;
  const gota: Vector[] = [[boca + .038, .050, 0], [boca + .020, .064, 0], [boca - .020, .082, 0], [boca - .062, .098, 0], [boca - .094, .098, 0], [boca - .106, .080, 0], [boca - .092, .060, 0], [boca - .066, .046, 0], [boca - .052, .036, 0], [boca - .046, .044, 0], [boca - .020, .060, 0]];
  // Una lámina por tiras, entre el borde de afuera (0 a 5) y el de la boca (5 a 10).
  const tiras = [[0, 1, 10], [1, 2, 9, 10], [2, 3, 8, 9], [3, 4, 7, 8], [4, 5, 6, 7]];
  piezas.push({ vertices: gota.map(([s, w]) => en(m, s, w, nivel(s, w) + .0018)), caras: [...tiras, ...tiras.map(q => q.slice().reverse())], color: a.golpeador, material: "madera" });
  // Los tres controles del previo, en el aro grave junto al tacón.
  if (a.electrificada && fino) for (const d of [.79, .82, .85]) { const s = d * c.caja, w = contorno(c, false)(d); piezas.push({ ...tubo([en(m, s, -w + .002, c.aros * .6), en(m, s, -w - .006, c.aros * .6)], .005 * m.q, "#22252a", 10), material: "goma" }); }
}

function instrumentoDeCuerda(m: Marco, c: Cuerda, bajo: boolean, fino: boolean): Pieza[] {
  const fin = c.caja + c.mango, inicioD = fin - c.diapason, lados = 8, piezas = cuerpoDeCuerda(m, c, bajo, fino);
  const anchoD = (s: number) => c.cejuela + (c.ancho - c.cejuela) * (fin - s) / c.diapason;
  const loncha = (s: number, a: number, n0: number, n1: number, redondo = 1): Vector[] => Array.from({ length: lados * 2 }, (_, i) => {
    const t = Math.PI * i / (lados - .5), x = -Math.cos(t), y = Math.sin(t);
    return en(m, s, x * a / 2 * (y < 0 ? 1 : 1), y >= 0 ? n1 - (n1 - n0) * .25 * (1 - y) : n0 + (n1 - n0) * .55 * (1 + y * redondo));
  });
  // Mango de arce y diapasón de ébano encima.
  const cuello = [c.caja - .006, c.caja + .25 * c.mango, c.caja + .7 * c.mango, fin];
  piezas.push({ ...solida(cuello.map((s, i) => loncha(s, anchoD(s) * .98, caraDiapason(c, s) - c.grueso * (i ? 1 : 1.5), caraDiapason(c, s) - .004)), c.tono), material: "madera", respaldo: "dorso del mástil" as const });
  piezas.push({ ...solida([inicioD, inicioD + c.diapason * .35, inicioD + c.diapason * .7, fin].map(s => loncha(s, anchoD(s), caraDiapason(c, s) - Math.min(.012, .007 + .1 * c.cejuela * .5), caraDiapason(c, s), .2)), ebano), material: "madera" });
  delete piezas.at(-2)!.respaldo;
  // Tacón del contrabajo: une el mástil con la caja y termina antes de donde pisa la mano.
  if (bajo) piezas.push({ ...solida(([[-.012, .084, .012], [.012, .078, .030], [.040, .064, .105], [.070, .056, .175], [.100, .050, .215]] as const).map(([d, a, n]) =>
    loncha(c.caja + d, a, Math.min(n, caraDiapason(c, c.caja + d) - c.grueso), caraDiapason(c, c.caja + d) - .012)), c.tono), material: "madera" });
  const nCab = caraDiapason(c, fin) - c.grueso * .5;
  if (c.clasica) {
    // Pala calada de seis clavijas, boca con roseta y puente pegado a la tapa.
    if (c.mango === .325) {
      const pala = (x:number,w:number,z:number) => en(m,fin+x,w,nCab-x*.22+z);
      const liston = (a:number,b:number,w:number,r:number) => piezas.push({ ...solida([a,b].map(x=>[
        pala(x,w-r,-.012),pala(x,w+r,-.012),pala(x,w+r,.006),pala(x,w-r,.006)
       ]),"#40231e"),material:"madera" });
      liston(0,.027,0,.035); liston(.132,.155,0,.035);
      // Remate lobulado del clavijero.
      const perfil = [[-.035,.156],[-.031,.165],[-.024,.166],[-.019,.172],[-.011,.170],[0,c.cabeza],[.011,.170],[.019,.172],[.024,.166],[.031,.165],[.035,.156]];
      piezas.push({...solida(perfil.map(([w,x])=>[pala(.155,w,-.012),pala(x,w,-.012),
        pala(x,w,.006),pala(.155,w,.006)]),"#40231e"),material:"madera"});
      piezas.push({...solida([[.475,.061,.004],[.49,.055,.008],[.505,.048,.046],[.536,.042,.08]]
        .map(([x,w,h])=>loncha(x,w,h, caraDiapason(c,x)-.009)),"#774123"),material:"madera"});
      for (const w of [-.029,0,.029]) liston(.027,.132,w,.006);
      // Estimación de dos vistas con tiro nominal de 650 mm, redondeada al milímetro.
      for (const lado of [-1,1]) for (const [i,x] of [.043,.075,.110].entries()) {
        const k = lado<0 ? i : 5-i;
        piezas.push({...tubo([pala(x,.006*lado,-.003),pala(x,.023*lado,-.003)],.005*m.q,"#efdfbd"),material:"laca"},
          {...tubo([pala(x,.035*lado,-.003),pala(x,.048*lado,-.003)],.0025*m.q,plata),material:"cromo"},
          {...tubo([pala(x,.048*lado,-.003),pala(x,.055*lado,-.003)],.008*m.q,"#fff1d5"),material:"laca"},
          {...tubo([en(m,fin,...cuerdaEn(c,k,fin)),pala(x,lado*(.019-.004*i),.002)],.00065*m.q,cuerdaClara,6),material:"cuerda"});
      }
      for (const [x,w] of [[fin,.026],[c.puente,.031]]) {
        const z = cuerdaEn(c,0,x)[1];
        piezas.push({...solida([-w,w].map(y=>[en(m,x-.0016,y,z-.005),en(m,x+.0016,y,z-.005),en(m,x+.0016,y,z),en(m,x-.0016,y,z)]),"#f5e5c8"),material:"laca"});
      }
    } else if (c.acustica) herrajesDeAcustica(m, c, c.acustica, nCab, loncha, piezas, fino);
    else {
    piezas.push({ ...solida([[fin, .056], [fin + .03, .070], [fin + .15, .074], [fin + c.cabeza, .066]].map(([s, a]) => loncha(s, a, nCab - .012 - (s - fin) * .22, nCab + .006 - (s - fin) * .22)), arce), material: "madera" });
    for (const w of [-1, 1]) for (const k of [.05, .09, .13]) piezas.push({ ...tubo([en(m, fin + k, w * .036, nCab - .01 - k * .22), en(m, fin + k, w * .054, nCab - .012 - k * .22)], .008 * m.q, "#e9e0cc"), material: "laca" });
    }
    const boca = bocaDe(c), cara = c.aros + .0065 + c.arco;
    if (c.mango !== .325) for (const [r, alto, color] of [[.060,.0008,"#442116"],[.058,.001,"#edcb91"],[.056,.0012,"#452213"],[.054,.0013,"#b85f31"],[.051,.0015,"#3b1e14"],[.049,.0016,"#edcb91"],[.046,.0018,"#191416"]] as const)
      if (!c.acustica || r !== .054)
      piezas.push(solida([cara - .002, cara + alto].map(n => Array.from({ length: 48 }, (_, i) => { const a = -i * Math.PI / 24; return en(m, boca + r * Math.cos(a), r * Math.sin(a), n); })), color));
    if (c.mango === .325 && fino) {
      // Teselas en dos tonos sobre el anillo oscuro de la boca.
      for (let i=0;i<52;i++) {
        const polar = (r:number, paso:number): Vector => {
          const ang = (i+paso)*2*Math.PI/52;
          return en(m,boca+r*Math.cos(ang),r*Math.sin(ang),cara+.00015);
        };
        piezas.push({vertices:[polar(.048,.5),polar(.052,.1),polar(.056,.5),polar(.052,.9)],
          caras:[[0,1,2,3],[3,2,1,0]],color:i%2 ? "#d6b572" : "#708456",material:"madera"});
      }
    }
    if (!c.acustica) piezas.push({ ...solida([-.085, -.04, .04, .085].map(w => ([[-.012, 0], [.012, 0], [.010, .009], [-.010, .009]] as const).map(([s, n]) => en(m, c.puente + s, w, cara - .001 + n * (Math.abs(w) > .05 ? .6 : 1)))), "#4b2c20"), material: "madera" });
  } else {
    // Clavijero, voluta y clavijas.
    const k = c.cabeza;
    piezas.push({ ...solida([[fin, 1, 0], [fin + k * .35, .95, .02], [fin + k * .62, .74, .10], [fin + k * .80, .60, .10]].map(([s, a, b]) => loncha(s, c.cejuela * 1.12 * a, nCab - c.grueso * .75 - b * k * .5, nCab + c.grueso * .35 - b * k * .6)), c.tono), material: "laca" });
    // La voluta: una cinta que sube por el dorso, pasa por arriba y se enrolla hasta el ojo, cada vez más ancha.
    const pasos = fino ? 40 : 18, giro = 3.5 * Math.PI, ojoS = fin + k * .835, ojoN = nCab - k * .02;
    piezas.push({ ...solida(Array.from({ length: pasos + 1 }, (_, i) => {
      const t = i / pasos, a = -Math.PI / 2 + giro * t, radio = k * (.160 * (1 - t) ** 1.15 + .018), grueso = k * (.046 * (1 - t) + .020), w = c.cejuela * (.34 + .34 * t);
      const p = (l: number, d: number): Vector => en(m, ojoS + Math.cos(a) * (radio + d) , w * l, ojoN + Math.sin(a) * (radio + d));
      return [p(-1, -grueso * .3), p(-.7, -grueso * .5), p(.7, -grueso * .5), p(1, -grueso * .3), p(1, grueso * .3), p(.7, grueso * .5), p(-.7, grueso * .5), p(-1, grueso * .3)];
    }), c.tono), material: "laca" });
    for (const [i, s] of [.14, .28, .42, .56].entries()) { const l = i % 2 ? 1 : -1, d = c.cejuela * .55 + .30 * k * (bajo ? .55 : 1);
      piezas.push({ ...tubo([0, .55, .60, 1].map(t => en(m, fin + s * k, -l * c.cejuela * .5 * (1 - t) + l * d * t, nCab)), [.0035, .0035, .008, .007].map(r => r * m.q * (.6 + k * 4)), ebano, 8), material: "laca" }); }
    // Puente, cordal y efes.
    const [, alto] = cuerdaEn(c, 1, c.puente), cara = c.aros + c.arco + .004, e = Math.min(.012, .003 + c.altura * .06);
    piezas.push({ ...solida([[cara, c.altura * .50 + .004], [cara + (alto - cara) * .22, c.altura * .44 + .003], [cara + (alto - cara) * .5, c.ancho * .36], [alto - .001, c.ancho * .44]].map(([n, a]) => ([[-e, a], [e, a], [e, -a], [-e, -a]] as const).map(([s, w]) => en(m, c.puente + s * (n > cara + .002 ? .6 : 1), w, n))), "#d8b27c"), material: "madera" });
    piezas.push({ ...solida([[.002, .30, c.aros * .8], [.03 * c.caja, .40, c.aros + c.arco * .5 + .010], [c.puente * .74, 1.0, cara + c.altura * .42]].map(([s, a, n]) => loncha(s, c.ancho * a, n - .008 * (.5 + c.caja), n)), ebano), material: "laca" });
    for (const l of [-1, 1]) {
      const f = c.anchos[1] * .33, h = .10 * c.caja, sobre = (s: number, w: number) => en(m, s, l * w, c.aros + .0052 + c.arco * Math.cos(w / (contorno(c, bajo)(s / c.caja)) * Math.PI / 2) ** 1.4 * Math.sin(Math.PI * s / c.caja) ** .55);
      const ruta = [[-1.0, 1.32], [-.86, 1.42], [-.70, 1.24], [-.30, 1.08], [.30, .90], [.70, .74], [.86, .56], [1.0, .66]].map(([s, w]) => sobre(c.puente + s * h, w * f));
      piezas.push(tubo(porPuntos(ruta), .0027 * m.q * (.65 + c.caja), "#1d1413", 6));
    }
  }
  for (let j = 0; j < cuerdasDe(c); j++) {
    const punto = (s: number) => { const [w, n] = cuerdaEn(c, j, s); return en(m, s, w, n); }, r = (.00075 + .00035 * c.caja) * m.q * (1.35 - j * .12);
    const cola: Vector[] = c.clasica ? [] : [en(m, c.puente * .74, cuerdaEn(c, j, c.puente)[0] * .7, c.aros + c.arco + .004 + c.altura * .42)];
    piezas.push({ ...tubo([...cola, punto(c.puente), punto(fin)], r, j > cuerdasDe(c) / 2 - 1 && c.clasica ? "#ece6da" : cuerdaClara, 6), material: "cuerda" });
  }
  if (c.pica) piezas.push({ ...tubo([en(m, .02, 0, c.aros * .5), en(m, -c.pica + .012, 0, c.aros * .5)], .0065 * m.q, plata), pulido: true },
    { ...tubo([en(m, -c.pica + .012, 0, c.aros * .5), en(m, -c.pica, 0, c.aros * .5)], [.010 * m.q, .008 * m.q], "#22262c"), material: "goma" });
  if (c.caja < .5 && !c.clasica) // Mentonera sobre el borde grave, junto al cordal.
    piezas.push({ ...pielDeAnillos([[-.004, .3], [.010, .85], [.030, 1], [.052, .85], [.066, .3]].map(([s, a]) => Array.from({ length: 12 }, (_, i) => { const t = -i * Math.PI / 6; return en(m, s, -c.anchos[0] * .235 + .040 * a * Math.cos(t + Math.PI), c.aros + .021 + .007 * a * Math.sin(-t)); })), ebano), material: "laca" });
  return piezas;
}

/** Arco: de `talon` a `punta`; las cerdas quedan del lado contrario a `fuera`. */
function arcoDe(talon: Vector, punta: Vector, fuera: Vector, q: number): Pieza[] {
  const eje = restar(punta, talon), u = unidad(fuera), a = (t: number, d: number) => sumar(sumar(talon, escalar(eje, t)), escalar(u, d * q));
  const lado = escalar(unidad(cruz(eje, u)), .0052 * q);
  const cinta = [a(.075, -.021), a(.975, -.021)].flatMap(p => [restar(p, lado), sumar(p, lado)]);
  return [{ ...tubo([a(0, 0), a(.02, 0), a(.25, -.004), a(.55, -.007), a(.85, -.003), a(1, 0)], [.0068, .0062, .0060, .0056, .0050, .0046].map(r => r * q), "#7a3a22"), material: "laca", contactoMano: undefined },
    { ...solida([[.030, .8], [.036, 1], [.088, 1], [.094, .8]].map(([t, k]) => ([[-1, -.004], [1, -.004], [1, -.023], [-1, -.023]] as const).map(([w, d]) => sumar(a(t, d * k), escalar(lado, w * 1.15)))), ebano), material: "laca" },
    { ...solida([[.968, -.024], [.985, -.026], [1.002, -.006]].map(([t, d]) => ([[-1, .003], [1, .003], [1, d], [-1, d]] as const).map(([w, n]) => sumar(a(t, n), escalar(lado, w)))), "#eee6d6"), material: "laca" },
    { color: "#efe8d8", vertices: [...cinta, ...cinta.map(v => sumar(v, escalar(u, .0022 * q)))], caras: [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], material: "cuerda" }];
}

const LARGO_CLARINETE = .66, LARGO_FLAUTA = .67, LABIO = .155;
/** `o` es la punta de la boquilla y S sube hacia la boca. */
function clarinete(m: Marco): Pieza[] {
  const p = (d: number, n = 0, w = 0) => en(m, -d, w, n), r = (l: number[]) => l.map(x => x * m.q);
  const piezas: Pieza[] = [{ ...tubo([p(0, .001), p(.02), p(.075), p(.088)], r([.006, .0095, .0125, .0125]), "#26252b", 14), material: "laca" },
    { ...tubo([p(.088), p(.10), p(.15), p(.155)], r([.0145, .0155, .0155, .0145]), granadillo, 14), material: "madera" },
    { ...tubo([p(.155), p(.35), p(.55)], r([.0135, .0138, .0148]), granadillo, 14), material: "madera" },
    { ...tubo([p(.55), p(.575), p(.61), p(.64), p(LARGO_CLARINETE)], r([.0165, .0175, .021, .029, .0365]), granadillo, 18), material: "madera" }];
  for (const d of [.153, .345, .352, .548, LARGO_CLARINETE - .003]) piezas.push({ ...tubo([p(d), p(d + .006)], (d > .6 ? .0372 : .0163) * m.q, plata, 16), pulido: true });
  for (const d of [.215, .238, .262, .400, .424, .449]) piezas.push({ ...tubo([p(d, .0125), p(d, .0172)], .0092 * m.q, plata, 12), pulido: true });
  for (const w of [-1, 1]) piezas.push({ ...tubo([p(.19, .011, w * .012), p(.52, .012, w * .013)], .0022 * m.q, plata, 6), pulido: true });
  for (const [d, w] of [[.185, .013], [.32, -.013], [.49, .014], [.515, -.014]]) piezas.push({ ...tubo([p(d, .006, w), p(d + .028, .009, w * 1.25)], [.0045 * m.q, .0065 * m.q], plata, 8), pulido: true });
  return piezas;
}
/** `o` es el centro del bisel; S va hacia la corona. */
function flauta(m: Marco): Pieza[] {
  const p = (d: number, n = 0, w = 0) => en(m, -d, w, n), piezas: Pieza[] = [{ ...tubo([p(-LABIO), p(.05), p(.2), p(LARGO_FLAUTA - LABIO)], [.0105 * m.q, .0102 * m.q, .0100 * m.q, .0100 * m.q], plata, 14), pulido: true },
    { ...tubo([p(-.022), p(-.008), p(.008), p(.022)], [.0112, .0142, .0142, .0112].map(r => r * m.q), plata, 14), pulido: true }];
  for (const d of [-LABIO, .068, .40]) piezas.push({ ...tubo([p(d), p(d + .012)], .0120 * m.q, plata, 14), pulido: true });
  for (const d of [.115, .140, .165, .190, .215, .255, .280, .305, .335, .365, .425, .455]) piezas.push({ ...tubo([p(d, .0095), p(d, .0135)], .0085 * m.q, "#cdd3d8", 12), pulido: true });
  piezas.push({ ...tubo([p(.09, .006, -.0115), p(.49, .006, -.0115)], .0020 * m.q, plata, 6), pulido: true });
  return piezas;
}

// Bombardino de pistones arriba, con las medidas de ficha del Yamaha YEP-321: 66,4 cm de alto y campana de 28 cm. El resto de la tubería es estimada.
const LARGO_BOMBARDINO = .664, BOQUILLA_BOMBARDINO = [.500, .060, -.139] as const, pistonesBombardino = [0, 1, 2, 3].map(i => [.392, .020 + i * .006, .044 + i * .031] as const);
/** `o` es el piso del codo grande, S sube hacia la campana, N mira al público y W cae a la izquierda de quien toca. */
function bombardino(m: Marco, fino: boolean): Pieza[] {
  const laton = "#d99c44", p = (s: number, w: number, n = 0) => en(m, s, w, n), q = m.q, lados = fino ? 20 : 12;
  const metal = (ruta: readonly (readonly [number, number, number])[], radio: number | number[], color = laton, l = 12): Pieza =>
    ({ ...tubo(ruta.map(([s, w, n]) => p(s, w, n)), typeof radio === "number" ? radio * q : radio.map(r => r * q), color, l), pulido: true });
  const DER = -.110, IZQ = .105, medio = (DER + IZQ) / 2, R = (IZQ - DER) / 2, piso = R + .045;
  // El pabellón vuelve por dentro hasta la garganta; el tubo que lo sostiene es otra pieza.
  const perfil: [number, number][] = [[.45, .054], [.51, .062], [.56, .073], [.60, .088], [.632, .108], [.650, .124], [.660, .137], [.664, .140],
    [.6645, .138], [.655, .125], [.635, .106], [.60, .084], [.55, .067], [.49, .055], [.452, .048]];
  const campana = torno(p(.45, DER), p(LARGO_BOMBARDINO, DER), perfil.map(([s, r]) => [(s - .45) / (LARGO_BOMBARDINO - .45), r * q]), laton, fino ? 36 : 18);
  campana.bordePabellon = 8;
  campana.sombraAros = [1, 1, 1, 1, 1, 1, 1, 1, 1, .95, .90, .78, .55, .28, .10];
  const codo = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 + i / 12); return [piso + R * Math.sin(a), medio + R * Math.cos(a), 0] as const; });
  const arriba = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [.420 + .034 * Math.sin(a), IZQ - .034 + .034 * Math.cos(a), -.004 * i / 8] as const; });
  const piezas: Pieza[] = [campana, metal([[.30, DER, 0], [.375, DER, 0]], [.045, .0487], laton, lados), metal([[.374, DER, 0], [.451, DER, 0]], [.0487, .0541], laton, lados),
    metal([[.302, DER, 0], [.23, DER, 0], ...codo, [.24, IZQ, 0], [.33, IZQ, 0]], [.0452, .0450, ...codo.map((_, i) => .0448 - i * .0008), .0325, .0285], laton, lados),
    metal([[.33, IZQ, 0], [.38, IZQ, 0], ...arriba, [.34, IZQ - .068, -.002], [.24, IZQ - .068, .016], [.200, .034, .060]], [.0285, .0262, ...arriba.map((_, i) => .0250 - i * .0007), .0180, .0160, .0140], laton, lados),
    // Boquilla y tudel: salen hacia el público por encima del codo de arriba y bajan al primer pistón.
    metal([[...BOQUILLA_BOMBARDINO], [.4995, .0595, -.135], [.499, .059, -.114], [.497, .057, -.070]], [.0135, .0140, .0115, .0062], plata, 16),
    metal([[.498, .058, -.078], [.494, .053, -.050], [.482, .036, -.026], [.455, .014, -.020], [.40, -.004, -.018], [.30, .002, .000], [.24, .014, .030]], .0078)];
  for (const [i, [s, w, n]] of pistonesBombardino.entries()) {
    piezas.push(metal([[.112, w, n], [.230, w, n], [.355, w, n]], .0142), metal([[.102, w, n], [.114, w, n]], .0158, plata), metal([[.350, w, n], [.362, w, n]], .0158, plata),
      metal([[.360, w, n], [s - .006, w, n]], .0036, plata, 8), metal([[s - .007, w, n], [s, w, n]], .0100, plata, 14));
    // Bombas de cada pistón, hacia la izquierda de quien toca y hacia la campana.
    const l = i % 2 ? -1 : 1, a = .290 - i * .012, b = .160 + i * .012, w1 = w + l * .030;
    piezas.push(metal([[a, w, n], [a, w1 - l * .006, n], [a - .006, w1, n], [(a + b) / 2, w1, n], [b + .006, w1, n], [b, w1 - l * .006, n], [b, w, n]], .0066));
  }
  for (const [s, r] of [[.302, .0475], [.335, .0300]] as const) piezas.push(metal([[s - .005, s < .31 ? DER : IZQ, 0], [s + .005, s < .31 ? DER : IZQ, 0]], r, plata, lados));
  for (const s of [.18, .33]) piezas.push(metal([[s, DER + .040, .012], [s, .010, .044]], .0036, plata, 8));
  piezas.push(metal([[.31, IZQ - .024, .004], [.31, .034, .050]], .0036, plata, 8));
  return piezas;
}

type Mano = { mano: Vector; muñeca: Vector; digitos: NonNullable<PoseHumana["brazos"][number]["digitos"]>; polo: Vector };
/** Palma y muñeca a partir de los cinco puntos: `eje` va hacia los dedos y el pulgar cae donde debe en cada mano. */
function manoEn(centro: Vector, eje: Vector, haciaIndice: Vector, lado: number, s: number, puntas: Vector[], polo: Vector, quiebre: Vector = [0, 0, 0]): Mano {
  const indice = unidad(haciaIndice), e = unidad(restar(eje, escalar(indice, producto(eje, indice)))), normal = cruz(e, escalar(indice, lado));
  return { mano: centro, muñeca: sumar(centro, escalar(unidad(sumar(e, quiebre)), -.082 * s)), digitos: { puntas: puntas as Mano["digitos"]["puntas"], eje: e, normal }, polo };
}

/** Mano izquierda sobre el diapasón: entra por el lado agudo, las yemas pisan y el pulgar queda detrás. */
function manoDeDiapason(m: Marco, c: Cuerda, s: number, paso: number, talla: number, polo: Vector, apertura: number, sobre: readonly number[]): Mano {
  const w0 = (c.cejuela + (c.ancho - c.cejuela) * (c.caja + c.mango - s) / c.diapason) / 2, cara = caraDiapason(c, s), q = m.q, k = talla / q;
  const puntas = sobre.map((cuerda, i) => { const si = s + (1.5 - i) * paso, [w] = cuerdaEn(c, Math.max(0, cuerda), si); return en(m, si, cuerda < 0 ? w0 * .3 : w, caraDiapason(c, si) + (i === 0 || i === 2 ? .0045 : .016)); });
  const lateral = c.caja < .5 && !c.clasica;
  puntas.push(lateral ? en(m, s + paso * .6, -w0 - .006 * k, cara - c.grueso * .45) : en(m, s + paso * .2, -.002, cara - c.grueso - .005 * k));
  const eje = hacia(m, 0, -Math.sin(apertura), Math.cos(apertura));
  return manoEn(en(m, s, w0 + (lateral ? .030 : .036) * k, cara - (lateral ? .006 : .014) * k), eje, m.s, 1, talla, puntas, polo);
}

/** Mano derecha en el talón del arco, a la francesa: dedos caídos sobre la vara y pulgar por debajo. */
function manoDeArco(vara: Vector, haciaPunta: Vector, fuera: Vector, s: number, polo: Vector): Mano {
  const T = unidad(haciaPunta), U = unidad(restar(fuera, escalar(T, producto(fuera, T)))), E = cruz(T, U), p = (t: number, e: number, u: number) => sumar(vara, escalar(sumar(escalar(T, t), sumar(escalar(E, e), escalar(U, u))), s));
  return manoEn(p(.002, -.034, .040), sumar(E, escalar(U, -.35)), T, -1, s, [p(.034, .0105, -.001), p(.010, .0110, -.009), p(-.011, .0108, -.007), p(-.034, .003, .0085), p(.004, -.0105, -.006)], polo, escalar(U, .12));
}

interface Montado { guitarra?: import("./stage-plot-figura.ts").Juntas["guitarra"]; instrumento: Pieza[]; manos: [Mano, Mano]; boquilla?: Vector; asiento?: Pieza[]; piernas?: [PiernaSentada, PiernaSentada] }

const pendienteApoyo = -.145;
function apoyapiePlegable(s:number): Pieza[] {
  const c = Math.cos(pendienteApoyo), n = Math.sin(pendienteApoyo);
  const tapa = caja(0,0,-.012*s,.144*s,.30*s,.012*s,"#262729");
  tapa.vertices = tapa.vertices.map(([x,y,z])=>[x+.150*s,-.240*s+y*c+z*n,.135*s-y*n+z*c]);
  const piezas = [tapa];
  const varilla = (a:Vector,b:Vector,r:number) => piezas.push(tubo([escalar(a,s),escalar(b,s)],r*s,"#242426",8));
  for (const l of [-1,1]) {
    varilla([.066,-.24+l*.128,.007],[.234,-.24+l*.128,.007],.007);
    for (const k of [-1,1]) {
      const x = .15+k*(l===1 ? .055 : .064);
      varilla([x,-.24+l*.128,.007],[x,-.24-l*.115,.123+l*.115*n],.005);
    }
  }
  return piezas;
}

function silla(y: number, s: number): Pieza[] {
  const p = (x: number, dy: number, z: number): Vector => [x * s, y + dy * s, z * s], pata = "#4a5058", tapiz = "#5b6473";
  const barra = (a: Vector, b: Vector) => ({ ...tubo([a, b], .011 * s, pata, 8), pulido: true as const });
  return [caja(0, y + .125 * s, .492 * s, .43 * s, .40 * s, .044 * s, tapiz), caja(0, y + .345 * s, .74 * s, .40 * s, .030 * s, .20 * s, tapiz),
    ...[-1, 1].flatMap(l => [barra(p(l * .19, -.045, .506), p(l * .20, -.065, .004)), barra(p(l * .19, .30, .506), p(l * .20, .345, .004)), barra(p(l * .17, .315, .50), p(l * .17, .350, .90))])];
}

/** Coloca el instrumento en el cuerpo ya inclinado y ubica las dos manos. `s` es la talla de la persona y `q` la del instrumento. */
function montar(tipo: InstrumentoOrquesta, s: number, q: number, postura: PosturaEscena, fino: boolean, falda = false, fase?: number, posicion = 5, dedo = 1, acustica?: Cuerda, pie = false, alaAncha = false): Montado {
  const cuerpo = (p: Vector, sentado = false): Vector => { const v = inclinarTorso(p, postura); return escalar([v[0], v[1], v[2] - (sentado ? .39 : 0)], s); };
  if (tipo === "clarinete") {
    const boca: Vector = [0, -.100 * s, 1.572 * s], m = marco(boca, [0, .60, .80], [0, -.80, .60], q);
    const mano = (d: number, l: number) => { const p = (ds: number, w: number, n: number) => en(m, -d + ds, w, n);
      return manoEn(sumar(p(0, 0, -.004), [l * .050 * s, 0, 0]), sumar([-l * .80, 0, 0], escalar(m.n, .60)), m.s, l, s,
        [p(.024, 0, .0195), p(0, 0, .0195), p(-.024, 0, .0195), p(-.045, l * .013, .017), p(.020, 0, -.0165)], [l * .30, .10, -1]); };
    return { instrumento: clarinete(m), manos: [mano(.238, 1), mano(.424, -1)], boquilla: boca };
  }
  if (tipo === "flauta") {
    const boca: Vector = [0, -.114 * s, 1.560 * s], m = marco(boca, [.95, .16, .26], [0, -.10, 1], q), p = (d: number, w: number, n: number) => en(m, -d, w, n);
    // La izquierda rodea por delante con la palma hacia el cuerpo; la derecha entra por detrás con la palma abajo.
    const izquierda = manoEn(sumar(p(.190, 0, 0), [0, -.030 * s, -.044 * s]), [-.20, .10, 1], m.s, 1, s,
      [p(.140, 0, .0155), p(.190, 0, .0155), p(.215, 0, .0155), p(.236, -.004, .018), p(.150, 0, -.0125)], [.15, -.45, -1], [.35, -.10, 0]);
    const derecha = manoEn(sumar(p(.330, 0, 0), [0, .044 * s, .020 * s]), [0, -1, .25], m.s, -1, s,
      [p(.280, 0, .0155), p(.305, 0, .0155), p(.335, 0, .0155), p(.372, 0, .0155), p(.300, 0, -.0125)], [-.12, .10, -1], [0, 0, .15]);
    return { instrumento: flauta(m), manos: [izquierda, derecha], boquilla: boca };
  }
  if (tipo === "bombardino") {
    // La campana sube a la derecha de quien toca: la izquierda abraza la rama de afuera y la derecha cae sobre los pistones.
    // Con sombrero vueltiao se inclina más, para que la campana no toque el ala.
    const boca: Vector = [0, -.106 * s, 1.563 * s], m0 = marco(boca, alaAncha ? [-.28, -.22, 1] : [-.12, -.05, 1], [0, -1, 0], q), [bs, bw, bn] = BOQUILLA_BOMBARDINO;
    const m = { ...m0, o: restar(boca, hacia(m0, bs * q, bw * q, bn * q)) };
    const yema = (i: number) => { const [ps, pw, pn] = pistonesBombardino[i]; return en(m, ps + .004, pw, pn); };
    const medio = escalar(sumar(yema(1), yema(2)), .5), eje = hacia(m, 0, .90, -.40);
    const derecha = manoEn(sumar(sumar(medio, escalar(eje, -.056 * s)), escalar(m.s, .020 * s)), eje, hacia(m, 0, -.38, -.88), -1, s,
      [yema(0), yema(1), yema(2), yema(3), en(m, .362, .002, .026)], [-.80, -.55, -1]);
    const agarre = .250, r = .0325, d = (ds: number, w: number, n: number) => en(m, agarre + ds, .105 + w, n);
    const izquierda = manoEn(sumar(d(0, .016, r), escalar(m.n, .026 * s)), hacia(m, 0, -1, -.10), m.s, 1, s,
      [d(.030, -.026, r * .78), d(.009, -.030, r * .66), d(-.012, -.030, r * .66), d(-.033, -.025, r * .80), d(.048, .022, r * .72)], [.65, .05, -1]);
    return { instrumento: bombardino(m, fino), manos: [izquierda, derecha], boquilla: boca };
  }
  const c = acustica ?? (tipo === "guitarraClasica" && fase !== undefined ? { ...luteria[tipo], puente:.160, mango:.325, diapason:.440, cabeza:.176 } : luteria[tipo]), bajo = tipo === "contrabajo";
  if (tipo === "violin" || tipo === "viola") {
    // El fondo descansa en la clavícula izquierda y la mentonera queda bajo la quijada.
    // El violín va casi de lado y volcado hacia el público: el arco baja y los dos codos caen junto al cuerpo.
    // La viola es más larga: va más al frente y con el mástil un poco caído, para que el codo izquierdo quede junto al cuerpo.
    const apoyo = cuerpo(tipo === "viola" ? [.056, -.066, 1.442] : [.032, -.080, 1.416]), m = marco(apoyo, tipo === "viola" ? [.656, -.755, -.04] : [.87, -.49, .01], tipo === "viola" ? [-.24, -.26, 1] : [-.14, -.62, 1], q);
    const cuerda = tipo === "viola" ? 2 : 3, sube = tipo === "viola" ? .10 : .42;
    const contacto = (c.puente + (c.caja + c.mango - c.diapason)) / 2, [, n] = cuerdaEn(c, cuerda, contacto), roce = en(m, contacto, cuerdaEn(c, cuerda, contacto)[0], n + .001);
    // La crin se desliza en su propio eje. El talón y la mano se desplazan
    // juntos; la longitud del arco y el cruce con la cuerda no cambian.
    const distancia = tipo === "viola" ? .46 : fase === undefined ? .35 : .25 + .002 * fase;
    const haciaPunta = unidad(hacia(m, 0, -1, sube)), fuera = unidad(hacia(m, 0, sube, 1)), largo = .745 * q;
    const talon = sumar(sumar(roce, escalar(haciaPunta, -distancia * q)), escalar(fuera, (fase === undefined ? .024 : .021) * q));
    return { instrumento: [...instrumentoDeCuerda(m, c, false, fino), ...arcoDe(talon, sumar(talon, escalar(haciaPunta, largo)), fuera, q)],
      manos: [manoDeDiapason(m, c, c.caja + c.mango - (tipo === "viola" ? .068 : .095), .0225, s, [.10, -.35, -1], tipo === "viola" ? .10 : .15, [2, 2, 2, 3]),
        manoDeArco(sumar(talon, escalar(haciaPunta, .050 * q)), haciaPunta, fuera, s, [-.75, .10, -1])] };
  }
  if (tipo === "violonchelo") {
    // Pica al piso, borde alto contra el esternón y mango a la izquierda de la cabeza.
    const pecho = cuerpo([.112, -.162, 1.205], true), alto = c.pica + c.caja, dz = pecho[2] / (alto * q), inclinado = Math.min(.93, dz), base: Vector = [pecho[0] - .085 * alto * q, pecho[1] - Math.sqrt(1 - inclinado ** 2) * alto * q, 0];
    const S = unidad(restar(pecho, base)), m0 = marco(base, S, [-.05, -1, .4], q), m = { ...m0, o: sumar(en(m0, c.pica, 0, 0), [0, 0, 0] as Vector) };
    const pie = en(m, -c.pica, 0, c.aros * .5); m.o = sumar(m.o, [0, 0, .002 - pie[2]]);
    // Quien es más alto abre un poco más las rodillas: la caja no crece con él.
    const abre = .268 + .13 * Math.max(0, s - q);
    const contacto = c.puente + .075, [w, n] = cuerdaEn(c, 2, contacto), roce = en(m, contacto, w, n + .001), haciaPunta = unidad(hacia(m, .03, 1, .10)), fuera = unidad(hacia(m, 0, -.10, 1));
    const talon = sumar(sumar(roce, escalar(haciaPunta, -.30 * q)), escalar(fuera, .024 * q));
    return { instrumento: [...instrumentoDeCuerda(m, c, false, fino), ...arcoDe(talon, sumar(talon, escalar(haciaPunta, .715 * q)), fuera, q)], asiento: silla(0, s),
      manos: [manoDeDiapason(m, c, c.caja + .120, .028, s, [.75, -.45, -.75], .62, [2, 2, 2, 3]), manoDeArco(sumar(talon, escalar(haciaPunta, .050 * q)), haciaPunta, fuera, s, [-.75, -.05, -1])],
      piernas: [1, -1].map(l => ({ rodilla: [l * abre, -.245, .605], pie: [l * (abre + .007), -.235, 0], giro: 24 })) as [PiernaSentada, PiernaSentada] };
  }
  if (tipo === "contrabajo") {
    // De pie, girado hacia el contrabajo, que queda a su izquierda: el borde toca la cadera y la tapa mira casi al frente.
    // Se recuesta hacia él lo justo para que los brazos cortos lleguen con el tronco recto y el mástil no tape la cara, ni de frente ni a 35°, ni roce el sombrero.
    // El codo derecho se dobla unos 60°: con el brazo estirado hacia el público parecía al revés.
    // La falda es más ancha que el pantalón: el instrumento se aparta para no cortarla.
    // Quien es más alto saca la pica, como en la realidad; la mano que pulsa queda a la altura de la cadera.
    const c = { ...luteria.contrabajo, pica: luteria.contrabajo.pica + Math.max(0, s - q) * .7 };
    const m = marco([(falda ? .384 : .372) * s, -(falda ? .479 : .419) * s, 0], [0, .32, 1], [-.639, -.769, 0], q);
    m.o = sumar(m.o, escalar(m.s, c.pica * q)); const pie = en(m, -c.pica, 0, c.aros * .5); m.o = sumar(m.o, [0, 0, .002 - pie[2]]);
    const pulsa = Math.max(c.caja + c.mango - c.diapason + .13, 1.186 * s / q - c.pica), punto = (ds: number, k: number, alto: number) => { const [w, n] = cuerdaEn(c, k, pulsa + ds); return en(m, pulsa + ds, w, n + alto); };
    const eje = hacia(m, -.95, .604, 0), indice = cruz(m.n, eje), centro = sumar(sumar(punto(.012, 1, 0), escalar(eje, -.066 * s)), escalar(m.n, .034 * s));
    const derecha = manoEn(centro, eje, indice, -1, s, [punto(.004, 2, .004), punto(-.018, 2, .004), sumar(punto(-.045, 2, 0), escalar(m.n, .022 * s)), sumar(punto(-.068, 1, 0), escalar(m.n, .028 * s)),
      en(m, pulsa + .035, -c.ancho * .47, caraDiapason(c, pulsa) - .002)], [-.541, .181, -.647]);
    return { instrumento: instrumentoDeCuerda(m, c, true, fino), manos: [manoDeDiapason(m, c, Math.min(c.caja + c.mango - .10, 1.372 * s / q - c.pica), .031, s, [.45, -.20, -1], .50, [1, 1, 1, 2]), derecha] };
  }
  if (pie) {
    // De pie y con correa: la misma guitarra, en el mismo sitio, que toca el músico modelado en Blender.
    const c = acustica!, u: Vector = [.8384, -.1782, .5150], frente: Vector = [-.2976, -.9414, .1588], boca: Vector = [-.095, -.279, 1.030];
    // La cejuela y la cara del diapasón quedan donde están las del modelo.
    const m0 = marco([0, 0, 0], u, frente, q), fin = c.caja + c.mango, m = { ...m0, o: sumar(escalar(boca, s), sumar(escalar(m0.s, .493 * s - fin * q), escalar(m0.n, .0085 * s - caraDiapason(c, fin - .10) * q))) };
    const pulso = c.caja * .66, p = (ds: number, k: number, alto: number) => { const [w, n] = cuerdaEn(c, k, pulso + ds); return en(m, pulso + ds, w, n + alto); }, eje = hacia(m, .45, .86, -.10);
    const derecha = manoEn(sumar(p(-.004, 2, 0), sumar(escalar(eje, -.052 * s), escalar(m.n, .046 * s))), eje, m.s, -1, s, [p(.012, 3, .004), p(.002, 4, .004), p(-.010, 5, .004), sumar(p(-.032, 5, .012), escalar(m.w, .010 * s)), p(.046, 1, .004)], [-.6, .25, -.75]);
    const instrumento = instrumentoDeCuerda(m, c, false, fino), cerca = (caja: Pieza, v: Vector) => caja.vertices.reduce((k, a, i) => Math.hypot(...restar(a, v)) < Math.hypot(...restar(caja.vertices[k], v)) ? i : k, 0);
    // La correa sale del talón del mástil y vuelve al botón de la base.
    const caja = instrumento[0], mastil = instrumento.find(x => x.respaldo === "dorso del mástil") ?? instrumento[1];
    caja.anclajesCorrea = [cerca(caja, en(m, c.caja * .97, -.045, c.aros * .5)), cerca(caja, en(m, 0, 0, c.aros * .5))];
    mastil.respaldo = "dorso del mástil"; instrumento.at(-1)!.clavijero = true;
    return { instrumento, manos: [manoDeDiapason(m, c, c.caja + c.mango - .125, .026, s, [.30, -.10, -1], .42, [3, 2, 4, 3]), derecha] };
  }
  // La acústica es más ancha y más honda: va 3 cm adelante y 1,5 arriba para no meterse en el muslo ni en el pecho.
  // Guitarra clásica: cintura de la caja sobre el muslo izquierdo, pie en el apoyapié y mástil hacia arriba.
  const S = unidad(fase === undefined ? [.74, -.10, .67] : [.68,-.10,.73]), m0 = marco([0, 0, 0], S, [-.10, -1, .12], q), cintura: Vector = acustica ? [.080 * s, -.222 * s, .945 * s] : [.080 * s, -.192 * s, .930 * s], m = { ...m0, o: restar(cintura, hacia(m0, .60 * c.caja * q, 0, 0)) };
  // La salida libre hacia la palma combina elevación y flexión. El pulgar cruza en sentido contrario.
  const ataque = (fase ?? 0) / 100, pulso = c.caja * (fase === undefined ? .56 : .585), p = (ds: number, k: number, alto: number) => { const [w, n] = cuerdaEn(c, k, pulso + ds); return en(m, pulso + ds, w, n + alto); }, eje = hacia(m, .30, .94, -.10);
  const pulsar = (i:number, ds:number, cuerda:number) => {
    const t = dedo === i ? ataque*ataque*(3-2*ataque) : 0;
    return sumar(p(ds,cuerda,.004+.016*t), escalar(m.w,(i === 0 ? .012 : -.012)*t));
  };
  const derecha = manoEn(sumar(p(-.004, 2, 0), sumar(escalar(eje, -.052 * s), escalar(m.n, .046 * s))), eje, m.s, -1, s, [pulsar(1,.012,3), pulsar(2,.002,4), pulsar(3,-.010,5), sumar(p(-.032, 5, .012), escalar(m.w, .010 * s)), pulsar(0,.046,1)], [-1, .15, -.55]);
  const banquito = .11 * s;
  const tiro = c.caja + c.mango - c.puente;
  const enTraste = (n: number) => c.puente + tiro * 2 ** (-n / 12);
  const cara = c.aros + .0065 + c.arco;
  const guitarra = {
    traste12: en(m, enTraste(12), 0, cuerdaEn(c, 2, enTraste(12))[1]),
    roseta: en(m, bocaDe(c), 0, cara+.0018),
    puente: en(m, c.puente, 0, cara+.008),
  };
  const instrumento = instrumentoDeCuerda(m,c,false,fino);
  if (fase !== undefined && !c.acustica) {
    for (let traste = 1; traste <= 19; traste++) {
      const x = enTraste(traste), w = (c.cejuela+(c.ancho-c.cejuela)*(c.caja+c.mango-x)/c.diapason)*.48;
      const altura = caraDiapason(c,x)+.001;
      instrumento.push({ ...tubo([en(m,x,-w,altura),en(m,x,w,altura)],.0012*q,plata,6), traste, material:"cromo" });
    }
  }
  // El metal queda del lado del puente. La yema se apoya 5 mm hacia la cejuela.
  const centro = fase === undefined ? c.caja+c.mango-(c.acustica ? .205 : .105) : (enTraste(posicion)+enTraste(posicion+3))/2+.005;
  const izquierda = manoDeDiapason(m,c,centro,.026,s,[.10,-.15,-1],.42,[3,2,4,3]);
  if (fase !== undefined) {
    for (const [i,k] of [3,2,4,3].entries()) {
      const x = enTraste(posicion+i)+.005;
      izquierda.digitos.puntas[i] = en(m,x,cuerdaEn(c,k,x)[0],caraDiapason(c,x)+(i%2 ? .016 : .005));
    }
    izquierda.digitos.puntas[4] = en(m,centro+.008,-.002,caraDiapason(c,centro)-c.grueso-.005*s/q);
  }
  return { instrumento, guitarra, manos: [izquierda, derecha],
    asiento: fase !== undefined ? [...silla(0,s), ...apoyapiePlegable(s)] : [...silla(0, s), caja(.150 * s, -.265 * s, 0, .26 * s, .30 * s, banquito - .012 * s, "#3e454e"), caja(.150 * s, -.265 * s, banquito - .012 * s, .28 * s, .32 * s, .012 * s, "#6a717b")],
    piernas: [fase !== undefined ? { rodilla:[.162,-.224,.683], pie:[.150,-.240,.135], inclinacion:pendienteApoyo } : { rodilla: [.156, -.212, .672], pie: [.150, -.240, .11], giro: 6 }, { rodilla: [-.235, -.195, .620], pie: [-.268, -.222, 0], giro: 20 }] };
}

export function figuraDeOrquesta(e: Elemento, detalle = false) {
  const tipo = e.tipo as InstrumentoOrquesta, s = (e.musico?.estatura ?? estaturaInicial) / estaturaInicial, pie = acusticaDePie(e), sentado = tipo === "violonchelo" || tipo === "guitarraClasica" && !pie;
  // Las referencias conservan la talla elegida del instrumento. Los montajes
  // anteriores sin gesto conservan su ajuste automático para tallas bajas.
  const fase = e.musico?.interpretacion?.fase, acustica = tipo === "guitarraClasica" ? acusticas[e.modeloComercial ?? ""] ?? (pie ? acusticas["Martin D-28"] : undefined) : undefined;
  const q = (fase === undefined ? Math.min(1,s) : 1) * e.alto / medidasIniciales(tipo).alto, apariencia = e.musico?.apariencia, viento = tipo === "clarinete" || tipo === "flauta" || tipo === "bombardino", falda = apariencia?.prenda === "falda" || apariencia?.prenda === "vestido";
  // El punto más lejano del arco determina el alcance para todo el gesto.
  // Así el violín y la mano del diapasón permanecen estables al cambiar de fase.
  const ensayoViolin = tipo === "violin" && fase !== undefined;
  const extremo = ensayoViolin ? 100 : fase;
  let postura = posturaEscena(pie ? "guitarra" : tipo, sentado, e.musico?.interpretacion);
  if (ensayoViolin) postura = { ...postura, descenso: 21 };
  const alaAncha = apariencia?.gorro === "sombrero vueltiao";
  let puesto = montar(tipo, s, q, postura, detalle, falda, extremo, e.musico?.interpretacion?.posicionTraste, e.musico?.interpretacion?.pulsacion, acustica, pie, alaAncha);
  const hombro = (lado: number) => escalar(puntoHombro(lado, apariencia, sentado, 0, postura), s), alcance = (HUMERO + ANTEBRAZO) * .985 * s;
  // Si una mano no llega, se adelantan ese hombro y el pecho: los huesos nunca se estiran.
  for (let k = 0; k < 12; k++) {
    const falta = puesto.manos.map((m, i) => Math.hypot(...restar(m.muñeca, hombro(i ? -1 : 1))) - alcance), [a, b] = postura.alcanceHombros ?? [0, 0];
    if (Math.max(...falta) <= .001) break;
    postura = { ...postura, alcanceHombros: [falta[0] > 0 ? Math.min(.07, a + .014) : a, falta[1] > 0 ? Math.min(.07, b + .014) : b], avance: viento ? postura.avance : Math.min(.30, postura.avance + .012) };
    puesto = montar(tipo, s, q, postura, detalle, falda, extremo, e.musico?.interpretacion?.posicionTraste, e.musico?.interpretacion?.pulsacion, acustica, pie, alaAncha);
  }
  if (fase !== extremo) puesto = montar(tipo, s, q, postura, detalle, falda, fase, undefined, undefined, acustica, pie, alaAncha);
  const obstaculos = puesto.instrumento.filter(p => p.material !== "cuerda");
  const brazos = puesto.manos.map((m, i) => {
    const h = hombro(i ? -1 : 1), opciones = opcionesCodo(h, m.muñeca, m.polo, s);
    // Primer codo cuya manga no atraviesa el instrumento.
    const cruces = (codo: Vector) => segmentosDelBrazo(h, codo, m.muñeca, s).slice(0, 2).reduce((n, b) => n + obstaculos.filter(o => seCruzan(b.vertices, o.vertices)).length, 0);
    let codo = opciones[0], mejor = Infinity;
    for (const [k, o] of opciones.entries()) { const costo = cruces(o) + k * .04 + 30 * Math.max(0, o[2] - h[2] + .03 * s); if (costo < mejor) { mejor = costo; codo = o; } }
    return { mano: m.mano, muñeca: m.muñeca, codo, digitos: m.digitos };
  }) as PoseHumana["brazos"];
  const pose = { origen: [0, 0] as [number, number], escala: [s, s, s] as Vector, sentado, postura, detallePiernas: detalle, conBoquilla: viento, gesto: "agarre" as const, modelo: tipo === "violin" ? "violin" as const : pie && Math.abs(s - 1) < .07 ? e.modeloComercial ? "guitarrista" as const : "guitarrista con su guitarra" as const : undefined, apariencia, piernas: puesto.piernas };
  const persona = figuraHumana({ ...pose, brazos }, prepararFigura(pose)), flexionCodos = brazos.map((b, i) => {
    const u = unidad(restar(b.codo, hombro(i ? -1 : 1))), v = unidad(restar(b.muñeca!, b.codo)); return Math.acos(Math.max(-1, Math.min(1, producto(u, v)))) * 180 / Math.PI;
  });
  const promedio = (v: Vector[]) => escalar(v.reduce(sumar), 1 / v.length), yemas = persona.manos.filter(p => p.yema);
  if (puesto.piernas?.some(p=>p.inclinacion)) persona.juntas.inclinaciones = puesto.piernas.map(p=>p.inclinacion ?? 0);
  if (puesto.guitarra) persona.juntas.guitarra = puesto.guitarra;
  return { ...persona, flexionCodos, instrumento: puesto.instrumento, asiento: puesto.asiento ?? [], baquetas: [] as Pieza[], puntas: undefined, boquilla: puesto.boquilla,
    manosCentro: [0, 1].map(i => promedio(yemas.slice(i * 5, i * 5 + 5).map(p => promedio(p.vertices.slice(-p.anilloSuave!))))), contactos: puesto.manos.map(m => promedio(m.digitos.puntas)) };
}

/** El instrumento solo, en su paral. Las medidas del elemento lo escalan por ejes. */
export function instrumentoEnParal(e: Elemento, detalle = false): Pieza[] {
  const tipo = e.tipo as InstrumentoOrquesta, base = medidasIniciales(tipo), hierro = "#4a5058", piezas: Pieza[] = [];
  const pata = (a: Vector, b: Vector, r = .008): Pieza => ({ ...tubo([a, b], r, hierro, 8), planta: "soporte" });
  if (tipo === "clarinete" || tipo === "flauta") {
    const alto = base.alto, m = marco([0, 0, tipo === "clarinete" ? alto : alto - LABIO], [0, 0, 1], [0, -1, 0]);
    piezas.push(...(tipo === "clarinete" ? clarinete(m) : flauta(m)), { ...tubo([[0, 0, 0], [0, 0, .008], [0, 0, .016]], [.058, .058, .044], hierro, 20), planta: "soporte" }, pata([0, 0, .012], [0, 0, .10], .006));
  } else if (tipo === "bombardino") {
    // Paral de tres patas: dos cunas abajo y un respaldo en la rama de la campana.
    const z = base.alto - LARGO_BOMBARDINO, m = marco([.030, 0, z], [0, 0, 1], [0, -1, 0]);
    piezas.push(...bombardino(m, detalle), pata([0, .07, .03], [-.02, .062, .34], .009), pata([-.02, .062, .34], [-.055, .050, .34], .008));
    for (const [x, y] of [[-.17, -.13], [.17, -.13], [0, .16]]) piezas.push(pata([x, y, .009], [0, .07, .06], .009));
    for (const l of [-1, 1]) piezas.push(pata([0, .07, .05], [.028 + l * .050, .050, z + .004], .008), pata([.028 + l * .050, .050, z + .004], [.028 + l * .050, -.060, z - .004], .008));
  } else {
    const c = cuerdaDe(e), largo = c.caja + c.mango + c.cabeza, z = c.acustica ? .070 : base.alto - largo * .995, atras = c.aros / 2;
    const m = marco([0, -atras, z], [0, .03, 1], [0, -1, .03]);
    piezas.push(...instrumentoDeCuerda(m, { ...c, pica: c.pica && z - .004 }, tipo === "contrabajo", detalle));
    const y = -atras + .024 + c.caja * .012, x = c.anchos[0] * .42, zAgarre = z + c.caja * .9;
    piezas.push(pata([0, y + .03, .02], [0, y + .03 + c.caja * .02, zAgarre], .009), pata([-x, -c.aros * .9, .010], [0, y + .03, z * .6 + .06], .010), pata([x, -c.aros * .9, .010], [0, y + .03, z * .6 + .06], .010), pata([0, y + .10 + c.caja * .09, .010], [0, y + .03, z * .6 + .10], .010));
    if (z > .03) for (const l of [-1, 1]) piezas.push(pata([0, y + .03, z - .012], [l * x * .5, -c.aros * 1.02, z - .012], .009));
  }
  const k: Vector = [e.ancho / base.ancho, e.fondo / base.fondo, e.alto / base.alto];
  return piezas.map(p => ({ ...p, vertices: p.vertices.map(([a, b, d]): Vector => [a * k[0], b * k[1], Math.max(0, d) * k[2]]) }));
}
