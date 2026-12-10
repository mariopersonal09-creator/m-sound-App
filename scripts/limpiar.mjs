// Borra la interfaz compilada (frontend/dist). No toca los datos guardados en datos/.
import { rm } from "node:fs/promises";

await rm(new URL("../frontend/dist/", import.meta.url), { recursive: true, force: true });
console.log("frontend/dist borrado.");
