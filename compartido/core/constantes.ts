// Constantes físicas y valores por defecto (ver docs/convenciones.md).

/** Velocidad del sonido por defecto, en m/s. */
export const VELOCIDAD_SONIDO_DEFECTO = 343;

/** Presión eficaz de referencia para dB SPL, en Pa (20 µPa). */
export const PRESION_REFERENCIA = 20e-6;

/** Dos llegadas a menos de esto, en s, se consideran simultáneas (residuo de redondeo). */
export const TOLERANCIA_EMPATE = 1e-12;
