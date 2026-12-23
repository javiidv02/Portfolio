"""Comprobaciones frente a resultados conocidos: teoría de colas, dualidad, simulación y calibración del filtro."""
import json
from copy import deepcopy
from pathlib import Path

import numpy as np
import pytest

from aprendizaje import Filtro
from mercado import Mercado, campanas, tasa, valor_reserva
from plan import planificar
from politicas import temporada

CFG = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))
SERV, CAPT = campanas(CFG)
T = np.arange(CFG["dias"])
LAM = tasa(T, 0, 0, CFG["demanda"])
IND = LAM / CFG["demanda"]["base"]
NADA, TODOS = {k: 0.0 for k in SERV + CAPT}, {k: 3 for k in SERV + CAPT}
N0 = LAM[0] / CFG["colas"]["interesados"]["abandono"]


def plan(presupuesto, **k):
    return planificar(CFG, 0, LAM, IND, N0, 0, {c: 0.0 for c in CAPT}, presupuesto, None, k.pop("bloque", 1), **k)


def test_little_sin_anuncios():
    """Sin servidores la cola es M/M/∞: L = λ/θ y su distribución es de Poisson."""
    cfg = deepcopy(CFG)
    cfg["dias"] = 4000
    cfg["demanda"] |= {"amplitud": 1e-9, "semana": [1.0] * 7, "ruido_sd": 0.0}
    m = Mercado(cfg, np.random.default_rng(1), 0, 0)
    n = np.array([m.dia(NADA, TODOS)["n1"] for _ in range(cfg["dias"])])
    assert n.mean() == pytest.approx(CFG["demanda"]["base"] / 0.25, rel=0.01)
    assert n.var() / n.mean() == pytest.approx(1, abs=0.15)


@pytest.mark.parametrize("periodo", [30, 119])
def test_retraso_de_la_cola(periodo):
    """Con llegadas sinusoidales la cola va por detrás arg(e^{iω} - r)/ω días, siendo r la proporción que sigue al día siguiente."""
    r, w = 0.75, 2 * np.pi / periodo
    t = np.arange(40 * periodo)
    n = np.zeros(t.size)
    for i in t[1:]:
        n[i] = r * n[i - 1] + 400 * (1 + 0.5 * np.cos(w * i))
    ult = t[-20 * periodo:]
    fase = -np.angle(np.sum(n[ult] * np.exp(-1j * w * ult)))
    # N_{t+1} = r N_t + λ_{t+1}: la respuesta es e^{iω}/(e^{iω} - r)
    assert fase == pytest.approx(np.angle(np.exp(1j * w) - r) - w, abs=1e-6)


def test_valor_del_euro_es_la_derivada():
    a, b = plan(400000), plan(400500)
    assert b["beneficio"] - a["beneficio"] == pytest.approx(500 * a["valor_euro"], rel=0.02)


def test_valor_de_un_interesado_es_la_derivada():
    a = plan(300000)
    lam = LAM.copy()
    lam[50] += 1
    b = planificar(CFG, 0, lam, IND, N0, 0, {c: 0.0 for c in CAPT}, 300000, None, 1)
    assert b["beneficio"] - a["beneficio"] == pytest.approx(a["valor_interesado"][49], rel=0.02)


def test_sin_presupuesto_no_hay_nada_y_mas_dinero_rinde_cada_vez_menos():
    assert plan(0)["beneficio"] == pytest.approx(0, abs=1e-6)
    b = np.array([plan(p)["beneficio"] for p in range(0, 900001, 150000)])
    assert (np.diff(b) >= -1e-6).all() and (np.diff(b, 2) <= 1e-6).all()


def test_planificar_por_semanas_no_puede_ganar_con_la_demanda_conocida():
    assert plan(300000, bloque=7)["beneficio"] <= plan(300000)["beneficio"] + 1e-6


def test_la_simulacion_sigue_al_modelo_fluido():
    """La media de muchas temporadas simuladas con el plan coincide con lo que prevé el programa lineal."""
    cfg = deepcopy(CFG)
    cfg["demanda"]["ruido_sd"] = 0.0
    p = plan(300000)
    n1, ben = [], []
    for s in range(60):
        m = Mercado(cfg, np.random.default_rng(s), 0, 0)
        r = [m.dia({k: v[t] for k, v in p["tope"].items()}, TODOS) for t in T]
        n1.append([x["n1"] for x in r])
        ben.append(sum(x["ganado"] for x in r))
    assert np.abs(np.mean(n1, 0) / p["n1"] - 1).max() < 0.03
    assert np.mean(ben) == pytest.approx(p["beneficio"], rel=0.02)


def test_el_filtro_esta_calibrado():
    """El filtro es algo optimista: la banda del 90 % contiene el desfase real algo menos de 9 de cada 10 veces."""
    dentro, sd = 0, []
    for s in range(200):
        az = np.random.default_rng([9, s])
        d, a = az.normal() * CFG["demanda"]["desfase_sd"], az.normal() * CFG["demanda"]["amplitud_log_sd"]
        m, f = Mercado(CFG, az, d, a), Filtro(CFG, np.random.default_rng([10, s]))
        for t in range(75):
            f.corregir(m.observar())
            if t < 74:
                r = m.dia(NADA, TODOS)
                f.avanzar(r["salen1"], r["nuevos"])
        lo, hi = np.quantile(f.desfase, [0.05, 0.95])
        dentro += lo <= d <= hi
        sd.append(f.desfase.std())
    print("dentro", dentro, "sd", np.mean(sd))
    assert 160 <= dentro <= 190
    assert np.mean(sd) < 3


def test_el_valor_de_la_captacion_coincide_con_el_cambio_de_beneficio():
    """1.000 personas ya captadas: una parte 1/retardo busca mañana y el resto sigue pendiente."""
    nada = {"Vídeo": 0.0, "Redes": 0.0}
    p = planificar(CFG, 0, LAM, IND, N0, 0, nada, 300000.0, None, 1)
    for nom, c in CFG["captacion"].items():
        q = planificar(CFG, 0, LAM, IND, N0, 0, nada | {nom: 1000.0}, 300000.0, None, 1)
        s = 1 / c["retardo"]
        v = s * p["valor_interesado"][0] + (1 - s) * p["valor_captado"][nom][0]
        assert (q["beneficio"] - p["beneficio"]) / 1000 == pytest.approx(v, rel=1e-3)


def test_valor_de_una_reserva_a_mano():
    """600 €: 5 % nuevas con margen del 45 % y 55 % que ahorran un 18 % de comisión = 13,5 + 59,4."""
    assert valor_reserva(CFG, "Marca") == pytest.approx(72.9)


def test_no_se_gasta_mas_de_lo_que_hay():
    for p in ("historico", "reajuste", "regla"):
        r = temporada(CFG, p, 3)
        assert r["gasto"] <= CFG["presupuesto"] + 1e-6
        assert min(min(d["gasto"].values()) for d in r["dias"]) >= 0
