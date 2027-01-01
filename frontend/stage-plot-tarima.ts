/**
 * Contorno de la tarima principal: su forma y las piezas que salen hacia el público. Planta, 3D, elevaciones y apoyos
 * usan estos mismos polígonos. Todos son convexos y van en sentido antihorario en los ejes del plano.
 */
export type FormaTarima = "rectangular" | "redondeada" | "ovalada" | "rombo" | "octagonal";
export const formasTarima: readonly FormaTarima[] = ["rectangular", "redondeada", "ovalada", "rombo", "octagonal"];
export type FormaPasarela = "recta" | "trapecio" | "punta" | "redondeada" | "redonda";
export const formasPasarela: readonly FormaPasarela[] = ["recta", "trapecio", "punta", "redondeada", "redonda"];

/** Pieza a la altura de la tarima que sale hacia el público. */
export interface Pasarela {
  forma: FormaPasarela;
  /** Centro a lo ancho, en los ejes del plano. */
  x: number;
  ancho: number;
  largo: number;
  /** Metros entre el frente de la tarima y el comienzo de la pieza. Sin este campo nace en el frente. */
  desde?: number;
}
export const MAX_PASARELAS = 8, MIN_PASARELA = 0.5, MAX_PASARELA = 50;

export type Punto2 = readonly [number, number];
export interface Lado { a: Punto2; b: Punto2; /** Normal hacia afuera. */ n: Punto2; /** Mira al público de frente. */ frente: boolean }
type Rect = { x0: number; x1: number; y0: number; y1: number };
export interface Tarima {
  ancho: number; fondo: number; forma?: Exclude<FormaTarima, "rectangular">; pasarelas?: Pasarela[];
  /** Cuerpo ya recortado por el área de impresión. Solo lo pone `recortarPlano`; no se guarda. */
  contornoTarima?: Punto2[];
}

const ARCO = 64;
const arco = (cx: number, cy: number, rx: number, ry: number, desde: number, hasta: number, pasos: number): Punto2[] =>
  Array.from({ length: pasos + 1 }, (_, i) => {
    const t = (desde + (hasta - desde) * i / pasos) * Math.PI / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] as const;
  });
const elipse = (cx: number, cy: number, rx: number, ry: number) => arco(cx, cy, rx, ry, 0, 360, ARCO).slice(0, -1);

/** Sin forma ni pasarelas, la tarima es el rectángulo de siempre. */
export const tarimaSimple = (t: Tarima) => !t.forma && !t.pasarelas?.length && !t.contornoTarima;

/** Cuerpo de la tarima, inscrito en su ancho y su fondo. */
export function cuerpoTarima({ ancho: a, fondo: f, forma, contornoTarima }: Tarima): Punto2[] {
  if (contornoTarima) return contornoTarima;
  if (forma === "ovalada") return elipse(a / 2, f / 2, a / 2, f / 2);
  if (forma === "rombo") return [[a / 2, 0], [a, f / 2], [a / 2, f], [0, f / 2]];
  const lado = Math.min(a, f);
  if (forma === "octagonal") {
    const c = lado * (1 - Math.SQRT1_2);
    return [[c, 0], [a - c, 0], [a, c], [a, f - c], [a - c, f], [c, f], [0, f - c], [0, c]];
  }
  if (forma === "redondeada") {
    const r = lado / 4, pasos = ARCO / 4;
    return [...arco(a - r, r, r, r, -90, 0, pasos), ...arco(a - r, f - r, r, r, 0, 90, pasos), ...arco(r, f - r, r, r, 90, 180, pasos), ...arco(r, r, r, r, 180, 270, pasos)];
  }
  return [[0, 0], [a, 0], [a, f], [0, f]];
}

function poligonoPasarela(t: Tarima, { forma, x, ancho, largo, desde = 0 }: Pasarela): Punto2[][] {
  const m = ancho / 2, y = 0 - desde, fin = y - largo;
  if (forma === "redonda") return [elipse(x, y - largo / 2, m, largo / 2)];
  const punta: Punto2[] = forma === "recta" ? [[x - m, y], [x - m, fin], [x + m, fin], [x + m, y]]
    : forma === "trapecio" ? [[x - m, y], [x - m * 0.5, fin], [x + m * 0.5, fin], [x + m, y]]
    : forma === "punta" ? [[x - m, y], [x, fin], [x + m, y]]
    : arco(x, y, m, largo, 180, 360, ARCO / 2);
  // Lo que nace en el frente entra hasta la mitad de la tarima: así empalma también con una ovalada o un rombo.
  const x0 = Math.max(0, x - m), x1 = Math.min(t.ancho, x + m), adentro = t.fondo / 2;
  return desde > 0 || x1 - x0 < 1e-6 ? [punta] : [punta, [[x0, -1e-4], [x1, -1e-4], [x1, adentro], [x0, adentro]]];
}

