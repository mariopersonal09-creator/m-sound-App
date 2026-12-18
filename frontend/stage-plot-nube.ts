// Botones «Guardar en mi cuenta» y «Abrir de mi cuenta» del Stage Plot. Usan el backend; si la
// app se abrió sin él, avisan y el resto del editor sigue funcionando igual.

import * as api from "./api.ts";

export interface OpcionesNube {
  /** El plano actual, tal como se descarga con «Guardar plano». */
  contenido: () => unknown;
  nombre: () => string;
  /** Reemplaza el plano por el texto JSON dado. Devuelve false si la persona canceló. */
  abrir: (texto: string, mensaje: string) => boolean;
  avisar: (mensaje: string, error?: boolean) => void;
}



/** Clave del vínculo entre el borrador de este navegador y un plano de la cuenta. */
export const CLAVE_VINCULO_NUBE = "msound:stage-plot:nube";

export interface VinculoNube { id: string | null; revision?: number }

type Almacen = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function leerVinculo(almacen: Almacen): VinculoNube {
  try {
    const datos: unknown = JSON.parse(almacen.getItem(CLAVE_VINCULO_NUBE) ?? "null");
    if (!datos || typeof datos !== "object") return { id: null };
    const { id, revision } = datos as Record<string, unknown>;
    if (typeof id !== "string" || !id) return { id: null };
    return { id, revision: typeof revision === "number" && Number.isInteger(revision) ? revision : undefined };
  } catch {
    return { id: null };
  }
}

export function escribirVinculo(almacen: Almacen, id: string | null, revision?: number) {
  try {
    if (id) almacen.setItem(CLAVE_VINCULO_NUBE, JSON.stringify({ id, revision }));
    else almacen.removeItem(CLAVE_VINCULO_NUBE);
  } catch { /* Sin almacenamiento local el vínculo dura lo que dure la página. */ }
}

function mensajeError(error: unknown): string {
  if (error instanceof api.ErrorApi && error.estado === 401) return "Inicia sesión en Mi cuenta para usar los planos del servidor.";
  return error instanceof Error ? error.message : "No se pudo hablar con el servidor.";
}

export function conectarNube(o: OpcionesNube): { olvidar: () => void; releer: () => void } {
  const guardar = document.getElementById("guardar-nube") as HTMLButtonElement;
  const abrir = document.getElementById("abrir-nube") as HTMLButtonElement;
  const dialogo = document.getElementById("dialogo-nube") as HTMLDialogElement;
  const lista = document.getElementById("nube-lista") as HTMLUListElement;
  const estado = document.getElementById("nube-estado") as HTMLParagraphElement;

  // El plano del servidor que se está editando: «Guardar en mi cuenta» lo actualiza.
  // Se guarda junto al borrador para que una recarga no lo pierda y el siguiente
  // guardado no cree una copia nueva en la cuenta.
  let { id: idActual, revision } = leerVinculo(localStorage);
  const recordar = (id: string | null, numero?: number) => {
    idActual = id;
    revision = numero;
    escribirVinculo(localStorage, id, numero);
  };

  async function abrirDocumento(id: string) {
    const { documento, contenido } = await api.leer("planos", id);
    if (o.abrir(JSON.stringify(contenido), `Plano «${documento.nombre}» abierto desde tu cuenta.`)) recordar(documento.id, documento.revision);
  }

  guardar.addEventListener("click", async () => {
    guardar.disabled = true;
    const nombre = o.nombre();
    try {
      const contenido = o.contenido();
      let documento: api.MetaDocumento | null = null;
      if (idActual) {
        try {
          documento = await api.actualizar("planos", idActual, { nombre, contenido, revision });
        } catch (error) {
          if (!(error instanceof api.ErrorApi && error.estado === 404)) throw error;
        }
      }
      documento ??= await api.crear("planos", contenido, nombre);
      recordar(documento.id, documento.revision);
      o.avisar(`Plano «${documento.nombre}» guardado en tu cuenta.`);
    } catch (error) {
      o.avisar(mensajeError(error), true);
    } finally {
      guardar.disabled = false;
    }
  });

  abrir.addEventListener("click", async () => {
    lista.replaceChildren();
    estado.textContent = "Cargando tus planos…";
    dialogo.showModal();
    try {
      const documentos = await api.listar("planos");
      estado.textContent = documentos.length ? "Elige un plano:" : "Todavía no hay planos guardados en tu cuenta.";
      for (const d of documentos) {
        const item = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = `${d.nombre} · ${api.fechaCorta(d.actualizado)}`;
        b.addEventListener("click", async () => {
          dialogo.close();
          try {
            await abrirDocumento(d.id);
          } catch (error) {
            o.avisar(mensajeError(error), true);
          }
        });
        item.append(b);
        lista.append(item);
      }
    } catch (error) {
      estado.textContent = mensajeError(error);
    }
  });

  // stage-plot.html?nube=<id> abre ese plano (enlace desde Mi cuenta).
  const pedido = new URLSearchParams(location.search).get("nube");
  if (pedido) {
    history.replaceState(null, "", location.pathname);
    abrirDocumento(pedido).catch(error => o.avisar(mensajeError(error), true));
  }

  return {
    olvidar: () => recordar(null),
    /** Relee el vínculo cuando otra pestaña lo cambió. */
    releer: () => ({ id: idActual, revision } = leerVinculo(localStorage)),
  };
}
