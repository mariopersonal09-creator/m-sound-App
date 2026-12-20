"""Pruebas de motor_acustico: física conocida, independencia y paridad con el núcleo TypeScript.

    .venv\\Scripts\\python.exe -m unittest -v tests.motor.test_motor
"""
import ast
import json
import re
import subprocess
import sys
import unittest
from copy import deepcopy
from math import pi
from pathlib import Path

import numpy as np

import motor_acustico as motor
from motor_acustico.analisis import fuentes_acusticas
from motor_acustico.suma import niveles, sumar

RAIZ = Path(__file__).resolve().parents[2]
AUSENTE = object()


def ejemplo(nombre):
    return json.loads((RAIZ / "escenarios" / f"{nombre}.msound.json").read_text("utf8"))


def con_perfil():
    """El arreglo de ejemplo con un perfil SINTÉTICO, con fase, para probar ese camino del cálculo."""
    def curva(angulos, ganancia, fase):
        return {"angulos_grados": angulos, "ganancia_db": ganancia, "fase_grados": fase}

    perfil = {
        "formato": "msound-perfil-arreglo", "version": 1, "modelo": "Prueba", "fabricante": "Sintético",
        "fuente": "Datos inventados para pruebas",
        "elemento": {"altura_m": 0.25, "retroceso_centro_acustico_m": 0.1, "bisagra": "delantera"},
        "angulos_permitidos_grados": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        "nivel_eje": {"valor_db": 100, "distancia_m": 1, "escala": "calibrada", "condicion": "ninguna"},
        "latencia_s": 0.001,
        "directividad": {"referencia_fase": "centro acústico", "bandas": [
            {"frecuencia_hz": 500, "horizontal": curva([-180, -60, 0, 60, 180], [-20, -5, 0, -6, -20], [-170, -40, 0, 30, 170]),
             "vertical": curva([-90, -10, 0, 10, 90], [-30, -3, 0, -2, -30], [170, -20, 0, 25, -175])},
            {"frecuencia_hz": 2000, "horizontal": curva([-180, 0, 180], [-25, 0, -25], [100, 0, -100]),
             "vertical": curva([-45, 0, 45], [-35, 0, -30], [-150, 0, 160])},
        ]},
    }
    e = ejemplo("p3-recta-frente-a-j")
    e["recursos"]["perfiles"] = [{"id": "sintetico", "perfil": perfil}]
    for variante, angulo in (("A", 0), ("B", 3)):
        for f in e["variantes"][variante]["fuentes"]:
            f["perfilId"] = "sintetico"
            c = f["configuracion"]
            for k in ("altura", "retrocesoCentro", "angulosPermitidos"):
                c.pop(k, None)
            c["angulos"] = [angulo * pi / 180] * len(c["angulos"])
            f["elementos"] = {"directividad": {"tipo": "perfil"}}
    return e


def con_tabla():
    """Dos cajas con una polar de tabla incompleta por detrás, una latencia propia y una polaridad invertida."""
    e = ejemplo("p2-dos-cajas")
    clave = e["recursos"]["polares"][0]["id"]
    e["recursos"]["polares"][0] = {
        "id": clave, "tipo": "tabla", "nombre": "Tabla", "frecuencia": 1000, "origen": "medicion", "supuestos": ["Prueba"],
        "horizontal": {"angulos": [-2, 0, 1, 2.5], "ganancias": [-12, 0, -3, -20]},
        "vertical": {"angulos": [-1, 0, 0.5], "ganancias": [-9, 0, -4]},
    }
    for f in e["variantes"]["A"]["fuentes"]:
        f["acustica"]["polarId"] = clave
    f = e["variantes"]["A"]["fuentes"][0]
    f.update(latenciaPropia=0.0015, origenLatencia="medicion", incertidumbreLatencia=0.0001)
    f["acustica"].update(polaridadInvertida=True, fasePropia=0.4)
    return e


def con_consulta():
    e = ejemplo("10m-frente-a-13-43m")
    cajas = [f["id"] for f in e["variantes"]["A"]["fuentes"]]
    e["ambiente"].update(origenVelocidad="estimada_por_temperatura", temperaturaC=20, velocidadSonido=343.42)
    e["analisis"]["consulta"] = {"accion": "alinear_en", "receptorId": e["receptores"][0]["id"], "origen": "texto",
                                 "texto": "alinea", "llegadasMedidas": {c: 0.03 for c in cajas}}
    e["analisis"]["corte"] = {"origen": {"x": 0, "y": 0}, "azimut": 0, "uMin": 0, "uMax": 1, "zMin": 0, "zMax": 1, "paso": 1}
    e["analisis"]["perfil"] = {"origen": {"x": 0, "y": 0}, "azimut": 0, "desde": 0, "hasta": 1, "alturaOido": 1, "paso": 1}
    return e