/** El cuerpo y cada pieza. Se pisan donde empalman. */
export const poligonosTarima = (t: Tarima): Punto2[][] => [cuerpoTarima(t), ...(t.pasarelas ?? []).flatMap(p => poligonoPasarela(t, p))];

/** Rectángulo que contiene cada pieza del frente, sin lo que entra en la tarima. */
export const rectangulosPasarelas = ({ pasarelas }: Pick<Tarima, "pasarelas">): Rect[] => (pasarelas ?? []).map(({ x, ancho, largo, desde = 0 }) =>
  ({ x0: x - ancho / 2, x1: x + ancho / 2, y0: 0 - desde - largo, y1: 0 - desde }));

/** Hasta dónde llega hacia el público lo que hay entre dos X. 0 si solo está el frente de la tarima. */
export const avanceEn = (t: Pick<Tarima, "pasarelas">, x0: number, x1: number) =>
  Math.min(0, ...rectangulosPasarelas(t).filter(r => r.x1 > x0 && r.x0 < x1).map(r => r.y0));

/** Lo que avanza la tarima delante de su centro: ahí va el rótulo FRENTE, para no quedar sobre una pasarela. */
export const avanceDelCentro = (t: Pick<Tarima, "ancho" | "pasarelas">) => avanceEn(t, t.ancho / 2 - 1.5, t.ancho / 2 + 1.5);

/** Distancia con signo de un punto al borde de un polígono convexo: positiva por dentro. */
const hondura = (poligono: readonly Punto2[], x: number, y: number) => {
  let menor = Infinity;
  for (let i = 0; i < poligono.length; i++) {
    const a = poligono[i], b = poligono[(i + 1) % poligono.length], largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (largo > 1e-9) menor = Math.min(menor, ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / largo);
  }
  return menor;
};

/** Un punto del borde cuenta como parte de la tarima. */
export function enTarima(t: Tarima, x: number, y: number): boolean {
  const dentro = x >= 0 && x <= t.ancho && y >= 0 && y <= t.fondo;
  if (tarimaSimple(t)) return dentro;
  if (dentro && !t.forma && !t.contornoTarima) return true;
  if (y > t.fondo) return false;
  return poligonosTarima(t).some(p => hondura(p, x, y) >= -1e-6);
}

/** Borde exterior del conjunto: cada lado, sin los tramos que quedan dentro de otra pieza. */
export function bordeTarima(t: Tarima): Lado[] {
  const poligonos = poligonosTarima(t), lados: Lado[] = [];
  poligonos.forEach((p, k) => p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], largo = Math.hypot(dx, dy);
    if (largo < 1e-9) return;
    const cortes = [0, 1];
    poligonos.forEach((q, j) => {
      if (j !== k) q.forEach((c, m) => {
        const d = q[(m + 1) % q.length], ex = d[0] - c[0], ey = d[1] - c[1], det = dx * ey - dy * ex;
        // Dos lados paralelos se cortan en los extremos del otro.
        if (Math.abs(det) < 1e-12) { for (const e of [c, d]) cortes.push(((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (largo * largo)); return; }
        const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / det, v = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / det;
        if (v >= -1e-9 && v <= 1 + 1e-9) cortes.push(u);
      });
    });
    const orden = [...new Set(cortes.filter(u => u >= 0 && u <= 1))].sort((u, v) => u - v), n: Punto2 = [dy / largo, 0 - dx / largo];
    let inicio: number | undefined;
    const cerrar = (fin: number) => {
      if (inicio === undefined) return;
      if ((fin - inicio) * largo > 2e-4) lados.push({ a: [a[0] + inicio * dx, a[1] + inicio * dy], b: [a[0] + fin * dx, a[1] + fin * dy], n, frente: n[1] < -0.35 });
      inicio = undefined;
    };
    for (let s = 1; s < orden.length; s++) {
      if ((orden[s] - orden[s - 1]) * largo < 1e-7) continue;
      const u = (orden[s] + orden[s - 1]) / 2, x = a[0] + u * dx, y = a[1] + u * dy;
      // Si dos piezas comparten borde, lo dibuja la primera; un punto apenas afuera decide si es interior.
      const tapado = poligonos.some((q, j) => j !== k && (hondura(q, x + n[0] * 1e-3, y + n[1] * 1e-3) > 0 || (j < k && hondura(q, x, y) > -1e-6)));
      if (tapado) cerrar(orden[s - 1]); else inicio ??= orden[s - 1];
    }
    cerrar(1);
  }));
  return lados;
}

