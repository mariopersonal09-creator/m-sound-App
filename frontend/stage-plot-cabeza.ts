import { AZIMUT, HOMBRE, INCLINA, MUJER } from "./stage-plot-cabeza-datos.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { sumar, escalar, restar, unidad, cruz, producto, type Vector } from "./stage-plot-espacio.ts";
import { coloresCabello, tonosPiel, type Apariencia } from "./stage-plot-modelo.ts";

// Cabeza de una sola superficie para el dibujo con la tarjeta gráfica. La forma
// viene de dos esculturas hechas en Blender (hombre y mujer), guardadas como la
// distancia a la piel desde el centro del cráneo. Las opciones y los gestos no
// agregan volúmenes: desplazan la escultura. Todo se mide en metros sobre la
// figura de 1,75 m; la postura y la talla se aplican después.

export interface Gesto3d {
  canta: boolean; sonrie: boolean; concentrado: boolean;
  /** Con una boquilla en los labios. */
  viento: boolean;
  /** Hacia dónde mira, en metros sobre el globo del ojo. */
  mirada: [number, number];
}
export interface Cabeza { apariencia: Required<Apariencia>; gesto: Gesto3d; neutros: Vector[] }

const CENTRO: Vector = [0, 0, 1.635];
const { exp, sqrt, abs, min, max, cos, sin, PI } = Math;
const hypot = (a: number, b: number) => sqrt(a * a + b * b);
const limitar = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
const paso = (a: number, b: number, x: number) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const campana = (x: number, ancho: number) => { const q = (x * x) / (ancho * ancho); return q > 12 ? 0 : exp(-q); };

interface Escultura { mapa: Float32Array; arriba: number[]; abajo: number[] }
const abiertas = new Map<boolean, Escultura>();
const azimut = AZIMUT.map(v => v / 1e5), inclina = INCLINA.map(v => v / 1e5), COLUMNAS = azimut.length, FILAS = inclina.length;
/** Abre la escultura la primera vez que se pide: diferencias con los vecinos, en pasos de 8 µm. */
function escultura(mujer: boolean) {
  let e = abiertas.get(mujer);
  if (!e) {
    const d = mujer ? MUJER : HOMBRE, bytes = atob(d.mapa), q = new Int32Array(FILAS * COLUMNAS), mapa = new Float32Array(q.length);
    for (let i = 0, k = 0; i < q.length; i++) {
      let v = 0, s = 0, b: number;
      do { b = bytes.charCodeAt(k++); v |= (b & 127) << s; s += 7; } while (b > 127);
      const j = i % COLUMNAS, arriba = i >= COLUMNAS;
      q[i] = (v & 1 ? -(v + 1) / 2 : v / 2) + (j && arriba ? q[i - 1] + q[i - COLUMNAS] - q[i - COLUMNAS - 1] : j ? q[i - 1] : arriba ? q[i - COLUMNAS] : 0);
      mapa[i] = q[i] * 8e-6;
    }
    abiertas.set(mujer, e = { mapa, arriba: d.arriba.map(v => v * 1e-6), abajo: d.abajo.map(v => v * 1e-6) });
  }
  return e;
}
/** Casilla de una lista creciente, con una guía para no buscar desde el principio. */
const guiaDe = (l: number[]) => { const fin = l[l.length - 1], g = new Int16Array(1025); for (let i = 0, k = 0; i <= 1024; i++) { while (k < l.length - 2 && l[k + 1] <= fin * i / 1024) k++; g[i] = k; } return { l, g, fin }; };
const enAzimut = guiaDe(azimut), enInclina = guiaDe(inclina);
function casilla({ l, g, fin }: ReturnType<typeof guiaDe>, v: number) {
  if (v >= fin) return l.length - 1 - 1e-6;
  let k = g[(v / fin * 1024) | 0];
  while (k < l.length - 2 && l[k + 1] <= v) k++;
  return k + (v - l[k]) / (l[k + 1] - l[k]);
}
/** Distancia del centro del cráneo a la piel en la dirección del punto (`z` ya medida desde el centro). */
function alcance(mapa: Float32Array, x: number, y: number, z: number) {
  const u = casilla(enAzimut, Math.atan2(abs(x), -y)), v = casilla(enInclina, Math.atan2(hypot(x, y), z)), j = u | 0, i = v | 0, s = u - j, t = v - i;
  const a0 = s * (-.5 + s * (1 - .5 * s)), a1 = 1 + s * s * (-2.5 + 1.5 * s), a2 = s * (.5 + s * (2 - 1.5 * s)), a3 = s * s * (-.5 + .5 * s);
  const b = [t * (-.5 + t * (1 - .5 * t)), 1 + t * t * (-2.5 + 1.5 * t), t * (.5 + t * (2 - 1.5 * t)), t * t * (-.5 + .5 * t)];
  // La cabeza es simétrica: antes de la primera columna y después de la última se refleja.
  const j0 = j ? j - 1 : 1, j2 = min(COLUMNAS - 1, j + 1), j3 = j + 2 < COLUMNAS ? j + 2 : 2 * COLUMNAS - 4 - j;
  let r = 0;
  for (let k = 0; k < 4; k++) { const f = max(0, min(FILAS - 1, i + k - 1)) * COLUMNAS; r += b[k] * (a0 * mapa[f + j0] + a1 * mapa[f + j] + a2 * mapa[f + j2] + a3 * mapa[f + j3]); }
  return r;
}

/**
 * Formas de la nariz sobre la «romana» (recta y lisa): ancho del dorso, de la punta y de las aletas; `alza` sube la punta,
 * `sale` la adelanta y `giba` abomba (o hunde) el dorso. Las tres últimas van en metros.
 */
const NARICES: Record<Required<Apariencia>["nariz"], { dorso: number; punta: number; ala: number; alza: number; sale: number; giba: number }> = {
  romana: { dorso: 1, punta: 1, ala: 1, alza: 0, sale: 0, giba: 0 },
  fina: { dorso: .82, punta: .82, ala: .87, alza: .0010, sale: .0006, giba: -.0004 },
  ancha: { dorso: 1.24, punta: 1.30, ala: 1.28, alza: -.0004, sale: -.0032, giba: -.0014 },
  aguileña: { dorso: .96, punta: .90, ala: .98, alza: -.0032, sale: .0004, giba: .0044 },
  respingada: { dorso: .90, punta: .94, ala: .94, alza: .0044, sale: -.0004, giba: -.0030 },
};
/** Formas de los labios: alto del superior y del inferior, ancho de la boca y relieve. */
const LABIOS: Record<Required<Apariencia>["labios"], { superior: number; inferior: number; ancho: number; relieve: number }> = {
  medios: { superior: 1, inferior: 1, ancho: 1, relieve: 1 },
  finos: { superior: .62, inferior: .66, ancho: .98, relieve: .72 },
  gruesos: { superior: 1.52, inferior: 1.42, ancho: 1.05, relieve: 1.45 },
};
/** Formas de los ojos: aberturas, ancho, inclinación del rabillo en metros y fuerza del pliegue del párpado. */
const OJOS: Record<Required<Apariencia>["ojos"], { arriba: number; abajo: number; ancho: number; inclina: number; pliegue: number }> = {
  almendrados: { arriba: 1, abajo: 1, ancho: 1, inclina: 0, pliegue: 1 },
  redondos: { arriba: 1.20, abajo: 1.20, ancho: .97, inclina: -.0003, pliegue: 1.1 },
  rasgados: { arriba: .76, abajo: .84, ancho: 1.05, inclina: .0011, pliegue: .25 },
  caídos: { arriba: .95, abajo: 1, ancho: 1.01, inclina: -.0030, pliegue: 1.2 },
};

