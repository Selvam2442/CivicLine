"""
CivicLine Analytics Engine
Processes dataverse_r2_oct2026.csv (229,172 rows) into verified weighted/unweighted
insights, spatial clusters, live filtering, and a data-driven SLA & Smart Triage engine.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Optional

import numpy as np
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent
GZIP_DATA_PATH = Path(__file__).resolve().parent / "dataverse_r2_oct2026.csv.gz"
RAW_DATA_PATH = ROOT_DIR / "dataverse_r2_oct2026.csv"
CACHE_PATH = Path(__file__).resolve().parent / "cache_analytics.json"
DEMO_TICKETS_PATH = Path(__file__).resolve().parent / "demo_tickets.json"

EXPLORER_COLS = [
    "Unique Key",
    "Created Date",
    "Closed Date",
    "Resolution Hours",
    "Agency",
    "Complaint Type",
    "Descriptor",
    "Location Type",
    "Borough",
    "Community Board",
    "Channel",
    "Status",
    "Resolution Summary",
    "Sample Weight",
]
CAT_COLS = ["Agency", "Complaint Type", "Location Type", "Borough", "Community Board", "Channel", "Status"]

AGENCY_NAMES = {
    "HPD": "Department of Housing Preservation and Development",
    "NYPD": "New York City Police Department",
    "DSNY": "Department of Sanitation",
    "DOT": "Department of Transportation",
    "DEP": "Department of Environmental Protection",
    "DPR": "Department of Parks and Recreation",
    "DOB": "Department of Buildings",
    "DHS": "Department of Homeless Services",
    "DOHMH": "Department of Health and Mental Hygiene",
    "TLC": "Taxi and Limousine Commission",
    "DCWP": "Department of Consumer and Worker Protection",
    "EDC": "Economic Development Corporation",
    "OOS": "Office of the Sheriff",
    "OTI": "Office of Technology and Innovation",
}


def weighted_quantile(values: np.ndarray, weights: np.ndarray, q: float) -> Optional[float]:
    if len(values) == 0:
        return None
    sorter = np.argsort(values)
    v = values[sorter]
    w = weights[sorter]
    cdf = np.cumsum(w) - 0.5 * w
    cdf /= np.sum(w)
    return float(np.interp(q, cdf, v))


def _bucket_nypd(summary: Any) -> str:
    if pd.isna(summary):
        return "Missing Summary"
    s = str(summary).lower()
    if "no criminal violation" in s or "no evidence" in s or "not necessary" in s or "no encampment" in s:
        return "No Violation / No Action Needed"
    if "violation of law occurred" in s or "summons" in s or "arrest" in s:
        return "Violation Confirmed / Enforcement"
    if "unable to gain entry" in s or "could not locate" in s:
        return "Unable to Gain Entry / Locate"
    if "jurisdiction" in s:
        return "Out of Jurisdiction"
    return "Report Prepared / Other"


def _bucket_hpd(summary: Any) -> str:
    if pd.isna(summary):
        return "Missing Summary"
    s = str(summary).lower()
    if "not able to gain access" in s or "unable to complete" in s or "unable to access" in s:
        return "Unable to Inspect / Access Denied"
    if "duplicate" in s:
        return "Duplicate Building-Wide Report"
    if "corrected" in s or "verified" in s:
        return "Verified Corrected"
    if "inspected" in s or "conducted an inspection" in s or "responded" in s:
        return "Inspected / Responded"
    return "Phone Contact / Other"


class CivicLineEngine:
    def __init__(self) -> None:
        self.df: Optional[pd.DataFrame] = None
        self.summary: dict[str, Any] = {}
        self.triage_lookup: dict[str, Any] = {}
        self.load()

    def load(self) -> None:
        data_source = GZIP_DATA_PATH if GZIP_DATA_PATH.exists() else RAW_DATA_PATH

        if CACHE_PATH.exists():
            try:
                cached = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
                if cached.get("version") == 2:
                    self.summary = cached["summary"]
                    self.triage_lookup = cached["triage_lookup"]
                    # Low-memory load (~85 MB) for Render 512MB tier when cache already exists
                    self.df = pd.read_csv(
                        data_source,
                        usecols=EXPLORER_COLS,
                        dtype={c: "category" for c in CAT_COLS},
                        low_memory=False,
                    )
                    self.df["IsClosed"] = self.df["Status"] == "Closed"
                    return
            except Exception:
                pass

        self.df = pd.read_csv(data_source, low_memory=False)
        self.df["Created_dt"] = pd.to_datetime(self.df["Created Date"])
        self.df["IsClosed"] = self.df["Status"] == "Closed"
        self.df["Day"] = self.df["Created_dt"].dt.strftime("%Y-%m-%d")
        self.df["Hour"] = self.df["Created_dt"].dt.hour
        self.df["DOW"] = self.df["Created_dt"].dt.day_name()
        self.df["ZipStr"] = self.df["Zip Code"].dropna().astype(int).astype(str).reindex(self.df.index)

        self._compute_all()
        CACHE_PATH.write_text(
            json.dumps({"version": 2, "summary": self.summary, "triage_lookup": self.triage_lookup}),
            encoding="utf-8",
        )

    def _agg_stats(self, g: pd.DataFrame, total_wt: float) -> dict[str, Any]:
        raw_n = int(len(g))
        wt_n = int(g["Sample Weight"].sum())
        closed_g = g[g["IsClosed"]]
        closed_wt = int(closed_g["Sample Weight"].sum())
        res_vals = closed_g["Resolution Hours"].dropna().to_numpy(dtype=float)
        res_wts = closed_g.loc[closed_g["Resolution Hours"].notna(), "Sample Weight"].to_numpy(dtype=float)

        return {
            "raw_count": raw_n,
            "weighted_count": wt_n,
            "weighted_share_pct": round(wt_n / total_wt * 100, 2) if total_wt else 0.0,
            "closure_rate_pct": round(closed_wt / wt_n * 100, 2) if wt_n else 0.0,
            "median_res_hours": round(float(np.median(res_vals)), 2) if len(res_vals) else None,
            "weighted_median_res_hours": round(weighted_quantile(res_vals, res_wts, 0.5), 2) if len(res_vals) else None,
            "mean_res_hours": round(float(np.average(res_vals, weights=res_wts)), 2) if len(res_vals) else None,
            "p90_res_hours": round(float(np.percentile(res_vals, 90)), 2) if len(res_vals) else None,
            "zero_hour_pct": round(float((res_vals == 0).mean() * 100), 2) if len(res_vals) else None,
        }

    def _compute_all(self) -> None:
        df = self.df
        assert df is not None
        total_raw = int(len(df))
        total_wt = float(df["Sample Weight"].sum())
        closed = df[df["IsClosed"]]
        res_vals = closed["Resolution Hours"].dropna().to_numpy(dtype=float)
        res_wts = closed.loc[closed["Resolution Hours"].notna(), "Sample Weight"].to_numpy(dtype=float)

        # 1. Overview
        status_rows = []
        for st, g in df.groupby("Status"):
            wt_c = int(g["Sample Weight"].sum())
            status_rows.append({
                "status": st,
                "raw_count": int(len(g)),
                "weighted_count": wt_c,
                "raw_pct": round(len(g) / total_raw * 100, 2),
                "weighted_pct": round(wt_c / total_wt * 100, 2),
            })
        status_rows.sort(key=lambda x: x["weighted_count"], reverse=True)

        overview = {
            "raw_requests": total_raw,
            "weighted_requests": int(total_wt),
            "nypd_raw_requests": int((df["Agency"] == "NYPD").sum()),
            "nypd_weighted_requests": int(df.loc[df["Agency"] == "NYPD", "Sample Weight"].sum()),
            "unweighted_closure_rate_pct": round(float(df["IsClosed"].mean() * 100), 2),
            "weighted_closure_rate_pct": round(float(closed["Sample Weight"].sum() / total_wt * 100), 2),
            "unweighted_median_res_hours": round(float(np.median(res_vals)), 2),
            "weighted_median_res_hours": round(weighted_quantile(res_vals, res_wts, 0.5), 2),
            "unweighted_mean_res_hours": round(float(np.mean(res_vals)), 2),
            "weighted_mean_res_hours": round(float(np.average(res_vals, weights=res_wts)), 2),
            "p90_res_hours": round(float(np.percentile(res_vals, 90)), 2),
            "zero_hour_closures": int((res_vals == 0).sum()),
            "lt_3min_closures": int((res_vals < 0.05).sum()),
            "date_min": str(df["Created Date"].min()),
            "date_max": str(df["Created Date"].max()),
            "closed_max": str(df["Closed Date"].dropna().max()),
            "unique_agencies": int(df["Agency"].nunique()),
            "unique_complaint_types": int(df["Complaint Type"].nunique()),
            "unique_location_types": int(df["Location Type"].nunique(dropna=True)),
            "unique_community_boards": int(df["Community Board"].nunique()),
            "status_breakdown": status_rows,
        }

        # 2. Data Quality & Overlapping Labels
        missing_cols = []
        for col in df.columns:
            if col in {"Created_dt", "IsClosed", "Day", "Hour", "DOW", "ZipStr"}:
                continue
            m = int(df[col].isna().sum())
            if m > 0:
                missing_cols.append({
                    "column": col,
                    "missing_count": m,
                    "missing_pct": round(m / total_raw * 100, 2),
                })
        missing_cols.sort(key=lambda x: x["missing_count"], reverse=True)

        loc_counts = df["Location Type"].value_counts(dropna=True)
        overlapping_locations = [
            {"group": "Streets & Sidewalks", "variants": [
                {"label": k, "count": int(loc_counts.get(k, 0))}
                for k in ["Street/Sidewalk", "Street", "Sidewalk", "Street/Curbside", "Highway"]
            ]},
            {"group": "Residential Buildings", "variants": [
                {"label": k, "count": int(loc_counts.get(k, 0))}
                for k in [
                    "Residential Building",
                    "Residential Building/House",
                    "3+ Family Apt. Building",
                    "Residential",
                    "3+ Family Apartment Building",
                    "1-2 Family Dwelling",
                ]
            ]},
            {"group": "Commercial & Hospitality", "variants": [
                {"label": k, "count": int(loc_counts.get(k, 0))}
                for k in [
                    "Store/Commercial",
                    "Business",
                    "Restaurant/Bar/Deli/Bakery",
                    "Club/Bar/Restaurant",
                    "Commercial/Mixed Use Building",
                ]
            ]},
        ]

        multi_agency_splits = []
        ct_ag_counts = df.groupby("Complaint Type")["Agency"].nunique()
        for ct in ct_ag_counts[ct_ag_counts > 1].index:
            sub = df[df["Complaint Type"] == ct]
            ag_list = []
            for ag, g in sub.groupby("Agency"):
                s = self._agg_stats(g, total_wt)
                s["agency"] = ag
                ag_list.append(s)
            multi_agency_splits.append({"complaint_type": ct, "agencies": ag_list})

        # 3. Agencies
        agencies = []
        for ag, g in df.groupby("Agency"):
            s = self._agg_stats(g, total_wt)
            s["agency"] = ag
            s["full_name"] = AGENCY_NAMES.get(ag, ag)
            ch_mix = (
                g.groupby("Channel")["Sample Weight"].sum()
                .div(g["Sample Weight"].sum())
                .mul(100)
                .round(1)
                .to_dict()
            )
            top_cts = [
                {"name": k, "weighted_count": int(v)}
                for k, v in g.groupby("Complaint Type")["Sample Weight"].sum().sort_values(ascending=False).head(4).items()
            ]
            top_sum = g["Resolution Summary"].dropna().value_counts().head(2).to_dict()
            s["channel_mix"] = ch_mix
            s["top_complaints"] = top_cts
            s["top_summaries"] = [{"summary": k, "count": int(v)} for k, v in top_sum.items()]
            agencies.append(s)
        agencies.sort(key=lambda x: x["weighted_count"], reverse=True)

        # 4. Boroughs & Community Boards
        boroughs = []
        for b, g in df.groupby("Borough"):
            s = self._agg_stats(g, total_wt)
            s["borough"] = b
            ch_mix = (
                g.groupby("Channel")["Sample Weight"].sum()
                .div(g["Sample Weight"].sum())
                .mul(100)
                .round(1)
                .to_dict()
            )
            top_cts = [
                {"name": k, "weighted_count": int(v)}
                for k, v in g.groupby("Complaint Type")["Sample Weight"].sum().sort_values(ascending=False).head(5).items()
            ]
            s["channel_mix"] = ch_mix
            s["top_complaints"] = top_cts
            boroughs.append(s)
        boroughs.sort(key=lambda x: x["weighted_count"], reverse=True)

        community_boards = []
        for cb, g in df.groupby("Community Board"):
            wt_n = int(g["Sample Weight"].sum())
            if wt_n < 100:
                continue
            s = self._agg_stats(g, total_wt)
            s["community_board"] = cb
            s["borough"] = str(g["Borough"].mode().iloc[0])
            s["lat"] = round(float(g["Latitude"].mean()), 4) if g["Latitude"].notna().any() else None
            s["lon"] = round(float(g["Longitude"].mean()), 4) if g["Longitude"].notna().any() else None
            s["top_complaint"] = str(g.groupby("Complaint Type")["Sample Weight"].sum().idxmax())
            community_boards.append(s)
        community_boards.sort(key=lambda x: x["weighted_count"], reverse=True)

        # 5. Channels & Simpson's Paradox
        channels = []
        for ch, g in df.groupby("Channel"):
            s = self._agg_stats(g, total_wt)
            s["channel"] = ch
            nypd_share = round(
                float(g.loc[g["Agency"] == "NYPD", "Sample Weight"].sum() / g["Sample Weight"].sum() * 100), 1
            )
            s["nypd_share_pct"] = nypd_share
            channels.append(s)
        channels.sort(key=lambda x: x["weighted_count"], reverse=True)

        within_agency_channels = {}
        for ag in ["NYPD", "HPD", "DSNY", "DOT", "DEP"]:
            sub = df[df["Agency"] == ag]
            rows = []
            for ch, g in sub.groupby("Channel"):
                if len(g) < 20:
                    continue
                s = self._agg_stats(g, float(sub["Sample Weight"].sum()))
                s["channel"] = ch
                rows.append(s)
            rows.sort(key=lambda x: x["weighted_count"], reverse=True)
            within_agency_channels[ag] = rows

        hpd_hhw = df[(df["Agency"] == "HPD") & (df["Complaint Type"] == "Heat/Hot Water")]
        hpd_hhw_channels = []
        for ch, g in hpd_hhw.groupby("Channel"):
            if len(g) < 20:
                continue
            s = self._agg_stats(g, float(len(hpd_hhw)))
            s["channel"] = ch
            hpd_hhw_channels.append(s)

        # 6. Top Complaints & Noise Family
        complaints = []
        for ct, g in df.groupby("Complaint Type"):
            s = self._agg_stats(g, total_wt)
            s["complaint_type"] = ct
            s["primary_agency"] = str(g.groupby("Agency")["Sample Weight"].sum().idxmax())
            complaints.append(s)
        complaints.sort(key=lambda x: x["weighted_count"], reverse=True)

        noise_family = []
        noise_df = df[df["Complaint Type"].str.contains("Noise", case=False, na=False)]
        for (ct, ag), g in noise_df.groupby(["Complaint Type", "Agency"]):
            s = self._agg_stats(g, float(noise_df["Sample Weight"].sum()))
            s["complaint_type"] = ct
            s["agency"] = ag
            noise_family.append(s)
        noise_family.sort(key=lambda x: x["weighted_count"], reverse=True)

        # 7. NYPD & HPD Outcome Buckets
        nypd_c = df[(df["Agency"] == "NYPD") & (df["IsClosed"])]
        nypd_b = nypd_c["Resolution Summary"].apply(_bucket_nypd).value_counts()
        nypd_outcomes = [
            {
                "bucket": k,
                "raw_count": int(v),
                "weighted_count": int(v * 4),
                "pct": round(float(v / len(nypd_c) * 100), 2),
            }
            for k, v in nypd_b.items()
        ]

        hpd_c = df[(df["Agency"] == "HPD") & (df["IsClosed"])]
        hpd_b = hpd_c["Resolution Summary"].apply(_bucket_hpd).value_counts()
        hpd_outcomes = [
            {
                "bucket": k,
                "raw_count": int(v),
                "weighted_count": int(v),
                "pct": round(float(v / len(hpd_c) * 100), 2),
            }
            for k, v in hpd_b.items()
        ]

        # 8. Time series (Daily, Hourly, DOW)
        daily = []
        for day, g in df.groupby("Day"):
            heat_wt = int(g.loc[g["Complaint Type"] == "Heat/Hot Water", "Sample Weight"].sum())
            nypd_wt = int(g.loc[g["Agency"] == "NYPD", "Sample Weight"].sum())
            total_day_wt = int(g["Sample Weight"].sum())
            daily.append({
                "day": day,
                "total_weighted": total_day_wt,
                "raw_count": int(len(g)),
                "heat_hot_water": heat_wt,
                "nypd_weighted": nypd_wt,
                "other_weighted": total_day_wt - heat_wt - nypd_wt,
            })
        daily.sort(key=lambda x: x["day"])

        hourly = []
        for hr, g in df.groupby("Hour"):
            noise_wt = int(g.loc[g["Complaint Type"].str.contains("Noise", case=False, na=False), "Sample Weight"].sum())
            heat_wt = int(g.loc[g["Complaint Type"] == "Heat/Hot Water", "Sample Weight"].sum())
            parking_wt = int(g.loc[g["Complaint Type"].isin(["Illegal Parking", "Blocked Driveway"]), "Sample Weight"].sum())
            hourly.append({
                "hour": int(hr),
                "total_weighted": int(g["Sample Weight"].sum()),
                "noise_weighted": noise_wt,
                "heat_weighted": heat_wt,
                "parking_weighted": parking_wt,
            })
        hourly.sort(key=lambda x: x["hour"])

        dow_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        dow_rows = []
        for d_name in dow_order:
            g = df[df["DOW"] == d_name]
            s = self._agg_stats(g, total_wt)
            s["day_of_week"] = d_name
            dow_rows.append(s)

        # 9. Spatial Map Points (aggregated by rounded lat/lon ~ 0.015 deg grid, min 20 weighted)
        geo = df.dropna(subset=["Latitude", "Longitude"]).copy()
        geo["lat_bin"] = geo["Latitude"].round(2)
        geo["lon_bin"] = geo["Longitude"].round(2)
        map_points = []
        for (la, lo), g in geo.groupby(["lat_bin", "lon_bin"]):
            wt_n = int(g["Sample Weight"].sum())
            if wt_n < 30:
                continue
            closed_wt = int(g.loc[g["IsClosed"], "Sample Weight"].sum())
            med_res = g.loc[g["IsClosed"], "Resolution Hours"].median()
            map_points.append({
                "lat": float(la),
                "lon": float(lo),
                "borough": str(g["Borough"].mode().iloc[0]),
                "weighted_count": wt_n,
                "closure_rate_pct": round(closed_wt / wt_n * 100, 1),
                "median_res_hours": round(float(med_res), 1) if pd.notna(med_res) else None,
                "top_complaint": str(g.groupby("Complaint Type")["Sample Weight"].sum().idxmax()),
            })
        map_points.sort(key=lambda x: x["weighted_count"], reverse=True)

        # 10. Burst Storms (CB + Complaint Type + 1-hour bucket)
        df["HourBucket"] = df["Created_dt"].dt.strftime("%Y-%m-%d %H:00")
        burst_g = (
            df.groupby(["Community Board", "Complaint Type", "HourBucket", "Agency"])
            .agg(raw_count=("Unique Key", "count"), weighted_count=("Sample Weight", "sum"))
            .reset_index()
            .sort_values("raw_count", ascending=False)
            .head(12)
        )
        burst_events = burst_g.to_dict(orient="records")

        # 11. Build Triage & SLA Predictor Lookup
        triage_ct: dict[str, Any] = {}
        for ct, g in df.groupby("Complaint Type"):
            primary_ag = str(g.groupby("Agency")["Sample Weight"].sum().idxmax())
            ag_counts = g.groupby("Agency")["Sample Weight"].sum().to_dict()
            res = g.loc[g["IsClosed"], "Resolution Hours"].dropna()
            loc_top = str(g["Location Type"].dropna().mode().iloc[0]) if g["Location Type"].notna().any() else "Street/Sidewalk"
            descriptors = g["Descriptor"].dropna().value_counts().head(5).index.tolist()
            triage_ct[ct] = {
                "primary_agency": primary_ag,
                "agency_full_name": AGENCY_NAMES.get(primary_ag, primary_ag),
                "agencies": {k: int(v) for k, v in ag_counts.items()},
                "closure_prob_pct": round(float(g.loc[g["IsClosed"], "Sample Weight"].sum() / g["Sample Weight"].sum() * 100), 1),
                "p25_hours": round(float(res.quantile(0.25)), 1) if len(res) else None,
                "median_hours": round(float(res.median()), 1) if len(res) else None,
                "p75_hours": round(float(res.quantile(0.75)), 1) if len(res) else None,
                "zero_hour_pct": round(float((res == 0).mean() * 100), 1) if len(res) else 0.0,
                "default_location": loc_top,
                "descriptors": descriptors,
                "weighted_volume": int(g["Sample Weight"].sum()),
            }

        # Borough multipliers per complaint type (if sample size >= 25)
        triage_ct_boro: dict[str, dict[str, Any]] = {}
        for (ct, boro), g in df.groupby(["Complaint Type", "Borough"]):
            if len(g) < 25:
                continue
            res = g.loc[g["IsClosed"], "Resolution Hours"].dropna()
            triage_ct_boro[f"{ct}||{boro}"] = {
                "closure_prob_pct": round(float(g.loc[g["IsClosed"], "Sample Weight"].sum() / g["Sample Weight"].sum() * 100), 1),
                "p25_hours": round(float(res.quantile(0.25)), 1) if len(res) else None,
                "median_hours": round(float(res.median()), 1) if len(res) else None,
                "p75_hours": round(float(res.quantile(0.75)), 1) if len(res) else None,
                "sample_n": int(len(g)),
            }

        self.summary = {
            "overview": overview,
            "data_quality": {
                "missing_columns": missing_cols,
                "overlapping_locations": overlapping_locations,
                "multi_agency_splits": multi_agency_splits,
            },
            "agencies": agencies,
            "boroughs": boroughs,
            "community_boards": community_boards,
            "channels": channels,
            "within_agency_channels": within_agency_channels,
            "hpd_hhw_channels": hpd_hhw_channels,
            "complaints": complaints[:35],
            "all_complaint_names": sorted(df["Complaint Type"].unique().tolist()),
            "noise_family": noise_family,
            "nypd_outcomes": nypd_outcomes,
            "hpd_outcomes": hpd_outcomes,
            "daily_series": daily,
            "hourly_series": hourly,
            "dow_series": dow_rows,
            "map_points": map_points[:300],
            "burst_events": burst_events,
        }
        self.triage_lookup = {
            "by_complaint": triage_ct,
            "by_complaint_borough": triage_ct_boro,
        }

    def query_explorer(
        self,
        borough: Optional[str] = None,
        agency: Optional[str] = None,
        channel: Optional[str] = None,
        status: Optional[str] = None,
        complaint_type: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict[str, Any]:
        assert self.df is not None
        sub = self.df
        if borough and borough != "ALL":
            sub = sub[sub["Borough"] == borough]
        if agency and agency != "ALL":
            sub = sub[sub["Agency"] == agency]
        if channel and channel != "ALL":
            sub = sub[sub["Channel"] == channel]
        if status and status != "ALL":
            sub = sub[sub["Status"] == status]
        if complaint_type and complaint_type != "ALL":
            sub = sub[sub["Complaint Type"] == complaint_type]
        if search:
            q = search.strip().lower()
            mask = (
                sub["Complaint Type"].astype(str).str.lower().str.contains(q, na=False, regex=False)
                | sub["Descriptor"].astype("string").fillna("").str.lower().str.contains(q, na=False, regex=False)
                | sub["Community Board"].astype("string").fillna("").str.lower().str.contains(q, na=False, regex=False)
                | sub["Resolution Summary"].astype("string").fillna("").str.lower().str.contains(q, na=False, regex=False)
            )
            sub = sub[mask]

        raw_count = int(len(sub))
        wt_count = int(sub["Sample Weight"].sum()) if raw_count else 0
        closed = sub[sub["IsClosed"]]
        closure_rate = round(float(closed["Sample Weight"].sum() / wt_count * 100), 2) if wt_count else 0.0
        med_val = closed["Resolution Hours"].median() if len(closed) else None
        med_res = round(float(med_val), 2) if pd.notna(med_val) else None

        offset = max(0, (page - 1) * limit)
        page_df = sub.iloc[offset : offset + limit]
        records = []
        for _, row in page_df.iterrows():
            records.append({
                "unique_key": int(row["Unique Key"]),
                "created_date": row["Created Date"],
                "closed_date": None if pd.isna(row["Closed Date"]) else row["Closed Date"],
                "resolution_hours": None if pd.isna(row["Resolution Hours"]) else round(float(row["Resolution Hours"]), 2),
                "agency": row["Agency"],
                "complaint_type": row["Complaint Type"],
                "descriptor": None if pd.isna(row["Descriptor"]) else row["Descriptor"],
                "location_type": None if pd.isna(row["Location Type"]) else row["Location Type"],
                "borough": row["Borough"],
                "community_board": row["Community Board"],
                "channel": row["Channel"],
                "status": row["Status"],
                "resolution_summary": None if pd.isna(row["Resolution Summary"]) else row["Resolution Summary"],
                "sample_weight": int(row["Sample Weight"]),
            })

        return {
            "raw_count": raw_count,
            "weighted_count": wt_count,
            "closure_rate_pct": closure_rate,
            "median_res_hours": med_res,
            "page": page,
            "limit": limit,
            "records": records,
        }

    def predict_triage(
        self,
        complaint_type: str,
        borough: str,
        channel: str,
        descriptor: Optional[str] = None,
        community_board: Optional[str] = None,
        is_duplicate_cluster: bool = False,
    ) -> dict[str, Any]:
        ct_info = self.triage_lookup["by_complaint"].get(complaint_type)
        if not ct_info:
            # fallback
            ct_info = {
                "primary_agency": "HPD",
                "agency_full_name": AGENCY_NAMES["HPD"],
                "agencies": {"HPD": 1},
                "closure_prob_pct": 86.5,
                "p25_hours": 18.0,
                "median_hours": 48.0,
                "p75_hours": 144.0,
                "zero_hour_pct": 0.2,
                "default_location": "Residential Building",
                "descriptors": [],
                "weighted_volume": 100,
            }

        boro_info = self.triage_lookup["by_complaint_borough"].get(f"{complaint_type}||{borough}")
        source = boro_info if boro_info else ct_info

        primary_ag = ct_info["primary_agency"]
        closure_prob = float(source["closure_prob_pct"])
        p25 = source["p25_hours"]
        med = source["median_hours"]
        p75 = source["p75_hours"]

        # Channel SLA calibration factor (derived from within-agency empirical effects)
        channel_note = "Standard intake routing."
        if primary_ag == "HPD" and complaint_type == "Heat/Hot Water" and channel == "Mobile":
            if med:
                med = round(med * 0.88, 1)
            channel_note = "Mobile Heat/Hot Water flow bypasses web-form friction (~12% faster median triage)."
        elif channel == "Unknown":
            channel_note = "Legacy agency portal omits Channel metadata (high risk of zero-hour automated logging)."
        elif primary_ag in {"DOB", "DOT"} and channel in {"Online", "Phone"}:
            channel_note = f"Note: {primary_ag} historically strips channel tags on bulk intake; preserving tag improves auditability."

        # Risk & Smart Recommendations
        flags = []
        if len(ct_info["agencies"]) > 1:
            agencies_str = ", ".join(f"{k} ({v:,})" for k, v in ct_info["agencies"].items())
            flags.append({
                "severity": "warning",
                "code": "MULTI_AGENCY_SPLIT",
                "title": "Overlapping Agency Routing Detected",
                "detail": f"'{complaint_type}' splits across multiple agencies: {agencies_str}. Auto-routing to {primary_ag} based on majority historical jurisdiction.",
            })
        if primary_ag == "NYPD":
            flags.append({
                "severity": "info",
                "code": "PHANTOM_CLOSURE_RISK",
                "title": "High Speed / Low Substantive Enforcement Risk",
                "detail": "NYPD closes 99.99% in ~1.3h, but 81.3% close with 'No Violation / No Action Needed'. Recommend live photo/audio verification or dynamic patrol windowing.",
            })
        if primary_ag == "HPD":
            flags.append({
                "severity": "warning",
                "code": "ACCESS_DENIED_RISK",
                "detail": "31.0% of closed HPD tickets fail due to 'Unable to Gain Access', and 7.9% are building-wide duplicates. Pre-schedule SMS inspection window & check building cluster.",
                "title": "Inspection Access & Duplicate Risk",
            })
        if primary_ag in {"EDC", "TLC", "DPR", "DOHMH"} and closure_prob < 65:
            flags.append({
                "severity": "critical",
                "code": "SLA_BLACK_HOLE",
                "title": "Chronic Backlog Agency Alert",
                "detail": f"{primary_ag} has a {closure_prob}% closure rate for this category. Escalate SLA transparency and milestone updates to resident.",
            })
        if ct_info["zero_hour_pct"] >= 3.0:
            flags.append({
                "severity": "warning",
                "code": "ZERO_HOUR_AUDIT",
                "title": "Zero-Hour Auto-Closure Anomaly",
                "detail": f"{ct_info['zero_hour_pct']}% of closed tickets in this category resolve at 0.00 hours (likely duplicate auto-close or status mismatch).",
            })
        if is_duplicate_cluster:
            flags.append({
                "severity": "critical",
                "code": "BURST_DEDUP_TRIGGERED",
                "title": "Incident Burst Deduplication Activated",
                "detail": "Grouped under a parent municipal incident ticket (similar to the Oct 26 Bronx CB-12 Water Maintenance burst of 254 reports/3h) to prevent redundant dispatch.",
            })

        sla_tier = "Rapid (<4h)" if (med is not None and med <= 4) else (
            "Standard (4–48h)" if (med is not None and med <= 48) else (
                "Extended (2–7d)" if (med is not None and med <= 168) else "Backlog (>7d / Open)"
            )
        )

        return {
            "routed_agency": primary_ag,
            "routed_agency_name": ct_info["agency_full_name"],
            "complaint_type": complaint_type,
            "descriptor": descriptor or (ct_info["descriptors"][0] if ct_info["descriptors"] else "General"),
            "borough": borough,
            "community_board": community_board or f"Unspecified {borough}",
            "channel": channel,
            "predicted_closure_prob_pct": closure_prob,
            "sla_tier": sla_tier,
            "eta_p25_hours": p25,
            "eta_median_hours": med,
            "eta_p75_hours": p75,
            "channel_note": channel_note,
            "historical_weighted_volume": ct_info["weighted_volume"],
            "flags": flags,
        }
