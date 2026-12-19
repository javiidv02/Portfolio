"""Reproducción en Python del modelo ganador del trabajo de clasificación de tumores.

Bosque aleatorio (500 árboles, max_features = 5, como mtry = 5 en R) sobre el conjunto
Breast Cancer Wisconsin (Diagnostic), evaluado con validación cruzada estratificada de
10 particiones. Genera src/data/cancer-rf.json, que usa la web para dibujar la matriz de
confusión, la curva ROC y la importancia de variables.
"""
import json
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.metrics import (confusion_matrix, roc_auc_score, roc_curve, accuracy_score,
                             precision_score, recall_score, f1_score)

d = load_breast_cancer()
X = d.data
y = (d.target == 0).astype(int)  # 1 = maligno (clase positiva)

rf = RandomForestClassifier(n_estimators=500, max_features=5, random_state=2, n_jobs=-1)
cv = StratifiedKFold(n_splits=10, shuffle=True, random_state=2)
p = cross_val_predict(rf, X, y, cv=cv, method="predict_proba")[:, 1]
pred = (p >= 0.5).astype(int)

tn, fp, fn, tp = confusion_matrix(y, pred).ravel()
res = dict(tn=tn, fp=fp, fn=fn, tp=tp, accuracy=accuracy_score(y, pred),
           sensibilidad=recall_score(y, pred), especificidad=tn / (tn + fp),
           precision=precision_score(y, pred), f1=f1_score(y, pred), auc=roc_auc_score(y, p))

fpr, tpr, _ = roc_curve(y, p)
idx = np.unique(np.linspace(0, len(fpr) - 1, 40).astype(int))
roc = [[round(float(fpr[i]), 4), round(float(tpr[i]), 4)] for i in idx]

rf.fit(X, y)
imp = sorted(zip(d.feature_names, rf.feature_importances_), key=lambda t: -t[1])[:8]

with open("src/data/cancer-rf.json", "w") as f:
    json.dump({"res": {k: float(v) for k, v in res.items()}, "roc": roc,
               "imp": [(str(n), float(v)) for n, v in imp]}, f, indent=1)
print(res)
