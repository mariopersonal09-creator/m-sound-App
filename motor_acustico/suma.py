"""Suma de fuentes en campo directo, coherente (con fase) o incoherente (energía).

  Pᵢ(f) = Aᵢ · Dᵢ(f, az, el) · (r₀/rᵢ) · exp[j(φᵢ − 2π·f·tᵢ)],  tᵢ = rᵢ/c + τᵢ
Por banda se resuelve cada frecuencia y se promedia la energía según la excitación.
"""
from math import pi

import numpy as np

from .base import ErrorDeEntrada, LimiteDeTrabajo, coma, exigir_finito, exigir_positivo, procedencia, redondear, texto
from .directividad import factor_de_bandas

MAXIMO_PUNTOS = 1_000_000
MAXIMO_EVALUACIONES = 60_000_000
_BLOQUE = 1_000_000  # valores por matriz intermedia: acota la memoria

NOMBRE_EXCITACION = {"rosa": "ruido rosa (igual energía por octava)", "blanca": "ruido blanco (igual energía por hercio)"}


def _cuantos(desde, hasta, paso):
    tramos = (hasta - desde) / paso + 1e-9
    return int(tramos) + 1 if tramos < 1e15 else tramos  # fuera de ese rango solo se usa para rechazar la malla


def puntos_de_malla(m):
    for k in ("xMin", "xMax", "yMin", "yMax", "alturaOido"):
        exigir_finito(m.get(k), f"Malla {k} (m)")
    paso = exigir_positivo(m.get("paso"), "Malla paso (m)")
    if m["xMax"] <= m["xMin"] or m["yMax"] <= m["yMin"]:
        raise ErrorDeEntrada("Malla", "Malla: el máximo debe ser mayor que el mínimo en x y en y.")
    nx, ny = _cuantos(m["xMin"], m["xMax"], paso), _cuantos(m["yMin"], m["yMax"], paso)
    if nx * ny > MAXIMO_PUNTOS:
        raise ErrorDeEntrada(
            "Malla", f"Malla: {texto(nx * ny)} puntos supera el máximo de {MAXIMO_PUNTOS}. Aumenta el paso.")
    return [m["xMin"] + i * paso for i in range(nx)], [m["yMin"] + j * paso for j in range(ny)]


class _Trayectos:
    """Recorridos de cada punto (fila) a cada fuente (columna)."""

    def __init__(self, fuentes, puntos, c):
        forma = len(puntos), len(fuentes)
        self.amplitud, self.llegada, self.fase, self.k = (np.zeros(forma) for _ in range(4))
        self.sin_dato = np.zeros(len(puntos), bool)
        self.perfiles = []
        for i, f in enumerate(fuentes):
            dx, dy, dz = (puntos - [f["posicion"][e] for e in "xyz"]).T
            r = np.sqrt(dx * dx + dy * dy + dz * dz)
            self.sin_dato |= r == 0
            az, el = f["orientacion"]["azimut"], f["orientacion"]["elevacion"]
            horizontal = dx * np.sin(az) + dy * np.cos(az)
            derecha = dx * np.cos(az) - dy * np.sin(az)
            adelante = horizontal * np.cos(el) + dz * np.sin(el)
            arriba = dz * np.cos(el) - horizontal * np.sin(el)
            ganancia, self.k[:, i], bandas = f["directividad"].preparar(
                np.arctan2(derecha, adelante), np.arctan2(arriba, np.hypot(derecha, adelante)), c)
            if bandas:
                self.perfiles.append((i, bandas))
            r[r == 0] = np.nan
            self.amplitud[:, i] = 10 ** (f["nivelEje"] / 20) * (f["distanciaReferencia"] / r) * ganancia
            self.llegada[:, i] = r / c + f["retardo"]
            self.fase[:, i] = f["fasePropia"] + (pi if f["polaridadInvertida"] else 0)

    def presion(self, filas, frecuencias, coherente):
        """Parte real, imaginaria y |P|² con forma (punto, frecuencia)."""
        x = self.k[filas][..., None] * frecuencias
        amplitud = self.amplitud[filas][..., None] * np.sinc(x / pi)
        fase = self.fase[filas][..., None]
        if self.perfiles:
            fase = np.broadcast_to(fase, x.shape).copy()
            for i, (logaritmos, ganancia, angulo) in self.perfiles:
                modulo, giro = factor_de_bandas((logaritmos, ganancia[filas], angulo[filas]), frecuencias)
                amplitud[:, i] *= modulo
                fase[:, i] += giro
        if not coherente:
            return None, None, (amplitud ** 2).sum(axis=1)
        fase = fase - 2 * pi * frecuencias * self.llegada[filas][..., None]
        re, im = (amplitud * np.cos(fase)).sum(axis=1), (amplitud * np.sin(fase)).sum(axis=1)
        return re, im, re * re + im * im


