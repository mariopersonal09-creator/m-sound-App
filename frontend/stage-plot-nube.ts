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

const CLAVE_ID = "msound:stage-plot:nube-id";

function mensajeError(error: unknown): string {
  if (error instanceof api.ErrorApi && error.estado === 401) return "Inicia sesión en Mi cuenta para usar los planos del servidor.";
  return error instanceof Error ? error.message : "No se pudo hablar con el servidor.";
}

export function conectarNube(o: OpcionesNube): { olvidar: () => void } {
  const guardar = document.getElementById("guardar-nube") as HTMLButtonElement;
  const abrir = document.getElementById("abrir-nube") as HTMLButtonElement;
  const dialogo = document.getElementById("dialogo-nube") as HTMLDialogElement;
  const lista = document.getElementById("nube-lista") as HTMLUListElement;
  const estado = document.getElementById("nube-estado") as HTMLParagraphElement;

  // El plano del servidor que se está editando: «Guardar en mi cuenta» lo actualiza.
  let idActual: string | null = null;
  try { idActual = sessionStorage.getItem(CLAVE_ID); } catch { /* Sin almacenamiento: se crea uno nuevo al guardar. */ }
  const recordar = (id: string | null) => {
    idActual = id;
    try {
      if (id) sessionStorage.setItem(CLAVE_ID, id);
      else sessionStorage.removeItem(CLAVE_ID);
    } catch { /* Solo dura esta página. */ }
  };

  async function abrirDocumento(id: string) {
    const { documento, contenido } = await api.leer("planos", id);
    if (o.abrir(JSON.stringify(contenido), `Plano «${documento.nombre}» abierto desde tu cuenta.`)) recordar(documento.id);
  }

  guardar.addEventListener("click", async () => {
    guardar.disabled = true;
    const nombre = o.nombre();
    try {
      const contenido = o.contenido();
      let documento: api.MetaDocumento | null = null;
      if (idActual) {
        try {
          documento = await api.actualizar("planos", idActual, { nombre, contenido });
        } catch (error) {
          if (!(error instanceof api.ErrorApi && error.estado === 404)) throw error;
        }
      }
      documento ??= await api.crear("planos", contenido, nombre);
      recordar(documento.id);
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

  return { olvidar: () => recordar(null) };
}