/** Metros que un punto entra en la tarima (positivo) o sale de ella (negativo). */
export function honduraEnTarima(t: Tarima, borde: readonly Lado[], x: number, y: number): number {
  let cerca = Infinity;
  for (const { a, b } of borde) {
    const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    cerca = Math.min(cerca, Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy));
  }
  return enTarima(t, x, y) ? cerca : -cerca;
}

/** Parte de un segmento que queda dentro de un polígono convexo, entre 0 y 1. */
export function tramoDentro(poligono: readonly Punto2[], inicio: readonly number[], delta: readonly number[]): [number, number] | undefined {
  let desde = 0, hasta = 1;
  for (let i = 0; i < poligono.length; i++) {
    const a = poligono[i], b = poligono[(i + 1) % poligono.length], nx = b[1] - a[1], ny = a[0] - b[0];
    const lejos = (inicio[0] - a[0]) * nx + (inicio[1] - a[1]) * ny, avance = delta[0] * nx + delta[1] * ny;
    if (Math.abs(avance) < 1e-12) { if (lejos > 0) return undefined; continue; }
    if (avance > 0) hasta = Math.min(hasta, -lejos / avance); else desde = Math.max(desde, -lejos / avance);
  }
  return desde < hasta ? [desde, hasta] : undefined;
}

/** Cuerpo de la tarima recortado a un rectángulo y contado desde su esquina. Devuelve una lista vacía si no se tocan. */
export function recortarCuerpo(t: Tarima, area: { x: number; y: number; ancho: number; fondo: number }): Punto2[] {
  let p = cuerpoTarima(t);
  for (const [eje, limite, signo] of [[0, area.x, 1], [0, area.x + area.ancho, -1], [1, area.y, 1], [1, area.y + area.fondo, -1]] as const) {
    p = p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length], da = (a[eje] - limite) * signo, db = (b[eje] - limite) * signo;
      const corte: Punto2[] = da > 0 !== db > 0 && da !== db ? [[a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]] : [];
      return da >= 0 ? [a, ...corte] : corte;
    });
  }
  return p.map(([x, y]) => [x - area.x, y - area.y] as const);
}

/** Atajos de la interfaz. Cada uno agrega una o dos piezas centradas, a escala de la tarima. */
export const atajosPasarela = ["avance", "angosto", "redondeado", "punta", "pasarela", "pasarelaRedonda", "plataforma"] as const;
export type AtajoPasarela = typeof atajosPasarela[number];
export const nombresAtajo: Record<AtajoPasarela, string> = {
  avance: "Avance recto", angosto: "Avance en trapecio", redondeado: "Frente redondeado", punta: "Frente en punta",
  pasarela: "Pasarela", pasarelaRedonda: "Pasarela con remate redondo", plataforma: "Plataforma redonda",
};
export const nombresFormaTarima: Record<FormaTarima, string> = {
  rectangular: "Rectangular", redondeada: "Esquinas redondeadas", ovalada: "Ovalada", rombo: "Rombo", octagonal: "Octagonal",
};
export const nombresPieza: Record<FormaPasarela, string> = { recta: "Recta", trapecio: "Trapecio", punta: "En punta", redondeada: "Medio óvalo", redonda: "Redonda" };

export function piezasDeAtajo(atajo: AtajoPasarela, t: Pick<Tarima, "ancho">): Pasarela[] {
  const x = t.ancho / 2, medida = (parte: number, maximo: number) => Math.max(1, Math.min(maximo, Math.round(t.ancho * parte * 4) / 4));
  const ancho = medida(0.5, 10), angosta = medida(0.2, 2);
  switch (atajo) {
    case "avance": return [{ forma: "recta", x, ancho, largo: 2 }];
    case "angosto": return [{ forma: "trapecio", x, ancho, largo: 2 }];
    case "redondeado": return [{ forma: "redondeada", x, ancho: medida(1, MAX_PASARELA), largo: 2 }];
    case "punta": return [{ forma: "punta", x, ancho, largo: 3 }];
    case "pasarela": return [{ forma: "recta", x, ancho: angosta, largo: 6 }];
    case "pasarelaRedonda": return [{ forma: "recta", x, ancho: angosta, largo: 6 }, { forma: "redonda", x, ancho: angosta * 2, largo: angosta * 2, desde: 5.5 }];
    case "plataforma": return [{ forma: "redonda", x, ancho: 4, largo: 4, desde: 10 }];
  }
}
