"""Calculadoras: velocidad del sonido, longitud de onda, fase, nivel y llegadas."""
from math import degrees, dist, fmod, log10, pi

from .base import (
    PRESION_REFERENCIA, VELOCIDAD_SONIDO_DEFECTO, ErrorDeEntrada, exigir_escala, exigir_finito,
    exigir_no_negativo, exigir_positivo, exigir_punto, procedencia, redondear, texto,
)

TOLERANCIA_EMPATE = 1e-12  # s; por debajo, dos llegadas se consideran simultáneas


def velocidad_por_temperatura(temperatura):
    """c ≈ 331,3 + 0,606·T, con T en °C."""
    exigir_finito(temperatura, "Temperatura (°C)")
    velocidad = 331.3 + 0.606 * temperatura
    if velocidad <= 0:
        raise ErrorDeEntrada("Temperatura (°C)", "Temperatura (°C): da una velocidad del sonido no positiva.")
    return {"velocidad": velocidad, "procedencia": procedencia("modelo_ideal", "calibrada", [
        "Aire seco y homogéneo.",
        "Aproximación lineal c ≈ 331,3 + 0,606·T, válida cerca de temperatura ambiente.",
    ])}


def longitud_de_onda(frecuencia, velocidad=VELOCIDAD_SONIDO_DEFECTO):
    exigir_positivo(frecuencia, "Frecuencia (Hz)")
    exigir_positivo(velocidad, "Velocidad del sonido (m/s)")
    onda = velocidad / frecuencia
    return {"lambda": onda, "mediaLambda": onda / 2, "cuartoLambda": onda / 4,
            "procedencia": procedencia("modelo_ideal", "calibrada", [f"Velocidad del sonido {texto(velocidad)} m/s."])}


def envolver(radianes):
    """Ángulo equivalente en (−π, π]."""
    r = fmod(exigir_finito(radianes, "Ángulo (rad)"), 2 * pi)
    if r > pi:
        return r - 2 * pi
    return r + 2 * pi if r <= -pi else r


def diferencia_de_fase(frecuencia, diferencia_tiempo, fase1=0, fase2=0, polaridad_invertida=False):
    """Δφ = φ₂ − φ₁ − 2π·f·Δt, más π si solo una señal tiene la polaridad invertida."""
    exigir_positivo(frecuencia, "Frecuencia (Hz)")
    exigir_finito(diferencia_tiempo, "Diferencia de tiempo (s)")
    exigir_finito(fase1, "Fase propia 1 (rad)")
    exigir_finito(fase2, "Fase propia 2 (rad)")
    modelo = fase2 - fase1 - 2 * pi * frecuencia * diferencia_tiempo + (pi if polaridad_invertida else 0)
    envuelta = envolver(modelo)
    return {
        "modelo": modelo, "envuelta": envuelta, "modeloGrados": degrees(modelo), "envueltaGrados": degrees(envuelta),
        "vueltas": redondear((modelo - envuelta) / (2 * pi)),
        "procedencia": procedencia("modelo_ideal", "calibrada", [
            "Convención de Fourier con exponente negativo: el retardo hace bajar la fase.",
            "Una sola lectura envuelta no determina un retardo único.",
        ]),
    }


def spl_desde_presion(presion_eficaz, origen="medicion"):
    exigir_positivo(presion_eficaz, "Presión eficaz (Pa)")
    return {"nivel": 20 * log10(presion_eficaz / PRESION_REFERENCIA),
            "procedencia": procedencia(origen, "calibrada", ["Presión eficaz (RMS) referida a 20 µPa."])}


def nivel_a_distancia(nivel_referencia, distancia_referencia, distancia, escala):
    """L(r) = L₀ − 20·log₁₀(r / r₀)."""
    exigir_escala(escala)
    exigir_finito(nivel_referencia, "Nivel de referencia L₀ (dB)")
    exigir_positivo(distancia_referencia, "Distancia de referencia r₀ (m)")
    exigir_positivo(distancia, "Distancia r (m)")
    supuestos = ["Fuente puntual en campo libre (sin reflexiones ni absorción del aire).",
                 "Misma excitación en r₀ y en r."]
    if escala == "relativa":
        supuestos.append("L₀ es un nivel digital sin calibrar: el resultado no son dB SPL.")
    return {"nivel": nivel_referencia - 20 * log10(distancia / distancia_referencia),
            "procedencia": procedencia("modelo_ideal", escala, supuestos)}


def _validar_fuentes(fuentes):
    if not isinstance(fuentes, list) or not fuentes:
        raise ErrorDeEntrada("Fuentes", "Fuentes: hace falta al menos una fuente.")
    nombres = set()
    for f in fuentes:
        nombre = f.get("nombre") if isinstance(f, dict) else None
        if not isinstance(nombre, str) or not nombre or nombre in nombres:
            raise ErrorDeEntrada("Fuentes", f"Fuentes: cada fuente necesita un nombre único («{nombre or ''}»).")
        nombres.add(nombre)
        exigir_punto(f.get("posicion"), f"Posición de {nombre}")
        exigir_no_negativo(f.get("retardo", 0), f"Retardo de {nombre} (s)")


def llegadas(fuentes, receptor, velocidad=VELOCIDAD_SONIDO_DEFECTO):
    """tᵢ = rᵢ / c + τᵢ para cada fuente."""
    _validar_fuentes(fuentes)
    receptor = receptor if isinstance(receptor, dict) else {}
    exigir_punto(receptor.get("posicion"), f"Posición de {receptor.get('nombre', 'receptor')}")
    exigir_positivo(velocidad, "Velocidad del sonido (m/s)")
    destino = [receptor["posicion"][k] for k in "xyz"]
    resultado = []
    for f in fuentes:
        r = dist([f["posicion"][k] for k in "xyz"], destino)
        retardo = f.get("retardo", 0)
        resultado.append({"fuente": f["nombre"], "distancia": r, "retardo": retardo, "tiempo": r / velocidad + retardo})
    return resultado


def evaluar_receptor(fuentes, receptor, velocidad=VELOCIDAD_SONIDO_DEFECTO):
    lista = llegadas(fuentes, receptor, velocidad)
    primera = min(lista, key=lambda x: x["tiempo"])
    return {"receptor": receptor["nombre"], "llegadas": lista, "primera": primera["fuente"],
            "separacion": max(x["tiempo"] for x in lista) - primera["tiempo"]}


def alinear_en_receptor(fuentes, receptor, velocidad=VELOCIDAD_SONIDO_DEFECTO):
    """Retardo que hay que añadir a cada vía para igualar las llegadas en un receptor."""
    lista = llegadas(fuentes, receptor, velocidad)
    ultima = max(x["tiempo"] for x in lista)
    ajustes = [{"fuente": x["fuente"], "ajuste": falta if (falta := ultima - x["tiempo"]) > TOLERANCIA_EMPATE else 0}
               for x in lista]
    supuestos = ["Campo directo en aire homogéneo, sin reflexiones.", f"Velocidad del sonido {texto(velocidad)} m/s.",
                 "Posiciones tomadas como puntos (centro acústico de cada caja)."]
    if not any(f.get("retardo") for f in fuentes):
        supuestos.append("Retardo electrónico propio de cada vía = 0 (latencia del DSP no medida).")
    return {"receptor": receptor.get("nombre"), "llegadas": lista, "ajustes": ajustes,
            "recibenRetardo": [a["fuente"] for a in ajustes if a["ajuste"] > 0],
            "procedencia": procedencia("modelo_ideal", "calibrada", supuestos)}
