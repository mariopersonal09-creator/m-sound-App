"""Menú de terminal para probar el backend a mano, con las mismas opciones que la web.

Abre este archivo en Visual Studio Code y pulsa ▷, o ejecuta: python backend/main.py
Cada opción llama a la ruta real de la API (backend/api.py) y la muestra, sin abrir el navegador.
"""
import json
import subprocess
import sys
import traceback
import warnings
from getpass import getpass
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
ENTORNO = RAIZ / ".venv"
EJEMPLOS = RAIZ / "escenarios"

cliente = None  # se crea en principal()


class Cancelado(Exception):
    """La persona dejó vacío un dato obligatorio: se vuelve al menú."""


# ---------- Entrada y salida ----------

def leer(texto, defecto=None):
    valor = input(f"{texto}{'' if defecto is None else f' [{defecto}]'}: ").strip()
    if valor:
        return valor
    if defecto is None:
        raise Cancelado
    return str(defecto)


def numero(texto, defecto):
    while True:
        try:
            return float(leer(texto, defecto).replace(",", "."))
        except ValueError:
            print("Escribe un número, por ejemplo 3,43.")


def clave(texto="Contraseña"):
    # getpass no muestra lo que se escribe. Sin terminal (pruebas) se lee la línea normal.
    valor = getpass(texto + " (no se ve al escribir): ") if sys.stdin.isatty() else input(texto + ": ")
    if not valor:
        raise Cancelado
    return valor


def elegir(titulo, opciones, salida="Volver"):
    """Muestra una lista numerada y devuelve la posición elegida, o None para volver."""
    print(f"\n{titulo}\n")
    for i, opcion in enumerate(opciones, 1):
        print(f"{i}. {opcion}")
    print(f"0. {salida}")
    while True:
        valor = input("\nElige una opción: ").strip()
        if valor in ("0", ""):
            return None
        if valor.isdecimal() and int(valor) <= len(opciones):
            return int(valor) - 1
        print("Esa opción no existe.")


def menu(titulo, opciones, salida="Volver"):
    """opciones: lista de (texto, función) o una función que la arma, si cambia con la sesión."""
    while True:
        actuales = opciones() if callable(opciones) else opciones
        i = elegir(titulo, [texto for texto, _ in actuales], salida)
        if i is None:
            return
        try:
            actuales[i][1]()
        except Cancelado:
            print("Cancelado.")
        except EOFError:
            raise
        except Exception:
            print("\nFalló el backend. Este es el detalle para corregirlo:\n")
            traceback.print_exc(file=sys.stdout)


def coma(valor, decimales=2):
    return f"{valor:.{decimales}f}".replace(".", ",")


def pedir(metodo, ruta, cuerpo=None, **parametros):
    """Llama a la API. Muestra la ruta y el código; devuelve los datos, o None si la API rechazó la petición."""
    respuesta = cliente.request(metodo, ruta, json=cuerpo, params=parametros or None)
    print(f"\n[{metodo} {ruta} → {respuesta.status_code}]")
    datos = respuesta.json() if respuesta.content else {}
    if respuesta.is_success:
        return datos
    print("Error:", "\n       ".join(datos.get("errores") or [datos.get("error", "sin detalle")]))
    return None


# ---------- 1. Calculadoras ----------

def retardo_entre_cajas():
    cajas = [{"nombre": nombre, "posicion": {"x": 0, "y": numero(f"Posición de {nombre} (m)", y), "z": 0}}
             for nombre, y in (("Caja 1", 0), ("Caja 2", "3,43"))]
    receptor = {"nombre": "Público", "posicion": {"x": 0, "y": numero("Posición del público (m)", "13,43"), "z": 0}}
    r = pedir("POST", "/api/calculos/retardo",
              {"fuentes": cajas, "receptor": receptor, "velocidad": numero("Velocidad del sonido (m/s)", 343)})
    if r:
        for llegada, ajuste in zip(r["llegadas"], r["ajustes"]):
            print(f"{llegada['fuente']}: {coma(llegada['distancia'])} m, llega a los {coma(llegada['tiempo'] * 1000)} ms. "
                  f"Retardo que necesita: {coma(ajuste['ajuste'] * 1000)} ms")


def velocidad():
    r = pedir("POST", "/api/calculos/velocidad-sonido", {"temperatura": numero("Temperatura (°C)", 20)})
    if r:
        print(f"Velocidad del sonido: {coma(r['velocidad'])} m/s")


def longitud():
    r = pedir("POST", "/api/calculos/longitud-onda",
              {"frecuencia": numero("Frecuencia (Hz)", 1000), "velocidad": numero("Velocidad del sonido (m/s)", 343)})
    if r:
        print(f"λ = {coma(r['lambda'], 3)} m · λ/2 = {coma(r['mediaLambda'], 3)} m · λ/4 = {coma(r['cuartoLambda'], 3)} m")


