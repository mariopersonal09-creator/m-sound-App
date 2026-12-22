import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLAVE_VINCULO_NUBE, escribirVinculo, guardarEnNube, huellaPlano, leerVinculo } from "../../frontend/stage-plot-nube.ts";
import type { ConfirmarNube, VinculoNube } from "../../frontend/stage-plot-nube.ts";

const HUELLA = expect.stringMatching(/^[0-9a-f]{64}$/);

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
    escribirVinculo(almacen, { id: "abc-123", revision: 4 });
    expect(leerVinculo(almacen)).toEqual({ id: "abc-123", revision: 4 });
  });

  it("olvidar el vínculo borra la clave", () => {
    const almacen = almacenFalso();
    escribirVinculo(almacen, { id: "abc-123", revision: 4 });
    escribirVinculo(almacen, { id: null });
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
    escribirVinculo(almacen, { id: null, pendiente: { id, huellas: ["h"], cuenta: "c" } });
    expect(leerVinculo(almacen)).toEqual({ id: null, pendiente: { id, huellas: ["h"], cuenta: "c" } });
    escribirVinculo(almacen, { id: "abc", revision: 2, pendiente: { id: "abc", huellas: ["h"] } });
    expect(leerVinculo(almacen)).toEqual({ id: "abc", revision: 2, pendiente: { id: "abc", huellas: ["h"] } });
    for (const pendiente of [7, {}, { id: "otro", huellas: ["h"] }, { id: "abc", huellas: [] }, { id: "abc", huellas: [3] }])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: JSON.stringify({ id: "abc", revision: 2, pendiente }) }))).toEqual({ id: "abc", revision: 2 });
    for (const pendiente of [{ id: "no-uuid", huellas: ["h"], cuenta: "c" }, { id, huellas: ["h"] }])
      expect(leerVinculo(almacenFalso({ [CLAVE_VINCULO_NUBE]: JSON.stringify({ id: null, pendiente }) }))).toEqual({ id: null });
  });

  it("si el navegador rechaza guardar, no se cae", () => {
    const almacen = { ...almacenFalso(), setItem: () => { throw new Error("cuota llena"); } };
    expect(() => escribirVinculo(almacen, { id: "abc", revision: 1 })).not.toThrow();
  });
});

