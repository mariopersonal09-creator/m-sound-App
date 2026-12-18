"""Lectura y validación de escenarios .msound.json, versión 1.

Mismo contrato que compartido/core/escenario.ts: cada error lleva la ruta del campo, los campos
desconocidos se ignoran y nada se corrige solo. Las pruebas comparan los mensajes de los dos lectores.
"""
from copy import deepcopy
from math import pi

from .arreglo import exigir_configuracion
from .base import ErrorDeEntrada, es_numero, es_texto, fijo, procedencia, texto
from .directividad import Polar, leer_perfil
from .suma import puntos_de_malla

FORMATO = "msound-escenario"
VERSION = 1
MODELO_CALCULO = "campo_directo_v1"
ORIGENES = ("modelo_ideal", "medicion", "perfil_fabricante")
ESCALAS = ("relativa", "calibrada")

# PASOS_MIGRACION[n] convierte la versión n en la n + 1. Debe tener los mismos pasos que
# compartido/core/escenario_migracion.ts. En la versión 1 no hay nada que migrar.
PASOS_MIGRACION = {}


class EscenarioInvalido(ErrorDeEntrada):
    def __init__(self, errores):
        super().__init__("Escenario", " ".join(errores))
        self.errores = errores


class _Validador:
    def __init__(self):
        self.errores = []

    def error(self, ruta, mensaje):
        self.errores.append(f"{ruta}: {mensaje}")
        return False

    def objeto(self, ruta, v):
        return isinstance(v, dict) or self.error(ruta, "falta o no es un objeto.")

    def texto(self, ruta, v):
        return es_texto(v) or self.error(ruta, "debe ser un texto no vacío.")

    def numero(self, ruta, v, regla="cualquiera"):
        if not es_numero(v):
            return self.error(ruta, "debe ser un número finito.")
        if regla == "positivo" and v <= 0:
            return self.error(ruta, "debe ser mayor que 0.")
        if regla == "no_negativo" and v < 0:
            return self.error(ruta, "no puede ser negativo.")
        return True

    def uno(self, ruta, v, opciones):
        return v in opciones or self.error(ruta, f"debe ser {' o '.join(f'«{o}»' for o in opciones)}.")

    def booleano(self, ruta, v):
        return isinstance(v, bool) or self.error(ruta, "debe ser true o false.")

    def numeros(self, ruta, objeto, claves, regla="cualquiera"):
        """Revisa todas las claves aunque falle la primera."""
        return all([self.numero(f"{ruta}.{k}", objeto.get(k), regla) for k in claves])

    def punto(self, ruta, v, ejes="xyz"):
        return self.objeto(ruta, v) and self.numeros(ruta, v, ejes)

    def lista(self, ruta, v, vacia=True):
        if not isinstance(v, list):
            return self.error(ruta, "falta o no es una lista.")
        return bool(v) or vacia or self.error(ruta, "necesita al menos un elemento.")

    def ids(self, ruta, lista):
        vistos = set()
        for i, e in enumerate(lista):
            clave = e.get("id") if isinstance(e, dict) else None
            if self.texto(f"{ruta}[{i}].id", clave):
                if clave in vistos:
                    self.error(f"{ruta}[{i}].id", f"«{clave}» está repetido.")
                vistos.add(clave)
        return vistos

    def nucleo(self, ruta, funcion, *args):
        try:
            funcion(*args)
        except ErrorDeEntrada as e:
            self.error(ruta, str(e))


def _ambiente(v, a):
    if not v.objeto("ambiente", a):
        return
    v.uno("ambiente.medio", a.get("medio"), ("aire_homogeneo",))
    v.uno("ambiente.propagacion", a.get("propagacion"), ("campo_directo",))
    c_bien = v.numero("ambiente.velocidadSonido", a.get("velocidadSonido"), "positivo")
    if not v.uno("ambiente.origenVelocidad", a.get("origenVelocidad"), ("fijada", "estimada_por_temperatura")):
        return
    if a["origenVelocidad"] == "estimada_por_temperatura":
        if not v.numero("ambiente.temperaturaC", a.get("temperaturaC")):
            return
        estimada = 331.3 + 0.606 * a["temperaturaC"]
        if c_bien and abs(a["velocidadSonido"] - estimada) > 0.05:
            v.error("ambiente.velocidadSonido",
                    f"no coincide con la temperatura ({texto(a['temperaturaC'])} °C da {fijo(estimada, 2)} m/s). "
                    "Corrige una de las dos.")
    elif "temperaturaC" in a:
        v.numero("ambiente.temperaturaC", a["temperaturaC"])


