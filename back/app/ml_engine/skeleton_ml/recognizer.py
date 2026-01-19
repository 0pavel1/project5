from __future__ import annotations

import numpy as np
from dataclasses import dataclass
from typing import Dict, Any, Optional

from sklearn.ensemble import RandomForestClassifier
from joblib import dump, load

from .features import extract_features

@dataclass
class Prediction:
    label: int
    proba: float
    proba_by_class: Optional[np.ndarray] = None

class SkeletonActionRecognizer:
    """
    2D version.
    Input frames: [T,P,25,2] or [T,25,2]
    """

    def __init__(self, num_classes: int = 60, rf_params: Optional[Dict[str, Any]] = None):
        self.num_classes = num_classes
        params = dict(
            n_estimators=600,
            max_depth=None,
            min_samples_split=2,
            min_samples_leaf=1,
            n_jobs=-1,
            random_state=42,
            class_weight="balanced_subsample",
        )
        if rf_params:
            params.update(rf_params)
        self.clf = RandomForestClassifier(**params)

    def fit(self, X: np.ndarray, y: np.ndarray) -> "SkeletonActionRecognizer":
        self.clf.fit(X, y)
        return self

    def predict_from_features(self, X: np.ndarray) -> np.ndarray:
        return self.clf.predict(X)

    def predict_proba_from_features(self, X: np.ndarray) -> np.ndarray:
        return self.clf.predict_proba(X)

    def predict(self, frames: np.ndarray) -> int:
        feats = extract_features(frames)[None, :]
        return int(self.clf.predict(feats)[0])

    def predict_with_proba(self, frames: np.ndarray) -> Prediction:
        feats = extract_features(frames)[None, :]
        proba = self.clf.predict_proba(feats)[0]
        label = int(np.argmax(proba))
        return Prediction(label=label, proba=float(proba[label]), proba_by_class=proba)

    def save(self, path: str) -> None:
        dump({"num_classes": self.num_classes, "model": self.clf}, path)

    @staticmethod
    def load(path: str) -> "SkeletonActionRecognizer":
        payload = load(path)
        obj = SkeletonActionRecognizer(num_classes=int(payload["num_classes"]))
        obj.clf = payload["model"]
        return obj
