"""
YatraIQ — Railway 7-Day Reliability Scoring Pipeline
Computes On-Time Performance (OTP), cancellation penalty, average/max delay,
and a transparent 0-100 reliability index from running history rows.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import List

import pandas as pd


def compute_train_reliability(history: List[dict], on_time_threshold_min: int = 15) -> dict:
    df = pd.DataFrame(history)
    if df.empty:
        return {"error": "No running history provided"}

    total_runs = len(df)
    cancellations = int(df["cancellation_status"].sum())
    diversions = int(df["diversion_status"].sum())
    operating = df[~df["cancellation_status"]]

    avg_delay = float(operating["delay_min"].mean()) if not operating.empty else 0.0
    max_delay = int(operating["delay_min"].max()) if not operating.empty else 0
    on_time_runs = int((operating["delay_min"] <= on_time_threshold_min).sum()) if not operating.empty else 0
    otp_pct = round((on_time_runs / total_runs) * 100, 1)

    delay_penalty = min(45.0, avg_delay * 0.65)
    cancel_penalty = min(40.0, (cancellations / total_runs) * 100 * 0.8)
    divert_penalty = min(15.0, (diversions / total_runs) * 100 * 0.35)
    reliability_score = max(0, min(100, round(100 - delay_penalty - cancel_penalty - divert_penalty)))

    tier = (
        "Reliable" if reliability_score >= 80
        else "Moderate" if reliability_score >= 60
        else "Volatile"
    )

    return {
        "total_runs": total_runs,
        "cancellations": cancellations,
        "diversions": diversions,
        "avg_delay_min": round(avg_delay, 1),
        "max_delay_min": max_delay,
        "otp_pct": otp_pct,
        "reliability_score": reliability_score,
        "tier": tier,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python train_reliability.py <running_history.json>")
        sys.exit(1)
    rows = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print(json.dumps(compute_train_reliability(rows), indent=2))
