// Pruebas de punta a punta del backend: arranca el servidor en un puerto libre con una carpeta
// de datos temporal y lo usa con fetch, como lo haría la interfaz.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { codificar, decodificar } from "../../compartido/codec.ts";
import { crearServidor } from "../../backend/app.ts";
import { leerConfiguracion } from "../../backend/config.ts";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const ESCENARIO = JSON.parse(readFileSync(join(RAIZ, "escenarios/10m-frente-a-13-43m.msound.json"), "utf8"));
const PLANO = { formato: "msound-stage-plot", version: 2, nombre: "Banda de prueba", ancho: 8, fondo: 6, rejilla: true, elementos: [] };

let datos: string;
let servidor: Server;
let base: string;

async function arrancar(): Promise<void> {
  ({ servidor } = crearServidor({ ...leerConfiguracion({}), puerto: 0, carpetaDatos: datos }));
  await new Promise<void>(ok => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
}
const detener = () => new Promise<void>(ok => servidor.close(() => ok()));

beforeAll(async () => {
  datos = await mkdtemp(join(tmpdir(), "msound-datos-"));
  await arrancar();
});
afterAll(async () => {
  await detener();
  await rm(datos, { recursive: true, force: true });
});

/** Cliente mínimo que guarda la cookie de sesión, como un navegador. */
function cliente() {
  let cookie = "";
  return async (metodo: string, ruta: string, cuerpo?: unknown, cabeceras: Record<string, string> = {}) => {
    const r = await fetch(base + ruta, {
      method: metodo,
      headers: { ...(cuerpo === undefined ? {} : { "Content-Type": "application/json" }), ...(cookie ? { Cookie: cookie } : {}), ...cabeceras },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const nueva = r.headers.get("set-cookie");
    if (nueva) cookie = nueva.split(";")[0].endsWith("=") ? "" : nueva.split(";")[0];
    const texto = await r.text();
    return { estado: r.status, datos: texto ? JSON.parse(texto) : undefined, cabeceras: r.headers };
  };
}

/** Petición sin normalizar la ruta (fetch quitaría los «..»). */
function crudo(ruta: string): Promise<number> {
  return new Promise((ok, mal) => {
    const { port } = servidor.address() as AddressInfo;
    request({ host: "127.0.0.1", port, path: ruta }, r => { r.resume(); ok(r.statusCode ?? 0); }).on("error", mal).end();
  });
}

describe("servidor", () => {
  it("responde a /api/salud", async () => {
    const r = await cliente()("GET", "/api/salud");
    expect(r.estado).toBe(200);
    expect(r.datos).toMatchObject({ estado: "ok", versionApi: 1 });
    expect(r.cabeceras.get("x-content-type-options")).toBe("nosniff");
  });

  it("sirve la interfaz y no deja salir de frontend/ ni publica el código fuente", async () => {
    expect((await fetch(`${base}/index.html`)).status).toBe(200);
    expect((await fetch(`${base}/`)).headers.get("content-type")).toContain("text/html");
    expect(await crudo("/../package.json")).toBe(404);
    expect(await crudo("/%2e%2e/package.json")).toBe(404);
    expect(await crudo("/main.ts")).toBe(404);
  });

  it("comprime el texto y no reenvía lo que no cambió", async () => {
    const pedir = (ruta: string, headers: Record<string, string>) => new Promise<{ estado: number; cabeceras: Record<string, unknown>; bytes: number }>((ok, mal) => {
      const { port } = servidor.address() as AddressInfo;
      request({ host: "127.0.0.1", port, path: ruta, headers }, r => { let bytes = 0; r.on("data", d => { bytes += d.length; }).on("end", () => ok({ estado: r.statusCode ?? 0, cabeceras: r.headers, bytes })); }).on("error", mal).end();
    });
    const entero = await pedir("/stage-plot.css", {}), menor = await pedir("/stage-plot.css", { "Accept-Encoding": "gzip, br" });
    expect(entero.cabeceras["content-encoding"]).toBeUndefined();
    expect(menor.cabeceras["content-encoding"]).toBe("br");
    expect(menor.bytes).toBeLessThan(entero.bytes / 3);
    expect(await (await fetch(`${base}/stage-plot.css`)).text()).toBe(readFileSync(join(RAIZ, "frontend/stage-plot.css"), "utf8"));
    expect((await pedir("/stage-plot.css", { "Accept-Encoding": "br;q=0, gzip" })).cabeceras["content-encoding"]).toBe("gzip");
    const repetido = await pedir("/stage-plot.css", { "If-None-Match": String(entero.cabeceras.etag) });
    expect(repetido).toMatchObject({ estado: 304, bytes: 0 });
    expect((await pedir("/personas/hombre.bin", { "Accept-Encoding": "br" })).cabeceras["content-encoding"]).toBeUndefined();
  });

  it("rechaza rutas y métodos desconocidos de la API", async () => {
    const api = cliente();
    expect((await api("GET", "/api/nada")).estado).toBe(404);
    const r = await api("DELETE", "/api/salud");
    expect(r.estado).toBe(405);
    expect(r.cabeceras.get("allow")).toBe("GET");
  });
});

describe("usuarios y sesiones", () => {
  it("registra, recuerda la sesión y la cierra", async () => {
    const api = cliente();
    expect((await api("GET", "/api/auth/yo")).estado).toBe(401);
    const registro = await api("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "  Mario ", contrasena: "clave-segura-1" });
    expect(registro.estado).toBe(201);
    expect(registro.datos.usuario.usuario).toBe("mario");
    expect(registro.cabeceras.get("set-cookie")).toMatch(/HttpOnly; SameSite=Strict/);
    expect((await api("GET", "/api/auth/yo")).datos.usuario.usuario).toBe("mario");
    expect((await api("POST", "/api/auth/salir", {})).estado).toBe(204);
    expect((await api("GET", "/api/auth/yo")).estado).toBe(401);
  });

  it("no guarda la contraseña en claro", () => {
    const usuarios = readFileSync(join(datos, "usuarios.json"), "utf8");
    expect(usuarios).toContain("mario");
    expect(usuarios).not.toContain("clave-segura-1");
  });

  it("guarda el perfil y después solo pide usuario y contraseña", async () => {
    const api = cliente();
    const credenciales = { usuario: "prueba", contrasena: "ñandú-8c" };
    const perfil = { nombreCompleto: "Ana Pérez", correo: "ana@example.test" };
    expect((await api("POST", "/api/auth/registro", credenciales)).estado).toBe(400);
    expect((await api("POST", "/api/auth/registro", { ...credenciales, ...perfil, correo: "mal" })).estado).toBe(400);
    expect((await api("POST", "/api/auth/registro", { ...credenciales, ...perfil })).estado).toBe(201);
    await api("POST", "/api/auth/salir", {});
    expect((await api("POST", "/api/auth/entrar", credenciales)).estado).toBe(200);
    expect((await api("GET", "/api/auth/yo")).datos.usuario).toMatchObject(perfil);
  });

  it("valida el registro", async () => {
    const api = cliente();
    expect((await api("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "mario", contrasena: "otra-clave-9" })).estado).toBe(409);
    const vacia = await api("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "ana", contrasena: "" });
    expect(vacia).toMatchObject({ estado: 400, datos: { campo: "contrasena" } });
    const corta = await api("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "ana", contrasena: "corta-7" });
    expect(corta).toMatchObject({ estado: 400, datos: { campo: "contrasena" } });
    expect((await api("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "a b", contrasena: "clave-segura-1" })).datos.campo).toBe("usuario");
  });

  it("inicia sesión y bloquea tras siete intentos fallidos", async () => {
    const api = cliente();
    expect((await api("POST", "/api/auth/entrar", { usuario: "nadie", contrasena: "x".repeat(8) })).estado).toBe(401);
    expect((await api("POST", "/api/auth/entrar", { usuario: "MARIO", contrasena: "clave-segura-1" })).estado).toBe(200);
    for (let i = 0; i < 7; i++) await api("POST", "/api/auth/entrar", { usuario: "mario", contrasena: "equivocada" });
    const bloqueado = await api("POST", "/api/auth/entrar", { usuario: "mario", contrasena: "clave-segura-1" });
    expect(bloqueado.estado).toBe(429);
  });

  it("exige JSON y rechaza peticiones de otros sitios", async () => {
    const api = cliente();
    const formulario = await fetch(`${base}/api/auth/entrar`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "usuario=mario",
    });
    expect(formulario.status).toBe(415);
    const otroSitio = await api("POST", "/api/auth/entrar", { usuario: "mario", contrasena: "x" }, { Origin: "https://malicioso.example" });
    expect(otroSitio.estado).toBe(403);
  });
});

describe("planos y escenarios", () => {
  it("guarda, lista, cambia y borra planos de cada usuario por separado", async () => {
    const ana = cliente();
    const luis = cliente();
    await ana("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "ana", contrasena: "clave-de-ana-1" });
    await luis("POST", "/api/auth/registro", { nombreCompleto: "Ana Pérez", correo: "ana@example.test", usuario: "luis", contrasena: "clave-de-luis-1" });

    expect((await cliente()("GET", "/api/planos")).estado).toBe(401);
    const creado = await ana("POST", "/api/planos", { contenido: PLANO });
    expect(creado.estado).toBe(201);
    const id = creado.datos.documento.id;
    expect(creado.datos.documento.nombre).toBe("Banda de prueba");

    expect((await ana("GET", "/api/planos")).datos.documentos).toHaveLength(1);
    expect((await luis("GET", "/api/planos")).datos.documentos).toHaveLength(0);
    expect((await luis("GET", `/api/planos/${id}`)).estado).toBe(404);
    expect((await luis("DELETE", `/api/planos/${id}`)).estado).toBe(404);
    // Cambiar el plano de otra cuenta responde igual que uno que no existe: ni se escribe ni se revela.
    const libre = await luis("PUT", `/api/planos/${randomUUID()}`, { contenido: PLANO });
    const ajeno = await luis("PUT", `/api/planos/${id}`, { contenido: PLANO });
    // El servidor fecha cada respuesta por separado. Dos PUT pueden cruzar el cambio de segundo.
    const comparable = ({ estado, datos, cabeceras }: typeof libre) => {
      const campos = new Headers(cabeceras);
      campos.delete("date");
      return { estado, datos, cabeceras: Object.fromEntries(campos) };
    };
    expect(comparable(ajeno)).toEqual(comparable(libre));
    expect(libre.estado).toBe(404);

    const leido = await ana("GET", `/api/planos/${id}`);
    expect(leido.datos.contenido).toEqual(PLANO);

    const cambiado = await ana("PUT", `/api/planos/${id}`, { nombre: "Festival", contenido: { ...PLANO, ancho: 10 } });
    expect(cambiado.datos.documento.nombre).toBe("Festival");
    expect((await ana("GET", `/api/planos/${id}`)).datos.contenido.ancho).toBe(10);

    expect((await ana("DELETE", `/api/planos/${id}`)).estado).toBe(204);
    expect((await ana("GET", `/api/planos/${id}`)).estado).toBe(404);
    // Guardar un plano borrado no lo recrea: 404, como en FastAPI. El cliente pregunta.
    expect((await ana("PUT", `/api/planos/${id}`, { contenido: PLANO })).estado).toBe(404);
    expect((await ana("GET", "/api/planos")).datos.documentos).toHaveLength(0);
  });

  it("repetir un alta con el mismo ID no duplica el plano ni toca el de otra cuenta", async () => {
    const ana = cliente();
    const luis = cliente();
    await ana("POST", "/api/auth/entrar", { usuario: "ana", contrasena: "clave-de-ana-1" });
    await luis("POST", "/api/auth/entrar", { usuario: "luis", contrasena: "clave-de-luis-1" });
    const id = crypto.randomUUID();
    const alta = { id, nombre: "Ensayo", contenido: PLANO };
    const simultaneas = await Promise.all([1, 2, 3, 4].map(() => ana("POST", "/api/planos", alta)));
    expect(simultaneas.map(r => r.estado).sort()).toEqual([200, 200, 200, 201]);
    for (const r of simultaneas) expect(r.datos).toEqual(simultaneas[0].datos);
    const orden = Object.fromEntries(Object.entries(PLANO).reverse());
    expect((await ana("POST", "/api/planos", { ...alta, id: id.toUpperCase(), contenido: orden })).estado).toBe(200);
    expect((await ana("POST", "/api/planos", { ...alta, nombre: "Otro" })).estado).toBe(409);
    expect((await ana("POST", "/api/planos", { ...alta, contenido: { ...PLANO, ancho: 9 } })).estado).toBe(409);
    for (const malo of ["x", "", 7, "../../usuarios"]) expect((await ana("POST", "/api/planos", { ...alta, id: malo })).estado).toBe(422);

    expect((await luis("POST", "/api/planos", { ...alta, nombre: "De Luis" })).estado).toBe(201);
    expect((await ana("GET", `/api/planos/${id}`)).datos.documento.nombre).toBe("Ensayo");
    expect((await ana("GET", "/api/planos")).datos.documentos).toHaveLength(1);
    const sueltos = [await ana("POST", "/api/planos", { contenido: PLANO }), await ana("POST", "/api/planos", { contenido: PLANO })];
    expect(new Set(sueltos.map(r => r.datos.documento.id)).size).toBe(2);
    for (const r of [...sueltos, { datos: { documento: { id } } }]) await ana("DELETE", `/api/planos/${r.datos.documento.id}`);
    await luis("DELETE", `/api/planos/${id}`);
  });

  it("rechaza contenidos que no son planos ni escenarios válidos", async () => {
    const api = cliente();
    await api("POST", "/api/auth/entrar", { usuario: "ana", contrasena: "clave-de-ana-1" });
    expect((await api("POST", "/api/planos", { contenido: { formato: "otro" } })).estado).toBe(422);
    expect((await api("POST", "/api/planos", { contenido: [] })).estado).toBe(400);
    const malo = await api("POST", "/api/escenarios", { contenido: { ...ESCENARIO, version: 99 } });
    expect(malo.estado).toBe(422);
    expect(malo.datos.detalles.length).toBeGreaterThan(0);
    expect((await api("GET", "/api/planos/..%2F..%2Fusuarios")).estado).toBe(404);
  });

  it("guarda un escenario y calcula sus cifras A/B con el núcleo", async () => {
    const api = cliente();
    await api("POST", "/api/auth/entrar", { usuario: "ana", contrasena: "clave-de-ana-1" });
    const creado = await api("POST", "/api/escenarios", { contenido: ESCENARIO });
    expect(creado.estado).toBe(201);
    const ab = await api("GET", `/api/escenarios/${creado.datos.documento.id}/ab`);
    expect(ab.estado).toBe(200);
    expect(ab.datos.tipo).toBe("retardo");
    expect(ab.datos.resultado.filas.length).toBeGreaterThan(0);
  });

  it("conserva usuarios y documentos al reiniciar el servidor", async () => {
    await detener();
    await arrancar();
    const api = cliente();
    expect((await api("POST", "/api/auth/entrar", { usuario: "ana", contrasena: "clave-de-ana-1" })).estado).toBe(200);
    expect((await api("GET", "/api/escenarios")).datos.documentos).toHaveLength(1);
  });
});

describe("cálculos", () => {
  const api = cliente();

  it("longitud de onda y velocidad del sonido", async () => {
    const r = await api("POST", "/api/calculos/longitud-onda", { frecuencia: 1000 });
    expect(r.estado).toBe(200);
    expect(r.datos.lambda).toBeCloseTo(0.343, 6);
    expect(r.datos.procedencia.origen).toBe("modelo_ideal");
    expect((await api("POST", "/api/calculos/velocidad-sonido", { temperatura: 20 })).datos.velocidad).toBeCloseTo(343.42, 2);
  });

  it("devuelve 400 con el campo a corregir", async () => {
    const r = await api("POST", "/api/calculos/longitud-onda", { frecuencia: -5 });
    expect(r).toMatchObject({ estado: 400, datos: { campo: "Frecuencia (Hz)" } });
    expect((await api("POST", "/api/calculos/spl", { nivelReferencia: 100, distanciaReferencia: 1, distancia: 2, escala: "x" })).estado).toBe(400);
    expect((await api("POST", "/api/calculos/retardo", { fuentes: "nada" })).estado).toBe(400);
  });

  it("retardo, fase y SPL", async () => {
    const retardo = await api("POST", "/api/calculos/retardo", {
      fuentes: [{ nombre: "PA", posicion: { x: 0, y: 0, z: 0 } }, { nombre: "Torre", posicion: { x: 0, y: 3.43, z: 0 } }],
      receptor: { nombre: "Público", posicion: { x: 0, y: 13.43, z: 0 } },
    });
    expect(retardo.estado).toBe(200);
    expect(retardo.datos.recibenRetardo).toEqual(["Torre"]);
    const fase = await api("POST", "/api/calculos/fase", { frecuencia: 100, diferenciaTiempo: 0.0025 });
    expect(Math.abs(fase.datos.envueltaGrados)).toBeCloseTo(90, 6);
    const spl = await api("POST", "/api/calculos/spl", { nivelReferencia: 100, distanciaReferencia: 1, distancia: 2, escala: "calibrada" });
    expect(spl.datos.nivel).toBeCloseTo(100 - 20 * Math.log10(2), 6);
  });

  it("calcula un escenario enviado sin guardarlo", async () => {
    const r = await api("POST", "/api/calculos/escenario", { escenario: ESCENARIO });
    expect(r.estado).toBe(200);
    expect(r.datos.escenario.nombre).toBe(ESCENARIO.nombre);
  });
});

describe("servicios para la interfaz", () => {
  const llamar = async (ruta: string, args: unknown[]) => {
    const r = await fetch(`${base}/api/servicios/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: codificar({ args }) });
    const texto = await r.text();
    return { estado: r.status, datos: r.ok ? decodificar(texto) as Record<string, unknown> : JSON.parse(texto) };
  };

  it("calcula con los valores tal como los escribe la persona", async () => {
    const r = await llamar("calculadoras/fase", [{ frecuencia: 100, diferenciaTiempoMs: 2.5, fase1Grados: 0, fase2Grados: 0, polaridadInvertida: false }]);
    expect(r.estado).toBe(200);
    expect(Math.abs(r.datos.envueltaGrados as number)).toBeCloseTo(90, 6);
  });

  it("conserva NaN y arreglos tipados en el viaje", async () => {
    const vacio = await llamar("calculadoras/onda", [{ frecuencia: Number.NaN, velocidad: 343, temperatura: Number.NaN }]);
    expect(vacio).toMatchObject({ estado: 400, datos: { campo: "Frecuencia (Hz)" } });
    const r = await llamar("interferencias/receptor", [{
      polar: "omni", aperturaHGrados: 90, aperturaVGrados: 40, velocidad: 343, excitacion: "rosa",
      receptor: { x: 0, y: 10, z: 1.6 },
      cajas: ["A", "B"].map((nombre, i) => ({ nombre, x: i * 4 - 2, y: 0, z: 2, azimutGrados: 0, elevacionGrados: 0, nivel: 0, retardoMs: 0, faseGrados: 0, polaridadInvertida: false })),
    }]);
    expect(r.estado).toBe(200);
    expect((r.datos.curvas as { fs: unknown }).fs).toBeInstanceOf(Float64Array);
  });

  it("solo expone los servicios registrados", async () => {
    expect((await llamar("calculadoras/constructor", [])).estado).toBe(404);
    expect((await llamar("nada/onda", [])).estado).toBe(404);
  });

  it("lee un escenario y devuelve sus cifras A/B", async () => {
    const texto = readFileSync(join(RAIZ, "escenarios/10m-frente-a-13-43m.msound.json"), "utf8");
    const abierto = await llamar("escenario/abrir", [texto]);
    expect(abierto.estado).toBe(200);
    const r = await llamar("escenario/reproducir", [abierto.datos.escenario]);
    expect(r.datos.tipo).toBe("retardo");
  });
});
