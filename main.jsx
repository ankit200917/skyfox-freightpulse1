import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, AlertCircle, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight,
  AudioLines, Bell, Check, CheckCircle2, ChevronDown, Clock3, Command, FileText,
  Fuel, Headphones, LayoutDashboard, MapPin, Menu, Mic, Package, Radio, Search,
  ShieldCheck, Truck, X, Zap
} from 'lucide-react';
import './styles.css';

const API = 'http://localhost:5000/api';
const DEMO_PROMPT = 'Truck MH12AB4521 has engine trouble near Solapur and will be delayed by 5 hours. The shipment is FP-2048 carrying 500 cartons of temperature-sensitive medicine to Hyderabad, due by 6 PM. Please find a recovery option.';

function App() {
  const [page, setPage] = useState('Overview');
  const [overview, setOverview] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [audit, setAudit] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [report, setReport] = useState('');
  const [activeIncident, setActiveIncident] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [micError, setMicError] = useState('');

  const refresh = async () => {
    try {
      const [o, s, i, a, f] = await Promise.all(['overview','shipments','incidents','audit','fleet'].map(x => fetch(`${API}/${x}`).then(r => r.json())));
      setOverview(o); setShipments(s.shipments || []); setIncidents(i.incidents || []); setAudit(a.events || []); setFleet(f.vehicles || []);
    } catch { setNotice('API not connected. Start the Flask backend on port 5000.'); }
  };
  useEffect(() => { refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, []);

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setMicError('Voice input is not supported in this browser. Use Chrome or Edge, or type the report.'); return; }
    setMicError('');
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onresult = e => setReport(prev => `${prev}${prev ? ' ' : ''}${e.results[0][0].transcript}`);
    recognition.onerror = e => setMicError(`Voice input error: ${e.error}`);
    recognition.start();
  };

  const analyze = async () => {
    if (!report.trim()) return;
    setLoading(true); setNotice('');
    try {
      const res = await fetch(`${API}/incidents/analyze`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ report }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setActiveIncident(data.incident); setPage('Disruption Desk'); setReport(''); await refresh();
    } catch (e) { setNotice(e.message); }
    finally { setLoading(false); }
  };

  const actOnIncident = async (kind) => {
    if (!activeIncident) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/incidents/${activeIncident.id}/${kind}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      setActiveIncident(data.incident); setNotice(data.message || (kind === 'approve' ? 'Recovery approved in demo mode.' : 'Plan rejected.'));
      await refresh();
    } catch (e) { setNotice(e.message); }
    finally { setLoading(false); }
  };

  const loadSample = () => { setReport(DEMO_PROMPT); setMicError(''); };
  const selectedShipment = activeIncident ? shipments.find(s => s.id === activeIncident.shipment_id) || activeIncident.shipment_snapshot : null;
  const fmtMoney = n => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span>F</span><i /></div><div><b>SKYFOX</b><small>FREIGHTPULSE</small></div></div>
      <div className="workspace"><div className="workspace-icon">SC</div><div><b>Skyfox Control</b><small>India operations</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        <NavItem icon={<LayoutDashboard size={17}/>} label="Overview" active={page==='Overview'} onClick={()=>setPage('Overview')}/>
        <NavItem icon={<Radio size={17}/>} label="Disruption Desk" active={page==='Disruption Desk'} onClick={()=>setPage('Disruption Desk')} badge={incidents.filter(i=>i.status==='Awaiting approval').length}/>
        <NavItem icon={<Truck size={17}/>} label="Shipments" active={page==='Shipments'} onClick={()=>setPage('Shipments')}/>
        <NavItem icon={<Package size={17}/>} label="Fleet" active={page==='Fleet'} onClick={()=>setPage('Fleet')}/>
        <NavItem icon={<Activity size={17}/>} label="Activity & audit" active={page==='Activity & audit'} onClick={()=>setPage('Activity & audit')}/>
      </nav>
      <div className="sidebar-bottom"><div className="ai-status"><span className="pulse-dot"/><div><b>AI command layer</b><small>{overview?.ai_provider || 'Connecting…'}</small></div></div><div className="profile"><div className="avatar">DP</div><div><b>Demo dispatcher</b><small>Operations lead</small></div><ChevronDown size={15}/></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="crumb"><span>Workspace</span><b>/</b><strong>{page}</strong></div><div className="top-actions"><div className="live-pill"><span/> LIVE DEMO</div><button className="icon-button"><Search size={18}/></button><button className="icon-button notification"><Bell size={18}/><i/></button><div className="top-avatar">DP</div></div></header>
      <div className="content">
        {notice && <div className="notice"><AlertCircle size={16}/><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
        {page === 'Overview' && <>
          <section className="page-heading"><div><div className="eyebrow">WEDNESDAY, 18 NOVEMBER 2026 <span className="eyebrow-line"/></div><h1>Good morning, Dispatcher <span>✦</span></h1><p>Your network is moving. Here's where to focus today.</p></div><button className="primary-btn" onClick={()=>setPage('Disruption Desk')}><Zap size={16}/> Open disruption desk</button></section>
          <div className="metric-grid">{(overview?.metrics || fallbackMetrics).map((m,i)=><Metric key={m.label} item={m} index={i}/>)}</div>
          <div className="dashboard-grid">
            <section className="panel network-panel"><div className="panel-head"><div><div className="eyebrow">NETWORK PULSE</div><h2>Shipment operations</h2></div><button className="select-btn">Today <ChevronDown size={14}/></button></div><NetworkVisual/><div className="network-legend"><span><i className="legend-blue"/> On track</span><span><i className="legend-amber"/> At risk</span><span><i className="legend-red"/> Disrupted</span><span className="map-caption">Illustrative corridor view · demo data</span></div></section>
            <section className="panel focus-panel"><div className="panel-head"><div><div className="eyebrow">NEEDS ATTENTION</div><h2>Priority watchlist</h2></div><button className="text-button" onClick={()=>setPage('Shipments')}>View all <ArrowRight size={14}/></button></div>
              <div className="watch-item"><div className="watch-icon red"><AlertTriangle size={17}/></div><div className="watch-main"><b>FP-2048 · Aster MedSupply</b><span>Vehicle issue · Solapur corridor</span></div><span className="severity critical">CRITICAL</span></div>
              <div className="watch-item"><div className="watch-icon amber"><Clock3 size={17}/></div><div className="watch-main"><b>FP-2051 · Nexora Electronics</b><span>ETA buffer under 40 minutes</span></div><span className="severity watch">WATCH</span></div>
              <div className="watch-foot"><span className="pulse-dot amber-dot"/> Demo scenario staged for live analysis</div>
            </section>
          </div>
          <div className="lower-grid"><section className="panel shipments-panel"><div className="panel-head"><div><div className="eyebrow">LIVE MOVEMENT</div><h2>Active shipments</h2></div><button className="text-button" onClick={()=>setPage('Shipments')}>All shipments <ArrowRight size={14}/></button></div><ShipmentTable shipments={shipments.slice(0,3)} /></section><section className="panel agent-panel"><div className="agent-graphic"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="core"><AudioLines size={25}/></div><div className="orbit-node node-one"><Truck size={14}/></div><div className="orbit-node node-two"><ShieldCheck size={14}/></div></div><div className="eyebrow">FREIGHTPULSE AGENT</div><h2>Ready to recover.</h2><p>Report a disruption. The agent will investigate, plan and prepare actions for approval.</p><button className="outline-btn" onClick={()=>setPage('Disruption Desk')}>Launch AI agent <ArrowRight size={15}/></button></section></div>
        </>}

        {page === 'Disruption Desk' && <>
          <section className="page-heading compact"><div><div className="eyebrow">AGENTIC WORKFLOW · PS 02</div><h1>Disruption Desk</h1><p>Turn a field report into an approved recovery plan.</p></div><div className="agent-live"><span className="pulse-dot"/> AGENT READY</div></section>
          <div className="disruption-layout">
            <section className="panel report-panel"><div className="panel-head"><div><div className="eyebrow">STEP 01 · CAPTURE</div><h2>What happened?</h2></div><div className="voice-chip"><AudioLines size={14}/> Voice-enabled</div></div><p className="helper">Speak or type a driver/dispatcher report. FreightPulse will identify the affected shipment and investigate recovery options.</p><div className="composer"><textarea value={report} onChange={e=>setReport(e.target.value)} placeholder="Example: Truck MH12AB4521 has engine trouble near Solapur…"/><div className="composer-bottom"><div className="composer-tools"><button className="tool-btn" onClick={startVoice}><Mic size={16}/> Use voice</button><button className="tool-btn" onClick={loadSample}><FileText size={15}/> Load demo scenario</button></div><span className="char-count">{report.length} characters</span></div></div>{micError && <div className="inline-error">{micError}</div>}<button className="primary-btn analyze-btn" disabled={!report.trim() || loading} onClick={analyze}>{loading ? <span className="spinner"/> : <Zap size={16}/>} {loading ? 'Analysing disruption…' : 'Analyse & build recovery plan'} <ArrowRight size={16}/></button><div className="privacy-note"><ShieldCheck size={14}/> Demo mode uses fictional shipment and fleet records.</div></section>
            <section className="panel process-panel"><div className="eyebrow">HOW THE AGENT WORKS</div><h2>From signal to action</h2><ProcessStep n="01" title="Understand" detail="Extract shipment, issue, location and delay from voice or text." active/><ProcessStep n="02" title="Investigate" detail="Check shipment priority, cargo rules, delivery commitment and nearby fleet."/><ProcessStep n="03" title="Orchestrate" detail="Compare recovery paths and calculate SLA exposure."/><ProcessStep n="04" title="Execute safely" detail="Dispatcher approves; then the system records the action and audit trail."/><div className="process-foot"><ShieldCheck size={15}/> Human approval required before execution</div></section>
          </div>
          {activeIncident && <section className="panel analysis-panel"><div className="analysis-top"><div><div className="eyebrow">ANALYSIS RESULT · {activeIncident.id}</div><h2>Recovery proposal</h2><p>{activeIncident.explanation}</p></div><span className={`status-pill ${activeIncident.status.includes('Approved') ? 'approved' : activeIncident.status.includes('Rejected') ? 'rejected' : 'pending'}`}>{activeIncident.status}</span></div>
            <div className="analysis-grid"><div className="analysis-card"><span className="card-label">AFFECTED SHIPMENT</span><b>{activeIncident.shipment_id}</b><span>{selectedShipment?.customer || 'Customer pending'}</span></div><div className="analysis-card"><span className="card-label">INCIDENT</span><b>{activeIncident.event_type}</b><span>{activeIncident.location} · {activeIncident.estimated_delay_hours}h estimated delay</span></div><div className="analysis-card"><span className="card-label">SEVERITY</span><b className="danger-text">{activeIncident.severity}</b><span>{activeIncident.root_cause_hypothesis}</span></div><div className="analysis-card"><span className="card-label">AI SOURCE</span><b>{activeIncident.ai_provider}</b><span>Confidence {Math.round((activeIncident.confidence || 0)*100)}% · review required</span></div></div>
            <div className="plan-card"><div className="plan-title"><div className="plan-icon"><Zap size={18}/></div><div><span className="card-label">RECOMMENDED RECOVERY</span><h3>{activeIncident.plan.title}</h3></div><span className="recommend-tag">PROPOSED</span></div><p>{activeIncident.plan.summary}</p><div className="plan-steps">{activeIncident.plan.steps.map((s,i)=><div className="plan-step" key={i}><span>{String(i+1).padStart(2,'0')}</span>{s}</div>)}</div><div className="impact-strip"><div><span>Potential SLA penalty avoided</span><b>{fmtMoney(activeIncident.plan.sla_penalty_avoided_inr)}</b></div><div><span>Estimated recovery time</span><b>{activeIncident.plan.estimated_recovery_hours ? `${activeIncident.plan.estimated_recovery_hours} hours` : 'To be confirmed'}</b></div><div><span>Standby vehicle</span><b>{activeIncident.plan.vehicle_id || 'Not available'}</b></div></div>
              {activeIncident.status === 'Awaiting approval' && <div className="approval-row"><div><ShieldCheck size={17}/><span>Review the recommendation before execution.</span></div><div className="approval-actions"><button className="reject-btn" onClick={()=>actOnIncident('reject')} disabled={loading}>Reject</button><button className="approve-btn" onClick={()=>actOnIncident('approve')} disabled={loading}><Check size={16}/> Approve recovery</button></div></div>}
              {activeIncident.status.includes('Approved') && <div className="success-banner"><CheckCircle2 size={17}/> Recovery workflow simulated successfully. No real dispatch or customer notification occurred.</div>}
            </div>
          </section>}
        </>}

        {page === 'Shipments' && <><section className="page-heading compact"><div><div className="eyebrow">OPERATIONS</div><h1>Shipments</h1><p>Track synthetic demo shipments and delivery commitments.</p></div></section><section className="panel full-panel"><ShipmentTable shipments={shipments}/></section></>}
        {page === 'Fleet' && <><section className="page-heading compact"><div><div className="eyebrow">CAPACITY & AVAILABILITY</div><h1>Fleet</h1><p>Standby vehicles and current availability.</p></div></section><section className="fleet-grid">{fleet.map(v=><div className="panel fleet-card" key={v.id}><div className="fleet-card-head"><div className="fleet-icon"><Truck size={20}/></div><span className={`fleet-status ${v.status==='Available'?'available':'busy'}`}>{v.status}</span></div><h3>{v.id}</h3><p>{v.type} · {v.location}</p><div className="fleet-meta"><span>Driver</span><b>{v.driver}</b></div><div className="fleet-meta"><span>Capacity</span><b>{v.capacity_tonnes} tonnes</b></div><div className="fleet-meta"><span>Cargo class</span><b>{v.cargo_classes.join(', ')}</b></div></div>)}</section></>}
        {page === 'Activity & audit' && <><section className="page-heading compact"><div><div className="eyebrow">TRACEABILITY</div><h1>Activity & audit</h1><p>Every AI recommendation and dispatcher decision is recorded.</p></div></section><section className="panel full-panel"><div className="panel-head"><div><div className="eyebrow">EVENT LOG</div><h2>Recent activity</h2></div><span className="audit-count">{audit.length} events</span></div><div className="audit-list">{audit.length ? audit.map(e=><div className="audit-row" key={e.id}><div className="audit-dot"/><div className="audit-copy"><b>{e.action.replaceAll('_',' ')}</b><span>{e.message}</span><small>{e.actor} · {new Date(e.timestamp).toLocaleString()}</small></div><code>{e.incident_id || 'SYSTEM'}</code></div>) : <div className="empty-state">No events yet. Analyse a shipment disruption to begin.</div>}</div></section></>}
      </div>
    </main>
  </div>;
}

