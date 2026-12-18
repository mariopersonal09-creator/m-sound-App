"""Del escenario validado al resultado: retardos, mapas y comparación A/B."""
from copy import deepcopy
from math import isfinite

import numpy as np

from .arreglo import ubicar_elementos
from .base import ErrorDeEntrada, LimiteDeTrabajo, coma, fijo, procedencia, texto
from .calculadoras import alinear_en_receptor, evaluar_receptor
from .directividad import Linea, Perfil, polar_desde_recurso
from .escenario import MODELO_CALCULO, configuracion_de, leer_escenario
from .suma import (
    NOMBRE_EXCITACION, describir_espectro, escala_comun, niveles, procedencia_arreglo, puntos_de_malla,
    puntos_de_publico, sumar,
)
from .uniformidad import comparar, resumen

TOLERANCIA_EMPATE = 1e-12  # s
MAXIMO_LLEGADAS = 20_000
MAXIMO_TRAYECTOS = 2_000_000


def _variante(e, cual):
    if cual not in e["variantes"]:
        raise ErrorDeEntrada("Variante", f"Variante {cual}: el escenario no la tiene.")
    return e["variantes"][cual]


def _por_id(lista, clave):
    return next(r for r in lista if r["id"] == clave)


def _supuestos(e):
    comun = e["procedencia"].get("referenciaTemporalComun")
    return [
        f"Escenario «{e['nombre']}» ({e['id']}), modelo de cálculo {e['modeloCalculo']}.",
        *e["procedencia"]["supuestos"],
        "Las mediciones del escenario comparten una referencia temporal común." if comun else
        "Sin referencia temporal común medida: las llegadas son geométricas y cualquier nulo predicho queda "
        "pendiente de medición.",
    ]


def _todo_finito(valor):
    if isinstance(valor, dict):
        return all(map(_todo_finito, valor.values()))
    if isinstance(valor, list):
        return all(map(_todo_finito, valor))
    return not isinstance(valor, float) or isfinite(valor)


# ---------- retardos ----------

def _fuentes_retardo(variante):
    """La latencia propia de la caja también atrasa la llegada; en el archivo sigue separada."""
    return [{"nombre": f["id"], "posicion": f["posicion"], "retardo": f["retardo"] + f.get("latenciaPropia", 0)}
            for f in variante["fuentes"]]


def _supuesto_latencias(variante):
    con = [f for f in variante["fuentes"] if "latenciaPropia" in f]
    if not con:
        return "Latencia propia de cada caja: no declarada; se supone 0."
    lista = "; ".join(
        f"{f['nombre']} {fijo(f['latenciaPropia'] * 1000, 3).replace('.', ',')} ms "
        f"({'medida' if f.get('origenLatencia') == 'medicion' else 'declarada'})" for f in con)
    resto = "; las demás, 0 (supuesto)" if len(con) < len(variante["fuentes"]) else ""
    return f"Latencia propia sumada a la llegada: {lista}{resto}."


def _procedencia_retardo(e):
    ambiente, a, b = e["ambiente"], e["variantes"]["A"], e["variantes"].get("B")
    fijada = ambiente["origenVelocidad"] == "fijada"
    origen = "fijada" if fijada else f"estimada con {texto(ambiente['temperaturaC'])} °C"
    return procedencia("modelo_ideal", "calibrada", [
        "Campo directo en aire homogéneo, sin reflexiones; posiciones como puntos (centro acústico).",
        f"Velocidad del sonido {texto(ambiente['velocidadSonido'])} m/s ({origen}).",
        f"Se evalúan A («{a['nombre']}») y B («{b['nombre']}») tal como están guardadas." if b
        else f"Solo hay variante A («{a['nombre']}»).",
        _supuesto_latencias(a), *_supuestos(e),
    ])


def _exigir_retardo(e):
    if e["analisis"]["tipo"] != "retardo":
        raise ErrorDeEntrada("Análisis", "Se requiere un escenario de retardos.")
    if max(len(v["fuentes"]) for v in e["variantes"].values()) * len(e["receptores"]) > MAXIMO_LLEGADAS:
        raise LimiteDeTrabajo("Receptores", "Se admiten hasta 20.000 pares de fuente y receptor.")


