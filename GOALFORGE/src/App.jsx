import { useState, useEffect, useRef } from "react";

// ─── THEME & GLOBALS ────────────────────────────────────────────────────────
const ORANGE = "#FF6B00";
const ORANGE_LIGHT = "#FF8C33";
const ORANGE_PALE = "#FFF3E8";
const DARK = "#0F0F0F";
const SURFACE = "#1A1A1A";
const SURFACE2 = "#242424";
const BORDER = "#2E2E2E";
const TEXT = "#F5F5F5";
const MUTED = "#888";
const GREEN = "#22C55E";
const RED = "#EF4444";
const YELLOW = "#F59E0B";
const BLUE = "#3B82F6";

// ─── CHECK-IN SCHEDULE ──────────────────────────────────────────────────────
const CHECK_IN_SCHEDULE = [
  { period: "Phase 1 — Goal Setting", opens: "1st May", action: "Goal Creation, Submission & Approval", quarter: "goal_setting" },
  { period: "Q1 Check-in", opens: "July", action: "Progress Update — Planned vs. Actual", quarter: "q1" },
  { period: "Q2 Check-in", opens: "October", action: "Progress Update — Planned vs. Actual", quarter: "q2" },
  { period: "Q3 Check-in", opens: "January", action: "Progress Update — Planned vs. Actual", quarter: "q3" },
  { period: "Q4 / Annual", opens: "March / April", action: "Final Achievement Capture", quarter: "q4" },
];

const THRUST_AREAS = ["Sales & Revenue", "Cost Optimisation", "Customer Experience", "People & Culture", "Operations", "Product & Innovation", "Safety & Compliance", "Digital Transformation"];
const UOM_TYPES = ["Numeric (Min – Higher is better)", "Numeric (Max – Lower is better)", "Timeline (Date-based)", "Zero-based (Zero = Success)"];
const STATUSES = ["Not Started", "On Track", "Completed"];

// ─── INITIAL DATA ───────────────────────────────────────────────────────────
const INIT_GOALS = [
  { id: 1, employeeId: "emp1", thrustArea: "Sales & Revenue", title: "Increase Q3 Revenue", description: "Grow revenue by 20% YoY", uom: "Numeric (Min – Higher is better)", target: "120", weightage: 30, status: "approved", achievement: "105", progressStatus: "On Track", checkInComment: "", locked: true, isShared: false, sharedFrom: null },
  { id: 2, employeeId: "emp1", thrustArea: "Customer Experience", title: "Improve NPS Score", description: "Raise NPS from 42 to 60", uom: "Numeric (Min – Higher is better)", target: "60", weightage: 25, status: "approved", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: true, isShared: false, sharedFrom: null },
  { id: 3, employeeId: "emp1", thrustArea: "People & Culture", title: "Complete Leadership Training", description: "Finish all 5 modules", uom: "Timeline (Date-based)", target: "2025-09-30", weightage: 20, status: "approved", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: true, isShared: false, sharedFrom: null },
  { id: 4, employeeId: "emp1", thrustArea: "Safety & Compliance", title: "Zero Safety Incidents", description: "Maintain zero reportable safety events", uom: "Zero-based (Zero = Success)", target: "0", weightage: 25, status: "pending", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: false, isShared: false, sharedFrom: null },
  { id: 5, employeeId: "emp2", thrustArea: "Operations", title: "Reduce TAT by 15%", description: "Turnaround time reduction", uom: "Numeric (Max – Lower is better)", target: "5", weightage: 40, status: "approved", achievement: "4.2", progressStatus: "On Track", checkInComment: "Good progress", locked: true, isShared: false, sharedFrom: null },
  { id: 6, employeeId: "emp2", thrustArea: "Cost Optimisation", title: "Cut Operational Costs", description: "Reduce costs by 10%", uom: "Numeric (Min – Higher is better)", target: "10", weightage: 35, status: "pending", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: false, isShared: false, sharedFrom: null },
  { id: 7, employeeId: "emp2", thrustArea: "Digital Transformation", title: "ERP Migration", description: "Complete ERP module migration", uom: "Timeline (Date-based)", target: "2025-12-31", weightage: 25, status: "returned", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: false, isShared: false, sharedFrom: null },
];

const USERS = {
  emp1: { name: "Priya Sharma", role: "employee", managerId: "mgr1", dept: "Sales", avatar: "PS" },
  emp2: { name: "Rahul Mehta", role: "employee", managerId: "mgr1", dept: "Operations", avatar: "RM" },
  emp3: { name: "Ananya Singh", role: "employee", managerId: "mgr1", dept: "Product", avatar: "AS" },
  mgr1: { name: "Vikram Nair", role: "manager", managerId: null, dept: "Leadership", avatar: "VN" },
  admin1: { name: "HR Admin", role: "admin", managerId: null, dept: "HR", avatar: "HR" },
};

const AUDIT_LOG_INIT = [
  { id: 1, timestamp: "2025-05-01 09:15", user: "Priya Sharma", action: "Goal Created", detail: "Increase Q3 Revenue", goalId: 1 },
  { id: 2, timestamp: "2025-05-02 11:30", user: "Vikram Nair", action: "Goal Approved", detail: "Increase Q3 Revenue", goalId: 1 },
  { id: 3, timestamp: "2025-05-03 14:00", user: "Vikram Nair", action: "Goal Approved", detail: "Improve NPS Score", goalId: 2 },
];

// ─── SCORE COMPUTATION ───────────────────────────────────────────────────────
function computeScore(goal) {
  if (!goal.achievement || goal.achievement === "") return null;
  const uom = goal.uom;
  if (uom.includes("Min")) {
    return Math.min((parseFloat(goal.achievement) / parseFloat(goal.target)) * 100, 150);
  } else if (uom.includes("Max")) {
    return Math.min((parseFloat(goal.target) / parseFloat(goal.achievement)) * 100, 150);
  } else if (uom.includes("Timeline")) {
    const deadline = new Date(goal.target);
    const completion = new Date(goal.achievement);
    if (completion <= deadline) return 100;
    const diff = (completion - deadline) / (1000 * 60 * 60 * 24);
    return Math.max(100 - diff * 2, 0);
  } else if (uom.includes("Zero")) {
    return parseFloat(goal.achievement) === 0 ? 100 : 0;
  }
  return null;
}

