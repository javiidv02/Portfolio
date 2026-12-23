"""Programa lineal que reparte el presupuesto por campaña y día sobre el modelo fluido de las colas."""
import numpy as np
from scipy import sparse
from scipy.optimize import linprog

from mercado import campanas, factor_captacion, factor_compra, valor_reserva


def planificar(cfg: dict, t0: int, llegadas: np.ndarray, indice: np.ndarray, n1: float, n2: float, g: dict, presupuesto: float,
               ayer: dict | None, bloque: int, activas=None) -> dict:
    """Maximiza valor de las reservas - gasto desde el día t0 hasta el final.
    Los valor_* son las variables duales: lo que añade al beneficio un euro o una persona más al día siguiente.

    llegadas[h], indice[h]: previsión para el día t0+h. `bloque`=1 fija un tope por día; 7, uno por semana natural del plan.
    `ayer`: gasto de ayer por campaña, para limitar la subida diaria (None: sin límite).
    """
    H = len(llegadas)
    serv, capt = campanas(cfg)
    todas = serv + capt
    K, J = len(cfg["tramos_coste"]), len(todas)
    nx = J * K
    por_dia = nx + 2 + len(capt)           # x[j,k], N1, N2, G[captación]
    semanas = (t0 + np.arange(H)) // bloque - t0 // bloque
    nb = semanas[-1] + 1
    nv = por_dia * H + J * nb              # más los topes b[j, bloque]
    X = lambda h, j, k: por_dia * h + j * K + k
    N1 = lambda h: por_dia * h + nx
    N2 = lambda h: por_dia * h + nx + 1
    G = lambda h, i: por_dia * h + nx + 2 + i
    BB = lambda j, h: por_dia * H + j * nb + semanas[h]
    h = np.arange(H)
    coste = {j: np.array(cfg["tramos_coste"]) * (cfg["servicio"] | cfg["captacion"])[j]["coste"] for j in todas}

    obj, ub = np.zeros(nv), np.full(nv, np.inf)
    Af, Ac, Av, bu, fila = [], [], [], [], 0
    Ef, Ec, Ev, be, filae = [], [], [], [], 0

    def menor(terminos, rhs):
        """Σ coef·var <= rhs, una fila por elemento."""
        nonlocal fila
        n = len(rhs)
        for col, coef in terminos:
            Af.append(fila + np.arange(n)); Ac.append(col); Av.append(np.broadcast_to(coef, n))
        bu.append(rhs); fila += n

    def igual(terminos, rhs):
        nonlocal filae
        n = len(rhs)
        for col, coef in terminos:
            Ef.append(filae + np.arange(n)); Ec.append(col); Ev.append(np.broadcast_to(coef, n))
        be.append(rhs); filae += n

    ceros = np.zeros(H)
    N = {"interesados": N1, "comparando": N2}
    for j, nom in enumerate(todas):
        gasto = [(X(h, j, k), coste[nom][k]) for k in range(K)]
        menor(gasto + [(BB(j, h), -1.0)], ceros)
        if nom in cfg["servicio"]:
            c = cfg["servicio"][nom]
            for k in range(K):
                obj[X(h, j, k)] = coste[nom][k] - valor_reserva(cfg, nom) * c["compra"] * factor_compra(indice, cfg["demanda"])
                menor([(X(h, j, k), 1.0), (N[c["cola"]](h), -c["alcance"][k])], ceros)
        else:
            for k in range(K):
                obj[X(h, j, k)] = coste[nom][k]
                ub[X(h, j, k)] = cfg["captacion"][nom]["alcance"][k]
        if activas is not None and nom not in activas:
            for k in range(K):
                ub[X(h, j, k)] = 0
    for cola, n in N.items():
        menor([(X(h, j, k), 1.0) for j, nom in enumerate(serv) if cfg["servicio"][nom]["cola"] == cola for k in range(K)]
              + [(n(h), -cfg["colas"][cola]["alcance_max"])], ceros)
    # Presupuesto: se compromete el tope de cada bloque durante todos sus días
    cols = np.concatenate([BB(j, h) for j in range(J)])
    Af.append(np.full(cols.size, fila)); Ac.append(cols); Av.append(np.ones(cols.size)); bu.append(np.array([presupuesto])); fila_pres = fila; fila += 1
    if ayer is not None and bloque == 1:
        for j, nom in enumerate(todas):
            r, s = 1 + cfg["subida_diaria_max"], cfg["suelo_subida"]
            menor([(BB(j, h[1:]), 1.0), (BB(j, h[:-1]), -r)], np.full(H - 1, float(s)))
            ub[BB(j, h[:1])] = np.minimum(ub[BB(j, h[:1])], r * ayer[nom] + s)
    # Dinámica de las colas
    q1, q2 = 1 - cfg["colas"]["interesados"]["abandono"], 1 - cfg["colas"]["comparando"]["abandono"]
    a, b = h[:-1], h[1:]
    sirve = lambda cola: [(j, nom) for j, nom in enumerate(serv) if cfg["servicio"][nom]["cola"] == cola]
    igual([(N1(b), 1.0), (N1(a), -q1)] + [(X(a, j, k), q1 * (1 - cfg["servicio"][nom]["vuelve"])) for j, nom in sirve("interesados") for k in range(K)]
          + [(G(a, i), -1 / cfg["captacion"][nom]["retardo"]) for i, nom in enumerate(capt)], llegadas[1:])
    igual([(N2(b), 1.0), (N2(a), -q2)] + [(X(a, j, k), q2 * (1 - cfg["servicio"][nom]["vuelve"])) for j, nom in sirve("comparando") for k in range(K)]
          + [(X(a, j, k), -cfg["servicio"][nom]["sigue"]) for j, nom in sirve("interesados") for k in range(K)], ceros[1:])
    f = factor_captacion(indice, cfg["demanda"])
    for i, nom in enumerate(capt):
        c = cfg["captacion"][nom]
        igual([(G(b, i), 1.0), (G(a, i), -(1 - 1 / c["retardo"]))] + [(X(a, len(serv) + i, k), -c["interesa"] * f[:-1]) for k in range(K)], ceros[1:])
    cero = np.array([0])
    for var, val in [(N1(cero), n1), (N2(cero), n2)] + [(G(cero, i), g[nom]) for i, nom in enumerate(capt)]:
        igual([(var, 1.0)], np.array([float(val)]))

    A = sparse.csr_matrix((np.concatenate(Av), (np.concatenate(Af), np.concatenate(Ac))), shape=(fila, nv))
    E = sparse.csr_matrix((np.concatenate(Ev), (np.concatenate(Ef), np.concatenate(Ec))), shape=(filae, nv))
    lim = np.column_stack([np.zeros(nv), ub])
    # A veces la simplificación previa de HiGHS deja el problema sin resolver; entonces se repite sin ella
    for metodo, previa in (("highs", True), ("highs-ds", False), ("highs-ipm", False)):
        r = linprog(obj, A_ub=A, b_ub=np.concatenate(bu), A_eq=E, b_eq=np.concatenate(be), bounds=lim, method=metodo, options={"presolve": previa})
        if r.status != 4:
            break
    if r.status != 0:
        raise RuntimeError(r.message)
    x = r.x
    # Si una campaña de captación no se usa, su precio sombra no es único y el algoritmo puede devolver cualquiera de los válidos.
    # Se calcula hacia atrás: cada día, una parte 1/retardo de los captados se convierte en interesados.
    v1 = -r.eqlin.marginals[: H - 1]
    captado = {nom: np.zeros(H - 1) for nom in capt}
    for nom, v in captado.items():
        sale = 1 / cfg["captacion"][nom]["retardo"]
        for i in range(H - 3, -1, -1):
            v[i] = sale * v1[i + 1] + (1 - sale) * v[i + 1]
    return {"tope": {nom: x[BB(j, h)] for j, nom in enumerate(todas)},
            "tramos": {nom: sum((x[X(h, j, k)] > 1e-6).astype(int) for k in range(K)) for j, nom in enumerate(todas)},
            "gasto": {nom: sum(coste[nom][k] * x[X(h, j, k)] for k in range(K)) for j, nom in enumerate(todas)},
            "n1": x[N1(h)], "n2": x[N2(h)], "beneficio": -r.fun, "valor_euro": -r.ineqlin.marginals[fila_pres],
            "valor_interesado": v1, "valor_comparando": -r.eqlin.marginals[H - 1: 2 * (H - 1)], "valor_captado": captado}


def por_euro(cfg: dict, p: dict, indice: np.ndarray, h: int) -> dict:
    """Lo que devuelve cada euro en cada tramo de cada campaña el día h del plan. Merece dinero si llega a 1 + valor_euro."""
    valor, sal = {"interesados": p["valor_interesado"][h], "comparando": p["valor_comparando"][h]}, {}
    for n, c in cfg["servicio"].items():
        sale_de_la_cola = (1 - c["vuelve"]) * (1 - cfg["colas"][c["cola"]]["abandono"]) * valor[c["cola"]]
        persona = valor_reserva(cfg, n) * c["compra"] * factor_compra(indice[h], cfg["demanda"]) + c["sigue"] * valor["comparando"] - sale_de_la_cola
        sal[n] = [float(persona / (c["coste"] * m)) for m in cfg["tramos_coste"]]
    for n, c in cfg["captacion"].items():
        persona = c["interesa"] * factor_captacion(indice[h], cfg["demanda"]) * p["valor_captado"][n][h]
        sal[n] = [float(persona / (c["coste"] * m)) for m in cfg["tramos_coste"]]
    return sal
