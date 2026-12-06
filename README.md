# SKYFOX FreightPulse

**Voice-first shipment disruption recovery for transport operations.**

FreightPulse turns a driver's or dispatcher's natural-language disruption report into a traceable recovery workflow: identify the affected shipment, inspect delivery commitments, compare fleet alternatives, estimate business impact, prepare a recovery plan, and wait for human approval before executing simulated operational changes.

> This repository is a hackathon MVP scaffold. It uses synthetic data and simulated execution. Do not connect it to live company systems or use employer/client data without written authorisation.

## MVP story

1. A dispatcher reports a breakdown or delay by voice or text.
2. Gemini extracts structured facts from the report.
3. FreightPulse checks shipment details, SLA/deadline, available fleet and cargo compatibility.
4. The recovery planner recommends an action and explains the trade-offs.
5. A dispatcher approves or rejects the plan.
6. The system records each step in an audit trail and updates the demo shipment only after approval.

## Tech stack

- Backend: Python 3.11+, Flask, Flask-CORS
- AI: Google Gemini through the Google Gen AI SDK (`google-genai`), with a deterministic demo fallback
- Frontend: React + Vite
- Voice input (current local scaffold): browser Web Speech API (Chrome/Edge support varies by platform); replace with Gemini Live API / approved Enterprise voice workflow for the judged voice experience
- Demo data: in-memory synthetic shipments and vehicles; PostgreSQL can replace this layer later

## Run locally

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

The API starts at `http://localhost:5000`.

To use Gemini locally, configure `GEMINI_BACKEND=api` and add `GEMINI_API_KEY` to `backend/.env`. For Vertex AI Gemini, use `GEMINI_BACKEND=vertex`, set `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION`, and authenticate with Google Cloud Application Default Credentials. Without Gemini credentials, the deterministic demo parser keeps the prototype usable. The fallback is clearly surfaced in the UI/API and must not be represented as a live Gemini response. A Gemini API/Vertex model call is not by itself proof of Gemini Enterprise integration; follow `docs/gemini-enterprise-workflow.md` for the Enterprise agent/workflow step.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Demo prompt

Use this report in the Disruption Desk:

> Truck MH12AB4521 has engine trouble near Solapur and will be delayed by 5 hours. The shipment is FP-2048 carrying 500 cartons of temperature-sensitive medicine to Hyderabad, due by 6 PM. Please find a recovery option.

The seeded demo fleet includes a compatible standby vehicle close to the incident location. Review the plan and click **Approve recovery** to see the simulated reassignment and audit trail.

## API

- `GET /api/health` — health check and AI provider mode
- `GET /api/overview` — dashboard metrics
- `GET /api/shipments` — synthetic active shipments
- `GET /api/fleet` — synthetic fleet availability
- `GET /api/incidents` — incident history
- `POST /api/incidents/analyze` — analyse a natural-language disruption report
- `POST /api/incidents/<incident_id>/approve` — approve and execute a simulated plan
- `POST /api/incidents/<incident_id>/reject` — reject a proposed plan
- `GET /api/audit` — chronological audit trail

## Safety and product boundaries

- No real truck movement, booking, payment or customer notification occurs in this MVP.
- AI output is treated as a proposal, not as an authority. Deterministic backend checks validate available vehicles and cargo compatibility.
- Approval is required before the simulated reassignment is committed.
- The Gemini key stays on the server and is never sent to the browser.
- All demo records are fictional.

## Next build increments

1. Replace in-memory data with PostgreSQL and migrations.
2. Add document retrieval for carrier contracts, customer SLAs and cargo-handling SOPs.
3. Implement Gemini Enterprise Workflow Builder or register a custom ADK agent through Gemini Enterprise Agent Platform, subject to the access and configuration available to the hackathon team.
4. Add speech playback, multilingual transcription and noisy-environment confirmation.
5. Add route ETA integration and authenticated role-based approvals.
6. Run scenario tests and capture a 1–2 minute demo.