def sumar(fuentes, puntos, espectro, modo, c, maximo=MAXIMO_EVALUACIONES):
    """|P|² y fase (rad) en cada punto. NaN si el punto coincide con una fuente o la fase no está definida."""
    puntos = np.asarray(puntos, float)
    coherente = modo == "coherente"
    with np.errstate(over="ignore", invalid="ignore", under="ignore"):
        ts = _Trayectos(fuentes, puntos, c)
        energia, fase = np.full(len(puntos), np.nan), np.full(len(puntos), np.nan)
        validos = np.flatnonzero(~ts.sin_dato)
        if espectro["tipo"] == "frecuencia":
            for filas in np.array_split(validos, len(validos) * len(fuentes) // _BLOQUE + 1):
                re, im, p2 = ts.presion(filas, np.array([float(espectro["frecuencia"])]), coherente)
                energia[filas] = p2[:, 0]
                if coherente:
                    fase[filas] = np.where(p2[:, 0] > 0, np.arctan2(im[:, 0], re[:, 0]), np.nan)
        elif len(validos):
            _sumar_banda(ts, fuentes, validos, espectro, coherente, c, maximo, energia)
        if not np.isfinite(energia[validos]).all():
            raise ErrorDeEntrada("Resultado", "Parámetros fuera del rango numérico.")
    return energia, fase


def _sumar_banda(ts, fuentes, validos, espectro, coherente, c, maximo, energia):
    inferior, superior = espectro["banda"]["inferior"], espectro["banda"]["superior"]
    # 16 frecuencias por cada oscilación posible dentro de la banda, entre 16 y 8192.
    escala = max(f["directividad"].tamano for f in fuentes) / c
    dispersion = np.ptp(ts.llegada[validos], axis=1) if coherente else np.zeros(len(validos))
    cantidad = np.clip(np.ceil(16 * (superior - inferior) * (dispersion + escala)), 16, 8192).astype(int)
    if int(cantidad.sum()) * len(fuentes) > maximo:
        raise LimiteDeTrabajo("Malla", "Aumenta el paso de la malla o reduce la banda.")
    for n in np.unique(cantidad):
        frecuencias = inferior * (superior / inferior) ** ((np.arange(n) + 0.5) / n)
        pesos = np.ones(n) if espectro["excitacion"] == "rosa" else frecuencias
        filas = validos[cantidad == n]
        for parte in np.array_split(filas, len(filas) * len(fuentes) * int(n) // _BLOQUE + 1):
            energia[parte] = ts.presion(parte, frecuencias, coherente)[2] @ pesos / pesos.sum()


def niveles(energia):
    """dB; −∞ en un nulo total y NaN sin dato."""
    with np.errstate(divide="ignore"):
        return 10 * np.log10(energia)


def puntos_de_publico(malla):
    xs, ys = puntos_de_malla(malla)
    x, y = np.meshgrid(xs, ys)
    return xs, ys, np.column_stack([x.ravel(), y.ravel(), np.full(x.size, malla["alturaOido"], float)])


def describir_espectro(e):
    if e["tipo"] == "frecuencia":
        return f"Frecuencia única: {coma(e['frecuencia'])} Hz (sin promediar por banda)."
    b = e["banda"]
    return f"Banda {redondear(b['inferior'])}–{redondear(b['superior'])} Hz; excitación: {NOMBRE_EXCITACION[e['excitacion']]} (la eliges tú)."


def escala_comun(fuentes):
    return "calibrada" if all(f["escala"] == "calibrada" for f in fuentes) else "relativa"


def procedencia_arreglo(fuentes, modo, extra):
    escala = escala_comun(fuentes)
    distintas = {f["directividad"].nombre: f["directividad"] for f in fuentes}.values()
    fabricante = all(f["directividad"].procedencia["origen"] == "perfil_fabricante" for f in fuentes)
    supuestos = [
        f"{len(fuentes)} elemento(s), cada uno como fuente puntual en su centro acústico, en campo directo, sin reflexiones ni absorción del aire.",
        "Suma coherente: todos los elementos reproducen la misma señal; se suman presiones con su fase."
        if modo == "coherente" else "Suma incoherente: señales independientes; se suman energías.",
    ]
    for d in distintas:
        supuestos += [f"Directividad: {d.nombre}.", *d.procedencia["supuestos"]]
    supuestos += ["Fase propia de cada elemento: 0 rad si no se conoce (supuesto).", *extra]
    if escala == "relativa":
        supuestos.append("Nivel relativo: no son dB SPL.")
    return procedencia("perfil_fabricante" if fabricante else "modelo_ideal", escala, supuestos)
