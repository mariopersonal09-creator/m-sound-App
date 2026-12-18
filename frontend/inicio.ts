import { yo } from "./api.ts";

// Inicio: guarda la aplicación en el navegador para abrirla sin conexión y avisa del resultado.
async function prepararInicioLocal(): Promise<void> {
  const estado = document.getElementById("estado-local")!;
  if (location.protocol === "file:") {
    estado.textContent = "Edición portátil · cálculo en este equipo";
    return;
  }
  if (!("serviceWorker" in navigator)) return;
  estado.textContent = "Guardando la aplicación para usarla sin conexión…";
  try {
    const registro = await navigator.serviceWorker.register("/sw.js");
    const instalando = registro.installing;
    if (instalando && !registro.active) {
      instalando.addEventListener("statechange", () => {
        if (instalando.state === "redundant") estado.textContent = "No se pudo guardar la aplicación. Vuelve a cargar la página.";
      });
    }
    await navigator.serviceWorker.ready;
    estado.textContent = "Lista para abrir sin conexión desde esta dirección en este navegador.";
  } catch {
    estado.textContent = navigator.serviceWorker.controller
      ? "Aplicación disponible sin conexión."
      : "Para abrir sin conexión, usa la edición portátil.";
  }
}
async function abrirInicio() {
  if (location.protocol !== "file:") {
    try {
      if (!await yo()) {
        location.replace("./cuenta.html");
        return;
      }
    } catch {
      // Sin servidor se conservan las herramientas locales de campo.
    }
  }
  document.body.hidden = false;
  void prepararInicioLocal();
}
void abrirInicio();
addEventListener("pageshow", evento => { if (evento.persisted) void abrirInicio(); });
