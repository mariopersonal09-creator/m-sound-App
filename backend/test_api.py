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
from .web import derivar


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

    def test_calculadoras(self):
        def pedir(ruta, datos, estado=200):
            respuesta = self.cliente.post("/api/calculos/" + ruta, json=datos)
            self.assertEqual(respuesta.status_code, estado, respuesta.text[:200])
            return respuesta.json()

        self.assertAlmostEqual(pedir("velocidad-sonido", {"temperatura": 20})["velocidad"], 343.42, 2)
        onda = pedir("longitud-onda", {"frecuencia": 1000})
        self.assertAlmostEqual(onda["lambda"], 0.343)
        self.assertEqual(onda["procedencia"]["origen"], "modelo_ideal")
        fase = pedir("fase", {"frecuencia": 100, "diferenciaTiempo": 0.0025})
        self.assertAlmostEqual(abs(fase["envueltaGrados"]), 90)
        nivel = {"nivelReferencia": 100, "distanciaReferencia": 1, "distancia": 2, "escala": "calibrada"}
        self.assertAlmostEqual(pedir("spl", nivel)["nivel"], 93.9794, 4)
        punto = lambda nombre, y: {"nombre": nombre, "posicion": {"x": 0, "y": y, "z": 0}}
        retardo = {"fuentes": [punto("PA", 0), punto("Torre", 3.43)], "receptor": punto("Público", 13.43)}
        self.assertEqual(pedir("retardo", retardo)["recibenRetardo"], ["Torre"])
        datos = ejemplo("p3-recta-frente-a-j")
        self.assertEqual(pedir("escenario", {"escenario": datos})["escenario"]["nombre"], datos["nombre"])
        self.assertEqual(pedir("longitud-onda", {"frecuencia": -5}, 422)["campo"], "Frecuencia (Hz)")
        pedir("spl", nivel | {"escala": "x"}, 422)
        pedir("retardo", {"fuentes": "nada"}, 422)
        pedir("fase", [1], 400)

    def test_funciona_sin_node(self):
        from unittest.mock import patch
        with patch("subprocess.Popen", side_effect=AssertionError("La API no debe lanzar procesos")):
            for nombre in ["ocho-cajas", "p3-recta-frente-a-j"]:
                datos = ejemplo(nombre)
                for variante in ["A", "B"]:
                    if variante in datos["variantes"]:
                        res = self.cliente.post("/api/v1/mapas?variante=" + variante, json=datos)
                        self.assertEqual(res.status_code, 200, res.text[:200])
            res = self.cliente.post("/api/v1/retardos/alinear", json=ejemplo("10m-frente-a-13-43m"))
            self.assertEqual(res.status_code, 200, res.text[:200])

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

            def guardar(cabecera, revision, **cambios):
                return self.cliente.put(ruta, params={"revision": revision}, headers=cabecera, json=datos | cambios)

            self.assertEqual(guardar({}, 0).status_code, 401)
            self.assertEqual(guardar(lector, 0).status_code, 403)
            self.assertEqual(guardar(vencido, 0).status_code, 403)
            self.assertEqual(guardar(editor, 0).json()["revision"], 1)
            self.assertEqual(guardar(editor, 0).json()["revision"], 1)  # reenvío: se confirma sin escribir
            self.assertEqual(guardar(editor, 0, nombre="Otro").status_code, 409)
            self.assertEqual(guardar(editor, 1).json()["revision"], 2)
            self.assertEqual(guardar(editor, 1).json()["revision"], 2)
            self.assertEqual(guardar(editor, 1, nombre="Otro").status_code, 409)
            self.assertEqual(guardar(editor, 0).status_code, 409)  # dos revisiones atrás no es un reenvío
            self.assertEqual(guardar(lector, 1).status_code, 403)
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
                self.assertEqual(guardar(editor, 2, nombre="Otro").status_code, 409)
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
            datos = dict(nombreCompleto="Cliente de prueba", usuario=uuid4().hex, contrasena=secrets.token_urlsafe(), correo="cuenta@ejemplo.test")
            c = self.cliente
            self.assertEqual(c.post("/api/auth/registro", json=datos, headers={"Origin":"https://otro.test"}).status_code, 403)
            self.assertEqual(c.post("/api/auth/registro", json=datos).status_code, 201)
            self.assertEqual(c.get("/api/auth/yo").json()["usuario"]["usuario"], datos["usuario"])
            plano = {"contenido": {"formato": "msound-stage-plot", "version": 2}, "nombre": "Ensayo"}
            alta = c.post("/api/planos", json=plano).json()
            self.assertTrue(alta["respaldo"])
            ruta = "/api/planos/" + alta["documento"]["id"]
            r = plano["revision"] = alta["documento"]["revision"]
            self.assertEqual(c.put(ruta, json=plano).json()["documento"]["revision"], r + 1)
            self.assertEqual(c.put(ruta, json=plano).json()["documento"]["revision"], r + 1)  # reenvío
            self.assertEqual(c.put(ruta, json=plano | {"nombre": "Otro"}).status_code, 409)
            self.assertEqual(c.put(ruta, json=plano | {"revision": 0}).status_code, 409)
            e = ejemplo("10m-frente-a-13-43m")
            self.assertEqual(c.post("/api/escenarios", json={"contenido": e}).status_code, 201)
            self.assertEqual(c.post("/api/escenarios", json={"contenido": e}).json()["documento"]["revision"], 1)
            self.assertEqual(c.post("/api/escenarios", json={"contenido": e | {"nombre": "Otro"}}).status_code, 409)
            self.assertEqual(c.get("/api/v1/proyectos").json()["proyectos"][0]["id"],e["id"])
            self.assertEqual(c.get("/api/escenarios/"+e["id"]+"/ab").json()["tipo"],"retardo")
            self.assertEqual(c.post("/api/auth/salir",json={}).status_code,200)
            self.assertEqual(c.get(ruta).status_code,401)
            self.assertEqual(c.post("/api/auth/entrar",json=datos).status_code,200)
            self.assertEqual(c.get(ruta).json()["contenido"],plano["contenido"])
            self.assertEqual(c.delete(ruta+f"?revision={r}").status_code,409)
            self.assertEqual(c.delete(ruta+f"?revision={r + 1}").status_code,200)

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_alta_repetida(self):
        from concurrent.futures import ThreadPoolExecutor
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        with psycopg.connect(dsn) as db, patch.dict(os.environ, MSOUND_DATABASE_URL=dsn):
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))

            def acceso(editor, titular=None):
                clave, uid = secrets.token_urlsafe(32), uuid4()
                db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,%s,'infinity')", (uid, sha256(clave.encode()).digest(), editor))
                if titular:
                    db.execute("INSERT INTO msound_equipos VALUES (%s,%s)", (uid, titular))
                db.commit()
                return uid, {"Authorization": "Bearer " + clave}

            titular, duena = acceso(True)
            lector, ajeno = acceso(False, titular)[1], acceso(True)[1]
            crear = lambda quien, **campos: self.cliente.post("/api/planos", headers=quien, json=campos)
            id = str(uuid4())
            contenido = {"formato": "msound-stage-plot", "version": 2, "ancho": 8.0, "z": -0.65, "b": {"y": 1, "x": [1, 2.5]}}
            alta = dict(id=id.upper(), nombre="Ensayo", contenido=contenido)
            primera, segunda = crear(duena, **alta), crear(duena, **alta)
            self.assertEqual((primera.status_code, segunda.status_code), (201, 200))
            self.assertEqual(primera.json()["documento"], segunda.json()["documento"])
            self.assertEqual(segunda.json()["documento"]["id"], id)
            # Mismo contenido con las claves en otro orden y 8 en vez de 8.0
            orden = {"b": {"x": [1, 2.5], "y": 1}, "z": -0.65, "ancho": 8, "version": 2, "formato": "msound-stage-plot"}
            self.assertEqual(crear(duena, **alta | {"contenido": orden}).status_code, 200)
            self.assertEqual(crear(duena, **alta | {"nombre": "Otro"}).status_code, 409)
            self.assertEqual(crear(duena, **alta | {"contenido": contenido | {"ancho": 9}}).status_code, 409)
            for malo in ["x", "", 7, id + "\n", "{" + id + "}"]:
                self.assertEqual(crear(duena, **alta | {"id": malo}).status_code, 422)
            self.assertEqual(crear(lector, **alta).status_code, 403)
            self.assertEqual(self.cliente.put("/api/planos/" + id, headers=lector, json=alta | {"revision": 0}).status_code, 403)

            # Otra cuenta con el mismo ID recibe lo mismo que con uno libre y tiene su propio plano.
            poner = lambda quien, plano: self.cliente.put("/api/planos/" + plano, headers=quien, json=alta | {"revision": 0})
            foraneo, libre = poner(ajeno, id), poner(ajeno, str(uuid4()))
            self.assertEqual((foraneo.status_code, foraneo.json()), (404, libre.json()))
            self.assertEqual(libre.status_code, 404)
            self.assertEqual(crear(ajeno, **alta | {"nombre": "De otra cuenta"}).status_code, 201)
            leer = lambda quien: self.cliente.get("/api/planos/" + id, headers=quien).json()
            self.assertEqual((leer(duena)["documento"]["nombre"], leer(ajeno)["documento"]["nombre"]), ("Ensayo", "De otra cuenta"))
            self.assertEqual(len(self.cliente.get("/api/planos", headers=duena).json()["documentos"]), 1)

            # Sin ID, como los clientes anteriores: cada alta es un plano.
            sueltos = {crear(duena, contenido=contenido).json()["documento"]["id"] for _ in range(2)}
            self.assertEqual(len(sueltos), 2)

            nuevo = str(uuid4())
            with ThreadPoolExecutor(6) as hilos:
                iguales = list(hilos.map(lambda _: crear(duena, **alta | {"id": nuevo}), range(6)))
            self.assertEqual(sorted(r.status_code for r in iguales), [200] * 5 + [201])
            self.assertEqual(len({r.json()["documento"]["revision"] for r in iguales}), 1)
            nuevo = str(uuid4())
            with ThreadPoolExecutor(6) as hilos:
                distintas = list(hilos.map(lambda i: crear(duena, **alta | {"id": nuevo, "nombre": f"N{i}"}), range(6)))
            self.assertEqual(sorted(r.status_code for r in distintas), [201] + [409] * 5)

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_maximo_de_documentos(self):
        from concurrent.futures import ThreadPoolExecutor
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        with psycopg.connect(dsn) as db, patch.dict(os.environ, MSOUND_DATABASE_URL=dsn), \
                patch("backend.web.MAX_DOCUMENTOS", 3):
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))

            def acceso():
                clave = secrets.token_urlsafe(32)
                db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,true,'infinity')",
                           (uuid4(), sha256(clave.encode()).digest()))
                db.commit()
                return {"Authorization": "Bearer " + clave}

            llena, otra = acceso(), acceso()
            contenido = {"formato": "msound-stage-plot", "version": 2}
            plano = lambda quien, **campos: self.cliente.post("/api/planos", headers=quien, json={"contenido": contenido} | campos)
            planos = lambda quien: self.cliente.get("/api/planos", headers=quien).json()["documentos"]
            # Ocho altas a la vez: entran tres y ninguna más.
            ids = [str(uuid4()) for _ in range(8)]
            with ThreadPoolExecutor(8) as hilos:
                altas = list(hilos.map(lambda id: plano(llena, id=id), ids))
            self.assertEqual(sorted(r.status_code for r in altas), [201] * 3 + [409] * 5)
            self.assertEqual(len(planos(llena)), 3)
            self.assertEqual({r.json()["error"] for r in altas if r.status_code == 409},
                             {"Tienes el máximo de 3 planos. Borra alguno para guardar otro."})
            # Con la cuenta llena se puede reenviar un alta, cambiar y borrar. Otra cuenta no se afecta.
            guardado = next(r.json()["documento"] for r in altas if r.status_code == 201)
            ruta, r = "/api/planos/" + guardado["id"], guardado["revision"]
            self.assertEqual(plano(llena, id=guardado["id"]).status_code, 200)
            cambio = self.cliente.put(ruta, headers=llena, json={"contenido": contenido, "nombre": "Otro", "revision": r})
            self.assertEqual(cambio.status_code, 200)
            self.assertEqual(plano(otra).status_code, 201)
            self.assertEqual(self.cliente.delete(f"{ruta}?revision={r + 1}", headers=llena).status_code, 200)
            self.assertEqual(plano(llena).status_code, 201)
            self.assertEqual(plano(llena).status_code, 409)

            # Los escenarios llevan su propia cuenta y sus dos rutas de alta comparten el máximo.
            e = ejemplo("10m-frente-a-13-43m")
            por_v1 = lambda id, revision=0: self.cliente.put(
                "/api/v1/proyectos", params={"revision": revision}, headers=llena, json=e | {"id": id})
            por_web = lambda id: self.cliente.post("/api/escenarios", headers=llena, json={"contenido": e | {"id": id}})
            self.assertEqual([por_v1("a").status_code, por_web("b").status_code, por_v1("c").status_code], [200, 201, 200])
            for rechazo in (por_v1("d"), por_web("d")):
                self.assertEqual((rechazo.status_code, rechazo.json()["error"]),
                                 (409, "Tienes el máximo de 3 escenarios. Borra alguno para guardar otro."))
            self.assertEqual([por_v1("a").status_code, por_v1("a", 1).status_code, por_web("b").status_code], [200] * 3)
            self.assertEqual(len(self.cliente.get("/api/v1/proyectos", headers=llena).json()["proyectos"]), 3)

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_plano_borrado(self):
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        with psycopg.connect(dsn) as db, patch.dict(os.environ, MSOUND_DATABASE_URL=dsn):
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))

            def acceso(editor, titular=None):
                clave, uid = secrets.token_urlsafe(32), uuid4()
                db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,%s,'infinity')", (uid, sha256(clave.encode()).digest(), editor))
                if titular:
                    db.execute("INSERT INTO msound_equipos VALUES (%s,%s)", (uid, titular))
                db.commit()
                return uid, {"Authorization": "Bearer " + clave}

            titular, duena = acceso(True)
            editora, lectora = acceso(True, titular)[1], acceso(False, titular)[1]
            plano = {"nombre": "Ensayo", "contenido": {"formato": "msound-stage-plot", "version": 2, "ancho": 8}}
            documento = self.cliente.post("/api/planos", headers=duena, json=plano).json()["documento"]
            id, r = documento["id"], documento["revision"]
            ruta = "/api/planos/" + id
            # Mientras exista, una revisión vieja sigue siendo un conflicto, también para el equipo.
            self.assertEqual(self.cliente.put(ruta, headers=editora, json=plano | {"revision": r}).status_code, 200)
            self.assertEqual(self.cliente.put(ruta, headers=duena, json=plano | {"nombre": "Otro", "revision": r}).status_code, 409)
            self.assertEqual(self.cliente.delete(ruta + f"?revision={r + 1}", headers=duena).status_code, 200)
            # Borrado: 404, igual que un ID que nunca existió; nadie lo recrea al guardar.
            libre = self.cliente.put("/api/planos/" + str(uuid4()), headers=duena, json=plano | {"revision": 2})
            for quien in (duena, editora):
                for revision in (r, r + 1, r + 2):
                    respuesta = self.cliente.put(ruta, headers=quien, json=plano | {"revision": revision})
                    self.assertEqual((respuesta.status_code, respuesta.json()), (404, libre.json()))
            self.assertEqual(self.cliente.put(ruta, headers=lectora, json=plano | {"revision": 2}).status_code, 403)
            self.assertEqual(self.cliente.get("/api/planos", headers=duena).json()["documentos"], [])

            # Fallo 15: otra alta con el mismo ID empieza en una revisión nueva; la pestaña vieja no la pisa.
            otra = self.cliente.post("/api/planos", headers=duena, json=plano | {"id": id, "nombre": "Nuevo"}).json()["documento"]
            self.assertGreater(otra["revision"], r + 1)
            for revision in (r, r + 1):
                self.assertEqual(self.cliente.put(ruta, headers=editora, json=plano | {"revision": revision}).status_code, 409)
            self.assertEqual(self.cliente.get(ruta, headers=duena).json()["documento"]["nombre"], "Nuevo")
            self.assertEqual(self.cliente.delete(ruta + f"?revision={otra['revision']}", headers=duena).status_code, 200)

            # Datos mal formados: error de datos, no 503 ni 500 como si el servidor estuviera caído.
            otro = self.cliente.post("/api/planos", headers=duena, json=plano).json()["documento"]["id"]
            for revision in (True, 2**70, -1):
                r = self.cliente.put("/api/planos/" + otro, headers=duena, json=plano | {"revision": revision})
                self.assertEqual(r.status_code, 422, revision)
            crudo = lambda ruta, texto, quien=duena: self.cliente.post(
                ruta, headers=quien | {"Content-Type": "application/json"}, content=texto.encode("utf-8"))
            for nombre in ('"Voz\\u0000"', '"Voz \\ud83d"'):
                r = crudo("/api/planos", '{"nombre": %s, "contenido": {"formato": "msound-stage-plot", "version": 2}}' % nombre)
                self.assertEqual(r.status_code, 400, nombre)
            # Escribir la barra y la u a propósito no es un carácter nulo.
            literal = crudo("/api/planos", '{"nombre": "Barra \\\\u0000", "contenido": {"formato": "msound-stage-plot", "version": 2}}')
            self.assertEqual(literal.status_code, 201)
            self.assertEqual(crudo("/api/auth/entrar", '{"usuario": "nadie", "contrasena": "x\\udc00"}', {}).status_code, 400)

    @unittest.skipUnless(os.getenv("MSOUND_TEST_DATABASE_URL"), "Requiere PostgreSQL de prueba")
    def test_intentos_y_recuperacion(self):
        import re
        from unittest.mock import patch
        dsn = os.environ["MSOUND_TEST_DATABASE_URL"]
        with psycopg.connect(dsn) as db:
            db.execute((RAIZ / "backend/esquema.sql").read_text("utf8"))
        enviados = []
        entorno = dict(MSOUND_DATABASE_URL=dsn, MSOUND_SMTP_SERVIDOR="127.0.0.1", MSOUND_CORREO_REMITENTE="m@sound.test")
        with TemporaryDirectory() as carpeta, patch.dict(os.environ, entorno, MSOUND_BACKUP_DIR=carpeta), \
                patch("backend.web.enviar", lambda *partes: enviados.append(partes)):
            direcciones = iter(range(1, 250))

            def pedir(ruta, datos, cliente=None):
                # Otra dirección en cada petición: aquí se prueba el límite por usuario, no el de por minuto.
                c = cliente or TestClient(api, client=(f"10.0.0.{next(direcciones)}", 1))
                return c.post("/api/auth/" + ruta, json=datos)

            usuario, correo = uuid4().hex, uuid4().hex + "@ejemplo.test"
            buena = dict(nombreCompleto="Cliente de prueba", usuario=usuario, contrasena="clave-original")
            mala = dict(usuario=usuario, contrasena="clave-equivocada")
            self.assertEqual(pedir("registro", buena).status_code, 400)
            for invalido in ["a@b", "a b@c.co", "a@b.co\nBcc: x@y.co", "x", 3]:
                self.assertEqual(pedir("registro", buena | {"correo": invalido}).status_code, 400)
            self.assertEqual(pedir("registro", buena | {"correo": correo, "contrasena": "corta-7"}).status_code, 400)
            abierta = TestClient(api)
            self.assertEqual(pedir("registro", buena | {"correo": correo.upper()}, abierta).status_code, 201)
            self.assertEqual(abierta.get("/api/auth/yo").json()["usuario"]["correo"], correo)

            for intento in range(1, 8):
                res = pedir("entrar", mala)
                self.assertEqual(res.status_code, 401)
                self.assertEqual("Te queda" in res.json()["error"], 4 <= intento <= 6)
            self.assertEqual(pedir("entrar", buena).status_code, 429)
            self.assertEqual(abierta.get("/api/auth/yo").status_code, 200)  # la sesión abierta sigue
            fantasma = dict(usuario=uuid4().hex, contrasena="clave-equivocada")
            self.assertEqual([pedir("entrar", fantasma).status_code for _ in range(8)], [401] * 7 + [429])

            desconocido = pedir("recuperar", {"correo": "nadie@ejemplo.test"})
            conocido = pedir("recuperar", {"correo": correo})
            self.assertEqual((desconocido.status_code, desconocido.text), (conocido.status_code, conocido.text))
            self.assertEqual([e[0] for e in enviados], [correo])
            token = re.search(r"http://testserver/cuenta.html#recuperar=([\w-]+)", enviados[0][2])[1]
            nueva = dict(token=token, contrasena="clave-nueva-1")
            self.assertEqual(pedir("restablecer", nueva | {"contrasena": "corta-7"}).status_code, 400)
            self.assertEqual(pedir("restablecer", nueva).json(), {"usuario": usuario})
            self.assertEqual(pedir("restablecer", nueva).status_code, 400)  # un solo uso
            self.assertEqual(abierta.get("/api/auth/yo").status_code, 401)  # cierra las sesiones
            self.assertEqual(pedir("entrar", buena).status_code, 401)
            self.assertEqual(pedir("entrar", buena | {"contrasena": "clave-nueva-1"}, abierta).status_code, 200)

            for _ in range(5):
                pedir("recuperar", {"correo": correo})
            self.assertEqual(len(enviados), 4)  # tres por hora, más el que ya se usó
            vencido = re.search(r"recuperar=([\w-]+)", enviados[-1][2])[1]
            with psycopg.connect(dsn) as db:
                db.execute("UPDATE msound_recuperaciones SET vence=now()")
            self.assertEqual(pedir("restablecer", nueva | {"token": vencido}).status_code, 400)

            otro = {"correo": "otro-" + correo}
            self.assertEqual(pedir("correo", otro | {"contrasena": "clave-equivocada"}, abierta).status_code, 401)
            self.assertEqual(pedir("correo", otro | {"contrasena": "clave-nueva-1"}).status_code, 401)
            self.assertEqual(pedir("correo", otro | {"contrasena": "clave-nueva-1"}, abierta).json(), otro)

            # Una cuenta anterior al mínimo de 8 entra y cambia su correo con la contraseña corta que ya tenía.
            with psycopg.connect(dsn) as db:
                sal = secrets.token_bytes(16)
                db.execute("UPDATE msound_cuentas SET sal=%s, clave=%s WHERE nombre=%s", (sal, derivar("abc", sal), usuario))
            self.assertEqual(pedir("entrar", {"usuario": usuario, "contrasena": "abc"}, abierta).status_code, 200)
            self.assertEqual(pedir("correo", otro | {"contrasena": "abc"}, abierta).json(), otro)

            remoto = TestClient(api, base_url="https://falso.test")
            self.assertEqual(pedir("recuperar", {"correo": correo}, remoto).status_code, 503)
            with patch.dict(os.environ, MSOUND_URL="https://msound.test/"):
                self.assertEqual(pedir("recuperar", otro, remoto).status_code, 202)
            self.assertIn("\nhttps://msound.test/cuenta.html#", enviados[-1][2])
            del os.environ["MSOUND_SMTP_SERVIDOR"]
            self.assertEqual(pedir("recuperar", {"correo": correo}).status_code, 503)

    def test_menu_de_terminal(self):
        import sys
        entorno = {k: v for k, v in os.environ.items() if not k.startswith("MSOUND_")}
        with TemporaryDirectory() as vacia:  # sin PostgreSQL: nunca toca la base local
            teclas = ["4", "2", "", "0", "2", "1", "1", "", "2", "1", "1", "0", "3", "1", "1", "0",
                      "5", "1", "ana", "a@b.co", "clave-larga", "0", "0"]
            res = subprocess.run([sys.executable, str(RAIZ / "backend/main.py")], input="\n".join(teclas) + "\n",
                                 env=entorno | {"LOCALAPPDATA": vacia}, capture_output=True, encoding="utf8", timeout=60)
        self.assertEqual(res.returncode, 0, res.stderr)
        for texto in ["343,42 m/s", "1599 puntos", "Dispersión P90", "Caja A: añadir 10,00 ms", "Hasta luego."]:
            self.assertIn(texto, res.stdout)
        self.assertNotIn("Traceback", res.stdout)

    def test_peticiones_por_direccion(self):
        from unittest.mock import patch
        with patch.dict(os.environ):
            os.environ.pop("MSOUND_SMTP_SERVIDOR", None)
            una, otra = (TestClient(api, client=(ip, 1)) for ip in ("10.9.9.1", "10.9.9.2"))
            datos = {"correo": "a@ejemplo.test"}
            estados = [una.post("/api/auth/recuperar", json=datos).status_code for _ in range(31)]
            self.assertEqual(estados, [503] * 30 + [429])
            self.assertEqual(otra.post("/api/auth/recuperar", json=datos).status_code, 503)
