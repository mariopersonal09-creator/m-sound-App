"""Motor acústico de M Sound. Unidades: m, s, Hz, rad, m/s, °C y dB.

No depende de FastAPI, PostgreSQL, Node ni de ninguna interfaz: recibe y devuelve datos simples de
Python. Solo necesita NumPy. Ver docs/motor_acustico.md.
"""
from .analisis import calcular_mapa, comparar_ab, proponer_alineacion
from .base import ErrorDeEntrada, LimiteDeTrabajo
from .calculadoras import (
    alinear_en_receptor, diferencia_de_fase, longitud_de_onda, nivel_a_distancia, spl_desde_presion,
    velocidad_por_temperatura,
)
from .escenario import EscenarioInvalido, leer_escenario, validar_escenario

__all__ = [
    "ErrorDeEntrada", "EscenarioInvalido", "LimiteDeTrabajo", "alinear_en_receptor", "calcular_mapa",
    "comparar_ab", "diferencia_de_fase", "leer_escenario", "longitud_de_onda", "nivel_a_distancia",
    "proponer_alineacion", "spl_desde_presion", "validar_escenario", "velocidad_por_temperatura",
]
