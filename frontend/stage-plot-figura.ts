import { volumenTorso } from "./stage-plot-postura.ts";
import { apoyoEn, type Apoyo } from "./stage-plot-contacto.ts";
import { acusticaDePie, aparienciaCompleta, coloresCabello, corteDe, esTraje, tonosPiel, type Apariencia, type Elemento } from "./stage-plot-modelo.ts";
import { ACABADO, type Fisico } from "./stage-plot-gl-acabado.ts";
import type { Constructor } from "./stage-plot-gl-malla.ts";
import type { Impreso } from "./stage-plot-gl-texturas.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import type { PosturaEscena } from "./stage-plot-postura.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { aplicar, doblezYTorsion, Esqueleto, girar, lleva, parte, por, QUIETO, traspuesta, type Giro } from "./stage-plot-esqueleto.ts";
import { dibujarGuitarrista, sirveGuitarrista } from "./stage-plot-guitarrista.ts";
import { ANTEBRAZO_VIOLINISTA, cuerpoViolinista, doblarBrazo, doblarMangas, encogerMano, manosDelViolinista } from "./stage-plot-violinista.ts";
import { pielALaVista, sinCubrir } from "./stage-plot-cuerpo.ts";
import { cuerpoDe, trajeDe, personaCorta, panoDibujado, trompetista, violinista, rostroPintado, laminaImpresa, laminasListas, archivoDePelo, peinadoDe, telaDibujada, mediaDePiel, persona, type GrupoMusicos, type Parte, type Persona } from "./stage-plot-personas.ts";
import type { Busto } from "./stage-plot-correas.ts";
import { bandaGorro, tocadoDe } from "./stage-plot-tocado.ts";

/** Articulaciones que resuelve la postura de cada instrumento, en metros y en el marco del equipo. */
export interface Juntas {
  torsoPersonalizado?: boolean;
  inclinaciones?: number[];
  fase?: number;
  guitarra?: Record<import("./stage-plot-modelo.ts").PuntoGuitarra, Vector>;
  s: number; sentado: boolean; apariencia?: Apariencia; gesto: string; conBoquilla: boolean; modelo?: "violin" | "guitarrista" | "guitarrista con su guitarra"; postura?: PosturaEscena;
  zapatos: Pieza[]; piernas: { cadera: Vector; rodilla: Vector; tobillo: Vector }[];
  hombros: Vector[]; codos: Vector[]; muñecas: Vector[]; manos: Pieza[][];
  boca: Vector; coronilla: Vector; frente: Vector; pelvis: Vector;
}