/** Medidas que cambian con la silueta, la forma del rostro y el gesto. */
const MENTON = { hombre: 1.5435, mujer: 1.5490 };
export function rasgosDe(a: Required<Apariencia>, g: Gesto3d) {
  const mujer = a.silueta === "mujer";
  const base = {
    ovalado: { pomulo: 0, quijada: 0, menton: 0, nariz: 1, ojos: 0, labio: 1, alto: 0 },
    redondo: { pomulo: .0035, quijada: .0035, menton: .002, nariz: 1.06, ojos: .0008, labio: 1.04, alto: .003 },
    cuadrado: { pomulo: .0014, quijada: .0052, menton: .0042, nariz: 1.06, ojos: .0004, labio: 1.04, alto: -.001 },
    fino: { pomulo: -.0016, quijada: -.0022, menton: -.0006, nariz: .95, ojos: -.0004, labio: .96, alto: -.0034 },
  }[a.rostro];
  const forma = { ...base, ojos: base.ojos + (mujer ? .0321 : .0331) };
  // Alturas de la escultura. La boquilla llega un poco más arriba que la boca masculina en reposo.
  const zNariz = mujer ? 1.5975 : 1.5980, zBoca = mujer ? 1.5752 : g.viento ? 1.5745 : 1.5712;
  const l = LABIOS[a.labios], o = OJOS[a.ojos], fn = forma.nariz, n = NARICES[a.nariz];
  // Los labios de la mujer ya son más llenos, y con boquilla se recogen: ahí la diferencia pesa menos.
  // Con la sonrisa elegida («sonriente») la boca se abre y la mejilla sube del todo; la natural se queda a medio camino.
  const risa = !g.sonrie || g.viento ? 0 : a.expresion === "sonriente" ? 1 : .55;
  const lleno = (k: number) => k > 1 ? 1 + (k - 1) * (mujer ? .72 : 1) * (g.viento ? .6 : 1) : k;
  return {
    nariz: { dorso: fn * n.dorso, punta: fn * n.punta, ala: fn * n.ala, alza: n.alza, sale: n.sale, giba: n.giba },
    mujer, forma, zNariz, zBoca, risa,
    zMenton: (mujer ? MENTON.mujer : MENTON.hombre) + forma.alto - (g.canta ? .0068 : 0),
    ojo: {
      x: forma.ojos, z: mujer ? 1.6368 : 1.6352, ancho: (mujer ? .0149 : .0144) * o.ancho, borde: escultura(mujer), inclina: o.inclina, pliegue: o.pliegue,
      // El párpado acompaña la mirada hacia abajo. El iris sigue cubierto al tocar.
      arriba: (mujer ? .0058 : .0049) * o.arriba * (g.concentrado ? .91 : g.sonrie ? .98 : 1) + min(0, g.mirada[1]) * .5,
      abajo: (mujer ? .0053 : .0047) * o.abajo * (risa ? .84 - .16 * risa : g.canta ? .86 : 1),
    },
    boca: {
      relieve: lleno(l.relieve),
      ancho: (mujer ? .0215 : .0258) * forma.labio * l.ancho * (g.viento ? .8 : g.canta ? .9 : risa ? 1.05 + .08 * risa : 1),
      superior: (mujer ? .0090 : .0076) * lleno(l.superior) * (g.viento ? .7 : g.canta ? min(1, 1.08 / lleno(l.superior)) : g.sonrie ? .88 : 1), inferior: (mujer ? .0106 : .0112) * lleno(l.inferior) * (g.viento ? .72 : g.sonrie ? .9 : 1),
      curva: g.viento ? -.0012 : risa ? .0026 + .0026 * risa : g.canta ? .0002 : g.concentrado ? 0 : .0009,
      apertura: g.viento ? .0006 : g.canta ? .0084 : risa === 1 ? .0027 : 0,
    },
  };
}
export type Rasgos = ReturnType<typeof rasgosDe>;

/** Surco que separa la aleta de la punta y de la mejilla: sale junto a la punta, rodea la aleta por arriba y baja por detrás. */
const surcoAla = (r: Rasgos, ax: number, az: number) => {
  const ex = (ax / r.nariz.ala - .0122) / .0050, ez = (az - r.zNariz - .0046) / .0084;
  return campana(hypot(ex, ez) - 1, .30) * paso(r.zNariz + .0005, r.zNariz + .0060, az) * (ex < 0 ? 1 - .45 * paso(.2, 1, -ex) : 1);
};

/** Borde de los párpados respecto al centro del ojo. `t` va del lagrimal (−1) a la sien (1). */
export function parpados(o: Rasgos["ojo"], t: number) {
  const { arriba, abajo } = o.borde, u = (max(-1, min(1, t)) + 1) * 10, i = min(19, u | 0), k = u - i, en = (l: number[]) => l[i] + (l[i + 1] - l[i]) * k;
  const inclinacion = o.inclina * t, junta = arriba[0] * (1 - t) / 2 + arriba[20] * (1 + t) / 2;
  // Los extremos del ojo no se mueven al abrirlo o entrecerrarlo.
  const alto = o.arriba / max(...arriba), bajo = -o.abajo / min(...abajo);
  return { arriba: inclinacion + junta + (en(arriba) - junta) * alto, abajo: inclinacion + junta + (en(abajo) - junta) * bajo };
}
/** Bordes de los labios para una posición lateral. */
export function labios(b: Rasgos["boca"], zBoca: number, x: number) {
  const t = x / b.ancho, u = max(0, 1 - t * t), linea = zBoca + b.curva * t * t;
  const abre = b.apertura * u ** .62;
  // Arco de Cupido: dos crestas a los lados de una depresión central.
  const arco = .80 + .30 * campana(abs(t) - .24, .17) - .06 * campana(t, .10);
  // Al abrir, sube poco el labio de arriba y baja más el de abajo, con la mandíbula.
  const sube = abre * .7, baja = abre * 1.3;
  return { u, linea, alto: linea + sube, bajo: linea - baja, techo: linea + sube + b.superior * u ** .8 * arco, piso: linea - baja - b.inferior * u ** .62 };
}

/** Cuánto pelo de barba lleva un punto de la piel, de 0 a 1. `y` es la profundidad: hacia la cara es negativa. */
export function zonaDeBarba(barba: Apariencia["barba"], r: Rasgos, x: number, y: number, z: number) {
  if (!barba || barba === "sin barba" || r.mujer || y > .007) return 0;
  const ax = abs(x), b = r.boca, l = labios(b, r.zBoca, min(ax, b.ancho)), giro = Math.atan2(ax, -y) * 180 / PI;
  // Bigote: del borde del labio a la base de la nariz, más bajo hacia la comisura.
  const techoB = r.zNariz - .0046 - 5.5 * ax * ax - .0040 * paso(.012, b.ancho, ax), punta = b.ancho + (barba === "bigote" ? .0035 : .0060);
  const bigote = paso(l.techo - .0004, l.techo + .0016, z) * paso(techoB + .0010, techoB - .0010, z) * paso(punta, punta - .0045, ax) * (1 - .35 * campana(ax, .0022))
    + (barba === "bigote" ? 0 : paso(b.ancho - .001, b.ancho + .0035, ax) * paso(b.ancho + .0130, b.ancho + .0085, ax) * paso(l.linea + .0070, l.linea + .0030, z) * paso(r.zMenton, r.zMenton + .008, z));
  if (barba === "bigote") return min(1, bigote) * paso(-.055, -.066, y);
  // Mentón: candado cerrado alrededor de la boca, con la piel libre bajo el labio salvo la mosca.
  const piso = l.piso - .0052 + .0044 * campana(ax, .0055), debajo = paso(r.zMenton - .017, r.zMenton - .007, z);
  const menton = paso(piso + .0010, piso - .0012, z) * debajo * paso(b.ancho + .0130, b.ancho + .0070, ax);
  if (barba === "candado") return min(1, max(bigote, menton)) * paso(-.040, -.055, y);
  // Barba corta: sube por la quijada hasta la patilla y se corta en el cuello.
  const t = limitar((giro - 20) / 68), linea = r.zBoca + .0050 + .058 * t ** 2.1 + .006 * sin(PI * t), cuello = r.zMenton - .016 + .058 * paso(25, 92, giro);
  const quijada = paso(linea + .0035, linea - .0035, z) * paso(cuello - .0055, cuello + .0045, z) * paso(18, 24, giro) * paso(.006, -.003, y);
  const libre = paso(b.ancho + .0010, b.ancho + .0050, ax);
  return min(1, max(bigote, menton, quijada * (z > piso - .001 ? libre : 1)));
}

