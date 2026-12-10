// Formato de intercambio entre el backend y el frontend. JSON no sabe guardar NaN, ±Infinity,
// arreglos tipados (Float64Array…), Map ni Set, y el núcleo los usa; este códec los envuelve en
// objetos marcados con "$tipo" y los recupera al otro lado. No contiene lógica de la app.

const TIPADOS = {
  Float64Array, Float32Array, Int32Array, Int16Array, Uint8Array, Uint16Array, Uint32Array, Int8Array,
} as const;
type NombreTipado = keyof typeof TIPADOS;

function aBase64(bytes: Uint8Array): string {
  let texto = "";
  for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(texto);
}

function deBase64(base64: string): Uint8Array {
  const texto = atob(base64);
  const bytes = new Uint8Array(texto.length);
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

function reemplazar(this: unknown, _clave: string, valor: unknown): unknown {
  if (typeof valor === "number" && !Number.isFinite(valor)) return { $tipo: "numero", valor: String(valor) };
  if (ArrayBuffer.isView(valor) && !(valor instanceof DataView)) {
    const nombre = valor.constructor.name as NombreTipado;
    if (!(nombre in TIPADOS)) throw new TypeError(`No se puede enviar un ${nombre}.`);
    const bytes = new Uint8Array(valor.buffer, valor.byteOffset, valor.byteLength);
    return { $tipo: nombre, datos: aBase64(bytes) };
  }
  if (valor instanceof Map) return { $tipo: "Map", entradas: [...valor.entries()] };
  if (valor instanceof Set) return { $tipo: "Set", valores: [...valor.values()] };
  if (typeof valor === "function") throw new TypeError("No se puede enviar una función entre el backend y el frontend.");
  return valor;
}

function revivir(_clave: string, valor: unknown): unknown {
  if (typeof valor !== "object" || valor === null || !("$tipo" in valor)) return valor;
  const v = valor as { $tipo: string; valor?: string; datos?: string; entradas?: [unknown, unknown][]; valores?: unknown[] };
  if (v.$tipo === "numero") return Number(v.valor);
  if (v.$tipo === "Map") return new Map(v.entradas);
  if (v.$tipo === "Set") return new Set(v.valores);
  if (v.$tipo in TIPADOS && typeof v.datos === "string") {
    const bytes = deBase64(v.datos);
    const Tipo = TIPADOS[v.$tipo as NombreTipado];
    return new Tipo(bytes.buffer as ArrayBuffer, 0, bytes.byteLength / Tipo.BYTES_PER_ELEMENT);
  }
  return valor;
}

export const codificar = (valor: unknown): string => JSON.stringify(valor, reemplazar);
export const decodificar = (texto: string): unknown => JSON.parse(texto, revivir);
