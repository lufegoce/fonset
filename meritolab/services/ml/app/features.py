"""Contrato de features entre el job nocturno (SQL) y el modelo.

El orden es parte del contrato del modelo serializado: cambiarlo exige
reentrenar y subir MODEL_VERSION.
"""
from __future__ import annotations

import numpy as np

FEATURE_ORDER: list[str] = [
    "accuracy_global",          # aciertos / respondidas (histórico)
    "accuracy_last_14d",
    "accuracy__funcionales",    # por competencia (0 si no ha practicado)
    "accuracy__comportamentales",
    "accuracy__integridad",
    "coverage_pct",             # % del temario practicado
    "questions_answered",       # log-normalizado en el pipeline de entrenamiento
    "avg_time_per_question_ms",
    "streak_days",
    "real_mode_attempts",
    "score_trend_slope",        # pendiente de regresión sobre últimos 10 intentos
    "days_to_exam",
]


def vectorize(features: dict[str, float]) -> np.ndarray:
    return np.array([float(features.get(name, 0.0)) for name in FEATURE_ORDER])