const REPOSO: Gesto3d = { canta: false, sonrie: false, concentrado: false, viento: false, mirada: [0, 0] };
const bases = new Map<boolean, Rasgos>();
/** Medidas de la escultura tal como se guardó. */
function baseDe(mujer: boolean) {
  let b = bases.get(mujer);
  if (!b) bases.set(mujer, b = rasgosDe({ silueta: mujer ? "mujer" : "hombre", rostro: "ovalado", nariz: "romana", labios: "medios", ojos: "almendrados" } as Required<Apariencia>, REPOSO));
  // La abertura guardada es la de la escultura; la de la app es un poco menor, para que la mirada no se vea asombrada.
  const { ojo } = b!; ojo.arriba = max(...ojo.borde.arriba); ojo.abajo = -min(...ojo.borde.abajo);
  return b;
}
/**
 * Distancia a la piel medida hacia el centro del cráneo; negativa por dentro. Cada punto se lleva al lugar de la
 * escultura que le corresponde: abrir un ojo o ensanchar la nariz mueve su propia piel, sin volúmenes pegados.
 */
export function esculpir(r: Rasgos, g: Gesto3d) {
  const { forma, mujer, zNariz, zBoca, zMenton, ojo, boca, nariz } = r, b = baseDe(mujer), { mapa } = ojo.borde;
  const zPunta = 1.6085, bajaMenton = b.zMenton - zMenton, { risa } = r, canta = g.canta && !g.viento ? 1 : 0, volumen = g.viento ? .35 : 1, suave = mujer ? .38 : 1;
  return (x0: number, y0: number, z0: number) => {
    let x = abs(x0), y = y0, z = z0, sale = 0;
    // Forma del rostro: pómulos, quijada y mentón se estiran a los lados.
    if (z0 < 1.70) {
      const lado = paso(.045, .015, y0) * x / (x + .012), abajo = paso(1.505, 1.530, z0);
      x -= lado * 1.15 * (forma.pomulo * paso(1.700, 1.640, z0) * paso(1.560, 1.600, z0) + forma.quijada * paso(1.625, 1.580, z0) * abajo + forma.menton * paso(1.568, 1.548, z0) * paso(-.030, -.060, y0) * abajo);
    }
    // Cuello: los dos músculos que bajan de detrás de la oreja al esternón y, en el hombre, la nuez. El rayo llega casi de canto y por eso el valor es mayor que el relieve.
    if (z0 < 1.575 && z0 > 1.47 && y0 < .03 && y0 > -.045) {
      const libre = paso(-.045, -.032, y0) * paso(.030, .008, y0), xs = .0090 + .0420 * (z0 - 1.490) / .085;
      sale += (mujer ? .0034 : .0056) * libre * campana(x - xs, .0062) * paso(1.478, 1.500, z0) * paso(1.572, 1.545, z0);
      if (!mujer) sale += .0050 * libre * campana(hypot(x * 1.15, (z0 - 1.5200) * .8), .0085);
    }
    if (y0 < -.02) {
      const ax = x, az = z0, delante = paso(-.020, -.055, y0);
      // Nariz.
      const enAncho = paso(.036, .016, ax) * paso(-.070, -.084, y0) * paso(1.586, 1.595, az) * paso(1.656, 1.636, az);
      if (enAncho > 0) {
        const k = .97 * nariz.ala + (.90 * nariz.punta - .97 * nariz.ala) * paso(.012, .004, ax), ancho = k + (.97 * nariz.dorso - k) * paso(1.608, 1.622, az); // la escultura traía la punta algo ancha
        x += (ax / ancho - ax) * enAncho;
        const centro = campana(ax, .0150), enPunta = centro * campana(az - zPunta, .0105);
        z -= nariz.alza * enPunta;
        y += nariz.sale * enPunta;
        const u = limitar((1.6500 - az) / (1.6500 - zPunta));
        y += nariz.giba * (4 * u * (1 - u)) ** 1.5 * campana(ax, .0090);
        // Planos de la nariz: paredes que bajan rectas desde el dorso y surco que separa la aleta de la mejilla.
        const pared = paso(1.606, 1.618, az) * paso(1.650, 1.636, az);
        sale -= .0009 * pared * paso(.0045, .0100, ax / nariz.dorso) * paso(.034, .0120, ax) * delante;
        sale -= .0013 * surcoAla(r, ax, az) * delante;
      }
      // Pómulo, hueco de la mejilla y arco de la ceja.
      const k0 = mujer ? .45 : .85;
      sale += k0 * delante * (.0012 * campana(hypot(ax - .0500, (az - 1.6150) * 1.5), .0150) - (mujer ? .0004 : .0012) * campana(hypot((ax - .0480) * .9, az - 1.5860), .0145));
      if (!mujer) sale += .0010 * campana(hypot((ax - .0260) * .55, az - 1.6540), .0075) * delante;
      // Ojos: el borde de los párpados de la escultura se lleva al borde pedido.
      const t = (ax - ojo.x) / ojo.ancho, dz = az - ojo.z, cerca = paso(1.75, 1.10, abs(t)) * paso(.022, .013, abs(dz)) * delante;
      if (cerca > 0) {
        const T = max(-1, min(1, t)), p = parpados(ojo, T), q = parpados(b.ojo, T), medio = (p.arriba + p.abajo) / 2, medio0 = (q.arriba + q.abajo) / 2;
        const alto = max(.0004, p.arriba - medio), bajo = max(.0004, medio - p.abajo), d = dz - medio;
        const en = d >= alto ? d + medio + (q.arriba - p.arriba) * paso(.0130, 0, d - alto) : d <= -bajo ? d + medio + (q.abajo - p.abajo) * paso(.0130, 0, -d - bajo)
          : medio0 + (d > 0 ? d / alto * (q.arriba - medio0) : d / bajo * (medio0 - q.abajo));
        x += (b.ojo.x + t * b.ojo.ancho - ax) * cerca; z += (b.ojo.z + en - az) * cerca;
      }
      // Boca y mentón: las líneas de los labios se llevan a las de la escultura.
      if (az < zNariz && az > 1.505) {
        const s = ax / boca.ancho, centro = labios(boca, zBoca, 0).piso, xb = min(ax, boca.ancho) * b.boca.ancho / boca.ancho, l = labios(boca, zBoca, min(ax, boca.ancho)), q = labios(b.boca, b.zBoca, xb);
        const lado = paso(.055, .022, ax) * delante, base = zNariz - .004;
        let en: number;
        if (az > l.techo) en = az + (q.techo - l.techo) * paso(base, l.techo, az);
        else if (az > l.alto) en = q.alto + (az - l.alto) * (q.techo - q.alto) / max(1e-5, l.techo - l.alto);
        else if (az > l.bajo) en = q.linea;
        else if (az > l.piso) en = q.bajo + (az - l.bajo) * (q.bajo - q.piso) / max(1e-5, l.bajo - l.piso);
        else { const redondo = l.u ** .9, k = paso(l.linea + (l.piso - l.linea) * l.u ** .28, zMenton, az), bajo = paso(0, .0030, l.piso - az), grosor = (q.piso - q.linea) - (l.piso - l.linea); en = az + (q.piso - l.piso - grosor * (1 - redondo) * bajo) * (1 - k) + bajaMenton * k * paso(1.505, 1.525, az); }
        z += (en - az) * lado;
        // El cambio de ancho se reparte sin quiebre a los dos lados de la comisura, o la piel hace una arruga vertical.
        x += (b.boca.ancho - boca.ancho) * s * paso(2.2, .9, s) * paso(zNariz - .002, l.techo + .002, az) * paso(centro - .016, centro, az) * delante;
        if (s < 1) {
          const borde = l.u ** .8;
          if (az > l.bajo - .0002 && az < l.alto + .0002 && boca.apertura > .001) sale -= (g.canta ? .0026 : .0012) * paso(-.0006, .0022, min(l.alto - az, az - l.bajo)) * borde;
          // Volúmenes: tubérculo central y dos lados arriba, dos almohadillas con un valle en medio abajo.
          const enAlto = (az - l.alto) / (l.techo - l.alto + 1e-5), enBajo = (l.bajo - az) / (l.bajo - l.piso + 1e-5), v = volumen * borde * min(1.25, boca.relieve);
          if (enAlto > -.3) sale += v * (.0007 * campana(ax, .0040) * campana(enAlto - .25, .42) + .0006 * campana(s - .46, .24) * campana(enAlto - .42, .40) - .0003 * campana(s - .22, .10) * campana(enAlto - .3, .4));
          if (enBajo > -.3) sale += v * (.0011 * campana(s - .34, .27) * campana(enBajo - .42, .42) - .0004 * campana(ax, .0026) * campana(enBajo - .4, .45));
          // Labios más llenos o más finos: cambia el bulto, no la línea.
          sale += .0016 * (boca.relieve - 1) * borde * (campana((az - (l.alto + l.techo) / 2) / (l.techo - l.alto + 1e-5), .5) + campana((az - (l.bajo + l.piso) / 2) / (l.bajo - l.piso + 1e-5), .5));
        }
      }
      // Comisura: hoyuelo donde se juntan los labios y, detrás, el nudo de músculo que lo rodea.
      if (az < zNariz && az > 1.550) {
        const zc = zBoca + boca.curva, dx = ax - boca.ancho - .0010, hasta = paso(zNariz, zNariz - .008, az);
        sale -= volumen * suave * (.0010 + .0008 * risa) * campana(hypot(dx, (az - zc) * .9), .0046) * delante;
        sale += volumen * suave * (.0004 + .0005 * risa) * campana(hypot((dx - .0100) * .8, (az - zc) * .55), .0085) * delante * hasta * paso(1.550, 1.558, az);
        // Surco bajo el labio inferior y bordes del canal que baja de la nariz.
        const piso = labios(boca, zBoca, 0).piso, techo = labios(boca, zBoca, .0045).techo;
        sale -= volumen * .0006 * campana(ax, .0125) * campana(az - piso + .0032, .0030) * delante;
        sale += volumen * .0004 * (campana(ax - .0052, .0028) - campana(ax, .0032)) * paso(techo - .0006, techo + .0012, az) * paso(zNariz - .001, zNariz - .005, az) * delante;
      }
      if (canta) {
        // Al abrir la boca la mandíbula baja: la mejilla se estira y se hunde junto a la boca, y el pómulo queda más marcado.
        sale -= .0022 * campana(hypot((ax - .0390) * .95, (az - 1.5830) * .62), .0125) * delante;
        sale += .0011 * campana(hypot(ax - .0420, (az - 1.6120) * 1.3), .0140) * delante;
        const k = limitar((zNariz + .003 - az) / (zNariz + .003 - zBoca + .008)), xs = .0190 + (boca.ancho + .0080 - .0190) * k;
        sale -= suave * .0007 * campana(ax - xs, mujer ? .0052 : .0042) * sin(PI * limitar(.08 + .9 * k)) * paso(zBoca - .012, zBoca - .004, az) * paso(zNariz + .007, zNariz + .001, az) * delante;
      }
      if (risa) {
        // La sonrisa sube la mejilla y marca el surco que baja del ala a la comisura.
        const manzana = 1.6060 + .0035 * risa;
        sale += (.0012 + .0030 * risa) * campana(hypot(ax - .0385, (az - manzana) * 1.15), .0155) * delante;
        z -= (.0008 + .0024 * risa) * campana(hypot(ax - .0380, az - 1.6060), .0200) * delante;
        // Al subir, la mejilla empuja el párpado de abajo y la parte baja de la cara queda tensa.
        sale += .0008 * risa * campana(hypot((ax - ojo.x - .002) * .45, az - ojo.z + ojo.abajo + .0038), .0030) * delante;
        sale -= .0012 * risa * campana(hypot(ax - .0440, (az - 1.5810) * .8), .0130) * delante;
        const k = limitar((zNariz + .004 - az) / (zNariz + .004 - zBoca)), xs = .0195 + (boca.ancho + .0075 - .0195) * k;
        sale -= suave * (.0004 + .0010 * risa) * campana(ax - xs, mujer ? .0052 : .0042) * sin(PI * limitar(.1 + .85 * k)) * paso(zBoca - .006, zBoca, az) * paso(zNariz + .008, zNariz + .002, az) * delante;
      }
    }
    z -= CENTRO[2];
    return sqrt(x * x + y * y + z * z) - alcance(mapa, x, y, z) - sale;
  };
}

