import { useState, useEffect, useRef, useCallback } from "react";

// ── API helper — talks to Express backend ─────────────────────────────────────
const API = {
  get:    (path)         => fetch(path).then(r => r.json()),
  post:   (path, body)   => fetch(path, { method:"POST",   headers:{"Content-Type":"application/json"}, body: JSON.stringify(body) }).then(r => r.json()),
  patch:  (path, body)   => fetch(path, { method:"PATCH",  headers:{"Content-Type":"application/json"}, body: JSON.stringify(body) }).then(r => r.json()),
  delete: (path)         => fetch(path, { method:"DELETE" }),
};

// ── Palette & shared styles ──────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:       #0e0f11;
    --surface:  #161719;
    --card:     #1c1e21;
    --border:   #2a2d31;
    --accent:   #e8c97a;
    --accent2:  #5c8fff;
    --danger:   #ff5f5f;
    --success:  #4ecf8c;
    --warn:     #f0a04b;
    --text:     #f0ede8;
    --muted:    #7a7f8a;
    --font-head: 'Syne', sans-serif;
    --font-body: 'DM Sans', sans-serif;
    --font-mono: 'DM Mono', monospace;
    --radius: 10px;
    --shadow: 0 4px 24px rgba(0,0,0,0.4);
  }

  body { background: var(--bg); color: var(--text); font-family: var(--font-body); }

  .app { display: flex; min-height: 100vh; }

  /* ── Sidebar ── */
  .sidebar {
    width: 220px; min-width: 220px; background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex; flex-direction: column; padding: 0;
    position: sticky; top: 0; height: 100vh; overflow-y: auto;
  }
  .sidebar-logo {
    padding: 24px 20px 16px;
    font-family: var(--font-head); font-size: 20px; font-weight: 800;
    color: var(--accent); letter-spacing: -0.5px;
    border-bottom: 1px solid var(--border);
  }
  .sidebar-logo span { color: var(--text); }
  .sidebar-section { padding: 12px 0; border-bottom: 1px solid var(--border); }
  .sidebar-label {
    font-size: 10px; font-family: var(--font-mono); letter-spacing: 1.5px;
    color: var(--muted); padding: 4px 20px 8px; text-transform: uppercase;
  }
  .nav-item {
    display: flex; align-items: center; gap: 10px;
    padding: 9px 20px; cursor: pointer; font-size: 14px; font-weight: 400;
    color: var(--muted); transition: all 0.15s; border-left: 3px solid transparent;
  }
  .nav-item:hover { color: var(--text); background: rgba(255,255,255,0.03); }
  .nav-item.active { color: var(--accent); border-left-color: var(--accent); background: rgba(232,201,122,0.06); font-weight: 500; }
  .nav-icon { font-size: 16px; width: 20px; text-align: center; }

  /* ── Main ── */
  .main { flex: 1; display: flex; flex-direction: column; overflow-x: hidden; }
  .topbar {
    background: var(--surface); border-bottom: 1px solid var(--border);
    padding: 14px 28px; display: flex; align-items: center; justify-content: space-between;
    position: sticky; top: 0; z-index: 10;
  }
  .topbar-title { font-family: var(--font-head); font-size: 18px; font-weight: 700; }
  .topbar-actions { display: flex; gap: 10px; align-items: center; }
  .content { padding: 28px; flex: 1; }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 8px 16px; border-radius: var(--radius); border: none;
    cursor: pointer; font-size: 13px; font-family: var(--font-body); font-weight: 500;
    transition: all 0.15s;
  }
  .btn-primary { background: var(--accent); color: #111; }
  .btn-primary:hover { background: #f0d68a; }
  .btn-ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); }
  .btn-ghost:hover { color: var(--text); border-color: var(--muted); }
  .btn-danger { background: transparent; color: var(--danger); border: 1px solid var(--danger); }
  .btn-danger:hover { background: var(--danger); color: #fff; }
  .btn-sm { padding: 5px 10px; font-size: 12px; }

  /* ── Cards ── */
  .card {
    background: var(--card); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 20px;
  }
  .card-title { font-family: var(--font-head); font-size: 14px; font-weight: 700; color: var(--muted); margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }

  /* ── Stats row ── */
  .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; margin-bottom: 24px; }
  .stat-card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px; }
  .stat-label { font-size: 11px; font-family: var(--font-mono); color: var(--muted); text-transform: uppercase; letter-spacing: 1px; }
  .stat-value { font-family: var(--font-head); font-size: 28px; font-weight: 800; margin: 4px 0; }
  .stat-sub { font-size: 12px; color: var(--muted); }
  .stat-accent { color: var(--accent); }
  .stat-blue { color: var(--accent2); }
  .stat-green { color: var(--success); }
  .stat-warn { color: var(--warn); }

  /* ── Table ── */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; padding: 10px 14px; color: var(--muted); font-family: var(--font-mono); font-size: 11px; letter-spacing: 1px; border-bottom: 1px solid var(--border); font-weight: 500; }
  td { padding: 11px 14px; border-bottom: 1px solid rgba(255,255,255,0.04); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: rgba(255,255,255,0.02); }

  /* ── Badge ── */
  .badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 500; font-family: var(--font-mono);
  }
  .badge-green { background: rgba(78,207,140,0.12); color: var(--success); }
  .badge-yellow { background: rgba(232,201,122,0.12); color: var(--accent); }
  .badge-blue { background: rgba(92,143,255,0.12); color: var(--accent2); }
  .badge-red { background: rgba(255,95,95,0.12); color: var(--danger); }
  .badge-gray { background: rgba(122,127,138,0.15); color: var(--muted); }

  /* ── Grid layouts ── */
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .three-col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }

  /* ── Calendar ── */
  .cal-grid { display: grid; grid-template-columns: repeat(7,1fr); gap: 4px; }
  .cal-header { display: grid; grid-template-columns: repeat(7,1fr); gap: 4px; margin-bottom: 8px; }
  .cal-day-label { text-align: center; font-size: 11px; color: var(--muted); font-family: var(--font-mono); padding: 4px; }
  .cal-cell {
    min-height: 80px; background: var(--card); border: 1px solid var(--border);
    border-radius: 8px; padding: 6px; cursor: pointer; transition: border-color 0.15s;
  }
  .cal-cell:hover { border-color: var(--accent); }
  .cal-cell.today { border-color: var(--accent2); }
  .cal-cell.other-month { opacity: 0.35; }
  .cal-date { font-size: 11px; font-family: var(--font-mono); color: var(--muted); margin-bottom: 4px; }
  .cal-event { font-size: 10px; padding: 2px 5px; border-radius: 4px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* ── Form ── */
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .form-group { display: flex; flex-direction: column; gap: 6px; }
  .form-group.full { grid-column: 1/-1; }
  label { font-size: 12px; color: var(--muted); font-family: var(--font-mono); }
  input, select, textarea {
    background: var(--bg); border: 1px solid var(--border); color: var(--text);
    border-radius: 8px; padding: 9px 12px; font-size: 13px; font-family: var(--font-body);
    outline: none; transition: border-color 0.15s; width: 100%;
  }
  input:focus, select:focus, textarea:focus { border-color: var(--accent); }
  textarea { resize: vertical; min-height: 80px; }
  select option { background: var(--card); }

  /* ── Modal ── */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 100;
    display: flex; align-items: center; justify-content: center; padding: 20px;
  }
  .modal {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px; padding: 28px; width: 100%; max-width: 560px;
    max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow);
  }
  .modal-title { font-family: var(--font-head); font-size: 18px; font-weight: 700; margin-bottom: 20px; }
  .modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px; }

  /* ── Progress bar ── */
  .progress-bar { height: 6px; background: var(--border); border-radius: 3px; overflow: hidden; }
  .progress-fill { height: 100%; border-radius: 3px; transition: width 0.4s; }

  /* ── Search ── */
  .search-wrap { position: relative; }
  .search-wrap input { padding-left: 34px; }
  .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 14px; pointer-events: none; }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

  /* ── CounterDraw ── */
  .cd-layout { display: flex; gap: 0; height: calc(100vh - 57px); overflow: hidden; }
  .cd-canvas-wrap {
    flex: 1; position: relative; background: #111315;
    background-image: radial-gradient(circle, #2a2d31 1px, transparent 1px);
    background-size: 24px 24px; overflow: hidden; cursor: crosshair;
  }
  .cd-canvas-wrap.move-mode { cursor: default; }
  .cd-sidebar-right {
    width: 280px; min-width: 280px; background: var(--surface);
    border-left: 1px solid var(--border); display: flex; flex-direction: column;
    overflow-y: auto;
  }
  .cd-panel { border-bottom: 1px solid var(--border); padding: 14px 16px; }
  .cd-panel-title {
    font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.5px;
    color: var(--muted); text-transform: uppercase; margin-bottom: 10px;
  }
  .cd-toolbar {
    display: flex; gap: 6px; padding: 10px 12px;
    background: var(--surface); border-bottom: 1px solid var(--border);
    flex-wrap: wrap; align-items: center;
  }
  .cd-tool-btn {
    display: flex; align-items: center; gap: 5px;
    padding: 6px 10px; border-radius: 7px; border: 1px solid var(--border);
    background: transparent; color: var(--muted); cursor: pointer;
    font-size: 12px; font-family: var(--font-body); transition: all 0.15s;
  }
  .cd-tool-btn:hover { color: var(--text); border-color: var(--muted); }
  .cd-tool-btn.active { background: rgba(232,201,122,0.1); border-color: var(--accent); color: var(--accent); }
  .cd-piece {
    position: absolute; border: 2px solid #5c8fff;
    background: rgba(92,143,255,0.08); cursor: pointer; user-select: none;
  }
  .cd-piece.selected { border-color: var(--accent); background: rgba(232,201,122,0.1); }
  .cd-piece.drawing { border-style: dashed; pointer-events: none; }
  .cd-dim-label {
    position: absolute; font-size: 10px; font-family: var(--font-mono);
    color: #aaa; pointer-events: none; white-space: nowrap;
  }
  .cd-cutout {
    position: absolute; border: 1.5px dashed var(--danger);
    background: rgba(255,95,95,0.08); border-radius: 3px;
    display: flex; align-items: center; justify-content: center;
    font-size: 9px; color: var(--danger); font-family: var(--font-mono);
    pointer-events: none;
  }
  .cd-splash-indicator {
    position: absolute; background: rgba(78,207,140,0.15);
    border: 1px solid rgba(78,207,140,0.4); pointer-events: none;
  }
  .cd-price-box {
    background: var(--bg); border-radius: 8px; padding: 12px;
    border: 1px solid var(--border);
  }
  .cd-price-row {
    display: flex; justify-content: space-between; font-size: 12px;
    margin-bottom: 6px; align-items: center;
  }
  .cd-price-row.total {
    border-top: 1px solid var(--border); padding-top: 8px; margin-top: 4px;
    font-weight: 700; font-size: 14px;
  }
  .cd-handle {
    position: absolute; width: 10px; height: 10px; background: var(--accent);
    border-radius: 50%; transform: translate(-50%, -50%);
    cursor: nwse-resize; z-index: 10; border: 2px solid #111;
  }
  .cd-notch { position: absolute; background: #111315; border: 2px solid var(--accent2); pointer-events: none; }
  .cd-edge-btn {
    font-size: 10px; padding: 3px 7px; border-radius: 4px;
    border: 1px solid var(--border); background: transparent;
    color: var(--muted); cursor: pointer; font-family: var(--font-mono);
    transition: all 0.12s;
  }
  .cd-edge-btn:hover { border-color: var(--accent); color: var(--accent); }
  .cd-slab-canvas { background: #1a1a1f; border-radius: 8px; border: 1px solid var(--border); }
  .cd-step-indicator {
    display: flex; gap: 4px; padding: 10px 16px;
    background: var(--surface); border-bottom: 1px solid var(--border);
  }
  .cd-step {
    flex: 1; height: 3px; border-radius: 2px; background: var(--border); transition: background 0.3s;
  }
  .cd-step.done { background: var(--success); }
  .cd-step.active { background: var(--accent); }
  .piece-label {
    position: absolute; top: 4px; left: 4px; font-size: 9px;
    font-family: var(--font-mono); color: rgba(255,255,255,0.4); pointer-events: none;
  }
`;


// ── Seed Data (fallback for demo / Artifact mode — real data served from /api) ──
const INITIAL = {
  customers: [
    { id: 1, name: "Harmon Kitchens", contact: "Jake Harmon", email: "jake@harmonkitchens.com", phone: "555-201-4830", address: "42 Birchwood Ave, Austin TX", notes: "Preferred vendor - net 30", jobs: 8, total: 42800 },
    { id: 2, name: "Crestview Remodeling", contact: "Sandra Liu", email: "sliu@crestview.com", phone: "555-877-3310", address: "901 Mesa Dr, Denver CO", notes: "Large commercial accounts", jobs: 14, total: 91500 },
    { id: 3, name: "Moreno Home Design", contact: "Carlos Moreno", email: "carlos@morenohd.com", phone: "555-443-9021", address: "18 Palm St, Phoenix AZ", notes: "", jobs: 3, total: 16200 },
    { id: 4, name: "Platinum Builds", contact: "Emily Park", email: "emily@platinumbuilds.com", phone: "555-991-0034", address: "77 Summit Blvd, Seattle WA", notes: "Luxury residential only", jobs: 6, total: 58900 },
  ],
  jobs: [
    { id: 101, customer: "Harmon Kitchens", type: "Kitchen Island", material: "Calacatta Marble", sqft: 48, status: "In Progress", dueDate: "2026-05-10", assignee: "Mike T.", quote: 4200, paid: false, notes: "3cm thickness, ogee edge" },
    { id: 102, customer: "Crestview Remodeling", type: "Full Kitchen", material: "Absolute Black Granite", sqft: 120, status: "Scheduled", dueDate: "2026-05-14", assignee: "Dave R.", quote: 9800, paid: false, notes: "Undermount sinks x2" },
    { id: 103, customer: "Platinum Builds", type: "Bathroom Vanity", material: "Carrara Marble", sqft: 32, status: "Completed", dueDate: "2026-04-20", assignee: "Jen L.", quote: 2950, paid: true, notes: "" },
    { id: 104, customer: "Moreno Home Design", type: "Outdoor Kitchen", material: "Quartzite", sqft: 64, status: "Quoted", dueDate: "2026-05-28", assignee: "Mike T.", quote: 6100, paid: false, notes: "Sealed for outdoor use" },
    { id: 105, customer: "Crestview Remodeling", type: "Office Lobby", material: "White Macaubas", sqft: 200, status: "In Progress", dueDate: "2026-06-01", assignee: "Dave R.", quote: 18500, paid: false, notes: "Complex cutouts for columns" },
    { id: 106, customer: "Harmon Kitchens", type: "Butler's Pantry", material: "Soapstone", sqft: 28, status: "Scheduled", dueDate: "2026-05-19", assignee: "Jen L.", quote: 2400, paid: false, notes: "" },
  ],
  inventory: [
    { id: 1, name: "Calacatta Marble", supplier: "Tuscany Imports", slabs: 12, sqft: 840, cost: 38, sellPrice: 85, location: "Bay A-3", reorder: 5 },
    { id: 2, name: "Absolute Black Granite", supplier: "Stone World", slabs: 28, sqft: 1960, cost: 18, sellPrice: 52, location: "Bay B-1", reorder: 10 },
    { id: 3, name: "Carrara Marble", supplier: "Tuscany Imports", slabs: 7, sqft: 490, cost: 42, sellPrice: 90, location: "Bay A-1", reorder: 8 },
    { id: 4, name: "Quartzite", supplier: "Pacific Stone Co.", slabs: 15, sqft: 1050, cost: 28, sellPrice: 68, location: "Bay C-2", reorder: 6 },
    { id: 5, name: "White Macaubas", supplier: "Global Stone", slabs: 3, sqft: 210, cost: 55, sellPrice: 120, location: "Bay A-5", reorder: 4 },
    { id: 6, name: "Soapstone", supplier: "Pacific Stone Co.", slabs: 9, sqft: 630, cost: 32, sellPrice: 74, location: "Bay D-1", reorder: 5 },
  ],
  quotes: [
    { id: "Q-2041", customer: "Crestview Remodeling", date: "2026-04-18", material: "Absolute Black Granite", sqft: 120, edgeProfile: "Eased", sinks: 2, total: 9800, status: "Approved" },
    { id: "Q-2042", customer: "Moreno Home Design", date: "2026-04-22", material: "Quartzite", sqft: 64, edgeProfile: "Bullnose", sinks: 1, total: 6100, status: "Pending" },
    { id: "Q-2043", customer: "Platinum Builds", date: "2026-04-25", material: "Statuario Marble", sqft: 55, edgeProfile: "Ogee", sinks: 1, total: 7200, status: "Draft" },
  ],
};

const STATUSES = ["Quoted", "Scheduled", "In Progress", "Completed", "Cancelled"];
const STATUS_COLORS = { Quoted: "badge-gray", Scheduled: "badge-blue", "In Progress": "badge-yellow", Completed: "badge-green", Cancelled: "badge-red" };

// ── Utility ──────────────────────────────────────────────────────────────────
const fmt$ = v => "$" + Number(v).toLocaleString();
const today = new Date();

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

// ── Components ───────────────────────────────────────────────────────────────

function Badge({ status }) {
  return <span className={`badge ${STATUS_COLORS[status] || "badge-gray"}`}>{status}</span>;
}

// ── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ data }) {
  const activeJobs = data.jobs.filter(j => j.status === "In Progress").length;
  const scheduled = data.jobs.filter(j => j.status === "Scheduled").length;
  const revenue = data.jobs.filter(j => j.paid).reduce((s, j) => s + j.quote, 0);
  const pipeline = data.jobs.filter(j => !j.paid).reduce((s, j) => s + j.quote, 0);
  const lowStock = data.inventory.filter(i => i.slabs <= i.reorder).length;

  const recentJobs = [...data.jobs].slice(0, 5);

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Jobs</div>
          <div className="stat-value stat-accent">{activeJobs}</div>
          <div className="stat-sub">{scheduled} scheduled</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Revenue (MTD)</div>
          <div className="stat-value stat-green">{fmt$(revenue)}</div>
          <div className="stat-sub">Collected</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pipeline Value</div>
          <div className="stat-value stat-blue">{fmt$(pipeline)}</div>
          <div className="stat-sub">Outstanding</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value stat-warn">{lowStock}</div>
          <div className="stat-sub">Need reorder</div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Recent Jobs</div>
          <table>
            <thead>
              <tr>
                <th>Customer</th><th>Type</th><th>Status</th><th>Due</th>
              </tr>
            </thead>
            <tbody>
              {recentJobs.map(j => (
                <tr key={j.id}>
                  <td style={{fontWeight:500}}>{j.customer}</td>
                  <td style={{color:"var(--muted)"}}>{j.type}</td>
                  <td><Badge status={j.status} /></td>
                  <td style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--muted)"}}>{j.dueDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-title">Inventory Alerts</div>
          {data.inventory.map(i => {
            const pct = Math.min(100, Math.round((i.slabs / (i.reorder * 2)) * 100));
            const low = i.slabs <= i.reorder;
            return (
              <div key={i.id} style={{marginBottom:14}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:13}}>{i.name}</span>
                  <span style={{fontSize:12,fontFamily:"var(--font-mono)",color: low ? "var(--danger)" : "var(--muted)"}}>{i.slabs} slabs</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{width:`${pct}%`, background: low ? "var(--danger)" : "var(--success)"}} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── JOBS ─────────────────────────────────────────────────────────────────────
function Jobs({ data, setData }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const filtered = data.jobs.filter(j =>
    (filter === "All" || j.status === filter) &&
    (j.customer.toLowerCase().includes(search.toLowerCase()) || j.type.toLowerCase().includes(search.toLowerCase()))
  );

  function openNew() {
    setForm({ customer: "", type: "", material: "", sqft: "", status: "Quoted", dueDate: "", assignee: "", quote: "", notes: "" });
    setModal("new");
  }
  function openEdit(j) { setForm({...j}); setModal("edit"); }

  function saveNew() {
    const newJob = { ...form, id: Date.now(), sqft: +form.sqft, quote: +form.quote, paid: false };
    setData(d => ({ ...d, jobs: [...d.jobs, newJob] }));
    setModal(null);
  }
  function saveEdit() {
    setData(d => ({ ...d, jobs: d.jobs.map(j => j.id === form.id ? { ...form, sqft: +form.sqft, quote: +form.quote } : j) }));
    setModal(null);
  }
  function deleteJob(id) {
    setData(d => ({ ...d, jobs: d.jobs.filter(j => j.id !== id) }));
  }

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <div className="search-wrap" style={{ flex: 1, minWidth: 200 }}>
          <span className="search-icon">🔍</span>
          <input placeholder="Search jobs…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {["All", ...STATUSES].map(s => (
          <button key={s} className={`btn btn-ghost btn-sm`} style={filter === s ? { borderColor: "var(--accent)", color: "var(--accent)" } : {}} onClick={() => setFilter(s)}>{s}</button>
        ))}
        <button className="btn btn-primary" onClick={openNew}>+ New Job</button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Customer</th><th>Type</th><th>Material</th><th>Sq Ft</th><th>Quote</th><th>Status</th><th>Due</th><th>Assignee</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(j => (
                <tr key={j.id}>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)" }}>#{j.id}</td>
                  <td style={{ fontWeight: 500 }}>{j.customer}</td>
                  <td>{j.type}</td>
                  <td style={{ color: "var(--muted)", fontSize: 12 }}>{j.material}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{j.sqft}</td>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--accent)" }}>{fmt$(j.quote)}</td>
                  <td><Badge status={j.status} /></td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{j.dueDate}</td>
                  <td style={{ fontSize: 12 }}>{j.assignee}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(j)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteJob(j.id)}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={10} style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>No jobs found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">{modal === "new" ? "New Job" : "Edit Job"}</div>
            <div className="form-grid">
              <div className="form-group">
                <label>Customer</label>
                <select value={form.customer} onChange={e => F("customer", e.target.value)}>
                  <option value="">— Select —</option>
                  {data.customers.map(c => <option key={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Job Type</label>
                <input value={form.type} onChange={e => F("type", e.target.value)} placeholder="e.g. Kitchen Island" />
              </div>
              <div className="form-group">
                <label>Material</label>
                <select value={form.material} onChange={e => F("material", e.target.value)}>
                  <option value="">— Select —</option>
                  {data.inventory.map(i => <option key={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Square Feet</label>
                <input type="number" value={form.sqft} onChange={e => F("sqft", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Quote ($)</label>
                <input type="number" value={form.quote} onChange={e => F("quote", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => F("status", e.target.value)}>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={form.dueDate} onChange={e => F("dueDate", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Assignee</label>
                <input value={form.assignee} onChange={e => F("assignee", e.target.value)} placeholder="Technician name" />
              </div>
              <div className="form-group full">
                <label>Notes</label>
                <textarea value={form.notes} onChange={e => F("notes", e.target.value)} />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === "new" ? saveNew : saveEdit}>Save Job</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── CALENDAR ─────────────────────────────────────────────────────────────────
function Calendar({ data }) {
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const days = getDaysInMonth(year, month);
  const firstDay = new Date(year, month, 1).getDay();
  const prevDays = getDaysInMonth(year, month - 1);
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DOWS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  const jobsByDate = {};
  data.jobs.forEach(j => {
    if (j.dueDate) {
      const d = new Date(j.dueDate);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const k = d.getDate();
        if (!jobsByDate[k]) jobsByDate[k] = [];
        jobsByDate[k].push(j);
      }
    }
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push({ day: prevDays - firstDay + 1 + i, current: false });
  for (let i = 1; i <= days; i++) cells.push({ day: i, current: true });
  while (cells.length % 7 !== 0) cells.push({ day: cells.length - days - firstDay + 1, current: false });

  const EVENT_COLORS = { "In Progress": "#e8c97a", Scheduled: "#5c8fff", Completed: "#4ecf8c", Quoted: "#7a7f8a", Cancelled: "#ff5f5f" };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); }}>‹</button>
        <h2 style={{ fontFamily: "var(--font-head)", fontSize: 22, fontWeight: 700, flex: 1, textAlign: "center" }}>{MONTHS[month]} {year}</h2>
        <button className="btn btn-ghost btn-sm" onClick={() => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); }}>›</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { setMonth(today.getMonth()); setYear(today.getFullYear()); }}>Today</button>
      </div>

      <div className="cal-header">
        {DOWS.map(d => <div key={d} className="cal-day-label">{d}</div>)}
      </div>
      <div className="cal-grid">
        {cells.map((cell, i) => {
          const isToday = cell.current && cell.day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          const events = cell.current ? (jobsByDate[cell.day] || []) : [];
          return (
            <div key={i} className={`cal-cell ${isToday ? "today" : ""} ${!cell.current ? "other-month" : ""}`}>
              <div className="cal-date" style={isToday ? { color: "var(--accent2)", fontWeight: 700 } : {}}>{cell.day}</div>
              {events.slice(0, 3).map(ev => (
                <div key={ev.id} className="cal-event" style={{ background: EVENT_COLORS[ev.status] + "22", color: EVENT_COLORS[ev.status] }}>
                  {ev.customer.split(" ")[0]} – {ev.type}
                </div>
              ))}
              {events.length > 3 && <div style={{ fontSize: 10, color: "var(--muted)" }}>+{events.length - 3} more</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── CUSTOMERS ─────────────────────────────────────────────────────────────────
function Customers({ data, setData }) {
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const filtered = data.customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.contact.toLowerCase().includes(search.toLowerCase())
  );

  function openNew() {
    setForm({ name: "", contact: "", email: "", phone: "", address: "", notes: "" });
    setModal("new");
  }
  function openEdit(c) { setForm({...c}); setModal("edit"); }
  function saveNew() {
    setData(d => ({ ...d, customers: [...d.customers, { ...form, id: Date.now(), jobs: 0, total: 0 }] }));
    setModal(null);
  }
  function saveEdit() {
    setData(d => ({ ...d, customers: d.customers.map(c => c.id === form.id ? form : c) }));
    setModal(null);
  }
  function del(id) { setData(d => ({ ...d, customers: d.customers.filter(c => c.id !== id) })); }

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <div className="search-wrap" style={{ flex: 1 }}>
          <span className="search-icon">🔍</span>
          <input placeholder="Search customers…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ New Customer</button>
      </div>

      <div className="three-col">
        {filtered.map(c => (
          <div key={c.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 15 }}>{c.name}</div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>{c.contact}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => del(c.id)}>✕</button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", display: "flex", flexDirection: "column", gap: 3 }}>
              <span>✉ {c.email}</span>
              <span>📞 {c.phone}</span>
              <span>📍 {c.address}</span>
            </div>
            <div style={{ display: "flex", gap: 12, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: "var(--accent2)" }}>{c.jobs}</div>
                <div style={{ fontSize: 10, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>JOBS</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>{fmt$(c.total)}</div>
                <div style={{ fontSize: 10, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>TOTAL</div>
              </div>
              {c.notes && <div style={{ fontSize: 11, color: "var(--muted)", fontStyle: "italic", marginLeft: "auto", maxWidth: 120, textAlign: "right" }}>{c.notes}</div>}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">{modal === "new" ? "New Customer" : "Edit Customer"}</div>
            <div className="form-grid">
              <div className="form-group">
                <label>Company Name</label>
                <input value={form.name} onChange={e => F("name", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Contact Person</label>
                <input value={form.contact} onChange={e => F("contact", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => F("email", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input value={form.phone} onChange={e => F("phone", e.target.value)} />
              </div>
              <div className="form-group full">
                <label>Address</label>
                <input value={form.address} onChange={e => F("address", e.target.value)} />
              </div>
              <div className="form-group full">
                <label>Notes</label>
                <textarea value={form.notes} onChange={e => F("notes", e.target.value)} />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === "new" ? saveNew : saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── INVENTORY ─────────────────────────────────────────────────────────────────
function Inventory({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  function openNew() {
    setForm({ name: "", supplier: "", slabs: "", sqft: "", cost: "", sellPrice: "", location: "", reorder: "" });
    setModal("new");
  }
  function openEdit(i) { setForm({...i}); setModal("edit"); }
  function saveNew() {
    const item = { ...form, id: Date.now(), slabs: +form.slabs, sqft: +form.sqft, cost: +form.cost, sellPrice: +form.sellPrice, reorder: +form.reorder };
    setData(d => ({ ...d, inventory: [...d.inventory, item] }));
    setModal(null);
  }
  function saveEdit() {
    setData(d => ({ ...d, inventory: d.inventory.map(i => i.id === form.id ? { ...form, slabs: +form.slabs, sqft: +form.sqft, cost: +form.cost, sellPrice: +form.sellPrice, reorder: +form.reorder } : i) }));
    setModal(null);
  }
  function del(id) { setData(d => ({ ...d, inventory: d.inventory.filter(i => i.id !== id) })); }

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const totalValue = data.inventory.reduce((s, i) => s + i.slabs * i.cost, 0);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--muted)" }}>
          Total inventory value: <span style={{ color: "var(--accent)", fontWeight: 700 }}>{fmt$(totalValue)}</span>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Add Material</button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Material</th><th>Supplier</th><th>Slabs</th><th>Sq Ft</th><th>Cost/sqft</th><th>Sell/sqft</th><th>Margin</th><th>Location</th><th>Alert</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.inventory.map(i => {
                const margin = Math.round(((i.sellPrice - i.cost) / i.sellPrice) * 100);
                const low = i.slabs <= i.reorder;
                return (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 500 }}>{i.name}</td>
                    <td style={{ color: "var(--muted)", fontSize: 12 }}>{i.supplier}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{i.slabs}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{i.sqft.toLocaleString()}</td>
                    <td style={{ fontFamily: "var(--font-mono)", color: "var(--muted)" }}>{fmt$(i.cost)}</td>
                    <td style={{ fontFamily: "var(--font-mono)", color: "var(--accent)" }}>{fmt$(i.sellPrice)}</td>
                    <td>
                      <span style={{ fontFamily: "var(--font-mono)", color: margin > 40 ? "var(--success)" : "var(--warn)" }}>{margin}%</span>
                    </td>
                    <td style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>{i.location}</td>
                    <td>{low ? <span className="badge badge-red">Low</span> : <span className="badge badge-green">OK</span>}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(i)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(i.id)}>✕</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">{modal === "new" ? "Add Material" : "Edit Material"}</div>
            <div className="form-grid">
              {[["name","Material Name"],["supplier","Supplier"],["slabs","Slabs","number"],["sqft","Total Sq Ft","number"],["cost","Cost / sq ft ($)","number"],["sellPrice","Sell Price / sq ft ($)","number"],["location","Warehouse Location"],["reorder","Reorder Alert (slabs)","number"]].map(([k, lbl, type]) => (
                <div key={k} className="form-group">
                  <label>{lbl}</label>
                  <input type={type || "text"} value={form[k] || ""} onChange={e => F(k, e.target.value)} />
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === "new" ? saveNew : saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── QUOTES ────────────────────────────────────────────────────────────────────
function Quotes({ data, setData }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});

  const EDGE_PROFILES = ["Eased", "Bevel", "Bullnose", "Ogee", "Waterfall", "Miter"];

  function openNew() {
    setForm({ customer: "", material: "", sqft: "", edgeProfile: "Eased", sinks: 0, fabrication: 15, install: 8 });
    setModal(true);
  }

  const mat = data.inventory.find(i => i.name === form.material);
  const materialCost = mat ? (form.sqft || 0) * mat.sellPrice : 0;
  const fabricCost = (form.sqft || 0) * (form.fabrication || 0);
  const installCost = (form.sqft || 0) * (form.install || 0);
  const sinkCost = (form.sinks || 0) * 150;
  const total = materialCost + fabricCost + installCost + sinkCost;

  function saveQuote() {
    const q = {
      id: "Q-" + (2044 + data.quotes.length),
      customer: form.customer, date: new Date().toISOString().split("T")[0],
      material: form.material, sqft: +form.sqft,
      edgeProfile: form.edgeProfile, sinks: +form.sinks,
      total: Math.round(total), status: "Draft"
    };
    setData(d => ({ ...d, quotes: [...d.quotes, q] }));
    setModal(false);
  }

  function updateStatus(id, status) {
    setData(d => ({ ...d, quotes: d.quotes.map(q => q.id === id ? { ...q, status } : q) }));
  }

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={openNew}>+ New Quote</button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Quote #</th><th>Customer</th><th>Date</th><th>Material</th><th>Sq Ft</th><th>Edge</th><th>Sinks</th><th>Total</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {data.quotes.map(q => (
                <tr key={q.id}>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--accent)", fontSize: 12 }}>{q.id}</td>
                  <td style={{ fontWeight: 500 }}>{q.customer}</td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)" }}>{q.date}</td>
                  <td style={{ fontSize: 12 }}>{q.material}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{q.sqft}</td>
                  <td style={{ fontSize: 12 }}>{q.edgeProfile}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{q.sinks}</td>
                  <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--accent)" }}>{fmt$(q.total)}</td>
                  <td><Badge status={q.status === "Approved" ? "Completed" : q.status === "Pending" ? "Scheduled" : "Quoted"} /></td>
                  <td>
                    <select value={q.status} onChange={e => updateStatus(q.id, e.target.value)} style={{ width: 100, padding: "4px 8px", fontSize: 12 }}>
                      <option>Draft</option><option>Pending</option><option>Approved</option><option>Rejected</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 620 }}>
            <div className="modal-title">Build a Quote</div>
            <div className="form-grid">
              <div className="form-group">
                <label>Customer</label>
                <select value={form.customer} onChange={e => F("customer", e.target.value)}>
                  <option value="">— Select —</option>
                  {data.customers.map(c => <option key={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Material</label>
                <select value={form.material} onChange={e => F("material", e.target.value)}>
                  <option value="">— Select —</option>
                  {data.inventory.map(i => <option key={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Square Feet</label>
                <input type="number" value={form.sqft} onChange={e => F("sqft", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Edge Profile</label>
                <select value={form.edgeProfile} onChange={e => F("edgeProfile", e.target.value)}>
                  {EDGE_PROFILES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Sink Cutouts</label>
                <input type="number" min="0" value={form.sinks} onChange={e => F("sinks", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Fabrication ($/sqft)</label>
                <input type="number" value={form.fabrication} onChange={e => F("fabrication", e.target.value)} />
              </div>
              <div className="form-group">
                <label>Install ($/sqft)</label>
                <input type="number" value={form.install} onChange={e => F("install", e.target.value)} />
              </div>
            </div>

            {form.sqft > 0 && (
              <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: 16, marginTop: 16 }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginBottom: 10, letterSpacing: 1 }}>QUOTE BREAKDOWN</div>
                {[["Material", materialCost], ["Fabrication", fabricCost], ["Installation", installCost], ["Sink Cutouts", sinkCost]].map(([k, v]) => v > 0 && (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                    <span style={{ color: "var(--muted)" }}>{k}</span>
                    <span style={{ fontFamily: "var(--font-mono)" }}>{fmt$(v)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 10, marginTop: 6 }}>
                  <span style={{ fontWeight: 700, fontFamily: "var(--font-head)" }}>Total</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>{fmt$(total)}</span>
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveQuote} disabled={!form.customer || !form.material || !form.sqft}>Save Quote</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── COUNTER DRAW ─────────────────────────────────────────────────────────────
const SCALE = 4; // pixels per inch (24px = 6" at scale)
const GRID = 6;  // snap to 6-inch grid
const EDGE_TYPES = ["Finished", "Unfinished", "Appliance", "Wall"];
const EDGE_COLORS = { Finished: "#5c8fff", Unfinished: "#7a7f8a", Appliance: "#f0a04b", Wall: "#4ecf8c" };
const CUTOUT_SIZES = {
  "Single Sink": { w: 25, h: 18 },
  "Double Sink": { w: 33, h: 18 },
  "Farm Sink": { w: 30, h: 20 },
  "Cooktop": { w: 30, h: 21 },
  "Custom": { w: 18, h: 14 },
};

function snapTo(v, grid = GRID) { return Math.round(v / (grid * SCALE)) * (grid * SCALE); }
function inToStr(px) { return (px / SCALE).toFixed(0) + '"'; }
function sqftFromPx(w, h) { return ((w / SCALE) * (h / SCALE)) / 144; }

function CounterDraw({ data }) {
  const canvasRef = useRef(null);
  const [pieces, setPieces] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tool, setTool] = useState("draw"); // draw | select | notch | cutout
  const [drawing, setDrawing] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [resizing, setResizing] = useState(null);
  const [material, setMaterial] = useState(data.inventory[0]?.name || "");
  const [customer, setCustomer] = useState("");
  const [cutoutType, setCutoutType] = useState("Single Sink");
  const [splashEdges, setSplashEdges] = useState({}); // pieceId -> { top|bottom|left|right: inches }
  const [edgeTypes, setEdgeTypes] = useState({});     // pieceId_side -> type
  const [notches, setNotches] = useState([]);         // { pieceId, side, offset, size }
  const [cutouts, setCutouts] = useState([]);         // { id, pieceId, x, y, w, h, type }
  const [showSlab, setShowSlab] = useState(false);
  const [splashHeight, setSplashHeight] = useState(4);
  const nextId = useRef(1);

  // ── Mouse handlers ──────────────────────────────────────────────────────────
  function getPos(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    const pos = getPos(e);

    if (tool === "draw") {
      const sx = snapTo(pos.x); const sy = snapTo(pos.y);
      setDrawing({ x: sx, y: sy, w: 0, h: 0, startX: sx, startY: sy });
      setSelected(null);
    } else if (tool === "select") {
      // check piece hit
      const hit = [...pieces].reverse().find(p =>
        pos.x >= p.x && pos.x <= p.x + p.w && pos.y >= p.y && pos.y <= p.y + p.h
      );
      if (hit) {
        setSelected(hit.id);
        setDragging({ pieceId: hit.id, ox: pos.x - hit.x, oy: pos.y - hit.y });
      } else {
        setSelected(null);
      }
    } else if (tool === "cutout") {
      const hit = pieces.find(p =>
        pos.x >= p.x && pos.x <= p.x + p.w && pos.y >= p.y && pos.y <= p.y + p.h
      );
      if (hit) {
        const sz = CUTOUT_SIZES[cutoutType];
        const cw = sz.w * SCALE; const ch = sz.h * SCALE;
        const cx = snapTo(pos.x - cw / 2); const cy = snapTo(pos.y - ch / 2);
        setCutouts(cs => [...cs, { id: nextId.current++, pieceId: hit.id, x: cx - hit.x, y: cy - hit.y, w: cw, h: ch, type: cutoutType }]);
      }
    }
  }

  function onMouseMove(e) {
    const pos = getPos(e);
    if (drawing) {
      const sx = drawing.startX; const sy = drawing.startY;
      const ex = snapTo(pos.x); const ey = snapTo(pos.y);
      setDrawing(d => ({ ...d, x: Math.min(sx, ex), y: Math.min(sy, ey), w: Math.abs(ex - sx), h: Math.abs(ey - sy) }));
    }
    if (dragging) {
      const nx = snapTo(pos.x - dragging.ox); const ny = snapTo(pos.y - dragging.oy);
      setPieces(ps => ps.map(p => p.id === dragging.pieceId ? { ...p, x: nx, y: ny } : p));
    }
    if (resizing) {
      const nw = Math.max(GRID * SCALE, snapTo(pos.x - resizing.ox));
      const nh = Math.max(GRID * SCALE, snapTo(pos.y - resizing.oy));
      setPieces(ps => ps.map(p => p.id === resizing.pieceId ? { ...p, w: nw, h: nh } : p));
    }
  }

  function onMouseUp(e) {
    if (drawing && drawing.w > GRID * SCALE && drawing.h > GRID * SCALE) {
      const id = nextId.current++;
      setPieces(ps => [...ps, { id, x: drawing.x, y: drawing.y, w: drawing.w, h: drawing.h, label: `Piece ${ps.length + 1}` }]);
      setSelected(id);
    }
    setDrawing(null);
    setDragging(null);
    setResizing(null);
  }

  function startResize(e, pieceId) {
    e.stopPropagation();
    const piece = pieces.find(p => p.id === pieceId);
    setResizing({ pieceId, ox: piece.x, oy: piece.y });
  }

  function deletePiece(id) {
    setPieces(ps => ps.filter(p => p.id !== id));
    setCutouts(cs => cs.filter(c => c.pieceId !== id));
    if (selected === id) setSelected(null);
  }

  function toggleSplash(pieceId, side) {
    setSplashEdges(se => {
      const key = `${pieceId}_${side}`;
      const cur = se[key];
      return cur ? { ...se, [key]: undefined } : { ...se, [key]: splashHeight };
    });
  }

  function cycleEdge(pieceId, side) {
    const key = `${pieceId}_${side}`;
    const cur = edgeTypes[key] || "Finished";
    const idx = EDGE_TYPES.indexOf(cur);
    setEdgeTypes(et => ({ ...et, [key]: EDGE_TYPES[(idx + 1) % EDGE_TYPES.length] }));
  }

  // ── Calculations ────────────────────────────────────────────────────────────
  const mat = data.inventory.find(i => i.name === material);
  const matPrice = mat?.sellPrice || 0;
  const fabRate = 15;
  const installRate = 8;
  const splashRate = 12;

  const totalSqft = pieces.reduce((s, p) => s + sqftFromPx(p.w, p.h), 0);
  const splashLinFt = Object.entries(splashEdges).filter(([, v]) => v).length * 2;
  const sinkCount = cutouts.filter(c => c.type.includes("Sink")).length;
  const cooktopCount = cutouts.filter(c => c.type === "Cooktop").length;

  const materialCost = totalSqft * matPrice;
  const fabCost = totalSqft * fabRate;
  const installCost = totalSqft * installRate;
  const splashCost = splashLinFt * splashRate;
  const cutoutCost = (sinkCount * 150) + (cooktopCount * 120);
  const grandTotal = materialCost + fabCost + installCost + splashCost + cutoutCost;

  const selPiece = pieces.find(p => p.id === selected);
  const selCutouts = cutouts.filter(c => c.pieceId === selected);

  // ── Slab layout ──────────────────────────────────────────────────────────────
  const SLAB_W = 126; const SLAB_H = 63; // standard 10.5' x 5.25' slab in inches
  const SLAB_SCALE = 1.8;
  function SlabLayout() {
    const slabPx = { w: SLAB_W * SLAB_SCALE, h: SLAB_H * SLAB_SCALE };
    const placed = []; let slabIdx = 0; let offsetX = 10; let offsetY = 10;
    const colors = ["#5c8fff","#e8c97a","#4ecf8c","#f0a04b","#ff5f5f","#b48eff"];
    const layout = pieces.map((p, i) => {
      const pw = (p.w / SCALE) * SLAB_SCALE;
      const ph = (p.h / SCALE) * SLAB_SCALE;
      if (offsetX + pw > slabPx.w - 10) { offsetX = 10; offsetY += ph + 8; }
      if (offsetY + ph > slabPx.h - 10) { slabIdx++; offsetX = 10; offsetY = 10; }
      const item = { ...p, pw, ph, sx: offsetX, sy: offsetY, slab: slabIdx, color: colors[i % colors.length] };
      offsetX += pw + 8;
      return item;
    });
    const numSlabs = slabIdx + (pieces.length > 0 ? 1 : 0);
    return (
      <div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12, fontFamily: "var(--font-mono)" }}>
          EST. SLABS NEEDED: <span style={{ color: "var(--accent)", fontWeight: 700 }}>{numSlabs}</span>
        </div>
        {Array.from({ length: numSlabs }).map((_, si) => (
          <div key={si} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6, fontFamily: "var(--font-mono)" }}>SLAB {si + 1} — 10.5' × 5.25'</div>
            <div style={{ position: "relative", width: slabPx.w, height: slabPx.h, background: "#2a2418", border: "2px solid #5a4a30", borderRadius: 6, overflow: "hidden" }}>
              {/* grain lines */}
              {Array.from({ length: 8 }).map((_, gi) => (
                <div key={gi} style={{ position: "absolute", top: 0, bottom: 0, left: `${gi * 14}%`, width: 1, background: "rgba(255,255,255,0.03)" }} />
              ))}
              {layout.filter(l => l.slab === si).map(l => (
                <div key={l.id} style={{
                  position: "absolute", left: l.sx, top: l.sy, width: l.pw, height: l.ph,
                  background: l.color + "33", border: `2px solid ${l.color}`, borderRadius: 3,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontFamily: "var(--font-mono)", color: l.color
                }}>
                  {l.label}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const SIDES = ["top","right","bottom","left"];
  const SIDE_LABELS = { top: "Back", right: "Right", bottom: "Front", left: "Left" };

  return (
    <div style={{ margin: "-28px", height: "calc(100vh - 57px)", display: "flex", flexDirection: "column" }}>
      {/* Toolbar */}
      <div className="cd-toolbar">
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginRight: 4 }}>TOOL:</span>
        {[
          { key: "draw", label: "✏ Draw", tip: "Drag to draw a countertop piece" },
          { key: "select", label: "↖ Select", tip: "Click to select & move pieces" },
          { key: "cutout", label: "⊟ Cutout", tip: "Click a piece to add a sink/cooktop" },
        ].map(t => (
          <button key={t.key} title={t.tip} className={`cd-tool-btn ${tool === t.key ? "active" : ""}`} onClick={() => setTool(t.key)}>{t.label}</button>
        ))}
        <div style={{ width: 1, background: "var(--border)", margin: "0 4px", alignSelf: "stretch" }} />
        {tool === "cutout" && (
          <select value={cutoutType} onChange={e => setCutoutType(e.target.value)} style={{ padding: "5px 8px", fontSize: 12, borderRadius: 7 }}>
            {Object.keys(CUTOUT_SIZES).map(k => <option key={k}>{k}</option>)}
          </select>
        )}
        <select value={material} onChange={e => setMaterial(e.target.value)} style={{ padding: "5px 8px", fontSize: 12, borderRadius: 7 }}>
          {data.inventory.map(i => <option key={i.id}>{i.name}</option>)}
        </select>
        <select value={customer} onChange={e => setCustomer(e.target.value)} style={{ padding: "5px 8px", fontSize: 12, borderRadius: 7 }}>
          <option value="">— Customer —</option>
          {data.customers.map(c => <option key={c.id}>{c.name}</option>)}
        </select>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button className="cd-tool-btn" onClick={() => { setPieces([]); setCutouts([]); setSelected(null); setSplashEdges({}); setEdgeTypes({}); }}>🗑 Clear</button>
          <button className={`cd-tool-btn ${showSlab ? "active" : ""}`} onClick={() => setShowSlab(s => !s)}>📐 Slab Layout</button>
        </div>
      </div>

      <div className="cd-layout">
        {/* Canvas */}
        <div
          ref={canvasRef}
          className={`cd-canvas-wrap ${tool === "select" ? "move-mode" : ""}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          {/* Hint */}
          {pieces.length === 0 && !drawing && (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>✏️</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 20, color: "var(--muted)" }}>Click & drag to draw a countertop piece</div>
              <div style={{ fontSize: 13, color: "var(--border)", marginTop: 8 }}>Draw multiple pieces for L-shapes, islands, and more</div>
            </div>
          )}

          {/* Ghost while drawing */}
          {drawing && drawing.w > 0 && (
            <div className="cd-piece drawing" style={{ left: drawing.x, top: drawing.y, width: drawing.w, height: drawing.h }}>
              <div className="cd-dim-label" style={{ bottom: -18, left: "50%", transform: "translateX(-50%)" }}>{inToStr(drawing.w)}</div>
              <div className="cd-dim-label" style={{ right: -32, top: "50%", transform: "translateY(-50%)" }}>{inToStr(drawing.h)}</div>
            </div>
          )}

          {/* Pieces */}
          {pieces.map(p => {
            const isSel = p.id === selected;
            const pCutouts = cutouts.filter(c => c.pieceId === p.id);
            const pSplash = SIDES.filter(s => splashEdges[`${p.id}_${s}`]);

            return (
              <div
                key={p.id}
                className={`cd-piece ${isSel ? "selected" : ""}`}
                style={{ left: p.x, top: p.y, width: p.w, height: p.h }}
                onClick={e => { e.stopPropagation(); if (tool === "select") { setSelected(p.id); } }}
                onMouseDown={e => { if (tool === "select") { e.stopPropagation(); setSelected(p.id); setDragging({ pieceId: p.id, ox: e.clientX - canvasRef.current.getBoundingClientRect().left - p.x, oy: e.clientY - canvasRef.current.getBoundingClientRect().top - p.y }); } }}
              >
                <span className="piece-label">{p.label}</span>

                {/* Dimension labels */}
                <div className="cd-dim-label" style={{ bottom: -18, left: "50%", transform: "translateX(-50%)" }}>{inToStr(p.w)}</div>
                <div className="cd-dim-label" style={{ right: -34, top: "50%", transform: "translateY(-50%)" }}>{inToStr(p.h)}</div>

                {/* Edge color indicators */}
                {SIDES.map(s => {
                  const key = `${p.id}_${s}`;
                  const type = edgeTypes[key] || "Finished";
                  const color = EDGE_COLORS[type];
                  const style = s === "top" ? { top: 0, left: 0, right: 0, height: 3 }
                    : s === "bottom" ? { bottom: 0, left: 0, right: 0, height: 3 }
                    : s === "left" ? { left: 0, top: 0, bottom: 0, width: 3 }
                    : { right: 0, top: 0, bottom: 0, width: 3 };
                  return <div key={s} style={{ position: "absolute", background: color, ...style }} />;
                })}

                {/* Splash indicators */}
                {pSplash.map(s => {
                  const sh = (splashEdges[`${p.id}_${s}`] || 4) * SCALE;
                  const style = s === "top" ? { top: -sh, left: 0, right: 0, height: sh }
                    : s === "bottom" ? { bottom: -sh, left: 0, right: 0, height: sh }
                    : s === "left" ? { left: -sh, top: 0, bottom: 0, width: sh }
                    : { right: -sh, top: 0, bottom: 0, width: sh };
                  return <div key={s} className="cd-splash-indicator" style={style} />;
                })}

                {/* Cutouts */}
                {pCutouts.map(c => (
                  <div key={c.id} className="cd-cutout" style={{ left: c.x, top: c.y, width: c.w, height: c.h }}>
                    {c.type === "Cooktop" ? "🔥" : "🚰"}
                  </div>
                ))}

                {/* Resize handle */}
                {isSel && (
                  <div
                    className="cd-handle"
                    style={{ bottom: -5, right: -5, transform: "none", cursor: "se-resize" }}
                    onMouseDown={e => { e.stopPropagation(); setResizing({ pieceId: p.id, ox: p.x, oy: p.y }); }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Right Panel */}
        <div className="cd-sidebar-right">

          {/* Selected piece controls */}
          {selPiece ? (
            <>
              <div className="cd-panel">
                <div className="cd-panel-title">Selected: {selPiece.label}</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 4 }}>Width</label>
                    <input type="number" value={Math.round(selPiece.w / SCALE)} onChange={e => setPieces(ps => ps.map(p => p.id === selPiece.id ? { ...p, w: snapTo(+e.target.value * SCALE) } : p))} style={{ width: "100%" }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 4 }}>Depth</label>
                    <input type="number" value={Math.round(selPiece.h / SCALE)} onChange={e => setPieces(ps => ps.map(p => p.id === selPiece.id ? { ...p, h: snapTo(+e.target.value * SCALE) } : p))} style={{ width: "100%" }} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  <input value={selPiece.label} onChange={e => setPieces(ps => ps.map(p => p.id === selPiece.id ? { ...p, label: e.target.value } : p))} placeholder="Label" style={{ flex: 1 }} />
                  <button className="btn btn-danger btn-sm" onClick={() => deletePiece(selPiece.id)}>✕</button>
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>
                  {sqftFromPx(selPiece.w, selPiece.h).toFixed(2)} sq ft
                </div>
              </div>

              {/* Edge types */}
              <div className="cd-panel">
                <div className="cd-panel-title">Edge Finishes</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {SIDES.map(s => {
                    const key = `${selPiece.id}_${s}`;
                    const type = edgeTypes[key] || "Finished";
                    return (
                      <div key={s} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        <span style={{ fontSize: 10, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>{SIDE_LABELS[s]}</span>
                        <button className="cd-edge-btn" style={{ borderColor: EDGE_COLORS[type], color: EDGE_COLORS[type] }} onClick={() => cycleEdge(selPiece.id, s)}>
                          {type}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Splash */}
              <div className="cd-panel">
                <div className="cd-panel-title">Backsplash</div>
                <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center" }}>
                  <label style={{ fontSize: 11, color: "var(--muted)" }}>Height (in)</label>
                  <input type="number" value={splashHeight} onChange={e => setSplashHeight(+e.target.value)} style={{ width: 60 }} min={2} max={18} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                  {SIDES.map(s => {
                    const key = `${selPiece.id}_${s}`;
                    const on = !!splashEdges[key];
                    return (
                      <button key={s} className="cd-edge-btn" onClick={() => toggleSplash(selPiece.id, s)} style={on ? { borderColor: "var(--success)", color: "var(--success)", background: "rgba(78,207,140,0.08)" } : {}}>
                        {on ? "✓" : "+"} {SIDE_LABELS[s]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cutouts on piece */}
              {selCutouts.length > 0 && (
                <div className="cd-panel">
                  <div className="cd-panel-title">Cutouts ({selCutouts.length})</div>
                  {selCutouts.map(c => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6, alignItems: "center" }}>
                      <span>{c.type === "Cooktop" ? "🔥" : "🚰"} {c.type}</span>
                      <button className="btn btn-danger btn-sm" onClick={() => setCutouts(cs => cs.filter(x => x.id !== c.id))}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="cd-panel" style={{ color: "var(--muted)", fontSize: 12, textAlign: "center", padding: 24 }}>
              {pieces.length === 0 ? "Draw a countertop piece to begin" : "Select a piece to edit its properties"}
            </div>
          )}

          {/* Slab layout */}
          {showSlab && pieces.length > 0 && (
            <div className="cd-panel">
              <div className="cd-panel-title">Slab Layout</div>
              <SlabLayout />
            </div>
          )}

          {/* Pricing */}
          <div className="cd-panel" style={{ marginTop: "auto" }}>
            <div className="cd-panel-title">Live Quote</div>
            <div className="cd-price-box">
              {[
                ["Material", `${totalSqft.toFixed(1)} sqft @ $${matPrice}/sqft`, materialCost],
                ["Fabrication", `${totalSqft.toFixed(1)} sqft @ $${fabRate}`, fabCost],
                ["Installation", `${totalSqft.toFixed(1)} sqft @ $${installRate}`, installCost],
                ...(splashLinFt > 0 ? [["Backsplash", `${splashLinFt} lin ft`, splashCost]] : []),
                ...(sinkCount > 0 ? [["Sink Cutouts", `${sinkCount} × $150`, sinkCount * 150]] : []),
                ...(cooktopCount > 0 ? [["Cooktop Cutouts", `${cooktopCount} × $120`, cooktopCount * 120]] : []),
              ].map(([label, sub, val]) => (
                <div key={label} className="cd-price-row">
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 12 }}>{label}</div>
                    <div style={{ fontSize: 10, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>{sub}</div>
                  </div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>${val.toFixed(0)}</div>
                </div>
              ))}
              <div className="cd-price-row total">
                <span>Total</span>
                <span style={{ color: "var(--accent)", fontFamily: "var(--font-mono)" }}>${grandTotal.toFixed(0)}</span>
              </div>
            </div>
            {customer && (
              <button className="btn btn-primary" style={{ width: "100%", marginTop: 10 }} onClick={() => alert(`Quote of $${grandTotal.toFixed(0)} saved for ${customer}!`)}>
                💾 Save Quote for {customer.split(" ")[0]}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── LEADS DASHBOARD ───────────────────────────────────────────────────────────
const DEMO_LEADS = [
  { id: "fb_001", source: "Facebook Ad", name: "Rachel Torres",   phone: "+15553219870", email: "rachel.t@email.com", interest: "Calacatta Marble", campaign: "Spring Kitchen Promo", receivedAt: new Date(Date.now() - 12 * 60000).toISOString(), status: "New" },
  { id: "ig_002", source: "Instagram Ad", name: "Brian Nguyen",   phone: "+15558874321", email: "b.nguyen@gmail.com", interest: "Quartzite", campaign: "Luxury Countertops IG", receivedAt: new Date(Date.now() - 45 * 60000).toISOString(), status: "Contacted" },
  { id: "gg_003", source: "Google Ads",   name: "Melissa Grant",  phone: "+15551239087", email: "mgrant@outlook.com", interest: "Carrara Marble", campaign: "Countertop Spring 2026", receivedAt: new Date(Date.now() - 2 * 3600000).toISOString(), status: "Quoted" },
  { id: "fb_004", source: "Facebook Ad", name: "Tom Weston",      phone: "+15556541230", email: "tom.w@email.com", interest: "Absolute Black Granite", campaign: "Spring Kitchen Promo", receivedAt: new Date(Date.now() - 5 * 3600000).toISOString(), status: "New" },
  { id: "ig_005", source: "Instagram Ad", name: "Priya Sharma",   phone: "+15557893210", email: "priya.s@gmail.com", interest: "White Macaubas", campaign: "Luxury Countertops IG", receivedAt: new Date(Date.now() - 8 * 3600000).toISOString(), status: "Won" },
  { id: "gg_006", source: "Google Ads",   name: "David Kim",      phone: "+15554560987", email: "dkim@business.com", interest: "Soapstone", campaign: "Local Fabricator 2026", receivedAt: new Date(Date.now() - 24 * 3600000).toISOString(), status: "Lost" },
  { id: "fb_007", source: "Facebook Ad", name: "Sandra O'Brien",  phone: "+15552340987", email: "sobrien@email.com", interest: "Quartzite", campaign: "Spring Kitchen Promo", receivedAt: new Date(Date.now() - 26 * 3600000).toISOString(), status: "Contacted" },
  { id: "gg_008", source: "Google Ads",   name: "James Patterson", phone: "+15559871234", email: "jpatterson@gmail.com", interest: "Calacatta Marble", campaign: "Countertop Spring 2026", receivedAt: new Date(Date.now() - 30 * 3600000).toISOString(), status: "Quoted" },
];

const LEAD_STATUSES = ["New", "Contacted", "Quoted", "Won", "Lost"];
const LEAD_STATUS_COLORS = { New: "badge-blue", Contacted: "badge-yellow", Quoted: "badge-gray", Won: "badge-green", Lost: "badge-red" };
const SOURCE_COLORS = { "Facebook Ad": "#1877f2", "Instagram Ad": "#e1306c", "Google Ads": "#34a853" };
const SOURCE_ICONS  = { "Facebook Ad": "f", "Instagram Ad": "📸", "Google Ads": "G" };

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (diff < 1)   return "just now";
  if (diff < 60)  return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

function Leads() {
  const [leads, setLeads] = useState(DEMO_LEADS);
  const [filter, setFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const filtered = leads.filter(l =>
    (filter === "All" || l.status === filter) &&
    (sourceFilter === "All" || l.source === sourceFilter) &&
    (l.name.toLowerCase().includes(search.toLowerCase()) ||
     l.email.toLowerCase().includes(search.toLowerCase()) ||
     l.phone.includes(search))
  );

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === "New").length,
    won: leads.filter(l => l.status === "Won").length,
    fb: leads.filter(l => l.source === "Facebook Ad").length,
    ig: leads.filter(l => l.source === "Instagram Ad").length,
    gg: leads.filter(l => l.source === "Google Ads").length,
  };

  function updateStatus(id, status) {
    setLeads(ls => ls.map(l => l.id === id ? { ...l, status } : l));
    if (selected?.id === id) setSelected(s => ({ ...s, status }));
  }

  const sel = selected ? leads.find(l => l.id === selected.id) : null;

  return (
    <div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 12, marginBottom: 20 }}>
        {[
          ["Total Leads", stats.total, "var(--text)"],
          ["New",         stats.new,   "var(--accent2)"],
          ["Won",         stats.won,   "var(--success)"],
          ["Facebook",    stats.fb,    "#1877f2"],
          ["Instagram",   stats.ig,    "#e1306c"],
          ["Google",      stats.gg,    "#34a853"],
        ].map(([label, val, color]) => (
          <div key={label} className="stat-card">
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ color, fontSize: 26 }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Webhook info banner */}
      <div style={{ background: "rgba(92,143,255,0.07)", border: "1px solid rgba(92,143,255,0.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 20 }}>📡</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Live lead capture active</div>
          <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>
            Meta: POST /webhook/meta &nbsp;|&nbsp; Google Ads: POST /webhook/google &nbsp;|&nbsp; Auto WhatsApp outreach enabled ✓
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <span className="badge badge-green">● Live</span>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <div className="search-wrap" style={{ flex: 1, minWidth: 180 }}>
          <span className="search-icon">🔍</span>
          <input placeholder="Search leads…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {["All", ...LEAD_STATUSES].map(s => (
            <button key={s} className={`btn btn-ghost btn-sm`} style={filter === s ? { borderColor: "var(--accent)", color: "var(--accent)" } : {}} onClick={() => setFilter(s)}>{s}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {["All", "Facebook Ad", "Instagram Ad", "Google Ads"].map(s => (
            <button key={s} className={`btn btn-ghost btn-sm`}
              style={sourceFilter === s ? { borderColor: SOURCE_COLORS[s] || "var(--accent)", color: SOURCE_COLORS[s] || "var(--accent)" } : {}}
              onClick={() => setSourceFilter(s)}>
              {s === "All" ? "All Sources" : s}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 16 }}>
        {/* Lead table */}
        <div className="card" style={{ flex: 1, padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Source</th><th>Name</th><th>Phone</th><th>Interest</th><th>Campaign</th><th>Received</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map(l => (
                  <tr key={l.id} style={{ cursor: "pointer" }} onClick={() => setSelected(l)}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 22, height: 22, borderRadius: "50%", background: SOURCE_COLORS[l.source] + "22", border: `1.5px solid ${SOURCE_COLORS[l.source]}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: SOURCE_COLORS[l.source], fontWeight: 700, flexShrink: 0 }}>{SOURCE_ICONS[l.source]}</span>
                        <span style={{ fontSize: 11, color: "var(--muted)" }}>{l.source}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{l.name}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{l.phone}</td>
                    <td style={{ fontSize: 12, color: "var(--muted)" }}>{l.interest || "—"}</td>
                    <td style={{ fontSize: 11, color: "var(--muted)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.campaign}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)" }}>{timeAgo(l.receivedAt)}</td>
                    <td><span className={`badge ${LEAD_STATUS_COLORS[l.status]}`}>{l.status}</span></td>
                    <td>
                      <select value={l.status} onChange={e => { e.stopPropagation(); updateStatus(l.id, e.target.value); }} onClick={e => e.stopPropagation()} style={{ width: 100, padding: "3px 6px", fontSize: 11 }}>
                        {LEAD_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>No leads found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        {sel && (
          <div className="card" style={{ width: 260, minWidth: 260, flexShrink: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 15 }}>{sel.name}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
              <span style={{ width: 28, height: 28, borderRadius: "50%", background: SOURCE_COLORS[sel.source] + "22", border: `2px solid ${SOURCE_COLORS[sel.source]}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: SOURCE_COLORS[sel.source], fontWeight: 700 }}>{SOURCE_ICONS[sel.source]}</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{sel.source}</span>
            </div>
            {[
              ["📞 Phone", sel.phone],
              ["✉️ Email", sel.email],
              ["🪨 Interest", sel.interest || "—"],
              ["📢 Campaign", sel.campaign],
              ["🕐 Received", timeAgo(sel.receivedAt)],
            ].map(([label, val]) => (
              <div key={label} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--muted)", marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 13 }}>{val}</div>
              </div>
            ))}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 4 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>Update Status</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {LEAD_STATUSES.map(s => (
                  <button key={s} className="btn btn-ghost btn-sm"
                    style={sel.status === s ? { borderColor: "var(--accent)", color: "var(--accent)", background: "rgba(232,201,122,0.07)" } : {}}
                    onClick={() => updateStatus(sel.id, s)}>{s}</button>
                ))}
              </div>
            </div>
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 12 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>Quick Actions</div>
              <a href={`https://wa.me/${sel.phone?.replace(/\D/g,"")}`} target="_blank" rel="noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", borderRadius: 8, background: "rgba(37,211,102,0.1)", border: "1px solid rgba(37,211,102,0.3)", color: "#25d366", fontSize: 12, textDecoration: "none", marginBottom: 6 }}>
                <span>💬</span> WhatsApp Lead
              </a>
              <a href={`tel:${sel.phone}`}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", borderRadius: 8, background: "rgba(92,143,255,0.08)", border: "1px solid rgba(92,143,255,0.25)", color: "var(--accent2)", fontSize: 12, textDecoration: "none" }}>
                <span>📞</span> Call Lead
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── APP SHELL ─────────────────────────────────────────────────────────────────
const VIEWS = [
  { key: "dashboard", label: "Dashboard", icon: "▦", section: "Overview" },
  { key: "leads",     label: "Ad Leads",  icon: "📡", section: "Marketing" },
  { key: "jobs", label: "Jobs", icon: "⚒", section: "Operations" },
  { key: "calendar", label: "Calendar", icon: "📅", section: "Operations" },
  { key: "counterdraw", label: "CounterDraw", icon: "✏️", section: "Design" },
  { key: "quotes", label: "Quotes", icon: "📋", section: "Sales" },
  { key: "customers", label: "Customers", icon: "👥", section: "Sales" },
  { key: "inventory", label: "Inventory", icon: "🗄", section: "Stock" },
];

export default function App() {
  const [view, setView] = useState("dashboard");
  const [data, setData] = useState(INITIAL);
  const [apiMode, setApiMode] = useState(false); // true when backend is reachable
  const [stats, setStats] = useState(null);

  // Try to load from backend API on mount
  useEffect(() => {
    Promise.all([
      API.get("/api/jobs"),
      API.get("/api/customers"),
      API.get("/api/inventory"),
      API.get("/api/quotes"),
      API.get("/api/leads"),
      API.get("/api/stats"),
    ]).then(([jobs, customers, inventory, quotes, leads, st]) => {
      setData({ jobs, customers, inventory, quotes });
      setStats(st);
      setApiMode(true);
    }).catch(() => {
      // Backend not running — use local INITIAL data (Artifact/demo mode)
      setApiMode(false);
    });
  }, []);

  // Refresh stats every 30s when in API mode
  useEffect(() => {
    if (!apiMode) return;
    const iv = setInterval(() => {
      API.get("/api/stats").then(setStats).catch(() => {});
      API.get("/api/leads").then(leads => setData(d => ({ ...d, leads }))).catch(() => {});
    }, 30000);
    return () => clearInterval(iv);
  }, [apiMode]);

  // Wrapped setData that also syncs to backend when in API mode
  function makeApi(resource) {
    return {
      add: async (item) => {
        if (apiMode) {
          const created = await API.post(`/api/${resource}`, item);
          setData(d => ({ ...d, [resource]: [...d[resource], created] }));
        } else {
          setData(d => ({ ...d, [resource]: [...d[resource], { ...item, id: Date.now() }] }));
        }
      },
      update: async (id, item) => {
        if (apiMode) {
          const updated = await API.patch(`/api/${resource}/${id}`, item);
          setData(d => ({ ...d, [resource]: d[resource].map(x => x.id === id ? updated : x) }));
        } else {
          setData(d => ({ ...d, [resource]: d[resource].map(x => x.id === id ? { ...x, ...item } : x) }));
        }
      },
      remove: async (id) => {
        if (apiMode) await API.delete(`/api/${resource}/${id}`);
        setData(d => ({ ...d, [resource]: d[resource].filter(x => x.id !== id) }));
      },
    };
  }

  const jobsApi      = makeApi("jobs");
  const customersApi = makeApi("customers");
  const inventoryApi = makeApi("inventory");

  const sections = [...new Set(VIEWS.map(v => v.section))];

  const titles = {
    dashboard: "Overview",
    leads:     "Ad Leads — Facebook, Instagram & Google",
    jobs:      "Job Management",
    calendar:  "Schedule Calendar",
    counterdraw: "CounterDraw — Draw & Quote",
    quotes:    "Quoting & Estimating",
    customers: "Customer Management",
    inventory: "Inventory Tracking",
  };

  return (
    <>
      <style>{CSS}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">Fab<span>Pro</span></div>
          {sections.map(sec => (
            <div key={sec} className="sidebar-section">
              <div className="sidebar-label">{sec}</div>
              {VIEWS.filter(v => v.section === sec).map(v => (
                <div key={v.key} className={`nav-item ${view === v.key ? "active" : ""}`} onClick={() => setView(v.key)}>
                  <span className="nav-icon">{v.icon}</span>
                  {v.label}
                </div>
              ))}
            </div>
          ))}
          <div style={{ padding: "16px 20px", marginTop: "auto", borderTop: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, color: apiMode ? "var(--success)" : "var(--muted)", fontFamily: "var(--font-mono)", display: "flex", alignItems: "center", gap: 5 }}>
              <span>{apiMode ? "●" : "○"}</span> {apiMode ? "Live API" : "Demo mode"}
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>FabPro v2.0</div>
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <div className="topbar-title">{titles[view]}</div>
            <div className="topbar-actions">
              {apiMode && stats && (
                <span style={{ fontSize: 12, color: "var(--success)", fontFamily: "var(--font-mono)" }}>
                  {stats.leadsNew} new leads
                </span>
              )}
              <span style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>
                {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
              </span>
            </div>
          </div>

          <div className="content" style={view === "counterdraw" ? { padding: 0 } : {}}>
            {view === "dashboard" && <Dashboard data={data} stats={stats} />}
            {view === "leads"     && <Leads apiMode={apiMode} />}
            {view === "jobs"      && <Jobs data={data} setData={setData} api={jobsApi} />}
            {view === "calendar"  && <Calendar data={data} />}
            {view === "counterdraw" && <CounterDraw data={data} />}
            {view === "quotes"    && <Quotes data={data} setData={setData} apiMode={apiMode} />}
            {view === "customers" && <Customers data={data} setData={setData} api={customersApi} />}
            {view === "inventory" && <Inventory data={data} setData={setData} api={inventoryApi} />}
          </div>
        </main>
      </div>
    </>
  );
}
