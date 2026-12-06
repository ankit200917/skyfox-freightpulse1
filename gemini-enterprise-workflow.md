# Gemini Enterprise integration plan for FreightPulse

The current repository calls a Gemini model from Flask when configured, but that alone is **not** the final Gemini Enterprise integration. The hackathon asks teams to build around Gemini Enterprise and states that Voice AI is the main focus.

## Recommended Enterprise architecture

1. **Expose governed FreightPulse tools over MCP** using an HTTPS-accessible MCP server. Keep the tools narrow, typed, authenticated and auditable.
2. **Connect the MCP server in Gemini Enterprise Workflow Builder.** Google documents MCP steps and MCP tools that can be enabled in Gemini agent steps.
3. **Create the multi-step FreightPulse agent/workflow** with these stages:
   - Parse a driver's spoken disruption report.
   - Resolve the shipment and relevant customer commitment.
   - Retrieve cargo constraints and carrier SOPs.
   - Check available compatible fleet.
   - Calculate estimated SLA exposure using deterministic business logic.
   - Produce a recovery proposal with supporting facts.
   - Ask the dispatcher for explicit approval.
   - Only after approval, execute the reassignment workflow and log the event.
4. **Voice interface:** use the approved Gemini Enterprise experience or Gemini Live API through a backend-mediated connection. The local browser dictation control is a development placeholder, not the final voice AI implementation.
5. **Observability:** capture tool calls, model decisions, retrieved facts, dispatcher edits, approvals, rejections and execution results.

## MCP tool contracts to expose

| Tool | Inputs | Output | Side effect |
|---|---|---|---|
| `get_shipment` | `shipment_id` | shipment, customer, cargo class, deadline, SLA | Read only |
| `find_compatible_fleet` | `shipment_id`, `incident_location` | candidates, availability, distance, compatibility reasons | Read only |
| `get_carrier_sop` | `cargo_class`, `incident_type` | handling and transfer instructions with source reference | Read only |
| `calculate_sla_exposure` | `shipment_id`, `delay_hours` | estimated exposure and assumptions | Read only |
| `draft_recovery_plan` | `shipment_id`, candidate, incident facts | action plan and validation findings | Creates a draft only |
| `approve_recovery` | `incident_id`, `plan_id`, `approver_id` | approval record | State-changing; approval must be authenticated |
| `execute_recovery` | `incident_id`, `plan_id`, `approval_id` | execution result | State-changing; only after approval |
| `draft_customer_update` | `shipment_id`, revised ETA, approved facts | customer message draft | Draft only; sending requires separate authorisation |
| `write_audit_event` | actor, action, references, timestamp | audit event ID | Append-only record |

## Workflow guardrails

- Do not allow the model to invent a vehicle ID, ETA, contract clause, SLA amount or inventory state.
- All vehicle compatibility and capacity checks are deterministic server-side validations.
- A recommendation is a proposal. It must never move a truck, reserve capacity, change a live shipment or message a customer by itself.
- Require authenticated dispatcher approval for any state-changing action.
- Use synthetic demo data until the team has permission to use external datasets and integrations.

## Official documentation

- Gemini Enterprise Workflow Builder: https://docs.cloud.google.com/gemini/enterprise/docs/workflow-builder
- Connect MCP servers to Gemini Enterprise: https://docs.cloud.google.com/gemini/enterprise/docs/workflow-builder/connect-mcp-servers
- Gemini Enterprise agents overview: https://docs.cloud.google.com/gemini/enterprise/docs/agents-overview
- Gemini Enterprise Agent Platform: https://docs.cloud.google.com/gemini-enterprise-agent-platform/agents
- Gemini Live API: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/live-api
