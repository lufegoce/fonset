import os

os.environ.setdefault("ML_SERVICE_TOKEN", "test-token")

from fastapi.testclient import TestClient

from app.main import app, weak_areas
from app.features import FEATURE_ORDER, vectorize

client = TestClient(app)


def test_healthz():
    assert client.get("/healthz").json()["ok"] is True


def test_predict_requires_token():
    res = client.post("/predict", json={"features": {}})
    assert res.status_code in (401, 403)


def test_vectorize_respects_order_and_defaults():
    vec = vectorize({"accuracy_global": 0.8})
    assert len(vec) == len(FEATURE_ORDER)
    assert vec[0] == 0.8
    assert vec[1] == 0.0


def test_weak_areas_sorted_by_gap():
    areas = weak_areas({"accuracy__funcionales": 0.4, "accuracy__integridad": 0.6})
    assert [a.competencia_slug for a in areas] == ["funcionales", "integridad"]