const LADOS = ["L", "R"] as const;
const medio = (v: readonly Vector[]) => escalar(v.reduce(sumar), 1 / v.length);
const distancia = (a: Vector, b: Vector) => Math.hypot(...restar(a, b));
const limitar = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const aRgb = (color: string): Vector => { const n = parseInt(color.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Azar estable: la misma persona sale siempre igual. */
function semilla(texto: string) { let h = 2166136261; for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619); return (n: number) => { const x = Math.sin((h >>> 0) % 10007 + n * 78.233) * 43758.5453; return x - Math.floor(x); }; }

/** Centros de las secciones de un dedo, del nudillo a la punta. */
function eje(p: Pieza): Vector[] {
  const n = p.anilloSuave ?? 10, r: Vector[] = [];
  for (let i = 0; i + n <= p.vertices.length; i += n) r.push(medio(p.vertices.slice(i, i + n)));
  return r;
}
/** Punto a una fracción de la longitud de la línea. */
function a(l: Vector[], t: number): Vector {
  const d = l.slice(1).map((v, i) => distancia(v, l[i]));
  let falta = d.reduce((s, x) => s + x, 0) * t;
  for (let i = 0; i < d.length; i++) { if (falta <= d[i] && d[i] > 0) return sumar(l[i], escalar(restar(l[i + 1], l[i]), falta / d[i])); falta -= d[i]; }
  return l[l.length - 1];
}
const angulo = (u: Vector, v: Vector) => Math.acos(limitar(producto(unidad(u), unidad(v)), -1, 1)) * 180 / Math.PI;

const bocas = new WeakMap<Persona, { boca: Vector; coronilla: Vector }>();
function referencias(p: Persona) {
  let r = bocas.get(p);
  if (!r) {
    const cara = p.partes.get("rostro")!, labios = p.rasgos.get("labiosGruesos")!.get("rostro")!;
    let peso = 0, z = 0, y = Infinity, alto = -Infinity, yAlto = 0;
    labios.indices.forEach((i, k) => {
      const d = Math.hypot(labios.delta[k * 3], labios.delta[k * 3 + 1], labios.delta[k * 3 + 2]);
      if (d < 12 || Math.abs(cara.v[i * 3]) > .012) return;
      peso += d; z += d * cara.v[i * 3 + 2]; y = Math.min(y, cara.v[i * 3 + 1]);
    });
    for (let i = 0; i < cara.n; i++) if (cara.v[i * 3 + 2] > alto) { alto = cara.v[i * 3 + 2]; yAlto = cara.v[i * 3 + 1]; }
    bocas.set(p, r = { boca: [0, y, z / peso], coronilla: [0, yAlto, alto] });
  }
  return r;
}

/** Lleva la muñeca a su sitio con el codo junto al cuerpo: si queda muy abierto, cae hacia el costado. */
function acomodarBrazo(e: Esqueleto, L: string, meta: Vector, polo: Vector, dedos: Vector, palma: Vector, pecho: Vector): number {
  let falta = e.brazo(L, meta, polo, dedos, palma);
  for (let k = 1; k <= 8; k++) {
    const E = e.en("lowerarm01." + L);
    if (Math.hypot(E[0] - pecho[0], E[1] - pecho[1]) <= .338) break;
    // El codo baja y se arrima al costado, sin cruzar el pecho.
    falta = e.brazo(L, meta, sumar(escalar(unidad(polo), 1 - k * .1), [(pecho[0] - E[0]) * k * .16, (pecho[1] - E[1]) * k * .16, -k * .14]), dedos, palma);
  }
  return falta;
}

/** Coloca el esqueleto nuevo en la postura que pide el instrumento. Trabaja en la talla base de 1,75 m. */
const pulpas = new WeakMap<Persona, Map<string, { centro: Vector; grueso: number }>>();
/** Centro y grosor de las yemas, leídos de la malla de la piel. */
function pulpasDe(p: Persona) {
  let r = pulpas.get(p);
  if (r) return r;
  pulpas.set(p, r = new Map());
  const e = new Esqueleto(p.huesos, p.indice), q = p.partes.get("piel")!;
  for (const L of LADOS) for (let i = 1; i <= 5; i++) {
    const h = `finger${i}-3.${L}`, hueso = p.indice.get(h), o = e.cabeza0(h), d = unidad(restar(e.cola0(h), o)), puntos: Vector[] = [];
    for (let k = 0; k < q.n; k++) if (q.huesos[k * 4] === hueso && q.pesos[k * 4] > 120) puntos.push(restar([q.v[k * 3], q.v[k * 3 + 1], q.v[k * 3 + 2]], o));
    if (puntos.length < 8) continue;
    // En el pulgar la palma mira hacia los demás dedos.
    const m = e.mano0(L), hacia = i > 1 ? m.palma : restar(e.cabeza0("finger3-1." + L), o), palma = unidad(restar(hacia, escalar(d, producto(hacia, d)))), lado = cruz(d, palma);
    const medidas = (l: Vector[], u: Vector) => { const x = l.map(v => producto(v, u)); return [Math.min(...x), Math.max(...x)]; };
    const punta = medidas(puntos, d)[1];
    let grueso = .006, centro: Vector = [0, 0, 0];
    for (let n = 0; n < 3; n++) {
      const s = punta - grueso, seccion = puntos.filter(v => Math.abs(producto(v, d) - s) < .006), [a0, a1] = medidas(seccion, palma), [b0, b1] = medidas(seccion, lado);
      centro = sumar(escalar(d, s), sumar(escalar(palma, (a0 + a1) / 2), escalar(lado, (b0 + b1) / 2)));
      grueso = limitar((a1 - a0) / 2, .004, .010);
    }
    r.set(h, { centro: sumar(o, centro), grueso });
  }
  return r;
}

/** Con el brazo corto, quien no alcanza inclina el torso hacia las manos; el brazo nunca se estira. */
export function posar(p: Persona, j: Juntas, retroceso = 0, apoyar?: Apoyo): { e: Esqueleto; faltas: Record<string, number> } {
  let mejor = colocarCuerpo(p, j, retroceso, apoyar, [0, 0, 0]);
  if (!p.mano) return mejor;
  const costo = (r: typeof mejor) => Math.max(r.faltas.brazoL ?? 0, r.faltas.brazoR ?? 0), yemas = (r: typeof mejor) => Math.max(0, ...LADOS.flatMap(L => [1, 2, 3, 4, 5].map(i => r.faltas[L + i] ?? 0))), total = (r: typeof mejor) => costo(r) + Math.max(0, yemas(r) - .004), tope = j.postura?.bocaFija ? .03 : j.sentado ? .27 : .20;
  let avance: Vector = [0, 0, 0], ultimo = mejor;
  for (let k = 0; k < 6 && costo(ultimo) > .003; k++) {
    avance = sumar(avance, escalar(ultimo.pide, 1.25));
    const l = Math.hypot(...avance);
    if (l > tope) avance = escalar(avance, tope / l);
    ultimo = colocarCuerpo(p, j, retroceso, apoyar, avance);
    if (total(ultimo) < total(mejor)) mejor = ultimo;
    if (l > tope) break;
  }
  // Si el brazo ya llega pero la muñeca quedó forzada, se busca una inclinación cercana más cómoda.
  if (yemas(mejor) > .006) for (const [f, sube] of [[.9, 0], [.75, 0], [.6, 0], [1, .03], [1, .06], [.8, .04]]) {
    ultimo = colocarCuerpo(p, j, retroceso, apoyar, sumar(escalar(avance, f), [0, 0, sube]));
    if (total(ultimo) < total(mejor)) mejor = ultimo;
    if (total(mejor) < .003) break;
  }
  return mejor;
}
function colocarCuerpo(p: Persona, j: Juntas, retroceso: number, apoyar: Apoyo | undefined, avance: Vector): { e: Esqueleto; faltas: Record<string, number>; pide: Vector } {
  const e = new Esqueleto(p.huesos, p.indice), t = (v: Vector) => escalar(v, 1 / j.s), faltas: Record<string, number> = {}, ref = referencias(p), pulpa = e.pulpas = pulpasDe(p), grueso = (L: string, i: number) => pulpa.get(`finger${i}-3.${L}`)?.grueso ?? .006;
  let pide: Vector = [0, 0, 0];
  const hombros = j.hombros.map(v => sumar(t(v), avance)), pecho = medio(hombros), pelvis = t(j.pelvis), linea = restar(hombros[0], hombros[1]);
  const giroPecho = Math.atan2(linea[1], linea[0]), caida = Math.atan2(linea[2], Math.hypot(linea[0], linea[1]));
  const giroPelvis = j.sentado ? giroPecho * .25 : -(j.postura?.apoyo?.pelvis ?? 0) * Math.PI / 180;
  const carga = j.sentado || !j.postura?.cadera ? 0 : Math.sign(j.postura.cadera);
  // La cadera sube del lado que carga el peso y los hombros compensan.
  const Rp = por(girar([0, 0, 1], giroPelvis), girar([0, 1, 0], -carga * .055));
  const rCadera = medio(LADOS.map(L => e.cabeza0("upperleg01." + L))), rHombro = medio(LADOS.map(L => e.cabeza0("upperarm01." + L)));
  if (j.sentado) { e.raiz = restar(medio(j.piernas.map(q => t(q.cadera))), rCadera); e.raiz[1] += retroceso; }
  const reposo = restar(rHombro, e.cabeza0("spine05"));
  const doblar = () => {
    const desde = j.sentado ? sumar(e.raiz, e.cabeza0("spine05")) : sumar(pelvis, [0, reposo[1] - .004, 0]);
    const rumbo = sumar(restar(pecho, desde), j.sentado ? [0, retroceso, 0] : [0, 0, 0]);
    const [inclina] = doblezYTorsion(lleva(reposo, [1, 0, 0], rumbo, [1, 0, 0]), reposo);
    const R = por(inclina, por(girar([0, 0, 1], giroPecho), girar([0, 1, 0], -caida * .6)));
    e.fijar("root", Rp);
    ["spine05", "spine04", "spine03", "spine02", "spine01"].forEach((h, i) => { const k = [.1, .32, .58, .82, 1][i]; e.fijar(h, por(parte(R, k), parte(Rp, 1 - k))); });
  };
  doblar();
  // Cabeza: mismo gesto que pide la postura, con el cuello repartiendo el giro.
  const arriba = unidad(restar(t(j.coronilla), t(j.boca))), alFrente = unidad(restar(t(j.frente), t(j.boca)));
  const cabeza = lleva([0, -1, 0], restar(ref.coronilla, ref.boca), alFrente, arriba);
  const ponerCabeza = () => {
    const torso = e.de("spine01"), dif = por(cabeza, traspuesta(torso));
    ["neck01", "neck02", "neck03", "head"].forEach((h, i) => e.fijar(h, por(parte(dif, [.2, .42, .64, 1][i]), torso)));
  };
  ponerCabeza();
  const bocaEn = () => sumar(e.en("head"), aplicar(e.de("head"), restar(ref.boca, e.cabeza0("head"))));
  const tobillos = LADOS.map((L, i) => pieDe(j, i, e.cabeza0("foot." + L)[2]));
  if (!j.sentado) {
    const h = medio(LADOS.map(L => e.en("upperarm01." + L)));
    e.raiz = [pecho[0] - h[0], pecho[1] - h[1] + retroceso, 0];
    e.actualizar();
    if (j.postura?.bocaFija) { const d = restar(t(j.boca), bocaEn()); e.raiz = [e.raiz[0] + d[0], e.raiz[1] + d[1], 0]; e.actualizar(); }
    // Altura de la cadera: la pierna de carga queda casi estirada y la otra dobla la rodilla.
    let z = Infinity;
    LADOS.forEach((L, i) => {
      const S = e.en("upperleg01." + L), T = tobillos[i].tobillo, largo = distancia(e.cabeza0("upperleg01." + L), e.cabeza0("lowerleg01." + L)) + distancia(e.cabeza0("lowerleg01." + L), e.cabeza0("foot." + L));
      const lado = i === 0 ? 1 : -1, l = largo * (carga === lado || !carga ? .994 : .9985), plano = (S[0] - T[0]) ** 2 + (S[1] - T[1]) ** 2;
      z = Math.min(z, T[2] + Math.sqrt(Math.max(.01, l * l - plano)) - S[2]);
    });
    e.raiz = [e.raiz[0], e.raiz[1], z]; e.actualizar();
    if (j.postura?.bocaFija) {
      // Lo que falte en altura lo pone el pecho al inclinarse o la rodilla al doblarse.
      const dz = t(j.boca)[2] - bocaEn()[2];
      e.raiz = [e.raiz[0], e.raiz[1], e.raiz[2] + limitar(dz, -.10, .006)]; e.actualizar();
      const d = restar(t(j.boca), bocaEn()); e.raiz = [e.raiz[0] + d[0], e.raiz[1] + d[1], e.raiz[2]]; e.actualizar();
      faltas.boca = Math.hypot(...restar(t(j.boca), bocaEn()));
    }
  }
  LADOS.forEach((L, i) => {
    const { tobillo, punta } = tobillos[i], afuera = i === 0 ? 1 : -1, rodilla = j.sentado ? restar(t(j.piernas[i].rodilla), medio([e.en("upperleg01." + L), tobillo])) : sumar(punta, [afuera * .12, 0, 0]) as Vector;
    e.pierna(L, tobillo, rodilla, punta);
    faltas["pie" + L] = distancia(e.en("foot." + L), tobillo);
  });
  LADOS.forEach((L, i) => {
    const signo = i === 0 ? 1 : -1, dedos = j.manos[i]?.filter(q => q.yema) ?? [], enYema = (l: Vector[]) => l.map(v => sumar(l[l.length - 1], escalar(restar(v, l[l.length - 1]), p.mano ?? 1))), largos = dedos.filter(d => !d.pulgar).map(d => enYema(eje(d).map(t))), pulgar = dedos.find(d => d.pulgar), muñeca = t(j.muñecas[i]), codo = t(j.codos[i]);
    const m0 = e.mano0(L);
    if (largos.length < 4) return;
    const nudillos = medio(largos.map(l => l[0])), d = unidad(restar(nudillos, muñeca));
    let palma = unidad(cruz(d, restar(largos[0][0], largos[3][0])));
    if (producto(palma, cruz(m0.dedos, restar(e.cabeza0("finger2-1." + L), e.cabeza0("finger5-1." + L)))) * 0 !== 0) return;
    // El signo de la palma se copia de la mano en reposo: depende solo del lado.
    const s0 = Math.sign(producto(m0.palma, cruz(m0.dedos, restar(e.cabeza0("finger2-1." + L), e.cabeza0("finger5-1." + L)))));
    palma = escalar(palma, s0);
    // Las yemas se piden sobre la superficie del instrumento, no sobre el eje de la mano de referencia.
    const flexor = cruz(d, palma), dorsoDe = (l: Vector[]) => { const f = unidad(restar(a(l, 1), a(l, .72))), n = cruz(flexor, f); return escalar(n, -1); };
    const yemas = largos.map((l, k) => apoyar ? apoyar(l[l.length - 1], grueso(L, k + 2), dorsoDe(l)) : l[l.length - 1]);
    const H = lleva(m0.dedos, m0.palma, d, palma), meta = restar(nudillos, aplicar(H, restar(m0.nudillos, e.cabeza0("wrist." + L))));
    // La clavícula acompaña al brazo que sube o se adelanta.
    const S = e.en("upperarm01." + L), haciaCodo = unidad(restar(codo, S)), sube = limitar((Math.asin(haciaCodo[2]) * 180 / Math.PI + 35) * .22, 0, 16), alcance = distancia(S, meta) - (p.mano ? distancia(S, e.en("lowerarm01." + L)) + distancia(e.en("lowerarm01." + L), e.en("wrist." + L)) - .012 : .50);
    const adelanta = limitar(alcance * 220, 0, 16) + limitar(-haciaCodo[1] * 7, 0, 6);
    e.sumarGiro("clavicle." + L, por(girar([0, 1, 0], -signo * sube * Math.PI / 180), girar([0, 0, 1], -signo * adelanta * Math.PI / 180)));
    // El pulgar se opone: su uña mira al lado contrario del centro de los demás dedos.
    const ejePulgar = pulgar && enYema(eje(pulgar).map(t)), yemaPulgar = ejePulgar?.at(-1);
    const metaPulgar = yemaPulgar && (apoyar ? apoyar(yemaPulgar, grueso(L, 1), restar(yemaPulgar, medio(yemas))) : yemaPulgar);
    const iniciales = largos.map(l => {
      const p0 = a(l, 0), p1 = a(l, .45), p2 = a(l, .75), p3 = a(l, 1), f = restar(p1, p0);
      return [limitar(angulo(f, d) * Math.sign(producto(f, palma) || 1), -20, 85), limitar(angulo(f, restar(p2, p1)), 4, 100), limitar(angulo(restar(p2, p1), restar(p3, p2)), 3, 65)];
    });
    const hombro0 = restar(e.en("upperarm01." + L), e.en("clavicle." + L));
    let destino = meta, hacia = d, cara = palma, primera: Vector | undefined;
    /** Pone el brazo y la mano. Muñeca cómoda: si se dobla de más, la mano gira hacia el antebrazo. */
    const colocar = () => {
      const brazo = () => { faltas["brazo" + L] = acomodarBrazo(e, L, destino, restar(codo, medio([e.en("upperarm01." + L), destino])), hacia, cara, pecho); };
      brazo();
      const ante = unidad(restar(e.en("wrist." + L), e.en("lowerarm01." + L))), doblez = angulo(ante, hacia);
      if (doblez > 42) {
        const g = girar(unidad(cruz(hacia, ante)), Math.min(12, doblez - 42) * Math.PI / 180);
        hacia = aplicar(g, hacia); cara = aplicar(g, cara);
        brazo();
      }
      return doblez;
    };
    const tocarTodos = () => {
      yemas.forEach((y, k) => { faltas[L + (k + 2)] = e.tocar(L, k + 2, y, iniciales[k]); });
      if (metaPulgar) faltas[L + 1] = e.tocar(L, 1, metaPulgar, [8, 12, 14]);
    };
    // La mano se acomoda: lo que les falte a las yemas lo corrige la muñeca, y si el brazo no llega ayuda el hombro.
    let mejor = { costo: Infinity, destino, hacia, cara };
    for (let vuelta = 0; vuelta < 10; vuelta++) {
      const doblez = colocar();
      if (faltas["brazo" + L] > 0) { const S = e.en("upperarm01." + L), q = escalar(unidad(restar(destino, S)), faltas["brazo" + L]); if (!primera || Math.hypot(...q) > Math.hypot(...primera)) primera = q; }
      tocarTodos();
      const faltan = yemas.map((y, k) => restar(y, e.yema(L, k + 2)));
      if (metaPulgar) faltan.push(restar(metaPulgar, e.yema(L, 1)));
      const resto = medio(faltan), corto = faltas["brazo" + L], costo = faltan.reduce((s, f) => s + producto(f, f), 0) + (corto * 3) ** 2 + (Math.max(0, doblez - 44) * .002) ** 2;
      if (costo < mejor.costo) mejor = { costo, destino, hacia, cara };
      if (Math.max(...faltan.map(f => Math.hypot(...f))) < .0025 && corto < .001 && doblez <= 46) break;
      destino = sumar(destino, escalar(resto, .85));
      // Giro pequeño de la mano que mejor reparte lo que falta entre los dedos.
      const W = e.en("wrist." + L), brazos = faltan.map((_, k) => restar(e.yema(L, k < yemas.length ? k + 2 : 1), W)), centro = medio(brazos);
      const par = faltan.map((f, k) => cruz(restar(brazos[k], centro), restar(f, resto))).reduce(sumar), inercia = brazos.reduce((s, b) => s + distancia(b, centro) ** 2, 0), giro = Math.hypot(...par) / Math.max(1e-6, inercia);
      if (giro > .01) { const g = girar(unidad(par), Math.min(.16, giro * .7)); hacia = aplicar(g, hacia); cara = aplicar(g, cara); }
      if (corto > .001) {
        // El hombro se adelanta hacia la mano, como al alcanzar algo.
        const C = e.en("clavicle." + L), H = e.en("upperarm01." + L), q = restar(H, C);
        let va = sumar(q, escalar(unidad(restar(destino, H)), Math.min(.028, corto * 1.1)));
        // Tope de 4 cm (6 si la boca no se puede mover del instrumento): más allá el hombro se hundiría en el pecho; lo que falte lo pone el torso.
        const corrido = restar(va, hombro0), cuanto = Math.hypot(...corrido);
        const maximo = j.postura?.bocaFija ? .06 : .04;
        if (p.mano && cuanto > maximo) va = sumar(hombro0, escalar(corrido, maximo / cuanto));
        e.sumarGiro("clavicle." + L, lleva(q, [0, 0, 1], va, [0, 0, 1]));
      }
    }
    ({ destino, hacia, cara } = mejor);
    colocar(); tocarTodos();
    if (primera && faltas["brazo" + L] > .003) pide = sumar(pide, primera);
    // Con la mano quieta, el dedo que no llega a su punto se apoya en lo que tiene debajo.
    if (apoyar) for (let i = 1; i <= 5; i++) for (let paso = 0; paso < 3 && (faltas[L + i] ?? 0) > .0015; paso++) {
      const h = `finger${i}-3.${L}`, y = e.yema(L, i), f = unidad(restar(e.cola(h), e.en(h)));
      const dorso = i === 1 ? restar(y, medio([2, 3, 4, 5].map(k => e.yema(L, k)))) : escalar(cruz(cruz(hacia, cara), f), -1);
      faltas[L + i] = e.tocar(L, i, apoyar(y, grueso(L, i), dorso), i === 1 ? [8, 12, 14] : iniciales[i - 2]);
    }
  });
  return { e, faltas, pide };
}

/** Tobillo y dirección del pie, leídos del zapato que ya está puesto en el piso. */
function pieDe(j: Juntas, i: number, alto: number): { tobillo: Vector; punta: Vector } {
  const v = j.zapatos[i].vertices, c = medio(v);
  let sxx = 0, sxy = 0, syy = 0;
  for (const q of v) { const x = q[0] - c[0], y = q[1] - c[1]; sxx += x * x; sxy += x * y; syy += y * y; }
  const g = .5 * Math.atan2(2 * sxy, sxx - syy);
  let punta: Vector = [Math.cos(g), Math.sin(g), 0];
  const tobillo = medio(v.slice(-(j.zapatos[i].anilloSuave ?? 10)));
  if (producto(punta, restar(tobillo, c)) > 0) punta = escalar(punta, -1);
  const angulo = j.inclinaciones?.[i];
  if (angulo) {
    const c = Math.cos(angulo);
    return { tobillo: escalar(j.piernas[i].tobillo,1/j.s), punta:[punta[0]*c,punta[1]*c,Math.sin(angulo)] };
  }
  const suelo = Math.min(...v.map(q => q[2]));
  return { tobillo: [tobillo[0] / j.s, tobillo[1] / j.s, suelo / j.s + alto + .016], punta };
}

/** Lleva los vértices en reposo a la postura. */
/** Con camisa cerrada, la piel que baja del cuello a los hombros se recoge: al girar el tronco se salía por fuera de la tela. */
function recogerCuello(v: Float32Array, eje: number): Float32Array {
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i], y = v[i + 1] - eje, z = v[i + 2], r = Math.hypot(x, y), t = limitar((1.525 - z) / .04, 0, 1) * limitar((y + .055) / .03, 0, 1);
    if (z < 1.38 || r < .046 || t <= 0) continue;
    const k = 1 - t + t * (.046 + (r - .046) * .3) / r;
    v[i] = x * k; v[i + 1] = eje + y * k;
  }
  return v;
}

