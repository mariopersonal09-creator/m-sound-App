// Huellas e identificadores que también funcionan por http desde otro equipo de la red, donde el
// navegador no ofrece `crypto.subtle` ni `crypto.randomUUID`.

/** El servidor devuelve las claves en otro orden: se ordenan para que el mismo contenido dé el mismo texto. */
export const ordenar = (valor: unknown): unknown => Array.isArray(valor) ? valor.map(ordenar)
  : valor && typeof valor === "object"
    ? Object.fromEntries(Object.entries(valor).sort(([a], [b]) => a < b ? -1 : 1).map(([clave, dato]) => [clave, ordenar(dato)]))
    : valor;

const enHex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

export async function sha256(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  return enHex(crypto.subtle ? new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)) : sha256Propio(bytes));
}

export function uuid(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = b[6] & 15 | 64;
  b[8] = b[8] & 63 | 128;
  return enHex(b).replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

/** Parte fraccionaria de la raíz de cada primo, en 32 bits: así define SHA-256 (FIPS 180-4) sus constantes. */
const primos: number[] = [];
for (let n = 2; primos.length < 64; n++) if (primos.every(p => n % p)) primos.push(n);
const fraccion = (x: number) => (x - Math.floor(x)) * 2 ** 32 | 0;
const K = primos.map(p => fraccion(Math.cbrt(p)));
const INICIO = primos.slice(0, 8).map(p => fraccion(Math.sqrt(p)));
const girar = (x: number, n: number) => x >>> n | x << 32 - n;

/** SHA-256 sin `crypto.subtle`. Aquí reconoce envíos repetidos: no protege contraseñas ni secretos. */
export function sha256Propio(bytes: Uint8Array): Uint8Array {
  const total = Math.ceil((bytes.length + 9) / 64) * 64;
  const datos = new Uint8Array(total);
  datos.set(bytes);
  datos[bytes.length] = 128;
  const vista = new DataView(datos.buffer);
  vista.setUint32(total - 8, Math.floor(bytes.length / 2 ** 29));
  vista.setUint32(total - 4, bytes.length << 3);
  const h = Int32Array.from(INICIO), w = new Int32Array(64);
  for (let bloque = 0; bloque < total; bloque += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) { w[i] = vista.getInt32(bloque + i * 4); continue; }
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + w[i - 7] + (girar(a, 7) ^ girar(a, 18) ^ a >>> 3) + (girar(b, 17) ^ girar(b, 19) ^ b >>> 10);
    }
    let [a, b, c, d, e, f, g, z] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = z + (girar(e, 6) ^ girar(e, 11) ^ girar(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
      const t2 = (girar(a, 2) ^ girar(a, 13) ^ girar(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
      z = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
    }
    [a, b, c, d, e, f, g, z].forEach((x, i) => { h[i] += x; });
  }
  const salida = new DataView(new ArrayBuffer(32));
  h.forEach((x, i) => salida.setInt32(i * 4, x));
  return new Uint8Array(salida.buffer);
}
