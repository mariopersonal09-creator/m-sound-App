import { claveDeRasgos, esculpir, rasgosDe, rayaDe, superficieDePelo, type Cabeza } from "./stage-plot-cabeza.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { coloresCabello } from "./stage-plot-modelo.ts";

// El peinado va por capas sobre el volumen del pelo: mechones grandes con cuerpo
// que nacen de la raya y se montan unos sobre otros, hebras que siguen a cada
// mechón y pelos sueltos en los bordes. Muchas cintas iguales parecen un casco.
// Medidas en metros sobre la figura de 1,75 m.

export interface Mechones { v: Vector[]; n: Vector[]; color: number[][]; uv: [number, number][]; indices: number[] }

const { cos, sin, PI, min, max, abs } = Math;
const limitar = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
const paso = (a: number, b: number, x: number) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Punto del moño o del elástico, visto desde el centro del cráneo. */
const NUDO: Vector = [0, .78, .62];
const ORIGEN: Vector = [0, 0, 1.635];
/** Remolino de la coronilla. */
const CORONILLA: Vector = [.10, .46, .88];

function tejer(c: Cabeza, fina: boolean): Mechones {
  const { apariencia: a } = c, m: Mechones = { v: [], n: [], color: [], uv: [], indices: [] };
  const cuelga = a.cabello === "trenzas" || a.cabello === "rizos definidos";
  if ((a.gorro !== "ninguno" && !cuelga) || a.cabello === "rapado" || a.cabello === "sin cabello") return m;
  const pelo = superficieDePelo(c), tinte = [1, 3, 5].map(i => parseInt(coloresCabello[a.colorCabello].slice(i, i + 2), 16));
  const peinado = a.cabello === "largo" || a.cabello === "recogido" || a.cabello === "cola alta";
  let semilla = 4871;
  const azar = () => (semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296;
  const entre = (x: number, y: number) => x + (y - x) * azar();

  /** `ruta` da la dirección desde el centro del cráneo; `ancho` y `alza` van en metros. */
  const mechon = (ruta: (t: number) => Vector, ancho: number, alza: number, pasos: number, punta: number, tono: number, borde = .002) => {
    const puntos: { p: Vector; e: number; d: Vector }[] = [];
    for (let i = 0; i <= pasos; i++) {
      const d = unidad(ruta(i / pasos)), q = pelo(d);
      // Fuera del nacimiento el mechón solo asoma la punta.
      if (q.e < -borde && i > 1) break;
      puntos.push({ ...q, d });
    }
    if (puntos.length < 3 || puntos[0].e < -borde * 2) return;
    const n0 = m.v.length, ultimo = puntos.length - 1, u0 = azar() * 3, tonoPunta = entre(.92, 1.14);
    let largo = 0;
    puntos.forEach(({ p, d, e }, i) => {
      const t = i / ultimo, antes = puntos[max(0, i - 1)].p, luego = puntos[min(ultimo, i + 1)].p;
      const eje = unidad(restar(luego, antes)), lado = unidad(cruz(eje, d)), fuera = unidad(cruz(lado, eje));
      if (i) largo += Math.hypot(...restar(p, antes));
      const mitad = .5 * ancho * paso(peinado ? -.02 : -.12, .22, t) * (1 - t ** punta) + .0002;
      const sube = alza * paso(0, peinado ? .20 : .3, t) * (1 - (peinado ? .35 : .62) * t * t) + .45 * max(0, min(.014, .0012 - e));
      for (const s of [-1, 0, 1]) {
        m.v.push(sumar(p, sumar(escalar(lado, s * mitad), escalar(fuera, s ? sube - .30 * mitad - .0006 : sube + .22 * mitad))));
        m.n.push(unidad(sumar(fuera, escalar(lado, s * .75))));
        const luz = tono * (s ? .80 : 1.06) * ((peinado ? .84 : .66) + (peinado ? .16 : .34) * paso(0, .35, t)) * (1 + (tonoPunta - 1) * t);
        m.color.push(tinte.map(q => min(255, q * luz)));
        m.uv.push([u0 + s * mitad * 5.3, largo * 5.6]);
      }
      if (!i) return;
      const k = n0 + 3 * i;
      // Vistas desde afuera, en sentido antihorario: el motor descarta las caras de espaldas.
      for (const s of [0, 1]) m.indices.push(k - 3 + s, k + s + 1, k + s, k - 3 + s, k - 2 + s, k + s + 1);
    });
  };
  const mezcla = (p: Vector, q: Vector, r: Vector) => (t: number): Vector => sumar(escalar(p, (1 - t) ** 2), sumar(escalar(q, 2 * t * (1 - t)), escalar(r, t * t)));
  const cuantos = (n: number) => Math.round(n * (fina ? 1 : .36)), pasos = fina ? 10 : 5;

  /** Cuerpo de un mechón: filas de `S` puntos por encima, un punto por debajo y hebras que lo recorren. */
  const S = fina ? 7 : 5;
  const cuerpo = (filas: Vector[][], fueras: Vector[], lados: Vector[], tono: number, hebras: number, crece: number) => {
    const n0 = m.v.length, ultimo = filas.length - 1, R = S + 1, u0 = azar() * 3, medio = (S - 1) / 2, recorrido = [0];
    filas.forEach((fila, i) => {
      if (i) recorrido.push(recorrido[i - 1] + Math.hypot(...restar(fila[medio], filas[i - 1][medio])));
      const t = i / ultimo, luz = tono * (crece + (1 - crece) * paso(0, .30, t)) * (1 + .10 * t), abajo = escalar(sumar(fila[0], fila[S - 1]), .5);
      const mitad = .5 * Math.hypot(...restar(fila[S - 1], fila[0]));
      for (let j = 0; j < R; j++) {
        const s = j === S ? 0 : j / medio - 1, debajo = j === S;
        m.v.push(debajo ? sumar(abajo, escalar(fueras[i], -.0008)) : fila[j]);
        m.n.push(debajo ? escalar(fueras[i], -1) : unidad(sumar(fueras[i], escalar(lados[i], s * 1.05))));
        // Los bordes se oscurecen: es la sombra que separa un mechón del vecino.
        m.color.push(tinte.map(q => min(255, q * luz * (debajo ? .42 : 1.10 - .56 * abs(s) ** 2.4))));
        m.uv.push([u0 + s * mitad * 5.3, recorrido[i] * 5.6]);
      }
      if (!i) return;
      const k = n0 + R * i;
      for (let j = 0; j < R; j++) { const s = (j + 1) % R; m.indices.push(k - R + j, k + s, k + j, k - R + j, k - R + s, k + s); }
    });
    for (let h = 0; h < hebras; h++) {
      const s0 = entre(-.92, .92), corre = entre(-.25, .25), desde = azar() < .5 ? 0 : entre(0, .45), abre = entre(-.0032, .0032), sube = entre(.0004, .0016) + (h % 5 ? 0 : .0016), ancho = entre(.0011, .0026), brillo = tono * entre(.78, 1.34);
      const n1 = m.v.length, u1 = azar() * 3;
      for (let i = 0; i <= ultimo; i++) {
        const t = i / ultimo, r = desde + (1 - desde) * t, y = r * ultimo, f = min(ultimo - 1, Math.floor(y)), v = y - f, x = (max(-.96, min(.96, s0 + corre * t)) + 1) * medio, g = min(S - 2, Math.floor(x)), w = x - g;
        const p = sumar(escalar(sumar(escalar(filas[f][g], 1 - w), escalar(filas[f][g + 1], w)), 1 - v), escalar(sumar(escalar(filas[f + 1][g], 1 - w), escalar(filas[f + 1][g + 1], w)), v));
        const s = x / medio - 1, fuera = unidad(sumar(fueras[f], escalar(lados[f], s * .9))), lado = lados[f], mitad = .5 * ancho * paso(-.05, .2, t) * (1 - t ** 3) + .00012;
        const eje = sumar(p, sumar(escalar(fuera, sube * paso(0, .25, t)), escalar(lado, abre * r ** 3)));
        for (const z of [-1, 1]) {
          m.v.push(sumar(eje, escalar(lado, z * mitad))); m.n.push(unidad(sumar(fuera, escalar(lado, z * .5))));
          m.color.push(tinte.map(q => min(255, q * brillo * (crece + (1 - crece) * paso(0, .30, r)) * (1.06 - .40 * abs(s) ** 2.4))));
          m.uv.push([u1 + z * mitad * 5.3, recorrido[f] * 5.6]);
        }
        if (i) { const k = n1 + 2 * i; m.indices.push(k - 2, k + 1, k, k - 2, k - 1, k + 1); }
      }
    }
  };
  /** Mechón grande sobre el pelo. `ruta` da direcciones; `alza`, la altura en metros a lo largo. */
  const grande = (ruta: (t: number) => Vector, ancho: number, grueso: number, alza: (t: number) => number, tono: number, { afila = 2.6, nace = -.10, hebras = 9, crece = .62 } = {}) => {
    const T = fina ? 15 : 7, sobre = (d: Vector) => { const { p, e } = pelo(d); return sumar(p, escalar(d, .45 * max(0, min(.014, .0012 - e)))); };
    const ds = Array.from({ length: T + 1 }, (_, i) => unidad(ruta(i / T))), bases = ds.map(sobre), filas: Vector[][] = [], fueras: Vector[] = [], lados: Vector[] = [];
    ds.forEach((d, i) => {
      const t = i / T, a0 = max(0, i - 1), a1 = min(T, i + 1), sube = alza(t);
      const eje = unidad(restar(sumar(bases[a1], escalar(ds[a1], alza(a1 / T))), sumar(bases[a0], escalar(ds[a0], alza(a0 / T))))), lado = unidad(cruz(eje, d)), fuera = unidad(cruz(lado, eje));
      const mitad = .5 * ancho * paso(nace, .24, t) * (1 - t ** afila) + .0004, lleno = grueso * (mitad / (.5 * ancho)) ** .8;
      filas.push(Array.from({ length: S }, (_, j) => {
        const s = 2 * j / (S - 1) - 1, dj = unidad(restar(sumar(bases[i], escalar(lado, s * mitad)), ORIGEN));
        return sumar(sobre(dj), escalar(fuera, sube * (1 - .45 * s * s) + lleno * Math.sqrt(1 - .98 * s * s) - .0010 * s * s));
      }));
      fueras.push(fuera); lados.push(lado);
    });
    cuerpo(filas, fueras, lados, tono, Math.round(hebras * (fina ? 1 : .22)), crece);
  };
  /** Mechón por puntos dados. Sin `afueras`, cuelga y mira hacia afuera de la cabeza. */
  const colgante = (puntos: Vector[], ancho: number, grueso: number, tono: number, hebras: number, afueras?: Vector[]) => {
    const n = puntos.length - 1, filas: Vector[][] = [], fueras: Vector[] = [], lados: Vector[] = [];
    puntos.forEach((p, i) => {
      const t = i / n, eje = unidad(restar(puntos[min(n, i + 1)], puntos[max(0, i - 1)])), lado = unidad(cruz(eje, afueras?.[i] ?? unidad([p[0], p[1], max(0, p[2] - 1.66)]))), fuera = unidad(cruz(lado, eje));
      const mitad = .5 * ancho * paso(-.10, .30, t) * (1 - t ** 3) + .0003;
      filas.push(Array.from({ length: S }, (_, j) => { const s = 2 * j / (S - 1) - 1; return sumar(p, sumar(escalar(lado, s * mitad), escalar(fuera, grueso * (mitad / (.5 * ancho)) * Math.sqrt(1 - .98 * s * s)))); }));
      fueras.push(fuera); lados.push(lado);
    });
    cuerpo(filas, fueras, lados, tono, Math.round(hebras * (fina ? 1 : .22)), .8);
  };
  /** Cinta con cuerpo de ancho parejo: un cabo de trenza o un tirabuzón. */
  const cordon = (puntos: Vector[], afueras: Vector[], ancho: number, grueso: number, tono: number, hebras: number, punta: number) => {
    const n = puntos.length - 1, filas: Vector[][] = [], fueras: Vector[] = [], lados: Vector[] = [];
    if (n < 3) return;
    puntos.forEach((p, i) => {
      const t = i / n, eje = unidad(restar(puntos[min(n, i + 1)], puntos[max(0, i - 1)])), lado = unidad(cruz(eje, afueras[i])), fuera = unidad(cruz(lado, eje)), lleno = paso(-.04, .06, t) * (1 - t ** punta), mitad = .5 * ancho * lleno + .0003;
      filas.push(Array.from({ length: S }, (_, j) => { const s = 2 * j / (S - 1) - 1; return sumar(p, sumar(escalar(lado, s * mitad), escalar(fuera, grueso * lleno * Math.sqrt(1 - .98 * s * s)))); }));
      fueras.push(fuera); lados.push(lado);
    });
    cuerpo(filas, fueras, lados, tono, fina ? hebras : 0, .86);
  };
  /** Bajo una gorra o un sombrero solo queda lo que cuelga por fuera. */
  const visible = (eje: Vector[]) => {
    if (a.gorro === "ninguno") return eje;
    let k = eje.length;
    while (k > 0 && eje[k - 1][2] < 1.674) k--;
    return eje.slice(k);
  };
  /** Recorre un eje cada `cada` metros con su marco: hacia afuera de la cabeza y de lado. */
  const recorrer = (puntos: Vector[], cada: number, haz: (p: Vector, fuera: Vector, lado: Vector, s: number, t: number) => void) => {
    const eje = visible(puntos), s = [0];
    if (eje.length < 4) return;
    for (let i = 1; i < eje.length; i++) s.push(s[i - 1] + Math.hypot(...restar(eje[i], eje[i - 1])));
    const total = s[s.length - 1], n = Math.ceil(total / cada);
    for (let q = 0, i = 1; q <= n; q++) {
      const d = total * q / n;
      while (i < eje.length - 1 && s[i] < d) i++;
      const v = (d - s[i - 1]) / (s[i] - s[i - 1]), p = sumar(escalar(eje[i - 1], 1 - v), escalar(eje[i], v)), va = unidad(restar(eje[min(eje.length - 1, i + 1)], eje[max(0, i - 2)]));
      const lado = unidad(cruz(va, unidad([p[0], p[1], max(0, p[2] - 1.64)])));
      haz(p, unidad(cruz(lado, va)), lado, d, q / n);
    }
  };
  /** Tres cabos que se cruzan: cada uno va de lado a lado y pasa por encima en el centro. */
  const trenza = (eje: Vector[], radio: number, vuelta: number, tono: number) => {
    for (let c = 0; c < 3; c++) {
      const puntos: Vector[] = [], afueras: Vector[] = [];
      recorrer(eje, vuelta / (fina ? 9 : 4), (p, fuera, lado, s, t) => {
        const w = 2 * PI * (s / vuelta + c / 3), r = radio * (1 - .45 * t ** 3), x = sin(w) * r * .62, y = sin(2 * w) * r * .36;
        puntos.push(sumar(p, sumar(escalar(lado, x), escalar(fuera, y)))); afueras.push(unidad(sumar(fuera, escalar(lado, .75 * sin(w)))));
      });
      cordon(puntos, afueras, radio * 1.10, radio * .52, tono * entre(.92, 1.08), 4, 14);
    }
  };
  const tirabuzon = (eje: Vector[], radio: number, vuelta: number, tono: number, gira: number) => {
    const puntos: Vector[] = [], afueras: Vector[] = [], ini = azar() * 2 * PI;
    recorrer(eje, vuelta / (fina ? 9 : 5), (p, fuera, lado, s, t) => {
      const w = ini + gira * 2 * PI * s / vuelta, r = radio * paso(-.05, .35, t) * (1 - .35 * t ** 4), d = sumar(escalar(fuera, cos(w)), escalar(lado, sin(w)));
      puntos.push(sumar(p, escalar(d, r))); afueras.push(d);
    });
    cordon(puntos, afueras, vuelta * .56, .0022, tono, 3, 5);
  };
  /** Dirección por giro desde el frente (positivo hacia la derecha de la figura) y elevación, en radianes. */
  const hacia = (giro: number, sube: number): Vector => [cos(sube) * sin(giro), -cos(sube) * cos(giro), sin(sube)];
  const nacimiento = (giro: number) => { let alto = 1.2, bajo = -.9; for (let k = 0; k < 9; k++) { const q = (alto + bajo) / 2; if (pelo(hacia(giro, q)).e > 0) alto = q; else bajo = q; } return alto; };
  const raya = rayaDe(a.cabello), deRaya = (q: number) => unidad(sumar(escalar(raya![0], 1 - q), escalar(raya![1], q)));
  const mix = (x: number, y: number, t: number) => x + (y - x) * t;

  if (a.cabello === "corto" || a.cabello === "ondulado") {
    const ondas = a.cabello === "ondulado", grados = PI / 180;
    // La onda se aplica de lado y depende del lugar: los mechones vecinos ondulan juntos.
    const onda = (ruta: (t: number) => Vector, fase: number, fuerza = .075) => !ondas ? ruta : (t: number) => {
      const d = unidad(ruta(t)), e = unidad(restar(ruta(min(1, t + .02)), ruta(max(0, t - .02))));
      return sumar(d, escalar(unidad(cruz(e, d)), fuerza * paso(0, .3, t) * sin(fase + 8.5 * t)));
    };
    const vuelo = (alto: number, fase: number) => (t: number) => alto * paso(0, .32, t) * (1 - .82 * t * t) * (ondas ? 1 + .35 * sin(fase + 8.5 * t + 1.2) : 1);
    // Costados y nuca: cortos, hacia abajo y atrás. Van primero, debajo de todo.
    for (const capa of [1, 0]) for (let i = 0, n = 27; i < n; i++) {
      const giro = (i + .5 * capa + entre(-.2, .2)) / n * 2 * PI, lejos = abs(Math.atan2(sin(giro), cos(giro)));
      if (lejos < 58 * grados) continue;
      const linea = nacimiento(giro), alto = min(1.05, linea + (capa ? .55 : .95) + entre(-.06, .06)), atras = (sin(giro) > 0 ? 1 : -1) * (lejos < 2.4 ? .24 : .05) + entre(-.05, .05), fase = 2 * sin(2 * giro);
      const fin = linea + (capa ? .02 : .24) + entre(-.03, .03);
      grande(onda(t => hacia(giro + atras * t, mix(alto, fin, t)), fase, .05), entre(.013, .019), ondas ? .0030 : .0024, vuelo(ondas ? .0018 : .0012, fase), entre(.80, 1.06), { hebras: 7 });
    }
    // Coronilla hacia la nuca.
    for (let i = 0; i < 11; i++) {
      const giro = mix(96, 264, (i + entre(.2, .8)) / 11) * grados, fase = entre(-.4, .4) + 2 * sin(2 * giro), baja = entre(.12, .30);
      grande(onda(mezcla(raya![1], hacia(giro, 1.02), hacia(giro + .12, baja)), fase), entre(.020, .027), .0048, vuelo(ondas ? .0070 : .0024, fase), entre(.82, 1.10));
    }
    // Lado corto de la raya.
    for (let i = 0; i < 8; i++) {
      const q = 1 - i / 7, giro = mix(62, 118, q) * grados + entre(-.05, .05), fase = entre(-.4, .4) + 3 * q;
      grande(onda(mezcla(sumar(deRaya(q), [.03, 0, 0]), hacia(giro - .12, .92), hacia(giro + .10, mix(.44, .34, q) + entre(-.05, .05))), fase), entre(.018, .024), .0044, vuelo(ondas ? .0046 : .0030, fase), entre(.84, 1.10));
    }
    // Lado largo: cruza por encima, con más vuelo adelante. De atrás hacia adelante para que el frente quede encima.
    for (const capa of [0, 1]) for (let i = 0, n = capa ? 8 : 12; i < n; i++) {
      const q = max(0, 1 - (i + (capa ? entre(.1, .7) : 0)) / (n - 1)), fase = entre(-.4, .4) + 3 * q, delante = (1 - q) ** 1.4;
      const giro = -mix(64, 128, q) * grados + entre(-.07, .07), cruce = hacia(-mix(14, 95, q) * grados, mix(.88, 1.16, q)), fin = hacia(giro, mix(.50, .34, q) + entre(-.07, .05) - (ondas ? .08 : 0));
      grande(onda(mezcla(sumar(deRaya(q * .96), [-.03, 0, .02]), cruce, fin), fase), entre(.019, .027) * (capa ? .72 : 1), .0056, vuelo(mix(ondas ? .0060 : .0025, .0150, delante) * (capa ? 1.22 : 1) * (ondas ? 1.15 : 1), fase), entre(.84, 1.16), { hebras: 12 });
    }
    // Un par de mechones finos se sueltan sobre la frente.
    for (let i = 0; i < (ondas ? 4 : 2); i++) {
      const g = -mix(16, 44, (i + .5) / (ondas ? 4 : 2)) * grados, fase = azar() * 3;
      grande(onda(mezcla(sumar(deRaya(.02), [-.05, 0, .02]), hacia(g * .5, .92), hacia(g - .10, ondas ? .52 : .60)), fase, .05), entre(.007, .011), .0026, vuelo(.0130, fase), entre(.95, 1.15), { hebras: 6 });
    }
  } else if (a.cabello === "rizado") {
    // Rizos: aros abiertos de distinto tamaño, más sueltos hacia afuera.
    for (let i = 0; i < cuantos(1500); i++) {
      const z = entre(-.72, 1), g = azar() * 2 * PI, h = Math.sqrt(1 - z * z), centro: Vector = [h * cos(g), h * sin(g), z];
      const e1 = unidad(cruz(centro, abs(z) > .9 ? [1, 0, 0] : [0, 0, 1])), e2 = cruz(centro, e1), amplio = i % 3 === 0, r = amplio ? entre(.070, .105) : entre(.035, .065), ini = azar() * 2 * PI, giro = azar() < .5 ? 1 : -1, vuelta = entre(3.6, 6);
      mechon(t => { const w = ini + giro * vuelta * t, q = r * (1 - .35 * t); return sumar(centro, sumar(escalar(e1, q * cos(w)), escalar(e2, q * sin(w)))); }, amplio ? entre(.0055, .0085) : entre(.0030, .0050), amplio ? entre(.0045, .0105) : entre(.0010, .0055), fina ? 11 : 6, 4, entre(.70, 1.30), .003);
    }
  } else if (a.cabello === "afro") {
    // Afro: masa redonda y porosa. Rizos muy cerrados en todas las capas; los de afuera se despegan y rompen la silueta.
    for (let i = 0; i < cuantos(3000); i++) {
      const z = entre(-.45, 1), g = azar() * 2 * PI, h = Math.sqrt(1 - z * z), centro: Vector = [h * cos(g), h * sin(g), z];
      const e1 = unidad(cruz(centro, abs(z) > .9 ? [1, 0, 0] : [0, 0, 1])), e2 = cruz(centro, e1), r = entre(.016, .040), ini = azar() * 2 * PI, giro = azar() < .5 ? 1 : -1, vuelta = entre(4, 7), fuera = i % 5 === 0;
      mechon(t => { const w = ini + giro * vuelta * t, q = r * (1 - .30 * t); return sumar(centro, sumar(escalar(e1, q * cos(w)), escalar(e2, q * sin(w)))); }, fuera ? entre(.0014, .0024) : entre(.0024, .0042), fuera ? entre(.005, .011) : entre(-.001, .0050), fina ? 9 : 5, 4, entre(.66, 1.62), .003);
    }
  } else if (a.cabello === "trenzas") {
    // Trenzas pegadas: del nacimiento a la nuca, con el cuero cabelludo a la vista entre una y otra, y las puntas sueltas.
    const n = 11, paso3 = .0195;
    for (let i = 0; i < n; i++) {
      const k = 2 * i / (n - 1) - 1, g = k * 80 * PI / 180, f = g * .80, gf = PI - k * 50 * PI / 180;
      const nace = hacia(g, nacimiento(g) + .035), cima: Vector = [sin(f), .12, cos(f)], fin = hacia(gf, nacimiento(gf) + .05);
      const control = restar(escalar(unidad(cima), 2.1), escalar(sumar(nace, fin), .55)), ruta = mezcla(nace, control, fin), eje: Vector[] = [];
      for (let q = 0; q <= 40; q++) { const d = unidad(ruta(q / 40)); eje.push(sumar(pelo(d).p, escalar(d, .0022))); }
      const u = eje[40], cae = entre(.060, .085);
      for (let q = 1; q <= 10; q++) eje.push([u[0] * (1 + .10 * q / 10), u[1] + .020 * Math.sqrt(q / 10), u[2] - cae * (q / 10) ** 1.15]);
      trenza(eje, .0072, paso3, entre(.88, 1.10));
    }
  } else if (a.cabello === "rizos definidos") {
    // Tirabuzones por capas: salen de la coronilla, siguen la cabeza y caen sueltos. Adelante quedan cortos, sobre la frente.
    const grados = PI / 180, capas = [
      { n: 22, giros: [82, 278], sale: .50, dobla: .16, hasta: 1.545, lejos: .006 },
      { n: 22, giros: [74, 286], sale: .95, dobla: .28, hasta: 1.565, lejos: .017 },
      { n: 17, giros: [64, 296], sale: 1.30, dobla: .42, hasta: 1.605, lejos: .026 },
      { n: 13, giros: [-66, 66], sale: 1.18, dobla: .84, hasta: 1.700, lejos: .010 },
      { n: 9, giros: [-58, 58], sale: 1.42, dobla: .92, hasta: 1.722, lejos: .021 },
    ];
    for (const { n, giros: [de, a1], sale, dobla, hasta, lejos } of capas) for (let i = 0; i < n; i += fina ? 1 : 2) {
      const g = mix(de, a1, (i + entre(.25, .75)) / n) * grados, giro = entre(-.10, .10), eje: Vector[] = [], sobre = lejos * (a.gorro === "ninguno" ? 1 : .35) + entre(-.003, .004), baja = hasta + entre(-.014, .014);
      for (let q = 0; q <= 14; q++) { const t = q / 14, d = hacia(g + giro * t, mix(sale, dobla, t)); eje.push(sumar(pelo(d).p, escalar(d, sobre * paso(-.1, .5, t)))); }
      const u = eje[14], largo = u[2] - baja;
      if (largo > .004) for (let q = 1; q <= 12; q++) { const t = q / 12; eje.push([u[0] * (1 + .035 * sin(PI * t)), u[1] * (1 + .035 * sin(PI * t)), u[2] - largo * t]); }
      tirabuzon(eje, entre(.0062, .0088), entre(.017, .023), entre(.80, 1.18), azar() < .5 ? 1 : -1);
    }
  } else {
    // Largo, recogido y cola alta. Con raya, el frente sale de ella; el resto nace en la línea del pelo.
    const suelto = a.cabello === "largo", polo = unidad(NUDO);
    if (!suelto) for (let i = 0, n = raya ? 26 : 34; i < n; i++) {
      const g = raya ? mix(58, 302, (i + entre(.3, .7)) / n) * PI / 180 : (i + entre(.3, .7)) / n * 2 * PI, nace = hacia(g, nacimiento(g) - .02), medio = unidad(sumar(nace, polo)), bajo = cos(g) < -.3;
      grande(mezcla(nace, sumar(medio, [sin(g) * .20, 0, bajo ? 0 : .16]), polo), entre(.020, .028), .0036, t => (bajo ? .0016 : .0046) * sin(PI * min(1, t * 1.05)), entre(.84, 1.12), { afila: 7, nace: -.35, hebras: 12, crece: .82 });
    }
    if (raya) for (const s of [1, -1]) for (let i = 0, n = suelto ? 15 : 8; i < n; i++) {
      const q = max(0, 1 - (i + entre(-.2, .2)) / (n - 1)), nace = sumar(deRaya(q * (suelto ? .97 : .55)), [s * (suelto ? .010 : .025), 0, 0]);
      // Suelto: baja por la sien y pasa detrás de la oreja. Recogido: roza la sien y va al nudo.
      const lado = suelto ? hacia(s * mix(70, 112, q) * PI / 180, mix(.66, .80, q)) : hacia(s * mix(66, 100, q) * PI / 180, mix(.78, 1.0, q)), fin = suelto ? hacia(s * mix(122, 138, q) * PI / 180, mix(.10, .02, q) + entre(-.16, .16)) : polo;
      grande(mezcla(nace, escalar(lado, 1.35), fin), entre(.020, .028), .0052, t => (suelto ? mix(.0022, .0066, 1 - q) : .0070) * paso(0, .28, t) * (1 - t ** 3) - (suelto ? .010 * paso(.70, 1, t) : 0), entre(.84, 1.14), { afila: suelto ? 2.6 : 7, nace: suelto ? -.55 : -.10, hebras: 13 });
    }
  }
  if (a.cabello === "recogido") {
    // Moño: mechones enrollados en el nudo, cada vuelta montada sobre la anterior.
    const centro: Vector = [0, .108, 1.688], eje = unidad([0, .86, .51]), e1: Vector = [1, 0, 0], e2 = cruz(eje, e1), T = fina ? 16 : 8;
    for (const [alto, n, ancho] of [[-.30, 5, .026], [.18, 5, .026], [.62, 4, .024], [1.02, 3, .020]]) for (let i = 0; i < n; i++) {
      const ini = 2 * PI * (i + alto) / n + entre(-.2, .2), vuelta = 2 * PI / n * 1.75, puntos: Vector[] = [], afueras: Vector[] = [];
      for (let k = 0; k <= T; k++) {
        const u = k / T, lat = alto + .34 * (u - .5) + .10 * sin(ini * 3), g = ini + vuelta * u, d = sumar(escalar(eje, sin(lat)), sumar(escalar(e1, cos(lat) * cos(g)), escalar(e2, cos(lat) * sin(g))));
        afueras.push(d); puntos.push(sumar(centro, escalar(d, .0405 + .0040 * sin(PI * u))));
      }
      colgante(puntos, ancho, .0060, entre(.84, 1.12), 12, afueras);
    }
  } else if (a.cabello === "cola alta") {
    // Cola: mechones que salen del elástico y caen cruzándose un poco; las puntas no terminan parejas.
    const guia = [[0, .097, 1.708, .018, .021], [0, .121, 1.696, .029, .032], [0, .143, 1.666, .032, .031], [-.008, .156, 1.614, .034, .026], [-.004, .155, 1.554, .032, .023], [.012, .148, 1.500, .024, .018], [.018, .142, 1.466, .012, .010]];
    const n = 13, T = fina ? 24 : 10, tramos = guia.length - 1;
    for (let i = 0; i < n; i++) {
      const ini = 2 * PI * i / n + entre(-.12, .12), giro = entre(-.35, .55), hasta = entre(.86, 1.02), puntos: Vector[] = [], afueras: Vector[] = [];
      for (let k = 0; k <= T; k++) {
        const u = min(tramos - 1e-6, k / T * hasta * tramos), j = Math.floor(u), v = u - j, [p0, p1, p2, p3] = [-1, 0, 1, 2].map(q => guia[max(0, min(tramos, j + q))]);
        const en = (z: number) => p1[z] + .5 * v * (p2[z] - p0[z] + v * (2 * p0[z] - 5 * p1[z] + 4 * p2[z] - p3[z] + v * (3 * (p1[z] - p2[z]) + p3[z] - p0[z])));
        const eje = unidad([p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]]), alLado = unidad(cruz(eje, [1, 0, 0])), g = ini + giro * k / T, d = unidad(sumar([cos(g), 0, 0], escalar(alLado, sin(g))));
        afueras.push(d); puntos.push(sumar([en(0), en(1), en(2)], sumar([(en(3) + .0010) * cos(g), 0, 0], escalar(alLado, (en(4) + .0010) * sin(g)))));
      }
      colgante(puntos, entre(.018, .026), .0050, entre(.84, 1.14), 12, afueras);
    }
  }
  if (peinado && a.silueta === "mujer") {
    // Mechones que se escapan del peinado y enmarcan la cara: bajan de la raya por la sien hasta la quijada.
    const piel = esculpir(rasgosDe(a, c.gesto), c.gesto), n = 3;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const k = i / n, suave = azar(), abre = entre(-.003, .005), corto = entre(.72, 1), riza = entre(.002, .006), fase = azar() * 2;
      const guia: Vector[] = [[.036 + .018 * k, -.068 + .012 * k, 1.728 + .006 * suave], [.051 + .008 * k, -.072 + .010 * k, 1.713 + .004 * suave], [.064, -.066 + .010 * k, 1.692], [.077 + abre, -.044 + .014 * k, 1.650], [.074 + abre, -.043 + .012 * k, 1.610], [.066 + abre, -.050 + .012 * k, 1.572], [.063 + abre, -.049 + .010 * suave, 1.540]];
      const tramos = guia.length - 1, total = pasos + 8, puntos: Vector[] = [];
      for (let q = 0; q <= total; q++) {
        const u = min(tramos - 1e-6, q / total * tramos * corto), j = Math.floor(u), t = u - j, [p0, p1, p2, p3] = [-1, 0, 1, 2].map(z => guia[max(0, min(tramos, j + z))]);
        const p = [0, 1, 2].map(z => p1[z] + .5 * t * (p2[z] - p0[z] + t * (2 * p0[z] - 5 * p1[z] + 4 * p2[z] - p3[z] + t * (3 * (p1[z] - p2[z]) + p3[z] - p0[z])))) as Vector;
        p[1] += riza * paso(2, 5, u) * sin(u * 1.9 + fase);
        // Apoyado en la piel o en el pelo, nunca por dentro.
        const falta = entre(.0025, .0035) - piel(...p);
        if (falta > 0) { const r = Math.hypot(p[0], p[1]); p[0] *= 1 + falta * 1.15 / r; p[1] *= 1 + falta * 1.15 / r; }
        const d = unidad(restar(p, [0, 0, 1.635])), m = pelo(d);
        if (m.e > 0) { const fuera = sumar(m.p, escalar(d, -.0060 + (.0072 + .0016 * k) * paso(0, 1.1, u))); if (producto(restar(fuera, p), d) > 0 || u < 1) p.splice(0, 3, ...fuera); }
        puntos.push([s * p[0], p[1], p[2]]);
      }
      // Sin esquinas al pasar del pelo a la sien.
      for (let z = 0; z < 5; z++) for (let q = 1; q < puntos.length - 1; q++) puntos[q] = sumar(escalar(puntos[q], .5), escalar(sumar(puntos[q - 1], puntos[q + 1]), .25));
      colgante(puntos, [.013, .009, .005][i], [.0036, .0026, .0014][i], entre(.94, 1.12), [16, 10, 5][i]);
    }
  }
  if (fina && a.gorro === "ninguno") {
    // Pelitos del nacimiento: cruzan la línea del pelo para que sienes y nuca no se vean recortadas.
    const atras = peinado || a.cabello === "trenzas", polo = unidad(a.cabello === "recogido" || a.cabello === "cola alta" ? NUDO : CORONILLA);
    const suelto = a.cabello === "rizado" || a.cabello === "afro" || a.cabello === "rizos definidos" ? .5 : 1;
    for (let i = 0; i < 1300; i++) {
      // La línea de la sien es larga y sesgada: lleva más pelitos y un poco más levantados.
      const sien = i % 13 > 7, g = sien ? (i % 2 ? 1 : -1) * entre(.55, 1.42) : azar() * 2 * PI, en = (q: number): Vector => [cos(q) * sin(g), cos(q) * -cos(g), sin(q)];
      let alto = 1, bajo = -.9;
      for (let k = 0; k < 9; k++) { const q = (alto + bajo) / 2; if (pelo(en(q)).e > 0) alto = q; else bajo = q; }
      const linea = en(alto), haciaPolo = unidad(restar(polo, escalar(linea, producto(polo, linea)))), lado = cruz(linea, haciaPolo), tuerce = entre(-.45, .45);
      const adentro = entre(.03, .13), afuera = atras ? entre(.003, .016) : entre(.02, .070) * suelto, e0 = pelo(linea).e;
      // El borde manda tanto como el peinado: en la sien el pelo corre casi paralelo a su propia línea.
      const sube = (pelo(unidad(sumar(linea, escalar(haciaPolo, .03)))).e - e0) / .03, cruza = (pelo(unidad(sumar(linea, escalar(lado, .03)))).e - e0) / .03, h = Math.hypot(sube, cruza) || 1;
      const sentido = unidad(sumar(escalar(haciaPolo, .55 + .75 * sube / h), escalar(lado, tuerce + .75 * cruza / h)));
      const desde = atras ? -afuera : adentro, hasta = atras ? adentro : -afuera;
      mechon(t => sumar(linea, escalar(sentido, desde + (hasta - desde) * t)), atras ? entre(.0006, .0011) : entre(.0008, .0015), entre(.0011, .0021) + (sien ? .0009 : 0), 5, 2, atras ? entre(.95, 1.15) : entre(.78, 1.08), .012);
    }
  }
  return m;
}

const hechos = new Map<string, Mechones>();
export function mechonesDe(c: Cabeza, fina: boolean) {
  const clave = claveDeRasgos({ ...c, gesto: { ...c.gesto, mirada: [0, 0] } }) + fina;
  let m = hechos.get(clave);
  if (!m) {
    if (hechos.size > 40) hechos.delete(hechos.keys().next().value!);
    hechos.set(clave, m = tejer(c, fina));
  }
  return m;
}