/** Quita el bulto que se forma en la entrepierna al abrir las piernas o girar la cadera. */
function alisarEntrepierna(q: Parte, v: Float32Array): Float32Array {
  const { inicio, vecino, borde } = tejido(q), zona: [number, number][] = [];
  for (let i = 0; i < q.n; i++) {
    const t = limitar((.17 - Math.abs(q.v[i * 3])) / .05, 0, 1) * limitar((q.v[i * 3 + 2] - .74) / .06, 0, 1) * limitar((.97 - q.v[i * 3 + 2]) / .04, 0, 1);
    if (t > 0 && !borde[i]) zona.push([i, t * .6]);
  }
  for (let vuelta = 0; vuelta < 14; vuelta++) {
    const antes = v.slice();
    for (const [i, t] of zona) for (let k = 0; k < 3; k++) {
      let m = 0; for (let a = inicio[i]; a < inicio[i + 1]; a++) m += antes[vecino[a] * 3 + k];
      v[i * 3 + k] += (m / Math.max(1, inicio[i + 1] - inicio[i]) - antes[i * 3 + k]) * t;
    }
  }
  return v;
}

function vestirHuesos(q: Parte, reposo: Float32Array, e: Esqueleto, s: number, complexion = 0): Float32Array {
  const r = new Float32Array(reposo.length), n = e.huesos.length, M = new Float64Array(n * 12);
  for (let i = 0; i < n; i++) {
    const g = e.giro[i], o = e.huesos[i][2], d = restar(e.puesto[i], aplicar(g, o));
    for (let f = 0; f < 3; f++) { M[i * 12 + f * 4] = g[f][0]; M[i * 12 + f * 4 + 1] = g[f][1]; M[i * 12 + f * 4 + 2] = g[f][2]; M[i * 12 + f * 4 + 3] = d[f]; }
  }
  for (let i = 0; i < q.n; i++) {
    const z = reposo[i * 3 + 2], dx = reposo[i * 3], dy = reposo[i * 3 + 1];
    const d = complexion && volumenTorso(dx,z,complexion);
    const x = dx*(1+d), y = dy+(dy-.06)*d*.75;
    let X = 0, Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) {
      const w = q.pesos[i * 4 + k] / 255;
      if (!w) continue;
      const m = q.huesos[i * 4 + k] * 12;
      X += w * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); Y += w * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]); Z += w * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]);
    }
    r[i * 3] = X * s; r[i * 3 + 1] = Y * s; r[i * 3 + 2] = Z * s;
  }
  return r;
}

/** La falda del saco descansa por fuera del pantalón: sobre los muslos al sentarse y sin meterse en el pliegue de la cadera. */
function caerSaco(q: Parte, v: Float32Array, pantalon: Parte, vp: Float32Array, talla: number): Float32Array {
  const { inicio, vecino } = tejido(q), n = normales([{ q: pantalon, v: vp }])[0], lado = .05 * talla, aire = .010 * talla, casilla = (x: number) => Math.floor(x / lado) + 64, mapa = new Map<number, number[]>(), zona: [number, number][] = [];
  for (let i = 0; i < pantalon.n; i++) if (pantalon.v[i * 3 + 2] > .55) { const k = (casilla(vp[i * 3]) * 256 + casilla(vp[i * 3 + 1])) * 256 + casilla(vp[i * 3 + 2]), l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); }
  for (let i = 0; i < q.n; i++) if (Math.abs(q.v[i * 3]) < .26) { const t = limitar((1.13 - q.v[i * 3 + 2]) / .05, 0, 1); if (t) zona.push([i, t]); }
  for (let vuelta = 0; vuelta < 7; vuelta++) {
    for (const [i, t] of zona) {
      const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2], a = casilla(x), b = casilla(y), c = casilla(z);
      let cerca = -1, menor = Infinity;
      for (let h = -1; h <= 1; h++) for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) for (const p of mapa.get(((a + h) * 256 + b + k) * 256 + c + m) ?? []) { if (Math.abs(pantalon.v[p * 3 + 2] - Math.min(1.02, q.v[i * 3 + 2])) > .07) continue; const d = (vp[p * 3] - x) ** 2 + (vp[p * 3 + 1] - y) ** 2 + (vp[p * 3 + 2] - z) ** 2; if (d < menor) { menor = d; cerca = p; } }
      if (cerca < 0) continue;
      const o = cerca * 3, l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1, d = ((x - vp[o]) * n[o] + (y - vp[o + 1]) * n[o + 1] + (z - vp[o + 2]) * n[o + 2]) / l;
      if (d < aire) for (let h = 0; h < 3; h++) v[i * 3 + h] += n[o + h] / l * (aire - d) * t;
    }
    if (vuelta === 6) break;
    for (let k = 0; k < 4; k++) { const antes = v.slice(); for (const [i, t] of zona) { const m = inicio[i + 1] - inicio[i]; for (let h = 0; h < 3; h++) { let s = 0; for (let a = inicio[i]; a < inicio[i + 1]; a++) s += antes[vecino[a] * 3 + h]; v[i * 3 + h] += (s / Math.max(1, m) - antes[i * 3 + h]) * .5 * t * (k % 2 ? -.9 : 1); } } }
  }
  return v;
}