// ——— Pelo ———
const LINEA: Record<"hombre" | "mujer", [number, number][]> = {
  hombre: [[0, 1.7105], [18, 1.7125], [36, 1.713], [48, 1.697], [60, 1.675], [70, 1.657], [81, 1.630], [87, 1.634], [94, 1.657], [110, 1.659], [120, 1.634], [131, 1.602], [150, 1.585], [180, 1.580]],
  mujer: [[0, 1.7112], [16, 1.7125], [30, 1.7085], [44, 1.6950], [58, 1.6730], [70, 1.654], [81, 1.640], [87, 1.643], [94, 1.657], [110, 1.659], [120, 1.636], [131, 1.603], [150, 1.584], [180, 1.578]],
};
/** Altura sobre el nacimiento del pelo, en metros. Negativa sobre la piel despejada. */
export function sobreLinea(silueta: "hombre" | "mujer", x: number, y: number, z: number) {
  const a = abs(Math.atan2(x, -y)) * 180 / PI, tabla = LINEA[silueta];
  let i = 1;
  while (i < tabla.length - 1 && tabla[i][0] < a) i++;
  const [a0, z0] = tabla[i - 1], [a1, z1] = tabla[i], t = paso(a0, a1, a);
  const borde = .0010 * sin(a * .31 + (x > 0 ? 1.7 : 0)) + .0004 * sin(a * .83);
  return z - z0 - (z1 - z0) * t + borde;
}
const ruido1 = (u: number, semilla: number) => sin(u * 7 + semilla) * .5 + sin(u * 13 + 2.1 * semilla) * .3 + sin(u * 29 + .7 * semilla) * .2;

/** Raya del peinado: arco de la frente a la coronilla. Cae sobre la ceja o, con el pelo largo, casi en el centro. */
export function rayaDe(cabello: Apariencia["cabello"]): [Vector, Vector] | undefined {
  const g = { corto: .44, ondulado: .40, largo: .13, recogido: .34 }[cabello as string];
  return g === undefined ? undefined : [unidad([.74 * sin(g), -.74 * cos(g), .67]), unidad([.10, .46, .88])];
}

/** Espesor del pelo sobre el cráneo en una dirección. `u` es el ángulo alrededor del remolino y `w` la distancia a él. */
function espesor(a: Required<Apariencia>, x: number, y: number, z: number, u: number, w: number) {
  const e = sobreLinea(a.silueta, x, y, z), arriba = paso(1.672, 1.715, z), frente = paso(-.01, -.07, y);
  let t: number;
  switch (a.cabello) {
    case "rapado": t = .0022; break;
    case "rizado": t = .021 + .011 * arriba + .0042 * sin(u * 15 + 2.2 * sin(w * 17)) * sin(w * 24 + 1.6 * sin(u * 9)); break;
    case "afro": {
      // La silueta es una esfera propia, no el cráneo engordado.
      const m = Math.hypot(x, y, z - CENTRO[2]), dc = (.010 * y + .028 * (z - CENTRO[2])) / m, r = .134;
      t = max(.010, dc + Math.sqrt(dc * dc + r * r - .010 ** 2 - .028 ** 2) - m) + .0026 * sin(u * 9 + 2 * sin(w * 8)) * sin(w * 13 + 1.4 * sin(u * 5)) + .0014 * sin(u * 23 + 3 * w) * sin(w * 31);
      break;
    }
    case "rizos definidos": t = .012 + .009 * arriba + .0030 * sin(u * 11) * sin(w * 12 + u); break;
    case "trenzas": t = .0018; break;
    case "ondulado": t = .0055 + .0150 * arriba + .0026 * sin(w * 15 + 1.8 * sin(u * 3)) + .0016 * ruido1(u, 3); break;
    case "recogido": case "cola alta": t = .0075 + .0035 * arriba + .0008 * ruido1(u * 1.4, 1); break;
    case "largo": t = .0062 + .0080 * arriba + .0014 * ruido1(u, 5); break;
    default: t = .0050 + .0014 * arriba + .0070 * arriba * frente + .0020 * ruido1(u + .5 * w, 2) * (.35 + .65 * arriba);
  }
  const raya = a.gorro === "ninguno" ? rayaDe(a.cabello) : undefined;
  if (raya) {
    // El pelo se abre en la raya y toma cuerpo a los lados; del lado largo, más.
    const d = unidad([x, y, z - CENTRO[2]]), corte = unidad(cruz(raya[0], raya[1])), s = producto(d, corte), largo = a.cabello === "corto" || a.cabello === "ondulado";
    const dentro = paso(-.10, .10, producto(d, unidad(sumar(raya[0], raya[1]))) - .72);
    t += dentro * arriba * ((s > 0 ? .0030 : largo ? .0070 : .0030) * paso(.02, .22, abs(s)) - .0062 * campana(s, .032));
  }
  // Bajo el sombrero o la gorra el pelo queda aplastado contra el cráneo.
  if (a.gorro !== "ninguno") t = min(t, a.cabello === "afro" ? .034 - .031 * paso(1.640, 1.668, z) : .009 - .006 * paso(1.655, 1.675, z));
  const subida = a.cabello === "rapado" || a.cabello === "trenzas" ? .008 : a.cabello === "afro" ? .034 : a.cabello === "rizado" ? .017 : a.cabello === "corto" ? .046 - .022 * frente : .032;
  return { e, t: t * paso(0, subida, e) ** 1.1 - .45 * max(0, min(.014, .0012 - e)) };
}

