// Almacén en archivos JSON, sin base de datos ni dependencias. Pensado para una app local o un
// servidor pequeño: cada escritura es atómica (archivo temporal + renombrar) y las escrituras
// pasan por una cola, así que dos peticiones a la vez no se pisan.
//
// datos/
//   usuarios.json                       [{ id, usuario, hash, sal, creado }]
//   sesiones.json                       { sha256(token): { usuarioId, expira } }
//   documentos/<usuarioId>/<tipo>/
//     indice.json                       [{ id, nombre, creado, actualizado, bytes }]
//     <id>.json                         contenido del plano o escenario

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { ErrorHttp } from "./http.ts";

export interface Usuario {
  id: string;
  usuario: string;
  nombreCompleto?: string;
  correo?: string;
  hash: string;
  sal: string;
  creado: string;
}

export interface Sesion {
  usuarioId: string;
  /** Milisegundos desde 1970. */
  expira: number;
}

export type TipoDocumento = "planos" | "escenarios";

export interface MetaDocumento {
  id: string;
  nombre: string;
  creado: string;
  actualizado: string;
  bytes: number;
}

const ID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const esIdValido = (id: string): boolean => ID_VALIDO.test(id);

async function leerJsonArchivo<T>(ruta: string, porDefecto: T): Promise<T> {
  try {
    return JSON.parse(await readFile(ruta, "utf8")) as T;
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return porDefecto;
    throw error;
  }
}

async function escribirAtomico(ruta: string, contenido: string): Promise<void> {
  await mkdir(dirname(ruta), { recursive: true });
  const temporal = `${ruta}.${randomUUID()}.tmp`;
  await writeFile(temporal, contenido, "utf8");
  try {
    await rename(temporal, ruta);
  } catch (error) {
    await rm(temporal, { force: true });
    throw error;
  }
}

export class Almacen {
  #dir: string;
  #cola: Promise<unknown> = Promise.resolve();

  constructor(carpetaDatos: string) {
    this.#dir = carpetaDatos;
  }

