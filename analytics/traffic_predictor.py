"""
YatraIQ — Predictive Road Traffic Analytics Module
Uses Pandas and Scikit-learn to train a weekday/time-slot regression model
over historical corridor observations stored in PostgreSQL or JSON exports.

Important: Predictions are explicitly tagged as 'predicted' with sample counts
and confidence scores derived from residual variance.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import List

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import KFold, cross_val_score


@dataclass
class TrafficPredictionResult:
    route_id: str
    target_day_of_week: int
    target_time_minutes: int
    predicted_duration_min: int
    baseline_duration_min: int
    predicted_delay_min: int
    confidence_pct: int
    sample_count: int
    model_version: str = "sklearn-rf-v1"


def _time_slot_to_minutes(slot: str) -> int:
    hh, mm = slot.split(":")[:2]
    return int(hh) * 60 + int(mm)


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create cyclical time-of-day and weekday/weekend features so Mon != Sun."""
    minutes = df["time_slot"].apply(_time_slot_to_minutes)
    out = pd.DataFrame({
        "dow": df["day_of_week"].astype(int),
        "is_weekend": df["day_of_week"].isin([0, 6]).astype(int),
        "sin_time": np.sin(2 * np.pi * minutes / 1440.0),
        "cos_time": np.cos(2 * np.pi * minutes / 1440.0),
        "minutes": minutes,
    })
    return out


def predict_departure_duration(
    observations: List[dict],
    route_id: str,
    target_day_of_week: int,
    target_time_slot: str,
) -> TrafficPredictionResult:
    df = pd.DataFrame([o for o in observations if o["route_id"] == route_id])
    if df.empty or len(df) < 12:
        raise ValueError(f"Insufficient observations for route {route_id}: {len(df)} found")

    X = build_features(df)
    y = df["duration_min"].astype(float).values

    model = RandomForestRegressor(
        n_estimators=120,
        max_depth=6,
        min_samples_leaf=2,
        random_state=42,
    )
    model.fit(X, y)

    # Estimate out-of-sample stability via CV MAE
    cv = KFold(n_splits=min(5, len(df)), shuffle=True, random_state=42)
    neg_mae = cross_val_score(model, X, y, cv=cv, scoring="neg_mean_absolute_error")
    mae = float(-neg_mae.mean())

    target_min = _time_slot_to_minutes(target_time_slot)
    target_weekend = int(target_day_of_week in (0, 6))
    X_target = pd.DataFrame([{
        "dow": target_day_of_week,
        "is_weekend": target_weekend,
        "sin_time": np.sin(2 * np.pi * target_min / 1440.0),
        "cos_time": np.cos(2 * np.pi * target_min / 1440.0),
        "minutes": target_min,
    }])

    predicted = float(model.predict(X_target)[0])
    baseline = float(df["duration_min"].quantile(0.15))
    rel_error = mae / max(predicted, 1.0)
    confidence = int(np.clip(round((1.0 - rel_error * 2.1) * 100), 42, 95))

    return TrafficPredictionResult(
        route_id=route_id,
        target_day_of_week=target_day_of_week,
        target_time_minutes=target_min,
        predicted_duration_min=int(round(predicted)),
        baseline_duration_min=int(round(baseline)),
        predicted_delay_min=max(0, int(round(predicted - baseline))),
        confidence_pct=confidence,
        sample_count=len(df),
    )


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print("Usage: python traffic_predictor.py <observations.json> <route_id> <dow 0-6> <HH:MM>")
        sys.exit(1)
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    res = predict_departure_duration(data, sys.argv[2], int(sys.argv[3]), sys.argv[4])
    print(json.dumps(asdict(res), indent=2))
