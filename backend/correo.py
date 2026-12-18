"""Envío de correos por SMTP. Se configura con variables de entorno; ver docs/operacion.md."""
import json
import os
import smtplib
import ssl
from email.message import EmailMessage

VARIABLES = {
    "servidor": "MSOUND_SMTP_SERVIDOR", "puerto": "MSOUND_SMTP_PUERTO", "usuario": "MSOUND_SMTP_USUARIO",
    "clave": "MSOUND_SMTP_CLAVE", "remitente": "MSOUND_CORREO_REMITENTE",
}


def cargar(archivo):
    """Pasa al entorno un archivo privado con las claves de VARIABLES. Lo ya definido tiene prioridad."""
    if archivo.is_file():
        datos = json.loads(archivo.read_text("utf-8-sig"))
        for clave, variable in VARIABLES.items():
            if datos.get(clave):
                os.environ.setdefault(variable, str(datos[clave]))


def configurado():
    return bool(os.getenv("MSOUND_SMTP_SERVIDOR") and os.getenv("MSOUND_CORREO_REMITENTE"))


def enviar(destino, asunto, texto):
    servidor, puerto = os.environ["MSOUND_SMTP_SERVIDOR"], int(os.getenv("MSOUND_SMTP_PUERTO", "587"))
    mensaje = EmailMessage()
    mensaje["From"], mensaje["To"], mensaje["Subject"] = os.environ["MSOUND_CORREO_REMITENTE"], destino, asunto
    mensaje.set_content(texto)
    contexto = ssl.create_default_context()
    if puerto == 465:
        conexion = smtplib.SMTP_SSL(servidor, puerto, timeout=15, context=contexto)
    else:
        conexion = smtplib.SMTP(servidor, puerto, timeout=15)
    with conexion:
        # Solo un servidor de ensayo en este mismo equipo puede ir sin cifrar.
        if puerto != 465 and servidor not in ("127.0.0.1", "localhost"):
            conexion.starttls(context=contexto)
        if os.getenv("MSOUND_SMTP_USUARIO"):
            conexion.login(os.environ["MSOUND_SMTP_USUARIO"], os.environ["MSOUND_SMTP_CLAVE"])
        conexion.send_message(mensaje)