describe("guardar cuando se pierde la respuesta", () => {
  interface Fila { nombre: string; contenido: any; revision?: number }
  /** Servidor de mentira con las reglas de FastAPI. `conRevision: false` imita al de Node. */
  let filas: Map<string, Fila>;
  let cuenta: string | null;
  /** Miembro → titular del equipo: el miembro guarda en los planos del titular. */
  let equipo: Record<string, string>;
  let conRevision: boolean;
  /** Qué hacer con cada escritura, en orden: «antes» no llega, «después» llega y se pierde la respuesta, número = estado sin guardar. */
  let cortes: ("antes" | "despues" | "ok" | number)[];
  let escrituras: string[];
  let almacen: ReturnType<typeof almacenFalso>;

  // Como Jsonb: devuelve las claves en otro orden.
  const alReves = (v: any): any => Array.isArray(v) ? v.map(alReves)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, alReves(x)])) : v;
  const deMas = (id: string) => `${equipo[cuenta!] ?? cuenta}/${id}`;
  const ultimo = () => [...filas.values()].at(-1)!;

  beforeEach(() => {
    filas = new Map(); cuenta = "ana"; equipo = {}; conRevision = true; cortes = []; escrituras = []; almacen = almacenFalso();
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
      // Como FastAPI y Node: cambiar un plano que no está (borrado, o de otra cuenta) da 404.
      if (method === "PUT" && !fila) respuesta = responder(404, { error: "Documento desconocido." });
      else if (method === "POST" ? fila : conRevision && fila?.revision !== datos.revision) {
        const repetido = igual && (method === "POST" || fila!.revision === datos.revision + 1);
        respuesta = repetido ? responder(200, { documento: meta(fila!) }) : responder(409, { error: "conflicto" });
      } else {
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
  const anotar = (v: VinculoNube) => escribirVinculo(almacen, v);
  /** Cada guardado relee el vínculo compartido. `pestana` distingue pestañas del mismo navegador. */
  const guardar = (notas: string, nombre = "Ensayo", pestana = "p1", confirmar?: ConfirmarNube) =>
    guardarEnNube(() => leerVinculo(almacen), nombre, plano(notas), anotar, pestana, confirmar);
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
    expect(leerVinculo(almacen)).toEqual({ id: expect.any(String), revision: 1, cuenta: HUELLA });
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
      escribirVinculo(almacen, { ...actual, revision: ultimo().revision, pendiente: undefined }); // abre la versión del servidor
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

  /** Anota cada pregunta y contesta siempre lo mismo. */
  const responder = (si: boolean) => {
    const preguntas: string[] = [];
    return Object.assign((motivo: string) => (preguntas.push(motivo), si), { preguntas });
  };
  const deCuenta = (quien: string) => [...filas.entries()].filter(([clave]) => clave.startsWith(quien + "/")).map(([, f]) => f);

  describe("el plano vinculado ya no está", () => {
    it("borrado desde Mi cuenta: pregunta; si no, no escribe ni cambia el vínculo", async () => {
      await guardar("a");
      const antes = leerVinculo(almacen);
      filas.clear(); // «Borrar» en Mi cuenta
      escrituras = [];
      const no = responder(false);
      await expect(guardar("b", "Ensayo", "p1", no)).rejects.toThrow(/No se guardó en tu cuenta/);
      await expect(guardar("b")).rejects.toThrow(/No se guardó en tu cuenta/); // sin quien conteste, tampoco
      expect([no.preguntas, escrituras, filas.size]).toEqual([["borrado"], ["PUT", "PUT"], 0]);
      expect(leerVinculo(almacen)).toEqual(antes);
    });

    it("borrado desde Mi cuenta: si acepta, se guarda como plano nuevo con otro ID", async () => {
      const { id: viejo } = await guardar("a");
      filas.clear();
      const si = responder(true);
      const nuevo = await guardar("b", "Ensayo", "p1", si);
      expect([si.preguntas, nuevo.comoNuevo, nuevo.revision]).toEqual([["borrado"], "borrado", 1]);
      expect(nuevo.id).not.toBe(viejo);
      expect([...filas.values()]).toMatchObject([{ revision: 1, contenido: { notas: "b" } }]);
      expect(leerVinculo(almacen)).toEqual({ id: nuevo.id, revision: 1, cuenta: HUELLA });
      // El siguiente guardado ya es normal.
      expect(await guardar("c", "Ensayo", "p1", si)).not.toHaveProperty("comoNuevo");
      expect(si.preguntas).toHaveLength(1);
    });

    it("un cambio sin respuesta cuyo plano se borró después también pregunta", async () => {
      await guardar("a");
      cortes = ["antes"];
      await expect(guardar("b")).rejects.toThrow();
      filas.clear();
      const si = responder(true);
      expect((await guardar("c", "Ensayo", "p1", si)).comoNuevo).toBe("borrado");
      expect([...filas.values()]).toMatchObject([{ revision: 1, contenido: { notas: "c" } }]);
    });

    it("en un equipo, si la titular lo borra, quien edita recibe la pregunta y no lo recrea solo", async () => {
      equipo = { luis: "ana" };
      cuenta = "luis";
      await guardar("del equipo");
      expect(deCuenta("ana")).toHaveLength(1);
      filas.clear(); // la titular lo borra
      await expect(guardar("editado")).rejects.toThrow(/No se guardó/);
      expect(filas.size).toBe(0);
      const si = responder(true);
      expect((await guardar("editado", "Ensayo", "p1", si)).comoNuevo).toBe("borrado");
      expect(deCuenta("ana")).toMatchObject([{ revision: 1, contenido: { notas: "editado" } }]);
    });

    it("un vínculo viejo sin cuenta: si es de esta cuenta guarda y lo marca; si no, pregunta", async () => {
      const { id } = await guardar("a");
      escribirVinculo(almacen, { id, revision: 1 }); // como lo dejaba la versión anterior
      await guardar("b");
      expect(leerVinculo(almacen)).toEqual({ id, revision: 2, cuenta: HUELLA });
      escribirVinculo(almacen, { id, revision: 2 });
      cuenta = "luis";
      const no = responder(false);
      await expect(guardar("de luis", "Ensayo", "p1", no)).rejects.toThrow(/No se guardó/);
      expect(no.preguntas).toEqual(["desconocido"]);
      expect(deCuenta("ana")).toMatchObject([{ revision: 2, contenido: { notas: "b" } }]);
      expect(deCuenta("luis")).toEqual([]);
    });
  });

  describe("otra cuenta en el mismo navegador", () => {
    it("no copia el plano de la primera sin preguntar ni la toca", async () => {
      const { id } = await guardar("de ana");
      cuenta = null;
      await expect(guardar("x")).rejects.toMatchObject({ estado: 401 });
      cuenta = "luis";
      escrituras = [];
      const no = responder(false);
      await expect(guardar("de luis", "Ensayo", "p1", no)).rejects.toThrow(/No se guardó/);
      expect([no.preguntas, escrituras]).toEqual([["otraCuenta"], []]);
      expect(leerVinculo(almacen)).toMatchObject({ id, revision: 1 });
      const si = responder(true);
      const suyo = await guardar("de luis", "Ensayo", "p1", si);
      expect([si.preguntas, suyo.comoNuevo]).toEqual([["otraCuenta"], "otraCuenta"]);
      expect(suyo.id).not.toBe(id);
      expect(deCuenta("ana")).toMatchObject([{ revision: 1, contenido: { notas: "de ana" } }]);
      expect(deCuenta("luis")).toMatchObject([{ revision: 1, contenido: { notas: "de luis" } }]);
      expect(almacen.datos.get(CLAVE_VINCULO_NUBE)).not.toMatch(/"(ana|luis)"/);
    });

    it("ida y vuelta: cada cuenta sigue con su plano, sin duplicados ni más preguntas", async () => {
      const { id: deAna } = await guardar("a");
      cuenta = "luis";
      const si = responder(true);
      const { id: deLuis } = await guardar("b", "Ensayo", "p1", si);
      cuenta = "ana";
      expect(await guardar("c", "Ensayo", "p1", si)).toMatchObject({ id: deAna, revision: 2 });
      cuenta = "luis";
      expect(await guardar("d", "Ensayo", "p1", si)).toMatchObject({ id: deLuis, revision: 2 });
      expect(si.preguntas).toEqual(["otraCuenta"]);
      expect([deCuenta("ana").length, deCuenta("luis").length]).toEqual([1, 1]);
      expect(Object.values(leerVinculo(almacen).otras!)).toEqual([{ id: deAna, revision: 2 }]);
    });

    it("un alta de la primera sin respuesta no pasa a la segunda; al volver, la primera la reconoce", async () => {
      cortes = ["despues"];
      await expect(guardar("de ana")).rejects.toThrow();
      const suya = [...filas.keys()][0];
      cuenta = "luis";
      await expect(guardar("de luis")).rejects.toThrow(/No se guardó/);
      const { id } = await guardar("de luis", "Ensayo", "p1", responder(true));
      expect(suya).not.toContain(id);
      cuenta = "ana";
      const no = responder(false);
      await guardar("de ana", "Ensayo", "p1", no);
      expect(no.preguntas).toEqual([]);
      expect(deCuenta("ana")).toMatchObject([{ revision: 1, contenido: { notas: "de ana" } }]);
      expect(filas.size).toBe(2);
    });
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
      expect(leerVinculo(almacen)).toEqual({ id: expect.any(String), revision: 2, cuenta: HUELLA });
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

  describe("dos pestañas que ya guardaron (fallo 19)", () => {
    /** Una pestaña con su propio vínculo, como `conectarNube`. */
    const pestana = (nombre: string) => {
      let visto = leerVinculo(almacen);
      return async (notas: string, confirmar?: ConfirmarNube) => {
        const inicial = visto;
        return guardarEnNube(() => leerVinculo(almacen), "Ensayo", plano(notas), (v, deshacer) => {
          anotar(v);
          visto = deshacer ? inicial : v;
        }, nombre, confirmar, () => inicial);
      };
    };
    const textos = () => [...filas.values()].map(f => f.contenido.notas);

    it("la segunda no reemplaza lo que guardó la primera: pregunta, y cada una sigue con su plano", async () => {
      await guardar("a");
      const a = pestana("p1"), b = pestana("p2"), no = responder(false), si = responder(true);
      await a("de A");
      for (let i = 0; i < 2; i++) await expect(b("de B", no)).rejects.toThrow(/No se guardó/);
      expect([no.preguntas, textos()]).toEqual([["otraPestana", "otraPestana"], ["de A"]]);
      expect((await b("de B", si)).comoNuevo).toBe("otraPestana");
      expect(textos()).toEqual(["de A", "de B"]);
      await a("de A 2", no);
      await b("de B 2", no);
      expect(textos()).toEqual(["de A 2", "de B 2"]);
      expect(no.preguntas).toHaveLength(2);
    });

    it("un rechazo del servidor no hace olvidar que estaba atrasada", async () => {
      await guardar("a");
      const a = pestana("p1"), b = pestana("p2"), no = responder(false);
      await a("de A");
      cortes = [422];
      await expect(b("de B", responder(true))).rejects.toMatchObject({ estado: 422 });
      await expect(b("de B", no)).rejects.toThrow(/No se guardó/);
      expect(textos()).toEqual(["de A"]);
    });

    it("con el mismo contenido confirma sin preguntar ni escribir", async () => {
      await guardar("a");
      const a = pestana("p1"), b = pestana("p2"), no = responder(false);
      await a("igual");
      escrituras = [];
      await b("igual", no);
      expect([no.preguntas, escrituras]).toEqual([[], []]);
    });

    it("primer guardado a la vez: iguales dejan un plano; distintos no se pisan", async () => {
      const no = responder(false);
      await Promise.all([pestana("p1")("igual", no), pestana("p2")("igual", no)]);
      expect(filas.size).toBe(1);
      filas.clear(); almacen = almacenFalso();
      const a = pestana("p1"), b = pestana("p2");
      await a("de A", no);
      await expect(b("de B", no)).rejects.toThrow(/No se guardó/);
      expect(textos()).toEqual(["de A"]);
    });

    it("si la otra pestaña empezó otro plano, esta sigue actualizando el suyo", async () => {
      await guardar("a");
      const b = pestana("p2"), no = responder(false);
      anotar({ id: null }); // «Nuevo plano» en la primera
      await pestana("p1")("otro plano", no);
      await b("a, editado", no);
      expect([textos(), no.preguntas]).toEqual([["a, editado", "otro plano"], []]);
    });
  });

  describe("por http desde otro equipo, sin crypto.subtle ni randomUUID (fallo 18)", () => {
    beforeEach(() => {
      const real = globalThis.crypto;
      vi.stubGlobal("crypto", { getRandomValues: (a: Uint8Array<ArrayBuffer>) => real.getRandomValues(a) });
    });

    it("un alta sin respuesta no se duplica al reintentar", async () => {
      cortes = ["despues"];
      await expect(guardar("a")).rejects.toThrow();
      await guardar("a");
      await guardar("b");
      expect([...filas.values()]).toMatchObject([{ revision: 2, contenido: { notas: "b" } }]);
    });

    it("tampoco recrea sin preguntar un plano borrado", async () => {
      await guardar("a");
      filas.clear();
      await expect(guardar("b")).rejects.toThrow(/No se guardó/);
      expect(filas.size).toBe(0);
      expect((await guardar("b", "Ensayo", "p1", responder(true))).comoNuevo).toBe("borrado");
    });
  });
});
