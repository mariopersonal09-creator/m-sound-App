from pathlib import Path
import json
import pymupdf

carpeta = Path(__file__).parent

def mm(valor):
    return valor * 25.4 / 72

def cerca(obtenido, esperado, margen=0.02):
    return abs(obtenido - esperado) < margen

mediciones = {}
for formato, dimensiones in [("A4", (297, 210)), ("Carta", (279.4, 215.9))]:
    with pymupdf.open(carpeta / f"Prueba-papel-{formato}-1a50.pdf") as pdf:
        hoja = pdf[0]
        tamano = (mm(hoja.rect.width), mm(hoja.rect.height))
        assert all(cerca(a, b, 0.18) for a, b in zip(tamano, dimensiones))
        assert all(t in hoja.get_text() for t in ("1:50", "CH 1", "Yamaha DBR12", "4 m", "3 m", "2 m"))
        assert len(pdf) == 2 and "Lista de canales" in pdf[1].get_text()
        canal, publico = hoja.search_for("CH 1")[0], hoja.search_for("FRENTE")[0]
        assert not canal.intersects(publico), formato
        dibujos = hoja.get_drawings()
        planta = next(r["rect"] for r in dibujos if r["type"] == "s"
                      and cerca(mm(r["rect"].width), 80) and cerca(mm(r["rect"].height), 60))
        barra = next(r["rect"] for r in dibujos if r["type"] == "f"
                     and cerca(mm(r["rect"].width), 40) and cerca(mm(r["rect"].height), 0.65))
        hoja.get_pixmap(matrix=pymupdf.Matrix(1.32, 1.32), colorspace=pymupdf.csGRAY).save(
            carpeta / f"Prueba-papel-{formato}-grises.png"
        )
        mediciones[formato] = {
            "páginas": len(pdf),
            "papelMm": [round(x, 2) for x in tamano],
            "escenarioMm": [round(mm(planta.width), 2), round(mm(planta.height), 2)],
            "barraDe2mMm": round(mm(barra.width), 2),
            "solapeCanalPublico": False,
        }

(carpeta / "medidas-impresion.json").write_text(
    json.dumps(mediciones, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
)
print(mediciones)
