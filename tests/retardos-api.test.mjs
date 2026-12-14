import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { createServer } from "node:http";
import { atenderApi } from "../backend/retardos.mjs";
import { alinearEscenario, reproducirRetardoAB } from "../compartido/core/escenario_motor.ts";

const ejemplo = JSON.parse(readFileSync(new URL("../escenarios/10m-frente-a-13-43m.msound.json", import.meta.url), "utf8"));
const servidor = createServer((req, res) => atenderApi(req, res, new URL(req.url, "http://localhost")));
let ruta;

before(async () => {
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  ruta = `http://127.0.0.1:${servidor.address().port}/api/v1/retardos/alinear`;
});
after(() => new Promise(resolve => servidor.close(resolve)));

function enviar(datos, consulta = "") {
  return fetch(ruta + consulta, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: typeof datos === "string" ? datos : JSON.stringify(datos),
  });
}

test("10 m y 13,43 m coinciden con el motor y se conserva el efecto en R2", async () => {
  const respuesta = await enviar(ejemplo);
  assert.equal(respuesta.status, 200);
  const { propuesta, resultado, unidades } = await respuesta.json();
  assert.equal(unidades.tiempo, "s");
  assert.deepEqual(propuesta, alinearEscenario(ejemplo, "r1"));
  assert.deepEqual(resultado, reproducirRetardoAB(propuesta));
  assert.ok(Math.abs(resultado.ajustes[0].anadido - 0.01) < 1e-12);
  assert.equal(resultado.ajustes[1].anadido, 0);
  assert.ok(resultado.filas[0].empateDespues);
  assert.ok(Math.abs(resultado.filas[1].despues.separacion - 0.01) < 1e-12);
});

test("el receptor solicitado prevalece y se recalcula B a partir de A", async () => {
  const { propuesta, resultado } = await (await enviar(ejemplo, "?receptorId=r2")).json();
  assert.deepEqual(propuesta, alinearEscenario(ejemplo, "r2"));
  assert.ok(resultado.filas[1].empateDespues);
  assert.ok(resultado.ajustes.every(a => Math.abs(a.anadido) < 1e-12));
});

test("sin B previa, con las distancias invertidas y latencia propia", async () => {
  const e = structuredClone(ejemplo);
  delete e.variantes.B;
  const [a, b] = e.variantes.A.fuentes;
  a.posicion.x = -13.43;
  b.posicion.x = 10;
  b.latenciaPropia = 0.002;
  b.origenLatencia = "medicion";
  const { resultado } = await (await enviar(e)).json();
  assert.equal(resultado.ajustes[0].anadido, 0);
  assert.ok(Math.abs(resultado.ajustes[1].anadido - 0.008) < 1e-12);
});

test("errores de transporte y validación se devuelven en JSON", async () => {
  const respuestas = [
    [await fetch(ruta), 405],
    [await fetch(ruta, { method: "POST", body: "{}" }), 415],
    [await enviar("{"), 400],
    [await enviar(" ".repeat(1024 * 1024 + 1)), 413],
    [await enviar({ ...ejemplo, version: 99 }), 422],
    [await enviar(ejemplo, "?receptorId=desconocido"), 422],
  ];
  for (const [respuesta, estado] of respuestas) {
    assert.equal(respuesta.status, estado);
    assert.ok((await respuesta.json()).errores.length);
  }
});
