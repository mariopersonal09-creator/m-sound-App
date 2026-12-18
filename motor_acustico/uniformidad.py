"""Uniformidad de la cobertura, ponderada por área, y comparación A/B.

Cada punto representa la celda que lo rodea (regla del trapecio). Los nulos totales cuentan en los
percentiles, no en el mínimo. Dispersión = P90 − P10: compárala junto con el nivel mínimo.
"""
import numpy as np

from .base import ErrorDeEntrada, coma, procedencia
from .suma import NOMBRE_EXCITACION, describir_espectro

NOMBRE_MODO = {"coherente": "Coherente (misma señal)", "incoherente": "Incoherente (señales independientes)"}


def _anchos(eje):
    eje = np.asarray(eje, float)
    if len(eje) == 1:
        return np.ones(1)
    tramos = np.diff(eje)
    return (np.append(tramos, 0) + np.insert(tramos, 0, 0)) / 2


def resumen(xs, ys, niveles, rango):
    """P10, P50, P90, extremos y porcentaje del área dentro de un rango de nivel."""
    if rango["maximo"] < rango["minimo"]:
        raise ErrorDeEntrada("Rango", "Rango: el máximo debe ser mayor o igual que el mínimo.")
    pesos = np.outer(_anchos(ys), _anchos(xs)).ravel()
    validos = ~np.isnan(niveles)
    n, w = niveles[validos], pesos[validos]
    if not len(n):
        raise ErrorDeEntrada("Valores", "Valores: no hay ningún punto con nivel.")
    orden = np.argsort(n, kind="stable")
    acumulado, area = np.cumsum(w[orden]), w.sum()

    def percentil(p):
        i = np.searchsorted(acumulado, p / 100 * area * (1 - 1e-12))
        return float(n[orden[min(i, len(n) - 1)]])

    p10, p50, p90 = map(percentil, (10, 50, 90))
    finitos = n[np.isfinite(n)]
    dentro = (n >= rango["minimo"]) & (n <= rango["maximo"])
    return {
        "p10": p10, "p50": p50, "p90": p90, "dispersion": p90 - p10,
        "minimo": float(finitos.min()) if len(finitos) else float("nan"),
        "maximo": float(finitos.max()) if len(finitos) else float("nan"),
        "porcentajeEnRango": float(100 * w[dentro].sum() / area),
        "porcentajeNulos": float(100 * w[np.isneginf(n)].sum() / area),
        "area": float(area), "rango": dict(rango),
    }


def comparar(a, b, malla, espectro, modo, rango, procedencia_a, procedencia_b):
    """Diferencia B − A entre dos resúmenes calculados con las mismas condiciones."""
    condiciones = [
        f"Audiencia: x de {coma(malla['xMin'])} a {coma(malla['xMax'])} m, "
        f"y de {coma(malla['yMin'])} a {coma(malla['yMax'])} m, "
        f"paso {coma(malla['paso'])} m, oído a {coma(malla['alturaOido'])} m.",
        describir_espectro(espectro),
        f"Suma: {NOMBRE_MODO[modo]}.",
        f"Rango de nivel: de {coma(rango['minimo'])} a {coma(rango['maximo'])} dB.",
    ]
    supuestos = [
        *condiciones,
        "Percentiles ponderados por área (regla del trapecio), sin interpolar. Los nulos totales cuentan en P10.",
        "Dispersión = P90 − P10. Compárala junto con el nivel mínimo.",
    ]
    if espectro["tipo"] == "banda":
        supuestos.append(f"Misma excitación en A y B: {NOMBRE_EXCITACION[espectro['excitacion']]}.")
    mismo_origen = procedencia_a["origen"] == procedencia_b["origen"]
    calibradas = procedencia_a["escala"] == procedencia_b["escala"] == "calibrada"
    return {
        "a": a, "b": b, "condiciones": condiciones,
        "diferencia": {k: b[k] - a[k] for k in ("p10", "p90", "dispersion", "minimo", "porcentajeEnRango")},
        "procedencia": {"a": procedencia_a, "b": procedencia_b, "comparacion": procedencia(
            procedencia_a["origen"] if mismo_origen else "modelo_ideal",
            "calibrada" if calibradas else "relativa", supuestos)},
    }