/** Normales suaves. Las partes que comparten borde en reposo se cosen entre sí. */
function normales(partes: { q: Parte; v: Float32Array }[]): Float32Array[] {
  const salida = partes.map(({ q, v }) => {
    const n = new Float32Array(v.length);
    for (let i = 0; i < q.tri.length; i += 3) {
      const [i0, i1, i2] = [q.origen[q.tri[i]] * 3, q.origen[q.tri[i + 1]] * 3, q.origen[q.tri[i + 2]] * 3];
      const ax = v[i1] - v[i0], ay = v[i1 + 1] - v[i0 + 1], az = v[i1 + 2] - v[i0 + 2], bx = v[i2] - v[i0], by = v[i2 + 1] - v[i0 + 1], bz = v[i2 + 2] - v[i0 + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      for (const k of [i0, i1, i2]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
    }
    return n;
  });
  if (partes.length > 1) {
    const costura = new Map<string, [number, number][]>();
    partes.forEach(({ q }, p) => { for (let i = 0; i < q.n; i++) { const k = q.v[i * 3] + "," + q.v[i * 3 + 1] + "," + q.v[i * 3 + 2], l = costura.get(k); if (l) l.push([p, i]); else costura.set(k, [[p, i]]); } });
    for (const l of costura.values()) if (l.length > 1) for (let c = 0; c < 3; c++) { const s = l.reduce((t, [p, i]) => t + salida[p][i * 3 + c], 0); for (const [p, i] of l) salida[p][i * 3 + c] = s; }
  }
  return salida;
}

const PELO: Record<"hombre" | "mujer", Record<Required<Apariencia>["cabello"], string | undefined>> = {
  hombre: { corto: "corto", rapado: undefined, ondulado: "ondulado", rizado: "short01", "rizos definidos": "afro01", afro: "afro01", trenzas: "braid01", largo: "largo", recogido: "chongo", "cola alta": "cola", "sin cabello": undefined },
  mujer: { corto: "bob02", rapado: "short01", ondulado: "bob01", rizado: "afro01", "rizos definidos": "afro01", afro: "afro01", trenzas: "braid01", largo: "largo", recogido: "chongo", "cola alta": "cola", "sin cabello": undefined },
};
const TAPA = {
  hombre: { camisa: "male_casualsuit03", chaleco: "p_chaleco", camiseta: "p_camiseta", chaqueta: "p_chaqueta", saco: "p_saco", jean: "p_jean", vestir: "p_vestir", falda: "", zapato_shoes01: "shoes01", zapato_shoes05: "shoes05", zapato_shoes03: "" },
  mujer: { camisa: "p_camisa", chaleco: "p_chaleco", camiseta: "p_camiseta", chaqueta: "p_chaqueta", saco: "p_saco", jean: "p_jean", vestir: "p_vestir", falda: "p_falda", zapato_shoes01: "", zapato_shoes03: "shoes03", zapato_shoes05: "shoes05" },
} as const;

/** Peinados esculpidos mechón por mechón; los demás usan la lámina de su propio modelo. */
const MECHONES = new Set(["corto", "ondulado", "largo", "cola", "chongo"]);

interface Prenda { parte: string; lamina: string; color: Vector; f: Fisico }
/** Paño liso de traje: sin trama ni pelusa. */
const PANO: Fisico = { rugosidad: .85, metal: 0, tipo: ACABADO.mate, marca: 0 };
const TELA: Fisico = { rugosidad: .90, metal: 0, tipo: ACABADO.tela, marca: 1 }, CUERO: Fisico = { rugosidad: .70, metal: 0, tipo: ACABADO.mate, marca: 1 };
const mezclar = (x: Vector, y: Vector, t: number): Vector => sumar(escalar(x, 1 - t), escalar(y, t));

/** Prendas que corresponden a la apariencia elegida. */
function vestuario(ap: Required<Apariencia>, azar: (n: number) => number): { prendas: Prenda[]; tapas: string[] } {
  const mujer = ap.silueta === "mujer", s = mujer ? "m_" : "h_", tapa = TAPA[ap.silueta], corte = corteDe(ap), deTraje = esTraje(corte), camisa = conLuz(aRgb(ap.camisa), deTraje ? .055 : .15), pantalon = conLuz(aRgb(ap.pantalon), deTraje ? .06 : ap.prenda === "pantalón" ? .31 : .17), suela = aRgb(ap.zapatos), zapatos = escalar(mezclar(suela, [1, 1, 1].map(() => (suela[0] + suela[1] + suela[2]) / 3) as Vector, .32), .84);
  const prendas: Prenda[] = [], tapas: string[] = [], pon = (p: keyof typeof tapa, lamina: string, color: Vector, f = TELA) => { prendas.push({ parte: p, lamina, color, f }); tapas.push(tapa[p]); };
  const clara = [205, 203, 197] as Vector, propia = (camisa[0] + camisa[1] + camisa[2]) / 3 > 125 ? [104, 118, 136] as Vector : clara;
  if (corte === "camiseta") pon("camiseta", s + "camiseta", camisa);
  else if (corte === "chaqueta" || deTraje) { pon("chaqueta", "h_chaqueta", camisa); prendas.push({ parte: "interior", lamina: "h_interior", color: corte === "traje y camisa blanca" ? [198, 200, 203] : deTraje ? escalar(mezclar(camisa, [96, 100, 108], .5), .5) : mezclar(propia, camisa, .12), f: TELA }); }
  else if (corte === "elegante" && ap.prenda !== "vestido") {
    pon("saco", "h_saco", camisa);
    prendas.push({ parte: "blanca", lamina: "h_blanca", color: clara, f: TELA }, { parte: "corbata", lamina: "h_corbata", color: mezclar(camisa, [60, 66, 84], .55), f: { ...TELA, marca: 2 } });
  } else { pon("camisa", s + "camisa", camisa); if (!mujer) prendas.push({ parte: "puno", lamina: "h_camisa", color: camisa, f: TELA }, { parte: "tapeta", lamina: "h_camisa", color: camisa, f: TELA }, { parte: "boton", lamina: "h_camisa", color: mezclar(camisa, [70, 62, 54], .55), f: { rugosidad: .45, metal: 0, tipo: ACABADO.mate, marca: 1 } }); }
  // El chaleco es más oscuro que el pantalón y nunca negro: se separa de la camisa y del fondo.
  if (corte === "chaleco") {
    const color = mezclar(pantalon, [62, 68, 80], .52);
    pon("chaleco", s + "chaleco", color, { ...TELA, marca: 2 });
    // La camisa abre por delante: el cierre del chaleco cubre esa abertura con su propia tapeta.
    if (!mujer) prendas.push({ parte: "cierre", lamina: "h_camisa", color, f: TELA }, { parte: "botonadura", lamina: "h_camisa", color: escalar(color, .55), f: { rugosidad: .45, metal: 0, tipo: ACABADO.mate, marca: 1 } });
  }
  if (ap.prenda === "vestido") pon("falda", "m_falda", camisa); else if (ap.prenda === "falda") pon("falda", "m_falda", pantalon);
  else if (corte === "elegante" || corte === "chaleco") pon("vestir", "h_vestir", pantalon); else { pon("jean", s + "jean", pantalon); if (!mujer) prendas.push({ parte: "vuelta", lamina: "h_camisa", color: mezclar(pantalon, [140, 148, 158], .26), f: TELA }); }
  const formal = corte === "elegante" || corte === "chaleco" || corte === "guayabera" || deTraje || ap.prenda !== "pantalón";
  if (formal || (corte !== "camiseta" && azar(3) < .8 && (zapatos[0] + zapatos[1] + zapatos[2]) / 3 < 170)) pon(mujer ? "zapato_shoes03" : "zapato_shoes01", mujer ? "m_zapato_shoes03" : "h_zapato_shoes01", zapatos, CUERO);
  else pon("zapato_shoes05", "h_zapato_shoes05", zapatos, CUERO);
  return { prendas, tapas };
}

/** Lleva la ropa elegida a las prendas del cuerpo nuevo: camisa, manga corta, chaleco, saco abierto, pantalón y zapato. */
function vestirCuerpo(ap: Required<Apariencia>, prendas: readonly Prenda[], partes: ReadonlyMap<string, Parte>): Prenda[] {
  const color = (...n: string[]) => prendas.find(q => n.includes(q.parte))?.color, r: Prenda[] = [], pon = (parte: string, c: Vector, f = TELA) => r.push({ parte, lamina: "", color: c, f });
  const abierto = color("chaqueta"), corta = color("camiseta"), chaleco = color("saco", "chaleco"), camisa = color("blanca", "interior", "camisa") ?? color("falda")!;
  if (corta) pon("camiseta", corta); else pon("camisa", camisa);
  if (abierto) pon("saco", abierto, partes.has("solapa") ? PANO : TELA);
  if (abierto && partes.has("solapa")) pon("solapa", mezclar(abierto, [255, 255, 255], .08), PANO);
  if (chaleco && partes.has("botonadura")) pon("botonadura", escalar(chaleco, .5), { rugosidad: .45, metal: 0, tipo: ACABADO.mate });
  if (chaleco) pon("chaleco", chaleco);
  else if (!corta && !abierto) pon("boton", mezclar(camisa, [70, 62, 54], .55), { rugosidad: .45, metal: 0, tipo: ACABADO.mate });
  const falda = ap.silueta === "mujer" ? prendas.find(q => q.parte === "falda") : undefined, pantalon = color("jean", "vestir") ?? (falda ? undefined : color("falda"));
  if (pantalon) pon("pantalon", escalar(mezclar(pantalon, [1, 1, 1].map(() => (pantalon[0] + pantalon[1] + pantalon[2]) / 3) as Vector, .30), .96)); else if (falda) r.push(falda);
  const zapato = prendas.at(-1)!.color;
  pon("zapato", zapato, CUERO);
  if (partes.has("suela")) pon("suela", escalar(zapato, .42), { rugosidad: .85, metal: 0, tipo: ACABADO.mate });
  if (partes.has("empeine")) pon("empeine", aRgb(tonosPiel[ap.piel]), { rugosidad: .70, metal: 0, tipo: ACABADO.piel });
  if (pantalon && partes.has("correa")) {
    // La correa combina con el zapato; si es claro, va en café.
    pon("correa", (zapato[0] + zapato[1] + zapato[2]) / 3 < 150 ? zapato : [104, 62, 38], CUERO);
    pon("hebilla", [186, 150, 92], { rugosidad: .30, metal: 1, tipo: ACABADO.metal });
    pon("pasador", r.find(q => q.parte === "pantalon")!.color);
  }
  return r;
}

/** Rasgos del rostro según lo elegido, más una variación propia para que nadie repita cara. */
/** Rasgos de cada persona que no se eligen en el panel: cuánto puede variar cada uno hacia lado y lado. */
const FISONOMIA: readonly (readonly [string, number])[] = [
  ["narizLarga", 1.5], ["narizSaliente", 1.2], ["puntaAncha", 1.3], ["bocaAncha", 1.5], ["bocaBaja", .9], ["ojosJuntos", 1.6], ["ojosAltos", 1.1], ["cejasAltas", .9], ["cejasArco", .9],
  ["pomulos", 1.1], ["mejillas", .8], ["quijada", 1], ["mentonLargo", .55], ["corazon", 1], ["rectangular", .35], ["orejas", .7], ["narizAncha", .5], ["labiosGruesos", .45], ["ojosRedondos", .4], ["asimetria", 1.1],
];
/** Lo que hace a alguien ser la misma persona: la ropa, el sombrero y el gesto no le cambian la cara. */
const identidad = (ap: Required<Apariencia>) => [ap.silueta, ap.piel, ap.cabello, ap.colorCabello, ap.rostro, ap.nariz, ap.labios, ap.ojos, ap.barba, ap.gafas].join("|");

/** De 0..1 a -1..1, con pocos valores cerca del cero: así nadie queda con la cara media. */
const rareza = (x: number) => { const v = x * 2 - 1; return Math.sign(v) * Math.abs(v) ** .7; };

export function rasgosDe(ap: Required<Apariencia>, j: Pick<Juntas, "gesto" | "conBoquilla" | "fase">, azar = semilla(identidad(ap))): Map<string, number> {
  const r = new Map<string, number>(), mas = (n: string, v: number) => r.set(n, (r.get(n) ?? 0) + v);
  if (ap.piel === "oscura") mas("afro", .95); else if (ap.piel === "morena") mas("afro", .6); else if (ap.piel === "trigueña") { mas("afro", .22); mas("asia", .18); } else if (ap.piel === "media") mas("asia", .12);
  if (ap.colorCabello === "canoso") mas("edad", 1); else mas("edad", azar(1) * .35);
  if (ap.rostro !== "ovalado") mas(ap.rostro, 1);
  const nariz = { romana: "", fina: "narizFina", ancha: "narizAncha", aguileña: "narizAguila", respingada: "narizRespinga" }[ap.nariz], labios = { medios: "", finos: "labiosFinos", gruesos: "labiosGruesos" }[ap.labios];
  const ojos = { almendrados: "", redondos: "ojosRedondos", rasgados: "ojosRasgados", caídos: "ojosCaidos" }[ap.ojos];
  for (const n of [nariz, labios, ojos]) if (n) mas(n, 1);
  FISONOMIA.forEach(([n, tope], i) => mas(n, rareza(azar(20 + i)) * tope));
  // Dos rasgos del mismo sitio no se suman hasta la caricatura.
  const tope = (n: string, max: number) => r.set(n, Math.min(r.get(n) ?? 0, max));
  if (ap.rostro === "redondo") { tope("mejillas", .15); tope("corazon", .4); }
  if (ap.rostro === "cuadrado") { tope("quijada", .2); tope("mentonLargo", .15); tope("rectangular", 0); }
  if ((r.get("pomulos") ?? 0) > .4) tope("mejillas", .15);
  tope("narizAncha", 1.1); tope("labiosGruesos", 1.1);
  if (nariz === "narizAguila") { tope("narizLarga", .6); tope("narizSaliente", .3); }
  // Los párpados pesados y los surcos solo suman: al revés borrarían la expresión.
  mas("parpadoPesado", azar(50) ** 2 * .9); mas("surcos", (ap.colorCabello === "canoso" ? .8 : 0) + azar(51) * .6);
  const auto = ap.expresion === "automática", canta = j.gesto === "voz";
  if (canta) {
    mas("canto", j.fase === undefined ? .46 : .16 + .64 * j.fase / 100);
    if (j.fase !== undefined) {
      if (ap.expresion === "sonriente") mas("sonrisa", .45);
      if (ap.expresion === "concentrada") mas("foco", .48);
    }
  }
  else if (j.conBoquilla) mas("embocadura", 1);
  else if (ap.expresion === "sonriente" || (auto && (j.gesto === "botones" || j.gesto === "parche" || j.gesto === "cajon"))) mas("sonrisa", ap.expresion === "sonriente" ? 1 : .6);
  else if (ap.expresion === "concentrada") mas("foco", .55);
  // En reposo, un gesto sereno: concentrado pero sin ceño, con la comisura apenas arriba.
  else if (auto) { mas("foco", .12); mas("sonrisa", .30); }
  if (!canta) mas("parpado", ap.expresion === "concentrada" ? .5 : .18);
  return r;
}

/** Desplazamiento de cada vértice del rostro por los rasgos elegidos. */
export function mover(p: Persona, nombre: string, rasgos: Map<string, number>): Float32Array {
  const q = p.partes.get(nombre)!, d = new Float32Array(q.n * 3);
  for (const [n, w] of rasgos) {
    const r = p.rasgos.get(n)?.get(nombre);
    if (r && w) r.indices.forEach((i, k) => { for (let c = 0; c < 3; c++) d[i * 3 + c] += r.delta[k * 3 + c] / 20000 * w; });
  }
  return d;
}

/** Cuánto debe retroceder el cuerpo para que la ropa no atraviese la espalda del instrumento. */
function contactoConInstrumento(ropa: Float32Array[], instrumento: Pieza[], fijo: boolean, s: number): number {
  const paso = .025 * s, atras = new Map<string, number>(), delante = new Map<string, number>(), clave = (x: number, z: number) => Math.round(x / paso) + "," + Math.round(z / paso);
  for (const p of instrumento) for (const c of p.caras) {
    const v = c.map(i => p.vertices[i]), m = Math.max(1, Math.ceil(Math.max(...v.map((q, i) => Math.hypot(q[0] - v[(i + 1) % v.length][0], q[2] - v[(i + 1) % v.length][2]))) / paso));
    if (m > 60) continue;
    for (let t = 1; t + 1 < v.length; t++) for (let i = 0; i <= m; i++) for (let k = 0; k <= m - i; k++) {
      const u = i / m, w = k / m, q = v[0].map((x, h) => x + (v[t][h] - x) * u + (v[t + 1][h] - x) * w), g = clave(q[0], q[2]);
      if (q[1] > (atras.get(g) ?? -Infinity)) atras.set(g, q[1]);
    }
  }
  for (const v of ropa) for (let i = 0; i < v.length; i += 3) { const g = clave(v[i], v[i + 2]); if (atras.has(g) && v[i + 1] < (delante.get(g) ?? Infinity)) delante.set(g, v[i + 1]); }
  const cruces = [...delante].map(([g, y]) => atras.get(g)! - y).sort((x, y) => y - x);
  if (cruces.length < 6) return 0;
  const hondo = cruces[Math.floor(cruces.length * .06)] + .002 * s;
  return limitar(hondo, fijo ? -.06 * s : 0, .14 * s);
}

/** Parte cada triángulo en cuatro y curva los bordes según las normales: de cerca no se ven facetas. */
const vecinos = new WeakMap<Parte, { inicio: Uint32Array; vecino: Uint32Array; largo: Float32Array; borde: Uint8Array }>();
/** Vecinos de cada punto de la prenda y su distancia sin deformar. */
function tejido(q: Parte) {
  let t = vecinos.get(q);
  if (t) return t;
  const lazos = Array.from({ length: q.n }, () => new Set<number>()), lados = new Map<number, number>(), borde = new Uint8Array(q.n);
  for (let i = 0; i < q.tri.length; i += 3) for (let k = 0; k < 3; k++) { const a = q.origen[q.tri[i + k]], b = q.origen[q.tri[i + (k + 1) % 3]]; if (a !== b) { lazos[a].add(b); lazos[b].add(a); const l = Math.min(a, b) * 65536 + Math.max(a, b); lados.set(l, (lados.get(l) ?? 0) + 1); } }
  // Un lado con un solo triángulo es orilla de la prenda: ruedo, cuello o puño.
  for (const [l, veces] of lados) if (veces === 1) borde[Math.floor(l / 65536)] = borde[l % 65536] = 1;
  const inicio = new Uint32Array(q.n + 1), vecino: number[] = [], largo: number[] = [];
  lazos.forEach((l, a) => { for (const b of l) { vecino.push(b); largo.push(Math.hypot(q.v[a * 3] - q.v[b * 3], q.v[a * 3 + 1] - q.v[b * 3 + 1], q.v[a * 3 + 2] - q.v[b * 3 + 2])); } inicio[a + 1] = vecino.length; });
  vecinos.set(q, t = { inicio, vecino: Uint32Array.from(vecino), largo: Float32Array.from(largo), borde });
  return t;
}
/** Donde la pose amontona la tela (axila, hombro, codo), la deja caer lisa; el resto conserva sus pliegues. */
function asentar(q: Parte, v: Float32Array, talla: number): Float32Array {
  const { inicio, vecino, largo, borde } = tejido(q), n = q.n, antes = v, normal = normales([{ q, v }])[0];
  let peso = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let peor = 0;
    for (let k = inicio[i]; k < inicio[i + 1]; k++) { const b = vecino[k] * 3, a = i * 3, r = Math.hypot(v[a] - v[b], v[a + 1] - v[b + 1], v[a + 2] - v[b + 2]) / Math.max(1e-5, largo[k] * talla); peor = Math.max(peor, r < 1 ? 1 - r : (r - 1) * .8); }
    peso[i] = limitar((peor - .20) / .30, 0, 1);
  }
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const p = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let k = inicio[i]; k < inicio[i + 1]; k++) s += peso[vecino[k]]; p[i] = Math.max(peso[i], s / Math.max(1, inicio[i + 1] - inicio[i])); }
    peso = p;
  }
  for (let vuelta = 0; vuelta < 14; vuelta++) {
    const w = v.slice();
    for (let i = 0; i < n; i++) {
      const total = inicio[i + 1] - inicio[i];
      if (peso[i] < .02 || borde[i]) continue;
      for (let h = 0; h < 3; h++) { let s = 0; for (let k = inicio[i]; k < inicio[i + 1]; k++) s += v[vecino[k] * 3 + h]; w[i * 3 + h] += (s / total - v[i * 3 + h]) * .55 * peso[i]; }
    }
    v = w;
  }
  // Alisar encoge: lo que la tela se haya hundido hacia el cuerpo se devuelve casi todo.
  for (let i = 0; i < n * 3; i += 3) {
    const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1, d = ((v[i] - antes[i]) * normal[i] + (v[i + 1] - antes[i + 1]) * normal[i + 1] + (v[i + 2] - antes[i + 2]) * normal[i + 2]) / l;
    if (d < 0) for (let h = 0; h < 3; h++) v[i + h] -= normal[i + h] / l * d * .65;
  }
  return v;
}
const HOLGADAS = /^(camisa|camiseta|chaqueta|saco)$/;