BASES = {
    "retardo": ejemplo("10m-frente-a-13-43m"), "ocho": ejemplo("ocho-cajas"), "dos": ejemplo("p2-dos-cajas"),
    "arreglo": ejemplo("p3-recta-frente-a-j"), "perfil": con_perfil(), "tabla": con_tabla(), "consulta": con_consulta(),
}


def referencia(pedidos):
    salida = subprocess.run(
        ["node", "--no-warnings", str(Path(__file__).with_name("referencia.mjs"))], cwd=RAIZ, check=True, encoding="utf8",
        input=json.dumps({"bases": BASES, "pedidos": pedidos}), stdout=subprocess.PIPE).stdout
    return json.loads(salida)


def intentar(funcion, *args):
    try:
        return {"valor": funcion(*args)}
    except motor.ErrorDeEntrada as e:
        return {"error": str(e)}


class Fisica(unittest.TestCase):
    """Resultados que se conocen sin ningún programa."""

    def fuente(self, y=0, **cambios):
        polar = fuentes_acusticas(BASES["ocho"], "A")[0]["directividad"]
        omni = type(polar)("Omni", 1000, {"angulos": [-pi, pi], "ganancias": [0, 0]},
                           {"angulos": [-pi / 2, pi / 2], "ganancias": [0, 0]}, {"origen": "modelo_ideal", "supuestos": []})
        return {"posicion": {"x": 0, "y": y, "z": 0}, "orientacion": {"azimut": 0, "elevacion": 0}, "directividad": omni,
                "nivelEje": 100, "distanciaReferencia": 1, "retardo": 0, "fasePropia": 0, "polaridadInvertida": False, **cambios}

    def nivel(self, fuentes, punto, frecuencia=500, modo="coherente"):
        return niveles(sumar(fuentes, [punto], {"tipo": "frecuencia", "frecuencia": frecuencia}, modo, 343)[0])[0]

    def test_doble_de_distancia_son_6_decibelios(self):
        f = [self.fuente()]
        self.assertAlmostEqual(self.nivel(f, (0, 2, 0)) - self.nivel(f, (0, 4, 0)), 20 * np.log10(2), places=12)
        self.assertAlmostEqual(self.nivel(f, (0, 1, 0)), 100, places=12)

    def test_dos_fuentes_iguales(self):
        una, dos = [self.fuente()], [self.fuente(), self.fuente()]
        p = (0, 7, 0)
        self.assertAlmostEqual(self.nivel(dos, p) - self.nivel(una, p), 20 * np.log10(2), places=12)
        self.assertAlmostEqual(self.nivel(dos, p, modo="incoherente") - self.nivel(una, p), 10 * np.log10(2), places=12)

    def test_un_milisegundo_cancela_500_hz_y_suma_a_1000(self):
        dos = [self.fuente(), self.fuente(retardo=0.001)]
        self.assertLess(self.nivel(dos, (0, 1, 0), 500), -200)
        self.assertAlmostEqual(self.nivel(dos, (0, 1, 0), 1000), 100 + 20 * np.log10(2), places=9)

    def test_fase_de_un_recorrido(self):
        _, fase = sumar([self.fuente()], [(0, 0.1715, 0)], {"tipo": "frecuencia", "frecuencia": 500}, "coherente", 343)
        self.assertAlmostEqual(fase[0], -pi / 2, places=12)

    def test_caso_10_13(self):
        r = motor.proponer_alineacion(BASES["retardo"], "r1")["resultado"]
        self.assertAlmostEqual(r["ajustes"][0]["anadido"], 0.01, places=12)
        self.assertAlmostEqual(r["filas"][1]["despues"]["separacion"], 0.01, places=12)

    def test_punto_sobre_la_fuente_y_nulo_total(self):
        e = deepcopy(BASES["dos"])
        e["audiencia"][0]["malla"].update(xMin=-2, xMax=0, yMin=0, yMax=1, paso=1)
        for f in e["variantes"]["A"]["fuentes"]:
            f["acustica"]["nivelEje"] = -10000
        m = motor.calcular_mapa(e)
        self.assertEqual(m["niveles"][:2], [None, "nulo"])
        self.assertEqual(m["faseRad"][:2], [None, None])

    def test_no_modifica_la_entrada(self):
        for nombre, base in BASES.items():
            copia = deepcopy(base)
            for f in (motor.calcular_mapa, motor.comparar_ab, motor.proponer_alineacion):
                intentar(f, copia)
            self.assertEqual(copia, base, nombre)

    def test_limite_de_trabajo(self):
        e = deepcopy(BASES["arreglo"])
        e["analisis"]["espectro"] = {"tipo": "banda", "excitacion": "rosa",
                                     "banda": {"centro": 10000, "inferior": 20, "superior": 20000}}
        for f in e["variantes"]["A"]["fuentes"]:
            f["elementos"]["retardos"] = [0.1 * k for k in range(len(f["configuracion"]["angulos"]) + 1)]
        with self.assertRaises(motor.LimiteDeTrabajo):
            motor.calcular_mapa(e)


