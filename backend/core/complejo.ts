// Números complejos mínimos para sumar presiones (Etapa 3).
// Un complejo es { re, im }. Las funciones no modifican sus argumentos.

export interface Complejo {
  re: number;
  im: number;
}

export const CERO: Complejo = Object.freeze({ re: 0, im: 0 });

export const sumar = (a: Complejo, b: Complejo): Complejo => ({ re: a.re + b.re, im: a.im + b.im });

export const multiplicar = (a: Complejo, b: Complejo): Complejo =>
  ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });

export const escalar = (a: Complejo, k: number): Complejo => ({ re: a.re * k, im: a.im * k });

/** e^{jθ} = cos θ + j·sen θ */
export const exponencial = (theta: number): Complejo => ({ re: Math.cos(theta), im: Math.sin(theta) });

/** Desde magnitud y fase (rad). */
export const polarAComplejo = (magnitud: number, fase: number): Complejo =>
  ({ re: magnitud * Math.cos(fase), im: magnitud * Math.sin(fase) });

/** |a|² */
export const magnitudCuadrada = (a: Complejo): number => a.re * a.re + a.im * a.im;

export const magnitud = (a: Complejo): number => Math.hypot(a.re, a.im);

/** Ángulo en (−π, π]. */
export const fase = (a: Complejo): number => Math.atan2(a.im, a.re);