/** Color de cada punto: el fondo de los pliegues y las uniones de los dedos recibe menos luz de alrededor. */
function matizar(q: Parte, v: Float32Array, n: Float32Array, color: Vector, f: Fisico, talla: number): (i: number) => Vector {
  const tela = f.tipo === ACABADO.tela, piel = f.tipo === ACABADO.piel;
  if (!tela && !piel) return () => color;
  const { inicio, vecino, borde } = tejido(q);
  let w = v;
  for (let vuelta = 0; vuelta < (tela ? 4 : 2); vuelta++) {
    const s = new Float32Array(v.length);
    for (let i = 0; i < q.n; i++) { const t = inicio[i + 1] - inicio[i] || 1; for (let h = 0; h < 3; h++) { let m = 0; for (let k = inicio[i]; k < inicio[i + 1]; k++) m += w[vecino[k] * 3 + h]; s[i * 3 + h] = m / t; } }
    w = s;
  }
  const hondo = new Float32Array(q.n);
  for (let i = 0; i < q.n; i++) {
    if (borde[i]) continue;
    const o = i * 3, l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1, d = ((w[o] - v[o]) * n[o] + (w[o + 1] - v[o + 1]) * n[o + 1] + (w[o + 2] - v[o + 2]) * n[o + 2]) / l / talla;
    hondo[i] = tela ? limitar(d / .0060 * .12, -.05, .14) : limitar(d / .0026 * .14, -.03, .20);
  }
  const t = q.tono;
  return i => { const k = 1 - hondo[i]; return [0, 1, 2].map(h => Math.min(255, color[h] * k * (piel && h ? 1 - Math.max(0, hondo[i]) * .25 : 1) * (t ? t[i * 3 + h] / 128 : 1))) as Vector; };
}

function suave(c: Constructor, q: Parte, v: Float32Array, n: Float32Array, color: (i: number) => Vector, f: Fisico, textura: Impreso | undefined, sirve?: (i: number) => boolean) {
  const V: Vector[] = [], N: Vector[] = [], uv: [number, number][] = [], indices: number[] = [], medios = new Map<number, number>(), C: Vector[] = [];
  for (let i = 0; i < q.s; i++) {
    const o = q.origen[i] * 3, l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1;
    V.push([v[o], v[o + 1], v[o + 2]]); N.push([n[o] / l, n[o + 1] / l, n[o + 2] / l]); uv.push([q.uv[i * 2] / 65535, 1 - q.uv[i * 2 + 1] / 65535]); C.push(color(q.origen[i]));
  }
  const mitad = (a: number, b: number) => {
    const k = a < b ? a * 65536 + b : b * 65536 + a, ya = medios.get(k);
    if (ya !== undefined) return ya;
    // Punto medio llevado al promedio de los planos tangentes de sus extremos.
    const A = V[a], B = V[b], na = N[a], nb = N[b], d = restar(B, A), g = (producto(d, nb) - 0) * .125, h = producto(d, na) * .125;
    const m: Vector = [(A[0] + B[0]) / 2 + nb[0] * g - na[0] * h, (A[1] + B[1]) / 2 + nb[1] * g - na[1] * h, (A[2] + B[2]) / 2 + nb[2] * g - na[2] * h];
    const s = sumar(na, nb), l = Math.hypot(...s) || 1;
    medios.set(k, V.push(m) - 1); N.push(escalar(s, 1 / l)); uv.push([(uv[a][0] + uv[b][0]) / 2, (uv[a][1] + uv[b][1]) / 2]); C.push(escalar(sumar(C[a], C[b]), .5));
    return V.length - 1;
  };
  for (let i = 0; i < q.tri.length; i += 3) {
    const [x, y, z] = [q.tri[i], q.tri[i + 1], q.tri[i + 2]];
    if (sirve && !(sirve(q.origen[x]) && sirve(q.origen[y]) && sirve(q.origen[z]))) continue;
    const a = mitad(x, y), b = mitad(y, z), d = mitad(z, x);
    indices.push(x, a, d, a, y, b, d, b, z, a, b, d);
  }
  c.superficie(V, N, C, uv, f, [{ textura, indices }]);
}

/** Sube un color hasta la luz mínima que lo separa del fondo; si ya la tiene, no lo cambia. */
function conLuz(color: Vector, minima: number): Vector {
  const lineal = (x: number) => ((x / 255 + .055) / 1.055) ** 2.4, luz = (c: Vector) => .2126 * lineal(c[0]) + .7152 * lineal(c[1]) + .0722 * lineal(c[2]);
  for (let k = 0; k <= 1; k += .04) { const tope = Math.min(1 + k, 232 / Math.max(...color, 1)), c = mezclar(escalar(color, Math.max(1, tope)), [176, 180, 188], Math.max(0, k - .4)) as Vector; if (luz(c) >= minima) return c; }
  return color;
}

/** Pone solo el cuello y la cabeza, con la boca en la boquilla: el cuerpo del trompetista ya trae su postura. */
function posarCabeza(p: Persona, j: Juntas): Esqueleto {
  const e = new Esqueleto(p.huesos, p.indice), t = (v: Vector) => escalar(v, 1 / j.s), ref = referencias(p);
  const cabeza = lleva([0, -1, 0], restar(ref.coronilla, ref.boca), unidad(restar(t(j.frente), t(j.boca))), unidad(restar(t(j.coronilla), t(j.boca))));
  ["neck01", "neck02", "neck03", "head"].forEach((h, i) => e.fijar(h, parte(cabeza, [.2, .42, .64, 1][i])));
  e.actualizar();
  // La embocadura recoge los labios: la cabeza avanza un centímetro hasta apoyarlos.
  e.raiz = sumar(e.raiz, restar(sumar(t(j.boca), [0, j.conBoquilla ? -.010 : 0, 0]), sumar(e.en("head"), aplicar(e.de("head"), restar(ref.boca, e.cabeza0("head"))))));
  e.actualizar();
  return e;
}

