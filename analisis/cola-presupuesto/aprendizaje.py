"""Filtro de partículas: aprende cada día si el empuje viene adelantado o retrasado y cómo de fuerte es."""
import numpy as np

from mercado import tasa


class Filtro:
    """Cada partícula es una hipótesis: desfase, intensidad, ruido del día y tamaño de la cola."""

    def __init__(self, cfg: dict, rng):
        self.cfg, self.rng, d = cfg, rng, cfg["demanda"]
        n = cfg["particulas"]
        self.desfase = rng.normal(0, d["desfase_sd"], n)
        self.log_amp = rng.normal(0, d["amplitud_log_sd"], n)
        self.ruido = rng.normal(0, d["ruido_sd"], n)
        self.t = 0
        self.n1 = self.llegadas(0) / cfg["colas"]["interesados"]["abandono"]

    def llegadas(self, t):
        d = self.cfg["demanda"]
        return tasa(t, self.desfase, self.log_amp, d) * np.exp(self.ruido - d["ruido_sd"] ** 2 / 2)

    def avanzar(self, salen1: int, nuevos: int):
        """Pasa al día siguiente: se sabe a cuántas personas atendimos y cuántas trajo la captación."""
        d, q = self.cfg["demanda"], 1 - self.cfg["colas"]["interesados"]["abandono"]
        self.t += 1
        n = self.ruido.size
        self.ruido = d["ruido_ar"] * self.ruido + self.rng.normal(0, d["ruido_sd"] * np.sqrt(1 - d["ruido_ar"] ** 2), n)
        media = np.maximum(self.n1 - salen1, 0) * q + self.llegadas(self.t) + nuevos
        self.n1 = np.maximum(media + self.rng.normal(0, 1, n) * np.sqrt(media), 1)

    def corregir(self, y: float):
        """Bayes: pesa cada hipótesis según lo bien que explica las búsquedas medidas hoy y remuestrea."""
        s = self.cfg["observacion_sd"]
        e = (np.log(y) - np.log(self.n1) + s**2 / 2) / s
        w = np.exp(-0.5 * (e**2 - (e**2).min()))
        w /= w.sum()
        n = w.size
        i = np.searchsorted(np.cumsum(w), (self.rng.random() + np.arange(n)) / n).clip(max=n - 1)
        agotado = 1 / (w**2).sum() < n / 2
        for nom in ("desfase", "log_amp"):
            v = getattr(self, nom)
            nuevo = v[i]
            if agotado:  # suavizado de Liu y West: conserva media y varianza y evita que las hipótesis se agoten
                m, sd, a = np.average(v, weights=w), np.sqrt(np.cov(v, aweights=w)), 0.985
                nuevo = a * nuevo + (1 - a) * m + self.rng.normal(0, 1, n) * sd * np.sqrt(1 - a**2)
            setattr(self, nom, nuevo)
        self.ruido, self.n1 = self.ruido[i], self.n1[i]

    def prever(self) -> dict:
        """Previsión media de llegadas desde hoy hasta el final y banda del 80 %."""
        d = self.cfg["demanda"]
        t = np.arange(self.t, self.cfg["dias"])[:, None]
        base = tasa(t, self.desfase, self.log_amp, d)
        x = base * np.exp(self.ruido * d["ruido_ar"] ** (t - self.t))
        return {"llegadas": x.mean(1), "indice": base.mean(1) / d["base"], "n1": self.n1.mean()}
