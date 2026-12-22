import type { Escenario } from "../compartido/core/escenario.ts";
import { ordenar } from "./huella.ts";

const texto = (escenario: unknown) => JSON.stringify(ordenar(escenario));
/** Envíos sin respuesta que se recuerdan: cubre una racha larga de cortes. */
const MAX_PENDIENTES = 20;

export function sincronizacion(
  actual: () => Escenario | undefined,
  abrir: (archivo: { texto: string; nombre: string }, revision: number) => void,
) {
  const panel = document.getElementById("e-proyectos")!;
  const clave = document.getElementById("e-clave") as HTMLInputElement;
  const id = document.getElementById("e-id") as HTMLInputElement;
  const consultar = document.getElementById("e-consultar") as HTMLButtonElement;
  const listar = document.getElementById("e-listar") as HTMLButtonElement;
  const lista = document.getElementById("e-lista") as HTMLDataListElement;
  const guardar = document.getElementById("e-subir") as HTMLButtonElement;
  const estado = document.getElementById("e-revision")!;
  let revision = 0;
  let ocupado = false;
  // Lo enviado sin confirmar: si el servidor tiene justo eso, el cambio es propio y no un conflicto.
  let pendientes: { id: string; texto: string }[] = [];

  if (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname)) {
    const detectar = () => {
      if (!panel.hidden) return;
      void fetch("/api/v1/capacidades", { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000) })
      .then(async respuesta => {
        if (respuesta.ok && (await respuesta.json()).proyectos) panel.hidden = false;
      }).catch(() => { /* El archivo local funciona sin sincronización. */ });
    };
    detectar();
    window.addEventListener("online", detectar);
    window.addEventListener("focus", detectar);
  }

  function cambiar(e: Escenario, numero: number) {
    revision = numero;
    pendientes = [];
    id.value = e.id;
    estado.textContent = numero ? "Revisión " + numero + " recibida." : "Copia local · " + e.id;
  }

  const cabeceras = () => ({ ...(clave.value ? { Authorization: "Bearer " + clave.value } : {}), "Content-Type": "application/json" });

  /** Si un envío anterior sí llegó, se sigue desde esa revisión. Si no, no cambia nada y el servidor decide. */
  async function reconciliar(escenario: Escenario) {
    if (!pendientes.some(p => p.id === escenario.id)) return;
    const respuesta = await fetch("/api/v1/proyectos?id=" + encodeURIComponent(escenario.id), {
      headers: cabeceras(), redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!respuesta.ok) return;
    const guardado = await respuesta.json();
    const suyo = texto(guardado.escenario);
    // Si es lo mismo que se va a enviar, el servidor confirma el reenvío sin crear otra revisión.
    if (suyo !== texto(escenario) && guardado.revision === revision + 1 && pendientes.some(p => p.id === escenario.id && p.texto === suyo)) {
      revision = guardado.revision;
      pendientes = [];
    }
  }

  async function transferir(accion: "guardar" | "abrir" | "listar") {
    const subir = accion === "guardar";
    const inicial = actual();
    if (ocupado || (subir && !inicial)) return;
    if (accion === "abrir" && !id.value) {
      estado.textContent = "Selecciona el ID del proyecto.";
      return;
    }
    ocupado = true;
    listar.disabled = consultar.disabled = guardar.disabled = clave.disabled = id.disabled = true;
    estado.textContent = "Conectando…";
    try {
      if (subir) {
        await reconciliar(inicial!);
        pendientes = [...pendientes, { id: inicial!.id, texto: texto(inicial) }].slice(-MAX_PENDIENTES);
      }
      let consulta = "";
      if (subir) consulta = "?revision=" + revision;
      if (accion === "abrir") consulta = "?id=" + encodeURIComponent(id.value);
      const respuesta = await fetch("/api/v1/proyectos" + consulta, {
        method: subir ? "PUT" : "GET",
        headers: cabeceras(),
        body: subir ? JSON.stringify(inicial) : undefined,
        redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      const datos = await respuesta.json();
      // El servidor contestó que no lo guardó.
      if (subir && respuesta.status >= 400 && respuesta.status < 500) pendientes.pop();
      if (actual() !== inicial) return;
      if (!respuesta.ok) {
        estado.textContent = datos.errores?.join(" ") ?? "Revisa los datos del proyecto.";
      } else if (accion === "listar") {
        lista.replaceChildren();
        for (const proyecto of datos.proyectos) {
          lista.append(new Option(proyecto.nombre + " · revisión " + proyecto.revision, proyecto.id));
        }
        id.value = datos.proyectos[0]?.id ?? "";
        estado.textContent = datos.proyectos.length
          ? "Elige un proyecto en el campo ID y pulsa Abrir desde el servidor."
          : "Todavía no hay proyectos guardados.";
        id.disabled = false;
        id.focus();
        id.select();
      } else if (subir) {
        revision = datos.revision;
        pendientes = [];
        estado.textContent = "Guardado en el servidor · " + datos.id + " · revisión " + revision;
        if (datos.respaldo === true) estado.textContent += " · respaldo verificado";
        if (datos.respaldo === false) estado.textContent += " · Falló el respaldo. Descarga una copia local.";
      } else {
        estado.textContent = "Se conserva la copia actual.";
        abrir({ nombre: "Servidor", texto: JSON.stringify(datos.escenario) }, datos.revision);
      }
    } catch {
      if (actual() === inicial) estado.textContent = "No se pudo confirmar la operación. Conserva tu archivo y consulta la versión del servidor.";
    } finally {
      ocupado = false;
      listar.disabled = consultar.disabled = clave.disabled = id.disabled = false;
      guardar.disabled = !actual();
    }
  }
  clave.addEventListener("input", () => {
    revision = 0;
    pendientes = [];
    lista.replaceChildren();
    estado.textContent = "";
  });
  listar.onclick = () => transferir("listar");
  consultar.onclick = () => transferir("abrir");
  guardar.onclick = () => transferir("guardar");
  return { cambiar, ocupado: () => ocupado };
}
