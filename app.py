from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from freight_agent import analyze_disruption, provider_mode

load_dotenv()
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}})

# Fictional records for a repeatable hackathon demo. Replace with a repository/database layer later.
SHIPMENTS: dict[str, dict[str, Any]] = {
    "FP-2048": {
        "id": "FP-2048", "customer": "Aster MedSupply", "origin": "Pune", "destination": "Hyderabad",
        "cargo": "Temperature-sensitive medicine", "quantity": "500 cartons", "truck_id": "MH12AB4521",
        "driver": "Rohan Patil", "status": "In transit", "due_at": "18:00", "priority": "Critical",
        "cargo_class": "temperature-controlled", "declared_value_inr": 1850000, "sla_penalty_inr": 35000,
        "eta": "17:40", "progress": 68,
    },
    "FP-2051": {
        "id": "FP-2051", "customer": "Nexora Electronics", "origin": "Bengaluru", "destination": "Chennai",
        "cargo": "Consumer electronics", "quantity": "220 boxes", "truck_id": "KA03EF1122",
        "driver": "Sanjay Rao", "status": "In transit", "due_at": "21:00", "priority": "High",
        "cargo_class": "general", "declared_value_inr": 920000, "sla_penalty_inr": 18000,
        "eta": "20:20", "progress": 46,
    },
    "FP-2054": {
        "id": "FP-2054", "customer": "HarvestLink Foods", "origin": "Nagpur", "destination": "Indore",
        "cargo": "Packaged food ingredients", "quantity": "14 tonnes", "truck_id": "MH40GH8821",
        "driver": "Amit Deshmukh", "status": "Loading complete", "due_at": "19:30", "priority": "Medium",
        "cargo_class": "general", "declared_value_inr": 610000, "sla_penalty_inr": 9000,
        "eta": "19:10", "progress": 12,
    },
}

FLEET: dict[str, dict[str, Any]] = {
    "MH12AB4521": {"id": "MH12AB4521", "type": "Reefer truck", "location": "Solapur", "status": "On route", "capacity_tonnes": 12, "cargo_classes": ["general", "temperature-controlled"], "driver": "Rohan Patil"},
    "MH14RT9980": {"id": "MH14RT9980", "type": "Reefer truck", "location": "Solapur bypass", "status": "Available", "capacity_tonnes": 16, "cargo_classes": ["general", "temperature-controlled"], "driver": "Neeraj Jadhav", "distance_km": 28, "ready_in_minutes": 35},
    "TS09PK4422": {"id": "TS09PK4422", "type": "Box truck", "location": "Hyderabad", "status": "Available", "capacity_tonnes": 10, "cargo_classes": ["general"], "driver": "Imran Khan", "distance_km": 305, "ready_in_minutes": 25},
    "MH31CD7788": {"id": "MH31CD7788", "type": "Flatbed truck", "location": "Nagpur", "status": "Unavailable", "capacity_tonnes": 18, "cargo_classes": ["general"], "driver": "Vikram Kale", "distance_km": 520, "ready_in_minutes": 0},
}

INCIDENTS: dict[str, dict[str, Any]] = {}
AUDIT: list[dict[str, Any]] = []


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def audit(action: str, message: str, incident_id: str | None = None, actor: str = "FreightPulse AI") -> None:
    AUDIT.insert(0, {"id": str(uuid.uuid4())[:8], "timestamp": now_iso(), "action": action, "message": message, "incident_id": incident_id, "actor": actor})


def safe_incident_view(incident: dict[str, Any]) -> dict[str, Any]:
    return incident


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "SKYFOX FreightPulse API", "ai_provider": provider_mode()})


@app.get("/api/overview")
def overview():
    open_incidents = sum(1 for item in INCIDENTS.values() if item["status"] == "Awaiting approval")
    return jsonify({
        "metrics": [
            {"label": "Active shipments", "value": str(len(SHIPMENTS)), "delta": "Across 3 demo lanes", "tone": "blue"},
            {"label": "On-time projection", "value": "96.4%", "delta": "Demo baseline", "tone": "green"},
            {"label": "At-risk shipments", "value": str(max(1, open_incidents)), "delta": "Needs attention", "tone": "amber"},
            {"label": "Potential SLA exposure", "value": "₹35,000", "delta": "FP-2048 scenario", "tone": "violet"},
        ],
        "ai_provider": provider_mode(),
    })


@app.get("/api/shipments")
def shipments():
    return jsonify({"shipments": list(SHIPMENTS.values())})


@app.get("/api/fleet")
def fleet():
    return jsonify({"vehicles": list(FLEET.values())})


@app.get("/api/incidents")
def incidents():
    return jsonify({"incidents": sorted(INCIDENTS.values(), key=lambda x: x["created_at"], reverse=True)})


