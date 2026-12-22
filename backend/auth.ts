// Contraseñas, sesiones y límite de intentos. Solo usa node:crypto.
//
// - Las contraseñas se guardan con scrypt y una sal aleatoria por usuario; nunca en claro.
// - La sesión es un token aleatorio de 256 bits en una cookie HttpOnly y SameSite=Strict. En
//   disco solo se guarda su SHA-256, así que copiar la carpeta de datos no da sesiones válidas.

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { ErrorHttp } from "./http.ts";

const LONGITUD_CLAVE = 64;
const OPCIONES_SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function derivar(contrasena: string, sal: Buffer): Promise<Buffer> {
  return new Promise((ok, mal) => {
    scrypt(contrasena, sal, LONGITUD_CLAVE, OPCIONES_SCRYPT, (error, clave) => (error ? mal(error) : ok(clave)));
  });
}

export async function protegerContrasena(contrasena: string): Promise<{ hash: string; sal: string }> {
  const sal = randomBytes(16);
  const clave = await derivar(contrasena, sal);
  return { hash: clave.toString("base64"), sal: sal.toString("base64") };
}

export async function verificarContrasena(contrasena: string, hash: string, sal: string): Promise<boolean> {
  const esperada = Buffer.from(hash, "base64");
  const clave = await derivar(contrasena, Buffer.from(sal, "base64"));
  return esperada.length === clave.length && timingSafeEqual(esperada, clave);
}

/** Hash de relleno: se verifica contra él cuando el usuario no existe, para tardar lo mismo. */
let relleno: Promise<{ hash: string; sal: string }> | undefined;
export async function verificarRelleno(contrasena: string): Promise<false> {
  relleno ??= protegerContrasena("relleno-que-nunca-coincide");
  const { hash, sal } = await relleno;
  await verificarContrasena(contrasena, hash, sal);
  return false;
}

export const nuevoToken = (): string => randomBytes(32).toString("base64url");
export const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

export const NOMBRE_COOKIE = "msound_sesion";

export function cookieSesion(token: string, maxEdadMs: number, segura: boolean): string {
  return `${NOMBRE_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(maxEdadMs / 1000)}${segura ? "; Secure" : ""}`;
}

export function cookieBorrada(segura: boolean): string {
  return `${NOMBRE_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${segura ? "; Secure" : ""}`;
}

/** Nombre de usuario: 3 a 32 caracteres, minúsculas, números, punto, guion o guion bajo. */
export function validarNombreUsuario(valor: unknown): string {
  if (typeof valor !== "string") throw new ErrorHttp(400, "Escribe un nombre de usuario.", { campo: "usuario" });
  const nombre = valor.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(nombre)) {
    throw new ErrorHttp(400,
      "El usuario debe tener de 3 a 32 caracteres: letras sin tilde, números, punto, guion o guion bajo, y empezar por letra o número.",
      { campo: "usuario" });
  }
  return nombre;
}

/** Para contraseñas nuevas. Al entrar no se usa: las cuentas anteriores pueden tener una más corta. */
export function validarContrasena(valor: unknown): string {
  if (typeof valor !== "string" || valor.length < 1) {
    throw new ErrorHttp(400, "Escribe una contraseña.", { campo: "contrasena" });
  }
  if ([...valor].length < 8) throw new ErrorHttp(400, "La contraseña debe tener al menos 8 caracteres.", { campo: "contrasena" });
  if (valor.length > 200) throw new ErrorHttp(400, "La contraseña no puede pasar de 200 caracteres.", { campo: "contrasena" });
  return valor;
}

/** Bloquea una clave (usuario + IP) tras varios intentos fallidos seguidos. */
export class LimitadorIntentos {
  #registros = new Map<string, { fallos: number; bloqueadoHasta: number; ultimo: number }>();
  #maxFallos: number;
  #bloqueoMs: number;

  constructor(maxFallos = 7, bloqueoMs = 15 * 60 * 1000) {
    this.#maxFallos = maxFallos;
    this.#bloqueoMs = bloqueoMs;
  }

  /** Milisegundos que faltan de bloqueo, o 0 si puede intentar. */
  espera(clave: string, ahora = Date.now()): number {
    const r = this.#registros.get(clave);
    return r && r.bloqueadoHasta > ahora ? r.bloqueadoHasta - ahora : 0;
  }

  fallo(clave: string, ahora = Date.now()): void {
    const r = this.#registros.get(clave);
    const fallos = r && ahora - r.ultimo < this.#bloqueoMs ? r.fallos + 1 : 1;
    this.#registros.set(clave, {
      fallos: fallos >= this.#maxFallos ? 0 : fallos,
      bloqueadoHasta: fallos >= this.#maxFallos ? ahora + this.#bloqueoMs : 0,
      ultimo: ahora,
    });
    if (this.#registros.size > 10_000) this.#purgar(ahora);
  }

  exito(clave: string): void {
    this.#registros.delete(clave);
  }

  #purgar(ahora: number): void {
    for (const [clave, r] of this.#registros) {
      if (r.bloqueadoHasta <= ahora && ahora - r.ultimo > this.#bloqueoMs) this.#registros.delete(clave);
    }
  }
}
