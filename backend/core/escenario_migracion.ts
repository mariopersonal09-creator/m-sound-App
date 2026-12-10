// Migración de escenarios entre versiones. Etapa 5A. Ver docs/escenarios.md.
//
// Regla: cada paso convierte la versión n en la n + 1 y es una función PURA (no toca la entrada,
// el archivo ni la interfaz). Para ir de 1 a 3 se aplica 1→2 y después 2→3: cada paso se
// escribe y se prueba una sola vez. Si un dato nuevo es obligatorio y no se puede deducir, el
// paso lo declara en `procedencia.supuestos`; no lo inventa.
//
// Cuándo sube la versión: si se renombra, mueve o elimina un campo, si cambia su unidad o su
// significado, o si un campo opcional pasa a ser obligatorio. Añadir un campo OPCIONAL no la sube.
// Un cambio en las reglas del cálculo cambia `modeloCalculo`, no la versión.
//
// En la versión 1 la tabla está vacía: todavía no hay nada que migrar.

/** Paso de migración: recibe los datos de la versión `desde` y devuelve los de `desde + 1`. */
export type PasoMigracion = (datos: Readonly<Record<string, unknown>>) => Record<string, unknown>;

/** pasos[n] convierte la versión n en la n + 1. */
export const PASOS_MIGRACION: Readonly<Record<number, PasoMigracion>> = Object.freeze({});

/** Aplica la cadena de pasos de `desde` a `hasta`. Lanza si falta algún paso. No modifica `datos`. */
export function migrarEscenario(
  datos: Readonly<Record<string, unknown>>, desde: number, hasta: number,
  pasos: Readonly<Record<number, PasoMigracion>> = PASOS_MIGRACION,
): Record<string, unknown> {
  if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde > hasta) {
    throw new Error(`versiones no válidas (${desde} → ${hasta}).`);
  }
  let actual: Record<string, unknown> = structuredClone(datos) as Record<string, unknown>;
  for (let n = desde; n < hasta; n++) {
    const paso = pasos[n];
    if (!paso) throw new Error(`no hay un paso de migración de la versión ${n} a la ${n + 1}.`);
    actual = paso(actual);
    actual.version = n + 1;
  }
  return actual;
}
