"""Compara las políticas en temporadas simuladas. `python experimentos.py principal|sensibilidad|malla|estrategias|comision|reparto|corte` escribe resultados/."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from copy import deepcopy
from itertools import combinations
from pathlib import Path

import numpy as np
from scipy import stats

from mercado import campanas, valor_reserva
from plan import planificar, por_euro
from politicas import POLITICAS, prevision_historica, temporada

AQUI = Path(__file__).parent
CFG = json.loads((AQUI / "config.json").read_text(encoding="utf-8"))
SERIES = 2  # temporadas de las que se guarda el día a día


def media_ic(x) -> list:
    x = np.asarray(x, float)
    return [float(x.mean()), float(stats.t.ppf(0.975, x.size - 1) * x.std(ddof=1) / np.sqrt(x.size))]


def con_cambios(cambios: dict) -> dict:
    cfg = deepcopy(CFG)
    for ruta, v in cambios.items():
        *grupo, k = ruta.split(".")
        o = cfg
        for g in grupo:
            o = o[g]
        assert k in o, ruta
        o[k] = v
    return cfg


def correr(a) -> dict:
    """`cambios` afecta al mercado y a quien decide; `error`, solo al mercado: quien decide sigue creyendo lo de partida."""
    cambios, error, politica, s = a
    r = temporada(con_cambios(cambios), politica, s, real=con_cambios(cambios | error))
    if s >= SERIES or error:
        return {k: r[k] for k in ("beneficio", "reservas", "gasto", "desfase", "log_amp")}
    r["llegadas"] = r["llegadas"].tolist()
    return r


def comparar(ex, cambios: dict, error: dict, n: int, politicas) -> tuple[dict, dict]:
    res = list(ex.map(correr, [(cambios, error, p, s) for p in politicas for s in range(n)], chunksize=1))
    res = {p: res[i * n:(i + 1) * n] for i, p in enumerate(politicas)}
    b = {p: np.array([r["beneficio"] for r in v]) for p, v in res.items()}
    return {p: {"beneficio": media_ic(b[p]), "valores": b[p].round(2).tolist(), "p10": float(np.quantile(b[p], 0.1)), "gasto": float(np.mean([r["gasto"] for r in res[p]])),
                "reservas": float(np.mean([r["reservas"] for r in res[p]])), "frente_a": {q: media_ic(b[p] - b[q]) for q in politicas if q != p}} for p in politicas}, res


ESCENARIOS = {"pico": {}, "igual": {"demanda.compra_pico": 0.0}}  # se reserva un 40 % más en el pico; se reserva igual todo el año
CASOS = {  # nombre: (cambios que conocen todos, errores que nadie conoce)
    "Supuestos de partida": ({}, {}),
    "La fecha no cambia de un año a otro": ({"demanda.desfase_sd": 0.001}, {}),
    "La fecha varía ± 5 días": ({"demanda.desfase_sd": 5}, {}),
    "La fecha varía ± 15 días": ({"demanda.desfase_sd": 15}, {}),
    "Pico corto, de una semana": ({"demanda.subida": 3, "demanda.bajada": 5}, {}),
    "Temporada menos marcada": ({"demanda.amplitud": CFG["demanda"]["amplitud"] / 2}, {}),
    "Presupuesto de 150.000 €": ({"presupuesto": 150000}, {}),
    "Presupuesto de 450.000 €": ({"presupuesto": 450000}, {}),
    "La mitad de reservas nuevas de lo supuesto": ({f"servicio.{k}.nueva": c["nueva"] / 2 for k, c in CFG["servicio"].items()}, {}),
    "Error: la gente abandona antes de lo que se cree": ({}, {"colas.interesados.abandono": 0.35}),
    "Error: en el pico no se reserva más": ({}, {"demanda.compra_pico": 0.0}),
    "Error: el pico dura la mitad": ({}, {"demanda.subida": 5.5, "demanda.bajada": 10}),
}


DESFASES, FUERZAS = [-15, -10, -5, 0, 5, 10, 15], [0.7, 1.0, 1.4]
COMISIONES = [0.0, 0.10, 0.15, 0.18, 0.25]
PRESUPUESTOS = [25, 50, 100, 150, 225, 300, 375, 450, 600, 750, 900]  # miles de euros
N_MALLA = 12
MALLA = ("reajuste", "diario")


def celda(a) -> dict:
    """Una temporada con el desfase y la intensidad fijados, para el gráfico interactivo de la web."""
    politica, desfase, fuerza, s = a
    r = temporada(CFG, politica, 500 + s, desfase, float(np.log(fuerza)))
    return {"beneficio": r["beneficio"], "reservas": r["reservas"], "gasto": [sum(d["gasto"].values()) for d in r["dias"]], "llegadas": r["llegadas"]}


def mejor_combinacion(miles: float, comision: float = CFG["reserva"]["comision"], cambios: dict = {}) -> dict:
    """Prueba todas las combinaciones de estrategias con la demanda media; cada una activa cuesta un fijo de gestión."""
    cfg = con_cambios({"reserva.comision": comision} | cambios)
    lam, ind = prevision_historica(cfg)
    n1 = lam[0] / cfg["colas"]["interesados"]["abandono"]
    serv, capt = campanas(cfg)
    todas, mejores = serv + capt, {}
    for k in range(1, len(todas) + 1):
        for act in combinations(todas, k):
            p = planificar(cfg, 0, lam, ind, n1, 0, {c: 0.0 for c in capt}, miles * 1000.0, None, 7, act)
            b = p["beneficio"] - k * cfg["coste_fijo_estrategia"]
            if k not in mejores or b > mejores[k]["beneficio"]:
                mejores[k] = {"beneficio": b, "activas": act, "valor_euro": p["valor_euro"], "gasto": {n: float(v.sum()) for n, v in p["gasto"].items()}}
    n = max(mejores, key=lambda k: mejores[k]["beneficio"])
    return {"presupuesto": miles * 1000, "comision": comision, "n": n, "por_numero": mejores}


REPARTOS = {  # supuestos que podrían cambiar a qué campañas va el dinero
    "Supuestos de partida": {},
    "Metabuscadores convierte al 2 %": {"servicio.Metabuscadores.compra": 0.02},
    "El clic de Buscadores cuesta 2 €": {"servicio.Buscadores.coste": 2.0},
    "Buscadores: 35 % nuevas y 50 % de intermediario": {"servicio.Buscadores.nueva": 0.35, "servicio.Buscadores.intermediario": 0.50},
    "Metabuscadores: 15 % nuevas y 75 % de intermediario": {"servicio.Metabuscadores.nueva": 0.15, "servicio.Metabuscadores.intermediario": 0.75},
    "Margen del 70 %": {"reserva.margen": 0.70},
}


def reparto(caso: str) -> dict:
    """La mejor combinación si cambia un supuesto."""
    return {"caso": caso, **mejor_combinacion(CFG["presupuesto"] / 1000, cambios=REPARTOS[caso])}


def solo_nuevas() -> dict:
    """Lo que gana de verdad quien solo cuenta las reservas nuevas, con la comisión del caso."""
    m = mejor_combinacion(CFG["presupuesto"] / 1000, 0.0)
    m = m["por_numero"][m["n"]]
    assert list(m["activas"]) == ["Buscadores"], m["activas"]  # con una sola campaña basta con cambiar el valor de cada reserva
    gasto, fijo = m["gasto"]["Buscadores"], CFG["coste_fijo_estrategia"]
    valor = valor_reserva(CFG, "Buscadores") / valor_reserva(con_cambios({"reserva.comision": 0.0}), "Buscadores")
    return {"caso": "Solo cuenta las reservas nuevas", "beneficio": (m["beneficio"] + fijo + gasto) * valor - gasto - fijo}


def corte(dia: int) -> dict:
    """Lo que devuelve el siguiente euro en cada tramo de cada campaña, y el mínimo que exige el presupuesto."""
    lam, ind = prevision_historica(CFG)
    serv, capt = campanas(CFG)
    p = planificar(CFG, 0, lam, ind, lam[0] / CFG["colas"]["interesados"]["abandono"], 0, {c: 0.0 for c in capt}, CFG["presupuesto"], None, 1)
    return {"dia": dia, "minimo": 1 + p["valor_euro"], "valor_interesado": float(p["valor_interesado"][dia]), "valor_comparando": float(p["valor_comparando"][dia]),
            "por_euro": por_euro(CFG, p, ind, dia)}


if __name__ == "__main__":
    que = sys.argv[1]
    with ProcessPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else None) as ex:
        if que == "principal":
            sal = {}
            for esc, c in ESCENARIOS.items():
                sal[esc], res = comparar(ex, c, {}, 64, list(POLITICAS))
                for p in POLITICAS:
                    print(esc, p, round(sal[esc][p]["beneficio"][0]), round(sal[esc][p]["p10"]), round(sal[esc][p]["gasto"]), {q: [round(x) for x in v] for q, v in sal[esc][p]["frente_a"].items()}, flush=True)
                if esc == "pico":
                    sal["temporadas"] = [{"desfase": r["desfase"], "log_amp": r["log_amp"], **{p: res[p][i]["beneficio"] for p in POLITICAS}} for i, r in enumerate(res["historico"])]
                    sal["series"] = {p: res[p][:SERIES] for p in MALLA}
        elif que == "sensibilidad":
            sal = {}
            for n, (c, err) in CASOS.items():
                sal[n] = comparar(ex, c, err, 24, ["reajuste", "regla", "semanal", "diario"])[0]
                print(n, {p: round(x["beneficio"][0]) for p, x in sal[n].items()}, {q: [round(x) for x in v] for q, v in sal[n]["diario"]["frente_a"].items()}, flush=True)
        elif que in ("estrategias", "comision"):
            casos = [(p, CFG["reserva"]["comision"]) for p in PRESUPUESTOS] if que == "estrategias" else [(CFG["presupuesto"] / 1000, c) for c in COMISIONES]
            sal = list(ex.map(mejor_combinacion, *zip(*casos)))
            for r in sal:
                m = r["por_numero"][r["n"]]
                print(r["presupuesto"], r["comision"], r["n"], m["activas"], round(m["beneficio"]), round(m["valor_euro"], 2), {k: round(v) for k, v in m["gasto"].items()})
        elif que == "reparto":
            sal = [*ex.map(reparto, REPARTOS), solo_nuevas()]
            for r in sal:
                m = r["por_numero"][r["n"]] if "n" in r else r
                print(r["caso"], round(m["beneficio"]), {k: round(v / CFG["presupuesto"] * 100) for k, v in m.get("gasto", {}).items() if v > 1})
        elif que == "corte":
            sal = [corte(d) for d in (10, 62, 90)]
            for r in sal:
                print(r["dia"], round(r["minimo"], 2), round(r["valor_interesado"], 3), round(r["valor_comparando"], 3), {k: np.round(v, 2).tolist() for k, v in r["por_euro"].items()})
        elif que == "malla":
            tareas = [(p, d, f, s) for p in MALLA for d in DESFASES for f in FUERZAS for s in range(N_MALLA)]
            res = dict(zip(tareas, ex.map(celda, tareas)))
            sal = {}
            for d in DESFASES:
                for f in FUERZAS:
                    x = {p: [res[p, d, f, s] for s in range(N_MALLA)] for p in MALLA}
                    med = lambda p, k: np.mean([r[k] for r in x[p]], 0)
                    dif = media_ic([a["beneficio"] - b["beneficio"] for a, b in zip(x["diario"], x["reajuste"])])
                    sal[f"{d}|{f}"] = {"dif": dif, "llegadas": med("diario", "llegadas").round().tolist(),
                                       **{p: {"beneficio": float(med(p, "beneficio")), "reservas": float(med(p, "reservas")), "gasto": med(p, "gasto").round(1).tolist()} for p in x}}
                    print(d, f, {p: round(sal[f"{d}|{f}"][p]["beneficio"]) for p in x}, [round(v) for v in dif])
        else:
            raise SystemExit(f"no conozco «{que}»")
    (AQUI / "resultados").mkdir(exist_ok=True)
    (AQUI / "resultados" / f"{que}.json").write_text(json.dumps(sal, ensure_ascii=False, default=float) + "\n", encoding="utf-8")
    if que == "malla":  # versión reducida para la web
        suave = lambda v: [round(float(u)) for u in np.convolve(np.pad(v, 3, mode="edge"), np.ones(7) / 7, "valid")]
        plan = lambda c: {"b": round(c["beneficio"]), "p": round(c["reservas"]), "g": suave(c["gasto"])}
        web = {"historico": [round(float(v)) for v in prevision_historica(CFG)[0]],
               "celdas": {k: {"dif": [round(v) for v in c["dif"]], "l": suave(c["llegadas"]), "h": plan(c["reajuste"]), "d": plan(c["diario"])} for k, c in sal.items()}}
        web["historico"] = suave(web["historico"])
        (AQUI.parent.parent / "src" / "data" / "demanda.json").write_text(json.dumps(web) + "\n", encoding="utf-8")
