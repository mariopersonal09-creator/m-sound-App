// Validación de entradas. Las calculadoras rechazan valores no finitos, divisiones por
// cero y valores fuera de dominio con un mensaje claro, en vez de devolver NaN o Infinity.

/** Error de una entrada inválida. `campo` dice qué dato hay que corregir. */
export class ErrorDeEntrada extends Error {
  readonly campo: string;
  constructor(campo: string, mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeEntrada";
    this.campo = campo;
  }
}

export function exigirFinito(valor: number, campo: string): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    throw new ErrorDeEntrada(campo, `${campo}: debe ser un número finito.`);
  }
  return valor;
}

export function exigirPositivo(valor: number, campo: string): number {
  exigirFinito(valor, campo);
  if (valor <= 0) throw new ErrorDeEntrada(campo, `${campo}: debe ser mayor que 0.`);
  return valor;
}

export function exigirNoNegativo(valor: number, campo: string): number {
  exigirFinito(valor, campo);
  if (valor < 0) throw new ErrorDeEntrada(campo, `${campo}: no puede ser negativo.`);
  return valor;
}