/** La mujer comparte la postura: cintura y piernas más angostas, y busto. */
const talleMujer = (q: Parte): Parte => {
  const v = q.v.slice(), campana = (x: number, c: number, a: number) => Math.exp(-(((x - c) / a) ** 2));
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i], y = v[i + 1], z = v[i + 2], cintura = campana(z, 1.14, .10), manga = z > 1.2 ? limitar((-.05 - y) / .09, 0, 1) : 0, k = 1 - (.05 + .09 * cintura) * (1 - manga);
    if (q.nombre !== "piel") { v[i] = x * k; v[i + 1] = y * (1 - .08 * cintura); }
    if (y > -.17 && y < -.02 && Math.abs(x) < .15) v[i + 1] -= .024 * campana(Math.abs(x), .072, .05) * campana(z, 1.35, .065);
  }
  return { ...q, v };
};
/** Falda con vuelo que sale por debajo del ruedo de la camisa. */
function faldaDelTrompetista(): Parte {
  const n = 96, filas = 26, v: number[] = [], tri: number[] = [];
  for (let f = 0; f <= filas; f++) for (let k = 0; k < n; k++) {
    const t = f / filas, g = k / n * 2 * Math.PI, pliegue = 1 + .055 * t * Math.cos(g * 11 + Math.sin(g * 3)) + .02 * t * Math.cos(g * 5);
    v.push(-.005 + Math.cos(g) * (.150 + .085 * t) * pliegue, .005 + Math.sin(g) * (.118 + .075 * t) * pliegue, 1.02 - .52 * t);
    if (f < filas) { const a = f * n + k, b = f * n + (k + 1) % n; tri.push(a, a + n, b, b, a + n, b + n); }
  }
  const total = v.length / 3;
  return { nombre: "falda", n: total, v: Float32Array.from(v), huesos: new Uint8Array(0), pesos: new Uint8Array(0), s: total, origen: Uint16Array.from({ length: total }, (_, i) => i), uv: new Uint16Array(total * 2), tri: Uint16Array.from(tri), tapa: new Map() };
}
/** Piernas sin pantalón: siguen el eje de las del modelo, con pantorrilla y rodilla propias. */
function piernasDesnudas(q: Parte): Parte {
  const n = 20, v: number[] = [], tri: number[] = [], perfil = [[.075, .052], [.17, .048], [.22, .043], [.30, .050], [.38, .054], [.47, .047], [.53, .051], [.62, .058], [.76, .070]];
  for (const lado of [1, -1]) {
    const eje = perfil.map(([z]) => { let x = 0, y = 0, k = 0; for (let i = 0; i < q.v.length; i += 3) if (q.v[i] * lado > 0 && Math.abs(q.v[i + 2] - Math.max(z, .20)) < .03) { x += q.v[i]; y += q.v[i + 1]; k++; } return [x / k, y / k]; });
    const base = v.length / 3, filas = 28;
    for (let f = 0; f <= filas; f++) {
      const u = f / filas * (perfil.length - 1), i = Math.min(perfil.length - 2, Math.floor(u)), w = u - i, s = w * w * (3 - 2 * w), en = (l: number[], m: number[], h: number) => l[h] + (m[h] - l[h]) * s;
      const z = perfil[i][0] + (perfil[i + 1][0] - perfil[i][0]) * w, r = en(perfil[i], perfil[i + 1], 1), x = en(eje[i], eje[i + 1], 0), y = en(eje[i], eje[i + 1], 1);
      for (let k = 0; k < n; k++) { const g = k / n * 2 * Math.PI, c = Math.sin(g); v.push(x + Math.cos(g) * r * .95, y + c * r * (c > 0 ? 1.12 : 1), z); if (f < filas) { const o = base + f * n + k, d = base + f * n + (k + 1) % n; tri.push(o, d, o + n, d, d + n, o + n); } }
    }
  }
  const total = v.length / 3;
  return { ...q, nombre: "pierna", n: total, v: Float32Array.from(v), s: total, origen: Uint16Array.from({ length: total }, (_, i) => i), uv: new Uint16Array(total * 2), tri: Uint16Array.from(tri) };
}
/** Eje del antebrazo del modelo, del centro del puño recogido hacia atrás y hasta la muñeca. */
const BRAZO_TROMPETISTA: Record<"L" | "R", [Vector, Vector]> = { L: [[.176, -.174, 1.362], [.065, -.324, 1.462]], R: [[-.140, -.202, 1.380], [-.060, -.324, 1.472]] };
/** Grosor del antebrazo del modelo por altura y por lado de la sección, medido desde su eje. */
const VUELTAS = 16, TRAMOS = 10;
const angulos = (u: Vector): [Vector, Vector] => { const x = unidad(cruz(u, [0, 0, 1])); return [x, cruz(u, x)]; };
function grosorAntebrazo(q: Parte, [E, M]: [Vector, Vector]): (t: number, r: Vector, u: Vector) => number {
  const u = unidad(restar(M, E)), largo = distancia(E, M), [X, Y] = angulos(u), suma = new Float64Array(TRAMOS * VUELTAS), n = new Float64Array(TRAMOS * VUELTAS);
  for (let i = 0; i < q.n; i++) {
    const v = restar([q.v[i * 3], q.v[i * 3 + 1], q.v[i * 3 + 2]], E), h = producto(v, u), r = restar(v, escalar(u, h)), d = Math.hypot(...r), t = h / largo * TRAMOS - .5;
    if (d > .10 || t < -.5 || t > TRAMOS - .5) continue;
    const c = Math.round(limitar(t, 0, TRAMOS - 1)) * VUELTAS + (Math.round((Math.atan2(producto(r, Y), producto(r, X)) / (2 * Math.PI) + 1) * VUELTAS) % VUELTAS);
    suma[c] += d; n[c]++;
  }
  // Donde la manga tapa la piel no hay medida: se toma la del tramo vecino.
  const g = Float64Array.from(suma, (s, i) => n[i] ? s / n[i] : NaN);
  for (let k = 0; k < VUELTAS; k++) { for (let i = 1; i < TRAMOS; i++) if (Number.isNaN(g[i * VUELTAS + k])) g[i * VUELTAS + k] = g[(i - 1) * VUELTAS + k]; for (let i = TRAMOS - 2; i >= 0; i--) if (Number.isNaN(g[i * VUELTAS + k])) g[i * VUELTAS + k] = g[(i + 1) * VUELTAS + k]; }
  return (t, r, eje) => {
    const [x, y] = angulos(eje), a = limitar(t * TRAMOS - .5, 0, TRAMOS - 1.001), i = Math.floor(a), w = (Math.atan2(producto(r, y), producto(r, x)) / (2 * Math.PI) + 1) * VUELTAS, k = Math.floor(w), p = w - k;
    const en = (f: number) => (g[f * VUELTAS + k % VUELTAS] || .042) * (1 - p) + (g[f * VUELTAS + (k + 1) % VUELTAS] || .042) * p;
    return en(i) * (1 - a + i) + en(i + 1) * (a - i);
  };
}
/** Baja la muñeca y los nudillos derechos con las yemas quietas en los pistones: el antebrazo conserva el largo del modelo. */
export function bajarMuneca(j: Juntas): Juntas {
  // La mano de la mujer es más corta: su muñeca baja un poco más.
  const mas = j.apariencia?.silueta === "mujer" ? 1.5 : 1.2, baja = (v: Vector, d: number): Vector => [v[0], v[1], v[2] - d * mas * j.s];
  return { ...j, muñecas: [j.muñecas[0], baja(j.muñecas[1], .028)], manos: [j.manos[0], j.manos[1].map(q => {
    const n = q.anilloSuave ?? 10, aros = q.vertices.length / n - 1;
    return q.yema ? { ...q, vertices: q.vertices.map((v, i) => baja(v, .022 * (1 - Math.floor(i / n) / aros))) } : q;
  })] };
}
/** Mano a la medida del antebrazo corto (20 cm): se encoge hacia las yemas y cada dedo conserva su punto de apoyo. */
const MANO_TROMPETISTA = .80;
/** Antebrazo y mano en una sola piel: nace en el codo del modelo con su grosor y llega a la mano que pisa los pistones. */
function antebrazos(q: Parte, cuerpo: Parte, e: Esqueleto, p: Persona, s: number): { v: Float32Array; sirve: (i: number) => boolean } {
  const v = vestirHuesos(cuerpo, cuerpo.v, e, 1), dentro = new Uint8Array(cuerpo.n), suave = (x: number) => { const t = limitar(x, 0, 1); return t * t * (3 - 2 * t); };
  for (const L of LADOS) {
    const [E, M] = BRAZO_TROMPETISTA[L], yemas = medio([2, 3, 4].map(k => e.yema(L, k))), encoger = (x: Vector): Vector => sumar(yemas, escalar(restar(x, yemas), MANO_TROMPETISTA)), W = encoger(e.en("wrist." + L)), C = encoger(e.en("lowerarm01." + L)), u = unidad(restar(W, C)), largo = distancia(W, C), eje = unidad(restar(W, E)), grosor = grosorAntebrazo(q, BRAZO_TROMPETISTA[L]), gira = lleva(u, [0, 0, 1], eje, [0, 0, 1]);
    const giroAnte = e.de("lowerarm01." + L), codo0 = e.cabeza0("lowerarm01." + L), mano = new Set<number>(), ante = new Set<number>();
    // Lo que cada yema se correría al encoger, repartido a lo largo de su dedo.
    const vuelve = new Map<number, Vector>();
    p.huesos.forEach(([n], i) => { const m = /^finger(\d)-(\d)\.(.)$/.exec(n); if (m && m[3] === L) { const y = e.yema(L, +m[1]); vuelve.set(i, escalar(restar(y, encoger(y)), +m[2] / 3)); } });
    p.huesos.forEach(([n], i) => { if (n.endsWith("." + L)) { if (/^(wrist|finger|metacarpal)/.test(n)) mano.add(i); else if (/^(lowerarm|upperarm)/.test(n)) ante.add(i); } });
    for (let i = 0; i < cuerpo.n; i++) {
      const h = cuerpo.huesos[i * 4];
      if (mano.has(h)) dentro[i] = 1; else if (!ante.has(h)) continue;
      const suyo = encoger([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]);
      for (let k = 0; k < 4; k++) { const d = vuelve.get(cuerpo.huesos[i * 4 + k]), w = cuerpo.pesos[i * 4 + k] / 255; if (d) for (let c = 0; c < 3; c++) suyo[c] += d[c] * w; }
      for (let c = 0; c < 3; c++) v[i * 3 + c] = suyo[c];
      // Junto al codo se usa el brazo sin doblar: así el pliegue no deja abierta la entrada de la manga.
      const recto = escalar(aplicar(giroAnte, restar([cuerpo.v[i * 3], cuerpo.v[i * 3 + 1], cuerpo.v[i * 3 + 2]], codo0)), MANO_TROMPETISTA), x = mezclar(recto, restar(suyo, C), suave((producto(recto, u) / largo - .2) / .25)), a = producto(x, u), t = a / largo, k = 1 - suave((t - .1) / .85);
      if (!mano.has(h) && t > -.04) dentro[i] = 1;
      if (k <= 0) continue;
      const r = restar(x, escalar(u, a)), d = Math.hypot(...r) || 1, meta = aplicar(gira, r), mezcla = 1 - suave((t - .16) / .62), ancho = 1 + (1.02 * (.80 + .20 * suave((t - .04) / .13)) * grosor(limitar(t, 0, 1), meta, eje) / d - 1) * mezcla;
      const nuevo = sumar(sumar(sumar(E, escalar(restar(M, E), t)), escalar(restar(W, M), t < 0 ? 0 : t > 1 ? t : suave((t - .15) / .85))), escalar(sumar(escalar(meta, k), escalar(r, 1 - k)), ancho));
      for (let c = 0; c < 3; c++) v[i * 3 + c] = nuevo[c];
    }
  }
  return { v: v.map(x => x * s), sirve: i => !!dentro[i] };
}
const variantes = new WeakMap<Map<string, Parte>, Map<string, Parte>>();
/** Partes del trompetista con la silueta elegida; se preparan una sola vez. */
function cuerpoTrompetista(base: Map<string, Parte>, mujer: boolean): Map<string, Parte> {
  if (!mujer) return base;
  let r = variantes.get(base);
  if (!r) {
    variantes.set(base, r = new Map([...base].map(([n, q]) => [n, talleMujer(q)])));
    r.set("falda", faldaDelTrompetista()); r.set("pierna", piernasDesnudas(r.get("pantalon")!));
  }
  return r;
}

type Azar = (n: number) => number;
/** Familia de láminas de piel y rostro. */
const pielBase = (ap: Required<Apariencia>, rasgos: Map<string, number>, azar: Azar) => ap.piel === "oscura" || ap.piel === "morena" ? "afr" : ap.colorCabello === "canoso" ? "may" : (rasgos.get("asia") ?? 0) > .15 && azar(5) < .5 ? "asi" : "cau";
const irisDe = (ap: Required<Apariencia>, azar: Azar) => ap.piel === "clara" ? ["brownlight", "brown", "lightblue", "brown", "green"][Math.floor(azar(7) * 5)] : azar(7) < .3 ? "brownlight" : "brown";
const barbaDe = (ap: Required<Apariencia>) => ({ "sin barba": "", bigote: "barba_bigote", candado: "barba_candado", "barba corta": "barba_corta" }[ap.barba]);
/** Sombra de afeitado: casi nadie lleva la mejilla del todo lisa. */
const conSombra = (ap: Required<Apariencia>, azar: Azar) => barbaDe(ap) !== "barba_corta" && azar(9) < .6;
/** El pelo largo se abre en la coronilla: debajo van los mechones peinados hacia atrás. */
const capasDePelo = (peinado?: string) => peinado === "largo" ? [peinado, "cola"] : peinado ? [peinado] : [];
const laminaDePelo = (nombre: string) => MECHONES.has(nombre) ? "mechon" : "pelo_" + nombre;
const laminaDeTela = (ap: Required<Apariencia>, lamina: string) => ap.tela !== "lisa" && ap.prenda === "vestido" ? `tela_${lamina}_${ap.tela}` : undefined;

/** Las láminas de rostro, cabello y tela que usa este músico, con su peinado si viaja aparte, y nada más. */
export function laminasDe(apariencia?: Apariencia): string[] {
  const ap = aparienciaCompleta(apariencia), mujer = ap.silueta === "mujer", sexo = mujer ? "m" : "h", azar = semilla(identidad(ap));
  const base = pielBase(ap, rasgosDe(ap, { gesto: "", conBoquilla: false }, azar), azar), pelo = PELO[ap.silueta][ap.cabello], r = [`rostro_${sexo}_${base}`, `piel_${sexo}_${base}`, "ceja_" + sexo, "ojo_" + irisDe(ap, azar)];
  if (ap.cabello !== "sin cabello") r.push("craneo_" + sexo);
  if (pelo) r.push(laminaDePelo(pelo));
  for (const nombre of capasDePelo(pelo)) { const archivo = archivoDePelo(ap.silueta, nombre); if (archivo) r.push(archivo); }
  if (mujer) {
    r.push("m_pestana");
    const conRelieve = new Set(["camisa", "pantalon", "zapato"]);
    for (const { parte, lamina } of vestirCuerpo(ap, vestuario(ap, azar).prendas, new Map())) {
      const tela = laminaDeTela(ap, lamina);
      if (parte === "falda") r.push(lamina, ...(tela ? [tela] : []));
      else if (conRelieve.has(parte) && !(parte === "camisa" && (ap.tela !== "lisa" || esTraje(corteDe(ap))))) r.push("relieve_m_" + parte);
    }
  } else {
    r.push("labio_h", "pestana_l");
    const barba = barbaDe(ap);
    if (barba) r.push(barba);
    if (conSombra(ap, azar)) r.push("barba_corta");
  }
  return [...new Set(r)];
}

/** Modelos y láminas que hacen falta para dibujar a los músicos de estos puestos. */
export function pedidoDeMusicos(puestos: readonly Elemento[]): { grupos: GrupoMusicos[]; laminas: string[] } {
  const grupos = new Set<GrupoMusicos>(), laminas = new Set<string>();
  for (const e of puestos) {
    const apariencia = e.musico?.apariencia, { silueta } = aparienciaCompleta(apariencia);
    grupos.add(silueta);
    if (silueta === "hombre" && acusticaDePie(e)) grupos.add("guitarrista");
    for (const n of laminasDe(apariencia)) laminas.add(n);
  }
  return { grupos: [...grupos], laminas: [...laminas] };
}

