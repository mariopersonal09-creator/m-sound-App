"""Geometría de un arreglo vertical con bisagra delantera.

Elevación acumulada eₖ₊₁ = eₖ − αₖ. Con h la dirección del azimut y u la vertical:
  eje a = cos(e)·h + sen(e)·u, cara b = sen(e)·h − cos(e)·u, centro = S + (H/2)·b − d·a.
"""
from math import cos, degrees, pi, sin

from .base import (
    ErrorDeEntrada, exigir_finito, exigir_no_negativo, exigir_positivo, exigir_punto, fijo,
)

MAXIMO_ELEMENTOS = 64


def exigir_configuracion(cfg):
    if not cfg.get("nombre"):
        raise ErrorDeEntrada("Arreglo", "Arreglo: necesita un nombre.")
    campo = f"Arreglo {cfg['nombre']}"
    exigir_punto(cfg.get("colgado"), f"{campo}: punto de colgado")
    exigir_finito(cfg.get("azimut"), f"{campo}: azimut (rad)")
    inclinacion = exigir_finito(cfg.get("inclinacionSuperior"), f"{campo}: inclinación del primer elemento (rad)")
    if abs(inclinacion) > pi / 2:
        raise ErrorDeEntrada(campo, f"{campo}: la inclinación del primer elemento debe estar entre −90° y 90°.")
    exigir_positivo(cfg.get("altura"), f"{campo}: altura del elemento (m)")
    exigir_no_negativo(cfg.get("retrocesoCentro"), f"{campo}: retroceso del centro acústico (m)")
    angulos = cfg.get("angulos")
    if not isinstance(angulos, list):
        raise ErrorDeEntrada(campo, f"{campo}: faltan los ángulos entre elementos.")
    if len(angulos) + 1 > MAXIMO_ELEMENTOS:
        raise ErrorDeEntrada(campo, f"{campo}: máximo {MAXIMO_ELEMENTOS} elementos.")
    permitidos = cfg.get("angulosPermitidos")
    if "angulosPermitidos" in cfg:
        if not isinstance(permitidos, list) or not permitidos:
            raise ErrorDeEntrada(campo, f"{campo}: la lista de ángulos permitidos está vacía.")
        for i, p in enumerate(permitidos):
            exigir_finito(p, f"{campo}: ángulo permitido {i + 1} (rad)")
    for k, a in enumerate(angulos):
        nombre = f"{campo}: ángulo entre los elementos {k + 1} y {k + 2}"
        exigir_finito(a, f"{nombre} (rad)")
        if not 0 <= a <= pi / 2:
            raise ErrorDeEntrada(campo, f"{nombre}: debe estar entre 0° y 90°.")
        if permitidos and not any(abs(p - a) <= 1e-6 for p in permitidos):
            lista = ", ".join(fijo(degrees(p), 2) for p in permitidos)
            raise ErrorDeEntrada(campo, f"{nombre}: {fijo(degrees(a), 2)}° no es un ángulo permitido ({lista}°).")
    if inclinacion - sum(angulos) < -pi / 2 - 1e-12:
        raise ErrorDeEntrada(campo, f"{campo}: la suma de ángulos lleva el último elemento más allá de −90°.")
    return cfg


def ubicar_elementos(cfg):
    """Centro acústico y orientación de cada elemento, de arriba hacia abajo."""
    exigir_configuracion(cfg)
    hx, hy = sin(cfg["azimut"]), cos(cfg["azimut"])
    alto, atras = cfg["altura"], cfg["retrocesoCentro"]
    arista = tuple(cfg["colgado"][k] for k in "xyz")
    e, elementos = cfg["inclinacionSuperior"], []
    for k in range(len(cfg["angulos"]) + 1):
        if k:
            e = e - cfg["angulos"][k - 1]
        eje = (cos(e) * hx, cos(e) * hy, sin(e))
        cara = (sin(e) * hx, sin(e) * hy, -cos(e))
        centro = [s + (alto / 2) * b - atras * a for s, b, a in zip(arista, cara, eje)]
        elementos.append({"nombre": f"{cfg['nombre']} {k + 1}", "posicion": dict(zip("xyz", centro)),
                          "orientacion": {"azimut": cfg["azimut"], "elevacion": e}})
        arista = tuple(s + alto * b for s, b in zip(arista, cara))
    return elementos