def fase():
    r = pedir("POST", "/api/calculos/fase", {
        "frecuencia": numero("Frecuencia (Hz)", 100), "diferenciaTiempo": numero("Diferencia de tiempo (ms)", "2,5") / 1000})
    if r:
        print(f"Diferencia de fase: {coma(r['envueltaGrados'])}°")


def nivel():
    r = pedir("POST", "/api/calculos/spl", {
        "nivelReferencia": numero("Nivel de referencia (dB)", 100), "distanciaReferencia": numero("Medido a (m)", 1),
        "distancia": numero("Distancia del público (m)", 2), "escala": "calibrada"})
    if r:
        print(f"Nivel en el público: {coma(r['nivel'])} dB")


# ---------- 2 a 5. Escenarios ----------

def abrir_escenario(*tipos):
    """Elige un ejemplo del proyecto o un archivo propio."""
    ejemplos = [json.loads(p.read_text("utf-8-sig")) for p in sorted(EJEMPLOS.glob("*.msound.json"))]
    ejemplos = [e for e in ejemplos if not tipos or e["analisis"]["tipo"] in tipos]
    i = elegir("Escenario", [e["nombre"] for e in ejemplos] + ["Abrir otro archivo…"])
    if i is None:
        raise Cancelado
    return ejemplos[i] if i < len(ejemplos) else leer_archivo()


def leer_archivo():
    ruta = Path(leer("Ruta del archivo").strip('"'))
    try:
        return json.loads(ruta.read_text("utf-8-sig"))
    except (OSError, ValueError) as error:
        print("No se pudo leer:", error)
        raise Cancelado


