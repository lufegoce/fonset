"""Entrenamiento offline del predictor de aprobación.

Datos: cohortes de usuarios que reportaron su resultado real (opt-in),
exportadas sin PII desde user_features + etiqueta aprobó/no aprobó.

Uso: python train.py dataset.parquet && sube model/pass_predictor.joblib a S3.
"""
import sys

import joblib
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

from app.features import FEATURE_ORDER


def main(dataset_path: str) -> None:
    df = pd.read_parquet(dataset_path)
    X, y = df[FEATURE_ORDER], df["passed"]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

    model = GradientBoostingClassifier(n_estimators=300, max_depth=3, learning_rate=0.05)
    model.fit(X_tr, y_tr)

    auc = roc_auc_score(y_te, model.predict_proba(X_te)[:, 1])
    print(f"AUC test: {auc:.4f}")  # KR: >= 0.80 antes de promover a producción

    joblib.dump(model, "model/pass_predictor.joblib")


if __name__ == "__main__":
    main(sys.argv[1])
