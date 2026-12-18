"""Directividad de las fuentes: polares de magnitud, línea continua y perfiles con fase.

`preparar(azimut, elevacion, c)` recibe matrices de ángulos vistos desde la caja (rad) y devuelve
  ganancia   factor lineal que no depende de la frecuencia
  k          x = k·f en sen(x)/x; 0 si el elemento no es una línea
  bandas     None, o (log f, ganancia en dB, fase en grados) con una última dimensión por banda
"""
from math import log, log10, pi

import numpy as np

from .base import (
    ErrorDeEntrada, coma, es_numero, es_texto, exigir_finito, exigir_positivo, procedencia, redondear,
)

MENOS_6_DB = -20 * log10(2)
SINTETICA = "Polar sintética: no corresponde a ninguna caja real."


# ---------- polares de magnitud ----------

def _validar_curva(c, campo, limite):
    angulos = c.get("angulos") if isinstance(c, dict) else None
    ganancias = c.get("ganancias") if isinstance(c, dict) else None
    if not isinstance(angulos, list) or not isinstance(ganancias, list) or len(angulos) < 2 or len(angulos) != len(ganancias):
        raise ErrorDeEntrada(campo, f"{campo}: hacen falta al menos 2 ángulos, cada uno con su ganancia.")
    for i, (a, g) in enumerate(zip(angulos, ganancias)):
        exigir_finito(a, f"{campo}, ángulo {i + 1}")
        exigir_finito(g, f"{campo}, ganancia {i + 1}")
        if abs(a) > limite + 1e-12:
            raise ErrorDeEntrada(campo, f"{campo}: el ángulo {i + 1} está fuera de rango.")
        if i and a <= angulos[i - 1]:
            raise ErrorDeEntrada(campo, f"{campo}: los ángulos deben ir en orden creciente y sin repetirse.")


def _interpolar_curva(curva, angulo, circular):
    """Lineal en dB. Si es circular une el último ángulo con el primero más 2π; si no, mantiene el extremo."""
    x, y = np.asarray(curva["angulos"], float), np.asarray(curva["ganancias"], float)
    if circular and x[0] + 2 * pi > x[-1]:
        x = np.concatenate(([x[-1] - 2 * pi], x, [x[0] + 2 * pi]))
        y = np.concatenate(([y[-1]], y, [y[0]]))
    return np.interp(angulo, x, y)


class Polar:
    """Modelo separable G(az, el) = Gh(az) + Gv(el), normalizado a 0 dB en el eje."""
    tamano = 0

    def __init__(self, nombre, frecuencia, horizontal, vertical, origen):
        if not nombre:
            raise ErrorDeEntrada("Polar", "Polar: necesita un nombre.")
        exigir_positivo(frecuencia, "Frecuencia de la polar (Hz)")
        _validar_curva(horizontal, "Polar horizontal", pi)
        _validar_curva(vertical, "Polar vertical", pi / 2)
        self.nombre, self.frecuencia, self.horizontal, self.vertical = nombre, frecuencia, horizontal, vertical
        if abs(float(self.decibelios(0.0, 0.0))) > 1e-9:
            raise ErrorDeEntrada("Polar", "Polar: debe estar normalizada a 0 dB en el eje (az = 0, el = 0).")
        base = {**origen, "supuestos": [*origen["supuestos"], "Modelo separable: G(az, el) = Gh(az) + Gv(el)."]}
        self.procedencia = {**base, "supuestos": [
            *base["supuestos"],
            f"Polar de {coma(frecuencia)} Hz aplicada igual a todas las frecuencias; solo magnitud (fase de directividad nula).",
        ]}

    def decibelios(self, azimut, elevacion):
        return _interpolar_curva(self.horizontal, azimut, True) + _interpolar_curva(self.vertical, elevacion, False)

    def preparar(self, azimut, elevacion, c):
        return 10 ** (self.decibelios(azimut, elevacion) / 20), np.zeros_like(azimut), None


def _gaussiana(limite, apertura):
    angulos = [k * pi / 180 for k in range(-limite, limite + 1)]
    return {"angulos": angulos, "ganancias": [max(-40, MENOS_6_DB * (a / (apertura / 2)) ** 2) for a in angulos]}


def polar_desde_recurso(r):
    """Reconstruye una polar del archivo. Las sintéticas se rehacen desde sus parámetros."""
    if r["tipo"] == "omnidireccional":
        return Polar("Omnidireccional (sintética)", r["frecuencia"],
                     {"angulos": [-pi, pi], "ganancias": [0, 0]}, {"angulos": [-pi / 2, pi / 2], "ganancias": [0, 0]},
                     procedencia("modelo_ideal", "relativa", [SINTETICA]))
    if r["tipo"] == "gaussiana":
        h = exigir_positivo(r["aperturaH"], "Apertura horizontal (rad)")
        v = exigir_positivo(r["aperturaV"], "Apertura vertical (rad)")
        return Polar(f"Gaussiana {redondear(h * 180 / pi)}°×{redondear(v * 180 / pi)}° (sintética)", r["frecuencia"],
                     _gaussiana(180, h), _gaussiana(90, v), procedencia("modelo_ideal", "relativa", [
                         SINTETICA, "G(θ) = −6,02·(θ/(apertura/2))² dB con suelo en −40 dB."]))
    return Polar(r["nombre"], r["frecuencia"], r["horizontal"], r["vertical"],
                 procedencia(r["origen"], "relativa", r["supuestos"]))


