"""Formas de decidir el presupuesto, todas con el mismo modelo, el mismo dinero y los mismos mercados."""
import numpy as np
from scipy.stats import norm, qmc

from aprendizaje import Filtro
from mercado import Mercado, campanas, tasa
from plan import planificar, por_euro

POLITICAS = {
    "historico": "Plan fijo con el histórico",
    "reajuste": "Histórico, reajustado cada semana",
    "regla": "Regla que sigue a la demanda, revisada cada semana",
    "semanal": "Aprender a diario, decidir cada semana",
    "diario": "Aprender y decidir a diario",
    "perfecto": "Con la demanda conocida",
}


def prevision_historica(cfg: dict) -> tuple[np.ndarray, np.ndarray]:
    """Lo que se espera antes de empezar: la media de las temporadas posibles."""
    d, rng = cfg["demanda"], np.random.default_rng(0)
    t = np.arange(cfg["dias"])[:, None]
    m = tasa(t, rng.normal(0, d["desfase_sd"], 4000), rng.normal(0, d["amplitud_log_sd"], 4000), d).mean(1)
    return m, m / d["base"]


def mercado_posible(semilla: int) -> np.ndarray:
    """Dos normales de una sucesión de Sobol: con pocas temporadas se cubren bien los desfases e intensidades posibles."""
    return norm.ppf(qmc.Sobol(2, scramble=True, rng=7).random(1024)[semilla])


def regla(tramos: dict, queda: float, parte: float) -> dict:
    """No aprende: puja solo por los tramos rentables del último plan semanal y deja que el gasto suba y baje con las búsquedas.

    Solo Buscadores, la campaña que ajusta, lleva tope: la parte del dinero restante que toca hoy según el calendario.
    """
    libres = [j for j in tramos if j != "Buscadores"]
    ajuste = queda * parte
    return {j: ajuste if j == "Buscadores" else (queda - ajuste) / len(libres) for j in tramos}


def temporada(cfg: dict, politica: str, semilla: int, desfase=None, log_amp=None, real: dict | None = None) -> dict:
    """Una temporada completa. Misma semilla, mismo mercado para todas las políticas.

    `cfg` es lo que cree quien decide; `real`, cómo es el mercado de verdad (si no se indica, coinciden).
    """
    if politica not in POLITICAS:
        raise ValueError(politica)
    real = real or cfg
    d = real["demanda"]
    z = mercado_posible(semilla)
    desfase = z[0] * d["desfase_sd"] if desfase is None else desfase
    log_amp = z[1] * d["amplitud_log_sd"] if log_amp is None else log_amp
    m = Mercado(real, np.random.default_rng([cfg["semilla"], semilla, 1]), desfase, log_amp)
    T = cfg["dias"]
    todas = sum(campanas(cfg), [])
    aprende = politica in ("semanal", "diario")
    f = Filtro(cfg, np.random.default_rng([cfg["semilla"], semilla, 2])) if aprende else None
    hist_lam, hist_ind = prevision_historica(cfg)
    queda, ayer, plan, dias, desf = float(cfg["presupuesto"]), {k: 0.0 for k in todas}, None, [], []
    for t in range(T):
        y = m.observar()
        if f:
            f.corregir(y)
            desf.append((f.desfase.mean(), f.desfase.std()))
        if t == 0 or politica in ("diario", "perfecto") or (t % 7 == 0 and politica in ("reajuste", "regla", "semanal")):
            if f:
                p = f.prever()
                lam, ind, n1 = p["llegadas"], p["indice"], p["n1"]
            elif politica == "perfecto":
                lam, ind, n1 = m.llegadas_medias[t:], m.indice[t:], m.n1
            else:
                lam, ind, n1 = hist_lam[t:], hist_ind[t:], y
            bloque = 7 if politica in ("historico", "reajuste", "regla", "semanal") else 1
            plan, t_plan = planificar(cfg, t, lam, ind, n1, m.n2, m.g, queda, ayer if politica == "diario" and t else None, bloque), t
        if politica == "regla":
            h = min(t - t_plan, T - t_plan - 2)  # el último día no tiene precio sombra: vale el de la víspera
            hoy = ind.copy()
            hoy[h] = m.indice[t]  # sabe cuánto reserva la gente hoy, como la puja automática
            rentables = {j: sum(e >= 0.99 * (1 + plan["valor_euro"]) for e in v) for j, v in por_euro(cfg, plan, hoy, h).items()}
            parte = float(hist_lam[t] / hist_lam[t:].sum())
            tope, tramos = regla(rentables, queda, parte), rentables
        else:
            tope = {k: max(0.0, v[t - t_plan]) for k, v in plan["tope"].items()}
            tramos = {k: int(v[t - t_plan]) for k, v in plan["tramos"].items()}
        r = m.dia(tope, tramos)
        if f and t + 1 < T:
            f.avanzar(r["salen1"], r["nuevos"])
        queda = max(0.0, queda - sum(r["gasto"].values()))
        ayer = r["gasto"]
        dias.append(r)
    suma = lambda k: sum(x[k] for x in dias)
    return {"beneficio": suma("ganado"), "reservas": suma("reservas"), "gasto": sum(sum(x["gasto"].values()) for x in dias), "dias": dias,
            "desfase": desfase, "log_amp": log_amp, "aprendido": desf, "llegadas": m.llegadas_medias}
