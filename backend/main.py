"""
CivicLine FastAPI Backend
Serves verified analytics from dataverse_r2_oct2026.csv, live dataset querying,
and the Smart Triage & SLA Prediction Interactive Demo.
"""

from __future__ import annotations

import json
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from analytics_engine import CivicLineEngine, DEMO_TICKETS_PATH

engine: Optional[CivicLineEngine] = None

RECOMMENDATIONS = [
    {
        "id": "REC-01",
        "priority": "P0 — Immediate",
        "title": "NYPD & HPD Quality-of-Closure Verification",
        "linked_insight": "81.3% of NYPD closures find 'No Violation / No Action Needed' (1.34h median); 31.0% of closed HPD tickets fail due to 'Unable to Gain Access'.",
        "action": "Replace passive closure with 2-way resident SMS check-in windows for HPD inspections and require timestamped patrol geo-evidence / live re-ping before NYPD closes noise/parking tickets.",
        "impact": "Recovers up to ~21,500 wasted HPD inspection trips/month and cuts repeat NYPD noise/parking re-filing.",
    },
    {
        "id": "REC-02",
        "priority": "P0 — Immediate",
        "title": "Automated Geo-Temporal Burst Deduplication",
        "linked_insight": "2,377 burst buckets (>=5 reports in 1h in the same CB & complaint type), peaking at 254 Bronx CB-12 Water Maintenance reports in 3 hours on Oct 26.",
        "action": "Cluster incoming tickets within 500m + 60-minute windows into a single Parent Incident with live 'Affected Neighbors' counter and broadcast status updates.",
        "impact": "Eliminates ~6,000+ duplicate HPD/DEP tickets/month and stops zero-hour auto-close confusion.",
    },
    {
        "id": "REC-03",
        "priority": "P1 — High",
        "title": "Unified Taxonomy & Single-Agency Routing Layer",
        "linked_insight": "132 overlapping Location Types ('Street', 'Sidewalk', 'Street/Sidewalk') and 4+ split Complaint Types (Elevator, Plumbing, Graffiti, 8 Noise variants across 3 agencies).",
        "action": "Normalize CivicLine intake into a canonical 35-category taxonomy at submission time and auto-route ambiguous issues (e.g., Elevator -> DOB vs HPD) using building/location rules.",
        "impact": "Eliminates cross-agency ping-pong and fixes DOB (100% Unknown) & DOT (55.8% Unknown) channel blind spots.",
    },
    {
        "id": "REC-04",
        "priority": "P1 — High",
        "title": "Expand Mobile Intake Beyond Heat/Hot Water & Target Outer Boroughs",
        "linked_insight": "100% of HPD Mobile intake (4,677 rows) is Heat/Hot Water; Staten Island Mobile adoption is half of Queens/Brooklyn (10.6% vs 20.5%).",
        "action": "Unlock Plumbing, Unsanitary Condition, Electric, and DPR/TLC forms in the Mobile App, and launch localized mobile prompts in Staten Island and Bronx CBs (02/06 Bronx: >83h median).",
        "impact": "Balances channel equity and removes Simpson's Paradox bottlenecks across non-NYPD agencies.",
    },
    {
        "id": "REC-05",
        "priority": "P2 — Structural",
        "title": "SLA Escalation & Transparency for Backlog Agencies",
        "linked_insight": "EDC has 0.0% closure (526 helicopter noise tickets stuck In Progress), TLC closes 20.4% (FHV/Taxi complaints stalled), and DPR closes 51.5% (208.8h median).",
        "action": "Enforce milestone progress states ('Scheduled', 'Awaiting Field Crew', 'Referred to FAA/TLC Hearing') and 14-day automatic resident SLA updates.",
        "impact": "Turns silent black-hole queues into transparent workflows and boosts resident trust.",
    },
]


