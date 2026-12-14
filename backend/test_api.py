import json
import os
import secrets
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
from uuid import uuid4

import psycopg
from fastapi.testclient import TestClient

from .api import RAIZ, api
from .respaldo import comprobar, restaurar


def ejemplo(nombre):
    return json.loads((RAIZ / "escenarios" / (nombre + ".msound.json")).read_text("utf8"))


class Pruebas(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(api)
        self.addCleanup(self.cliente.close)

    def test_mapa(self):
        datos = ejemplo("ocho-cajas")
        for modo in ["coherente", "incoherente"]:
            datos["analisis"]["modoSuma"] = modo
            self.comparar(datos)

    def test_arreglos_y_bandas(self):
        datos = ejemplo("p3-recta-frente-a-j")
        self.comparar(datos)
        datos["analisis"]["espectro"]["excitacion"] = "blanca"
        self.comparar(datos, "B")
        datos["analisis"]["modoSuma"] = "incoherente"
        self.comparar(datos, "B")
        cajas = ejemplo("ocho-cajas")
        cajas["analisis"]["espectro"] = datos["analisis"]["espectro"]
        cajas["audiencia"][0]["malla"].update(xMin=-1, xMax=1, yMin=3, yMax=6, paso=1)
        for modo in ["coherente", "incoherente"]:
            cajas["analisis"]["modoSuma"] = modo
            self.comparar(cajas)
        datos["analisis"].update(modoSuma="coherente", espectro={"tipo": "frecuencia", "frecuencia": 2000})
        self.comparar(datos, "B")

    def comparar(self, datos, variante="A"):
        respuesta = self.cliente.post("/api/v1/mapas?variante=" + variante, json=datos)
        self.assertEqual(respuesta.status_code, 200, respuesta.text[:160])
        mapa = respuesta.json()
        script = """
            import { mapaLocal } from './compartido/core/escenario_mapa.ts';
            import { readFileSync } from 'node:fs';
            console.log(JSON.stringify(mapaLocal(JSON.parse(readFileSync(0,'utf8')), process.argv[1])));
        """
        local = json.loads(subprocess.check_output(
            ["node", "--input-type=module", "-e", script, variante], cwd=RAIZ,
            input=json.dumps(datos), encoding="utf8",
        ))
        self.assertEqual(mapa["espectro"], local["espectro"])
        if mapa["espectro"]["tipo"] == "banda":
            self.assertTrue(all(f is None for f in mapa["faseRad"]))
        self.assertEqual(mapa["xs"], local["xs"])
        self.assertEqual(mapa["ys"], local["ys"])
        diferencia = max(abs(a-b) for a, b in zip(mapa["niveles"], local["niveles"], strict=True))
        print(variante, datos["analisis"]["modoSuma"], "error máximo en dB", diferencia)
        self.assertLess(diferencia, 1e-7)
    def test_excepciones(self):
        datos = ejemplo("p2-dos-cajas")
        datos["audiencia"][0]["malla"].update(xMin=-2, xMax=0, yMin=0, yMax=1, paso=1)
        for fuente in datos["variantes"]["A"]["fuentes"]:
            fuente["acustica"]["nivelEje"] = -10000
        mapa = self.cliente.post("/api/v1/mapas", json=datos).json()
        self.assertIsNone(mapa["niveles"][0])
        self.assertEqual(mapa["niveles"][1], "nulo")

    def test_retardos(self):
        datos = ejemplo("10m-frente-a-13-43m")
        ruta = "/api/v1/retardos/alinear"
        res = self.cliente.post(ruta, json=datos)
        self.assertAlmostEqual(res.json()["resultado"]["ajustes"][0]["anadido"], 0.01)
        self.assertEqual(self.cliente.post(ruta + "?receptorId=otro", json=datos).status_code, 422)
        self.assertEqual(self.cliente.post(ruta, json=ejemplo("ocho-cajas")).status_code, 422)
        self.assertEqual(self.cliente.post("/api/v1/mapas", json=datos).status_code, 422)

    def test_paridad_retardos(self):
        datos = ejemplo("10m-frente-a-13-43m")
        del datos["variantes"]["B"]
        script = """
            import { calcularRetardos } from './backend/retardos.mjs';
            import { readFileSync } from 'node:fs';
            console.log(JSON.stringify(calcularRetardos(JSON.parse(readFileSync(0,'utf8')), process.argv[1])));
        """
        for receptor in ["r1", "r2", "r1"]:
            if receptor == "r2":
                datos["variantes"]["A"]["fuentes"][0].update(latenciaPropia=0.002, origenLatencia="medicion")
            local = json.loads(subprocess.check_output(
                ["node", "--input-type=module", "-e", script, receptor], cwd=RAIZ,
                input=json.dumps(datos), encoding="utf8"))
            remoto = self.cliente.post("/api/v1/retardos/alinear?receptorId="+receptor, json=datos).json()
            self.assertEqual(remoto.pop("motor"), "python")
            self.assertEqual(remoto, local)

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_proyectos(self):
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        ruta = "/api/v1/proyectos"
        datos = ejemplo("10m-frente-a-13-43m")
        with patch.dict(os.environ, MSOUND_DATABASE_URL=dsn), psycopg.connect(dsn) as db:
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))

            def acceso(editor, dias):
                clave = secrets.token_urlsafe(32)
                db.execute(
                    "INSERT INTO msound_usuarios VALUES (%s,%s,%s,now() + %s * interval '1 day')",
                    (uuid4(), sha256(clave.encode()).digest(), editor, dias),
                )
                db.commit()
                return {"Authorization": "Bearer " + clave}

            editor, lector, vencido = acceso(True, 1), acceso(False, 1), acceso(True, -1)

            def guardar(cabecera, revision):
                return self.cliente.put(ruta, params={"revision": revision}, headers=cabecera, json=datos)

            self.assertEqual(guardar({}, 0).status_code, 401)
            self.assertEqual(guardar(lector, 0).status_code, 403)
            self.assertEqual(guardar(vencido, 0).status_code, 403)
            self.assertEqual(guardar(editor, 0).json()["revision"], 1)
            self.assertEqual(guardar(editor, 0).status_code, 409)
            self.assertEqual(guardar(editor, 1).json()["revision"], 2)
            self.assertEqual(guardar(editor, 1).status_code, 409)
            self.assertEqual(self.cliente.get(ruta, headers=lector).json(), {"proyectos": []})
            self.assertEqual(self.cliente.get(ruta, headers=editor).json()["proyectos"], [
                {"id": datos["id"], "nombre": datos["nombre"], "revision": 2}
            ])
            params = {"id": datos["id"]}
            self.assertEqual(self.cliente.get(ruta, params=params, headers=lector).status_code, 404)
            actual = self.cliente.get(ruta, params=params, headers=editor).json()
            self.assertEqual(actual, {"escenario": datos, "revision": 2})

            def identificador(headers):
                huella = sha256(headers["Authorization"].split()[1].encode()).digest()
                return db.execute("SELECT id FROM msound_usuarios WHERE huella=%s", (huella,)).fetchone()[0]

            colaborador = acceso(True, 1)
            for miembro in [lector, colaborador]:
                db.execute("INSERT INTO msound_equipos VALUES (%s,%s)",
                           (identificador(miembro), identificador(editor)))
            db.commit()
            self.assertEqual(self.cliente.get(ruta, params=params, headers=lector).json(), actual)
            self.assertEqual(guardar(lector, 2).status_code, 403)
            with TemporaryDirectory() as carpeta, patch.dict(os.environ, MSOUND_BACKUP_DIR=carpeta):
                self.assertTrue(guardar(colaborador, 2).json()["respaldo"])
                self.assertEqual(guardar(editor, 2).status_code, 409)
                archivo, = Path(carpeta).glob("auto-*.zip")
                comprobar(archivo)
                with self.assertRaises(ValueError):
                    restaurar(dsn, archivo)
                esquema = "prueba_" + uuid4().hex
                db.execute(psycopg.sql.SQL("CREATE SCHEMA {}").format(psycopg.sql.Identifier(esquema)))
                db.commit()
                destino = psycopg.conninfo.make_conninfo(dsn, options="-csearch_path=" + esquema)
                try:
                    restaurar(destino, archivo)
                    with patch.dict(os.environ, MSOUND_DATABASE_URL=destino):
                        recuperado = self.cliente.get(ruta, params=params, headers=lector).json()
                        self.assertEqual(recuperado, {"escenario": datos, "revision": 3})
                        self.assertEqual(guardar(lector, 3).status_code, 403)
                finally:
                    db.execute(psycopg.sql.SQL("DROP SCHEMA {} CASCADE").format(psycopg.sql.Identifier(esquema)))

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_cuenta_y_planos(self):
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        with psycopg.connect(dsn) as db:
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))
        with TemporaryDirectory() as carpeta, patch.dict(os.environ, MSOUND_DATABASE_URL=dsn, MSOUND_BACKUP_DIR=carpeta):
            datos = dict(usuario=uuid4().hex, contrasena=secrets.token_urlsafe())
            c = self.cliente
            self.assertEqual(c.post("/api/auth/registro", json=datos, headers={"Origin":"https://otro.test"}).status_code, 403)
            self.assertEqual(c.post("/api/auth/registro", json=datos).status_code, 201)
            self.assertEqual(c.get("/api/auth/yo").json()["usuario"]["usuario"], datos["usuario"])
            plano = {"contenido": {"formato": "msound-stage-plot", "version": 2}, "nombre": "Ensayo"}
            alta = c.post("/api/planos", json=plano).json()
            self.assertTrue(alta["respaldo"])
            ruta = "/api/planos/" + alta["documento"]["id"]
            plano["revision"] = 1
            self.assertEqual(c.put(ruta, json=plano).json()["documento"]["revision"], 2)
            self.assertEqual(c.put(ruta, json=plano).status_code, 409)
            e = ejemplo("10m-frente-a-13-43m")
            self.assertEqual(c.post("/api/escenarios", json={"contenido": e}).status_code, 201)
            self.assertEqual(c.get("/api/v1/proyectos").json()["proyectos"][0]["id"],e["id"])
            self.assertEqual(c.get("/api/escenarios/"+e["id"]+"/ab").json()["tipo"],"retardo")
            self.assertEqual(c.post("/api/auth/salir",json={}).status_code,200)
            self.assertEqual(c.get(ruta).status_code,401)
            self.assertEqual(c.post("/api/auth/entrar",json=datos).status_code,200)
            self.assertEqual(c.get(ruta).json()["contenido"],plano["contenido"])
            self.assertEqual(c.delete(ruta+"?revision=1").status_code,409)
            self.assertEqual(c.delete(ruta+"?revision=2").status_code,200)
