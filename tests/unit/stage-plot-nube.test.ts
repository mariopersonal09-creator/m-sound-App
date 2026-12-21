import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLAVE_VINCULO_NUBE, escribirVinculo, guardarEnNube, huellaPlano, leerVinculo } from "../../frontend/stage-plot-nube.ts";

function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => { datos.set(clave, valor); },
    removeItem: (clave: string) => { datos.delete(clave); },
  };
}

describe("vínculo del borrador con un plano de la cuenta", () => {
  it("sobrevive a una recarga: lo escrito se vuelve a leer igual", () => {
    const almacen = almacenFalso();
    escribirVinculo(almacen, "abc-123", 4);
    expect(leerVinculo(almacen)).toEqual({ id: "abc-123", revision: 4 });
  });

  it("olvidar el vínculo borra la clave", () => {
    const almacen = almacenFalso();
    escribirVinculo(almacen, "abc-123", 4);
    escribirVinculo(almacen, null);
    expect(almacen.datos.has(CLAVE_VINCULO_NUBE)).toBe(false);
    expect(leerVinculo(almacen)).toEqual({ id: null });
  });

  it("sin vínculo guardado no hay plano de la cuenta", () => {
    expect(leerVinculo(almacenFalso())).toEqual({ id: null });
  });

  it("un vínculo dañado o con datos raros se ignora", () => {
    for (const valor of ["{no es json", "null", "42", '{"id":""}', '{"id":7}', '[]'])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: valor }))).toEqual({ id: null });
    expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: '{"id":"x","revision":"3"}' }))).toEqual({ id: "x", revision: undefined });
  });

  it("el envío pendiente sobrevive a una recarga; si está dañado se descarta", () => {
    const almacen = almacenFalso();
    const id = crypto.randomUUID();
    escribirVinculo(almacen, null, undefined, { id, huellas: ["h"], cuenta: "c" });
    expect(leerVinculo(almacen)).toEqual({ id: null, pendiente: { id, huellas: ["h"], cuenta: "c" } });
    escribirVinculo(almacen, "abc", 2, { id: "abc", huellas: ["h"] });
    expect(leerVinculo(almacen)).toEqual({ id: "abc", revision: 2, pendiente: { id: "abc", huellas: ["h"] } });
    for (const pendiente of [7, {}, { id: "otro", huellas: ["h"] }, { id: "abc", huellas: [] }, { id: "abc", huellas: [3] }])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: JSON.stringify({ id: "abc", revision: 2, pendiente }) }))).toEqual({ id: "abc", revision: 2 });
    for (const pendiente of [{ id: "no-uuid", huellas: ["h"], cuenta: "c" }, { id, huellas: ["h"] }])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: JSON.stringify({ id: null, pendiente }) }))).toEqual({ id: null });
  });

  it("si el navegador rechaza guardar, no se cae", () => {
    const almacen = { ...almacenFalso(), setItem: () => { throw new Error("cuota llena"); } };
    expect(() => escribirVinculo(almacen, "abc", 1)).not.toThrow();
  });
});

