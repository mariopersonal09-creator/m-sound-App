"""Prueba sintética. Desde msound-app con .venv/Scripts/python.exe, transporte ASGI y datos de ejemplo."""
import asyncio
from collections import Counter
import json
import os
from pathlib import Path
import sys
import time

import httpx


async def run():
    sys.path.insert(0, str(Path.cwd()))
    from backend.api import api
    body = json.loads(Path("escenarios/10m-frente-a-13-43m.msound.json").read_text(encoding="utf8"))
    async with httpx.AsyncClient(base_url="http://127.0.0.1", transport=httpx.ASGITransport(app=api), trust_env=False, timeout=15,
                                 limits=httpx.Limits(max_connections=100, max_keepalive_connections=100)) as cli:
        url = "/api/v1/retardos/alinear"
        muestra = await cli.post(url, json=body)
        muestra.raise_for_status()
        referencia = muestra.json()

        async def medir(i, intervalo):
            await asyncio.sleep(i * intervalo)
            inicio = time.perf_counter()
            try:
                r = await cli.post(url, json=body)
                estado = str(r.status_code)
                if r.is_success and r.json() != referencia:
                    estado = "inconsistente"
            except httpx.HTTPError as e:
                estado = type(e).__name__
            return estado, round((time.perf_counter() - inicio) * 1000, 1)

        for espera in [0, .6]:
            inicio = time.perf_counter()
            filas = await asyncio.gather(*(medir(i, espera) for i in range(100)))
            tiempos = sorted(t for _,t in filas)
            print("intervalo", espera, "s", "respuestas", dict(Counter(k for k,_ in filas)),
                  "p50/p95/máx ms", [tiempos[i] for i in (49,94,99)],
                  "duración s", round(time.perf_counter()-inicio,2), flush=True)


if __name__ == "__main__":
    for k in list(os.environ):
        if k.startswith("MSOUND_"):
            del os.environ[k]
    asyncio.run(run())
