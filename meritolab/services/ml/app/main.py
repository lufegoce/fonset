"""MeritoLab ML — Servicio de predicción de probabilidad de aprobación.

FastAPI desplegado en AWS Lambda (Mangum) o Cloud Run. La API NestJS es su
único cliente (token compartido); nunca se expone a internet.

Modelo: Gradient Boosting (scikit-learn) entrenado offline con cohortes de
usuarios cuyos resultados reales de examen se conocen (opt-in de reporte de
resultado). Ver train.py. Sin PII: las features llegan ya agregadas.
"""
from __future__ import annotations

import os

import joblib
import numpy as np
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from .features import FEATURE_ORDER, vectorize

MODEL_PATH = os.environ.get("MODEL_PATH", "model/pass_predictor.joblib")
MODEL_VERSION = os.environ.get("MODEL_VERSION", "gb-v1")

app = FastAPI(title="MeritoLab ML", version="0.1.0", docs_url="/docs")
_bearer = HTTPBearer()
_model = None


def get_model():
    global _model
    if _model is None:
        _model = joblib.load(MODEL_PATH)
    return _model


def require_token(creds: HTTPAuthorizationCredentials = Depends(_bearer)) -> None:
    if creds.credentials != os.environ["ML_SERVICE_TOKEN"]:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token inválido")


class PredictRequest(BaseModel):
    features: dict[str, float] = Field(
        ..., description="Vector nombrado calculado por el job nocturno (user_features.features)"
    )


class WeakArea(BaseModel):
    competencia_slug: str
    gap: float


class PredictResponse(BaseModel):
    pass_probability: float
    confidence: float
    weak_areas: list[WeakArea]
    recommendations: list[dict]
    model_version: str


@app.get("/healthz")
def healthz() -> dict:
    return {"ok": True, "model_version": MODEL_VERSION}


@app.post("/predict", response_model=PredictResponse, dependencies=[Depends(require_token)])
def predict(req: PredictRequest) -> PredictResponse:
    model = get_model()
    x = vectorize(req.features)
    proba = float(model.predict_proba(x.reshape(1, -1))[0, 1])

    # Confianza como distancia a la frontera de decisión, acotada [0.5, 1).
    confidence = float(0.5 + abs(proba - 0.5))

    weak = weak_areas(req.features)
    return PredictResponse(
        pass_probability=round(proba, 4),
        confidence=round(confidence, 4),
        weak_areas=weak,
        recommendations=recommend(weak, req.features),
        model_version=MODEL_VERSION,
    )


def weak_areas(features: dict[str, float], threshold: float = 0.65) -> list[WeakArea]:
    """Competencias con precisión bajo el umbral, ordenadas por brecha."""
    areas = [
        WeakArea(competencia_slug=k.removeprefix("accuracy__"), gap=round(threshold - v, 4))
        for k, v in features.items()
        if k.startswith("accuracy__") and v < threshold
    ]
    return sorted(areas, key=lambda a: a.gap, reverse=True)[:3]


def recommend(weak: list[WeakArea], features: dict[str, float]) -> list[dict]:
    recs: list[dict] = []
    for area in weak:
        recs.append(
            {
                "title": f"Refuerza {area.competencia_slug.replace('-', ' ')}",
                "reason": f"Tu precisión está {area.gap:.0%} por debajo del nivel de quienes aprueban.",
                "competencia_slug": area.competencia_slug,
            }
        )
    if features.get("streak_days", 0) < 3:
        recs.append(
            {
                "title": "Practica a diario",
                "reason": "Los usuarios con racha ≥ 7 días tienen el doble de probabilidad de aprobar.",
            }
        )
    if features.get("real_mode_attempts", 0) < 2:
        recs.append(
            {
                "title": "Haz un simulacro en Modo Examen Real",
                "reason": "Entrenar con temporizador reduce la caída de rendimiento el día del examen.",
            }
        )
    return recs
