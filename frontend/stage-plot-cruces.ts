import { cruz, producto, restar, type Vector } from "./stage-plot-espacio.ts";

const opuesto = (v: Vector): Vector => [-v[0], -v[1], -v[2]];
const largo = (v: Vector) => Math.hypot(...v);

export function centroide(puntos: Vector[]): Vector {
  const c: Vector = [0, 0, 0];
  for (const p of puntos) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
  return [c[0] / puntos.length, c[1] / puntos.length, c[2] / puntos.length];
}

/** Encoge un conjunto convexo hacia su centro una distancia fija, para ignorar roces. */
export function encoger(puntos: Vector[], distancia: number): Vector[] {
  const c = centroide(puntos);
  return puntos.map(p => {
    const d = restar(p, c), l = largo(d);
    if (l <= distancia) return c;
    const f = (l - distancia) / l;
    return [c[0] + d[0] * f, c[1] + d[1] * f, c[2] + d[2] * f];
  });
}

function apoyo(puntos: Vector[], d: Vector): Vector {
  let mejor = puntos[0], maximo = -Infinity;
  for (const p of puntos) {
    const v = producto(p, d);
    if (v > maximo) { maximo = v; mejor = p; }
  }
  return mejor;
}

/** GJK: ¿se cruzan las envolventes convexas de dos nubes de puntos? */
export function seCruzan(a: Vector[], b: Vector[]): boolean {
  if (!a.length || !b.length) return false;
  const minkowski = (d: Vector) => restar(apoyo(a, d), apoyo(b, opuesto(d)));
  let d = restar(centroide(a), centroide(b));
  if (largo(d) < 1e-12) d = [1, 0, 0];
  let simplex: Vector[] = [minkowski(d)];
  d = opuesto(simplex[0]);
  for (let vuelta = 0; vuelta < 96; vuelta++) {
    if (largo(d) < 1e-12) return true;
    const nuevo = minkowski(d);
    if (producto(nuevo, d) <= 0) return false;
    simplex = [nuevo, ...simplex];
    const paso = siguiente(simplex);
    if (paso.contiene) return true;
    simplex = paso.simplex;
    d = paso.direccion;
  }
  return true;
}

interface Paso { simplex: Vector[]; direccion: Vector; contiene?: boolean }

function linea([a, b]: Vector[]): Paso {
  const ab = restar(b, a), ao = opuesto(a);
  if (producto(ab, ao) > 0) {
    const direccion = cruz(cruz(ab, ao), ab);
    return largo(direccion) < 1e-14 ? { simplex: [a, b], direccion, contiene: true } : { simplex: [a, b], direccion };
  }
  return { simplex: [a], direccion: ao };
}

function triangulo([a, b, c]: Vector[]): Paso {
  const ab = restar(b, a), ac = restar(c, a), ao = opuesto(a), abc = cruz(ab, ac);
  if (producto(cruz(abc, ac), ao) > 0) {
    if (producto(ac, ao) > 0) return { simplex: [a, c], direccion: cruz(cruz(ac, ao), ac) };
    return linea([a, b]);
  }
  if (producto(cruz(ab, abc), ao) > 0) return linea([a, b]);
  const lado = producto(abc, ao);
  if (Math.abs(lado) < 1e-14) return { simplex: [a, b, c], direccion: abc, contiene: true };
  return lado > 0 ? { simplex: [a, b, c], direccion: abc } : { simplex: [a, c, b], direccion: opuesto(abc) };
}

function tetraedro([a, b, c, d]: Vector[]): Paso {
  const ab = restar(b, a), ac = restar(c, a), ad = restar(d, a), ao = opuesto(a);
  if (producto(cruz(ab, ac), ao) > 0) return triangulo([a, b, c]);
  if (producto(cruz(ac, ad), ao) > 0) return triangulo([a, c, d]);
  if (producto(cruz(ad, ab), ao) > 0) return triangulo([a, d, b]);
  return { simplex: [a, b, c, d], direccion: [0, 0, 0], contiene: true };
}

function siguiente(simplex: Vector[]): Paso {
  if (simplex.length === 2) return linea(simplex);
  if (simplex.length === 3) return triangulo(simplex);
  return tetraedro(simplex);
}