/** Hacia dónde nace el pelo: del remolino de la coronilla o, si está recogido, del nudo. */
const poloDe = (a: Required<Apariencia>) => unidad(a.cabello === "recogido" || a.cabello === "cola alta" ? [0, .78, .62] : [.10, .46, .88]);
/** Punto de la superficie del pelo en una dirección desde el centro del cráneo, y su altura sobre el nacimiento. */
export function superficieDePelo({ apariencia: a, gesto: g }: Cabeza) {
  const craneo = esculpir(rasgosDe(a, g), g), polo = poloDe(a), lado = unidad(cruz(polo, [0, 1, 0])), otro = cruz(polo, lado);
  return (d: Vector) => {
    const m = distanciaEn(craneo, d), x = d[0] * m, y = d[1] * m, z = CENTRO[2] + d[2] * m;
    const { e, t } = espesor(a, x, y, z, Math.atan2(producto(d, otro), producto(d, lado)), Math.acos(max(-1, min(1, producto(d, polo)))));
    return { p: sumar(CENTRO, escalar(d, m + t)), e };
  };
}

// ——— Mallas ———
export interface MallaCabeza { v: Vector[]; n: Vector[]; color: number[][]; columnas: number; filas: number; uv: [number, number][] }
/** Zona del rostro que cubre la pintura de ojos, cejas y boca. */
export const LAMINA = { x: .078, abajo: 1.502, arriba: 1.742 };

const LEJOS = .19;
function distanciaEn(f: (x: number, y: number, z: number) => number, d: Vector, desde = LEJOS) {
  const en = (r: number) => f(CENTRO[0] + d[0] * r, CENTRO[1] + d[1] * r, CENTRO[2] + d[2] * r);
  // La medida ya va hacia el centro: restarla lleva casi siempre a la piel; donde un gesto la mueve, se repite.
  let r = min(desde, .13);
  for (let i = 0; i < 9; i++) { const s = en(r); r = max(.02, r - s); if (abs(s) < 4e-6) break; }
  return r;
}
const mezclar = (a: readonly number[], b: readonly number[], t: number) => a.map((x, k) => x + (b[k] - x) * t);
const aRgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

/**
 * Oreja derecha: hélix, antihélix, concha, trago y lóbulo sobre un óvalo que nace a ras de la sien y se abre
 * hacia atrás. `a` va del frente (−1) a la nuca (1) y `b` del lóbulo a la punta. La izquierda es su reflejo.
 */
function modelarOreja(f: (x: number, y: number, z: number) => number, piel: number[], sobreMelena: boolean, fina: boolean): MallaCabeza {
  const columnas = fina ? 64 : 24, frente = fina ? 30 : 12, filas = frente + 4;
  const m: MallaCabeza = { v: [], n: [], color: [], columnas, filas, uv: [] };
  // Tope redondeado: con un corte seco el fondo de la concha se veía como un disco pegado.
  const suelo = (q: number, minimo: number) => (q + minimo + hypot(q - minimo, .0014)) / 2;
  const lado = (y: number, z: number) => { let x = .105; for (let i = 0; i < 24; i++) { const s = f(x, y, z); if (s < .0003 || x < .03) break; x -= s * .85; } return x; };
  for (let k = 0; k < filas; k++) for (let j = 0; j < columnas; j++) {
    const t = 2 * PI * j / columnas, atras = k - frente + 1;
    // Las últimas filas doblan el borde y vuelven a la cabeza por detrás.
    const r = atras <= 0 ? k / (frente - 1) : [1, .97, .84, .62, .50][atras], a = r * cos(t), b = r * sin(t);
    const z = 1.6200 + .0300 * b, y = .0165 + .0168 * a * (1 + .20 * b - .10 * b * b) + .0050 * b + .0016 * max(0, -b) ** 3;
    const abre = paso(-1.05, .75, a), plano = -.0004 + .0118 * abre + .0020 * b * abre + (sobreMelena ? .0060 * paso(-1, -.4, a) : 0);
    // Concha: cuenco pequeño, más abajo del centro y hacia la cara.
    const rho = hypot((a + .14) / .44, (b + .08) / .46), rodeo = Math.atan2(b + .08, a + .14);
    // El hélix empieza dentro de la concha, sube, rodea y se pierde en el lóbulo.
    const helix = paso(-.70, -.25, b) * (a < -.2 ? paso(-.05, .25, b) : 1), detras = paso(-2.0, -1.2, rodeo) * paso(1.75, 1.05, rodeo);
    const cuenco = paso(1.10, .30, rho), trago = campana((a + .66) / .15, 1) * campana((b + .14) / .17, 1), antitrago = campana((a - .06) / .20, 1) * campana((b + .60) / .11, 1);
    // El antihélix rodea la concha por detrás y arriba se abre en dos brazos; entre ellos queda la fosa triangular.
    const brazo = (a1: number, b1: number) => { const u = limitar(((a - .20) * (a1 - .20) + (b - .34) * (b1 - .34)) / ((a1 - .20) ** 2 + (b1 - .34) ** 2)); return campana(hypot(a - .20 - (a1 - .20) * u, b - .34 - (b1 - .34) * u), .095) * (1 - .55 * u); };
    const anti = max(detras * campana(rho - 1.20, .22), brazo(.04, .74), .9 * brazo(-.52, .44)), surco = helix * campana(r - .73, .085) * (1 - anti);
    const alto = .0036 * helix * campana(r - .91, .10) - .0014 * surco + .0030 * anti
      - (sobreMelena ? .0045 : .0066) * cuenco + .0030 * campana(b - .08 - .25 * (a + .5), .075) * paso(-.12, -.40, a) * paso(-.95, -.6, a) + .0050 * trago
      + .0022 * antitrago + .0012 * paso(-.50, -.80, b) * paso(1, .7, r);
    const apoyo = lado(y, z), fuera = atras <= 0 ? suelo(plano + alto, .0009 - .0022 * paso(.86, 1, r) * paso(-.3, -.8, a)) : atras === 1 ? plano - .0004 : atras === 2 ? plano - .0032 : atras === 3 ? .35 * plano - .0010 : -.004;
    m.v.push([apoyo + fuera, y, z]);
    const sombra = atras > 0 ? .10 : .30 * cuenco * (1 - .6 * trago) + .30 * campana(hypot((a + .40) / .17, (b + .10) / .20), 1) * (1 - .8 * trago) + .13 * surco + .07 * campana(hypot(a + .16, b - .60), .13), rojo = .5 + .5 * campana(r - .95, .2);
    m.color.push([piel[0] * 1.03, piel[1] * (1 - .07 * rojo), piel[2] * (1 - .08 * rojo)].map((u, i) => min(255, u * (1 - sombra * (.86 + .09 * i)))));
    m.uv.push([0, 0]);
  }
  m.n = m.v.map((_, i) => {
    const k = Math.floor(i / columnas), j = i % columnas, en = (q: number, s: number) => m.v[max(0, min(filas - 1, q)) * columnas + (s + columnas) % columnas];
    // En el centro la fila es casi un punto: la segunda da una normal estable.
    const q = max(1, k), n = cruz(restar(en(q, j + 1), en(q, j - 1)), restar(en(q + 1, j), en(q - 1, j)));
    return producto(n, n) < 1e-20 ? [1, 0, 0] : escalar(unidad(n), -1);
  });
  return m;
}