def _malla(v, ruta, m):
    if not v.objeto(ruta, m):
        return
    if (v.numeros(ruta, m, ("xMin", "xMax", "yMin", "yMax", "alturaOido"))
            and v.numero(f"{ruta}.paso", m.get("paso"), "positivo")):
        v.nucleo(ruta, puntos_de_malla, m)


def _espectro(v, ruta, e):
    if not v.objeto(ruta, e) or not v.uno(f"{ruta}.tipo", e.get("tipo"), ("frecuencia", "banda")):
        return
    if e["tipo"] == "frecuencia":
        v.numero(f"{ruta}.frecuencia", e.get("frecuencia"), "positivo")
        return
    v.uno(f"{ruta}.excitacion", e.get("excitacion"), ("rosa", "blanca"))
    b = e.get("banda")
    if v.objeto(f"{ruta}.banda", b) and v.numeros(f"{ruta}.banda", b, ("centro", "inferior", "superior"), "positivo"):
        if not b["inferior"] < b["centro"] < b["superior"]:
            v.error(f"{ruta}.banda", "debe cumplir inferior < centro < superior.")


def _polar(v, ruta, p):
    if not v.uno(f"{ruta}.tipo", p.get("tipo"), ("omnidireccional", "gaussiana", "tabla")):
        return
    v.numero(f"{ruta}.frecuencia", p.get("frecuencia"), "positivo")
    if p["tipo"] == "gaussiana":
        v.numeros(ruta, p, ("aperturaH", "aperturaV"), "positivo")
    elif p["tipo"] == "tabla":
        v.texto(f"{ruta}.nombre", p.get("nombre"))
        v.uno(f"{ruta}.origen", p.get("origen"), ORIGENES)
        if not isinstance(p.get("supuestos"), list) or not all(map(es_texto, p["supuestos"])):
            v.error(f"{ruta}.supuestos", "debe ser una lista de textos.")
        curvas = (v.objeto(f"{ruta}.horizontal", p.get("horizontal"))
                  and v.objeto(f"{ruta}.vertical", p.get("vertical")))
        if curvas and es_numero(p.get("frecuencia")) and es_texto(p.get("nombre")):
            v.nucleo(ruta, Polar, p["nombre"], p["frecuencia"], p["horizontal"], p["vertical"],
                     procedencia("modelo_ideal", "relativa", []))


def _puntual(v, ruta, f, polares):
    v.punto(f"{ruta}.posicion", f.get("posicion"))
    v.numero(f"{ruta}.retardo", f.get("retardo"), "no_negativo")
    if "latenciaPropia" in f:
        v.numero(f"{ruta}.latenciaPropia", f["latenciaPropia"], "no_negativo")
    if "origenLatencia" in f:
        v.uno(f"{ruta}.origenLatencia", f["origenLatencia"], ("medicion", "declarada"))
    if "incertidumbreLatencia" in f:
        v.numero(f"{ruta}.incertidumbreLatencia", f["incertidumbreLatencia"], "no_negativo")
    if "latenciaPropia" not in f and ("origenLatencia" in f or "incertidumbreLatencia" in f):
        v.error(f"{ruta}.latenciaPropia", "falta: el origen o la incertidumbre de la latencia necesitan su valor.")
    if "acustica" not in f:
        return
    r, a = f"{ruta}.acustica", f["acustica"]
    if not v.objeto(r, a):
        return
    if v.objeto(f"{r}.orientacion", a.get("orientacion")):
        v.numeros(f"{r}.orientacion", a["orientacion"], ("azimut", "elevacion"))
    if v.texto(f"{r}.polarId", a.get("polarId")) and a["polarId"] not in polares:
        v.error(f"{r}.polarId", f"no existe la polar «{a['polarId']}» en recursos.polares.")
    v.numero(f"{r}.nivelEje", a.get("nivelEje"))
    v.numero(f"{r}.distanciaReferencia", a.get("distanciaReferencia"), "positivo")
    v.uno(f"{r}.escala", a.get("escala"), ESCALAS)
    v.numero(f"{r}.fasePropia", a.get("fasePropia"))
    v.booleano(f"{r}.polaridadInvertida", a.get("polaridadInvertida"))


def configuracion_de(f, perfil, nombre):
    """Configuración geométrica de un arreglo. Con perfil, la caja sale del perfil."""
    cfg = {**f["configuracion"], "nombre": nombre}
    if perfil:
        cfg.update(altura=perfil["elemento"]["altura_m"],
                   retrocesoCentro=perfil["elemento"]["retroceso_centro_acustico_m"],
                   angulosPermitidos=[a * pi / 180 for a in perfil["angulos_permitidos_grados"]])
    return cfg


