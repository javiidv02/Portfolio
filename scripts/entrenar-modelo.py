#!/usr/bin/env python3
"""Entrena el filtro multiclase del formulario de contacto y exporta api/contacto-modelo.js.

Clases: legit, spam, publicidad, inapropiado y sin_sentido (mensajes incompletos
o sin sentido). El corpus combina:
  - mensajes sintéticos deterministas (scripts/generar_sinteticos.py, ES + EN),
  - corpus reales opcionales en --raw (SMS EN/ES, SpamAssassin y Tanaos ES).

Metodología:
  1. Limpieza y deduplicación exacta (se descartan textos con etiquetas en conflicto).
  2. Validación cruzada estratificada (5 folds) de varios candidatos TF-IDF +
     regresión logística; se guarda la matriz de confusión out-of-fold de cada uno.
  3. La decisión final se toma con la matriz de confusión: se minimiza una
     penalización operativa en la que un falso positivo en legit (rechazar o
     avisar un mensaje legítimo) pesa más que dejar pasar spam/publicidad.
  4. Se reentrena el candidato elegido con todos los datos y se exporta un modelo
     compacto (términos + idf + pesos cuantizados) ejecutable en Node sin dependencias.

Uso:
  python scripts/entrenar-modelo.py --raw "%TEMP%\\opencode\\portfolio-check\\ml\\raw"
  python scripts/entrenar-modelo.py                 # solo sintéticos si no hay --raw
"""

import argparse
import collections
import csv
import email
import json
import os
import random
import re
import sys
import tarfile
import time
import unicodedata
from email import policy
from html.parser import HTMLParser

import numpy as np
from scipy.special import softmax
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_recall_fscore_support
from sklearn.model_selection import StratifiedKFold

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from generar_sinteticos import CLASES, SEMILLA_POR_DEFECTO, generar_todos  # noqa: E402

DESTINO_MODELO = os.path.join(RAIZ, "api", "contacto-modelo.js")
DESTINO_METRICAS = os.path.join(RAIZ, "datos", "evaluacion-modelo.json")

SEMILLA = 42
FOLDS = 5
ESCALA_PESOS = 10000

# Penalización operativa (sobre la matriz de confusión y las decisiones reales):
# rechazar un legítimo es lo más grave; avisarlo es molesto pero se entrega;
# dejar pasar spam/publicidad/inapropiado sin aviso es un falso negativo.
PESO_LEGIT_RECHAZADO = 10.0
PESO_LEGIT_AVISADO = 1.5
PESO_NONLEGIT_ENVIADO = 1.0
PESO_NONLEGIT_AVISADO = 0.25

# Tanaos es un corpus sintético ruidoso: se limita su peso y se filtra su clase 0
# (ham) para retirar anuncios, noticias promocionales y avisos que no son legítimos.
TANAOS_SPAM_MAX = 1500
TANAOS_HAM_MAX = 1000
TANAOS_HAM_EXCLUIR = [
    "gratis", "descuento", "oferta", "compra", "gana", "premio", "haz clic", "sigue nuestra",
    "suscr", "promoción", "promocion", "rebaja", "$", "€", "gratuito", "cupón", "cupon",
    "casino", "apuesta", "hack", "virus", "estafa", "phishing", "contraseña", "seguridad",
    "alerta", "curso", "concurso", "sorteo", "regalo", "bono", "invierte", "inversión",
    "inversion", "cripto", "dinero", "euros", "http", "www.", ".com", ".org", ".net",
    "anuncio", "publicidad", "banco", "tarjeta", "paquete", "newsletter", "reclama",
    "urgente", "atención", "atencion", "factura", "crédito", "credito", "hipoteca",
    "seguro", "viaje", "hotel", "vuelo", "vende", "rebajas", "lotería", "loteria",
]

