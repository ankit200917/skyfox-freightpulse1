# FreightPulse architecture (MVP)

## Primary workflow

`voice/text report -> Gemini extraction -> deterministic validation -> recovery planner -> human approval -> simulated execution -> audit event`

## Components

- **Capture layer:** React web UI; browser speech recognition for a quick voice-first demonstration; typed input fallback.
- **Reasoning layer:** Gemini extracts a strict JSON incident object from the narrative and the currently available shipment/fleet records.
- **Validation layer:** Flask code checks that a shipment exists and a proposed vehicle is both available and compatible with the shipment's cargo class. The model cannot directly mutate business records.
- **Planning layer:** Server builds an auditable action plan, estimated recovery time and potential SLA exposure from known fields.
- **Approval layer:** Dispatcher explicitly approves or rejects. No commit occurs before approval.
- **Execution layer:** MVP updates only in-memory demo records and drafts a customer update. No external service is contacted.
- **Audit layer:** Every analysis, approval, rejection and simulated action is recorded with timestamp and actor.

## Later Gemini Enterprise integration

The event is centred on Gemini Enterprise and voice AI. The official hackathon brief maps FreightPulse most directly to PS02, Voice-Driven Agentic Workflow Automation, which explicitly mentions recording deliveries and other multi-step business operations.

A suitable production/hackathon integration path is to expose FreightPulse business operations as authenticated MCP tools (for example `get_shipment`, `find_compatible_fleet`, `calculate_sla_exposure`, `draft_recovery_plan`, `approve_recovery`, `draft_customer_update`) and connect them to an agent/workflow in Gemini Enterprise Workflow Builder. An alternative code-first direction is to implement an ADK agent and register/host it using the Gemini Enterprise Agent Platform, subject to the team's enabled product access and official event requirements.

Relevant Google documentation:
- https://docs.cloud.google.com/gemini/enterprise/docs/workflow-builder
- https://docs.cloud.google.com/gemini/enterprise/docs/workflow-builder/connect-mcp-servers
- https://docs.cloud.google.com/gemini-enterprise-agent-platform/agents

## Production hardening still required

Authentication and roles, PostgreSQL persistence, transaction locking, idempotency, event sourcing, real carrier/telematics APIs, validated ETA service, customer communications, observability, data retention and explicit approval policies.


## Voice layer for the judged prototype

The React scaffold currently uses browser speech recognition as a local capture placeholder. The hackathon terms state that Voice AI is the main focus, so this should be upgraded before the final submission. Google documents Gemini Live API as a low-latency real-time voice/video interface with function calling; its server-to-server authentication should be mediated by the application backend. Keep state-changing tools approval-gated. Reference: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/live-api and https://docs.cloud.google.com/gemini-enterprise-agent-platform/reference/models/live-api.
