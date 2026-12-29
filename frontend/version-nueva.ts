// Avisa cuando el navegador ya descargó una versión nueva de M-Sound y la pone con un botón.
// Sin esto, la versión nueva espera a que se cierren todas las pestañas: recargar no basta.

/** «lista»: descargada y en espera. «recargar»: ya entró, pero esta página sigue con la anterior. */
export type EstadoVersion = "lista" | "recargar" | "fallo";
export interface VistaVersion { mostrar(estado: EstadoVersion): void; recargar(): void }
type Contenedor = Pick<ServiceWorkerContainer, "controller" | "ready" | "addEventListener">;

const ESPERA_MS = 10_000;
const CADA_MS = 60 * 60 * 1000;
const CLAVE_DESPUES = "msound:version:despues";

export async function vigilarVersion(sw: Contenedor, vista: VistaVersion) {
  // Sin controlador, la página vino de la red y ya es la más reciente.
  let controlada = sw.controller !== null;
  let pedida = false;
  let reloj: ReturnType<typeof setTimeout> | undefined;
  sw.addEventListener("controllerchange", () => {
    if (!controlada) { controlada = true; return; }
    clearTimeout(reloj);
    // El aviso queda puesto por si la persona cancela la recarga para guardar algo.
    vista.mostrar("recargar");
    // Las demás pestañas no se recargan solas: podrían tener datos a medias.
    if (pedida) { pedida = false; vista.recargar(); }
  });

  const registro = await sw.ready;
  const revisar = () => { if (controlada && registro.waiting) vista.mostrar("lista"); };
  const seguir = () => registro.installing?.addEventListener("statechange", revisar);
  registro.addEventListener("updatefound", seguir);
  seguir();
  revisar();

  return {
    actualizar() {
      const nueva = registro.waiting;
      if (!nueva) { vista.recargar(); return; }
      pedida = true;
      clearTimeout(reloj);
      reloj = setTimeout(() => { pedida = false; vista.mostrar("fallo"); }, ESPERA_MS);
      nueva.postMessage({ tipo: "activar" });
    },
    /** Sin conexión no hay nada que buscar: se intenta en la siguiente vuelta. */
    async buscar() { try { await registro.update(); } catch { /* Sin red. */ } },
  };
}

const TEXTOS: Record<EstadoVersion, [titulo: string, detalle: string, boton: string]> = {
  lista: ["Hay una versión nueva de M-Sound", "Al actualizar, la página se recarga. Si tienes datos a medias, guárdalos antes.", "Actualizar"],
  recargar: ["M-Sound ya se actualizó", "Esta página sigue con la versión anterior. Si tienes datos a medias, guárdalos antes de recargar.", "Recargar"],
  fallo: ["No se pudo actualizar", "Cierra todas las pestañas de M-Sound y ábrelo de nuevo, o vuelve a intentarlo.", "Reintentar"],
};

function iniciar(): void {
  const caja = document.createElement("section");
  caja.className = "aviso-version";
  caja.setAttribute("aria-label", "Actualización de M-Sound");
  const texto = document.createElement("div");
  texto.setAttribute("role", "status");
  const titulo = document.createElement("p"), detalle = document.createElement("p");
  titulo.className = "aviso-version-titulo";
  detalle.className = "sub";
  const botones = document.createElement("div");
  botones.className = "fila-botones";
  const actualizar = document.createElement("button"), despues = document.createElement("button");
  actualizar.type = despues.type = "button";
  actualizar.className = "primario";
  despues.textContent = "Después";
  botones.append(actualizar, despues);
  caja.append(texto, botones);

  let actual: EstadoVersion = "lista";
  const vigia = vigilarVersion(navigator.serviceWorker, {
    mostrar(estado) {
      if (estado === "lista" && pospuesta()) return;
      // Con la versión ya puesta, «Después» deja de valer: la siguiente se vuelve a avisar.
      if (estado === "recargar") try { sessionStorage.removeItem(CLAVE_DESPUES); } catch { /* No se había guardado. */ }
      actual = estado;
      const [t, d, b] = TEXTOS[estado];
      if (!caja.isConnected) document.body.append(caja);
      titulo.textContent = t;
      detalle.textContent = d;
      texto.replaceChildren(titulo, detalle);
      actualizar.textContent = b;
      actualizar.disabled = false;
    },
    recargar: () => location.reload(),
  });

  actualizar.addEventListener("click", async () => {
    if (actual !== "recargar") { actualizar.disabled = true; actualizar.textContent = "Actualizando…"; }
    (await vigia).actualizar();
  });
  // «Después» vale mientras esta pestaña siga abierta, también al pasar de una herramienta a otra.
  despues.addEventListener("click", () => {
    if (actual === "lista") try { sessionStorage.setItem(CLAVE_DESPUES, "1"); } catch { /* Solo vale en esta página. */ }
    caja.remove();
  });

  // Una página abierta todo el día también se entera.
  let ultima = Date.now();
  const buscar = async () => {
    if (document.visibilityState !== "visible" || Date.now() - ultima < CADA_MS) return;
    ultima = Date.now();
    await (await vigia).buscar();
  };
  document.addEventListener("visibilitychange", () => void buscar());
  setInterval(() => void buscar(), CADA_MS / 4);
}

function pospuesta(): boolean {
  try { return sessionStorage.getItem(CLAVE_DESPUES) === "1"; } catch { return false; }
}

// La edición portátil se abre como archivo y no guarda copia: ahí no hay nada que vigilar.
if (typeof document !== "undefined" && location.protocol !== "file:" && "serviceWorker" in navigator) iniciar();
