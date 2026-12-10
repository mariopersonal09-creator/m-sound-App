// Modo desarrollo: compila la interfaz al guardar y reinicia el backend cuando cambia.
//
//   npm run dev   →  http://127.0.0.1:5173  (Ctrl+C detiene los dos procesos)
//
// Sin dependencias: usa `tsc --watch` y `node --watch`.

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const TSC = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));

const procesos = [
  spawn(process.execPath, [TSC, "-p", "tsconfig.app.json", "--watch", "--preserveWatchOutput"], { cwd: RAIZ, stdio: "inherit" }),
  spawn(process.execPath, ["--watch-path=backend", "--watch-path=core", "backend/servidor.ts"], { cwd: RAIZ, stdio: "inherit" }),
];

let cerrando = false;
const cerrar = codigo => {
  if (cerrando) return;
  cerrando = true;
  for (const p of procesos) if (p.exitCode === null) p.kill();
  process.exit(codigo);
};
for (const p of procesos) p.on("exit", codigo => cerrar(codigo ?? 0));
process.on("SIGINT", () => cerrar(0));
process.on("SIGTERM", () => cerrar(0));
