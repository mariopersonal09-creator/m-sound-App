"""Predicción de llegadas y ajuste DSP para escenarios normalizados."""
from math import dist, isfinite


def evaluar(fuentes, receptor, velocidad):
    def punto(elemento):
        return tuple(elemento["posicion"][k] for k in "xyz")

    llegadas = []
    for f in fuentes:
        distancia = dist(punto(f), punto(receptor))
        retardo = f["retardo"] + f.get("latenciaPropia", 0)
        tiempo = distancia / velocidad + retardo
        if not isfinite(tiempo):
            raise ValueError("Llegada no finita")
        llegadas.append(dict(fuente=f["id"], distancia=distancia, retardo=retardo, tiempo=tiempo))
    primera = min(llegadas, key=lambda x: x["tiempo"])
    separacion = max(l["tiempo"] for l in llegadas) - primera["tiempo"]
    return dict(receptor=receptor["id"], llegadas=llegadas, primera=primera["fuente"], separacion=separacion)


def propuesta(escenario, tolerancia, procedencia):
    velocidad = escenario["ambiente"]["velocidadSonido"]
    objetivo = escenario["analisis"]["receptorAlineacionId"]
    receptores = escenario["receptores"]
    a, b = (escenario["variantes"][v]["fuentes"] for v in "AB")
    antes = {r["id"]: evaluar(a, r, velocidad) for r in receptores}
    llegadas = antes[objetivo]["llegadas"]
    ultima = max(l["tiempo"] for l in llegadas)
    ajustes = []
    nombres = {f["id"]: f["nombre"] for f in a}
    for fuente, llegada in zip(b, llegadas, strict=True):
        inicial = fuente["retardo"]
        nuevo = llegada["retardo"] + (ultima - llegada["tiempo"]) - fuente.get("latenciaPropia", 0)
        fuente["retardo"] = nuevo
        ajustes.append(dict(fuenteId=fuente["id"], nombre=fuente["nombre"],
                            retardoA=inicial, retardoB=nuevo, anadido=nuevo-inicial))
    filas = []
    for r in receptores:
        nombres.setdefault(r["id"], r["nombre"])
        previo = antes[r["id"]]
        posterior = evaluar(b, r, velocidad)
        filas.append(dict(receptorId=r["id"], receptorNombre=r["nombre"], antes=previo, despues=posterior,
                          empateAntes=previo["separacion"] < tolerancia,
                          empateDespues=posterior["separacion"] < tolerancia))
    return dict(motor="python", receptorId=objetivo, propuesta=escenario,
                unidades=dict(tiempo="s", distancia="m", velocidad="m/s"),
                resultado=dict(filas=filas, ajustes=ajustes, nombres=nombres,
                               velocidad=velocidad, procedencia=procedencia))