class Independencia(unittest.TestCase):
    def test_solo_importa_numpy_y_la_biblioteca_estandar(self):
        for archivo in (RAIZ / "motor_acustico").glob("*.py"):
            for nodo in ast.walk(ast.parse(archivo.read_text("utf8"))):
                nombres = [a.name for a in nodo.names] if isinstance(nodo, ast.Import) else \
                    [nodo.module] if isinstance(nodo, ast.ImportFrom) and not nodo.level else []
                for n in nombres:
                    raiz = n.split(".")[0]
                    self.assertTrue(raiz == "numpy" or raiz in sys.stdlib_module_names, f"{archivo.name} importa {n}")
                    self.assertNotIn(raiz, ("subprocess", "socket", "http", "urllib", "sqlite3", "os"), archivo.name)


class Paridad(unittest.TestCase):
    """Las mismas entradas deben dar lo mismo en Python y en el TypeScript que usa la app sin conexión."""
    maxDiff = 2000

    def cerca(self, a, b, ruta="", tolerancia=1e-7):
        if isinstance(a, bool) or not isinstance(a, (int, float)):
            self.assertEqual(type(a), type(b), ruta)
            if isinstance(a, dict):
                self.assertEqual(a.keys(), b.keys(), ruta)
                for k in a:
                    self.cerca(a[k], b[k], f"{ruta}.{k}", tolerancia)
            elif isinstance(a, list):
                self.assertEqual(len(a), len(b), ruta)
                for i, (x, y) in enumerate(zip(a, b)):
                    self.cerca(x, y, f"{ruta}[{i}]", tolerancia)
            else:
                self.assertEqual(a, b, ruta)
            return
        self.assertIsInstance(b, (int, float), ruta)
        self.assertLessEqual(abs(a - b), tolerancia * max(1, abs(b)), ruta)

    def test_mapas(self):
        pedidos, casos = [], []
        rosa = BASES["arreglo"]["analisis"]["espectro"]
        for nombre in ("ocho", "dos", "arreglo", "perfil", "tabla"):
            for espectro in ({"tipo": "frecuencia", "frecuencia": 1000}, rosa, {**rosa, "excitacion": "blanca"}):
                for modo in ("coherente", "incoherente"):
                    for variante in "AB":
                        e = deepcopy(BASES[nombre])
                        e["analisis"].update(espectro=espectro, modoSuma=modo)
                        m = e["audiencia"][0]["malla"]
                        m["paso"] = max(m["xMax"] - m["xMin"], m["yMax"] - m["yMin"]) / 12
                        casos.append((f"{nombre} {modo} {variante}", e, variante))
                        pedidos.append({"funcion": "mapa", "args": [e, variante]})
        peor = 0
        for (titulo, e, variante), esperado in zip(casos, referencia(pedidos), strict=True):
            obtenido = intentar(motor.calcular_mapa, e, variante)
            self.assertEqual(obtenido.keys(), esperado.keys(), titulo)
            if "error" in esperado:
                self.assertEqual(obtenido, esperado, titulo)
                continue
            a, b = obtenido["valor"], esperado["valor"]
            for k in b:
                self.cerca(a[k], b[k], f"{titulo}: {k}")
            peor = max([peor, *(abs(x - y) for x, y in zip(a["niveles"], b["niveles"]) if isinstance(x, float))])
        self.assertLess(peor, 1e-7)
        print(f"\n{len(casos)} mapas. Diferencia máxima con TypeScript: {peor:.1e} dB")

    def test_comparacion_ab(self):
        pedidos = [{"funcion": "retardoAB", "base": b, "args": []} for b in ("retardo", "consulta")]
        pedidos += [{"funcion": "arregloAB", "base": b, "args": []} for b in ("arreglo", "perfil")]
        for p, esperado in zip(pedidos, referencia(pedidos), strict=True):
            self.cerca(motor.comparar_ab(BASES[p["base"]])["resultado"], esperado["valor"], p["base"])

    def test_propuesta_de_retardos(self):
        sin_b = deepcopy(BASES["retardo"])
        del sin_b["variantes"]["B"]
        sin_b["variantes"]["A"]["fuentes"][0].update(latenciaPropia=0.002, origenLatencia="medicion")
        casos = [(e, r["id"]) for e in (BASES["retardo"], sin_b, BASES["consulta"]) for r in e["receptores"]]
        for (e, r), esperado in zip(casos, referencia([{"funcion": "alinear", "args": list(c)} for c in casos]), strict=True):
            propuesta = motor.proponer_alineacion(e, r)
            self.cerca({k: propuesta[k] for k in ("propuesta", "resultado")}, esperado["valor"], r, 1e-14)

    def test_calculadoras(self):
        fuentes = [{"nombre": "A", "posicion": {"x": 0, "y": 0, "z": 1.5}, "retardo": 0.002},
                   {"nombre": "B", "posicion": {"x": 4.5, "y": -1, "z": 2}}]
        receptor = {"nombre": "R", "posicion": {"x": 1, "y": 9, "z": 1.2}}
        igualadas = [{"nombre": "PA", "posicion": {"x": 0, "y": 14, "z": 0}},
                     {"nombre": "REF", "posicion": {"x": 0, "y": 3, "z": 0}, "retardo": 11 / 343}]
        punto = {"nombre": "R", "posicion": {"x": 0, "y": 0, "z": 0}}
        self.assertEqual(motor.alinear_en_receptor(igualadas, punto)["recibenRetardo"], [])
        casos = [
            ("velocidad", motor.velocidad_por_temperatura, [[20], [-10.5], [-600], ["20"], [None]]),
            ("onda", motor.longitud_de_onda, [[100, 343], [1000, 340.5], [0, 343], [50, -1]]),
            ("spl", motor.spl_desde_presion, [[1], [20e-6], [0], [-3]]),
            ("nivel", motor.nivel_a_distancia, [[100, 1, 8, "calibrada"], [-12, 2, 1, "relativa"], [100, 0, 8, "relativa"]]),
            ("retardo", motor.alinear_en_receptor, [
                [fuentes, receptor, 343], [fuentes[1:], receptor, 345.2], [[], receptor, 343], [fuentes, {}, 343],
                [[fuentes[0], fuentes[0]], receptor, 343], [fuentes, receptor, 0], [igualadas, punto, 343]]),
        ]
        fases = [[1000, 0.00125, 0, 0, False], [80, -0.02, 1, -2, True], [500, 0.001, 0, 0, False], [0, 1, 0, 0, False]]
        pedidos = [{"funcion": n, "args": a} for n, _, lista in casos for a in lista]
        pedidos += [{"funcion": "fase", "args": [dict(zip(
            ("frecuencia", "diferenciaTiempo", "fase1", "fase2", "polaridadInvertida"), a))]} for a in fases]
        locales = [(f, a) for _, f, lista in casos for a in lista] + [(motor.diferencia_de_fase, a) for a in fases]
        for (f, a), esperado in zip(locales, referencia(pedidos), strict=True):
            self.cerca(intentar(f, *a), esperado, f"{f.__name__}{a}", 1e-12)

    def test_mismos_errores_de_validacion(self):
        """Daña un campo cada vez, en todos los campos, y exige los mismos mensajes en el mismo orden."""
        valores = [None, "", "x", "FALTA", -1, 0, 2.5, 1e6, True, [], {}]
        pedidos, locales = [], []

        def rutas(v, ruta=()):
            yield ruta
            hijos = v.items() if isinstance(v, dict) else enumerate(v[:2] if len(v) > 6 else v) if isinstance(v, list) else ()
            for k, hijo in hijos:
                yield from rutas(hijo, (*ruta, k))

        for nombre, base in BASES.items():
            for ruta in rutas(base):
                if not ruta:
                    pedidos.append({"funcion": "errores", "base": nombre, "args": [[], "", None]})
                    locales.append(base)
                    continue
                for valor in [AUSENTE, *valores]:
                    e = deepcopy(base)
                    padre = e
                    for k in ruta[:-1]:
                        padre = padre[k]
                    if valor is AUSENTE:
                        del padre[ruta[-1]]
                    else:
                        padre[ruta[-1]] = valor
                    pedidos.append({"funcion": "errores", "base": nombre, "args": [
                        ruta, "quitar" if valor is AUSENTE else "poner", None if valor is AUSENTE else valor]})
                    locales.append(e)
        rechazados = 0
        for p, e, esperado in zip(pedidos, locales, referencia(pedidos), strict=True):
            try:
                motor.leer_escenario(e)
                obtenido = []
            except motor.EscenarioInvalido as error:
                obtenido = error.errores
                rechazados += 1
            esperados = esperado["valor"]
            ruta, _, valor = p["args"]
            if ruta and ruta[-1] == "perfilId" and not isinstance(valor, str):
                # Cada lenguaje escribe a su manera un valor que no es texto («None», «null»).
                obtenido, esperados = ([re.sub("«.*?»", "«»", m) for m in lista] for lista in (obtenido, esperados))
            with self.subTest(base=p["base"], cambio=p["args"]):
                self.assertEqual(obtenido, esperados)
        print(f"\n{len(pedidos)} escenarios alterados; {rechazados} rechazados con los mismos mensajes que TypeScript")


if __name__ == "__main__":
    unittest.main()