# Candidatos que se comparan por validación cruzada. `topk` guarda solo las
# características con mayor peso absoluto (selección hecha dentro de cada fold
# y reentrenando después la regresión logística con ese subconjunto).
CANDIDATOS = {
    "char_bal_full": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "balanced", "topk": None},
    "char_none_full": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "none", "topk": None},
    "char_semi_full": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "semi", "topk": None},
    "char_semi_top8000": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "semi", "topk": 8000},
    "char_semi_top12000": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "semi", "topk": 12000},
    "char_semi_top16000": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "semi", "topk": 16000},
    "char_semi_top20000": {"feat": "word_char", "min_df": 3, "C": 4.0, "cw": "semi", "topk": 20000},
}

RE_URL = re.compile(r"https?://\S+|www\.\S+")
RE_TOKEN = re.compile(r"[a-z0-9]{2,}")


# ── Vectorización (debe coincidir con api/contacto.js) ───────────────────────

def normalizar(texto):
    t = unicodedata.normalize("NFD", str(texto).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return RE_URL.sub(" url ", t)


def tokens(texto):
    return RE_TOKEN.findall(normalizar(texto))


def features_word(texto):
    ts = tokens(texto)
    fs = ["w:" + t for t in ts]
    fs.extend("b:" + ts[i] + "_" + ts[i + 1] for i in range(len(ts) - 1))
    return fs


def features_word_char(texto):
    ts = tokens(texto)
    fs = ["w:" + t for t in ts]
    fs.extend("b:" + ts[i] + "_" + ts[i + 1] for i in range(len(ts) - 1))
    for t in ts:
        p = "<" + t + ">"
        for n in (3, 4, 5):
            fs.extend("c:" + p[i:i + n] for i in range(len(p) - n + 1))
    return fs


def extraer_features(texto, feat):
    return features_word(texto) if feat == "word" else features_word_char(texto)


# ── Carga de corpus reales ───────────────────────────────────────────────────

class _TextoHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.partes = []
        self.saltar = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.saltar += 1
        elif tag in ("br", "p", "div", "tr", "li", "h1", "h2", "h3", "h4"):
            self.partes.append(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.saltar:
            self.saltar -= 1
        elif tag in ("p", "div", "tr", "li", "h1", "h2", "h3", "h4"):
            self.partes.append(" ")

    def handle_data(self, data):
        if not self.saltar:
            self.partes.append(data)


def html_a_texto(html):
    parser = _TextoHTML()
    try:
        parser.feed(html)
    except Exception:
        return ""
    return "".join(parser.partes)


def limpiar(texto):
    texto = str(texto or "").replace("\r\n", "\n").replace("\r", "\n")
    texto = re.sub(r"[ \t\u00a0]+", " ", texto)
    texto = re.sub(r"\n\s*\n+", "\n", texto)
    return texto.strip()


def _contenido_parte(part):
    try:
        return part.get_content()
    except Exception:
        payload = part.get_payload(decode=True) or b""
        return payload.decode("latin-1", "replace")


def extraer_correo(raw_bytes):
    """Asunto + cuerpo de texto plano (o HTML convertido a texto) de un correo."""
    try:
        msg = email.message_from_bytes(raw_bytes, policy=policy.default)
    except Exception:
        return ""
    partes = []
    try:
        asunto = msg.get("Subject")
        if asunto:
            partes.append(str(asunto))
    except Exception:
        pass
    try:
        if msg.is_multipart():
            for part in msg.walk():
                if part.is_multipart():
                    continue
                ctype = part.get_content_type()
                if ctype == "text/plain":
                    partes.append(_contenido_parte(part))
                elif ctype == "text/html":
                    html_partes = [html_a_texto(_contenido_parte(part))]
                    if not any(p.strip() for p in partes[1:] if isinstance(p, str)):
                        partes.extend(html_partes)
        elif msg.get_content_type() == "text/html":
            partes.append(html_a_texto(_contenido_parte(msg)))
        else:
            partes.append(_contenido_parte(msg))
    except Exception:
        pass
    return limpiar("\n".join(str(p) for p in partes if p))


def cargar_spamassassin(raw_dir, nombre_tar, etiqueta):
    filas = []
    ruta = os.path.join(raw_dir, nombre_tar)
    if not os.path.exists(ruta):
        return filas
    with tarfile.open(ruta, "r:bz2") as tf:
        for miembro in tf.getmembers():
            if not miembro.isfile():
                continue
            f = tf.extractfile(miembro)
            if f is None:
                continue
            texto = extraer_correo(f.read())
            if len(texto) >= 15:
                filas.append({"text": texto[:3000], "label": etiqueta, "source": nombre_tar.replace(".tar.bz2", "")})
    return filas


def cargar_reales(raw_dir):
    filas = []
    if not raw_dir or not os.path.isdir(raw_dir):
        return filas
    ruta_sms = os.path.join(raw_dir, "sms.tsv")
    if os.path.exists(ruta_sms):
        with open(ruta_sms, encoding="utf-8", errors="replace") as f:
            lector = csv.reader(f, delimiter="\t")
            next(lector, None)
            for partes in lector:
                if len(partes) >= 2:
                    lab = partes[0].strip().lower()
                    if lab in ("ham", "spam") and partes[1].strip():
                        filas.append({"text": partes[1].strip(), "label": "legit" if lab == "ham" else "spam", "source": "sms_en"})
    for fn in ("spam_ham_es_train.csv", "spam_ham_es_test.csv"):
        ruta = os.path.join(raw_dir, fn)
        if not os.path.exists(ruta):
            continue
        with open(ruta, encoding="utf-8", errors="replace", newline="") as f:
            for row in csv.DictReader(f):
                claves = {k.strip().lower(): (v or "") for k, v in row.items() if k}
                lab = claves.get("tipo", "").strip().lower()
                txt = claves.get("mensaje", "").strip()
                if lab in ("ham", "spam") and txt:
                    filas.append({"text": txt, "label": "legit" if lab == "ham" else "spam", "source": "sms_es"})
    for fn, lab in (("easy_ham.tar.bz2", "legit"), ("easy_ham_2.tar.bz2", "legit"), ("spam.tar.bz2", "spam"), ("spam_2.tar.bz2", "spam")):
        filas.extend(cargar_spamassassin(raw_dir, fn, lab))
    ruta_tanaos = os.path.join(raw_dir, "tanaos_es.csv")
    if os.path.exists(ruta_tanaos):
        spam_tanaos, ham_tanaos = [], []
        with open(ruta_tanaos, encoding="utf-8", errors="replace", newline="") as f:
            for row in csv.DictReader(f):
                txt = (row.get("text") or "").strip()
                lab = (row.get("labels") or "").strip()
                if not txt:
                    continue
                if lab == "1":
                    spam_tanaos.append({"text": txt, "label": "spam", "source": "tanaos_spam"})
                elif lab == "0" and len(txt) >= 12 and "!" not in txt:
                    bajo = txt.lower()
                    if not any(k in bajo for k in TANAOS_HAM_EXCLUIR):
                        ham_tanaos.append({"text": txt, "label": "legit", "source": "tanaos_ham"})
        rng = random.Random(11)
        filas.extend(rng.sample(spam_tanaos, min(TANAOS_SPAM_MAX, len(spam_tanaos))))
        filas.extend(rng.sample(ham_tanaos, min(TANAOS_HAM_MAX, len(ham_tanaos))))
    return filas


def cargar_dataset(raw_dir, usar_tanaos=True):
    filas = [{"text": r["text"], "label": r["label"], "source": "sintetico"} for r in generar_todos(SEMILLA_POR_DEFECTO)]
    if raw_dir and os.path.isdir(raw_dir):
        reales = cargar_reales(raw_dir)
        if not usar_tanaos:
            reales = [r for r in reales if not r["source"].startswith("tanaos")]
        filas.extend(reales)
    por_clave = {}
    for r in filas:
        txt = re.sub(r"\s+", " ", str(r["text"])).strip()
        if len(txt) < 3:
            continue
        por_clave.setdefault(txt.lower(), []).append((txt, r["label"], r["source"]))
    salida, conflictos = [], 0
    for items in por_clave.values():
        if len({x[1] for x in items}) > 1:
            conflictos += 1
            continue
        txt, lab, src = items[0]
        salida.append({"text": txt, "label": lab, "source": src})
    return salida, conflictos


# ── Validación cruzada y selección por matriz de confusión ───────────────────

def seleccionar_top(coef, k):
    importancia = np.abs(coef).max(axis=0)
    return np.sort(np.argsort(-importancia)[:k])


def pesos_clase(modo, y_train):
    """Pesos de clase con media ponderada 1 (no alteran la escala de C).

    balanced = N/(K*n_c) (equilibrio completo); semi = raíz cuadrada de lo
    anterior (equilibrio parcial); none = sin pesos.
    """
    if modo == "none":
        return None
    if modo == "balanced":
        alfa = 1.0
    elif modo == "semi":
        alfa = 0.5
    else:
        raise ValueError(f"modo de class_weight desconocido: {modo}")
    conteo = collections.Counter(y_train)
    n = sum(conteo.values())
    k = len(conteo)
    crudos = {c: (n / (k * conteo[c])) ** alfa for c in conteo}
    media = sum(conteo[c] * crudos[c] for c in conteo) / n
    return {c: crudos[c] / media for c in conteo}


def crear_lr(cfg, y_train):
    return LogisticRegression(
        C=cfg["C"],
        max_iter=1500,
        class_weight=pesos_clase(cfg["cw"], y_train),
        solver="lbfgs",
        random_state=SEMILLA,
    )


def alinear_proba(clf, proba):
    alineada = np.zeros((proba.shape[0], len(CLASES)))
    for j, clase in enumerate(clf.classes_):
        alineada[:, CLASES.index(clase)] = proba[:, j]
    return alineada


def resumir_candidato(nombre, y_true, proba, filas):
    idx = {c: i for i, c in enumerate(CLASES)}
    pred = [CLASES[i] for i in proba.argmax(axis=1)]
    cm = np.zeros((len(CLASES), len(CLASES)), dtype=int)
    for real, estimada in zip(y_true, pred):
        cm[idx[real], idx[estimada]] += 1
    prec, rec, f1, sup = precision_recall_fscore_support(y_true, pred, labels=CLASES, zero_division=0)
    pnl = 1.0 - proba[:, idx["legit"]]
    prob_true = np.clip(proba[np.arange(len(y_true)), [idx[y] for y in y_true]], 1e-15, 1.0)
    logloss = -float(np.mean(np.log(prob_true)))
    es_legit = np.array([y == "legit" for y in y_true])
    rechazar = pnl >= 0.9
    avisar = (pnl >= 0.6) & ~rechazar
    legit_rech = int((es_legit & rechazar).sum())
    legit_avis = int((es_legit & avisar).sum())
    coste = PESO_LEGIT_RECHAZADO * legit_rech + PESO_LEGIT_AVISADO * legit_avis
    no_legit = {}
    for clase in CLASES[1:]:
        m = np.array([y == clase for y in y_true])
        enviado = int((m & ~rechazar & ~avisar).sum())
        avisado = int((m & avisar).sum())
        coste += PESO_NONLEGIT_ENVIADO * enviado + PESO_NONLEGIT_AVISADO * avisado
        if m.any():
            no_legit[clase] = {
                "n": int(m.sum()),
                "recall_argmax": round(float((np.array(pred)[m] == clase).mean()), 4),
                "rechazar_0.9": round(float((pnl[m] >= 0.9).mean()), 4),
                "avisar_0.6_0.9": round(float(((pnl[m] >= 0.6) & (pnl[m] < 0.9)).mean()), 4),
                "enviar_limpio": round(float((pnl[m] < 0.6).mean()), 4),
            }
    por_fuente = {}
    fuentes = collections.defaultdict(list)
    for i, r in enumerate(filas):
        if r["label"] == "legit":
            fuentes[r["source"]].append(i)
    pred_arr = np.array(pred)
    for src, ids in sorted(fuentes.items()):
        ids = np.array(ids)
        por_fuente[src] = {
            "n": int(len(ids)),
            "argmax_no_legit": round(float((pred_arr[ids] != "legit").mean()), 4),
            "avisar": round(float((pnl[ids] >= 0.6).mean()), 4),
            "rechazar": round(float((pnl[ids] >= 0.9).mean()), 4),
        }
    return {
        "accuracy": round(float(accuracy_score(y_true, pred)), 4),
        "macro_f1": round(float(f1_score(y_true, pred, average="macro")), 4),
        "logloss": round(logloss, 4),
        "coste": round(float(coste), 2),
        "matriz_confusion": cm.tolist(),
        "por_clase": {
            c: {
                "precision": round(float(prec[i]), 4),
                "recall": round(float(rec[i]), 4),
                "f1": round(float(f1[i]), 4),
                "support": int(sup[i]),
            }
            for i, c in enumerate(CLASES)
        },
        "legit": {
            "n": int(es_legit.sum()),
            "argmax_no_legit": int((pred_arr[es_legit] != "legit").sum()),
            "avisar_0.6": legit_avis,
            "rechazar_0.9": legit_rech,
        },
        "por_fuente_legit": por_fuente,
        "no_legit": no_legit,
    }


def validacion_cruzada(filas, candidatos, folds):
    y = np.array([r["label"] for r in filas])
    tipos = sorted({cfg["feat"] for cfg in candidatos.values()})
    t0 = time.time()
    features = {}
    for tipo in tipos:
        features[tipo] = [extraer_features(r["text"], tipo) for r in filas]
    print(f"Features precomputadas ({', '.join(tipos)}) en {time.time() - t0:.1f}s", flush=True)
    oof = {n: np.zeros((len(filas), len(CLASES))) for n in candidatos}
    skf = StratifiedKFold(n_splits=folds, shuffle=True, random_state=SEMILLA)
    for fold, (tr, va) in enumerate(skf.split(np.zeros(len(y)), y), 1):
        tf = time.time()
        matrices = {}
        for cfg in candidatos.values():
            clave = (cfg["feat"], cfg["min_df"])
            if clave in matrices:
                continue
            vec = TfidfVectorizer(analyzer=lambda x: x, lowercase=False, token_pattern=None, min_df=cfg["min_df"], dtype=np.float32)
            Xtr = vec.fit_transform([features[cfg["feat"]][i] for i in tr])
            Xva = vec.transform([features[cfg["feat"]][i] for i in va])
            matrices[clave] = (Xtr, Xva)
        fulls = {}
        for nombre, cfg in candidatos.items():
            Xtr, Xva = matrices[(cfg["feat"], cfg["min_df"])]
            clave_full = (cfg["feat"], cfg["min_df"], cfg["C"], cfg["cw"])
            if clave_full not in fulls:
                clf = crear_lr(cfg, y[tr])
                clf.fit(Xtr, y[tr])
                fulls[clave_full] = clf
            if cfg["topk"]:
                keep = seleccionar_top(fulls[clave_full].coef_, cfg["topk"])
                clf = crear_lr(cfg, y[tr])
                clf.fit(Xtr[:, keep], y[tr])
                proba = clf.predict_proba(Xva[:, keep])
            else:
                clf = fulls[clave_full]
                proba = clf.predict_proba(Xva)
            oof[nombre][va] = alinear_proba(clf, proba)
        print(f"Fold {fold}/{folds} ({len(tr)} train, {len(va)} val) en {time.time() - tf:.1f}s", flush=True)
    resumen = {}
    for nombre, cfg in candidatos.items():
        r = resumir_candidato(nombre, list(y), oof[nombre], filas)
        r["config"] = dict(cfg)
        resumen[nombre] = r
    return resumen, oof


def imprimir_resumen(nombre, r):
    print(f"\n=== {nombre} ===")
    print(f"accuracy={r['accuracy']}  macro_f1={r['macro_f1']}  logloss={r['logloss']}  coste={r['coste']}")
    print("matriz de confusión (filas = real, columnas = predicha): " + " | ".join(CLASES))
    for clase, fila in zip(CLASES, r["matriz_confusion"]):
        print(f"  {clase:<12} " + " ".join(f"{v:6d}" for v in fila))
    print("legit: " + json.dumps(r["legit"], ensure_ascii=False))
    print("no legit: " + json.dumps(r["no_legit"], ensure_ascii=False))


# ── Entrenamiento final y exportación a JS ───────────────────────────────────

def redondear_lista(valores, decimales):
    return [round(float(v), decimales) for v in valores]


def exportar_modelo(filas, cfg, destino):
    y = np.array([r["label"] for r in filas])
    feats = [extraer_features(r["text"], cfg["feat"]) for r in filas]
    vec = TfidfVectorizer(analyzer=lambda x: x, lowercase=False, token_pattern=None, min_df=cfg["min_df"], dtype=np.float32)
    X = vec.fit_transform(feats)
    clf = crear_lr(cfg, y)
    clf.fit(X, y)
    if cfg["topk"]:
        keep = seleccionar_top(clf.coef_, cfg["topk"])
        clf = crear_lr(cfg, y)
        clf.fit(X[:, keep], y)
        terminos = vec.get_feature_names_out()[keep]
        idf = vec.idf_[keep]
    else:
        keep = np.arange(X.shape[1])
        terminos = vec.get_feature_names_out()
        idf = vec.idf_
    orden = [list(clf.classes_).index(c) for c in CLASES]
    coef = clf.coef_[orden]
    sesgos = [round(float(clf.intercept_[i]), 5) for i in orden]
    pesos_int = [[int(round(float(w) * ESCALA_PESOS)) for w in fila] for fila in coef]
    terminos_txt = " ".join(str(t) for t in terminos)
    if any(any(c.isspace() for c in str(t)) for t in terminos):
        raise ValueError("Los términos no pueden contener espacios")
    lineas = [
        "// Clasificador multiclase del formulario de contacto: legit, spam, publicidad,",
        "// inapropiado y sin_sentido (mensajes incompletos o sin sentido).",
        "// Generado por scripts/entrenar-modelo.py con validación cruzada estratificada;",
        "// TF-IDF (palabras 1-2 y, si caracteres=true, n-gramas de caracteres 3-5) +",
        "// regresión logística multinomial. Pesos cuantizados a 1/escala. Sin dependencias.",
        "export const MODELO = {",
        f"  clases: {json.dumps(CLASES)},",
        f"  caracteres: {'true' if cfg['feat'] == 'word_char' else 'false'},",
        f"  escala: {ESCALA_PESOS},",
        f"  sesgos: {json.dumps(sesgos, separators=(',', ':'))},",
        f"  terminos: {json.dumps(terminos_txt, ensure_ascii=False)},",
        f"  idf: {json.dumps(redondear_lista(idf, 4), separators=(',', ':'))},",
        "  pesos: [",
    ]
    for i, fila in enumerate(pesos_int):
        sufijo = "," if i < len(pesos_int) - 1 else ""
        lineas.append("    " + json.dumps(fila, separators=(",", ":")) + sufijo)
    lineas += ["  ],", "};", ""]
    os.makedirs(os.path.dirname(os.path.abspath(destino)), exist_ok=True)
    with open(destino, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lineas))
    tam = os.path.getsize(destino)
    return {
        "archivo": os.path.relpath(destino, RAIZ).replace("\\", "/"),
        "bytes": tam,
        "caracteristicas": int(len(terminos)),
        "caracteres": cfg["feat"] == "word_char",
        "topk": cfg["topk"],
        "clase_pesos": dict(collections.Counter(r["label"] for r in filas)),
        "escala_pesos": ESCALA_PESOS,
    }


def main():
    parser = argparse.ArgumentParser(description="Entrena y exporta el filtro multiclase de contacto.")
    parser.add_argument("--raw", default=os.environ.get("PORTFOLIO_ML_RAW", os.path.join(RAIZ, "datos", "raw")), help="carpeta con corpus reales opcionales")
    parser.add_argument("--folds", type=int, default=FOLDS)
    parser.add_argument("--sin-tanaos", action="store_true", help="no usar tanaos_es.csv")
    parser.add_argument("--candidatos", default="", help="lista separada por comas de CANDIDATOS a comparar")
    parser.add_argument("--salida-modelo", default=DESTINO_MODELO)
    parser.add_argument("--salida-metricas", default=DESTINO_METRICAS)
    args = parser.parse_args()

    t0 = time.time()
    raw_dir = args.raw if args.raw and os.path.isdir(args.raw) else None
    if raw_dir is None:
        print("Aviso: no se encontró la carpeta de corpus reales; se entrena solo con sintéticos.", flush=True)
    filas, conflictos = cargar_dataset(raw_dir, usar_tanaos=not args.sin_tanaos)
    print(f"Dataset: {len(filas)} ejemplos ({conflictos} conflictos de etiqueta descartados)", flush=True)
    print("  clases:", dict(collections.Counter(r["label"] for r in filas)), flush=True)
    print("  fuentes:", dict(collections.Counter(r["source"] for r in filas)), flush=True)

    nombres = [n.strip() for n in args.candidatos.split(",") if n.strip()] or list(CANDIDATOS)
    candidatos = {n: CANDIDATOS[n] for n in nombres}
    resumen, _ = validacion_cruzada(filas, candidatos, args.folds)
    for nombre in nombres:
        imprimir_resumen(nombre, resumen[nombre])

    # Los candidatos sin `topk` son solo referencias de techo de rendimiento:
    # el modelo que se exporta debe ser compacto (subconjunto de características).
    elegibles = [n for n in nombres if CANDIDATOS[n].get("topk")] or nombres
    elegido = min(elegibles, key=lambda n: (resumen[n]["coste"], -resumen[n]["macro_f1"], resumen[n]["logloss"]))
    print(f"\nCandidato elegido por menor coste en la matriz de confusión OOF (entre compactos): {elegido}")
    print(f"  coste={resumen[elegido]['coste']} macro_f1={resumen[elegido]['macro_f1']} "
          f"legit_rechazados={resumen[elegido]['legit']['rechazar_0.9']} "
          f"legit_avisados={resumen[elegido]['legit']['avisar_0.6']}", flush=True)

    info_modelo = exportar_modelo(filas, CANDIDATOS[elegido], args.salida_modelo)
    print(f"Modelo exportado en {args.salida_modelo}: {info_modelo['bytes']} bytes, "
          f"{info_modelo['caracteristicas']} características ({elegido})", flush=True)

    metricas = {
        "clases": CLASES,
        "dataset": {
            "total": len(filas),
            "conflictos_descartados": conflictos,
            "por_clase": dict(collections.Counter(r["label"] for r in filas)),
            "por_fuente": dict(collections.Counter(r["source"] for r in filas)),
            "raw_usado": bool(raw_dir),
        },
        "validacion_cruzada": {
            "folds": args.folds,
            "semilla": SEMILLA,
            "penalizacion": {
                "legit_rechazado": PESO_LEGIT_RECHAZADO,
                "legit_avisado": PESO_LEGIT_AVISADO,
                "no_legit_enviado": PESO_NONLEGIT_ENVIADO,
                "no_legit_avisado": PESO_NONLEGIT_AVISADO,
            },
            "criterio": "menor coste; desempate por mayor macro_f1 y menor logloss",
            "candidatos": resumen,
            "elegido": elegido,
        },
        "modelo": info_modelo,
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.salida_metricas)), exist_ok=True)
    with open(args.salida_metricas, "w", encoding="utf-8", newline="\n") as f:
        json.dump(metricas, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Métricas guardadas en {args.salida_metricas} (total {time.time() - t0:.1f}s)")


if __name__ == "__main__":
    main()
