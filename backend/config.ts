// Configuración del backend. Todo tiene un valor por defecto para uso local; las variables de
// entorno permiten cambiarlo sin tocar el código.
//
//   PORT                 Puerto (por defecto 5173; 0 elige uno libre).
//   HOST                 Interfaz donde escucha (por defecto 127.0.0.1: solo este equipo).
//   MSOUND_DATOS         Carpeta de datos: usuarios, sesiones, planos y escenarios (por defecto datos/).
//   MSOUND_FRONTEND      Carpeta de la interfaz (por defecto frontend/).
//   MSOUND_COOKIE_SEGURA 1 para marcar la cookie de sesión como Secure (detrás de HTTPS).

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));

export interface Configuracion {
  puerto: number;
  host: string;
  carpetaFrontend: string;
  carpetaDatos: string;
  cookieSegura: boolean;
  /** Duración de una sesión iniciada. */
  duracionSesionMs: number;
  /** Tamaño máximo de un cuerpo JSON. Un plano con fotos puede pesar hasta 5 MB. */
  limiteCuerpoBytes: number;
  /** Documentos máximos por usuario y tipo (planos o escenarios). */
  maxDocumentos: number;
}

export function leerConfiguracion(entorno: Record<string, string | undefined> = process.env): Configuracion {
  const puerto = Number(entorno.PORT ?? 5173);
  return {
    puerto: Number.isInteger(puerto) && puerto >= 0 && puerto < 65536 ? puerto : 5173,
    host: entorno.HOST || "127.0.0.1",
    carpetaFrontend: resolve(entorno.MSOUND_FRONTEND || resolve(RAIZ, "frontend")),
    carpetaDatos: resolve(entorno.MSOUND_DATOS || resolve(RAIZ, "datos")),
    cookieSegura: entorno.MSOUND_COOKIE_SEGURA === "1",
    duracionSesionMs: 30 * 24 * 60 * 60 * 1000,
    limiteCuerpoBytes: 6 * 1024 * 1024,
    maxDocumentos: 500,
  };
}
