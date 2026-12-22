#!/usr/bin/env python3
"""Genera el corpus sintético etiquetado del filtro de contacto, sin LLM.

Cinco clases: legit, spam, publicidad, inapropiado y sin_sentido (mensajes
incompletos o que no tienen sentido). Combina plantillas en español e inglés
con un generador pseudoaleatorio de semilla fija: dos ejecuciones con la misma
semilla producen exactamente el mismo JSONL.

Uso:
  python scripts/generar_sinteticos.py
  python scripts/generar_sinteticos.py --salida datos/sinteticos.jsonl --semilla 20261222
"""

import argparse
import json
import os
import random
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sinteticos_motor import CAMPOS, generar_clase  # noqa: E402
from sinteticos_es import LEGIT_ES, PUBLICIDAD_ES  # noqa: E402
from sinteticos_es2 import SPAM_ES, INAPROPIADO_ES, SINSENTIDO_ES  # noqa: E402
from sinteticos_en import LEGIT_EN, PUBLICIDAD_EN  # noqa: E402
from sinteticos_en2 import SPAM_EN, INAPROPIADO_EN, SINSENTIDO_EN  # noqa: E402

CLASES = ["legit", "spam", "publicidad", "inapropiado", "sin_sentido"]
SEMILLA_POR_DEFECTO = 20261222
SALIDA_POR_DEFECTO = os.path.join(RAIZ, "datos", "sinteticos.jsonl")

# (objetivo en español, objetivo en inglés) por clase.
OBJETIVOS = {
    "legit": (1050, 750),
    "spam": (750, 550),
    "publicidad": (650, 450),
    "inapropiado": (420, 330),
    "sin_sentido": (550, 450),
}

BANCOS = {
    "legit": (LEGIT_ES, LEGIT_EN),
    "spam": (SPAM_ES, SPAM_EN),
    "publicidad": (PUBLICIDAD_ES, PUBLICIDAD_EN),
    "inapropiado": (INAPROPIADO_ES, INAPROPIADO_EN),
    "sin_sentido": (SINSENTIDO_ES, SINSENTIDO_EN),
}


def revisar_banco(nombre, banco):
    """Falla pronto si una plantilla usa un hueco no definido en sus slots."""
    slots = set(banco.get("slots", {}))
    for campo in ("cuerpos", "extras", "saludos", "cierres"):
        for plantilla in banco.get(campo, []):
            usados = set(CAMPOS.findall(plantilla))
            faltan = usados - slots
            if faltan:
                raise ValueError(f"{nombre}.{campo}: huecos sin definir {sorted(faltan)} en {plantilla!r}")


def generar_todos(semilla=SEMILLA_POR_DEFECTO, objetivos=None):
    """Devuelve la lista [{text, label}] determinista (ES + EN por clase)."""
    objetivos = objetivos or OBJETIVOS
    rng = random.Random(semilla)
    filas = []
    for clase in CLASES:
        banco_es, banco_en = BANCOS[clase]
        n_es, n_en = objetivos[clase]
        revisar_banco(f"{clase}_es", banco_es)
        revisar_banco(f"{clase}_en", banco_en)
        for banco, nombre, objetivo in ((banco_es, f"{clase}_es", n_es), (banco_en, f"{clase}_en", n_en)):
            textos = generar_clase(banco, objetivo, rng)
            if len(textos) < objetivo:
                print(f"Aviso: {nombre} solo produjo {len(textos)}/{objetivo} textos únicos.", file=sys.stderr)
            filas.extend({"text": t, "label": clase} for t in textos)
    return filas


def main():
    parser = argparse.ArgumentParser(description="Genera mensajes sintéticos etiquetados (determinista, sin LLM).")
    parser.add_argument("--salida", default=SALIDA_POR_DEFECTO, help="ruta del JSONL de salida")
    parser.add_argument("--semilla", type=int, default=SEMILLA_POR_DEFECTO, help="semilla del generador")
    args = parser.parse_args()

    filas = generar_todos(args.semilla)
    os.makedirs(os.path.dirname(os.path.abspath(args.salida)), exist_ok=True)
    with open(args.salida, "w", encoding="utf-8", newline="\n") as f:
        for fila in filas:
            f.write(json.dumps(fila, ensure_ascii=False) + "\n")

    conteo = {clase: 0 for clase in CLASES}
    for fila in filas:
        conteo[fila["label"]] += 1
    resumen = ", ".join(f"{clase}={n}" for clase, n in conteo.items())
    print(f"Escritos {len(filas)} ejemplos sintéticos en {args.salida}: {resumen}")


if __name__ == "__main__":
    main()