def _comparar_retardos(e):
    """Evalúa A y, si existe, B tal como están guardadas."""
    c = e["ambiente"]["velocidadSonido"]
    variantes = [e["variantes"][k] for k in "AB" if k in e["variantes"]]
    filas = []
    for r in e["receptores"]:
        receptor = {"nombre": r["id"], "posicion": r["posicion"]}
        fila = {"receptorId": r["id"], "receptorNombre": r["nombre"]}
        for (clave, empate), v in zip((("antes", "empateAntes"), ("despues", "empateDespues")), variantes):
            fila[clave] = evaluar_receptor(_fuentes_retardo(v), receptor, c)
            fila[empate] = fila[clave]["separacion"] < TOLERANCIA_EMPATE
        filas.append(fila)

    nombres = {}
    for x in [*(f for v in variantes for f in v["fuentes"]), *e["receptores"]]:
        nombres.setdefault(x["id"], x["nombre"])
    ajustes = {}
    for cual, v in zip(("retardoA", "retardoB"), variantes):
        for f in v["fuentes"]:
            ajuste = ajustes.setdefault(f["id"], {"fuenteId": f["id"], "nombre": nombres[f["id"]]})
            ajuste[cual] = f["retardo"]
    for ajuste in ajustes.values():
        if "retardoA" in ajuste and "retardoB" in ajuste:
            ajuste["anadido"] = ajuste["retardoB"] - ajuste["retardoA"]

    resultado = {"filas": filas, "ajustes": list(ajustes.values()), "nombres": nombres, "velocidad": c,
                 "procedencia": _procedencia_retardo(e)}
    if not _todo_finito(resultado):
        raise ErrorDeEntrada("Resultado", "Retardos fuera de rango.")
    return resultado


def proponer_alineacion(datos, receptor_id=None):
    """Propone B igualando las llegadas de A en un receptor. No modifica la entrada."""
    e = deepcopy(leer_escenario(datos))
    _exigir_retardo(e)
    receptor_id = receptor_id or e["analisis"].get("receptorAlineacionId")
    receptor = next((r for r in e["receptores"] if r["id"] == receptor_id), None)
    if not receptor:
        raise ErrorDeEntrada("Receptor", "Selecciona un receptor del escenario.")
    a = e["variantes"]["A"]
    vias = _fuentes_retardo(a)
    alineacion = alinear_en_receptor(vias, {"nombre": receptor_id, "posicion": receptor["posicion"]},
                                     e["ambiente"]["velocidadSonido"])
    fuentes = deepcopy(a["fuentes"])
    for fuente, via, ajuste in zip(fuentes, vias, alineacion["ajustes"], strict=True):
        fuente["retardo"] = via["retardo"] + ajuste["ajuste"] - fuente.get("latenciaPropia", 0)
    e["variantes"]["B"] = {"nombre": f"Alineada en {receptor['nombre']}", "fuentes": fuentes}
    e["analisis"].update(receptorAlineacionId=receptor_id,
                         consulta={"accion": "alinear_en", "receptorId": receptor_id, "origen": "menu"})
    return {"motor": "python", "receptorId": receptor_id,
            "unidades": {"tiempo": "s", "distancia": "m", "velocidad": "m/s"},
            "propuesta": e, "resultado": _comparar_retardos(e)}


# ---------- fuentes acústicas ----------

def _caja(f, polar):
    if "acustica" not in f:
        raise ErrorDeEntrada("Fuentes", f"Fuente {f['nombre']}: hace falta una caja puntual con datos acústicos.")
    a = f["acustica"]
    copiados = ("orientacion", "nivelEje", "distanciaReferencia", "escala", "fasePropia", "polaridadInvertida")
    return {**{k: a[k] for k in copiados}, "nombre": f["id"], "posicion": f["posicion"],
            "directividad": polar(a["polarId"]), "retardo": f["retardo"] + f.get("latenciaPropia", 0)}


def _elementos(f, polar, perfiles):
    el, d = f["elementos"], f["elementos"]["directividad"]
    perfil = _por_id(perfiles, f["perfilId"])["perfil"] if "perfilId" in f else None
    configuracion = configuracion_de(f, perfil, f["id"])
    ubicados = ubicar_elementos(configuracion)
    if d["tipo"] == "perfil":
        directividad, eje, latencia = Perfil(perfil), perfil["nivel_eje"], perfil["latencia_s"]
        nivel, referencia, escala = eje["valor_db"], eje["distancia_m"], eje["escala"]
    else:
        directividad, latencia = polar(d["polarId"]), 0
        if d["tipo"] == "linea_continua":
            directividad = Linea(configuracion["altura"], directividad)
        nivel, referencia, escala = el["nivelEje"], el["distanciaReferencia"], el["escala"]
    n = len(ubicados)
    ganancias, retardos, polaridades = (
        el.get(k, [x] * n) for k, x in (("ganancias", 0), ("retardos", 0), ("polaridades", False)))
    return [{**u, "directividad": directividad, "nivelEje": nivel + g, "distanciaReferencia": referencia,
             "escala": escala, "retardo": latencia + t, "fasePropia": 0, "polaridadInvertida": p}
            for u, g, t, p in zip(ubicados, ganancias, retardos, polaridades, strict=True)]