def _load_tickets() -> list[dict[str, Any]]:
    if DEMO_TICKETS_PATH.exists():
        try:
            return json.loads(DEMO_TICKETS_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    seed = [
        {
            "id": "CL-2026-90412",
            "created_at": "2026-12-09T14:15:00Z",
            "complaint_type": "Heat/Hot Water",
            "descriptor": "Entire Building",
            "borough": "Bronx",
            "community_board": "05 Bronx",
            "channel": "Mobile",
            "status": "In Progress",
            "routed_agency": "HPD",
            "routed_agency_name": "Department of Housing Preservation and Development",
            "predicted_closure_prob_pct": 89.7,
            "sla_tier": "Standard (4–48h)",
            "eta_median_hours": 36.1,
            "flags": [
                {
                    "severity": "warning",
                    "code": "ACCESS_DENIED_RISK",
                    "title": "Inspection Access & Duplicate Risk",
                    "detail": "31.0% of closed HPD tickets fail due to 'Unable to Gain Access'. Pre-scheduled SMS window recommended.",
                }
            ],
        },
        {
            "id": "CL-2026-90413",
            "created_at": "2026-12-09T14:28:00Z",
            "complaint_type": "Noise - Residential",
            "descriptor": "Loud Music/Party",
            "borough": "Brooklyn",
            "community_board": "01 Brooklyn",
            "channel": "Online",
            "status": "Assigned",
            "routed_agency": "NYPD",
            "routed_agency_name": "New York City Police Department",
            "predicted_closure_prob_pct": 100.0,
            "sla_tier": "Rapid (<4h)",
            "eta_median_hours": 1.2,
            "flags": [
                {
                    "severity": "info",
                    "code": "PHANTOM_CLOSURE_RISK",
                    "title": "High Speed / Low Substantive Enforcement Risk",
                    "detail": "81.3% of NYPD tickets close with 'No Violation / No Action Needed'. Audio clip attachment advised.",
                }
            ],
        },
    ]
    DEMO_TICKETS_PATH.write_text(json.dumps(seed, indent=2), encoding="utf-8")
    return seed


def _save_tickets(tickets: list[dict[str, Any]]) -> None:
    DEMO_TICKETS_PATH.write_text(json.dumps(tickets, indent=2), encoding="utf-8")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global engine
    engine = CivicLineEngine()
    _load_tickets()
    yield


app = FastAPI(
    title="CivicLine Analytics & Smart Triage API",
    version="2.0.0",
    lifespan=lifespan,
)

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*").strip()
allowed_origins = (
    ["*"]
    if allowed_origins_env == "*"
    else [o.strip().rstrip("/") for o in allowed_origins_env.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TriageRequest(BaseModel):
    complaint_type: str = Field(..., examples=["Heat/Hot Water"])
    borough: str = Field(..., examples=["Bronx"])
    channel: str = Field(..., examples=["Mobile"])
    descriptor: Optional[str] = None
    community_board: Optional[str] = None
    is_duplicate_cluster: bool = False
    save_to_queue: bool = True


class StatusPatch(BaseModel):
    status: str = Field(..., pattern="^(Open|Assigned|In Progress|Closed)$")


def _get_engine() -> CivicLineEngine:
    if engine is None:
        raise HTTPException(status_code=503, detail="Analytics engine still loading")
    return engine


@app.get("/api/health")
def health():
    eng = _get_engine()
    return {
        "status": "ok",
        "rows_loaded": eng.summary["overview"]["raw_requests"],
        "weighted_total": eng.summary["overview"]["weighted_requests"],
    }


@app.get("/api/overview")
def get_overview():
    eng = _get_engine()
    return {
        "overview": eng.summary["overview"],
        "data_quality": eng.summary["data_quality"],
    }


@app.get("/api/insights")
def get_insights():
    eng = _get_engine()
    return {
        "nypd_outcomes": eng.summary["nypd_outcomes"],
        "hpd_outcomes": eng.summary["hpd_outcomes"],
        "within_agency_channels": eng.summary["within_agency_channels"],
        "hpd_hhw_channels": eng.summary["hpd_hhw_channels"],
        "noise_family": eng.summary["noise_family"],
        "burst_events": eng.summary["burst_events"],
        "data_quality": eng.summary["data_quality"],
    }


@app.get("/api/agencies")
def get_agencies():
    return {"agencies": _get_engine().summary["agencies"]}


@app.get("/api/boroughs")
def get_boroughs():
    eng = _get_engine()
    return {
        "boroughs": eng.summary["boroughs"],
        "community_boards": eng.summary["community_boards"],
    }


@app.get("/api/channels")
def get_channels():
    eng = _get_engine()
    return {
        "channels": eng.summary["channels"],
        "within_agency_channels": eng.summary["within_agency_channels"],
        "hpd_hhw_channels": eng.summary["hpd_hhw_channels"],
    }


@app.get("/api/complaints")
def get_complaints():
    eng = _get_engine()
    return {
        "complaints": eng.summary["complaints"],
        "noise_family": eng.summary["noise_family"],
    }


@app.get("/api/timeseries")
def get_timeseries():
    eng = _get_engine()
    return {
        "daily": eng.summary["daily_series"],
        "hourly": eng.summary["hourly_series"],
        "dow": eng.summary["dow_series"],
    }


@app.get("/api/map-points")
def get_map_points():
    return {"points": _get_engine().summary["map_points"]}


@app.get("/api/recommendations")
def get_recommendations():
    return {"recommendations": RECOMMENDATIONS}


@app.get("/api/explorer")
def explore_dataset(
    borough: Optional[str] = Query(None),
    agency: Optional[str] = Query(None),
    channel: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    complaint_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(15, ge=5, le=50),
):
    return _get_engine().query_explorer(
        borough=borough,
        agency=agency,
        channel=channel,
        status=status,
        complaint_type=complaint_type,
        search=search,
        page=page,
        limit=limit,
    )


@app.get("/api/triage/options")
def triage_options():
    eng = _get_engine()
    top_complaints = [c["complaint_type"] for c in eng.summary["complaints"][:25]]
    for extra in ["Elevator", "Noise - Helicopter", "For Hire Vehicle Complaint", "Graffiti", "Plumbing", "Highway Condition"]:
        if extra not in top_complaints:
            top_complaints.append(extra)
    ct_meta = {
        ct: eng.triage_lookup["by_complaint"][ct]["descriptors"]
        for ct in top_complaints
        if ct in eng.triage_lookup["by_complaint"]
    }
    return {
        "complaints": top_complaints,
        "descriptors_by_complaint": ct_meta,
        "boroughs": ["Brooklyn", "Queens", "Manhattan", "Bronx", "Staten Island"],
        "channels": ["Online", "Mobile", "Phone", "Unknown"],
        "community_boards": [cb["community_board"] for cb in eng.summary["community_boards"][:40]],
    }


@app.post("/api/demo/triage")
def run_triage(req: TriageRequest):
    eng = _get_engine()
    prediction = eng.predict_triage(
        complaint_type=req.complaint_type,
        borough=req.borough,
        channel=req.channel,
        descriptor=req.descriptor,
        community_board=req.community_board,
        is_duplicate_cluster=req.is_duplicate_cluster,
    )

    ticket = None
    if req.save_to_queue:
        tickets = _load_tickets()
        ticket = {
            "id": f"CL-2026-{str(uuid.uuid4())[:5].upper()}",
            "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "complaint_type": prediction["complaint_type"],
            "descriptor": prediction["descriptor"],
            "borough": prediction["borough"],
            "community_board": prediction["community_board"],
            "channel": prediction["channel"],
            "status": "Open",
            "routed_agency": prediction["routed_agency"],
            "routed_agency_name": prediction["routed_agency_name"],
            "predicted_closure_prob_pct": prediction["predicted_closure_prob_pct"],
            "sla_tier": prediction["sla_tier"],
            "eta_median_hours": prediction["eta_median_hours"],
            "flags": prediction["flags"],
        }
        tickets.insert(0, ticket)
        _save_tickets(tickets[:50])

    return {"prediction": prediction, "ticket": ticket}


@app.get("/api/demo/tickets")
def list_demo_tickets():
    return {"tickets": _load_tickets()}


@app.patch("/api/demo/tickets/{ticket_id}")
def update_demo_ticket(ticket_id: str, body: StatusPatch):
    tickets = _load_tickets()
    for t in tickets:
        if t["id"] == ticket_id:
            t["status"] = body.status
            _save_tickets(tickets)
            return {"ticket": t}
    raise HTTPException(status_code=404, detail="Ticket not found")


@app.delete("/api/demo/tickets/{ticket_id}")
def delete_demo_ticket(ticket_id: str):
    tickets = _load_tickets()
    new_tickets = [t for t in tickets if t["id"] != ticket_id]
    if len(new_tickets) == len(tickets):
        raise HTTPException(status_code=404, detail="Ticket not found")
    _save_tickets(new_tickets)
    return {"deleted": ticket_id}


# Mount built React frontend if present (local all-in-one mode); otherwise expose root info for Render
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
else:
    @app.get("/")
    def root():
        return {"service": "CivicLine Analytics API", "docs": "/docs", "health": "/api/health"}
