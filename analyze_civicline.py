"""
CivicLine: City Service Request Analytics (Dataverse Round 2)
Reproducible analysis script for dataverse_r2_oct2026.csv (229,172 rows, 17 columns).
Computes weighted (Sample Weight = 4 for NYPD, 1 otherwise) and unweighted statistics.
"""

from pathlib import Path
import pandas as pd
import numpy as np

DATA_PATH = Path(__file__).parent / "dataverse_r2_oct2026.csv"


def load_data(path: Path = DATA_PATH) -> pd.DataFrame:
    df = pd.read_csv(path, low_memory=False)
    df["Created Date"] = pd.to_datetime(df["Created Date"])
    df["Closed Date"] = pd.to_datetime(df["Closed Date"], errors="coerce")
    df["IsClosed"] = df["Status"] == "Closed"
    df["Day"] = df["Created Date"].dt.date.astype(str)
    df["Hour"] = df["Created Date"].dt.hour
    df["DOW"] = df["Created Date"].dt.day_name()
    return df


def weighted_summary(group: pd.DataFrame, total_wt: float) -> dict:
    raw_n = int(len(group))
    wt_n = int(group["Sample Weight"].sum())
    closed_mask = group["IsClosed"]
    closed_wt = int(group.loc[closed_mask, "Sample Weight"].sum())
    closed_df = group[closed_mask]

    res_hrs = closed_df["Resolution Hours"].dropna()
    return {
        "raw_count": raw_n,
        "weighted_count": wt_n,
        "weighted_share_pct": round(wt_n / total_wt * 100, 2) if total_wt else 0.0,
        "closure_rate_pct": round(closed_wt / wt_n * 100, 2) if wt_n else 0.0,
        "median_res_hours": round(float(res_hrs.median()), 2) if len(res_hrs) else None,
        "mean_res_hours": round(float(res_hrs.mean()), 2) if len(res_hrs) else None,
        "p90_res_hours": round(float(res_hrs.quantile(0.9)), 2) if len(res_hrs) else None,
        "zero_hour_pct": round(float((res_hrs == 0).mean() * 100), 2) if len(res_hrs) else None,
    }


def main():
    df = load_data()
    total_wt = float(df["Sample Weight"].sum())
    print(f"Loaded {len(df):,} raw rows -> {int(total_wt):,} weighted estimated requests.")
    print(f"Overall weighted closure rate: {df.loc[df['IsClosed'], 'Sample Weight'].sum() / total_wt * 100:.2f}%")
    print(f"Overall unweighted closure rate: {df['IsClosed'].mean() * 100:.2f}%")
    print("\n--- Agency Breakdown (Weighted) ---")
    agencies = {
        ag: weighted_summary(g, total_wt)
        for ag, g in df.groupby("Agency")
    }
    print(pd.DataFrame.from_dict(agencies, orient="index").sort_values("weighted_count", ascending=False))

    print("\n--- Channel Breakdown (Weighted) ---")
    channels = {
        ch: weighted_summary(g, total_wt)
        for ch, g in df.groupby("Channel")
    }
    print(pd.DataFrame.from_dict(channels, orient="index").sort_values("weighted_count", ascending=False))

    print("\n--- Borough Breakdown (Weighted) ---")
    boroughs = {
        b: weighted_summary(g, total_wt)
        for b, g in df.groupby("Borough")
    }
    print(pd.DataFrame.from_dict(boroughs, orient="index").sort_values("weighted_count", ascending=False))


if __name__ == "__main__":
    main()