function modelar(c: Cabeza, fina: boolean) {
  const { apariencia: a, gesto: g } = c, r = rasgosDe(a, g), f = esculpir(r, g);
  const columnas = fina ? 288 : 96, filas = fina ? 260 : 80;
  const piel = aRgb(tonosPiel[a.piel]), claro = (piel[0] + piel[1] + piel[2]) / 600;
  const raiz = mezclar(aRgb(coloresCabello[a.colorCabello]), piel, .22);
  const cara: MallaCabeza = { v: [], n: [], color: [], columnas, filas, uv: [] };
  const conPelo = a.cabello !== "sin cabello";
  // Filas más juntas entre los ojos y el mentón.
  const peso = Array.from({ length: 400 }, (_, i) => 1 + 2.3 * campana(i / 400 - .665, .15)), suma = peso.reduce((s, x) => s + x);
  const altura: number[] = [0];
  for (let i = 0, acumulado = 0; i < 400; i++) {
    acumulado += peso[i] / suma;
    while (altura.length < filas && altura.length / (filas - 1) <= acumulado + 1e-9) altura.push((i + 1 - (acumulado - altura.length / (filas - 1)) / (peso[i] / suma)) / 400);
  }
  altura[filas - 1] = 1;
  let vecino = LEJOS;
  const enCuellos: [number, number][] = [];
  for (let k = 0; k < filas; k++) for (let j = 0; j < columnas; j++) {
    // La cabeza es simétrica: la segunda mitad de cada fila refleja la primera.
    const reflejo = columnas - j;
    if (j > columnas / 2) {
      const i = k * columnas + reflejo, [x, y, z] = cara.v[i], n = cara.n[i], uv = cara.uv[i];
      cara.v.push([-x, y, z]); cara.n.push([-n[0], n[1], n[2]]); cara.color.push(cara.color[i]); cara.uv.push([1 - uv[0], uv[1]]);
      continue;
    }
    // Más columnas y filas sobre los rasgos que en la nuca.
    const s = 2 * j / columnas - 1, giro = -PI / 2 + PI * (.34 * s + .66 * s ** 3), cx = cos(giro), cy = sin(giro);
    // La última fila entra en el cuello de la camisa.
    const A = (cx / .050) ** 2 + (cy / .052) ** 2, B = -2 * .034 * cy / .052 ** 2, C = (.034 / .052) ** 2 - 1;
    const fin = PI - Math.atan2((-B + sqrt(B * B - 4 * A * C)) / (2 * A), CENTRO[2] - 1.474);
    const inclina = fin * altura[k];
    const d: Vector = [cx * sin(inclina), cy * sin(inclina), cos(inclina)];
    const m = vecino = distanciaEn(f, d, min(LEJOS, vecino + .014)), p: Vector = [d[0] * m, d[1] * m, CENTRO[2] + d[2] * m];
    const [x, y, z] = p;
    // En la nariz la luz se promedia en un tramo mayor: las sombras de dorso, punta y aletas se difuminan sin perder la forma.
    const enNariz = paso(.027, .014, abs(x)) * paso(r.zNariz - .005, r.zNariz + .004, z) * paso(1.660, 1.645, z) * paso(-.070, -.082, y);
    // En la mejilla y tras la quijada también: con la luz medida punto a punto, cada desnivel se ve como una mancha.
    const enMejilla = paso(r.boca.ancho + .004, r.boca.ancho + .018, abs(x)) * paso(1.553, 1.572, z + (g.canta ? .007 : 0)) * paso(r.ojo.z - .012, r.ojo.z - .026, z) * paso(.030, .005, y);
    // Del borde de la quijada hacia abajo: la piel del cuello se ve pareja y la sombra bajo el rostro queda suave.
    const filo = r.zMenton + (r.mujer ? .006 : .002) + .40 * paso(-.085, .005, y) * .085, enCuello = paso(filo + .010, filo - .002, z) * paso(.060, .035, y) * paso(1.490, 1.505, z) * (1 - paso(-.074, -.084, y));
    const h = .0007 + .0021 * enNariz + .0075 * enMejilla * (1 - enCuello) + .0095 * enCuello;
    // Diferencias simétricas: con cuatro muestras en tetraedro la luz se cortaba en el centro del labio.
    const n = unidad([f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)]);
    if (enNariz) { const m = unidad([n[0] * (1 - .22 * enNariz), n[1] - .34 * enNariz, n[2]]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    if (enMejilla && n[2] < 0) { const m = unidad([n[0], n[1], n[2] * (1 - .45 * enMejilla)]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    if (enCuello && n[2] < 0) { const m = unidad([n[0], n[1], n[2] * (1 - .40 * enCuello)]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    // Bajo el párpado el hueco es suave: sin relleno la luz de arriba lo vuelve una ojera.
    const ojera = paso(.012, .018, abs(x)) * paso(.052, .042, abs(x)) * paso(r.ojo.z - .0070, r.ojo.z - .0100, z) * paso(r.ojo.z - .030, r.ojo.z - .022, z) * paso(-.05, -.065, y);
    if (n[2] < .05 && ojera) { const m = unidad([n[0] * (1 - .25 * ojera), n[1], n[2] + ojera * .62 * (.05 - n[2])]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    // Bajo la punta y las aletas la piel recibe luz rebotada: sin esto la base se ve como una mancha.
    const bajoNariz = paso(.028, .012, abs(x)) * paso(r.zNariz - .007, r.zNariz, z) * paso(r.zNariz + .016, r.zNariz + .006, z) * paso(-.080, -.092, y);
    if (n[2] < 0 && bajoNariz) { const m = unidad([n[0], n[1], n[2] * (1 - .78 * bajoNariz)]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    // Bajo la quijada la piel queda casi de canto: sin esto la luz de atrás dibuja un filo claro.
    const papada = paso(r.zMenton + .010, r.zMenton - .002, z + .10 * paso(0, .055, abs(x)) * -.18) * paso(.020, -.020, y);
    if (n[2] < 0 && papada) { const q = papada * paso(-.15, -.65, n[2]), m = unidad([n[0], n[1] - .55 * q, n[2] * (1 - .45 * q)]); n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; }
    const ax = abs(x), delante = paso(-.02, -.05, y);
    // Tono: mejillas y punta de la nariz algo más rojas; cuencas, narinas y papada más oscuras.
    const rubor = delante * (((r.mujer ? .28 : .16) + .08 * r.risa) * campana(hypot((ax - .040) * .8, (z - 1.609 - .003 * r.risa) * 1.2), .0165) + .34 * campana(hypot(x, z - r.zNariz - .004), .0125)) * (r.mujer ? 1.15 : 1);
    const hueco = delante * (.03 * campana(hypot((ax - r.ojo.x + .004) * .75, z - 1.6400), .0115) + .20 * campana(hypot(hypot(ax - (r.mujer ? .0068 : .0084) * r.nariz.ala, (y + .1030 + r.nariz.sale) * .35), (z - r.zNariz - (r.mujer ? .0030 : .0016)) * 1.1), .0033)
      + .085 * surcoAla(r, ax, z) * paso(-.078, -.086, y) + .05 * campana(hypot(x * .4, z - labios(r.boca, r.zBoca, 0).piso + .0045), .0055)) + .12 * paso(1.532, 1.512, z);
    let tono = [piel[0] * (1.05 + .035 * rubor), piel[1] * (1 - .115 * rubor), piel[2] * (.985 - .095 * rubor)].map((u, i) => u * (1 - hueco * (.86 + .09 * i)));
    // Zonas de la piel: frente más dorada, centro más rosado y quijada más fría, sobre todo con barba.
    const dorada = delante * paso(1.655, 1.680, z), rosada = delante * campana(hypot(ax * .8, z - 1.606), .030), fria = delante * paso(1.578, 1.556, z) * paso(1.512, 1.528, z) * (r.mujer ? .35 : 1);
    tono = [tono[0] * (1 + .012 * dorada - .040 * fria), tono[1] * (1 + .006 * dorada - .022 * rosada - .012 * fria), tono[2] * (1 - .035 * dorada - .012 * rosada + .012 * fria)];
    if (conPelo) tono = mezclar(tono, raiz, (a.cabello === "rapado" ? .80 : .62) * paso(-.0090, .007, sobreLinea(a.silueta, x, y, z)));
    // La barba tiene cuerpo: la piel se tiñe y sube un poco, con el borde difuminado.
    const barba = zonaDeBarba(a.barba, r, x, y, z);
    if (barba) { tono = mezclar(tono, aRgb(coloresCabello[a.colorCabello]).map(q => q * .92), (.80 + .09 * sin(z * 2100 + y * 1300) * sin(y * 1700 - x * 600)) * barba); for (let q = 0; q < 3; q++) p[q] += n[q] * .0017 * barba; }
    if (enCuello) enCuellos.push([cara.v.length, enCuello * (1 - barba)]);
    cara.v.push(p); cara.n.push(n); cara.color.push(tono.map(u => min(255, u * (claro > 1 ? .985 : 1))));
    cara.uv.push([(x + LAMINA.x) / (2 * LAMINA.x), (LAMINA.arriba - z) / (LAMINA.arriba - LAMINA.abajo)]);
  }
  // En el cuello la luz y el tono se emparejan con los vecinos: la escultura deja ahí unas arrugas sueltas.
  for (let vuelta = 0; vuelta < (fina ? 7 : 3); vuelta++) {
    const n0 = cara.n.slice(), c0 = cara.color.slice();
    for (const [i, w] of enCuellos) {
      const k = Math.floor(i / columnas), j = i % columnas, l = [k * columnas + (j + 1) % columnas, k * columnas + (j + columnas - 1) % columnas, k + 1 < filas ? i + columnas : i, i - columnas].map(q => Math.floor(q % columnas) > columnas / 2 ? k * columnas + j : q);
      const n = unidad(l.reduce((t, q) => sumar(t, n0[q]), escalar(n0[i], 1))), c = [0, 1, 2].map(e => (c0[i][e] + l.reduce((t, q) => t + c0[q][e], 0)) / 5);
      cara.n[i] = unidad(sumar(escalar(n0[i], 1 - w), escalar(n, w))); cara.color[i] = cara.color[i].map((q, e) => q + (c[e] - q) * w) as typeof cara.color[number];
    }
  }
  for (let k = 0; k < filas; k++) for (let j = Math.floor(columnas / 2) + 1; j < columnas; j++) { const i = k * columnas + columnas - j, n = cara.n[i]; cara.n[k * columnas + j] = [-n[0], n[1], n[2]]; cara.color[k * columnas + j] = cara.color[i]; }
  const oreja = modelarOreja(f, piel, a.cabello === "largo", fina);
  if (!conPelo) return { cara, oreja };

  // El pelo sale del remolino de la coronilla y cae hacia la frente, las sienes y la nuca.
  const pelo: MallaCabeza = { v: [], n: [], color: [], columnas: fina ? 220 : 80, filas: fina ? 120 : 40, uv: [] };
  const craneo = esculpir(r, g);
  const polo = poloDe(a), lado = unidad(cruz(polo, [0, 1, 0])), otro = cruz(polo, lado);
  // Entre trenza y trenza se ve el cuero cabelludo.
  const tinte = a.cabello === "trenzas" ? mezclar(piel, aRgb(coloresCabello[a.colorCabello]), .58) : aRgb(coloresCabello[a.colorCabello]), alturas: number[] = [];
  for (let k = 0; k < pelo.filas; k++) for (let j = 0; j < pelo.columnas; j++) {
    const w = (k + .02) / (pelo.filas - 1) * 2.55, vuelta = 2 * PI * j / pelo.columnas;
    const u = vuelta + (a.cabello === "corto" || a.cabello === "ondulado" ? .55 : .15) * w;
    const d = sumar(escalar(polo, cos(w)), sumar(escalar(lado, sin(w) * cos(u)), escalar(otro, sin(w) * sin(u))));
    if (d[2] < -.93) { pelo.v.push([0, 0, 0]); alturas.push(-1); pelo.color.push(tinte); pelo.uv.push([0, 0]); continue; }
    const m = vecino = distanciaEn(craneo, d, min(LEJOS, vecino + .010)), [x, y, z] = [d[0] * m, d[1] * m, CENTRO[2] + d[2] * m];
    const { e, t } = espesor(a, x, y, z, vuelta, w), R = m + t;
    pelo.v.push([d[0] * R, d[1] * R, CENTRO[2] + d[2] * R]);
    alturas.push(e);
    const mecha = a.cabello === "rapado" || a.cabello === "trenzas" ? 1 : 1 + .13 * ruido1(vuelta * 2.3, 4) + .07 * sin(vuelta * 61 + 3 * w), orilla = .86 + .14 * paso(0, .02, e);
    pelo.color.push(tinte.map(q => min(255, q * mecha * orilla)));
    pelo.uv.push([vuelta / (2 * PI) * 3, w / 2.55 * 1.6]);
  }
  pelo.n = normalesDeRejilla(pelo);
  return { cara, oreja, pelo, alturas };
}

/**
 * Melena larga como continuación del pelo de la coronilla: cada mechón sale de la fila `desde`, sigue el
 * cráneo y cae por los anillos de la melena. Por delante se hunde en la cabeza. `anillos` va de las puntas
 * a la raíz, con 24 puntos por anillo y sin postura.
 */
export function tenderMelena(pelo: MallaCabeza, alturas: number[], anillos: readonly Vector[], fina: boolean) {
  const c = pelo.columnas, desde = Math.round(.62 / 2.55 * (pelo.filas - 1)), filas = fina ? 90 : 34, lados = 24, RAIZ = 5;
  const m: MallaCabeza = { v: [], n: [], color: [], columnas: c, filas, uv: [] };
  const suave = (p: Vector, q: Vector, r: Vector, s: Vector, t: number) => [0, 1, 2].map(k => q[k] + .5 * t * (r[k] - p[k] + t * (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k] + t * (3 * (q[k] - r[k]) + s[k] - p[k])))) as Vector;
  const punto = (fila: number, giro: number) => {
    const j = Math.floor(giro), t = giro - j, en = (i: number) => anillos[fila * lados + (i % lados + lados) % lados];
    return suave(en(j - 1), en(j), en(j + 1), en(j + 2), t);
  };
  const trazos: Vector[][] = [], cubre: boolean[] = [];
  for (let j = 0; j < c; j++) {
    const vuelta = 2 * PI * j / c, atras = -sin(vuelta + .1), giro = ((vuelta + .1 + PI) / (2 * PI) * lados) % lados;
    cubre.push(atras > .16);
    const hunde = 1 - .16 * (1 - paso(-.22, .16, atras)), trazo: Vector[] = [];
    let k = desde;
    for (; k < pelo.filas - 1; k++) {
      const p = pelo.v[k * c + j];
      if (alturas[k * c + j] < .030 || (p[2] < 1.690 && k > desde + 1)) break;
      trazo.push(sumar(CENTRO, escalar(restar(p, CENTRO), k === desde && cubre[j] ? 1 : hunde)));
    }
    if (trazo.length < 2) for (const q of [desde, desde + 1].slice(trazo.length)) trazo.push(sumar(CENTRO, escalar(restar(pelo.v[q * c + j], CENTRO), hunde)));
    const a = trazo[trazo.length - 1], b = punto(RAIZ, giro), largo = Math.hypot(...restar(b, a));
    const ta = escalar(unidad(restar(a, trazo[trazo.length - 2])), largo), tb = escalar(unidad(restar(punto(RAIZ - 1, giro), punto(RAIZ + 1, giro))), largo);
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, t2 = t * t, t3 = t2 * t;
      trazo.push(sumar(sumar(escalar(a, 2 * t3 - 3 * t2 + 1), escalar(ta, t3 - 2 * t2 + t)), sumar(escalar(b, 3 * t2 - 2 * t3), escalar(tb, t3 - t2))));
    }
    const mecha = .5 + .24 * sin(vuelta * 13) + .16 * cos(vuelta * 23) + .08 * sin(vuelta * 37);
    for (let r = RAIZ - 1; r >= 0; r--) { const p = punto(r, giro); trazo.push([p[0], p[1], p[2] - (.010 + .016 * mecha) * (1 - r / RAIZ) ** 3]); }
    trazos.push(trazo);
  }
  const listos = trazos.map(trazo => {
    const s = [0];
    for (let i = 1; i < trazo.length; i++) s.push(s[i - 1] + Math.hypot(...restar(trazo[i], trazo[i - 1])));
    return { trazo, s };
  });
  for (let k = 0; k < filas; k++) for (let j = 0; j < c; j++) {
    const { trazo, s } = listos[j], total = s[s.length - 1], cierre = k === filas - 1, d = total * min(1, k / (filas - 2)), vuelta = 2 * PI * j / c;
    let i = 1;
    while (i < s.length - 1 && s[i] < d) i++;
    const t = (d - s[i - 1]) / (s[i] - s[i - 1]), p = sumar(escalar(trazo[i - 1], 1 - t), escalar(trazo[i], t));
    // Mechones con relieve que crece hacia las puntas; la última fila cierra por dentro.
    const caida = d / total, grupo = abs(sin(vuelta * 7 + 1.1 * sin(vuelta * 3 + 1) + 1.6 * caida)) ** .55, relieve = .0075 * paso(0, .09, caida) * (1 - paso(.30, .70, caida)) + paso(.01, .26, caida) * (.0095 * (grupo - .62) + .0011 * sin(vuelta * 43 - 4 * caida));
    const fuera = unidad([p[0], p[1] - .02, 0]);
    m.v.push(cierre ? [p[0] * .55, .055 + (p[1] - .055) * .55, p[2] + .006] : sumar(p, escalar(fuera, relieve)));
    const base = pelo.color[desde * c + j], tono = (1 + paso(0, .3, caida) * (.42 * (grupo - .80) + .05 * sin(vuelta * 37 + 3 * caida))) * (1 - .22 * paso(.55, 1, caida)) * (cierre ? .5 : 1);
    m.color.push(base.map(q => min(255, q * tono)));
    const uv = pelo.uv[desde * c + j];
    m.uv.push([uv[0], uv[1] + d * 5.6]);
  }
  m.n = normalesDeRejilla(m, [0, .072, 1.60]);
  for (let j = 0; j < c; j++) if (cubre[j]) m.n[j] = pelo.n[desde * c + j];
  /** Caras del pelo de la cabeza que la melena reemplaza. */
  const tapada = (i: readonly number[]) => i.every(q => Math.floor(q / c) >= desde && cubre[q % c]);
  return { malla: m, tapada };
}
function normalesDeRejilla(m: MallaCabeza, centro = CENTRO): Vector[] {
  const { columnas: c, filas: f, v } = m;
  return v.map((p, i) => {
    const k = Math.floor(i / c), j = i % c;
    const este = v[k * c + (j + 1) % c], oeste = v[k * c + (j + c - 1) % c], sur = v[min(f - 1, k + 1) * c + j], norte = v[max(0, k - 1) * c + j];
    const n = cruz(restar(sur, norte), restar(este, oeste));
    if (producto(n, n) < 1e-18) return unidad(restar(p, centro));
    return producto(n, restar(p, centro)) < 0 ? unidad(escalar(n, -1)) : unidad(n);
  });
}

// Los músicos repiten apariencia: la forma se calcula una vez por combinación.
const hechas = new Map<string, ReturnType<typeof modelar>>();
export const claveDeRasgos = ({ apariencia: a, gesto: g }: Cabeza) =>
  [a.silueta, a.rostro, a.nariz, a.labios, a.ojos, a.expresion, a.piel, a.cabello, a.colorCabello, a.gorro !== "ninguno", a.barba, g.canta, g.sonrie, g.concentrado, g.viento, ...g.mirada].join("|");
export function modelarCabeza(c: Cabeza, fina: boolean) {
  const clave = claveDeRasgos({ ...c, gesto: { ...c.gesto, mirada: [0, c.gesto.mirada[1]] } }) + fina;
  let m = hechas.get(clave);
  if (!m) {
    if (hechas.size > 40) hechas.delete(hechas.keys().next().value!);
    hechas.set(clave, m = modelar(c, fina));
  }
  return m;
}

/** Cambio de la figura en reposo a la postura, leído de cuatro puntos del rostro ya colocado. */
export const BOCA: Vector = [0, -.098, 1.575], TALLA_CABEZA = 1.04;
/** La cabeza de mujer se esculpió un poco más baja: crece un punto más para que las dos figuras midan 7,5 a 7,6 cabezas. */
export const tallaDeCabeza = (rostro: Pieza) => rostro.cabeza?.apariencia.silueta === "mujer" ? 1.06 : TALLA_CABEZA;
export function marcoDeCabeza(rostro: Pieza, talla = 1) {
  const n = rostro.anilloSuave!, neutros = rostro.cabeza!.neutros, i = [12 * n, 12 * n + n / 4, 12 * n + n / 2, 6 * n + 3 * n / 4];
  const [o, a, b, c] = i.map(k => neutros[k]), [O, A, B, C] = i.map(k => rostro.vertices[k]);
  const [p, q, r] = [restar(a, o), restar(b, o), restar(c, o)], [P, Q, R] = [restar(A, O), restar(B, O), restar(C, O)];
  const det = producto(p, cruz(q, r)), duales = [cruz(q, r), cruz(r, p), cruz(p, q)].map(v => escalar(v, 1 / det));
  const girar = (v: Vector): Vector => sumar(escalar(P, producto(duales[0], v)), sumar(escalar(Q, producto(duales[1], v)), escalar(R, producto(duales[2], v))));
  // El rostro crece desde la boca: 7,6 cabezas sin mover micrófono ni boquilla.
  const llevar = (v: Vector) => sumar(O, girar(restar(sumar(BOCA, escalar(restar(v, BOCA), talla)), o)));
  const ejes = [girar([1, 0, 0]), girar([0, 1, 0]), girar([0, 0, 1])], cof = [cruz(ejes[1], ejes[2]), cruz(ejes[2], ejes[0]), cruz(ejes[0], ejes[1])];
  const normal = (v: Vector) => unidad(sumar(escalar(cof[0], v[0]), sumar(escalar(cof[1], v[1]), escalar(cof[2], v[2]))));
  // La base del cuello acompaña al borde de la camisa y no a la cabeza; el mentón sí es de la cabeza.
  const anillo = (l: Vector[]) => {
    const centro = escalar(l.slice(0, n).reduce(sumar), 1 / n), u = escalar(restar(l[0], l[n / 2]), .5), v = escalar(restar(l[n / 4], l[3 * n / 4]), .5);
    return { centro, u, v, w: escalar(unidad(cruz(u, v)), Math.hypot(...u)) };
  };
  const de = anillo(neutros), hasta = anillo(rostro.vertices);
  const torso = (p: Vector) => {
    const d = restar(p, de.centro), k = (e: Vector) => producto(d, e) / producto(e, e);
    return sumar(hasta.centro, sumar(escalar(hasta.u, k(de.u)), sumar(escalar(hasta.v, k(de.v)), escalar(hasta.w, k(de.w)))));
  };
  const cuello = (q: Vector): Vector => {
    // Por dentro del borde de la camisa la piel se recoge: al adelantar la cabeza no asoma bajo la tela.
    const s = 1 - .34 * paso(1.499, 1.486, q[2]), p: Vector = s < 1 ? [q[0] * s, .032 + (q[1] - .032) * s, q[2]] : q;
    const w = (1 - paso(1.492, 1.575, p[2])) * paso(-.062, -.022, p[1]);
    return w > 0 ? sumar(escalar(llevar(p), 1 - w), escalar(torso(p), w)) : llevar(p);
  };
  /** Quita la postura: de la figura colocada al modelo en reposo. */
  const traer = (v: Vector): Vector => {
    const d = restar(v, O), dt = producto(ejes[0], cof[0]), k = cof.map(e => producto(d, e) / dt);
    return sumar(BOCA, escalar(restar([o[0] + k[0], o[1] + k[1], o[2] + k[2]], BOCA), 1 / talla));
  };
  return { llevar, normal, cuello, traer };
}