class Linea:
    """Línea continua uniforme de altura H: Dv = sen(x)/x, x = π·H·f·sen(el)/c. En horizontal, una polar."""

    def __init__(self, altura, horizontal):
        exigir_positivo(altura, "Altura de la línea (m)")
        self.tamano, self.horizontal = altura, horizontal
        self.nombre = f"Línea continua de {coma(altura)} m (sintética)"
        self.procedencia = procedencia("modelo_ideal", "relativa", [
            "Elemento sintético: no representa a ninguna caja real.",
            f"Vertical: línea continua uniforme de {coma(altura)} m en campo lejano, D = sen(x)/x con x = π·H·f·sen(el)/c.",
            f"Horizontal: {horizontal.nombre}, igual en todas las frecuencias.",
            "Modelo separable: D = Dh·Dv. La fase de directividad es 0 o π (signo de sen(x)/x).",
        ])

    def preparar(self, azimut, elevacion, c):
        ganancia = 10 ** (self.horizontal.decibelios(azimut, 0.0) / 20)
        return ganancia, pi * self.tamano * np.sin(elevacion) / c, None


# ---------- perfil comercial ----------

FORMATO_PERFIL = "msound-perfil-arreglo"


def _falta(v):
    return v is None or (isinstance(v, str) and v.lstrip().upper().startswith("FALTA"))


def _tramos(xs, x):
    """Índice superior y fracción del tramo que contiene x. Fuera de los datos, el extremo."""
    x = np.clip(x, xs[0], xs[-1])
    i = np.clip(np.searchsorted(xs, x), 1, max(1, len(xs) - 1))
    return i, (x - xs[i - 1]) / (xs[i] - xs[i - 1])


