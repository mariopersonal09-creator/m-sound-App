// Pantalla LED armada por módulos iguales. El ancho y el alto de la pantalla salen de aquí; el fondo lo pone quien edita.
// Las medidas de inicio son un módulo genérico, no el de un fabricante. No calcula peso, resolución ni consumo.

export interface PantallaLed {
  readonly columnas: number;
  readonly filas: number;
  readonly modulo: { readonly ancho: number; readonly alto: number };
}

export const rangosModulo = { min: 0.1, max: 2 } as const;
export const MAX_POR_LADO = 40;
/** Límite de dibujo: más módulos harían lenta la vista 3D. */
export const MAX_MODULOS = 400;
export const moduloInicial = { ancho: 0.5, alto: 0.5 } as const;

const mm = (valor: number) => Math.round(valor * 1000) / 1000;
export const medidasPantalla = ({ columnas, filas, modulo }: PantallaLed) => ({ ancho: mm(columnas * modulo.ancho), alto: mm(filas * modulo.alto) });

/** Motivo por el que la pantalla no es válida. */
export function errorDePantalla({ columnas, filas, modulo }: PantallaLed): string | undefined {
  const { min, max } = rangosModulo;
  if (![modulo.ancho, modulo.alto].every(m => Number.isFinite(m) && m >= min && m <= max)) return "Cada módulo mide entre 0,10 y 2 m de lado.";
  if (![columnas, filas].every(n => Number.isInteger(n) && n >= 1 && n <= MAX_POR_LADO)) return `Las columnas y las filas van de 1 a ${MAX_POR_LADO}, en números enteros.`;
  if (columnas * filas > MAX_MODULOS) return `La pantalla admite hasta ${MAX_MODULOS} módulos; ${columnas} × ${filas} son ${columnas * filas}.`;
  return undefined;
}

export function aplicarPantalla(e: { ancho: number; alto: number; pantalla?: PantallaLed }) {
  if (e.pantalla) Object.assign(e, medidasPantalla(e.pantalla));
}

/** La pantalla de módulos más parecida a unas medidas libres. */
export function pantallaPara(ancho: number, alto: number, modulo: PantallaLed["modulo"] = moduloInicial): PantallaLed {
  const caben = (total: number, lado: number) => Math.max(1, Math.min(20, Math.round(total / lado + 1e-9)));
  return { columnas: caben(ancho, modulo.ancho), filas: caben(alto, modulo.alto), modulo: { ...modulo } };
}

export function leerPantalla(valor: unknown, campo: string): PantallaLed {
  const dato = valor as { columnas?: unknown; filas?: unknown; modulo?: { ancho?: unknown; alto?: unknown } } | null;
  if (typeof dato !== "object" || dato === null || typeof dato.modulo !== "object" || dato.modulo === null
    || ![dato.columnas, dato.filas, dato.modulo.ancho, dato.modulo.alto].every(n => typeof n === "number"))
    throw new Error(`${campo}: faltan los módulos de la pantalla LED.`);
  const pantalla = { columnas: dato.columnas, filas: dato.filas, modulo: { ancho: dato.modulo.ancho, alto: dato.modulo.alto } } as PantallaLed;
  const error = errorDePantalla(pantalla);
  if (error) throw new Error(`${campo}: ${error}`);
  return pantalla;
}

/** Cómo se arman los módulos de un renglón del inventario: «módulos de 0,50 × 0,50 m · 1 pantalla (8 × 3)». */
export function repartoDeModulos(pantallas: readonly PantallaLed[], idioma: "es" | "en" = "es"): string {
  if (!pantallas.length) return "";
  const es = idioma === "es", n = (v: number) => v.toLocaleString(es ? "es-CO" : "en", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const { ancho, alto } = pantallas[0].modulo, varias = pantallas.length > 1;
  return `${es ? "módulos de" : "modules of"} ${n(ancho)} × ${n(alto)} m · ${pantallas.length} ${es ? (varias ? "pantallas" : "pantalla") : (varias ? "screens" : "screen")} (${pantallas.map(p => `${p.columnas} × ${p.filas}`).join(" + ")})`;
}

/** Parte de la imagen de prueba (12 × 5 cuadros) que muestra un módulo, sin deformarla: [x0, y0, x1, y1] desde arriba a la izquierda. */
export function zonaDeImagen(pantalla: PantallaLed, columna: number, fila: number): [number, number, number, number] {
  const { ancho, alto } = medidasPantalla(pantalla), forma = ancho / alto / 2.4;
  const usoX = Math.min(1, forma), usoY = Math.min(1, 1 / forma), x0 = (1 - usoX) / 2, y0 = (1 - usoY) / 2;
  const { columnas, filas } = pantalla;
  return [x0 + usoX * columna / columnas, y0 + usoY * fila / filas, x0 + usoX * (columna + 1) / columnas, y0 + usoY * (fila + 1) / filas];
}