@app.post("/api/incidents/analyze")
def create_incident():
    body = request.get_json(silent=True) or {}
    report = str(body.get("report", "")).strip()
    if len(report) < 12:
        return jsonify({"error": "Please provide a little more detail about the disruption."}), 400

    ai_result = analyze_disruption(report, shipments=list(SHIPMENTS.values()), fleet=list(FLEET.values()))
    shipment_id = ai_result.get("shipment_id")
    shipment = SHIPMENTS.get(shipment_id) if shipment_id else None
    if not shipment:
        # Resolve a shipment reference in the report if the model did not identify one.
        for sid in SHIPMENTS:
            if sid.lower() in report.lower():
                shipment_id, shipment = sid, SHIPMENTS[sid]
                break
    if not shipment:
        return jsonify({"error": "I could not match this report to a shipment. Include a shipment ID such as FP-2048.", "ai_result": ai_result}), 422

    incident_id = f"INC-{str(uuid.uuid4())[:6].upper()}"
    delay_hours = max(0.5, float(ai_result.get("estimated_delay_hours") or 5))
    recommended_vehicle = next((v for v in FLEET.values() if v["id"] == ai_result.get("recommended_vehicle_id")), None)
    if recommended_vehicle and shipment["cargo_class"] not in recommended_vehicle["cargo_classes"]:
        recommended_vehicle = None
    if recommended_vehicle and recommended_vehicle["status"] != "Available":
        recommended_vehicle = None

    if recommended_vehicle:
        plan = {
            "title": "Controlled vehicle reassignment",
            "summary": f"Dispatch {recommended_vehicle['id']} from {recommended_vehicle['location']} to take over {shipment['id']} near the incident point.",
            "steps": [
                f"Contact driver {recommended_vehicle['driver']} and confirm readiness ({recommended_vehicle.get('ready_in_minutes', 30)} min).",
                f"Arrange a secure cargo transfer from {shipment['truck_id']} to {recommended_vehicle['id']}.",
                "Verify temperature and seal readings before departure.",
                "Send revised ETA and a disruption notice to the customer.",
            ],
            "vehicle_id": recommended_vehicle["id"],
            "estimated_recovery_hours": 1.2,
            "sla_penalty_avoided_inr": shipment["sla_penalty_inr"],
            "requires_human_approval": True,
        }
    else:
        plan = {
            "title": "Escalate and protect the shipment",
            "summary": "No verified compatible standby vehicle is available in the demo fleet. Escalate to a dispatcher before making commitments.",
            "steps": ["Contact the assigned driver for a verified fault report.", "Check external carrier capacity.", "Notify the customer of a provisional delay only after dispatcher review."],
            "vehicle_id": None,
            "estimated_recovery_hours": None,
            "sla_penalty_avoided_inr": 0,
            "requires_human_approval": True,
        }

    incident = {
        "id": incident_id,
        "created_at": now_iso(),
        "report": report,
        "event_type": ai_result.get("event_type", "Shipment disruption"),
        "location": ai_result.get("location", "Location to confirm"),
        "severity": ai_result.get("severity", "High"),
        "estimated_delay_hours": delay_hours,
        "shipment_id": shipment_id,
        "shipment_snapshot": shipment.copy(),
        "root_cause_hypothesis": ai_result.get("root_cause_hypothesis", "Requires driver confirmation"),
        "explanation": ai_result.get("reasoning_summary", "The plan uses shipment priority, cargo constraints and fleet availability."),
        "plan": plan,
        "status": "Awaiting approval",
        "ai_provider": ai_result.get("provider", provider_mode()),
        "confidence": ai_result.get("confidence", 0.72),
    }
    INCIDENTS[incident_id] = incident
    audit("ANALYSIS_COMPLETE", f"Analysed {shipment_id}; prepared a recovery proposal for dispatcher review.", incident_id)
    return jsonify({"incident": safe_incident_view(incident)}), 201


@app.post("/api/incidents/<incident_id>/approve")
def approve_incident(incident_id: str):
    incident = INCIDENTS.get(incident_id)
    if not incident:
        return jsonify({"error": "Incident not found."}), 404
    if incident["status"] != "Awaiting approval":
        return jsonify({"error": "This incident is no longer awaiting approval."}), 409

    plan = incident["plan"]
    vehicle_id = plan.get("vehicle_id")
    if not vehicle_id:
        return jsonify({"error": "No compatible vehicle is available. Escalate this incident instead."}), 409
    vehicle = FLEET.get(vehicle_id)
    if not vehicle or vehicle["status"] != "Available":
        return jsonify({"error": "The recommended vehicle is no longer available. Re-analyse before approval."}), 409

    shipment = SHIPMENTS[incident["shipment_id"]]
    vehicle["status"] = "Assigned to recovery"
    shipment["status"] = "Recovery in progress"
    shipment["truck_id"] = vehicle_id
    shipment["eta"] = "Revised ETA pending dispatcher confirmation"
    incident["status"] = "Approved — simulated execution"
    incident["approved_at"] = now_iso()
    incident["approved_by"] = "Demo dispatcher"
    audit("PLAN_APPROVED", f"Dispatcher approved {vehicle_id} for {shipment['id']}. Demo records updated; no real-world dispatch occurred.", incident_id, "Demo dispatcher")
    audit("CUSTOMER_UPDATE_DRAFTED", f"Prepared a customer update for {shipment['customer']} (not sent externally).", incident_id)
    return jsonify({"incident": incident, "shipment": shipment, "message": "Recovery workflow executed in demo mode. No real vehicle or customer system was contacted."})


@app.post("/api/incidents/<incident_id>/reject")
def reject_incident(incident_id: str):
    incident = INCIDENTS.get(incident_id)
    if not incident:
        return jsonify({"error": "Incident not found."}), 404
    if incident["status"] != "Awaiting approval":
        return jsonify({"error": "This incident is no longer awaiting approval."}), 409
    incident["status"] = "Rejected by dispatcher"
    audit("PLAN_REJECTED", "Dispatcher rejected the proposed recovery plan.", incident_id, "Demo dispatcher")
    return jsonify({"incident": incident})


@app.get("/api/audit")
def audit_log():
    return jsonify({"events": AUDIT[:50]})


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=True)
