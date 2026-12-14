"""Campo directo, unidades SI y curvas polares separables. Sin dependencias web."""
from bisect import bisect_left
from math import atan2, ceil, cos, hypot, isfinite, log10, pi, sin


def ganancia(curva, angulo, circular=False):
    x, y = curva["angulos"], curva["ganancias"]
    if angulo < x[0] or angulo > x[-1]:
        if not circular:
            return y[0] if angulo < x[0] else y[-1]
        extremo = x[0] + 2 * pi
        if angulo < x[0]:
            angulo += 2 * pi
        t = (angulo - x[-1]) / (extremo - x[-1]) if extremo != x[-1] else 0
        return y[-1] + t * (y[0] - y[-1])
    i = max(1, bisect_left(x, angulo))
    t = (angulo - x[i-1]) / (x[i] - x[i-1])
    return y[i-1] + t * (y[i] - y[i-1])


def trayecto(fuente, x, y, z, velocidad):
    posicion = fuente["posicion"]
    dx, dy, dz = x - posicion["x"], y - posicion["y"], z - posicion["z"]
    r = hypot(dx, dy, dz)
    if r == 0:
        return None
    az = fuente["orientacion"]["azimut"]
    el = fuente["orientacion"]["elevacion"]
    horizontal = dx * sin(az) + dy * cos(az)
    derecha = dx * cos(az) - dy * sin(az)
    adelante = horizontal * cos(el) + dz * sin(el)
    arriba = dz * cos(el) - horizontal * sin(el)
    polar = fuente["polar"]
    g = ganancia(polar["horizontal"], atan2(derecha, adelante), True)
    altura = fuente.get("alturaLinea", 0)
    elevacion = atan2(arriba, hypot(derecha, adelante))
    g += ganancia(polar["vertical"], 0 if altura else elevacion)
    amplitud = 10 ** ((fuente["nivelEje"] + g) / 20) * (fuente["distanciaReferencia"] / r)
    fase = fuente["fasePropia"] + (pi if fuente["polaridadInvertida"] else 0)
    return amplitud, fase, r / velocidad + fuente["retardo"], pi * altura * sin(elevacion) / velocidad


def energia_en(trayectos, frecuencia, coherente):
    real = imaginaria = energia = 0.0
    for amplitud, fase, llegada, k in trayectos:
        if k:
            x = k * frecuencia
            amplitud *= 1 - x*x/6 if abs(x) < 1e-8 else sin(x)/x
        if coherente:
            fase -= 2 * pi * frecuencia * llegada
            real += amplitud * cos(fase)
            imaginaria += amplitud * sin(fase)
        else:
            energia += amplitud ** 2
    if coherente:
        energia = real * real + imaginaria * imaginaria
    return energia, atan2(imaginaria, real) if coherente and energia else None


class MapaGrande(Exception):
    pass


def mapa(datos):
    espectro = datos["espectro"]
    banda = espectro.get("banda") if espectro["tipo"] == "banda" else None
    frecuencia = banda["centro"] if banda else espectro["frecuencia"]
    z = datos["malla"]["alturaOido"]
    coherente = datos["modo"] == "coherente"
    niveles, fases, energias = [], [], []
    escala = max(f.get("alturaLinea", 0) for f in datos["fuentes"]) / datos["velocidad"]
    presupuesto = 6_000_000
    for y in datos["ys"]:
        for x in datos["xs"]:
            ts = [trayecto(f, x, y, z, datos["velocidad"]) for f in datos["fuentes"]]
            if None in ts:
                niveles.append(None)
                fases.append(None)
                energias.append(None)
                continue
            if banda and (coherente or escala):
                llegadas = [t[2] for t in ts]
                dispersion = max(llegadas) - min(llegadas) if coherente else 0
                ancho = banda["superior"] - banda["inferior"]
                n = min(8192, max(16, ceil(16 * ancho * (dispersion + escala))))
                presupuesto -= n * len(ts)
                if presupuesto < 0:
                    raise MapaGrande()
                razon = banda["superior"] / banda["inferior"]
                suma = pesos = 0.0
                for i in range(n):
                    f = banda["inferior"] * razon ** ((i + 0.5) / n)
                    peso = 1 if espectro["excitacion"] == "rosa" else f
                    suma += peso * energia_en(ts, f, coherente)[0]
                    pesos += peso
                energia, fase = suma / pesos, None
            else:
                energia, fase = energia_en(ts, frecuencia, coherente)
            if not isfinite(energia):
                raise ValueError("Resultado fuera del rango numerico.")
            niveles.append(10 * log10(energia) if energia else "nulo")
            fases.append(fase)
            energias.append(energia)
    return {
        "espectro": espectro,
        "xs": datos["xs"], "ys": datos["ys"], "niveles": niveles,
        "faseRad": fases, "presionCuadratica": energias, "escala": datos["escala"],
        "frecuencia": frecuencia, "modo": datos["modo"],
        "modelo": "campo_directo_v1", "alturaOido": z, "velocidad": datos["velocidad"],
    }
