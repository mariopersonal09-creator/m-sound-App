// Arma publico/, lo único que se publica como sitio estático (Vercel). Se ejecuta después de
// «npm run build»: copia exactamente los archivos que guarda el service worker, y el propio
// service worker en la raíz, que es donde la interfaz lo registra (/sw.js).
// Así no se publican los .ts, ni las capturas y perfiles de prueba que queden en frontend/dist.
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

const salida = "publico";
const worker = await readFile("frontend/dist/sw.js", "utf8");
const rutas = JSON.parse(worker.match(/^const rutas = (\[.*\]);$/m)[1]);

await rm(salida, { recursive: true, force: true });
for (const ruta of rutas) {
  await mkdir(dirname(join(salida, ruta)), { recursive: true });
  await copyFile(join("frontend", ruta), join(salida, ruta));
}
await copyFile("frontend/dist/sw.js", join(salida, "sw.js"));
console.log("Sitio estático listo en " + salida + "/: " + (rutas.length + 1) + " archivos");