def _arreglo(v, ruta, f, polares, perfiles):
    perfil = None
    if "perfilId" in f:
        perfil = perfiles.get(f["perfilId"]) if isinstance(f["perfilId"], str) else None
        if not perfil:
            v.error(f"{ruta}.perfilId", f"no existe el perfil «{texto(f['perfilId'])}» en recursos.perfiles.")
    n = 0
    c = f.get("configuracion")
    if v.objeto(f"{ruta}.configuracion", c):
        if perfil and any(k in c for k in ("altura", "retrocesoCentro", "angulosPermitidos")):
            v.error(f"{ruta}.configuracion", "con perfilId, la altura, el retroceso y los ángulos permitidos salen "
                                             "del perfil: no los repitas aquí.")
        nombre = f["nombre"] if es_texto(f.get("nombre")) else "?"
        v.nucleo(f"{ruta}.configuracion", exigir_configuracion, configuracion_de(f, perfil, nombre))
        if isinstance(c.get("angulos"), list):
            n = len(c["angulos"]) + 1
    r, el = f"{ruta}.elementos", f.get("elementos")
    if not v.objeto(r, el):
        return
    d = el.get("directividad")
    if (v.objeto(f"{r}.directividad", d)
            and v.uno(f"{r}.directividad.tipo", d.get("tipo"), ("polar_fija", "linea_continua", "perfil"))):
        if d["tipo"] == "perfil":
            if "perfilId" not in f:
                v.error(f"{r}.directividad", "el tipo «perfil» necesita perfilId en la fuente.")
        else:
            if v.texto(f"{r}.directividad.polarId", d.get("polarId")) and d["polarId"] not in polares:
                v.error(f"{r}.directividad.polarId", f"no existe la polar «{d['polarId']}» en recursos.polares.")
            v.numero(f"{r}.nivelEje", el.get("nivelEje"))
            v.numero(f"{r}.distanciaReferencia", el.get("distanciaReferencia"), "positivo")
            v.uno(f"{r}.escala", el.get("escala"), ESCALAS)
    for k, regla in (("ganancias", "cualquiera"), ("retardos", "no_negativo"), ("polaridades", None)):
        if k not in el or not v.lista(f"{r}.{k}", el[k]):
            continue
        if n and len(el[k]) != n:
            v.error(f"{r}.{k}", f"hace falta un valor por elemento ({n}).")
        for i, x in enumerate(el[k]):
            if regla:
                v.numero(f"{r}.{k}[{i}]", x, regla)
            else:
                v.booleano(f"{r}.{k}[{i}]", x)


def _variante(v, ruta, va, polares, perfiles):
    if not v.objeto(ruta, va):
        return
    v.texto(f"{ruta}.nombre", va.get("nombre"))
    if not v.lista(f"{ruta}.fuentes", va.get("fuentes"), vacia=False):
        return
    v.ids(f"{ruta}.fuentes", va["fuentes"])
    nombres = set()
    for i, f in enumerate(va["fuentes"]):
        r = f"{ruta}.fuentes[{i}]"
        if not v.objeto(r, f):
            continue
        v.texto(f"{r}.nombre", f.get("nombre"))
        if v.uno(f"{r}.tipo", f.get("tipo"), ("puntual", "arreglo")):
            if f["tipo"] == "puntual":
                _puntual(v, r, f, polares)
            else:
                _arreglo(v, r, f, polares, perfiles)
        if es_texto(f.get("nombre")):
            if f["nombre"] in nombres:
                v.error(f"{r}.nombre", f"«{f['nombre']}» está repetido en la variante.")
            nombres.add(f["nombre"])


