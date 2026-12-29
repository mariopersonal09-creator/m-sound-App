// Inicio: guarda la aplicación en el navegador para abrirla sin conexión y avisa del resultado.
import "./version-nueva.ts";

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
// El inicio no consulta la sesión: las herramientas funcionan sin cuenta, que solo sirve para guardar en el servidor.
void prepararInicioLocal();