const fallbackMetrics = [
  {label:'Active shipments',value:'3',delta:'Across 3 demo lanes',tone:'blue'},
  {label:'On-time projection',value:'96.4%',delta:'Demo baseline',tone:'green'},
  {label:'At-risk shipments',value:'1',delta:'Needs attention',tone:'amber'},
  {label:'Potential SLA exposure',value:'₹35,000',delta:'FP-2048 scenario',tone:'violet'},
];
function NavItem({icon,label,active,onClick,badge}) { return <button className={`nav-item ${active?'active':''}`} onClick={onClick}>{icon}<span>{label}</span>{badge>0&&<i>{badge}</i>}</button>; }
function Metric({item,index}) { const Icon=[Truck,ArrowUpRight,AlertTriangle,ShieldCheck][index]||Activity; return <div className={`metric-card metric-${item.tone}`}><div className="metric-top"><span>{item.label}</span><div><Icon size={17}/></div></div><strong>{item.value}</strong><small>{item.delta}</small></div>; }
function NetworkVisual() { return <div className="network-visual"><svg viewBox="0 0 720 260" preserveAspectRatio="xMidYMid meet"><defs><pattern id="dots" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#9db1c7" opacity=".16"/></pattern><linearGradient id="route" x1="0" x2="1"><stop stopColor="#42a6ff"/><stop offset="1" stopColor="#54dbbf"/></linearGradient></defs><rect width="720" height="260" fill="url(#dots)"/><path d="M78 203 C150 145 173 75 273 103 S405 220 505 153 S601 70 665 53" fill="none" stroke="#244159" strokeWidth="2" strokeDasharray="5 7"/><path d="M78 203 C150 145 173 75 273 103 S405 220 505 153 S601 70 665 53" fill="none" stroke="url(#route)" strokeWidth="3"/><path d="M78 203 L180 171 L273 103 L370 140 L505 153 L590 92 L665 53" fill="none" stroke="#304a63" strokeWidth="1" opacity=".5"/><g fill="#89a4bd" fontSize="11" fontFamily="Inter, sans-serif"><text x="58" y="230">PUNE</text><text x="240" y="83">SOLAPUR</text><text x="474" y="177">HYDERABAD</text><text x="627" y="35">DESTINATION</text></g><g><circle cx="78" cy="203" r="6" fill="#62adff" stroke="#e1f0ff" strokeWidth="2"/><circle cx="273" cy="103" r="8" fill="#f3b957" stroke="#fff0d4" strokeWidth="3"/><circle cx="505" cy="153" r="6" fill="#55d6b3" stroke="#d4fff3" strokeWidth="2"/><circle cx="665" cy="53" r="6" fill="#55d6b3" stroke="#d4fff3" strokeWidth="2"/></g><g><circle cx="273" cy="103" r="19" fill="#f3b957" opacity=".12"/><circle cx="273" cy="103" r="28" fill="none" stroke="#f3b957" opacity=".35" strokeDasharray="3 5"/></g><g fill="#d9e8f7" fontSize="10" fontFamily="Inter, sans-serif"><text x="286" y="113">DELAY SIGNAL</text></g></svg><div className="map-overlay"><span className="pulse-dot amber-dot"/> FP-2048 disruption scenario</div></div>; }
function ShipmentTable({shipments}) { return <div className="table-wrap"><table><thead><tr><th>SHIPMENT</th><th>ROUTE</th><th>VEHICLE</th><th>ETA</th><th>STATUS</th></tr></thead><tbody>{shipments.map(s=><tr key={s.id}><td><b>{s.id}</b><small>{s.customer}</small></td><td><span className="route-cell">{s.origin} <ArrowRight size={12}/> {s.destination}</span><small>{s.cargo}</small></td><td>{s.truck_id}</td><td>{s.eta}</td><td><span className={`table-status ${s.status.includes('Recovery')?'recovering':s.priority==='Critical'?'risk':''}`}>{s.status}</span></td></tr>)}</tbody></table>{!shipments.length&&<div className="empty-state">Waiting for backend data…</div>}</div>; }
function ProcessStep({n,title,detail,active}) { return <div className={`process-step ${active?'step-active':''}`}><div className="step-num">{n}</div><div><b>{title}</b><span>{detail}</span></div>{active&&<span className="step-working">READY</span>}</div>; }

createRoot(document.getElementById('root')).render(<App/>);
