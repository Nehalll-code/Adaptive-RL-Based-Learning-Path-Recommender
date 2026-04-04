/**
 * MasteryBar.jsx
 * --------------
 * Reusable component that renders one topic's mastery bar.
 * Used by Dashboard.jsx to render the full mastery tracker.
 *
 * Props:
 *   topic             (string) - topic name e.g. "dp_basics"
 *   effective_mastery (float)  - 0.0 to 1.0 after decay applied
 *   days_since        (float)  - days since last studied
 *   session_count     (int)    - total sessions for this topic
 */
export default function MasteryBar({ topic, effective_mastery, days_since, session_count }) {
  const pct   = Math.round(effective_mastery * 100)
  const color = pct >= 65 ? "#1D9E75" : pct >= 40 ? "#BA7517" : "#E24B4A"
  const label = pct >= 65 ? "strong" : pct >= 40 ? "developing" : pct > 0 ? "weak" : "not started"

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 500, textTransform: "capitalize" }}>
            {topic.replace(/_/g, " ")}
          </span>
          <span style={{
            fontSize: 10, fontWeight: 600, padding: "1px 7px", borderRadius: 10,
            background: color === "#1D9E75" ? "#eaf3de" : color === "#BA7517" ? "#faeeda" : pct > 0 ? "#fcebeb" : "#f1efe8",
            color: color === "#1D9E75" ? "#27500a" : color === "#BA7517" ? "#633806" : pct > 0 ? "#791f1f" : "#888"
          }}>
            {label}
          </span>
        </div>
        <span style={{ fontSize: 12, color, fontWeight: 600 }}>{pct}%</span>
      </div>

      {/* Bar */}
      <div style={{ background: "#f1efe8", borderRadius: 6, height: 8, overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: 8, borderRadius: 6,
          background: color, transition: "width 0.6s ease"
        }} />
      </div>

      {/* Meta */}
      <div style={{ fontSize: 11, color: "#aaa", marginTop: 3 }}>
        {session_count === 0
          ? "Never studied"
          : `${session_count} session${session_count > 1 ? "s" : ""} · ${days_since > 0 ? `${days_since}d ago` : "studied today"}`}
      </div>
    </div>
  )
}