def fuentes_acusticas(e, cual):
    """Fuentes de una variante para la suma. Un arreglo aporta una por elemento."""
    recursos, polares, fuentes = e["recursos"], {}, []

    def polar(clave):
        if clave not in polares:
            polares[clave] = polar_desde_recurso(_por_id(recursos["polares"], clave))
        return polares[clave]

    for f in _variante(e, cual)["fuentes"]:
        fuentes += [_caja(f, polar)] if f["tipo"] == "puntual" else _elementos(f, polar, recursos["perfiles"])
    return fuentes


# ---------- mapas ----------

def _lista(valores):
    return [None if np.isnan(v) else "nulo" if v == -np.inf else v for v in valores.tolist()]


def calcular_mapa(datos, variante="A"):
    """Nivel, fase y presión cuadrática de una variante sobre la zona de público.

    Los puntos van por filas, con X como índice rápido. En `niveles`, None es un punto sobre una
    fuente y «nulo», una cancelación total.
    """
    e = leer_escenario(datos)
    a = e["analisis"]
    zona = next((z for z in e["audiencia"] if z["id"] == a.get("zonaAudienciaId")), None)
    if a["tipo"] == "retardo" or not zona:
        raise ErrorDeEntrada("Mapa", "Elige interferencia o arreglo con zona de público y espectro.")
    malla, espectro, c = zona["malla"], a["espectro"], e["ambiente"]["velocidadSonido"]
    fuentes = fuentes_acusticas(e, variante)
    cantidad = np.prod([len(eje) for eje in puntos_de_malla(malla)])
    if len(fuentes) > 64 or cantidad > 40_000 or cantidad * len(fuentes) > 250_000:
        raise ErrorDeEntrada("Mapa", "Reduce el número de cajas o aumenta el paso de la malla.")
    xs, ys, puntos = puntos_de_publico(malla)
    energia, fase = sumar(fuentes, puntos, espectro, a["modoSuma"], c)
    banda = espectro["tipo"] == "banda"
    return {
        "modelo": MODELO_CALCULO, "espectro": espectro, "modo": a["modoSuma"], "escala": escala_comun(fuentes),
        "frecuencia": espectro["banda"]["centro"] if banda else espectro["frecuencia"],
        "alturaOido": malla["alturaOido"], "velocidad": c, "xs": xs, "ys": ys,
        "niveles": _lista(niveles(energia)), "faseRad": _lista(fase), "presionCuadratica": _lista(energia),
    }


def _comparar_arreglos(e):
    a = e["analisis"]
    malla = _por_id(e["audiencia"], a["zonaAudienciaId"])["malla"]
    espectro, modo, rango = a["espectro"], a["modoSuma"], a["rangoNivel"]
    xs, ys, puntos = puntos_de_publico(malla)
    extra = [describir_espectro(espectro), f"Público plano a {coma(malla['alturaOido'])} m de altura de oído.",
             "Los nulos totales (−∞ dB) no cuentan como mínimo del mapa."]
    resumenes, procedencias = [], []
    for cual in "AB":
        fuentes = fuentes_acusticas(e, cual)
        if len(puntos) * len(fuentes) > MAXIMO_TRAYECTOS:
            raise LimiteDeTrabajo("Malla", "Aumenta el paso de la malla o usa menos elementos.")
        energia, _ = sumar(fuentes, puntos, espectro, modo, e["ambiente"]["velocidadSonido"])
        resumenes.append(resumen(xs, ys, niveles(energia), rango))
        procedencias.append(procedencia_arreglo(fuentes, modo, extra))
    resultado = comparar(*resumenes, malla, espectro, modo, rango, *procedencias)
    if not _todo_finito(resultado):
        raise ErrorDeEntrada("Resultado", "Hay demasiado público en nulo total para comparar la uniformidad.")
    supuestos = _supuestos(e)
    if espectro["tipo"] == "banda":
        supuestos.append(f"Excitación guardada en el escenario: {NOMBRE_EXCITACION[espectro['excitacion']]}.")
    for p in resultado["procedencia"].values():
        p["supuestos"] += supuestos
    return resultado


def comparar_ab(datos):
    """Cifras A/B de un escenario de retardos o de arreglos."""
    e = leer_escenario(datos)
    tipo = e["analisis"]["tipo"]
    if tipo == "interferencia":
        raise ErrorDeEntrada("Análisis", "Abre la interferencia en Escenario guardado.")
    if tipo == "retardo":
        _exigir_retardo(e)
        resultado = _comparar_retardos(e)
    else:
        resultado = _comparar_arreglos(e)
    return {"tipo": tipo, "escenario": {"id": e["id"], "nombre": e["nombre"]}, "resultado": resultado}
