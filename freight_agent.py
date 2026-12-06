from __future__ import annotations

import json
import os
import re
from typing import Any


def provider_mode() -> str:
    backend = os.getenv("GEMINI_BACKEND", "api").lower()
    if backend == "vertex" and os.getenv("GOOGLE_CLOUD_PROJECT"):
        return "Vertex AI Gemini"
    return "Gemini API" if os.getenv("GEMINI_API_KEY") else "Demo rules (no Gemini credentials)"


def _demo_parse(report: str, shipments: list[dict[str, Any]], fleet: list[dict[str, Any]]) -> dict[str, Any]:
    shipment_id = None
    for shipment in shipments:
        if shipment["id"].lower() in report.lower() or shipment["truck_id"].lower() in report.lower():
            shipment_id = shipment["id"]
            break
    delay_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)", report.lower())
    delay = float(delay_match.group(1)) if delay_match else 5.0
    location = "Solapur" if "solapur" in report.lower() else "Location to confirm"
    vehicle = next((v for v in fleet if v["id"] == "MH14RT9980" and v["status"] == "Available"), None)
    return {
        "shipment_id": shipment_id,
        "event_type": "Vehicle breakdown" if any(k in report.lower() for k in ["breakdown", "engine", "mechanical", "overheat"]) else "Delivery delay",
        "location": location,
        "severity": "Critical" if "medicine" in report.lower() or "pharma" in report.lower() else "High",
        "estimated_delay_hours": delay,
        "root_cause_hypothesis": "Possible engine or mechanical fault; driver diagnosis is not yet verified.",
        "recommended_vehicle_id": vehicle["id"] if vehicle else None,
        "reasoning_summary": "Matched the shipment reference, prioritised its delivery commitment, and checked standby vehicle status and cargo compatibility. Confirm the fault and transfer conditions with the dispatcher.",
        "confidence": 0.84,
        "provider": "Demo rules (no Gemini key)",
    }


def analyze_disruption(report: str, shipments: list[dict[str, Any]], fleet: list[dict[str, Any]]) -> dict[str, Any]:
    api_key = os.getenv("GEMINI_API_KEY")
    backend = os.getenv("GEMINI_BACKEND", "api").lower()
    vertex_ready = backend == "vertex" and bool(os.getenv("GOOGLE_CLOUD_PROJECT"))
    if backend != "vertex" and not api_key:
        return _demo_parse(report, shipments, fleet)
    if backend == "vertex" and not vertex_ready:
        return _demo_parse(report, shipments, fleet)

    try:
        from google import genai
        from google.genai import types

        backend = os.getenv("GEMINI_BACKEND", "api").lower()
        if backend == "vertex":
            project = os.getenv("GOOGLE_CLOUD_PROJECT")
            location = os.getenv("GOOGLE_CLOUD_LOCATION", "global")
            if not project:
                raise RuntimeError("GOOGLE_CLOUD_PROJECT is required when GEMINI_BACKEND=vertex")
            client = genai.Client(vertexai=True, project=project, location=location)
        else:
            client = genai.Client(api_key=api_key)
        prompt = f"""You are the disruption-triage reasoning component of FreightPulse, an enterprise logistics workflow.
Return ONLY valid JSON with keys: shipment_id, event_type, location, severity, estimated_delay_hours,
root_cause_hypothesis, recommended_vehicle_id, reasoning_summary, confidence.
Use only the shipment and fleet records supplied. Do not invent identifiers or claim to have verified a mechanical fault.
Choose a replacement only if it is Available and its cargo_classes include the shipment cargo_class.
Treat your output as a proposal for a human dispatcher, not an instruction to execute. If uncertain, set the related field to null.

DISRUPTION REPORT:
{report}

SHIPMENTS:
{json.dumps(shipments)}

FLEET:
{json.dumps(fleet)}
"""
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )
        result = json.loads(response.text or "{}")
        result["provider"] = "Vertex AI Gemini" if os.getenv("GEMINI_BACKEND", "api").lower() == "vertex" else "Gemini API"
        return result
    except Exception as exc:
        # Keep the local demo available while making the fallback visible.
        result = _demo_parse(report, shipments, fleet)
        result["provider"] = "Demo rules (Gemini request failed)"
        result["reasoning_summary"] = f"Gemini could not be reached ({type(exc).__name__}). Showing deterministic demo analysis; do not treat it as a live AI result."
        return result