// ─── STYLES ─────────────────────────────────────────────────────────────────
const S = {
  app: { display: "flex", height: "100vh", background: DARK, color: TEXT, fontFamily: "'DM Sans', sans-serif", overflow: "hidden" },
  sidebar: { width: 240, background: SURFACE, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", flexShrink: 0 },
  sidebarLogo: { padding: "24px 20px 16px", borderBottom: `1px solid ${BORDER}` },
  logoMark: { display: "flex", alignItems: "center", gap: 10, marginBottom: 4 },
  logoAtom: { width: 32, height: 32, background: ORANGE, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, color: "#fff", fontFamily: "'DM Serif Display', serif" },
  logoText: { fontSize: 18, fontWeight: 700, letterSpacing: -0.5, color: TEXT, fontFamily: "'DM Serif Display', serif" },
  logoSub: { fontSize: 11, color: MUTED, letterSpacing: 0.5, textTransform: "uppercase" },
  nav: { flex: 1, padding: "12px 0", overflowY: "auto" },
  navSection: { padding: "8px 16px 4px", fontSize: 10, color: MUTED, letterSpacing: 1, textTransform: "uppercase" },
  navItem: (active) => ({ display: "flex", alignItems: "center", gap: 10, padding: "9px 16px", cursor: "pointer", borderRadius: 6, margin: "1px 8px", background: active ? `${ORANGE}18` : "transparent", color: active ? ORANGE : "#CCC", fontSize: 13, fontWeight: active ? 600 : 400, transition: "all 0.15s", borderLeft: active ? `3px solid ${ORANGE}` : "3px solid transparent" }),
  roleSwitch: { padding: "12px", borderTop: `1px solid ${BORDER}` },
  roleSwitchLabel: { fontSize: 10, color: MUTED, marginBottom: 6, letterSpacing: 0.5, textTransform: "uppercase" },
  roleBtn: (active) => ({ display: "block", width: "100%", padding: "7px 10px", marginBottom: 4, background: active ? ORANGE : SURFACE2, color: active ? "#fff" : MUTED, border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: active ? 600 : 400, textAlign: "left", transition: "all 0.15s" }),
  main: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  topbar: { height: 56, borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", background: SURFACE, flexShrink: 0 },
  topbarLeft: { display: "flex", alignItems: "center", gap: 12 },
  pageTitle: { fontSize: 16, fontWeight: 600 },
  breadcrumb: { fontSize: 12, color: MUTED },
  avatar: { width: 32, height: 32, background: ORANGE, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff" },
  content: { flex: 1, overflowY: "auto", padding: 24 },
  card: { background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 20, marginBottom: 16 },
  cardTitle: { fontSize: 14, fontWeight: 600, marginBottom: 16, color: TEXT },
  btn: (variant = "primary", size = "md") => ({
    padding: size === "sm" ? "5px 12px" : "9px 18px",
    borderRadius: 7,
    border: "none",
    cursor: "pointer",
    fontSize: size === "sm" ? 12 : 13,
    fontWeight: 600,
    background: variant === "primary" ? ORANGE : variant === "danger" ? RED : variant === "success" ? GREEN : variant === "ghost" ? "transparent" : SURFACE2,
    color: variant === "ghost" ? MUTED : "#fff",
    transition: "all 0.15s",
    outline: "none",
  }),
  input: { background: SURFACE2, border: `1px solid ${BORDER}`, borderRadius: 7, padding: "8px 12px", color: TEXT, fontSize: 13, width: "100%", outline: "none", fontFamily: "'DM Sans', sans-serif" },
  select: { background: SURFACE2, border: `1px solid ${BORDER}`, borderRadius: 7, padding: "8px 12px", color: TEXT, fontSize: 13, width: "100%", outline: "none", fontFamily: "'DM Sans', sans-serif" },
  label: { fontSize: 12, color: MUTED, marginBottom: 4, display: "block" },
  badge: (color) => ({ display: "inline-block", padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: `${color}22`, color: color }),
  row: { display: "flex", gap: 12, alignItems: "center" },
  col: { display: "flex", flexDirection: "column", gap: 4 },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 },
  statCard: { background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 20 },
  statNum: { fontSize: 32, fontWeight: 700, color: ORANGE, fontFamily: "'DM Serif Display', serif" },
  statLabel: { fontSize: 12, color: MUTED, marginTop: 2 },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { padding: "10px 12px", textAlign: "left", color: MUTED, fontSize: 11, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", borderBottom: `1px solid ${BORDER}` },
  td: { padding: "11px 12px", borderBottom: `1px solid ${BORDER}20`, verticalAlign: "middle" },
  modal: { position: "fixed", inset: 0, background: "#000A", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 },
  modalBox: { background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 28, width: 580, maxWidth: "95vw", maxHeight: "90vh", overflowY: "auto" },
  tag: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 4, fontSize: 11, background: SURFACE2, color: MUTED },
  aiBox: { background: `${ORANGE}12`, border: `1px solid ${ORANGE}30`, borderRadius: 10, padding: 14, marginTop: 10 },
  aiLabel: { fontSize: 11, color: ORANGE, fontWeight: 600, marginBottom: 8, display: "flex", alignItems: "center", gap: 4 },
  progress: (pct) => ({ height: 6, background: BORDER, borderRadius: 3, overflow: "hidden", position: "relative" }),
  progressBar: (pct, color) => ({ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.min(pct, 100)}%`, background: color || ORANGE, borderRadius: 3, transition: "width 0.4s" }),
};

// ─── ICON HELPERS ────────────────────────────────────────────────────────────
const Icon = ({ name, size = 14, color = "currentColor" }) => {
  const icons = {
    home: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z",
    goal: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
    check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    users: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
    chart: "M18 20V10M12 20V4M6 20v-6",
    settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z",
    ai: "M12 2a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2V4a2 2 0 012-2zM12 16a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2v-2a2 2 0 012-2zM4 12a2 2 0 012-2h2a2 2 0 010 4H6a2 2 0 01-2-2zM16 12a2 2 0 012-2h2a2 2 0 010 4h-2a2 2 0 01-2-2z",
    plus: "M12 5v14M5 12h14",
    edit: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
    trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
    lock: "M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4",
    unlock: "M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 019.9-1",
    share: "M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13",
    download: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3",
    bell: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
    clock: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2",
    log: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
    heat: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z",
    escalation: "M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
    refresh: "M1 4v6h6M23 20v-6h-6M20.49 9A9 9 0 005.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 013.51 15",
    trend: "M23 6l-9.5 9.5-5-5L1 18",
    pie: "M21.21 15.89A10 10 0 118 2.83M22 12A10 10 0 0012 2v10z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name] || icons.goal} />
    </svg>
  );
};

// ─── STATUS BADGE ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = { approved: [GREEN, "Approved"], pending: [YELLOW, "Pending"], returned: [RED, "Returned"], locked: [BLUE, "Locked"], "Not Started": [MUTED, "Not Started"], "On Track": [GREEN, "On Track"], Completed: [ORANGE, "Completed"] };
  const [c, l] = map[status] || [MUTED, status];
  return <span style={S.badge(c)}>{l}</span>;
}

// ─── AI SUGGESTION COMPONENT ─────────────────────────────────────────────────
function AISuggestButton({ goalTitle, onSuggest, loading, suggestion }) {
  return (
    <div>
      <button style={{ ...S.btn("ghost", "sm"), color: ORANGE, border: `1px solid ${ORANGE}40`, borderRadius: 6, display: "flex", alignItems: "center", gap: 6, marginTop: 6 }} onClick={onSuggest} disabled={loading || !goalTitle}>
        {loading ? "✨ Thinking..." : "✨ AI Suggest Thrust Area & UoM"}
      </button>
      {suggestion && (
        <div style={S.aiBox}>
          <div style={S.aiLabel}>✨ AI Recommendation</div>
          <div style={{ fontSize: 12, color: "#DDD", lineHeight: 1.6 }}>{suggestion}</div>
        </div>
      )}
    </div>
  );
}

// ─── NATURAL LANGUAGE CHECK-IN ────────────────────────────────────────────────
function NLCheckin({ onParse, loading, parsed }) {
  const [text, setText] = useState("");
  return (
    <div style={{ marginTop: 12 }}>
      <label style={S.label}>💬 Or describe in plain English</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input style={S.input} value={text} onChange={e => setText(e.target.value)} placeholder={'e.g. "Closed 14 deals, 112% of target"'} />
        <button style={{ ...S.btn("ghost", "sm"), color: ORANGE, border: `1px solid ${ORANGE}40`, whiteSpace: "nowrap" }} onClick={() => onParse(text)} disabled={loading || !text}>
          {loading ? "Parsing..." : "✨ Parse"}
        </button>
      </div>
      {parsed && (
        <div style={{ ...S.aiBox, marginTop: 8 }}>
          <div style={S.aiLabel}>✨ Parsed Achievement</div>
          <div style={{ fontSize: 12, color: "#DDD" }}>{parsed}</div>
        </div>
      )}
    </div>
  );
}

// ─── PROGRESS BAR ────────────────────────────────────────────────────────────
function ProgressBar({ pct, color }) {
  const c = pct >= 90 ? GREEN : pct >= 60 ? YELLOW : RED;
  return (
    <div style={S.progress(pct)}>
      <div style={S.progressBar(pct, color || c)} />
    </div>
  );
}

// ─── SCORE DISPLAY ────────────────────────────────────────────────────────────
function ScoreChip({ goal }) {
  const score = computeScore(goal);
  if (score === null) return <span style={{ color: MUTED, fontSize: 12 }}>—</span>;
  const color = score >= 90 ? GREEN : score >= 60 ? YELLOW : RED;
  return <span style={{ ...S.badge(color), fontSize: 12 }}>{score.toFixed(0)}%</span>;
}

// ─── HEATMAP ──────────────────────────────────────────────────────────────────
function OrgHeatmap({ goals }) {
  const empIds = ["emp1", "emp2", "emp3"];
  const quarters = ["Q1", "Q2", "Q3", "Q4"];
  const getScore = (empId) => {
    const empGoals = goals.filter(g => g.employeeId === empId && g.achievement);
    if (!empGoals.length) return null;
    const scores = empGoals.map(g => computeScore(g)).filter(s => s !== null);
    return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  };
  const color = (score) => {
    if (score === null) return SURFACE2;
    if (score >= 90) return `${GREEN}88`;
    if (score >= 70) return `${YELLOW}88`;
    if (score >= 50) return `${ORANGE}88`;
    return `${RED}88`;
  };
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "120px repeat(4, 1fr)", gap: 4, marginBottom: 8 }}>
        <div />
        {quarters.map(q => <div key={q} style={{ textAlign: "center", fontSize: 11, color: MUTED }}>{q}</div>)}
      </div>
      {empIds.map(id => {
        const score = getScore(id);
        return (
          <div key={id} style={{ display: "grid", gridTemplateColumns: "120px repeat(4, 1fr)", gap: 4, marginBottom: 4 }}>
            <div style={{ fontSize: 12, color: MUTED, display: "flex", alignItems: "center" }}>{USERS[id]?.name.split(" ")[0]}</div>
            {quarters.map((q, qi) => (
              <div key={q} title={score !== null ? `${score.toFixed(0)}%` : "No data"} style={{ height: 36, borderRadius: 6, background: qi === 0 ? color(score) : SURFACE2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#fff", fontWeight: 600 }}>
                {qi === 0 && score !== null ? `${score.toFixed(0)}%` : qi === 0 ? "—" : "—"}
              </div>
            ))}
          </div>
        );
      })}
      <div style={{ marginTop: 12, display: "flex", gap: 12, fontSize: 11, color: MUTED }}>
        {[["≥90%", GREEN], ["70–89%", YELLOW], ["50–69%", ORANGE], ["<50%", RED]].map(([l, c]) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 10, height: 10, borderRadius: 2, background: `${c}88` }} />{l}</div>
        ))}
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function GoalForge() {
  const [currentUser, setCurrentUser] = useState("emp1");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [goals, setGoals] = useState(INIT_GOALS);
  const [auditLog, setAuditLog] = useState(AUDIT_LOG_INIT);
  const [modal, setModal] = useState(null); // { type, data }
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [nlLoading, setNlLoading] = useState(false);
  const [nlParsed, setNlParsed] = useState("");
  const [activeCheckinPeriod, setActiveCheckinPeriod] = useState("q1");
  const [escalationRules] = useState([{ id: 1, name: "Goal Submission Delay", trigger: "Employee hasn't submitted in 7 days", active: true }, { id: 2, name: "Approval Delay", trigger: "Manager hasn't approved in 5 days", active: true }, { id: 3, name: "Check-in Missing", trigger: "No check-in within active window", active: false }]);
  const [escLogs] = useState([{ id: 1, timestamp: "2025-07-03", employee: "Ananya Singh", rule: "Check-in Missing", status: "Notified Manager", level: 1 }]);
  const [goalForm, setGoalForm] = useState({ thrustArea: "", title: "", description: "", uom: "", target: "", weightage: "" });
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [managerComments, setManagerComments] = useState({});
  const [shareTargets, setShareTargets] = useState([]);
  const [shareGoalId, setShareGoalId] = useState(null);
  const [achievementInputs, setAchievementInputs] = useState({});
  const [statusInputs, setStatusInputs] = useState({});
  const [notification, setNotification] = useState(null);

  const user = USERS[currentUser];
  const isEmployee = user.role === "employee";
  const isManager = user.role === "manager";
  const isAdmin = user.role === "admin";

  const myGoals = goals.filter(g => g.employeeId === currentUser);
  const teamGoals = goals.filter(g => USERS[g.employeeId]?.managerId === currentUser);
  const totalW = myGoals.reduce((a, g) => a + Number(g.weightage), 0);

  const addLog = (action, detail, goalId) => {
    setAuditLog(prev => [...prev, { id: prev.length + 1, timestamp: new Date().toLocaleString(), user: user.name, action, detail, goalId }]);
  };

  const notify = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // ─── AI SUGGEST ────────────────────────────────────────────────────────────
  const handleAISuggest = async () => {
    if (!goalForm.title) return;
    setAiLoading(true);
    setAiSuggestion("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: `For the employee goal titled "${goalForm.title}", suggest the most appropriate Thrust Area, Unit of Measurement (UoM) type, and a realistic target benchmark. Available UoM types: "Numeric (Min – Higher is better)", "Numeric (Max – Lower is better)", "Timeline (Date-based)", "Zero-based (Zero = Success)". Available Thrust Areas: ${THRUST_AREAS.join(", ")}. Respond in 2-3 sentences with specific recommendations. Be concise and practical.` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text || "").join("");
      setAiSuggestion(text || "Suggestion unavailable.");
    } catch {
      setAiSuggestion("AI suggestion unavailable. Please configure your API key.");
    }
    setAiLoading(false);
  };

  // ─── NL CHECK-IN PARSE ─────────────────────────────────────────────────────
  const handleNLParse = async (text) => {
    if (!text) return;
    setNlLoading(true);
    setNlParsed("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: `Extract the numeric achievement value from this employee progress update: "${text}". Return ONLY a JSON object like: {"value": "14", "unit": "deals", "interpretation": "Employee closed 14 deals"}. No markdown, no extra text.` }],
        }),
      });
      const data = await res.json();
      const raw = data.content?.map(b => b.text || "").join("") || "{}";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setNlParsed(`Value: ${parsed.value} ${parsed.unit || ""} — ${parsed.interpretation || ""}`);
      if (modal?.data?.goalId) {
        setAchievementInputs(prev => ({ ...prev, [modal.data.goalId]: parsed.value }));
      }
    } catch {
      setNlParsed("Could not parse. Please enter the value manually.");
    }
    setNlLoading(false);
  };

  // ─── SUBMIT GOAL ────────────────────────────────────────────────────────────
  const handleSubmitGoal = () => {
    const { thrustArea, title, description, uom, target, weightage } = goalForm;
    if (!thrustArea || !title || !uom || !target || !weightage) { notify("Please fill all required fields.", "error"); return; }
    if (Number(weightage) < 10) { notify("Minimum weightage per goal is 10%.", "error"); return; }
    if (myGoals.filter(g => g.status !== "returned").length >= 8) { notify("Maximum 8 goals allowed per employee.", "error"); return; }
    if (totalW + Number(weightage) > 100 && !editingGoalId) { notify("Total weightage cannot exceed 100%.", "error"); return; }

    if (editingGoalId) {
      setGoals(prev => prev.map(g => g.id === editingGoalId ? { ...g, thrustArea, title, description, uom, target, weightage: Number(weightage), status: "pending" } : g));
      addLog("Goal Updated", title, editingGoalId);
      notify("Goal updated and resubmitted.");
    } else {
      const newGoal = { id: Date.now(), employeeId: currentUser, thrustArea, title, description, uom, target, weightage: Number(weightage), status: "pending", achievement: "", progressStatus: "Not Started", checkInComment: "", locked: false, isShared: false, sharedFrom: null };
      setGoals(prev => [...prev, newGoal]);
      addLog("Goal Created", title, newGoal.id);
      notify("Goal submitted for approval.");
    }
    setGoalForm({ thrustArea: "", title: "", description: "", uom: "", target: "", weightage: "" });
    setEditingGoalId(null);
    setAiSuggestion("");
    setModal(null);
  };

  // ─── MANAGER APPROVE / RETURN ───────────────────────────────────────────────
  const handleApprove = (goalId) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, status: "approved", locked: true } : g));
    addLog("Goal Approved", goals.find(g => g.id === goalId)?.title, goalId);
    notify("Goal approved and locked.");
  };
  const handleReturn = (goalId) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, status: "returned", locked: false } : g));
    addLog("Goal Returned for Rework", goals.find(g => g.id === goalId)?.title, goalId);
    notify("Goal returned to employee.", "warn");
  };

  // ─── ADMIN UNLOCK ────────────────────────────────────────────────────────────
  const handleAdminUnlock = (goalId) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, locked: false, status: "pending" } : g));
    addLog("Goal Unlocked by Admin", goals.find(g => g.id === goalId)?.title, goalId);
    notify("Goal unlocked — employee can now edit.");
  };

  // ─── SAVE CHECK-IN ────────────────────────────────────────────────────────────
  const handleSaveCheckin = (goalId) => {
    const achievement = achievementInputs[goalId];
    const progressStatus = statusInputs[goalId];
    if (!achievement && !progressStatus) { notify("Please enter achievement or status.", "error"); return; }
    setGoals(prev => prev.map(g => {
      if (g.id === goalId) {
        const updated = { ...g, achievement: achievement ?? g.achievement, progressStatus: progressStatus ?? g.progressStatus };
        // Sync shared goals
        if (g.isShared && g.sharedFrom) return updated;
        return updated;
      }
      // Sync linked shared goals
      if (g.sharedFrom === goalId) {
        return { ...g, achievement: achievement ?? g.achievement };
      }
      return g;
    }));
    addLog("Achievement Updated", goals.find(g => g.id === goalId)?.title, goalId);
    notify("Check-in saved.");
  };

  // ─── MANAGER CHECK-IN COMMENT ─────────────────────────────────────────────────
  const handleManagerComment = (goalId) => {
    const comment = managerComments[goalId];
    if (!comment) return;
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, checkInComment: comment } : g));
    addLog("Check-in Comment Added", goals.find(g => g.id === goalId)?.title, goalId);
    notify("Comment saved.");
  };

  // ─── SHARE GOAL ───────────────────────────────────────────────────────────────
  const handleShareGoal = () => {
    if (!shareGoalId || !shareTargets.length) return;
    const srcGoal = goals.find(g => g.id === shareGoalId);
    const newShared = shareTargets.map(empId => ({
      ...srcGoal, id: Date.now() + Math.random(), employeeId: empId, isShared: true, sharedFrom: shareGoalId, weightage: 20, locked: true, status: "approved",
    }));
    setGoals(prev => [...prev, ...newShared]);
    addLog("Shared Goal Pushed", srcGoal.title, shareGoalId);
    notify(`Goal shared with ${shareTargets.length} employee(s).`);
    setModal(null);
    setShareTargets([]);
    setShareGoalId(null);
  };

  // ─── AUTO BALANCE ────────────────────────────────────────────────────────────
  const handleAutoBalance = () => {
    const editableGoals = myGoals.filter(g => !g.locked);
    if (!editableGoals.length) { notify("No unlocked goals to balance.", "error"); return; }
    const locked = myGoals.filter(g => g.locked);
    const lockedW = locked.reduce((a, g) => a + g.weightage, 0);
    const remaining = 100 - lockedW;
    if (remaining < editableGoals.length * 10) { notify("Not enough remaining weightage.", "error"); return; }
    const perGoal = Math.floor(remaining / editableGoals.length);
    let leftover = remaining - perGoal * editableGoals.length;
    setGoals(prev => prev.map(g => {
      if (g.employeeId === currentUser && !g.locked) {
        const w = perGoal + (leftover > 0 ? 1 : 0);
        leftover = Math.max(0, leftover - 1);
        return { ...g, weightage: w };
      }
      return g;
    }));
    notify("Weightage auto-balanced across unlocked goals.");
  };

  // ─── EXPORT CSV ────────────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    const rows = [["Employee", "Goal Title", "Thrust Area", "UoM", "Target", "Achievement", "Score %", "Status", "Check-in Comment"]];
    goals.forEach(g => {
      const score = computeScore(g);
      rows.push([USERS[g.employeeId]?.name, g.title, g.thrustArea, g.uom, g.target, g.achievement || "—", score !== null ? score.toFixed(0) : "—", g.progressStatus, g.checkInComment || "—"]);
    });
    const csv = rows.map(r => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = "GoalForge_Achievement_Report.csv";
    a.click();
    notify("CSV exported successfully.");
  };

  // ─── NAV ITEMS BY ROLE ──────────────────────────────────────────────────────
  const navByRole = {
    employee: [
      { key: "dashboard", label: "Dashboard", icon: "home" },
      { key: "goals", label: "My Goals", icon: "goal" },
      { key: "checkin", label: "Quarterly Check-in", icon: "check" },
      { key: "schedule", label: "Check-in Schedule", icon: "clock" },
    ],
    manager: [
      { key: "dashboard", label: "Dashboard", icon: "home" },
      { key: "approve", label: "Goal Approvals", icon: "check" },
      { key: "team", label: "Team Overview", icon: "users" },
      { key: "teamcheckin", label: "Team Check-ins", icon: "chart" },
      { key: "share", label: "Share Goals", icon: "share" },
      { key: "schedule", label: "Check-in Schedule", icon: "clock" },
    ],
    admin: [
      { key: "dashboard", label: "Dashboard", icon: "home" },
      { key: "allgoals", label: "All Goals", icon: "goal" },
      { key: "unlock", label: "Goal Unlock", icon: "unlock" },
      { key: "completion", label: "Completion Dashboard", icon: "chart" },
      { key: "audit", label: "Audit Trail", icon: "log" },
      { key: "escalation", label: "Escalation Module", icon: "escalation" },
      { key: "analytics", label: "Analytics", icon: "trend" },
      { key: "schedule", label: "Check-in Schedule", icon: "clock" },
    ],
  };

  const navItems = navByRole[user.role] || [];

  // ─── COMPLETION STATS ─────────────────────────────────────────────────────────
  const completionStats = {
    empSubmitted: ["emp1", "emp2"].filter(id => goals.some(g => g.employeeId === id && g.status !== "returned")).length,
    empTotal: 3,
    mgrApproved: goals.filter(g => g.status === "approved").length,
    mgrPending: goals.filter(g => g.status === "pending").length,
    checkinDone: goals.filter(g => g.achievement).length,
    checkinTotal: goals.filter(g => g.status === "approved").length,
  };

  // ─── RENDER PAGES ─────────────────────────────────────────────────────────────
  const renderPage = () => {
    switch (activeTab) {
      // ── DASHBOARD ─────────────────────────────────────────────────────────────
      case "dashboard": return (
        <div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'DM Serif Display', serif" }}>Welcome back, {user.name.split(" ")[0]} 👋</div>
            <div style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>GoalForge · {user.dept} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)}</div>
          </div>
          <div style={{ ...S.grid3, marginBottom: 16 }}>
            {isEmployee && [
              { n: myGoals.length, l: "My Goals", c: ORANGE },
              { n: myGoals.filter(g => g.status === "approved").length, l: "Approved", c: GREEN },
              { n: `${totalW}%`, l: "Total Weightage", c: totalW === 100 ? GREEN : YELLOW },
            ].map(({ n, l, c }) => (
              <div key={l} style={S.statCard}><div style={{ ...S.statNum, color: c }}>{n}</div><div style={S.statLabel}>{l}</div></div>
            ))}
            {isManager && [
              { n: teamGoals.length, l: "Team Goals", c: ORANGE },
              { n: teamGoals.filter(g => g.status === "pending").length, l: "Pending Approval", c: YELLOW },
              { n: teamGoals.filter(g => g.achievement).length, l: "Check-ins Done", c: GREEN },
            ].map(({ n, l, c }) => (
              <div key={l} style={S.statCard}><div style={{ ...S.statNum, color: c }}>{n}</div><div style={S.statLabel}>{l}</div></div>
            ))}
            {isAdmin && [
              { n: goals.length, l: "Total Goals", c: ORANGE },
              { n: completionStats.mgrPending, l: "Pending Approvals", c: YELLOW },
              { n: completionStats.checkinDone, l: "Check-ins Logged", c: GREEN },
            ].map(({ n, l, c }) => (
              <div key={l} style={S.statCard}><div style={{ ...S.statNum, color: c }}>{n}</div><div style={S.statLabel}>{l}</div></div>
            ))}
          </div>
          {(isManager || isAdmin) && (
            <div style={S.card}>
              <div style={S.cardTitle}>Organisation Achievement Heatmap</div>
              <OrgHeatmap goals={goals} />
            </div>
          )}
          {isEmployee && (
            <div style={S.card}>
              <div style={S.cardTitle}>My Goal Progress</div>
              {myGoals.length === 0 ? <div style={{ color: MUTED, fontSize: 13 }}>No goals yet. Create your first goal.</div> : myGoals.map(g => {
                const score = computeScore(g);
                return (
                  <div key={g.id} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: `1px solid ${BORDER}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{g.title}</span>
                        <span style={{ marginLeft: 8 }}><StatusBadge status={g.status} /></span>
                        {g.isShared && <span style={{ ...S.tag, marginLeft: 6 }}>Shared</span>}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, color: MUTED }}>{g.weightage}%</span>
                        <ScoreChip goal={g} />
                      </div>
                    </div>
                    <ProgressBar pct={score ?? 0} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );

      // ── MY GOALS (EMPLOYEE) ───────────────────────────────────────────────────
      case "goals": return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif" }}>My Goals</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button style={S.btn("secondary", "sm")} onClick={handleAutoBalance}>⚖️ Auto-Balance</button>
              <button style={S.btn("primary", "sm")} onClick={() => { setGoalForm({ thrustArea: "", title: "", description: "", uom: "", target: "", weightage: "" }); setEditingGoalId(null); setAiSuggestion(""); setModal({ type: "createGoal" }); }}>+ New Goal</button>
            </div>
          </div>
          <div style={{ ...S.card, padding: 0 }}>
            <div style={{ padding: "12px 16px", borderBottom: `1px solid ${BORDER}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: MUTED }}>Total Weightage: <span style={{ color: totalW === 100 ? GREEN : YELLOW, fontWeight: 600 }}>{totalW}%</span> / 100%</span>
              <span style={{ fontSize: 12, color: MUTED }}>{myGoals.length} / 8 goals</span>
            </div>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Goal</th><th style={S.th}>Thrust Area</th><th style={S.th}>UoM</th><th style={S.th}>Target</th><th style={S.th}>Weightage</th><th style={S.th}>Status</th><th style={S.th}>Actions</th></tr></thead>
              <tbody>
                {myGoals.length === 0 && <tr><td colSpan={7} style={{ ...S.td, textAlign: "center", color: MUTED, padding: 32 }}>No goals created yet.</td></tr>}
                {myGoals.map(g => (
                  <tr key={g.id}>
                    <td style={S.td}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{g.title}</div>
                      <div style={{ fontSize: 11, color: MUTED }}>{g.description}</div>
                      {g.isShared && <span style={S.tag}>📤 Shared</span>}
                      {g.locked && <span style={{ ...S.tag, marginLeft: 4, color: BLUE }}><Icon name="lock" size={10} color={BLUE} /> Locked</span>}
                    </td>
                    <td style={S.td}><span style={S.tag}>{g.thrustArea}</span></td>
                    <td style={{ ...S.td, fontSize: 11, color: MUTED, maxWidth: 120 }}>{g.uom}</td>
                    <td style={S.td}>{g.target}</td>
                    <td style={S.td}><span style={{ fontWeight: 600, color: ORANGE }}>{g.weightage}%</span></td>
                    <td style={S.td}><StatusBadge status={g.status} /></td>
                    <td style={S.td}>
                      {(!g.locked || g.status === "returned") && (
                        <button style={S.btn("secondary", "sm")} onClick={() => {
                          setGoalForm({ thrustArea: g.thrustArea, title: g.title, description: g.description, uom: g.uom, target: g.target, weightage: String(g.weightage) });
                          setEditingGoalId(g.id); setAiSuggestion(""); setModal({ type: "createGoal" });
                        }}>Edit</button>
                      )}
                      {g.isShared && <span style={{ fontSize: 11, color: MUTED, marginLeft: 8 }}>Title/Target read-only</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      // ── EMPLOYEE CHECK-IN ─────────────────────────────────────────────────────
      case "checkin": return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif" }}>Quarterly Check-in</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={S.badge(ORANGE)}>Active: {CHECK_IN_SCHEDULE.find(c => c.quarter === activeCheckinPeriod)?.period}</span>
            </div>
          </div>
          {myGoals.filter(g => g.status === "approved").length === 0 ? (
            <div style={{ ...S.card, textAlign: "center", color: MUTED, padding: 40 }}>No approved goals to check-in on.</div>
          ) : myGoals.filter(g => g.status === "approved").map(g => (
            <div key={g.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{g.title}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>{g.thrustArea} · {g.uom}</div>
                </div>
                <ScoreChip goal={g} />
              </div>
              <div style={S.grid2}>
                <div>
                  <label style={S.label}>Planned Target</label>
                  <div style={{ fontSize: 14, fontWeight: 600, color: ORANGE }}>{g.target}</div>
                </div>
                <div>
                  <label style={S.label}>Progress Status</label>
                  <select style={S.select} value={statusInputs[g.id] ?? g.progressStatus} onChange={e => setStatusInputs(p => ({ ...p, [g.id]: e.target.value }))}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <label style={S.label}>Actual Achievement {g.uom.includes("Timeline") ? "(Date achieved)" : "(Enter value)"}</label>
                <input style={S.input} type={g.uom.includes("Timeline") ? "date" : "text"} value={achievementInputs[g.id] ?? g.achievement} onChange={e => setAchievementInputs(p => ({ ...p, [g.id]: e.target.value }))} placeholder="Enter actual achievement" />
              </div>
              <NLCheckin onParse={(t) => { setModal({ type: "nlCheckin", data: { goalId: g.id } }); handleNLParse(t); }} loading={nlLoading} parsed={nlParsed} />
              {g.checkInComment && (
                <div style={{ ...S.aiBox, marginTop: 10, background: `${BLUE}12`, border: `1px solid ${BLUE}30` }}>
                  <div style={{ ...S.aiLabel, color: BLUE }}>💬 Manager Comment</div>
                  <div style={{ fontSize: 12, color: "#DDD" }}>{g.checkInComment}</div>
                </div>
              )}
              <div style={{ marginTop: 12 }}>
                <button style={S.btn("primary", "sm")} onClick={() => handleSaveCheckin(g.id)}>Save Check-in</button>
              </div>
            </div>
          ))}
        </div>
      );

      // ── MANAGER: GOAL APPROVALS ───────────────────────────────────────────────
      case "approve": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Goal Approvals</div>
          {teamGoals.filter(g => g.status === "pending").length === 0 && (
            <div style={{ ...S.card, textAlign: "center", color: MUTED, padding: 40 }}>No pending approvals. 🎉</div>
          )}
          {teamGoals.filter(g => g.status === "pending").map(g => (
            <div key={g.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{g.title}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>{USERS[g.employeeId]?.name} · {g.thrustArea}</div>
                </div>
                <StatusBadge status={g.status} />
              </div>
              <div style={S.grid2}>
                <div><div style={{ fontSize: 11, color: MUTED }}>UoM</div><div style={{ fontSize: 13, marginTop: 2 }}>{g.uom}</div></div>
                <div><div style={{ fontSize: 11, color: MUTED }}>Description</div><div style={{ fontSize: 13, marginTop: 2 }}>{g.description}</div></div>
                <div>
                  <label style={S.label}>Target <span style={{ color: ORANGE }}>(editable)</span></label>
                  <input style={S.input} defaultValue={g.target} id={`target-${g.id}`} />
                </div>
                <div>
                  <label style={S.label}>Weightage % <span style={{ color: ORANGE }}>(editable)</span></label>
                  <input style={S.input} type="number" defaultValue={g.weightage} id={`weight-${g.id}`} min={10} max={100} />
                </div>
              </div>
              <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
                <button style={S.btn("success", "sm")} onClick={() => {
                  const t = document.getElementById(`target-${g.id}`)?.value;
                  const w = document.getElementById(`weight-${g.id}`)?.value;
                  if (t) setGoals(prev => prev.map(x => x.id === g.id ? { ...x, target: t, weightage: Number(w) || x.weightage } : x));
                  handleApprove(g.id);
                }}>✓ Approve</button>
                <button style={S.btn("danger", "sm")} onClick={() => handleReturn(g.id)}>✗ Return for Rework</button>
              </div>
            </div>
          ))}
        </div>
      );

      // ── MANAGER: TEAM OVERVIEW ────────────────────────────────────────────────
      case "team": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Team Overview</div>
          <div style={{ ...S.card, padding: 0 }}>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Employee</th><th style={S.th}>Goals</th><th style={S.th}>Approved</th><th style={S.th}>Check-ins</th><th style={S.th}>Avg Score</th></tr></thead>
              <tbody>
                {["emp1", "emp2", "emp3"].map(id => {
                  const empGoals = goals.filter(g => g.employeeId === id);
                  const approved = empGoals.filter(g => g.status === "approved").length;
                  const checkins = empGoals.filter(g => g.achievement).length;
                  const scores = empGoals.map(g => computeScore(g)).filter(s => s !== null);
                  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(0) : null;
                  return (
                    <tr key={id}>
                      <td style={S.td}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><div style={S.avatar}>{USERS[id].avatar}</div><div><div style={{ fontSize: 13, fontWeight: 600 }}>{USERS[id].name}</div><div style={{ fontSize: 11, color: MUTED }}>{USERS[id].dept}</div></div></div></td>
                      <td style={S.td}>{empGoals.length}</td>
                      <td style={S.td}><span style={S.badge(approved === empGoals.length ? GREEN : YELLOW)}>{approved}</span></td>
                      <td style={S.td}>{checkins} / {approved}</td>
                      <td style={S.td}>{avg ? <span style={S.badge(Number(avg) >= 80 ? GREEN : Number(avg) >= 60 ? YELLOW : RED)}>{avg}%</span> : <span style={{ color: MUTED }}>—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );

      // ── MANAGER: TEAM CHECK-INS ───────────────────────────────────────────────
      case "teamcheckin": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Team Check-ins</div>
          {teamGoals.filter(g => g.status === "approved").map(g => (
            <div key={g.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <div><div style={{ fontWeight: 600 }}>{g.title}</div><div style={{ fontSize: 12, color: MUTED }}>{USERS[g.employeeId]?.name} · {g.thrustArea}</div></div>
                <ScoreChip goal={g} />
              </div>
              <div style={S.grid2}>
                <div><div style={S.label}>Planned</div><div style={{ fontWeight: 600, color: ORANGE }}>{g.target}</div></div>
                <div><div style={S.label}>Actual</div><div style={{ fontWeight: 600, color: g.achievement ? GREEN : MUTED }}>{g.achievement || "—"}</div></div>
              </div>
              <ProgressBar pct={computeScore(g) ?? 0} />
              <div style={{ marginTop: 10 }}>
                <label style={S.label}>Add Check-in Comment</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input style={S.input} placeholder="Document your discussion..." value={managerComments[g.id] ?? g.checkInComment} onChange={e => setManagerComments(p => ({ ...p, [g.id]: e.target.value }))} />
                  <button style={S.btn("primary", "sm")} onClick={() => handleManagerComment(g.id)}>Save</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      );

      // ── MANAGER: SHARE GOALS ──────────────────────────────────────────────────
      case "share": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Share Departmental Goals</div>
          <div style={S.card}>
            <div style={S.cardTitle}>Push a KPI to Team Members</div>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Select Goal to Share</label>
              <select style={S.select} value={shareGoalId || ""} onChange={e => setShareGoalId(Number(e.target.value))}>
                <option value="">— Choose a goal —</option>
                {teamGoals.filter(g => g.status === "approved").map(g => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Select Recipients (weightage-only edit)</label>
              {["emp1", "emp2", "emp3"].map(id => (
                <label key={id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, cursor: "pointer", fontSize: 13 }}>
                  <input type="checkbox" checked={shareTargets.includes(id)} onChange={e => setShareTargets(p => e.target.checked ? [...p, id] : p.filter(x => x !== id))} />
                  {USERS[id].name}
                </label>
              ))}
            </div>
            <button style={S.btn("primary")} onClick={handleShareGoal} disabled={!shareGoalId || !shareTargets.length}>📤 Push Shared Goal</button>
            <div style={{ marginTop: 8, fontSize: 12, color: MUTED }}>Recipients can adjust weightage only. Title and target are read-only. Achievement syncs from primary owner.</div>
          </div>
        </div>
      );

      // ── ADMIN: ALL GOALS ──────────────────────────────────────────────────────
      case "allgoals": return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif" }}>All Goals</div>
            <button style={S.btn("secondary", "sm")} onClick={handleExportCSV}><Icon name="download" size={12} /> Export CSV</button>
          </div>
          <div style={{ ...S.card, padding: 0 }}>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Employee</th><th style={S.th}>Goal</th><th style={S.th}>Thrust Area</th><th style={S.th}>Target</th><th style={S.th}>Achievement</th><th style={S.th}>Score</th><th style={S.th}>Status</th></tr></thead>
              <tbody>
                {goals.map(g => (
                  <tr key={g.id}>
                    <td style={S.td}><span style={{ fontSize: 13 }}>{USERS[g.employeeId]?.name}</span></td>
                    <td style={S.td}><div style={{ fontWeight: 600, fontSize: 13 }}>{g.title}</div></td>
                    <td style={S.td}><span style={S.tag}>{g.thrustArea}</span></td>
                    <td style={S.td}>{g.target}</td>
                    <td style={S.td}>{g.achievement || "—"}</td>
                    <td style={S.td}><ScoreChip goal={g} /></td>
                    <td style={S.td}><StatusBadge status={g.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      // ── ADMIN: UNLOCK ─────────────────────────────────────────────────────────
      case "unlock": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Goal Unlock (Admin Override)</div>
          <div style={{ ...S.aiBox, marginBottom: 16, background: `${YELLOW}12`, border: `1px solid ${YELLOW}30` }}>
            <div style={{ ...S.aiLabel, color: YELLOW }}>⚠️ Admin Action</div>
            <div style={{ fontSize: 12, color: "#DDD" }}>Unlocking a goal allows the employee to edit it. All changes are logged in the Audit Trail.</div>
          </div>
          <div style={{ ...S.card, padding: 0 }}>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Employee</th><th style={S.th}>Goal</th><th style={S.th}>Status</th><th style={S.th}>Locked</th><th style={S.th}>Action</th></tr></thead>
              <tbody>
                {goals.filter(g => g.status === "approved").map(g => (
                  <tr key={g.id}>
                    <td style={S.td}>{USERS[g.employeeId]?.name}</td>
                    <td style={S.td}><div style={{ fontWeight: 600, fontSize: 13 }}>{g.title}</div></td>
                    <td style={S.td}><StatusBadge status={g.status} /></td>
                    <td style={S.td}>{g.locked ? <span style={S.badge(BLUE)}>🔒 Locked</span> : <span style={S.badge(GREEN)}>🔓 Unlocked</span>}</td>
                    <td style={S.td}>
                      {g.locked ? (
                        <button style={S.btn("danger", "sm")} onClick={() => handleAdminUnlock(g.id)}>Unlock</button>
                      ) : (
                        <span style={{ fontSize: 12, color: MUTED }}>Already unlocked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      // ── ADMIN: COMPLETION DASHBOARD ───────────────────────────────────────────
      case "completion": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Completion Dashboard</div>
          <div style={S.grid2}>
            <div style={S.card}>
              <div style={S.cardTitle}>Goal Submission Status</div>
              {["emp1", "emp2", "emp3"].map(id => {
                const submitted = goals.some(g => g.employeeId === id && g.status !== "returned");
                return (
                  <div key={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div style={{ fontSize: 13 }}>{USERS[id].name}</div>
                    <span style={S.badge(submitted ? GREEN : RED)}>{submitted ? "✓ Submitted" : "✗ Pending"}</span>
                  </div>
                );
              })}
            </div>
            <div style={S.card}>
              <div style={S.cardTitle}>Manager Approval Status</div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 13, color: MUTED, marginBottom: 4 }}>Vikram Nair</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <span style={S.badge(GREEN)}>{goals.filter(g => g.status === "approved").length} Approved</span>
                  <span style={S.badge(YELLOW)}>{goals.filter(g => g.status === "pending").length} Pending</span>
                </div>
              </div>
            </div>
          </div>
          <div style={S.card}>
            <div style={S.cardTitle}>Quarterly Check-in Completion</div>
            <div style={{ ...S.card, padding: 0, margin: 0 }}>
              <table style={S.table}>
                <thead><tr><th style={S.th}>Employee</th><th style={S.th}>Total Goals</th><th style={S.th}>Check-ins Logged</th><th style={S.th}>Completion Rate</th></tr></thead>
                <tbody>
                  {["emp1", "emp2", "emp3"].map(id => {
                    const empGoals = goals.filter(g => g.employeeId === id && g.status === "approved");
                    const done = empGoals.filter(g => g.achievement).length;
                    const rate = empGoals.length ? Math.round((done / empGoals.length) * 100) : 0;
                    return (
                      <tr key={id}>
                        <td style={S.td}>{USERS[id].name}</td>
                        <td style={S.td}>{empGoals.length}</td>
                        <td style={S.td}>{done}</td>
                        <td style={S.td}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ flex: 1, ...S.progress(rate) }}><div style={S.progressBar(rate)} /></div>
                            <span style={{ fontSize: 12, fontWeight: 600, color: rate === 100 ? GREEN : YELLOW, minWidth: 32 }}>{rate}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );

      // ── ADMIN: AUDIT TRAIL ────────────────────────────────────────────────────
      case "audit": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Audit Trail</div>
          <div style={{ ...S.card, padding: 0 }}>
            <table style={S.table}>
              <thead><tr><th style={S.th}>Timestamp</th><th style={S.th}>User</th><th style={S.th}>Action</th><th style={S.th}>Detail</th></tr></thead>
              <tbody>
                {[...auditLog].reverse().map(log => (
                  <tr key={log.id}>
                    <td style={{ ...S.td, fontSize: 11, color: MUTED, whiteSpace: "nowrap" }}>{log.timestamp}</td>
                    <td style={S.td}><span style={{ fontSize: 13, fontWeight: 600 }}>{log.user}</span></td>
                    <td style={S.td}><span style={S.badge(log.action.includes("Approved") ? GREEN : log.action.includes("Returned") || log.action.includes("Unlock") ? YELLOW : ORANGE)}>{log.action}</span></td>
                    <td style={S.td}><span style={{ fontSize: 12, color: MUTED }}>{log.detail}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      // ── ESCALATION MODULE ──────────────────────────────────────────────────────
      case "escalation": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Escalation Module</div>
          <div style={S.card}>
            <div style={S.cardTitle}>Escalation Rules</div>
            {escalationRules.map(r => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${BORDER}` }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{r.name}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>{r.trigger}</div>
                </div>
                <span style={S.badge(r.active ? GREEN : MUTED)}>{r.active ? "Active" : "Inactive"}</span>
              </div>
            ))}
          </div>
          <div style={S.card}>
            <div style={S.cardTitle}>Escalation Log</div>
            {escLogs.map(l => (
              <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{l.employee}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>{l.rule} · {l.timestamp}</div>
                </div>
                <span style={S.badge(YELLOW)}>{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      );

      // ── ANALYTICS ─────────────────────────────────────────────────────────────
      case "analytics": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Analytics</div>
          <div style={S.grid2}>
            <div style={S.card}>
              <div style={S.cardTitle}>Goal Distribution by Thrust Area</div>
              {THRUST_AREAS.map(ta => {
                const count = goals.filter(g => g.thrustArea === ta).length;
                return count > 0 ? (
                  <div key={ta} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: MUTED }}>{ta}</span><span style={{ color: TEXT }}>{count}</span>
                    </div>
                    <ProgressBar pct={(count / goals.length) * 100} color={ORANGE} />
                  </div>
                ) : null;
              })}
            </div>
            <div style={S.card}>
              <div style={S.cardTitle}>Achievement Score Distribution</div>
              {["emp1", "emp2", "emp3"].map(id => {
                const empGoals = goals.filter(g => g.employeeId === id);
                const scores = empGoals.map(g => computeScore(g)).filter(s => s !== null);
                const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
                return (
                  <div key={id} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: MUTED }}>{USERS[id].name.split(" ")[0]}</span>
                      <span style={{ color: avg !== null ? (avg >= 80 ? GREEN : avg >= 60 ? YELLOW : RED) : MUTED, fontWeight: 600 }}>{avg !== null ? `${avg.toFixed(0)}%` : "No data"}</span>
                    </div>
                    <ProgressBar pct={avg ?? 0} />
                  </div>
                );
              })}
            </div>
          </div>
          <div style={S.card}>
            <div style={S.cardTitle}>Org Heatmap (Q1)</div>
            <OrgHeatmap goals={goals} />
          </div>
        </div>
      );

      // ── CHECK-IN SCHEDULE ─────────────────────────────────────────────────────
      case "schedule": return (
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 16 }}>Check-in Schedule</div>
          <div style={S.card}>
            {CHECK_IN_SCHEDULE.map((cs, i) => (
              <div key={i} style={{ display: "flex", gap: 16, padding: "14px 0", borderBottom: i < CHECK_IN_SCHEDULE.length - 1 ? `1px solid ${BORDER}` : "none" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: cs.quarter === activeCheckinPeriod ? ORANGE : BORDER, marginTop: 4, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{cs.period}</div>
                    <span style={S.badge(cs.quarter === activeCheckinPeriod ? ORANGE : MUTED)}>{cs.quarter === activeCheckinPeriod ? "Active Now" : cs.opens}</span>
                  </div>
                  <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{cs.action}</div>
                </div>
              </div>
            ))}
          </div>
          {isAdmin && (
            <div style={S.card}>
              <div style={S.cardTitle}>Set Active Period (Demo)</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {CHECK_IN_SCHEDULE.map(cs => (
                  <button key={cs.quarter} style={{ ...S.btn(activeCheckinPeriod === cs.quarter ? "primary" : "secondary", "sm") }} onClick={() => { setActiveCheckinPeriod(cs.quarter); notify(`Active period set to ${cs.period}.`); }}>{cs.period}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      );

      default: return null;
    }
  };

  // ─── CREATE GOAL MODAL ────────────────────────────────────────────────────────
  const renderModal = () => {
    if (!modal) return null;
    if (modal.type === "createGoal") {
      const isEdit = !!editingGoalId;
      const isSharedEdit = isEdit && myGoals.find(g => g.id === editingGoalId)?.isShared;
      return (
        <div style={S.modal} onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div style={S.modalBox}>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, marginBottom: 20, fontWeight: 700 }}>{isEdit ? "Edit Goal" : "Create New Goal"}</div>
            {isSharedEdit && (
              <div style={{ ...S.aiBox, background: `${BLUE}12`, border: `1px solid ${BLUE}30`, marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: BLUE }}>📤 Shared Goal — Only weightage can be edited.</div>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={S.label}>Goal Title *</label>
                <input style={S.input} value={goalForm.title} onChange={e => setGoalForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Increase Q3 Sales Revenue" disabled={isSharedEdit} />
                {!isSharedEdit && <AISuggestButton goalTitle={goalForm.title} onSuggest={handleAISuggest} loading={aiLoading} suggestion={aiSuggestion} />}
              </div>
              <div>
                <label style={S.label}>Description</label>
                <input style={S.input} value={goalForm.description} onChange={e => setGoalForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe this goal..." disabled={isSharedEdit} />
              </div>
              <div style={S.grid2}>
                <div>
                  <label style={S.label}>Thrust Area *</label>
                  <select style={S.select} value={goalForm.thrustArea} onChange={e => setGoalForm(p => ({ ...p, thrustArea: e.target.value }))} disabled={isSharedEdit}>
                    <option value="">Select...</option>
                    {THRUST_AREAS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Unit of Measurement (UoM) *</label>
                  <select style={S.select} value={goalForm.uom} onChange={e => setGoalForm(p => ({ ...p, uom: e.target.value }))} disabled={isSharedEdit}>
                    <option value="">Select...</option>
                    {UOM_TYPES.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div style={S.grid2}>
                <div>
                  <label style={S.label}>Target *</label>
                  <input style={S.input} value={goalForm.target} onChange={e => setGoalForm(p => ({ ...p, target: e.target.value }))} placeholder={goalForm.uom?.includes("Timeline") ? "YYYY-MM-DD" : "e.g. 120"} disabled={isSharedEdit} />
                </div>
                <div>
                  <label style={S.label}>Weightage (%) * <span style={{ color: MUTED, fontWeight: 400 }}>(min 10%)</span></label>
                  <input style={S.input} type="number" value={goalForm.weightage} onChange={e => setGoalForm(p => ({ ...p, weightage: e.target.value }))} placeholder="e.g. 25" min={10} max={100} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: totalW + Number(goalForm.weightage || 0) > 100 && !isEdit ? RED : MUTED }}>
                Current total: {totalW}% + {goalForm.weightage || 0}% = {totalW + Number(goalForm.weightage || 0)}% / 100%
              </div>
            </div>
            <div style={{ marginTop: 20, display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={S.btn("ghost")} onClick={() => setModal(null)}>Cancel</button>
              <button style={S.btn("primary")} onClick={handleSubmitGoal}>{isEdit ? "Update & Resubmit" : "Submit for Approval"}</button>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // ─── FONT LOADER ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }, []);

  // ─── RENDER ────────────────────────────────────────────────────────────────────
  return (
    <div style={S.app}>
      {/* SIDEBAR */}
      <div style={S.sidebar}>
        <div style={S.sidebarLogo}>
          <div style={S.logoMark}>
            <div style={S.logoAtom}>G</div>
            <div style={S.logoText}>GoalForge</div>
          </div>
          <div style={S.logoSub}>Powered by Atomberg</div>
        </div>
        <nav style={S.nav}>
          <div style={S.navSection}>Menu</div>
          {navItems.map(item => (
            <div key={item.key} style={S.navItem(activeTab === item.key)} onClick={() => setActiveTab(item.key)}>
              <Icon name={item.icon} size={15} color={activeTab === item.key ? ORANGE : MUTED} />
              {item.label}
            </div>
          ))}
        </nav>
        <div style={S.roleSwitch}>
          <div style={S.roleSwitchLabel}>🎭 Demo Role</div>
          {[["emp1", "Priya (Employee)"], ["emp2", "Rahul (Employee)"], ["mgr1", "Vikram (Manager)"], ["admin1", "HR Admin"]].map(([id, label]) => (
            <button key={id} style={S.roleBtn(currentUser === id)} onClick={() => { setCurrentUser(id); setActiveTab("dashboard"); }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* MAIN */}
      <div style={S.main}>
        {/* TOPBAR */}
        <div style={S.topbar}>
          <div style={S.topbarLeft}>
            <div style={S.pageTitle}>{navItems.find(n => n.key === activeTab)?.label || "Dashboard"}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 12, color: MUTED }}>FY 2025–26 · Q1</span>
            <div style={S.avatar}>{user.avatar}</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{user.name}</div>
              <div style={{ fontSize: 11, color: MUTED }}>{user.role}</div>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div style={S.content}>
          {renderPage()}
        </div>
      </div>

      {/* MODAL */}
      {renderModal()}

      {/* NOTIFICATION */}
      {notification && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: notification.type === "error" ? RED : GREEN, color: "#fff", padding: "12px 20px", borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: "0 4px 20px #0008", zIndex: 1000, animation: "slideIn 0.2s ease" }}>
          {notification.msg}
        </div>
      )}

      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 2px; }
        @keyframes slideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        button:hover { opacity: 0.88; }
        input:focus, select:focus, textarea:focus { border-color: ${ORANGE} !important; box-shadow: 0 0 0 2px ${ORANGE}22 !important; }
      `}</style>
    </div>
  );
}