def _interpolar(xs, ys, x, fase=False):
    """Interpola la última dimensión de ys. Las fases (grados) van por el camino más corto."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    if len(xs) == 1:
        return ys[..., np.zeros(np.shape(x), int)]
    i, t = _tramos(xs, x)
    desde, hasta = ys[..., i - 1], ys[..., i]
    cambio = hasta - desde
    if fase:
        cambio = cambio % 360
        cambio = np.where(cambio > 180, cambio - 360, cambio)
        # En la última muestra se conserva su valor, no el equivalente más una vuelta.
        return np.where(t >= 1, hasta, desde + t * cambio)
    return desde + t * cambio


def leer_perfil(datos):
    """Devuelve (perfil o None, faltantes, errores). No inventa ningún dato que falte."""
    faltantes, errores = [], []
    raiz = datos if isinstance(datos, dict) else {}

    def obtener(ruta):
        v = raiz
        for k in ruta.split("."):
            v = v.get(k) if isinstance(v, dict) else None
        return v

    def texto_(ruta):
        v = obtener(ruta)
        if _falta(v):
            faltantes.append(ruta)
        elif not es_texto(v):
            errores.append(f"{ruta}: debe ser un texto.")

    def numero(ruta, positivo=False, no_negativo=False):
        v = obtener(ruta)
        if _falta(v):
            faltantes.append(ruta)
        elif not es_numero(v):
            errores.append(f"{ruta}: debe ser un número.")
        elif positivo and v <= 0:
            errores.append(f"{ruta}: debe ser mayor que 0.")
        elif no_negativo and v < 0:
            errores.append(f"{ruta}: no puede ser negativo.")

    if raiz.get("formato") != FORMATO_PERFIL:
        errores.append(f'formato: debe ser "{FORMATO_PERFIL}".')
    if not es_numero(raiz.get("version")) or raiz["version"] != 1:
        errores.append("version: este programa lee la versión 1.")
    for ruta in ("modelo", "fabricante", "fuente"):
        texto_(ruta)
    numero("elemento.altura_m", positivo=True)
    numero("elemento.retroceso_centro_acustico_m", no_negativo=True)
    bisagra = obtener("elemento.bisagra")
    if _falta(bisagra):
        faltantes.append("elemento.bisagra")
    elif bisagra != "delantera":
        errores.append('elemento.bisagra: por ahora solo se admite "delantera".')
    angulos = obtener("angulos_permitidos_grados")
    if _falta(angulos):
        faltantes.append("angulos_permitidos_grados")
    elif not isinstance(angulos, list) or not angulos or any(not es_numero(a) or not 0 <= a <= 90 for a in angulos):
        errores.append("angulos_permitidos_grados: lista de números entre 0 y 90.")
    numero("nivel_eje.valor_db")
    numero("nivel_eje.distancia_m", positivo=True)
    escala = obtener("nivel_eje.escala")
    if _falta(escala):
        faltantes.append("nivel_eje.escala")
    elif escala not in ("relativa", "calibrada"):
        errores.append('nivel_eje.escala: "relativa" o "calibrada".')
    texto_("nivel_eje.condicion")
    numero("latencia_s", no_negativo=True)
    texto_("directividad.referencia_fase")
    bandas = obtener("directividad.bandas")
    if _falta(bandas):
        faltantes.append("directividad.bandas")
    elif not isinstance(bandas, list) or not bandas:
        errores.append("directividad.bandas: hace falta al menos una banda.")
    else:
        _validar_bandas(bandas, errores, faltantes)
    return (None if faltantes or errores else datos), faltantes, errores


def _validar_bandas(bandas, errores, faltantes):
    anterior = 0
    for i, b in enumerate(bandas):
        ruta = f"directividad.bandas[{i}]"
        b = b if isinstance(b, dict) else {}
        frecuencia = b.get("frecuencia_hz")
        if _falta(frecuencia):
            faltantes.append(f"{ruta}.frecuencia_hz")
            continue
        if not es_numero(frecuencia) or frecuencia <= anterior:
            errores.append(f"{ruta}.frecuencia_hz: las frecuencias deben ser positivas y crecientes.")
            continue
        anterior = frecuencia
        for plano, limite in (("horizontal", 180), ("vertical", 90)):
            r, c = f"{ruta}.{plano}", b.get(plano)
            if _falta(c):
                faltantes.append(r)
                continue
            c = c if isinstance(c, dict) else {}
            claves = ("angulos_grados", "ganancia_db", "fase_grados")
            vacias = [k for k in claves if _falta(c.get(k)) or (isinstance(c[k], list) and any(map(_falta, c[k])))]
            if vacias:
                faltantes.extend(f"{r}.{k}" for k in vacias)
                continue
            a, g, f = listas = [c[k] for k in claves]
            if not all(isinstance(x, list) for x in listas) or len(a) < 2 or not len(a) == len(g) == len(f):
                errores.append(f"{r}: hacen falta al menos 2 ángulos, cada uno con ganancia y fase.")
            elif not all(es_numero(v) for x in listas for v in x):
                errores.append(f"{r}: todos los valores deben ser números.")
            elif any(abs(v) > limite or (k and v <= a[k - 1]) for k, v in enumerate(a)):
                errores.append(f"{r}: ángulos crecientes, sin repetir, dentro de ±{limite}°.")
            elif abs(_interpolar(a, g, 0)) > 1e-9 or abs(_interpolar(a, f, 0, fase=True)) > 1e-9:
                errores.append(f"{r}: debe estar normalizada al eje (0 dB y 0° en 0°).")


class Perfil:
    """Directividad compleja del fabricante, interpolada en ángulo y en log(f)."""

    def __init__(self, perfil):
        completo, faltantes, errores = leer_perfil(perfil)
        if not completo:
            raise ErrorDeEntrada("Perfil", "Perfil: no se puede usar. " + " ".join([*(f"Falta {f}." for f in faltantes), *errores]))
        self.bandas = perfil["directividad"]["bandas"]
        self.logaritmos = np.array([log(b["frecuencia_hz"]) for b in self.bandas])
        self.tamano = perfil["elemento"]["altura_m"]
        marca = f"{perfil['fabricante']} {perfil['modelo']}"
        self.nombre = f"{marca} (perfil)"
        self.procedencia = procedencia("perfil_fabricante", perfil["nivel_eje"]["escala"], [
            f"Perfil de {marca}. Fuente: {perfil['fuente']}.",
            f"Referencia de fase del perfil: {perfil['directividad']['referencia_fase']}.",
            "La fase del perfil se usa tal cual, referida al centro acústico. Si el fabricante la da referida a otro punto (por ejemplo la cara frontal), el recorrido hasta el centro se contaría dos veces: revisa la referencia antes de usarlo.",
            "Modelo separable: G = Gh + Gv y φ = φh + φv. Interpolación lineal en ángulo y en log(f); la fase, por el camino más corto entre muestras vecinas.",
            "Solo se usa la directividad relativa al eje; la respuesta en frecuencia en el eje no se modela.",
        ])

    def preparar(self, azimut, elevacion, c):
        az, el = np.degrees(azimut), np.degrees(elevacion)

        def curva(clave, fase):
            return np.stack([
                _interpolar(b["horizontal"]["angulos_grados"], b["horizontal"][clave], az, fase)
                + _interpolar(b["vertical"]["angulos_grados"], b["vertical"][clave], el, fase)
                for b in self.bandas], axis=-1)

        return np.ones_like(az), np.zeros_like(az), (self.logaritmos, curva("ganancia_db", False), curva("fase_grados", True))


def factor_de_bandas(bandas, frecuencias):
    """Amplitud lineal y fase (rad) de un perfil en cada frecuencia; la frecuencia es la última dimensión."""
    logaritmos, ganancia, fase = bandas
    lf = np.log(frecuencias)
    return 10 ** (_interpolar(logaritmos, ganancia, lf) / 20), np.radians(_interpolar(logaritmos, fase, lf, fase=True))