def _analisis(v, a, receptores, zonas, variantes):
    if not v.objeto("analisis", a):
        return
    v.uno("analisis.tipo", a.get("tipo"), ("retardo", "interferencia", "arreglo"))
    for k, conjunto, que in (("receptorAlineacionId", receptores, "el receptor"),
                             ("receptorPrincipalId", receptores, "el receptor"),
                             ("zonaAudienciaId", zonas, "la zona de audiencia")):
        if k in a and v.texto(f"analisis.{k}", a[k]) and a[k] not in conjunto:
            v.error(f"analisis.{k}", f"no existe {que} «{a[k]}».")
    if "rangoNivel" in a and v.objeto("analisis.rangoNivel", a["rangoNivel"]):
        r = a["rangoNivel"]
        if (v.numero("analisis.rangoNivel.minimo", r.get("minimo"))
                and v.numero("analisis.rangoNivel.maximo", r.get("maximo")) and r["maximo"] < r["minimo"]):
            v.error("analisis.rangoNivel", "el máximo debe ser mayor o igual que el mínimo.")
    if "espectro" in a:
        _espectro(v, "analisis.espectro", a["espectro"])
    if "modoSuma" in a:
        v.uno("analisis.modoSuma", a["modoSuma"], ("coherente", "incoherente"))
    for k, claves in (("corte", ("azimut", "uMin", "uMax", "zMin", "zMax")),
                      ("perfil", ("azimut", "desde", "hasta", "alturaOido"))):
        if k in a and v.objeto(f"analisis.{k}", a[k]):
            v.punto(f"analisis.{k}.origen", a[k].get("origen"), "xy")
            v.numeros(f"analisis.{k}", a[k], claves)
            v.numero(f"analisis.{k}.paso", a[k].get("paso"), "positivo")
    if "consulta" in a and v.objeto("analisis.consulta", a["consulta"]):
        _consulta(v, a["consulta"], receptores, variantes)


def _consulta(v, c, receptores, variantes):
    raiz = "analisis.consulta"
    v.uno(f"{raiz}.accion", c.get("accion"), ("alinear_en", "evaluar_ab"))
    v.uno(f"{raiz}.origen", c.get("origen"), ("menu", "texto"))
    if c.get("accion") == "alinear_en" and "receptorId" not in c:
        v.error(f"{raiz}.receptorId", "«alinear_en» necesita un receptor.")
    if "receptorId" in c and v.texto(f"{raiz}.receptorId", c["receptorId"]) and c["receptorId"] not in receptores:
        v.error(f"{raiz}.receptorId", f"no existe el receptor «{c['receptorId']}».")
    if "texto" in c and not isinstance(c["texto"], str):
        v.error(f"{raiz}.texto", "debe ser un texto.")
    ruta = f"{raiz}.llegadasMedidas"
    if "llegadasMedidas" not in c or not v.objeto(ruta, c["llegadasMedidas"]):
        return
    if c.get("accion") != "alinear_en":
        v.error(ruta, "solo tiene sentido con «alinear_en».")
    a = variantes.get("A") if isinstance(variantes, dict) else None
    fuentes = a.get("fuentes") if isinstance(a, dict) else None
    cajas = [f.get("id") for f in fuentes if isinstance(f, dict)] if isinstance(fuentes, list) else []
    for clave, tiempo in c["llegadasMedidas"].items():
        if clave not in cajas:
            v.error(f"{ruta}.{clave}", f"no existe la caja «{clave}» en la variante A.")
        v.numero(f"{ruta}.{clave}", tiempo)


def _requisitos(v, e):
    """Lo que cada tipo de análisis necesita para calcularse. Solo se revisa si lo demás es válido."""
    a, tipo = e["analisis"], e["analisis"]["tipo"]
    fuentes = [(f"variantes.{n}.fuentes[{i}]", f) for n in "AB" if n in e["variantes"]
               for i, f in enumerate(e["variantes"][n]["fuentes"])]
    if tipo in ("retardo", "interferencia"):
        if not e["receptores"]:
            v.error("receptores", f"el análisis «{tipo}» necesita al menos un receptor.")
        for ruta, f in fuentes:
            if f["tipo"] != "puntual":
                v.error(f"{ruta}.tipo", f"el análisis «{tipo}» solo admite fuentes «puntual».")
            elif tipo == "interferencia" and "acustica" not in f:
                v.error(f"{ruta}.acustica", "el análisis «interferencia» la necesita.")
    if tipo in ("interferencia", "arreglo"):
        for k in ("espectro", "modoSuma"):
            if k not in a:
                v.error(f"analisis.{k}", f"el análisis «{tipo}» lo necesita.")
    if tipo == "arreglo":
        for k in ("zonaAudienciaId", "rangoNivel"):
            if k not in a:
                v.error(f"analisis.{k}", "el análisis «arreglo» lo necesita.")
        for ruta, f in fuentes:
            if f["tipo"] != "arreglo":
                v.error(f"{ruta}.tipo", "el análisis «arreglo» solo admite fuentes «arreglo».")


