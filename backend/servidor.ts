// Punto de entrada del backend de M Sound.
//
//   npm start            (o: node backend/servidor.ts)
//
// Node 22.18 o posterior ejecuta el TypeScript directamente; no hace falta compilar el backend.
// La interfaz sí se compila antes (npm run build), porque la carga el navegador.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { crearServidor } from "./app.ts";
import { leerConfiguracion } from "./config.ts";

const config = leerConfiguracion();
if (!existsSync(join(config.carpetaFrontend, "dist"))) {
  console.warn("Aviso: falta frontend/dist. Ejecuta «npm run build» para compilar la interfaz (la API funciona igual).");
}

const { servidor } = crearServidor(config);
servidor.listen(config.puerto, config.host, () => {
  const direccion = servidor.address();
  const puerto = typeof direccion === "object" && direccion ? direccion.port : config.puerto;
  const host = config.host === "0.0.0.0" ? "127.0.0.1" : config.host;
  console.log(`M Sound en http://${host}:${puerto}  ·  API en /api  ·  datos en ${config.carpetaDatos}`);
  console.log("Ctrl+C para detener.");
});

const cerrar = () => {
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on("SIGINT", cerrar);
process.on("SIGTERM", cerrar);
