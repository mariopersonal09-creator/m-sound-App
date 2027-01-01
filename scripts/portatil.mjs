import { mkdir, readFile, readdir, writeFile, cp } from "node:fs/promises";
import { rolldown } from "rolldown";
import { createHash } from "node:crypto";
import { TEXTURAS } from "../frontend/dist/frontend/stage-plot-personas.js";

// Los scripts clásicos pueden abrirse directamente desde file:// sin un servidor.
const salida = "portatil";
await mkdir(salida, { recursive: true });
const archivos = await readdir("frontend");
const fotos = "frontend/fotos-equipo";
const catalogo = JSON.parse(await readFile(fotos + "/catalogo.json", "utf8"));
const imagenes = {};
for (const nombre of await readdir(fotos)) {
  if (!/\.(jpg|png|webp)$/.test(nombre)) continue;
  const tipo = { webp: "webp", png: "png", jpg: "jpeg" }[nombre.split(".").pop()];
  imagenes[nombre] = "data:image/" + tipo + ";base64," + await readFile(fotos + "/" + nombre, "base64");
}
const recursos = JSON.stringify({ catalogo, imagenes }).replaceAll("<", "\\u003c");
// Los músicos 3D: modelos comprimidos y sus láminas, dentro de la página para abrirla sin servidor.
const sinUso = nombre => nombre.endsWith(".webp") && !TEXTURAS.includes(nombre.slice(0, -5));
const personas = {};
for (const nombre of await readdir("frontend/personas")) {
  const tipo = { webp: "image/webp", json: "application/json", bin: "application/octet-stream" }[nombre.split(".").pop()];
  if (tipo && !sinUso(nombre)) personas[nombre] = "data:" + tipo + ";base64," + await readFile("frontend/personas/" + nombre, "base64");
}
const musicos = JSON.stringify({ archivos: personas });
const procesador = await readFile("frontend/dist/frontend/captura_worklet.js", "utf8");
await cp("escenarios", salida + "/escenarios", { recursive: true });
for (const archivo of archivos) {
  if (archivo.endsWith(".css")) await cp("frontend/" + archivo, salida + "/" + archivo);
  if (!archivo.endsWith(".html")) continue;
  let html = await readFile("frontend/" + archivo, "utf8");
  const modulo = html.match(/<script type="module" src="\.\/dist\/frontend\/([\w-]+\.js)"><\/script>/);
  if (modulo) {
    const nombre = modulo[1];
    const build = await rolldown({ input: "frontend/dist/frontend/" + nombre });
    try {
      await build.write({ format: "iife", name: "MSound", file: salida + "/" + nombre });
    } finally {
      await build.close();
    }
    let extra = "";
    if (nombre.startsWith("stage-plot") || nombre === "banco3d.js") {
      extra = '<script type="application/json" id="fotos-portatiles">' + recursos + '</script>';
      if (nombre === "stage-plot.js" || nombre === "banco3d.js") extra += '<script type="application/json" id="personas-portatiles">' + musicos + '</script>';
    }
    if (nombre === "medicion.js") {
      extra = '<script type="text/plain" id="audio-portatil">' + procesador + '</script>';
    }
    html = html.replace(modulo[0], () => extra + '<script src="./' + nombre + '"></script>');
  }
  html = html.replace('<link rel="manifest" href="./msound.webmanifest">', "");
  if (archivo === "banco3d.html") {
    await writeFile(salida + "/pianista.html", html.replace('<body class="banco-3d">', '<body class="banco-3d" data-interprete="pianoCola">').replace(/<title>.*?<\/title>/, "<title>Pianista · Piano de cola · M Sound</title>"));
  }
  await writeFile(salida + "/" + archivo, html.replaceAll("msound-app/escenarios/", "portatil/escenarios/"));
}
console.log("M Sound sin conexión listo en portatil/index.html");

// Solo se guardan recursos de la aplicación. Los proyectos y la API quedan fuera.
const rutas = archivos.filter(nombre => /\.(html|css)$/.test(nombre));
rutas.push("msound.webmanifest", "msound.svg");
for (const carpeta of ["dist/frontend", "dist/compartido", "dist/compartido/core", "dist/compartido/servicios", "dist/escenarios", "fotos-equipo", "personas"]) {
  for (const nombre of await readdir("frontend/" + carpeta)) {
    if (/\.(js|jpg|png|json|webp|bin)$/.test(nombre) && !(carpeta === "personas" && sinUso(nombre))) rutas.push(carpeta + "/" + nombre);
  }
}
const worker = await readFile("scripts/sin-conexion.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const ruta of rutas.sort()) hash.update(ruta).update(await readFile("frontend/" + ruta));
const version = hash.digest("hex").slice(0, 20);
await writeFile("frontend/dist/sw.js",
  "const version = " + JSON.stringify(version) + ";\nconst rutas = " + JSON.stringify(rutas) + ";\n" + worker);
