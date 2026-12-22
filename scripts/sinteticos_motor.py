#!/usr/bin/env python3
"""Motor determinista para combinar plantillas y huecos en mensajes sintéticos.

No usa modelos de lenguaje externos ni servicios de red: todo el corpus se
construye a partir de los bancos de plantillas de sinteticos_es.py y
sinteticos_en.py con un generador pseudoaleatorio con semilla fija.
"""

import re

CAMPOS = re.compile(r"\{([a-z_]+)\}")
ESPACIOS = re.compile(r"\s+")


def renderizar(plantilla, slots, rng):
    return CAMPOS.sub(lambda m: rng.choice(slots[m.group(1)]), plantilla)


def generar_clase(banco, objetivo, rng):
    """Devuelve hasta `objetivo` textos únicos de una clase e idioma."""
    vistos = {}
    saludos = banco.get("saludos", [""])
    cierres = banco.get("cierres", [""])
    slots = banco.get("slots", {})
    cuerpos = banco.get("cuerpos", [])
    extras = banco.get("extras", [])
    procedural = banco.get("procedural")
    intentos = 0
    max_intentos = max(4000, objetivo * 150)
    while len(vistos) < objetivo and intentos < max_intentos:
        intentos += 1
        if procedural and rng.random() < banco.get("peso_procedural", 0.5):
            texto = procedural(rng)
        elif extras and rng.random() < 0.3:
            texto = renderizar(rng.choice(extras), slots, rng)
        else:
            partes = []
            if rng.random() < 0.78:
                saludo = renderizar(rng.choice(saludos), slots, rng)
                if saludo:
                    partes.append(saludo)
            partes.append(renderizar(rng.choice(cuerpos), slots, rng))
            if rng.random() < 0.72:
                cierre = renderizar(rng.choice(cierres), slots, rng)
                if cierre:
                    partes.append(cierre)
            texto = " ".join(partes)
        texto = ESPACIOS.sub(" ", texto).strip()
        if len(texto) >= 8 and texto not in vistos:
            vistos[texto] = True
    return list(vistos)
