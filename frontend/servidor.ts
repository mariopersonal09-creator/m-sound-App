// Conexión del frontend con los servicios del backend. El frontend no calcula: envía los datos
// que escribió la persona y dibuja lo que responde el backend.
//
//   const r = await servicio.calculadoras.onda({ frecuencia: 1000, velocidad: 343 });
//
// Los tipos salen del contrato generado (.contrato/, `npm run contrato`): solo tipos, nunca código.

import type { Servicios } from "../.contrato/backend/servicios/registro";
import { codificar, decodificar } from "../compartido/codec.ts";

type Remoto<T> = {
  [G in keyof T]: {
    [N in keyof T[G]]: T[G][N] extends (...args: infer A) => infer R ? (...args: A) => Promise<Awaited<R>> : never
  }
};

/** Resultado de un servicio, para tipar variables en la interfaz. */
export type ResultadoDe<G extends keyof Servicios, N extends keyof Servicios[G]> =
  Servicios[G][N] extends (...args: never[]) => infer R ? Awaited<R> : never;

/** Error que devuelve el backend. `campo` dice qué dato corregir (si el error es de entrada). */
export class ErrorServicio extends Error {
  readonly estado: number;
  readonly campo?: string;
  readonly detalles?: string[];
  constructor(estado: number, mensaje: string, campo?: string, detalles?: string[]) {
    super(mensaje);
    this.name = "ErrorServicio";
    this.estado = estado;
    this.campo = campo;
    this.detalles = detalles;
  }
  /** true si es un dato de la persona por corregir (no un fallo del programa). */
  get esDeEntrada(): boolean {
    return this.estado === 400 || this.estado === 422;
  }
}

async function llamar(grupo: string, nombre: string, args: unknown[]): Promise<unknown> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/servicios/${grupo}/${nombre}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: codificar({ args }),
    });
  } catch {
    throw new ErrorServicio(0, "No hay conexión con el backend. Abre la app con «npm start».");
  }
  const texto = await respuesta.text();
  if (!respuesta.ok) {
    let e: { error?: string; campo?: string; detalles?: string[] } = {};
    try { e = JSON.parse(texto); } catch { /* respuesta sin JSON */ }
    throw new ErrorServicio(respuesta.status, e.error ?? `El backend respondió con el error ${respuesta.status}.`, e.campo, e.detalles);
  }
  return decodificar(texto);
}

export const servicio = new Proxy({}, {
  get: (_objetivo, grupo) => new Proxy({}, {
    get: (_o, nombre) => (...args: unknown[]) => llamar(String(grupo), String(nombre), args),
  }),
}) as Remoto<Servicios>;

/**
 * Evita que una respuesta vieja pise a una nueva cuando la persona escribe rápido: cada clave
 * (por ejemplo, el id del contenedor) solo acepta la última petición.
 */
export function ultimaPeticion() {
  const turnos = new Map<string, number>();
  return async <T>(clave: string, tarea: () => Promise<T>): Promise<{ vigente: boolean; valor?: T; error?: unknown }> => {
    const turno = (turnos.get(clave) ?? 0) + 1;
    turnos.set(clave, turno);
    try {
      const valor = await tarea();
      return { vigente: turnos.get(clave) === turno, valor };
    } catch (error) {
      return { vigente: turnos.get(clave) === turno, error };
    }
  };
}

/** Mensaje para mostrar a la persona a partir de un error de servicio. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorServicio) return error.esDeEntrada || error.estado === 0 ? error.message : `Error del backend: ${error.message}`;
  return `Error inesperado: ${error instanceof Error ? error.message : String(error)}`;
}
