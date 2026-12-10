// Abrir y guardar archivos desde el navegador, sin servidor y sin conexión. Etapa 5A.
// Guardar = descargar (el navegador lo deja en Descargas). Abrir = elegir un archivo local.
// Nada se envía fuera del equipo: el archivo se lee en la propia página.

/** Descarga un texto como archivo. */
export function descargarTexto(nombreArchivo: string, texto: string, tipo = "application/json"): void {
  const url = URL.createObjectURL(new Blob([texto], { type: `${tipo};charset=utf-8` }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lee como texto el primer archivo elegido en un <input type="file">. undefined si no hay ninguno. */
export async function leerArchivoElegido(entrada: HTMLInputElement): Promise<{ nombre: string; texto: string } | undefined> {
  const archivo = entrada.files?.[0];
  if (!archivo) return undefined;
  return { nombre: archivo.name, texto: await archivo.text() };
}

/** Nombre de archivo seguro a partir de un ID o un título. */
export function nombreSeguro(base: string, extension = ".msound.json"): string {
  const limpio = base.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${limpio || "escenario"}${extension}`;
}