  /** Ejecuta las tareas de escritura de una en una. */
  #enCola<T>(tarea: () => Promise<T>): Promise<T> {
    const resultado = this.#cola.then(tarea);
    this.#cola = resultado.catch(() => undefined);
    return resultado;
  }

  get #rutaUsuarios() { return join(this.#dir, "usuarios.json"); }
  get #rutaSesiones() { return join(this.#dir, "sesiones.json"); }

  #carpetaDocumentos(usuarioId: string, tipo: TipoDocumento): string {
    if (!esIdValido(usuarioId)) throw new Error("Identificador de usuario inválido.");
    return join(this.#dir, "documentos", usuarioId, tipo);
  }

  // ── Usuarios ────────────────────────────────────────────────────────────────

  #usuarios(): Promise<Usuario[]> {
    return leerJsonArchivo<Usuario[]>(this.#rutaUsuarios, []);
  }

  async buscarUsuario(nombre: string): Promise<Usuario | undefined> {
    return (await this.#usuarios()).find(u => u.usuario === nombre);
  }

  async usuarioPorId(id: string): Promise<Usuario | undefined> {
    return (await this.#usuarios()).find(u => u.id === id);
  }

  crearUsuario(datos: Omit<Usuario, "id" | "creado">): Promise<Usuario> {
    return this.#enCola(async () => {
      const usuarios = await this.#usuarios();
      if (usuarios.some(u => u.usuario === datos.usuario)) {
        throw new ErrorHttp(409, "Ese nombre de usuario ya existe.", { campo: "usuario" });
      }
      const usuario: Usuario = { id: randomUUID(), creado: new Date().toISOString(), ...datos };
      await escribirAtomico(this.#rutaUsuarios, JSON.stringify([...usuarios, usuario], null, 2));
      return usuario;
    });
  }

  // ── Sesiones ────────────────────────────────────────────────────────────────

  #sesiones(): Promise<Record<string, Sesion>> {
    return leerJsonArchivo<Record<string, Sesion>>(this.#rutaSesiones, {});
  }

  guardarSesion(hashToken: string, sesion: Sesion): Promise<void> {
    return this.#enCola(async () => {
      const ahora = Date.now();
      const vigentes = Object.fromEntries(Object.entries(await this.#sesiones()).filter(([, s]) => s.expira > ahora));
      vigentes[hashToken] = sesion;
      await escribirAtomico(this.#rutaSesiones, JSON.stringify(vigentes));
    });
  }

  async leerSesion(hashToken: string): Promise<Sesion | undefined> {
    const sesion = (await this.#sesiones())[hashToken];
    return sesion && sesion.expira > Date.now() ? sesion : undefined;
  }

  borrarSesion(hashToken: string): Promise<void> {
    return this.#enCola(async () => {
      const sesiones = await this.#sesiones();
      if (!(hashToken in sesiones)) return;
      delete sesiones[hashToken];
      await escribirAtomico(this.#rutaSesiones, JSON.stringify(sesiones));
    });
  }

  // ── Documentos (planos y escenarios) ────────────────────────────────────────

  #indice(usuarioId: string, tipo: TipoDocumento): Promise<MetaDocumento[]> {
    return leerJsonArchivo<MetaDocumento[]>(join(this.#carpetaDocumentos(usuarioId, tipo), "indice.json"), []);
  }

  async listar(usuarioId: string, tipo: TipoDocumento): Promise<MetaDocumento[]> {
    return (await this.#indice(usuarioId, tipo)).sort((a, b) => b.actualizado.localeCompare(a.actualizado));
  }

  async leer(usuarioId: string, tipo: TipoDocumento, id: string): Promise<{ documento: MetaDocumento; contenido: unknown } | undefined> {
    if (!esIdValido(id)) return undefined;
    const documento = (await this.#indice(usuarioId, tipo)).find(d => d.id === id);
    if (!documento) return undefined;
    const contenido = await leerJsonArchivo<unknown>(join(this.#carpetaDocumentos(usuarioId, tipo), `${id}.json`), undefined);
    return contenido === undefined ? undefined : { documento, contenido };
  }

  /**
   * Con `id`, repetir un alta ya guardada devuelve el mismo documento en vez de crear otro.
   * Cada usuario tiene su carpeta: el mismo ID en otra cuenta ni se consulta ni se toca.
   */
  crear(
    usuarioId: string, tipo: TipoDocumento, nombre: string, contenido: unknown, maximo: number, id: string = randomUUID(),
  ): Promise<{ documento: MetaDocumento; nuevo: boolean }> {
    return this.#enCola(async () => {
      const carpeta = this.#carpetaDocumentos(usuarioId, tipo);
      const indice = await this.#indice(usuarioId, tipo);
      const texto = JSON.stringify(contenido);
      const previo = indice.find(d => d.id === id);
      if (previo) {
        const guardado = await leerJsonArchivo<unknown>(join(carpeta, `${id}.json`), undefined);
        if (previo.nombre === nombre && isDeepStrictEqual(guardado, JSON.parse(texto))) return { documento: previo, nuevo: false };
        throw new ErrorHttp(409, "Ese plano ya existe con otro contenido. Descarga una copia local antes de volver a abrirlo.");
      }
      if (indice.length >= maximo) {
        throw new ErrorHttp(409, `Tienes el máximo de ${maximo} ${tipo}. Borra alguno para guardar otro.`);
      }
      const ahora = new Date().toISOString();
      const documento: MetaDocumento = { id, nombre, creado: ahora, actualizado: ahora, bytes: Buffer.byteLength(texto) };
      await escribirAtomico(join(carpeta, `${documento.id}.json`), texto);
      await escribirAtomico(join(carpeta, "indice.json"), JSON.stringify([...indice, documento], null, 2));
      return { documento, nuevo: true };
    });
  }

  actualizar(
    usuarioId: string, tipo: TipoDocumento, id: string, cambios: { nombre?: string; contenido?: unknown },
  ): Promise<MetaDocumento | undefined> {
    return this.#enCola(async () => {
      if (!esIdValido(id)) return undefined;
      const carpeta = this.#carpetaDocumentos(usuarioId, tipo);
      const indice = await this.#indice(usuarioId, tipo);
      const i = indice.findIndex(d => d.id === id);
      if (i < 0) return undefined;
      const documento = { ...indice[i], actualizado: new Date().toISOString() };
      if (cambios.nombre !== undefined) documento.nombre = cambios.nombre;
      if (cambios.contenido !== undefined) {
        const texto = JSON.stringify(cambios.contenido);
        documento.bytes = Buffer.byteLength(texto);
        await escribirAtomico(join(carpeta, `${id}.json`), texto);
      }
      indice[i] = documento;
      await escribirAtomico(join(carpeta, "indice.json"), JSON.stringify(indice, null, 2));
      return documento;
    });
  }

  borrar(usuarioId: string, tipo: TipoDocumento, id: string): Promise<boolean> {
    return this.#enCola(async () => {
      if (!esIdValido(id)) return false;
      const carpeta = this.#carpetaDocumentos(usuarioId, tipo);
      const indice = await this.#indice(usuarioId, tipo);
      const resto = indice.filter(d => d.id !== id);
      if (resto.length === indice.length) return false;
      await escribirAtomico(join(carpeta, "indice.json"), JSON.stringify(resto, null, 2));
      await rm(join(carpeta, `${id}.json`), { force: true });
      return true;
    });
  }
}