describe("guardar cuando se pierde la respuesta", () => {
  interface Fila { nombre: string; contenido: any; revision?: number }
  /** Servidor de mentira con las reglas de FastAPI. `conRevision: false` imita al de Node. */
  let filas: Map<string, Fila>;
  let cuenta: string | null;
  let conRevision: boolean;
  /** Qué hacer con cada escritura, en orden: «antes» no llega, «después» llega y se pierde la respuesta, número = estado sin guardar. */
  let cortes: ("antes" | "despues" | "ok" | number)[];
  let escrituras: string[];
  let almacen: ReturnType<typeof almacenFalso>;

  // Como Jsonb: devuelve las claves en otro orden.
  const alReves = (v: any): any => Array.isArray(v) ? v.map(alReves)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, alReves(x)])) : v;
  const deMas = (id: string) => `${cuenta}/${id}`;
  const ultimo = () => [...filas.values()].at(-1)!;

  beforeEach(() => {
    filas = new Map(); cuenta = "ana"; conRevision = true; cortes = []; escrituras = []; almacen = almacenFalso();
    vi.stubGlobal("fetch", async (ruta: string, { method, body }: { method: string; body?: string }) => {
      const responder = (estado: number, datos: unknown) => new Response(JSON.stringify(datos), { status: estado });
      if (!cuenta) return responder(401, { error: "Inicia sesión." });
      if (ruta === "/api/auth/yo") return responder(200, { usuario: { usuario: cuenta, creado: "" } });
      const datos = body ? JSON.parse(body) : {};
      const id = ruta.split("/")[3] ?? datos.id ?? crypto.randomUUID();
      const clave = deMas(id);
      const fila = filas.get(clave);
      const meta = (f: Fila) => ({ id, nombre: f.nombre, revision: f.revision });
      if (method === "GET") return fila ? responder(200, { documento: meta(fila), contenido: alReves(fila.contenido) }) : responder(404, {});
      const corte = cortes.shift() ?? "ok";
      escrituras.push(method);
      if (corte === "antes") throw new TypeError("sin red");
      if (typeof corte === "number") return responder(corte, { error: "no" });
      let respuesta: Response;
      const igual = fila && await huellaPlano(fila.nombre, fila.contenido) === await huellaPlano(datos.nombre, datos.contenido);
      if (method === "POST" ? fila : conRevision && fila?.revision !== datos.revision) {
        const repetido = igual && (method === "POST" || fila!.revision === datos.revision + 1);
        respuesta = repetido ? responder(200, { documento: meta(fila!) }) : responder(409, { error: "conflicto" });
      } else if (method === "PUT" && !fila) respuesta = responder(404, {});
      else {
        const nueva: Fila = { nombre: datos.nombre, contenido: datos.contenido, ...(conRevision ? { revision: (fila?.revision ?? 0) + 1 } : {}) };
        filas.set(clave, nueva);
        respuesta = responder(200, { documento: meta(nueva) });
      }
      if (corte === "despues") throw new TypeError("respuesta perdida");
      return respuesta;
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  /** Cada guardado relee el vínculo, como si la página se hubiera recargado. */
  const plano = (notas: string) => ({ version: 2, notas, b: { y: 1, x: -0.65 } });
  const anotar = (v: { id: string | null; revision?: number; pendiente?: any }) => escribirVinculo(almacen, v.id, v.revision, v.pendiente);
  /** Cada guardado relee el vínculo compartido. `pestana` distingue pestañas del mismo navegador. */
  const guardar = (notas: string, nombre = "Ensayo", pestana = "p1") =>
    guardarEnNube(() => leerVinculo(almacen), nombre, plano(notas), anotar, pestana);
  /** Una pestaña que leyó el vínculo antes (evento «storage») y guarda ahora. */
  const enOtraPestana = (notas: string, nombre = "Ensayo") => guardarEnNube(leerVinculo(almacen), nombre, plano(notas), anotar, "p2");
  const ajena = (notas: string) => { const f = ultimo(); f.contenido = { ...f.contenido, notas }; f.revision! += 1; };

  it("anota el envío antes de hacerlo y solo guarda huellas", async () => {
    cortes = ["antes"];
    await expect(guardar("secreto")).rejects.toThrow();
    const texto = almacen.datos.get(CLAVE_VINCULO_NUBE)!;
    expect(leerVinculo(almacen)).toMatchObject({ id: null, pendiente: { huellas: [expect.stringMatching(/^[0-9a-f]{64}$/)] } });
    expect(texto).not.toContain("secreto");
    expect(texto).not.toContain('"ana"');
  });

  it.each(["antes", "despues"] as const)("alta cortada %s de llegar: reintentar deja un solo plano", async corte => {
    cortes = [corte];
    await expect(guardar("a")).rejects.toThrow();
    await guardar("a");
    expect([...filas.values()]).toMatchObject([{ revision: 1, contenido: { notas: "a" } }]);
    expect(leerVinculo(almacen)).toEqual({ id: expect.any(String), revision: 1 });
  });

  it.each([["antes", 1], ["despues", 2]] as const)("alta cortada %s de llegar y editada: un plano en la revisión %d", async (corte, revision) => {
    cortes = [corte];
    await expect(guardar("a")).rejects.toThrow();
    await guardar("b");
    expect([...filas.values()]).toMatchObject([{ revision, contenido: { notas: "b" } }]);
  });

  it.each([["antes", 2, 2], ["despues", 2, 3]] as const)("cambio cortado %s de llegar: se reconcilia", async (corte, igual, editado) => {
    for (const [notas, esperada] of [["b", igual], ["c", editado]] as const) {
      filas.clear(); almacen = almacenFalso();
      await guardar("a");
      cortes = [corte];
      await expect(guardar("b")).rejects.toThrow();
      await guardar(notas);
      expect([...filas.values()]).toMatchObject([{ revision: esperada, contenido: { notas } }]);
    }
  });

  it("varios fallos seguidos con ediciones no duplican ni dan conflicto falso", async () => {
    cortes = ["despues", "despues", "antes", "ok"];
    for (const notas of ["a", "b", "c"]) await expect(guardar(notas)).rejects.toThrow();
    await guardar("d");
    expect([...filas.values()]).toMatchObject([{ revision: 3, contenido: { notas: "d" } }]);
  });

  it("un envío que llega tarde también se reconoce como propio", async () => {
    await guardar("a");
    const envio = { ...ultimo(), contenido: { version: 2, notas: "b", b: { y: 1, x: -0.65 } }, revision: 2 };
    cortes = ["antes", 409];
    await expect(guardar("b")).rejects.toThrow();
    await expect(guardar("c")).rejects.toThrow(); // «b» se aplicó justo antes que «c»
    filas.set([...filas.keys()][0], envio);
    await guardar("c");
    expect(ultimo()).toMatchObject({ revision: 3, contenido: { notas: "c" } });
  });

  it("si otra persona cambió el plano, hay conflicto y no se pisa", async () => {
    await guardar("a");
    for (const corte of ["antes", "despues"] as const) {
      const actual = leerVinculo(almacen);
      cortes = [corte];
      await expect(guardar("mio " + corte)).rejects.toThrow();
      ajena("ajeno");
      escrituras = [];
      for (const notas of ["mio " + corte, "mio editado"]) await expect(guardar(notas)).rejects.toMatchObject({ estado: 409 });
      expect(escrituras).toEqual([]);
      expect(ultimo().contenido.notas).toBe("ajeno");
      escribirVinculo(almacen, actual.id, ultimo().revision); // abre la versión del servidor
    }
  });

  it("conflicto en un alta que otra persona del equipo ya cambió", async () => {
    cortes = ["despues"];
    await expect(guardar("a")).rejects.toThrow();
    ajena("ajeno");
    await expect(guardar("b")).rejects.toMatchObject({ estado: 409 });
    expect([...filas.values()]).toMatchObject([{ contenido: { notas: "ajeno" } }]);
  });

  it("un rechazo claro del servidor no deja pendiente; un fallo suyo sí", async () => {
    await guardar("a");
    cortes = [422, 503];
    await expect(guardar("b")).rejects.toMatchObject({ estado: 422 });
    expect(leerVinculo(almacen).pendiente).toBeUndefined();
    await expect(guardar("b")).rejects.toMatchObject({ estado: 503 });
    expect(leerVinculo(almacen).pendiente).toBeDefined();
  });

  it("otra cuenta no hereda el ID del alta pendiente ni toca el plano de la primera", async () => {
    cortes = ["despues"];
    await expect(guardar("de ana")).rejects.toThrow();
    const suya = [...filas.keys()][0];
    cuenta = null;
    await expect(guardar("x")).rejects.toMatchObject({ estado: 401 });
    cuenta = "luis";
    const { id } = await guardar("de luis");
    expect(suya).not.toContain(id);
    cuenta = "ana";
    await expect(guardar("de luis, editado")).rejects.toMatchObject({ estado: 409 });
    expect(filas.get(suya)).toMatchObject({ revision: 1, contenido: { notas: "de ana" } });
  });

  describe("dos pestañas del mismo navegador", () => {
    it("la segunda no reemplaza un cambio de la primera cuya respuesta se perdió", async () => {
      await guardar("a");
      cortes = ["despues"];
      await expect(guardar("b")).rejects.toThrow();
      await expect(enOtraPestana("vieja")).rejects.toMatchObject({ estado: 409 });
      expect(ultimo()).toMatchObject({ revision: 2, contenido: { notas: "b" } });
      // La primera sigue reconociendo su envío después del rechazo de la segunda.
      await guardar("c");
      expect([...filas.values()]).toMatchObject([{ revision: 3, contenido: { notas: "c" } }]);
    });

    it("tras recargar con la versión de la primera, la segunda la confirma sin escribir otra", async () => {
      await guardar("a");
      cortes = ["despues"];
      await expect(guardar("b")).rejects.toThrow();
      await enOtraPestana("b");
      expect([...filas.values()]).toMatchObject([{ revision: 2, contenido: { notas: "b" } }]);
      expect(leerVinculo(almacen)).toEqual({ id: expect.any(String), revision: 2 });
    });

    it("la segunda no adopta un alta perdida de la primera con otro contenido", async () => {
      cortes = ["despues"];
      await expect(guardar("de la primera")).rejects.toThrow();
      await expect(enOtraPestana("de la segunda")).rejects.toMatchObject({ estado: 409 });
      expect([...filas.values()]).toMatchObject([{ revision: 1, contenido: { notas: "de la primera" } }]);
      await guardar("de la primera, editado");
      expect([...filas.values()]).toMatchObject([{ revision: 2, contenido: { notas: "de la primera, editado" } }]);
    });

    it("un alta de la primera que no llegó: la segunda guarda con el mismo ID", async () => {
      cortes = ["antes"];
      await expect(guardar("a")).rejects.toThrow();
      const { pendiente } = leerVinculo(almacen);
      await enOtraPestana("b");
      expect([...filas.values()]).toMatchObject([{ revision: 1, contenido: { notas: "b" } }]);
      expect(leerVinculo(almacen).id).toBe(pendiente!.id);
    });

    it("el primer guardado a la vez en dos pestañas crea un solo plano", async () => {
      await Promise.all([guardar("a", "Ensayo", "p1"), guardar("a", "Ensayo", "p2")]);
      expect(filas.size).toBe(1);
    });
  });

  it("con el servidor de Node, sin revisiones, tampoco duplica", async () => {
    conRevision = false;
    cortes = ["despues", "ok", "despues", "ok"];
    await expect(guardar("a")).rejects.toThrow();
    await guardar("b");
    await expect(guardar("c")).rejects.toThrow();
    await guardar("d");
    expect([...filas.values()]).toMatchObject([{ contenido: { notas: "d" } }]);
  });

  it("guarda la versión del momento del clic aunque se siga editando", async () => {
    const plano = { version: 2, notas: "clic" };
    const espera = guardarEnNube({ id: null }, "Ensayo", plano, () => undefined);
    plano.notas = "después";
    await espera;
    expect(ultimo().contenido.notas).toBe("clic");
  });

  it("sin cálculo de huellas (http en la red local) guarda como antes", async () => {
    vi.stubGlobal("crypto", { randomUUID: () => "x" });
    const documento = await guardarEnNube({ id: null }, "Ensayo", { notas: "a" }, v => escribirVinculo(almacen, v.id, v.revision, v.pendiente));
    expect(leerVinculo(almacen)).toMatchObject({ id: documento.id, revision: 1 });
  });
});