/** `completa`: la malla ya trae la correa, o también la guitarra, y esas piezas no se dibujan. */
export interface FiguraArmada { faltas: Record<string, number>; retroceso: number; busto: Busto; completa?: "correa" | "guitarra" }

/** Dibuja al músico completo. Devuelve lo que quedó sin alcanzar, para revisarlo. */
export function armarFigura(c: Constructor, j: Juntas, instrumento: Pieza[], detalle: number, alcance: readonly Pieza[] = instrumento): FiguraArmada | undefined {
  if (j.modelo?.startsWith("guitarrista") && sirveGuitarrista(j)) {
    const conGuitarra = j.modelo !== "guitarrista";
    dibujarGuitarrista(c, j, detalle, conGuitarra);
    return { faltas: {}, retroceso: 0, busto: { ropa: { vertices: [], caras: [], color: "#000000" }, punto: (x, y, z) => [x * j.s, y * j.s, z * j.s] }, completa: conGuitarra ? "guitarra" : "correa" };
  }
  const ap = aparienciaCompleta(j.apariencia), cuerpoNuevo = esTraje(corteDe(ap)) ? trajeDe(ap.silueta) : cuerpoDe(ap.silueta), conCuerpoPropio = !j.torsoPersonalizado && (j.gesto === "pistones" && trompetista() || j.modelo === "violin" && violinista());
  const p = conCuerpoPropio ? persona(ap.silueta) : personaCorta(ap.silueta);
  if (!p || !cuerpoNuevo || !laminasListas(laminasDe(ap))) return;
  const azar = semilla(identidad(ap)), { prendas, tapas } = vestuario(ap, azar), rasgos = rasgosDe(ap, j);
  // El trompetista tiene su propio cuerpo; de la persona modelada solo usa la cabeza y el cuello.
  const mujer = ap.silueta === "mujer", modelo = conCuerpoPropio && j.gesto === "pistones" ? trompetista() : undefined, deViolin = conCuerpoPropio && j.modelo === "violin" ? violinista() : undefined;
  const propio = modelo ? cuerpoTrompetista(modelo, mujer) : deViolin && cuerpoViolinista(deViolin, mujer, piernasDesnudas);
  const apoyar = apoyoEn(alcance, j.s);
  let { e, faltas } = propio ? { e: posarCabeza(p, j), faltas: {} as Record<string, number> } : posar(p, j, 0, apoyar), retroceso = 0;
  const ropaPuesta = propio ? [] : vestirCuerpo(ap, prendas, cuerpoNuevo.partes), parteDe = (n: string) => n === "falda" ? p.partes.get(n)! : cuerpoNuevo.partes.get(n)!, corta = ropaPuesta.some(q => q.parte === "camiseta"), conFalda = ropaPuesta.some(q => q.parte === "falda");
  const tronco = ropaPuesta.filter(q => ["camisa", "camiseta", "pantalon", "falda"].includes(q.parte)).map(q => parteDe(q.parte));
  const delCuerpo = new Set(["root", "pelvis.L", "pelvis.R", "spine05", "spine04", "spine03", "spine02", "spine01", "upperleg01.L", "upperleg01.R"].map(n => p.indice.get(n)));
  const centrales = (q: Parte, v: Float32Array) => { const r: number[] = []; for (let i = 0; i < q.n; i++) if (delCuerpo.has(q.huesos[i * 4])) r.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); return Float32Array.from(r); };
  const cuelga = !j.postura?.bocaFija && (j.gesto === "cuerdas" || j.gesto === "botones");
  if (!j.postura?.bocaFija) {
    retroceso = contactoConInstrumento(tronco.map(q => centrales(q, vestirHuesos(q, q.v, e, j.s, j.postura?.complexion))), instrumento, cuelga && !j.sentado, j.s) / j.s;
    if (Math.abs(retroceso) > .001) ({ e, faltas } = posar(p, j, retroceso, apoyar));
  }
  const tender = (q: Parte, v: Float32Array, n: Float32Array, color: Vector, f: Fisico, textura: Impreso | undefined, sirve?: (i: number) => boolean) => {
    const tono = matizar(q, v, n, color, f, j.s);
    if (detalle >= 200 && q.n < 6000 && !q.fina && f.tipo !== ACABADO.pelo && q.nombre !== "pestana") { suave(c, q, v, n, tono, f, textura, sirve); return; }
    const V: Vector[] = [], N: Vector[] = [], uv: [number, number][] = [], indices: number[] = [];
    for (let i = 0; i < q.s; i++) {
      const o = q.origen[i] * 3, l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1;
      V.push([v[o], v[o + 1], v[o + 2]]); N.push([n[o] / l, n[o + 1] / l, n[o + 2] / l]); uv.push([q.uv[i * 2] / 65535, 1 - q.uv[i * 2 + 1] / 65535]);
    }
    for (let i = 0; i < q.tri.length; i += 3) if (!sirve || (sirve(q.origen[q.tri[i]]) && sirve(q.origen[q.tri[i + 1]]) && sirve(q.origen[q.tri[i + 2]]))) indices.push(q.tri[i], q.tri[i + 1], q.tri[i + 2]);
    c.superficie(V, N, V.map((_, i) => tono(q.origen[i])), uv, f, [{ textura, indices }]);
  };
  // Piel: el tono elegido se logra tiñendo la lámina con su color medio.
  const sexo = ap.silueta === "mujer" ? "m" : "h", base = pielBase(ap, rasgos, azar);
  const media = mediaDePiel(sexo + "_" + base), tono = aRgb(tonosPiel[ap.piel]), tinte = media.map((m, i) => limitar((.35 + .65 * tono[i] / 255 / m) / 2, 0, 1) * 255 * [.97, .93, .90][i]) as Vector;
  // El empeine toma el tono con que queda la pierna: lámina del cuerpo y piel elegida.
  for (const q of ropaPuesta) if (q.parte === "empeine") q.color = media.map((m, i) => (.35 * m * 255 + .65 * tono[i]) * [.84, .75, .69][i]) as Vector;
  const PIEL: Fisico = { rugosidad: .70, metal: 0, tipo: ACABADO.piel, marca: 2 };
  const cara = p.partes.get("rostro")!, cuerpo = p.partes.get("piel")!, dCara = mover(p, "rostro", rasgos), dCuerpo = mover(p, "piel", rasgos);
  const sumarA = (v: Float32Array, d: Float32Array) => v.map((x, i) => x + d[i]);
  const conCuello = !propio && !corta && ropaPuesta.some(q => q.parte === "camisa"), reposo = (q: Parte, d: Float32Array) => { const v = sumarA(q.v, d); return conCuello ? recogerCuello(v, e.cabeza0("neck01")[1]) : v; };
  const vCara = vestirHuesos(cara, reposo(cara, dCara), e, j.s, j.postura?.complexion), vCuerpo = vestirHuesos(cuerpo, reposo(cuerpo, dCuerpo), e, j.s, j.postura?.complexion);
  if (deViolin) {
    // La nuca que se abre hacia los hombros se recoge para salir por la abertura del saco; el mentón no se toca.
    const nuca = p.huesos[p.indice.get("neck02")!][2][1] - .03;
    for (const [q, v] of [[cara, vCara], [cuerpo, vCuerpo]] as const) for (let i = 0; i < q.n; i++) {
      const z = v[i * 3 + 2] / j.s, x = v[i * 3] / j.s - .016, y = v[i * 3 + 1] / j.s + .022, r = Math.hypot(x, y), t = limitar((z - 1.50) / .055, 0, 1);
      if (q.v[i * 3 + 1] < nuca || q.v[i * 3 + 2] < 1.40 || r < .058 || r > .16 || t >= 1) continue;
      const k = (r + (.058 - r) * (1 - t * t * (3 - 2 * t))) / r;
      v[i * 3] = (x * k + .016) * j.s; v[i * 3 + 1] = (y * k - .022) * j.s;
    }
  }
  const [nCara, nCuerpo] = normales([{ q: cara, v: vCara }, { q: cuerpo, v: vCuerpo }]);
  
  // El negro puro se vuelve una mancha: el cabello oscuro conserva luz para que se lean los mechones.
  const vello = aRgb(coloresCabello[ap.colorCabello]), pelo = ap.colorCabello === "rubio" ? [212, 156, 88] as Vector : ap.colorCabello === "negro" ? [54, 47, 44] as Vector : vello, capas: { mascara: string; color: Vector; fuerza: number }[] = [];
  const cejas = mezclar(vello, [44, 34, 28], ap.colorCabello === "rubio" ? .55 : .25);
  capas.push({ mascara: "ceja_" + sexo, color: cejas, fuerza: 1 });
  if (ap.cabello !== "sin cabello") capas.push({ mascara: "craneo_" + sexo, color: ap.cabello === "rapado" ? escalar(pelo, .7) : (MECHONES.has(PELO[ap.silueta][ap.cabello] ?? "") ? pelo.map(x => (x - .6 * Math.min(...pelo)) * .5) : [pelo[0] * .46, pelo[1] * .42, pelo[2] * .36]) as Vector, fuerza: ap.cabello === "rapado" ? .82 : .97 });
  if (sexo === "h") {
    // Labio de hombre: más cercano a la piel que la lámina, que lo trae rosado.
    capas.push({ mascara: "labio_h", color: [tono[0] * .80, tono[1] * .60, tono[2] * .55], fuerza: .55 }, { mascara: "pestana_l", color: [38, 27, 22], fuerza: .9 });
    const barba = barbaDe(ap);
    if (barba) capas.push({ mascara: barba, color: escalar(vello, .85), fuerza: .9 });
    if (conSombra(ap, azar)) capas.push({ mascara: "barba_corta", color: escalar(vello, .7), fuerza: .10 + azar(4) * .14 });
  }
  // Dentro del sombrero no se dibuja ni cabello ni cráneo: así nada atraviesa la copa.
  const banda = bandaGorro(ap), ref0 = referencias(p), kz = (ref0.coronilla[2] - ref0.boca[2]) / .175;
  const bajoBanda = (q: Parte, holgura: number) => banda && ((i: number) => (q.v[i * 3 + 2] - ref0.boca[2]) / kz + 1.575 < banda((q.v[i * 3 + 1] - ref0.boca[1]) / kz - .098) + holgura);
  // La camisa cerrada siempre tapa la base del cuello hacia el hombro: esa piel no se dibuja, para que no asome al girar el tronco.
  const bajoCuello = (q: Parte, i: number) => conCuello && Math.abs(q.v[i * 3]) > .050 && Math.abs(q.v[i * 3]) < .20 && q.v[i * 3 + 1] > -.040 && q.v[i * 3 + 2] > 1.36 && q.v[i * 3 + 2] < 1.475;
  const aLaVista = (q: Parte) => { const ve = pielALaVista(p, q, cuerpoNuevo.puno, corta, conFalda); return (i: number) => !bajoCuello(q, i) && ve(i); }, copa = bajoBanda(cara, .022);
  // Del cuerpo compartido, el trompetista solo muestra lo que asoma por el cuello de la camisa.
  const cuello = (q: Parte) => (i: number) => q.v[i * 3 + 2] > 1.42 && Math.abs(q.v[i * 3]) < .095;
  const deCara = propio ? cuello(cara) : (ve => (i: number) => cara.v[i * 3 + 2] > 1.53 || ve(i))(aLaVista(cara));
  tender(cara, vCara, nCara, tinte, PIEL, rostroPintado(`rostro_${sexo}_${base}`, capas, tinte), copa ? i => deCara(i) && copa(i) : deCara);
  tender(cuerpo, vCuerpo, nCuerpo, tinte, PIEL, laminaImpresa(`piel_${sexo}_${base}`), propio ? cuello(cuerpo) : aLaVista(cuerpo));
  if (propio) {
    const poner = (n: string, color: Vector, f: Fisico, textura?: Impreso, sirve?: (i: number) => boolean) => { const q = propio.get(n)!, v = q.v.map(x => x * j.s); tender(q, v, normales([{ q, v }])[0], color.map(x => Math.min(x, 206)) as Vector, f, textura, sirve); };
    const color = (...n: string[]) => prendas.find(q => n.includes(q.parte))?.color, LISA: Fisico = { ...TELA, marca: 0 }, BOTON: Fisico = { rugosidad: .45, metal: 0, tipo: ACABADO.mate, marca: 0 };
    const pantalon = color("jean", "vestir");
    if (deViolin) {
      // Saco abierto sobre blusa. Sin saco en el vestuario, la prenda elegida va abierta con el mismo corte.
      const manos = posar(p, j, 0, apoyar).e, brazo = (L: "L" | "R") => doblarBrazo(L, encogerMano(manos, L).muneca, ANTEBRAZO_VIOLINISTA[ap.silueta]), brazos = { L: brazo("L"), R: brazo("R") };
      for (const L of LADOS) faltas["brazo" + L] = brazos[L].falta;
      const chaleco = color("chaleco"), saco = chaleco ? mezclar(chaleco, [150, 158, 172], .45) : color("saco", "chaqueta", "camisa", "camiseta") ?? color("falda")!, luz = (saco[0] + saco[1] + saco[2]) / 3;
      const blusa = chaleco ? color("camisa")! : color("blanca", "interior") ?? (luz > 160 ? [112, 126, 146] as Vector : [205, 203, 197] as Vector);
      const q = propio.get("saco")!, v = doblarMangas(q, brazos).map(x => x * j.s);
      tender(q, v, normales([{ q, v }])[0], saco.map(x => Math.min(x, 206)) as Vector, ap.tela === "lisa" ? LISA : TELA, ap.tela === "lisa" ? undefined : panoDibujado(ap.tela));
      poner("blusa", blusa, LISA);
      const vm = vestirHuesos(cuerpo, cuerpo.v, manos, 1), sirve = manosDelViolinista(cuerpo, vm, manos, p, brazos), ve = vm.map(x => x * j.s);
      tender(cuerpo, ve, normales([{ q: cuerpo, v: ve }])[0], tinte, PIEL, laminaImpresa(`piel_${sexo}_${base}`), sirve);
    } else {
    // El saco no cabe con las mangas recogidas: el traje va de camisa clara y chaleco.
    const camisa = color("blanca", "camisa", "camiseta", "chaqueta") ?? color("falda")!, chaleco = color("saco", "chaleco");
    { const z = propio.get("camisa")!.v; poner("camisa", camisa, ap.tela === "lisa" ? LISA : TELA, ap.tela === "lisa" ? undefined : panoDibujado(ap.tela), chaleco ? i => z[i * 3 + 2] > .97 : undefined); }
    if (chaleco) { poner("chaleco", chaleco, LISA); poner("botonadura", escalar(chaleco, .55), BOTON); }
    else if (!color("camiseta")) poner("boton", mezclar(camisa, [70, 62, 54], .55), BOTON);
    // Las manos son las esculpidas de los demás músicos, en el sitio de las del modelo y sobre los pistones.
    // Un trozo del codo vive en la malla del rostro: se arman las dos y se cosen.
    const manos = posar(p, bajarMuneca(j), 0, apoyar).e, trozos = [{ q: cuerpo, l: "piel" }, { q: cara, l: "rostro" }].map(x => ({ ...x, b: antebrazos(propio.get("piel")!, x.q, manos, p, j.s) }));
    const n = normales(trozos.map(x => ({ q: x.q, v: x.b.v })));
    trozos.forEach((x, i) => tender(x.q, x.b.v, n[i], tinte, PIEL, laminaImpresa(`${x.l}_${sexo}_${base}`), x.b.sirve));
    }
    if (pantalon) poner("pantalon", escalar(mezclar(pantalon, [1, 1, 1].map(() => (pantalon[0] + pantalon[1] + pantalon[2]) / 3) as Vector, .30), .96), LISA);
    else { poner("falda", color("falda")!, LISA); poner("pierna", tono, { ...PIEL, marca: 0 }); }
    poner("zapato", prendas.at(-1)!.color, { ...CUERO, marca: 0 });
  }
  // Ropa y calzado del cuerpo común.
  const encima = ropaPuesta.find(x => x.parte === "saco" || x.parte === "chaleco");
  const tendida = new Map<string, Float32Array>(), puesta = (n: string): Float32Array => {
    let v = tendida.get(n);
    if (v) return v;
    const q = parteDe(n); v = vestirHuesos(q, q.v, e, j.s, j.postura?.complexion);
    if (n === "pantalon") v = alisarEntrepierna(q, v);
    if (n === "saco" && ropaPuesta.some(x => x.parte === "solapa") && ropaPuesta.some(x => x.parte === "pantalon")) v = caerSaco(q, v, parteDe("pantalon"), puesta("pantalon"), j.s);
    if (q.sobre) {
      // Lo cosido sigue a la tela de abajo cuando esta se apoya en las piernas.
      const saco = parteDe("saco"), base = vestirHuesos(saco, saco.v, e, j.s, j.postura?.complexion), tela = puesta("saco");
      for (let i = 0; i < q.n * 3; i++) { const o = q.sobre[Math.floor(i / 3)] * 3 + i % 3; v[i] += tela[o] - base[o]; }
    }
    tendida.set(n, v);
    return v;
  };
  for (const { parte: n, lamina, color, f } of ropaPuesta) {
    const q = parteDe(n), v = puesta(n), conTela = ap.tela !== "lisa" && /^(camisa|camiseta)$/.test(n);
    const tela = laminaDeTela(ap, lamina), dibujo = n === "falda" ? (tela ? telaDibujada(lamina, tela) : laminaImpresa(lamina)) : conTela ? panoDibujado(ap.tela) : undefined;
    const tapada = n === "camisa" && encima && !ropaPuesta.some(x => x.parte === "solapa") ? sinCubrir(q, parteDe(encima.parte)) : undefined;
    if (tapada) { const m = normales([{ q, v }])[0]; for (let i = 0; i < q.n; i++) if (tapada.franja[i]) { const l = Math.hypot(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) v[i * 3 + k] -= m[i * 3 + k] / l * .0018 * tapada.franja[i] * j.s; } }
    // Sentado, la punta de adelante del saco y las tapas de bolsillo quedan dentro del doblez de la cadera.
    const enDoblez = !j.sentado || !ropaPuesta.some(x => x.parte === "solapa") ? undefined : q.sobre ? (i: number) => q.v[i * 3 + 2] > 1.0 : n === "saco" ? (i: number) => q.v[i * 3 + 2] > .955 || q.v[i * 3 + 1] > -.135 : undefined;
    // Una tela blanca devuelve cerca del 80 % de la luz; más se quema bajo los focos.
    // La tela lisa lleva sus costuras y pliegues finos en la lámina de relieve, si la prenda la trae.
    const relieve = dibujo ? undefined : q.relieve;
    tender(relieve ? { ...q, ...relieve } : q, v, normales([{ q, v }])[0], color.map(x => Math.min(x, 206)) as Vector, relieve ? { ...f, marca: 3 } : conTela || n === "falda" ? f : { ...f, marca: 0 }, relieve ? laminaImpresa(relieve.lamina) : dibujo, enDoblez ?? tapada?.ver);
  }
  // Ojos, cejas, pestañas y cabello siguen los rasgos del rostro.
  const seguir = (q: Parte, rigido = false) => {
    const d = new Float32Array(q.n * 3);
    for (let i = 0; i < q.n; i++) for (let k = 0; k < 4; k++) { const w = q.ataPeso![i * 4 + k] / 255, o = q.ata![i * 4 + k] * 3; for (let h = 0; h < 3; h++) d[i * 3 + h] += dCara[o + h] * w; }
    if (rigido) for (const lado of [1, -1]) {
      const m = [0, 0, 0]; let n = 0;
      for (let i = 0; i < q.n; i++) if (q.v[i * 3] * lado > 0) { n++; for (let h = 0; h < 3; h++) m[h] += d[i * 3 + h]; }
      for (let i = 0; i < q.n; i++) if (q.v[i * 3] * lado > 0) for (let h = 0; h < 3; h++) d[i * 3 + h] = m[h] / n;
    }
    return vestirHuesos(q, sumarA(q.v, d), e, j.s, j.postura?.complexion);
  };
  const poner = (n: string, lamina: string, color: Vector, f: Fisico, rigido = false) => { const q = p.partes.get(n)!, v = seguir(q, rigido); tender(q, v, normales([{ q, v }])[0], color, f, laminaImpresa(lamina)); };
  poner("ojos", "ojo_" + irisDe(ap, azar), [255, 255, 255], { rugosidad: .25, metal: 0, tipo: ACABADO.ojo }, true);
  const RECORTE: Fisico = { rugosidad: .8, metal: 0, tipo: ACABADO.mate, marca: 2 };
  // En el hombre la pestaña es solo la línea oscura del párpado, pintada en el rostro.
  if (sexo === "m") poner("pestana", sexo + "_pestana", [62, 48, 40], RECORTE);
  const peinado = PELO[ap.silueta][ap.cabello];
  // El pelo largo se abre en la coronilla: debajo van los mechones peinados hacia atrás, solo en esa zona.
  for (const nombre of capasDePelo(peinado)) {
    const relleno = nombre !== peinado, q = peinadoDe(ap.silueta, nombre);
    if (!q) continue;
    const v = seguir(q), n = normales([{ q, v }])[0], g = e.de("head"), centro = escalar(sumar(e.en("head"), aplicar(g, [0, .02, .10])), j.s);
    const libre = bajoBanda(q, .010) || undefined, arriba = (i: number) => q.v[i * 3 + 2] > ref0.coronilla[2] - .055 && Math.abs(q.v[i * 3]) < .05;
    // El mechón es una lámina: su luz sale del volumen del peinado y apenas de su propia cara.
    for (let i = 0; i < n.length; i += 3) {
      const a = unidad([v[i] - centro[0], v[i + 1] - centro[1], v[i + 2] - centro[2]]), l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1, w: Vector = [n[i] / l, n[i + 1] / l, n[i + 2] / l], s = producto(a, w) < 0 ? -.55 : .55;
      for (let k = 0; k < 3; k++) n[i + k] = a[k] + w[k] * s;
    }
    tender(q, v, n, pelo, { rugosidad: .66, metal: 0, tipo: ACABADO.pelo, marca: 2 }, laminaImpresa(laminaDePelo(nombre)), relleno ? i => (!libre || libre(i)) && arriba(i) : libre);
  }
  // Sombrero y gafas: se modelan sobre una cabeza de referencia y se llevan a la nueva.
  if (ap.gorro !== "ninguno" || ap.gafas) {
    const ref = referencias(p), g = e.de("head"), o = e.cabeza0("head"), h = e.en("head"), k = (ref.coronilla[2] - ref.boca[2]) / .175;
    const llevar = (v: Vector): Vector => escalar(sumar(h, aplicar(g, restar(sumar(ref.boca, escalar(restar(v, [0, -.098, 1.575]), k)), o))), j.s);
    for (const t of tocadoDe({ apariencia: ap } as Parameters<typeof tocadoDe>[0], detalle >= 200))
      c.superficie(t.v.map(llevar), t.n.map(n => aplicar(g, n)), t.color, t.uv, TOCADO[t.acabado], [{ textura: t.textura, indices: t.indices }]);
  }
  // Pecho y espalda sin las mangas, para apoyar la correa.
  const ropa: Pieza = { vertices: [], caras: [], color: "#000000" };
  for (const q of tronco) if (q.nombre !== "pantalon") {
    const v = vestirHuesos(q, q.v, e, j.s, j.postura?.complexion), base = ropa.vertices.length, sirve = (i: number) => Math.abs(q.v[i * 3]) < .205 && q.v[i * 3 + 2] > .95;
    for (let i = 0; i < q.n; i++) ropa.vertices.push([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]);
    for (let i = 0; i < q.tri.length; i += 3) { const t = [q.origen[q.tri[i]], q.origen[q.tri[i + 1]], q.origen[q.tri[i + 2]]]; if (t.every(sirve)) ropa.caras.push(t.map(k => k + base)); }
  }
  const llevarCon = (h: string, v: Vector) => sumar(e.en(h), aplicar(e.de(h), restar(v, e.cabeza0(h))));
  const punto = (x: number, y: number, z: number): Vector => {
    // La postura base tiene el eje del pecho en y = 0,056; el cuerpo modelado, en su columna.
    const v: Vector = [x, y - .056 + PECHO_Y, z - .012], t = limitar((z - 1.02) / .22, 0, 1);
    return escalar(sumar(escalar(llevarCon("spine04", v), 1 - t), escalar(llevarCon("spine01", v), t)), j.s);
  };
  return { faltas, retroceso, busto: { ropa, punto } };
}
/** Centro del pecho modelado, de adelante hacia atrás. */
const PECHO_Y = .02;
const TOCADO: Record<string, Fisico> = {
  tela: { rugosidad: .90, metal: 0, tipo: ACABADO.tela }, paja: { rugosidad: .80, metal: 0, tipo: ACABADO.mate },
  montura: { rugosidad: .28, metal: 0, tipo: ACABADO.laca }, oro: { rugosidad: .28, metal: 1, tipo: ACABADO.metal },
};
export { QUIETO, type Giro };
