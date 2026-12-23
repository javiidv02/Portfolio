"""Dibuja las figuras del README a partir de resultados/."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from politicas import POLITICAS, prevision_historica

AQUI = Path(__file__).parent
AZUL, NARANJA, GRIS, TINTA, TENUE = "#2C527F", "#B4531F", "#8A96A8", "#152033", "#5A6577"
CAMP = {"Buscadores": "#2C6FB5", "Metabuscadores": "#C8641F", "Marca": "#3F8F5F", "Remarketing": "#8A5FB0", "Vídeo": "#B8860B", "Redes": "#7A7F87"}
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.edgecolor": "#C3CBD6", "axes.labelcolor": TENUE, "xtick.color": TENUE, "ytick.color": TENUE, "axes.titlecolor": TINTA,
                     "axes.titlesize": 11, "axes.titleweight": "bold", "axes.titlelocation": "left", "figure.dpi": 160, "savefig.bbox": "tight"})
leer = lambda n: json.loads((AQUI / n).read_text(encoding="utf-8"))
CFG = leer("config.json")
miles = lambda v, _=None: f"{v:,.0f}".replace(",", ".").replace("-", "−")
semana = lambda x: np.convolve(np.pad(x, 3, mode="edge"), np.ones(7) / 7, "valid")


def guardar(fig, n):
    fig.tight_layout()
    fig.savefig(AQUI / "figuras" / f"{n}.png")
    plt.close(fig)


def temporada(P, i=1):
    """Una temporada con el empuje adelantado."""
    h, d = P["series"]["reajuste"][i], P["series"]["diario"][i]
    t = np.arange(CFG["dias"])
    fig, e = plt.subplots(3, 1, figsize=(9, 8), sharex=True)
    e[0].plot(t, prevision_historica(CFG)[0], color=GRIS, lw=2, ls=(0, (5, 3)), label="Lo que decía el histórico")
    e[0].plot(t, d["llegadas"], color=TINTA, lw=1.6, label="Lo que pasó")
    e[0].set(title="Personas que empiezan a buscar hotel cada día", ylim=(0, None))
    for r, c, n in ((h, AZUL, POLITICAS["reajuste"]), (d, NARANJA, POLITICAS["diario"])):
        e[1].plot(t, semana([sum(x["gasto"].values()) for x in r["dias"]]), color=c, lw=2, label=n)
    e[1].set(title="Gasto diario (media móvil de 7 días), en euros", ylim=(0, None))
    e[1].yaxis.set_major_formatter(miles)
    m, s = np.array(d["aprendido"]).T
    e[2].fill_between(t, m - 1.645 * s, m + 1.645 * s, color=NARANJA, alpha=0.2, lw=0, label="Banda aproximada del 90 %")
    e[2].plot(t, m, color=NARANJA, lw=2, label="Estimación de cada día")
    e[2].axhline(d["desfase"], color=TINTA, lw=1.2, ls=(0, (5, 3)), label="Desfase real")
    e[2].set(title="Días de adelanto (−) o retraso (+) que calcula el sistema", xlabel="Día de la temporada", xlim=(0, t[-1]))
    e[0].yaxis.set_major_formatter(miles)
    for x in e:
        x.grid(axis="y", color="#E1E5EB", lw=0.8)
        x.set_axisbelow(True)
        x.legend(frameon=False, fontsize=9)
    guardar(fig, "temporada")


def politicas(P):
    """Beneficio añadido frente al plan fijo, según si en el pico se reserva más o no."""
    fig, e = plt.subplots(1, 2, figsize=(10.5, 4), sharey=True, sharex=True)
    otras = [p for p in POLITICAS if p != "historico"][::-1]
    for x, esc, tit in ((e[0], "pico", "En el pico se reserva un 40 % más"), (e[1], "igual", "Se reserva igual todo el año")):
        for i, p in enumerate(otras):
            m, ic = P[esc][p]["frente_a"]["historico"]
            x.errorbar(m, i, xerr=ic, fmt="o", ms=8, color={"diario": NARANJA, "perfecto": GRIS}.get(p, AZUL), lw=2)
            x.annotate(f"+{miles(m)} €", (m, i), (0, 9), textcoords="offset points", ha="center", color=TINTA, fontsize=9)
        x.set(title=tit, yticks=range(len(otras)), yticklabels=[POLITICAS[p] for p in otras], ylim=(-0.5, len(otras) - 0.3), xlim=(0, 105000), xticks=range(0, 100001, 25000), xlabel="Euros añadidos al plan fijo (IC 95 %)")
        x.xaxis.set_major_formatter(miles)
        x.grid(axis="x", color="#E1E5EB", lw=0.8)
        x.set_axisbelow(True)
    guardar(fig, "politicas")


def estrategias(E):
    fig, e = plt.subplots(1, 2, figsize=(10.5, 4.4), width_ratios=[1.25, 1])
    x, base = np.arange(len(E)), np.zeros(len(E))
    for c, col in CAMP.items():
        if not any(r["por_numero"][str(r["n"])]["gasto"][c] > 1 for r in E):
            continue
        v = np.array([r["por_numero"][str(r["n"])]["gasto"][c] / r["presupuesto"] * 100 for r in E])
        e[0].bar(x, v, bottom=base, color=col, width=0.8, edgecolor="white", lw=1.2, label=c)
        base += v
    for i, r in enumerate(E):
        e[0].text(i, 102, r["n"], ha="center", color=TINTA, fontweight="bold")
    e[0].set(xticks=x, xticklabels=[miles(r["presupuesto"] / 1000) for r in E], xlabel="Presupuesto de la temporada, en miles de euros", ylabel="% del presupuesto", ylim=(0, 110))
    e[0].set_title("Número de campañas activas y reparto óptimo", pad=8)
    e[0].legend(frameon=False, fontsize=9, ncol=5, loc="upper center", bbox_to_anchor=(0.5, -0.17), columnspacing=1, handlelength=1)
    e[1].plot([r["presupuesto"] / 1000 for r in E], [r["por_numero"][str(r["n"])]["valor_euro"] for r in E], color=AZUL, lw=2, marker="o", ms=6)
    e[1].set(title="Beneficio que añade el último euro", xlabel="Presupuesto de la temporada, en miles de euros", ylabel="euros", ylim=(0, 2), yticks=[0, 0.5, 1, 1.5, 2])
    e[1].yaxis.set_major_formatter(lambda v, _: f"{v:.1f}".replace(".", ","))
    e[1].grid(axis="y", color="#E1E5EB", lw=0.8)
    guardar(fig, "estrategias")


def sensibilidad(S):
    fig, e = plt.subplots(figsize=(9, 5.6))
    n = list(S)[::-1]
    for k, (q, c) in enumerate((("reajuste", AZUL), ("regla", NARANJA))):
        for i, caso in enumerate(n):
            m, ic = S[caso]["diario"]["frente_a"][q]
            e.errorbar(m, i + 0.13 - 0.26 * k, xerr=ic, fmt="os"[k], ms=7, color=c, lw=2, label={"reajuste": "Frente al histórico reajustado", "regla": "Frente a la regla"}[q] if i == 0 else None)
    e.axvline(0, color=TENUE, lw=1)
    e.set(yticks=range(len(n)), yticklabels=n, xlabel="euros por temporada (IC 95 %)")
    e.set_title("Lo que añade aprender y decidir a diario", pad=26)
    e.xaxis.set_major_formatter(miles)
    e.grid(axis="x", color="#E1E5EB", lw=0.8)
    e.legend(frameon=False, fontsize=9, ncol=2, loc="lower left", bbox_to_anchor=(-0.01, 1.0))
    guardar(fig, "sensibilidad")


if __name__ == "__main__":
    (AQUI / "figuras").mkdir(exist_ok=True)
    P = leer("resultados/principal.json")
    temporada(P)
    politicas(P)
    estrategias(leer("resultados/estrategias.json"))
    sensibilidad(leer("resultados/sensibilidad.json"))
