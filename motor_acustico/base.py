"""Constantes, validación de entradas, procedencia y escritura de números."""
from decimal import ROUND_HALF_UP, Decimal
from math import isfinite

VELOCIDAD_SONIDO_DEFECTO = 343
PRESION_REFERENCIA = 20e-6  # Pa


class ErrorDeEntrada(ValueError):
    """Dato que la persona debe corregir. `campo` dice cuál."""

    def __init__(self, campo, mensaje):
        super().__init__(mensaje)
        self.campo = campo


class LimiteDeTrabajo(ErrorDeEntrada):
    """El cálculo es válido, pero pide más trabajo del permitido."""


def es_numero(v):
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return False
    try:
        return isfinite(v)
    except OverflowError:  # entero mayor que el rango de un float
        return False


def es_texto(v):
    return isinstance(v, str) and v.strip() != ""


def exigir_finito(v, campo):
    if not es_numero(v):
        raise ErrorDeEntrada(campo, f"{campo}: debe ser un número finito.")
    return v


def exigir_positivo(v, campo):
    if exigir_finito(v, campo) <= 0:
        raise ErrorDeEntrada(campo, f"{campo}: debe ser mayor que 0.")
    return v


def exigir_no_negativo(v, campo):
    if exigir_finito(v, campo) < 0:
        raise ErrorDeEntrada(campo, f"{campo}: no puede ser negativo.")
    return v


def exigir_punto(p, campo):
    for eje in "xyz":
        exigir_finito(p.get(eje) if isinstance(p, dict) else None, f"{campo} {eje} (m)")
    return p


def exigir_escala(v):
    if v not in ("relativa", "calibrada"):
        raise ErrorDeEntrada("escala", "La escala debe ser «calibrada» (dB SPL) o «relativa».")
    return v


def texto(x):
    """El número más corto que lo identifica, sin «.0» en los enteros: igual que la interfaz."""
    if not es_numero(x):
        return str(x)
    if x == int(x) and abs(x) < 1e21:
        return str(int(x))
    if 1e-6 <= abs(x) < 1e21:
        return format(Decimal(repr(x)), "f")
    mantisa, exponente = repr(x).split("e")
    return f"{mantisa}e{int(exponente):+d}"


def coma(x):
    """Número con coma decimal, como se escribe en Colombia."""
    return texto(x).replace(".", ",")


def fijo(x, decimales):
    return str(Decimal(x).quantize(Decimal(1).scaleb(-decimales), ROUND_HALF_UP))


def redondear(x):
    """Redondeo de la interfaz: las mitades suben."""
    return int((x + 0.5) // 1)


def procedencia(origen, escala, supuestos):
    """Todo resultado dice de dónde viene, en qué escala está y qué se supuso."""
    return {"origen": origen, "escala": escala, "supuestos": list(supuestos)}
