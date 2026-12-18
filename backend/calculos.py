"""Calculadoras por HTTP. Mismas rutas y cuerpos que backend/rutas/calculos.ts; no necesitan sesión."""
from fastapi import Depends, HTTPException

import motor_acustico as motor


def instalar_calculos(api, entrada):
    def objeto(datos=Depends(entrada)):
        if not isinstance(datos, dict):
            raise HTTPException(400, "Se requiere un objeto JSON.")
        # Un campo en null equivale a no enviarlo: se usa el valor por defecto del motor.
        return {k: v for k, v in datos.items() if v is not None}

    def opcionales(d, **nombres):
        return {destino: d[origen] for destino, origen in nombres.items() if origen in d}

    @api.post("/api/calculos/velocidad-sonido")
    def velocidad(d=Depends(objeto)):
        return motor.velocidad_por_temperatura(d.get("temperatura"))

    @api.post("/api/calculos/longitud-onda")
    def onda(d=Depends(objeto)):
        return motor.longitud_de_onda(d.get("frecuencia"), **opcionales(d, velocidad="velocidad"))

    @api.post("/api/calculos/retardo")
    def retardo(d=Depends(objeto)):
        return motor.alinear_en_receptor(d.get("fuentes"), d.get("receptor"), **opcionales(d, velocidad="velocidad"))

    @api.post("/api/calculos/fase")
    def fase(d=Depends(objeto)):
        return motor.diferencia_de_fase(
            d.get("frecuencia"), d.get("diferenciaTiempo"),
            **opcionales(d, fase1="fase1", fase2="fase2", polaridad_invertida="polaridadInvertida"))

    @api.post("/api/calculos/spl")
    def spl(d=Depends(objeto)):
        return motor.nivel_a_distancia(
            d.get("nivelReferencia"), d.get("distanciaReferencia"), d.get("distancia"), d.get("escala"))

    @api.post("/api/calculos/escenario")
    def escenario(d=Depends(objeto)):
        return motor.comparar_ab(d.get("escenario"))