def _recursos(v, r):
    polares, perfiles = frozenset(), {}
    if v.lista("recursos.polares", r.get("polares")):
        polares = v.ids("recursos.polares", r["polares"])
        for i, p in enumerate(r["polares"]):
            if v.objeto(f"recursos.polares[{i}]", p):
                _polar(v, f"recursos.polares[{i}]", p)
    if v.lista("recursos.perfiles", r.get("perfiles")):
        v.ids("recursos.perfiles", r["perfiles"])
        for i, p in enumerate(r["perfiles"]):
            if not v.objeto(f"recursos.perfiles[{i}]", p):
                continue
            perfil, faltantes, errores = leer_perfil(p.get("perfil"))
            for f in faltantes:
                v.error(f"recursos.perfiles[{i}].perfil.{f}", "falta (el perfil debe estar completo para usarse).")
            for m in errores:
                v.error(f"recursos.perfiles[{i}].perfil", m)
            if perfil and es_texto(p.get("id")):
                perfiles[p["id"]] = perfil
    return polares, perfiles


def validar_escenario(e):
    """Lista de errores con la ruta de cada campo; vacía si el escenario es válido."""
    v = _Validador()
    if not v.objeto("(raíz)", e):
        return v.errores
    if e.get("formato") != FORMATO:
        v.error("formato", f"debe ser «{FORMATO}».")
    if not es_numero(e.get("version")) or e["version"] != VERSION:
        v.error("version", f"debe ser {VERSION}.")
    v.texto("id", e.get("id"))
    v.texto("nombre", e.get("nombre"))
    if "descripcion" in e and not isinstance(e["descripcion"], str):
        v.error("descripcion", "debe ser un texto.")
    if v.texto("modeloCalculo", e.get("modeloCalculo")) and e["modeloCalculo"] != MODELO_CALCULO:
        v.error("modeloCalculo", f"«{e['modeloCalculo']}» no es el modelo de este programa («{MODELO_CALCULO}»).")
    _ambiente(v, e.get("ambiente"))

    receptores = zonas = polares = frozenset()
    perfiles = {}
    if v.lista("receptores", e.get("receptores")):
        receptores = v.ids("receptores", e["receptores"])
        for i, r in enumerate(e["receptores"]):
            if v.objeto(f"receptores[{i}]", r):
                v.texto(f"receptores[{i}].nombre", r.get("nombre"))
                v.punto(f"receptores[{i}].posicion", r.get("posicion"))
    if v.lista("audiencia", e.get("audiencia")):
        zonas = v.ids("audiencia", e["audiencia"])
        for i, z in enumerate(e["audiencia"]):
            if v.objeto(f"audiencia[{i}]", z):
                v.texto(f"audiencia[{i}].nombre", z.get("nombre"))
                _malla(v, f"audiencia[{i}].malla", z.get("malla"))
    if v.objeto("recursos", e.get("recursos")):
        polares, perfiles = _recursos(v, e["recursos"])

    variantes = e.get("variantes")
    if v.objeto("variantes", variantes):
        _variante(v, "variantes.A", variantes.get("A"), polares, perfiles)
        if "B" in variantes:
            _variante(v, "variantes.B", variantes["B"], polares, perfiles)
    _analisis(v, e.get("analisis"), receptores, zonas, variantes)
    if v.objeto("procedencia", e.get("procedencia")):
        p = e["procedencia"]
        v.uno("procedencia.origen", p.get("origen"), ORIGENES)
        v.uno("procedencia.escala", p.get("escala"), ESCALAS)
        if not isinstance(p.get("supuestos"), list) or not all(isinstance(s, str) for s in p["supuestos"]):
            v.error("procedencia.supuestos", "debe ser una lista de textos.")
        if "referenciaTemporalComun" in p:
            v.booleano("procedencia.referenciaTemporalComun", p["referenciaTemporalComun"])
    if not v.errores:
        _requisitos(v, e)
    return v.errores


def leer_escenario(datos):
    """Comprueba formato y versión, migra si hace falta y valida. Lanza EscenarioInvalido."""
    if not isinstance(datos, dict):
        raise EscenarioInvalido(["(raíz): el archivo debe contener un objeto."])
    if datos.get("formato") != FORMATO:
        raise EscenarioInvalido([
            f"formato: este archivo no es un escenario de M-Sound (se esperaba «{FORMATO}»)."])
    version = datos.get("version")
    if not es_numero(version) or version != int(version) or version < 1:
        raise EscenarioInvalido(["version: debe ser un entero mayor o igual que 1."])
    if version > VERSION:
        raise EscenarioInvalido([f"version: este escenario es de la versión {texto(version)}; "
                                 f"esta app lee hasta la {VERSION}. No se cambió nada."])
    for n in range(int(version), VERSION):
        if n not in PASOS_MIGRACION:
            raise EscenarioInvalido([f"version: no se pudo migrar desde la versión {n}."])
        datos = {**PASOS_MIGRACION[n](deepcopy(datos)), "version": n + 1}
    errores = validar_escenario(datos)
    if errores:
        raise EscenarioInvalido(errores)
    return datos
