// Cliente de la API del backend (backend/). La interfaz sigue funcionando sin servidor: estas
// funciones solo se usan en Mi cuenta y en los botones «… mi cuenta» del Stage Plot.

export interface UsuarioPublico {
  usuario: string;
  creado: string;
  nombreCompleto?: string | null;
  correo?: string | null;
}

export interface MetaDocumento {
  id: string;
  nombre: string;
  creado: string;
  actualizado: string;
  bytes: number;
  revision?: number;
}

export type TipoDocumento = "planos" | "escenarios";

export class ErrorApi extends Error {
  readonly estado: number;
  readonly campo?: string;
  readonly detalles?: string[];
  constructor(estado: number, mensaje: string, campo?: string, detalles?: string[]) {
    super(mensaje);
    this.name = "ErrorApi";
    this.estado = estado;
    this.campo = campo;
    this.detalles = detalles;
  }
}

interface RespuestaError {
  error?: string;
  campo?: string;
  detalles?: string[];
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      credentials: "same-origin", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: cuerpo === undefined ? {} : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, "Mi cuenta requiere conexión al servidor. Puedes seguir trabajando con archivos locales.");
  }
  const texto = await respuesta.text();
  let datos: unknown;
  try {
    datos = texto ? JSON.parse(texto) : undefined;
  } catch {
    datos = undefined;
  }
  if (!respuesta.ok) {
    const e = (datos ?? {}) as RespuestaError;
    const mensaje = e.error ?? (respuesta.status === 404
      ? "Las cuentas no están disponibles en esta copia. Las herramientas funcionan sin ellas: guarda tu trabajo en archivos."
      : `El servidor respondió con el error ${respuesta.status}.`);
    throw new ErrorApi(respuesta.status, mensaje, e.campo, e.detalles);
  }
  return datos as T;
}

/** Usuario con sesión iniciada, o null si no hay sesión. */
export async function yo(): Promise<UsuarioPublico | null> {
  try {
    return (await pedir<{ usuario: UsuarioPublico }>("GET", "/api/auth/yo")).usuario;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) return null;
    throw error;
  }
}

/** Qué ofrece el servidor. El de Node no tiene esta ruta: sin cambio de correo ni recuperación. */
export async function capacidades(): Promise<{ correo?: boolean; recuperacion?: boolean }> {
  try {
    return await pedir<{ correo?: boolean; recuperacion?: boolean }>("GET", "/api/v1/capacidades");
  } catch {
    return {};
  }
}

export const registrar = async (usuario: string, contrasena: string, correo: string, nombreCompleto: string) =>
  (await pedir<{ usuario: UsuarioPublico }>("POST", "/api/auth/registro", { usuario, contrasena, correo, nombreCompleto })).usuario;

/** Pide el enlace. El servidor responde igual exista o no la cuenta. */
export const recuperar = (correo: string) => pedir<void>("POST", "/api/auth/recuperar", { correo });

export const restablecer = (token: string, contrasena: string) =>
  pedir<{ usuario: string }>("POST", "/api/auth/restablecer", { token, contrasena });

export const cambiarCorreo = (correo: string, contrasena: string) =>
  pedir<{ correo: string }>("POST", "/api/auth/correo", { correo, contrasena });

export const entrar = async (usuario: string, contrasena: string) =>
  (await pedir<{ usuario: UsuarioPublico }>("POST", "/api/auth/entrar", { usuario, contrasena })).usuario;

export const salir = () => pedir<void>("POST", "/api/auth/salir", {});

export const listar = async (tipo: TipoDocumento) =>
  (await pedir<{ documentos: MetaDocumento[] }>("GET", `/api/${tipo}`)).documentos;

export const leer = (tipo: TipoDocumento, id: string) =>
  pedir<{ documento: MetaDocumento; contenido: unknown }>("GET", `/api/${tipo}/${encodeURIComponent(id)}`);

/** Con `id` (UUID), repetir el alta de un plano no crea otro. */
export const crear = async (tipo: TipoDocumento, contenido: unknown, nombre?: string, id?: string) =>
  (await pedir<{ documento: MetaDocumento }>("POST", `/api/${tipo}`, { contenido, ...(nombre ? { nombre } : {}), ...(id ? { id } : {}) })).documento;

export const actualizar = async (tipo: TipoDocumento, id: string, cambios: { revision?: number; nombre?: string; contenido?: unknown }) =>
  (await pedir<{ documento: MetaDocumento }>("PUT", `/api/${tipo}/${encodeURIComponent(id)}`, cambios)).documento;

export const borrar = (tipo: TipoDocumento, id: string, revision?: number) =>
  pedir<void>("DELETE", `/api/${tipo}/${encodeURIComponent(id)}` + (revision ? "?revision=" + revision : ""));

export interface ResultadoEscenario {
  tipo: "retardo" | "arreglo";
  escenario: { id: string; nombre: string };
  resultado: unknown;
}

export const calcularAB = (id: string) =>
  pedir<ResultadoEscenario>("GET", `/api/escenarios/${encodeURIComponent(id)}/ab`);

/** Fecha corta en español para las listas. */
export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export const tamano = (bytes: number) =>
  (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} kB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`).replace(".", ",");