def dibujar(mapa):
    """El mapa de cobertura con letras: cada tono abarca 6 dB por debajo del máximo."""
    niveles = [n if isinstance(n, (int, float)) else None for n in mapa["niveles"]]
    validos = [n for n in niveles if n is not None]
    if not validos:
        print("El mapa no tiene puntos con nivel.")
        return
    maximo, xs, ys = max(validos), mapa["xs"], mapa["ys"]
    salto_x, salto_y = -(-len(xs) // 60), -(-len(ys) // 24)
    tonos = "█▓▒░·"
    print("\nFondo del público")
    for j in reversed(range(0, len(ys), salto_y)):
        fila = niveles[j * len(xs):(j + 1) * len(xs):salto_x]
        print("  " + "".join(" " if n is None else tonos[min(4, int((maximo - n) // 6))] for n in fila)
              + f"  {coma(ys[j], 1)} m")
    print("Escenario · █ hasta 6 dB bajo el máximo, ▓ 12, ▒ 18, ░ 24, · menos")
    print(f"{len(niveles)} puntos · de {coma(min(validos))} a {coma(maximo)} dB ({mapa['escala']})")


def cobertura(e):
    variantes = list(e["variantes"])
    cual = variantes[0]
    if len(variantes) > 1:
        i = elegir("Variante", [e["variantes"][v]["nombre"] for v in variantes])
        if i is None:
            raise Cancelado
        cual = variantes[i]
    previo = e["analisis"].get("espectro") or {}
    actual = previo["banda"]["centro"] if previo.get("tipo") == "banda" else previo.get("frecuencia", 1000)
    frecuencia = leer("Frecuencia (Hz). Enter conserva la del escenario", coma(actual, 0))
    if frecuencia != coma(actual, 0):
        try:
            e["analisis"]["espectro"] = {"tipo": "frecuencia", "frecuencia": float(frecuencia.replace(",", "."))}
        except ValueError:
            print("Esa frecuencia no es un número.")
            raise Cancelado
    mapa = pedir("POST", "/api/v1/mapas", e, variante=cual)
    if mapa:
        dibujar(mapa)


def comparar(e):
    r = pedir("POST", "/api/calculos/escenario", {"escenario": e})
    if r:
        mostrar_ab(r)


def mostrar_ab(r):
    datos = r["resultado"]
    print(f"Cifras A/B · {r['escenario']['nombre']}")
    if r["tipo"] == "retardo":
        for fila in datos["filas"]:
            b = fila.get("despues")
            print(f"{fila['receptorNombre']}: separación en A {coma(fila['antes']['separacion'] * 1000)} ms"
                  + (f" · en B {coma(b['separacion'] * 1000)} ms" if b else ""))
        return
    print(f"{'':28}{'A':>10}{'B':>10}")
    for texto, campo in (("Nivel mínimo (dB)", "minimo"), ("Nivel medio, P50 (dB)", "p50"), ("Nivel máximo (dB)", "maximo"),
                         ("Dispersión P90−P10 (dB)", "dispersion"), ("Público en el rango (%)", "porcentajeEnRango")):
        print(f"{texto:28}{coma(datos['a'][campo]):>10}{coma(datos['b'][campo]):>10}")


def proponer(e):
    receptores = e.get("receptores") or []
    i = elegir("Alinear en", [r["nombre"] for r in receptores])
    if i is None:
        raise Cancelado
    r = pedir("POST", "/api/v1/retardos/alinear", e, receptorId=receptores[i]["id"])
    if r:
        for ajuste in r["resultado"]["ajustes"]:
            print(f"{ajuste['nombre']}: añadir {coma(ajuste['anadido'] * 1000)} ms")


def asistente():
    proponer(abrir_escenario("retardo"))
    print("La explicación en palabras del asistente solo existe en la web.")


# ---------- 7 y 9. Cuenta, planos y escenarios guardados ----------

def usuario_actual():
    respuesta = cliente.get("/api/auth/yo")
    return respuesta.json()["usuario"] if respuesta.is_success else None


def crear_cuenta():
    datos = {"nombreCompleto": leer("Nombre completo"), "usuario": leer("Usuario"), "correo": leer("Correo electrónico"), "contrasena": clave()}
    r = pedir("POST", "/api/auth/registro", datos)
    if r:
        print(f"Cuenta «{r['usuario']['usuario']}» creada. La sesión quedó abierta.")


def iniciar_sesion():
    r = pedir("POST", "/api/auth/entrar", {"usuario": leer("Usuario"), "contrasena": clave()})
    if r:
        print(f"Hola, {r['usuario']['usuario']}.")


def olvide_clave():
    if pedir("POST", "/api/auth/recuperar", {"correo": leer("Correo electrónico")}):
        print("Si ese correo tiene una cuenta, llegará un enlace.")


def usar_enlace():
    codigo = leer("Pega el enlace del correo").rsplit("recuperar=", 1)[-1]
    r = pedir("POST", "/api/auth/restablecer", {"token": codigo, "contrasena": clave("Contraseña nueva")})
    if r:
        print(f"Contraseña cambiada. Ya puedes entrar como «{r['usuario']}».")


def cambiar_correo():
    r = pedir("POST", "/api/auth/correo", {"correo": leer("Correo nuevo"), "contrasena": clave("Tu contraseña")})
    if r:
        print("Correo de recuperación:", r["correo"])


def cerrar_sesion():
    if pedir("POST", "/api/auth/salir", {}):
        print("Sesión cerrada.")


def elegir_documento(tipo):
    r = pedir("GET", f"/api/{tipo}")
    if r is None:
        raise Cancelado
    if not r["documentos"]:
        print("Todavía no hay documentos guardados.")
        raise Cancelado
    i = elegir("Documentos", [f"{d['nombre']} · revisión {d['revision']} · {d['bytes']} bytes" for d in r["documentos"]])
    if i is None:
        raise Cancelado
    return r["documentos"][i]


def subir(tipo):
    r = pedir("POST", f"/api/{tipo}", {"contenido": leer_archivo() if tipo == "planos" else abrir_escenario()})
    if r:
        print(f"«{r['documento']['nombre']}» guardado.")


def descargar(tipo):
    d = elegir_documento(tipo)
    r = pedir("GET", f"/api/{tipo}/{d['id']}")
    if r:
        destino = Path(leer("Guardar como", f"{d['id']}.json"))
        if destino.exists() and leer(f"{destino} ya existe. ¿Reemplazar? (s/n)", "n").lower() != "s":
            raise Cancelado
        destino.write_text(json.dumps(r["contenido"], ensure_ascii=False, indent=2), "utf8")
        print("Guardado en", destino.resolve())


def borrar(tipo):
    d = elegir_documento(tipo)
    if leer(f"¿Borrar «{d['nombre']}»? No se puede deshacer (s/n)", "n").lower() != "s":
        raise Cancelado
    if pedir("DELETE", f"/api/{tipo}/{d['id']}", revision=d["revision"]):
        print("Borrado.")


def ver_plano():
    d = elegir_documento("planos")
    r = pedir("GET", f"/api/planos/{d['id']}")
    if r:
        plano = r["contenido"]
        elementos = plano.get("elementos") or []
        print(f"{d['nombre']} · tarima de {plano.get('ancho')} × {plano.get('fondo')} m · elementos: {len(elementos)}")
        for e in elementos:
            canales = ", ".join(str(c.get("canal")) for c in e.get("entradas") or [] if c.get("canal"))
            print(f"- {e.get('etiqueta') or e.get('tipo')} en ({e.get('x')}, {e.get('y')})"
                  + (f" · canales {canales}" if canales else ""))


def ab_guardado():
    r = pedir("GET", f"/api/escenarios/{elegir_documento('escenarios')['id']}/ab")
    if r:
        mostrar_ab(r)


def documentos(tipo, *extra):
    return [*extra, ("Subir un archivo", lambda: subir(tipo)), ("Descargar", lambda: descargar(tipo)), ("Borrar", lambda: borrar(tipo))]


def opciones_cuenta():
    usuario = usuario_actual()
    if not usuario:
        return [("Crear cuenta", crear_cuenta), ("Iniciar sesión", iniciar_sesion),
                ("Olvidé mi contraseña", olvide_clave), ("Ya tengo el enlace del correo", usar_enlace)]
    print(f"\nSesión iniciada como {usuario['usuario']} · correo: {usuario['correo'] or 'sin registrar'}")
    return [("Mis escenarios", lambda: menu("MIS ESCENARIOS", documentos("escenarios", ("Calcular A/B", ab_guardado)))),
            ("Mis planos del Stage Plot", stage_plot), ("Cambiar correo de recuperación", cambiar_correo),
            ("Cerrar sesión", cerrar_sesion)]


def stage_plot():
    print("\nEl dibujo se hace en la web. Aquí se prueban los planos guardados en la cuenta.")
    if not usuario_actual():
        print("Primero inicia sesión en Mi cuenta.")
        return
    menu("STAGE PLOT", documentos("planos", ("Ver un plano", ver_plano)))


# ---------- Menú principal ----------

def solo_web(motivo):
    return lambda: print(f"\n{motivo} Esta parte no pasa por el backend: pruébala en la web.")


PRINCIPAL = [
    ("Montar el escenario", stage_plot),
    ("Predecir el sonido", lambda: menu("PREDECIR EL SONIDO", [
        ("Interferencias entre dos cajas", lambda: cobertura(abrir_escenario("interferencia"))),
        ("Arreglo vertical (line array)", lambda: menu("ARREGLO VERTICAL", [
            ("Comparar A y B", lambda: comparar(abrir_escenario("arreglo"))),
            ("Mapa en planta", lambda: cobertura(abrir_escenario("arreglo")))])),
        ("Asistente de retardos", asistente),
        ("Escenario guardado", lambda: menu("ESCENARIO GUARDADO", [
            ("Reproducir A/B", lambda: comparar(abrir_escenario("retardo", "arreglo"))),
            ("Mapa de cobertura", lambda: cobertura(abrir_escenario("interferencia", "arreglo"))),
            ("Proponer B alineando A en un receptor", lambda: proponer(abrir_escenario("retardo")))])),
        ("Visor 3D", solo_web("El visor es un dibujo en 3D."))])),
    ("Medir en el sitio", solo_web("La medición usa el micrófono del navegador.")),
    ("Calculadoras", lambda: menu("CALCULADORAS", [
        ("Retardo entre cajas", retardo_entre_cajas), ("Velocidad del sonido", velocidad),
        ("Longitud de onda", longitud), ("Diferencia de fase", fase), ("Nivel (SPL)", nivel)])),
    ("Mi cuenta", lambda: menu("MI CUENTA", opciones_cuenta)),
]


def principal():
    global cliente
    for flujo in (sys.stdin, sys.stdout):
        flujo.reconfigure(encoding="utf8") if not flujo.isatty() else None
    sys.path.insert(0, str(RAIZ))
    warnings.filterwarnings("ignore", message="Using `httpx`")
    from fastapi.testclient import TestClient

    from backend.api import api
    from backend.correo import cargar
    from backend.local import PRIVADO, base_local

    cargar(PRIVADO / "correo.json")
    with base_local(), TestClient(api, base_url="http://127.0.0.1:5173") as cliente:
        print("\nM-SOUND · AUDIO TECHNOLOGY\n\nSimulación acústica en campo directo.")
        menu("¿QUÉ VAS A HACER?", PRINCIPAL, "Salir")
    print("\nHasta luego.")


if __name__ == "__main__":
    # Visual Studio Code puede usar otro Python: se cambia solo al del proyecto, que tiene las dependencias.
    propio = ENTORNO / "Scripts/python.exe"
    if propio.is_file() and Path(sys.prefix).resolve() != ENTORNO.resolve():
        sys.exit(subprocess.call([propio, __file__]))
    try:
        principal()
    except (KeyboardInterrupt, EOFError):
        print("\nHasta luego.")
    except ImportError as error:
        sys.exit(f"Falta instalar el entorno ({error.name}). Sigue los pasos de docs/arquitectura.md.")
