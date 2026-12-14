import type { Escenario } from "../compartido/core/escenario.ts";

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
    id.value = e.id;
    estado.textContent = numero ? "Revisión " + numero + " recibida." : "Copia local · " + e.id;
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
      let consulta = "";
      if (subir) consulta = "?revision=" + revision;
      if (accion === "abrir") consulta = "?id=" + encodeURIComponent(id.value);
      const respuesta = await fetch("/api/v1/proyectos" + consulta, {
        method: subir ? "PUT" : "GET",
        headers: { ...(clave.value ? { Authorization: "Bearer " + clave.value } : {}), "Content-Type": "application/json" },
        body: subir ? JSON.stringify(inicial) : undefined,
        redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      const datos = await respuesta.json();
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
    lista.replaceChildren();
    estado.textContent = "";
  });
  listar.onclick = () => transferir("listar");
  consultar.onclick = () => transferir("abrir");
  guardar.onclick = () => transferir("guardar");
  return { cambiar, ocupado: () => ocupado };
}
