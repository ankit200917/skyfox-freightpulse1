# SKYFOX FreightPulse — Idea Submission Draft

## Selected problem statement

**PS02 — Voice-Driven Agentic Workflow Automation**

## One-line pitch

FreightPulse is a voice-first logistics recovery agent that turns shipment disruption reports into validated, human-approved recovery workflows—reducing manual coordination, protecting delivery commitments and keeping every action auditable.

## Problem

When a truck breaks down or a delivery is delayed, dispatch teams coordinate across drivers, fleet availability, customer commitments, cargo constraints and operations teams. The information is fragmented and time-sensitive. Manual calls and system updates delay recovery decisions, and a dispatcher may not immediately know which standby vehicle is compatible or what the service-level impact will be.

## Proposed solution

A dispatcher or driver reports a disruption in natural speech. FreightPulse uses Gemini to understand the report, identify the shipment and extract the issue, location and estimated delay. It checks shipment details, cargo-handling requirements, fleet availability and customer delivery commitments; compares recovery options; calculates potential SLA exposure; and prepares a clear action plan. A dispatcher reviews and approves the plan before any operational change is committed. Every recommendation and action is recorded in an audit trail.

## What is distinctive

- Voice-first field reporting designed for dispatchers and drivers.
- Context-aware recovery planning using shipment, fleet, cargo and SLA data together.
- Multi-step agentic workflow rather than a question-answering chatbot.
- Human-in-the-loop approval for operationally consequential actions.
- Explainable recommendations, source data and complete audit history.
- Designed for carrier, warehouse and customer-system integrations through governed tools.

## Gemini Enterprise role

Gemini is the natural-language reasoning and orchestration layer: it interprets voice reports, extracts structured incident information, determines which approved business tools to call, explains recovery alternatives and prepares workflow steps. Enterprise tools/data are exposed through governed connectors or MCP tools. Server-side validation and dispatcher approval remain outside model discretion.

## MVP demonstration

A dispatcher reports that truck MH12AB4521 has engine trouble near Solapur and the shipment FP-2048 of temperature-sensitive medicine is at risk of missing its 6 PM Hyderabad delivery. FreightPulse identifies the shipment, checks cargo compatibility and standby fleet, proposes a compatible reefer replacement, displays estimated recovery and potential SLA exposure, then waits for dispatcher approval. On approval, it updates only synthetic demo records and logs the action.

## Expected business impact

The prototype will measure time from disruption report to a recovery proposal, number of manual lookup steps removed, time to approve a plan, and the share of recommendations rejected by deterministic validation. No unverified savings or predictive accuracy claims will be made.

## Data and safety

The prototype uses fictional shipment and fleet data. It does not use employer/client confidential data or connect to live dispatch, payment or customer systems. Real-world execution would require authenticated connectors, validation, role-based permissions and human approval.
