"""El mercado como una red de colas: personas que llegan, esperan a decidirse, son atendidas por las campañas o se van.

Cola 1, «interesados»: buscan hotel para el verano. Cola 2, «comparando»: ya nos han visitado.
Las campañas de servicio (buscadores, metabuscadores, remarketing, marca) son los servidores: el presupuesto fija a cuántas
personas pueden atender al día. Las de captación (vídeo, redes) no atienden: añaden llegadas con retraso.
"""
import numpy as np


def perfil(t, d: dict) -> np.ndarray:
    """Empuje estacional entre 0 y 1: sube deprisa y baja despacio."""
    z = np.asarray(t, float) - d["centro"]
    return np.exp(-0.5 * (z / np.where(z < 0, d["subida"], d["bajada"])) ** 2)


def tasa(t, desfase, log_amp, d: dict) -> np.ndarray:
    """Llegadas medias por día sin ruido. `desfase` > 0: el empuje llega más tarde que en el histórico."""
    t = np.asarray(t)
    semana = np.asarray(d["semana"])[t % 7]
    return d["base"] * semana * (1 + d["amplitud"] * np.exp(log_amp) * perfil(t - desfase, d))


def ruido_ar(rng, n: int, d: dict) -> np.ndarray:
    e = np.zeros(n)
    e[0] = rng.normal(0, d["ruido_sd"])
    for i in range(1, n):
        e[i] = d["ruido_ar"] * e[i - 1] + rng.normal(0, d["ruido_sd"] * np.sqrt(1 - d["ruido_ar"] ** 2))
    return np.exp(e - d["ruido_sd"] ** 2 / 2)


def campanas(cfg: dict) -> tuple[list, list]:
    return list(cfg["servicio"]), list(cfg["captacion"])


def valor_reserva(cfg: dict, campana: str) -> float:
    """Lo que añade de media una reserva directa de esa campaña.

    Si la habitación se habría quedado vacía, deja su margen. Si el cliente habría reservado en un intermediario, ahorra
    la comisión. Si habría reservado igual en la web del hotel, no añade nada.
    """
    r, c = cfg["reserva"], cfg["servicio"][campana]
    return r["importe"] * (c["nueva"] * r["margen"] + c["intermediario"] * r["comision"])


class Mercado:
    """Simulación estocástica (Poisson y binomial) de una temporada. El planificador solo ve `observar()`."""

    def __init__(self, cfg: dict, rng, desfase: float, log_amp: float):
        self.cfg, self.rng, d = cfg, rng, cfg["demanda"]
        t = np.arange(cfg["dias"])
        self.llegadas_medias = tasa(t, desfase, log_amp, d) * ruido_ar(rng, t.size, d)
        self.indice = tasa(t, desfase, log_amp, d) / d["base"]
        q = cfg["colas"]["interesados"]
        self.n1 = int(rng.poisson(self.llegadas_medias[0] / q["abandono"]))
        self.n2 = 0
        self.g = {k: 0 for k in cfg["captacion"]}  # personas impactadas cuyo interés aún no ha aflorado
        self.t = 0

    def observar(self) -> float:
        """Personas buscando hoy, medidas con error (como las impresiones a las que optaba la campaña)."""
        s = self.cfg["observacion_sd"]
        return self.n1 * np.exp(self.rng.normal(-s**2 / 2, s))

    def dia(self, tope: dict, tramos: dict) -> dict:
        """Cada campaña gasta hasta su tope, empezando por lo más barato y sin pasar de su tramo máximo (la puja).

        `ganado` es el valor esperado de las reservas (ver `valor_reserva`) menos el gasto. Usar la
        esperanza, y no las reservas sorteadas, quita ruido a las comparaciones sin cambiar su media.
        """
        cfg, rng = self.cfg, self.rng
        gasto, atendidas, reservas, visitas, ganado = {}, {}, 0, 0, 0.0
        salen = {"interesados": 0, "comparando": 0}  # atendidas que no vuelven a la misma cola
        libres = {"interesados": self.n1, "comparando": self.n2}
        tope_cola = {k: int(cfg["colas"][k]["alcance_max"] * n) for k, n in libres.items()}
        for j, c in cfg["servicio"].items():
            n, x, euros = libres[c["cola"]], 0, tope[j]
            for a, m in list(zip(c["alcance"], cfg["tramos_coste"]))[: tramos[j]]:
                k = min(int(a * n), int(euros / (c["coste"] * m) + 1e-9), tope_cola[c["cola"]])
                x += k
                tope_cola[c["cola"]] -= k
                euros -= k * c["coste"] * m
            p = c["compra"] * factor_compra(self.indice[self.t], cfg["demanda"])
            reserva, sigue, vuelve, _ = rng.multinomial(x, [p, c["sigue"], c["vuelve"], 1 - p - c["sigue"] - c["vuelve"]])
            reservas += reserva
            visitas += sigue
            salen[c["cola"]] += x - vuelve
            gasto[j], atendidas[j] = tope[j] - euros, x
            ganado += valor_reserva(cfg, j) * p * x
        nuevos = 0
        for j, c in cfg["captacion"].items():
            y, euros = 0, tope[j]
            for a, m in list(zip(c["alcance"], cfg["tramos_coste"]))[: tramos[j]]:
                k = min(a, int(euros / (c["coste"] * m) + 1e-9))
                y += k
                euros -= k * c["coste"] * m
            gasto[j], atendidas[j] = tope[j] - euros, y
            aflora = rng.binomial(self.g[j], 1 / c["retardo"])
            # Con más demanda en la calle, el mismo anuncio interesa a más gente
            interesados = rng.poisson(y * c["interesa"] * self.factor(self.t))
            self.g[j] += interesados - aflora
            nuevos += aflora
        q = cfg["colas"]
        llegan = rng.poisson(self.llegadas_medias[self.t + 1]) if self.t + 1 < cfg["dias"] else 0
        antes = (self.n1, self.n2)
        self.n1 = rng.binomial(self.n1 - salen["interesados"], 1 - q["interesados"]["abandono"]) + llegan + nuevos
        self.n2 = rng.binomial(self.n2 - salen["comparando"], 1 - q["comparando"]["abandono"]) + visitas
        self.t += 1
        return {"gasto": gasto, "atendidas": atendidas, "reservas": reservas, "ganado": ganado - sum(gasto.values()), "n1": antes[0], "n2": antes[1], "salen1": salen["interesados"], "nuevos": nuevos, "llegan": llegan}

    def factor(self, t: int) -> float:
        return factor_captacion(self.indice[t], self.cfg["demanda"])


def factor_captacion(indice, d: dict):
    """Eficacia de la captación según la demanda: 0,4 en valle y 1 en un pico normal."""
    return 0.4 + 0.6 * np.clip((np.asarray(indice) - 1) / d["amplitud"], 0, 1.5)


def factor_compra(indice, d: dict):
    """Cuánto sube la tasa de compra con el empuje: 1 en valle y 1 + compra_pico en un pico normal."""
    return 1 + d["compra_pico"] * np.clip((np.asarray(indice) - 1) / d["amplitud"], 0, 1.5)
