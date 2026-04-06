import { useState, useCallback, useEffect } from "react"
import ConceptMap from "./ConceptMap"

const RARITY_COLORS = {common:"#6b7280",uncommon:"#8b5cf6",rare:"#06b6d4",epic:"#a855f7",legendary:"#f59e0b"}
const RARITY_BG     = {common:"rgba(107,114,128,0.1)",uncommon:"rgba(139,92,246,0.1)",rare:"rgba(6,182,212,0.1)",epic:"rgba(168,85,247,0.1)",legendary:"rgba(245,158,11,0.12)"}

function timeAgo(isoStr) {
  if (!isoStr) return ""
  const diff = (Date.now() - new Date(isoStr)) / 1000
  if (diff < 60)    return "just now"
  if (diff < 3600)  return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
  return `${Math.floor(diff/86400)}d ago`
}

function masteryColor(pct) {
  if (pct >= 70) return "#22c55e"
  if (pct >= 40) return "#f59e0b"
  return pct > 0 ? "#ef4444" : "#3a3a48"
}

function AnimatedBar({ pct, color }) {
  const [width, setWidth] = useState(0)
  useEffect(() => { const t = setTimeout(() => setWidth(pct), 100); return () => clearTimeout(t) }, [pct])
  return (
    <div style={{ background:"var(--bg3)", borderRadius:6, height:10, overflow:"hidden", position:"relative" }}>
      <div style={{ position:"absolute", height:"100%", borderRadius:6, width:`${width}%`,
                    background:color, transition:"width 1.2s cubic-bezier(0.4,0,0.2,1)",
                    boxShadow: pct >= 70 ? `0 0 8px ${color}66` : "" }} />
    </div>
  )
}

function ProgressRing({ pct, color, size=60 }) {
  const r    = (size/2) - 5
  const circ = 2 * Math.PI * r
  const [dash, setDash] = useState(0)
  useEffect(() => { const t = setTimeout(() => setDash((pct/100)*circ), 150); return () => clearTimeout(t) }, [pct])
  return (
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)", flexShrink:0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg3)" strokeWidth={5}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={5}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition:"stroke-dasharray 1.2s cubic-bezier(0.4,0,0.2,1)" }}/>
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={11} fontWeight={700} fontFamily="var(--font)"
        style={{ transform:"rotate(90deg)", transformOrigin:`${size/2}px ${size/2}px` }}>
        {pct}%
      </text>
    </svg>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:16,
                   padding:"18px 20px", marginBottom:14 }}>
      {[100,60,80,40].map((w,i) => (
        <div key={i} style={{ height:12, borderRadius:6, background:"var(--bg3)",
                               width:`${w}%`, marginBottom:10,
                               animation:"pulse 1.5s ease-in-out infinite" }} />
      ))}
    </div>
  )
}

function StreakGrid({ sessions }) {
  const today   = new Date(), days = 84
  const doneSet = new Set(sessions.map(s => { const d = new Date(s.created_at); return d.toDateString() }))
  const cells   = Array.from({length:days}, (_,i) => {
    const d = new Date(today); d.setDate(d.getDate() - (days-1-i)); return { d, done: doneSet.has(d.toDateString()) }
  })
  let streak = 0
  for (let i = cells.length-1; i >= 0; i--) { if (cells[i].done) streak++; else if (i < cells.length-1) break }
  const cols = []
  for (let c = 0; c < 12; c++) cols.push(cells.slice(c*7, (c+1)*7))
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <span style={{ fontSize:14, fontWeight:700, color:"var(--text)" }}>
          {streak > 0 ? `🔥 ${streak}-day streak` : "🔥 Start your streak today"}
        </span>
        <span style={{ fontSize:11, fontWeight:600, padding:"2px 10px", borderRadius:20,
                        background: streak>=7?"rgba(34,197,94,0.12)":streak>=3?"rgba(245,158,11,0.12)":"var(--bg3)",
                        color: streak>=7?"var(--green)":streak>=3?"var(--amber)":"var(--text3)" }}>
          {streak>=7?"Legend 🏆":streak>=3?"On fire!":streak>0?"Keep going!":"Day 0"}
        </span>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(12,1fr)", gap:3 }}>
        {cols.map((col,ci) => (
          <div key={ci} style={{ display:"flex", flexDirection:"column", gap:3 }}>
            {col.map((c,di) => (
              <div key={di} title={c.d.toDateString()} style={{
                width:"100%", aspectRatio:"1", borderRadius:3,
                background: c.done ? "var(--green)" : "var(--bg3)",
                opacity: c.done ? 1 : 0.35, transition:"all 0.2s"
              }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function BadgeShelf({ badges }) {
  if (badges.length === 0) return (
    <div style={{ textAlign:"center", padding:"20px 0", color:"var(--text3)", fontSize:13 }}>
      No badges yet. Complete your first quiz!
    </div>
  )
  return (
    <div style={{ display:"flex", flexWrap:"wrap", gap:10 }}>
      {badges.map((b,i) => (
        <div key={i} title={b.desc}
          style={{ background: RARITY_BG[b.rarity]||"var(--bg2)",
                   border: `1px solid ${RARITY_COLORS[b.rarity]||"var(--border)"}44`,
                   borderRadius:12, padding:"10px 12px", textAlign:"center", minWidth:80,
                   boxShadow: `0 0 12px ${RARITY_COLORS[b.rarity]||"transparent"}22` }}>
          <div style={{ fontSize:22 }}>{b.icon}</div>
          <div style={{ fontSize:10, fontWeight:700, color: RARITY_COLORS[b.rarity]||"var(--text2)", marginTop:4 }}>{b.name}</div>
          <div style={{ fontSize:9, color:"var(--text3)", textTransform:"capitalize" }}>{b.rarity}</div>
        </div>
      ))}
    </div>
  )
}

function SubjectCard({ subject, onStartQuiz, onQuickRecommend }) {
  const [expanded, setExpanded] = useState(false)
  const prog  = subject.progress
  const pct   = Math.round(prog.avg_mastery * 100)
  const col   = subject.color
  const final = subject.final_assessment
  return (
    <div style={{ background:"var(--surface)", borderRadius:16, padding:"18px 20px", marginBottom:14,
                   border:`1px solid ${expanded ? col+"55" : "var(--border)"}`,
                   transition:"border-color 0.2s, box-shadow 0.2s",
                   boxShadow: expanded ? `0 0 20px ${col}11` : "none" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", cursor:"pointer" }}
           onClick={() => setExpanded(e => !e)}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:42, height:42, borderRadius:12, background:`${col}22`,
                         border:`1px solid ${col}44`, display:"flex", alignItems:"center",
                         justifyContent:"center", fontSize:20 }}>{subject.icon}</div>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:"var(--text)" }}>{subject.label}</div>
            <div style={{ fontSize:11, color:"var(--text3)" }}>
              {prog.mastered}/{prog.total} mastered
              {final?.completed && ` · 🏆 ${Math.round((final.mastery||0)*100)}% certified`}
            </div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <ProgressRing pct={pct} color={col} size={58}/>
          <span style={{ fontSize:11, color:"var(--text3)" }}>{expanded?"▲":"▼"}</span>
        </div>
      </div>

      {final?.unlocked && !final?.completed && (
        <div style={{ background:`${col}15`, border:`1px solid ${col}44`, borderRadius:10,
                       padding:"10px 14px", marginTop:12, display:"flex",
                       justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:12, fontWeight:700, color:col }}>🏆 Final Assessment Unlocked!</div>
            <div style={{ fontSize:11, color:"var(--text3)" }}>20 questions · Earn your badge</div>
          </div>
          <button onClick={() => onStartQuiz(subject.key, `${subject.key}::_final_assessment`, true)}
            style={{ padding:"6px 14px", background:col, color:"#fff", border:"none",
                     borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"var(--font)" }}>
            Take it →
          </button>
        </div>
      )}
      {final?.completed && (
        <div style={{ background:"rgba(34,197,94,0.08)", border:"1px solid rgba(34,197,94,0.25)",
                       borderRadius:10, padding:"8px 14px", marginTop:10,
                       fontSize:12, color:"var(--green)", fontWeight:600 }}>
          🏆 Certified · {Math.round((final.mastery||0)*100)}%
        </div>
      )}
      {!final?.unlocked && (final?.topics_remaining||0) > 0 && (
        <div style={{ fontSize:11, color:"var(--text3)", marginTop:8 }}>
          🔒 {final?.topics_remaining} more topic{(final?.topics_remaining)>1?"s":""} to unlock Final Assessment
        </div>
      )}

      <div style={{ display:"flex", gap:8, marginTop:12 }}>
        <button onClick={() => onQuickRecommend(subject.key)}
          style={{ padding:"6px 14px", background:"transparent", border:`1px solid ${col}`,
                   borderRadius:8, fontSize:12, fontWeight:600, color:col,
                   cursor:"pointer", fontFamily:"var(--font)" }}>
          ⚡ Mission
        </button>
        <button onClick={() => setExpanded(e => !e)}
          style={{ padding:"6px 14px", background:"var(--bg2)", border:"1px solid var(--border)",
                   borderRadius:8, fontSize:12, color:"var(--text2)",
                   cursor:"pointer", fontFamily:"var(--font)" }}>
          {expanded ? "Hide topics" : "View topics"}
        </button>
      </div>

      {expanded && (
        <div style={{ marginTop:14, borderTop:"1px solid var(--border)", paddingTop:14 }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))", gap:8 }}>
            {subject.topics.map(t => {
              const tpct   = Math.round(t.effective_mastery * 100)
              const tcol   = masteryColor(tpct)
              const locked = t.prereqs.length > 0 && t.raw_mastery === 0 && t.session_count === 0
              const isDue  = t.next_review && new Date(t.next_review) <= new Date()
              return (
                <div key={t.id} onClick={() => !locked && onStartQuiz(subject.key, t.id, false)}
                  style={{ background:"var(--bg2)",
                            border:`1px solid ${locked ? "var(--border)" : isDue ? "var(--amber)" : tcol+"55"}`,
                            borderRadius:10, padding:"10px 12px", opacity: locked ? 0.4 : 1,
                            cursor: locked ? "not-allowed" : "pointer", transition:"all 0.15s",
                            boxShadow: isDue ? "0 0 8px rgba(245,158,11,0.2)" : "" }}>
                  <div style={{ fontSize:11, fontWeight:600, textTransform:"capitalize",
                                  color:"var(--text)", marginBottom:3 }}>
                    {t.name.replace(/_/g," ")}
                    {isDue && <span style={{ marginLeft:4, fontSize:9, color:"var(--amber)" }}>📅</span>}
                  </div>
                  <div style={{ fontSize:9, color:"var(--text3)", marginBottom:5 }}>
                    {"●".repeat(t.difficulty)}{"○".repeat(5-t.difficulty)}
                  </div>
                  <AnimatedBar pct={tpct} color={tcol}/>
                  <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                    <span style={{ fontSize:10, color:tcol, fontWeight:700 }}>{tpct}%</span>
                    <span style={{ fontSize:9, color:"var(--text3)" }}>
                      {locked?"🔒":tpct>=65?"✓":t.days_since>0?timeAgo(t.next_review):tpct>0?"→":"Start"}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Tutor bubble shown on dashboard ───────────────────────────
function TutorBubble({ tutor, onChangeTutor }) {
  if (!tutor) return null
  return (
    <div onClick={onChangeTutor} title="Click to change tutor"
      style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer",
                background:"var(--bg2)", border:`1.5px solid ${tutor.tutorColor}55`,
                borderRadius:24, padding:"6px 14px 6px 8px",
                boxShadow:`0 0 14px ${tutor.tutorColor}22`,
                transition:"all 0.2s" }}>
      {/* Student avatar */}
      <span style={{ fontSize:20, lineHeight:1 }}>{tutor.avatar}</span>
      {/* Divider */}
      <span style={{ fontSize:12, color:"var(--border2)" }}>×</span>
      {/* Tutor */}
      <span style={{ fontSize:20, lineHeight:1 }}>{tutor.tutorEmoji}</span>
      <div>
        <div style={{ fontSize:12, fontWeight:700, color:tutor.tutorColor, lineHeight:1 }}>
          {tutor.tutorName}
        </div>
        <div style={{ fontSize:10, color:"var(--text3)", lineHeight:1.3 }}>your tutor ✎</div>
      </div>
    </div>
  )
}

export default function Dashboard({ api, studentId, studentName, appName, tutor,
                                     onRecommend, onLogout, dark, toggleDark,
                                     onAnalytics, onChangeTutor }) {
  const [data, setData]             = useState(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [recLoading, setRecLoading] = useState(null)
  const [toast, setToast]           = useState(null)
  const [showMap, setShowMap]       = useState(false)

  const toast_ = (msg, type="info") => { setToast({msg,type}); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(() => {
    setLoading(true)
    fetch(`${api}/dashboard/${studentId}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [api, studentId])

  useEffect(() => { load() }, [load])

  function handleQuickRecommend(subjKey) {
    setRecLoading(subjKey)
    fetch(`${api}/recommend/${studentId}/${subjKey}`)
      .then(r => r.json())
      .then(rec => { setRecLoading(null); onRecommend(rec) })
      .catch(e => { setRecLoading(null); toast_(e.message, "error") })
  }

  function handleStartQuiz(subjKey, topicId, isFinal=false) {
    onRecommend({
      topic: topicId, topic_name: topicId.split("::")?.pop(),
      subject: subjKey,
      reason: isFinal ? "Final Assessment — 20 questions across all topics!" : "You selected this topic directly.",
      effective_mastery: 0.3, days_since: 0, is_final: isFinal
    })
  }

  const masteryMap = {}
  if (data) Object.values(data.subjects).forEach(sub => sub.topics.forEach(t => { masteryMap[t.id] = t }))

  if (loading) return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                     padding:"12px 28px", borderBottom:"1px solid var(--border)", background:"var(--surface)" }}>
        <div style={{ height:20, width:120, background:"var(--bg3)", borderRadius:6, animation:"pulse 1.5s infinite" }}/>
        <div style={{ height:32, width:80, background:"var(--bg3)", borderRadius:8, animation:"pulse 1.5s infinite" }}/>
      </div>
      <div style={{ maxWidth:"100%", padding:"24px 28px" }}>
        <div style={{ height:80, background:"var(--surface)", borderRadius:16, marginBottom:20,
                       animation:"pulse 1.5s infinite", border:"1px solid var(--border)" }}/>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ height:80, background:"var(--surface)", borderRadius:14,
                                                      animation:"pulse 1.5s infinite", border:"1px solid var(--border)" }}/>)}
        </div>
        {[1,2,3].map(i => <SkeletonCard key={i}/>)}
      </div>
    </div>
  )

  if (error) return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center",
                   justifyContent:"center", minHeight:"100vh", background:"var(--bg)" }}>
      <div style={{ background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)",
                     borderRadius:12, padding:"16px 20px", color:"var(--red)", maxWidth:400, textAlign:"center" }}>
        <div style={{ fontWeight:700, marginBottom:4 }}>Cannot reach API</div>
        <div style={{ fontSize:12 }}>{error}</div>
      </div>
    </div>
  )

  const subjects      = Object.values(data.subjects)
  const overallPct    = Math.round(subjects.reduce((s,sub) => s + sub.progress.avg_mastery, 0) / subjects.length * 100)
  const masteredCount = subjects.reduce((s,sub) => s + sub.progress.mastered, 0)
  const totalCount    = subjects.reduce((s,sub) => s + sub.progress.total, 0)
  const badgeCount    = data.badge_count || 0
  const dueCount      = (data.due_topics||[]).length
  const firstName     = studentName?.split(" ")[0] || studentName
  const hour          = new Date().getHours()
  const greeting      = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

  const warnings = []
  subjects.forEach(sub => {
    sub.topics.forEach(t => {
      const raw = Math.round(t.raw_mastery*100), eff = Math.round(t.effective_mastery*100)
      if (t.days_since > 5 && raw > 20 && raw-eff > 8)
        warnings.push({...t, subjColor:sub.color, raw, eff})
    })
  })

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      {showMap && <ConceptMap masteryData={masteryMap} onStartQuiz={handleStartQuiz} onClose={() => setShowMap(false)}/>}

      {toast && (
        <div style={{ position:"fixed", top:20, right:20, zIndex:999, padding:"10px 18px",
                       background: toast.type==="error" ? "var(--red)" : "var(--accent)",
                       color:"#fff", borderRadius:10, fontWeight:600, fontSize:13 }}>
          {toast.msg}
        </div>
      )}

      {/* ── Navbar ──────────────────────────────────────────── */}
      <nav style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                     padding:"10px 24px", borderBottom:"1px solid var(--border)",
                     background:"var(--surface)", position:"sticky", top:0, zIndex:100 }}>
        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:22, color:"var(--accent)" }}>⬡</span>
          <span style={{ fontSize:17, fontWeight:800, color:"var(--text)" }}>{appName}</span>
        </div>

        {/* Tutor bubble — centre of navbar */}
        <TutorBubble tutor={tutor} onChangeTutor={onChangeTutor}/>

        {/* Actions */}
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          <button onClick={() => setShowMap(true)} style={s.navBtn}>🗺 Map</button>
          <button onClick={onAnalytics} style={s.navBtn}>📊 Analytics</button>
          <button onClick={toggleDark} style={s.iconBtn}>{dark?"☀":"◑"}</button>
          <button onClick={onLogout} style={s.ghostBtn}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth:"100%", padding:"0 28px 40px" }}>
        {/* ── Hero banner ─────────────────────────────────── */}
        <div style={{ borderRadius:18, padding:"22px 26px", marginBottom:22, marginTop:22,
                       display:"flex", justifyContent:"space-between", alignItems:"center",
                       flexWrap:"wrap", gap:14, border:"1px solid var(--border)",
                       background:"linear-gradient(135deg,rgba(124,109,250,0.1) 0%,rgba(6,182,212,0.06) 100%)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            {/* Big avatar display */}
            {tutor && (
              <div style={{ width:60, height:60, borderRadius:18,
                             background:`${tutor.tutorColor}22`,
                             border:`2px solid ${tutor.tutorColor}44`,
                             display:"flex", alignItems:"center",
                             justifyContent:"center", fontSize:32, flexShrink:0 }}>
                {tutor.avatar}
              </div>
            )}
            <div>
              <h1 style={{ fontSize:24, fontWeight:800, color:"var(--text)", marginBottom:4 }}>
                {greeting}, {firstName}! 👋
              </h1>
              <p style={{ fontSize:13, color:"var(--text2)" }}>
                {masteredCount}/{totalCount} topics mastered · {badgeCount} badge{badgeCount!==1?"s":""}
                {dueCount > 0 && <span style={{ color:"var(--amber)", marginLeft:8 }}>📅 {dueCount} due today</span>}
              </p>
              {tutor && (
                <div style={{ fontSize:12, color:"var(--text3)", marginTop:5, display:"flex", alignItems:"center", gap:5 }}>
                  <span>{tutor.tutorEmoji}</span>
                  <span>Guided by <strong style={{ color:tutor.tutorColor }}>{tutor.tutorName}</strong></span>
                </div>
              )}
            </div>
          </div>
          <button onClick={() => handleQuickRecommend(subjects[0]?.key||"dsa")}
                  disabled={!!recLoading}
                  style={{ padding:"10px 20px", background:"var(--accent)", color:"#fff",
                            borderRadius:10, fontSize:13, fontWeight:700, border:"none",
                            display:"flex", alignItems:"center", gap:6,
                            cursor:"pointer", fontFamily:"var(--font)" }}>
            ⚡ Get today's mission
          </button>
        </div>

        {/* ── Stats row ───────────────────────────────────── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:22 }}>
          {[
            { label:"Overall mastery", val:`${overallPct}%`,             col:"var(--accent)" },
            { label:"Topics mastered", val:`${masteredCount}/${totalCount}`, col:"var(--green)" },
            { label:"Badges earned",   val:badgeCount,                   col:"var(--amber)" },
            { label:"Due for review",  val:dueCount,                     col:dueCount>0?"var(--amber)":"var(--text3)" },
          ].map((stat,i) => (
            <div key={i} style={{ background:"var(--surface)", border:"1px solid var(--border)",
                                   borderRadius:14, padding:"16px 18px" }}>
              <div style={{ fontSize:24, fontWeight:800, color:stat.col }}>{stat.val}</div>
              <div style={{ fontSize:11, color:"var(--text3)", marginTop:3 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 340px", gap:20, alignItems:"start" }}>
          {/* ── LEFT: subjects ────────────────────────────── */}
          <div>
            {warnings.length > 0 && (
              <div style={{ background:"rgba(239,68,68,0.05)", border:"1px solid rgba(239,68,68,0.2)",
                             borderRadius:14, padding:"14px 18px", marginBottom:18 }}>
                <div style={{ fontSize:13, fontWeight:700, color:"var(--red)", marginBottom:10 }}>
                  ⚠ Forgetting curve — {warnings.length} topic{warnings.length>1?"s":""} at risk
                </div>
                {warnings.slice(0,4).map((w,i) => (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                                         padding:"7px 0", borderBottom:"1px solid rgba(255,255,255,0.04)" }}>
                    <div>
                      <span style={{ fontWeight:600, fontSize:13, textTransform:"capitalize" }}>
                        {w.name.replace(/_/g," ")}
                      </span>
                      <span style={{ fontSize:11, color:"var(--red)", marginLeft:8 }}>
                        {w.raw}%→{w.eff}% · {w.days_since}d ago
                      </span>
                    </div>
                    <button onClick={() => handleQuickRecommend(w.subject)}
                      style={{ padding:"3px 10px", background:"transparent",
                               border:"1px solid var(--red)", borderRadius:6,
                               fontSize:11, color:"var(--red)",
                               cursor:"pointer", fontFamily:"var(--font)" }}>
                      Revise
                    </button>
                  </div>
                ))}
              </div>
            )}

            {dueCount > 0 && (
              <div style={{ background:"rgba(245,158,11,0.06)", border:"1px solid rgba(245,158,11,0.25)",
                             borderRadius:14, padding:"14px 18px", marginBottom:18 }}>
                <div style={{ fontSize:13, fontWeight:700, color:"var(--amber)", marginBottom:10 }}>
                  📅 SRS review queue — {dueCount} topic{dueCount!==1?"s":""} due today
                </div>
                {(data.due_topics||[]).slice(0,4).map((d2,i) => {
                  const subjKey = d2.topic?.split("::")?.[0]
                  const topicNm = d2.topic?.split("::")?.[1]?.replace(/_/g," ")
                  return (
                    <div key={i} style={{ display:"flex", justifyContent:"space-between",
                                           alignItems:"center", padding:"6px 0",
                                           borderBottom:"1px solid rgba(255,255,255,0.04)" }}>
                      <span style={{ fontSize:13, fontWeight:500, textTransform:"capitalize" }}>{topicNm}</span>
                      <button onClick={() => handleStartQuiz(subjKey, d2.topic, false)}
                        style={{ padding:"3px 10px", background:"transparent",
                                 border:"1px solid var(--amber)", borderRadius:6,
                                 fontSize:11, color:"var(--amber)",
                                 cursor:"pointer", fontFamily:"var(--font)" }}>
                        Review
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            <div style={{ fontSize:14, fontWeight:700, color:"var(--text)", marginBottom:14 }}>Your subjects</div>
            {subjects.map(sub => (
              <SubjectCard key={sub.key} subject={sub}
                onStartQuiz={handleStartQuiz} onQuickRecommend={handleQuickRecommend}/>
            ))}
          </div>

          {/* ── RIGHT sidebar ─────────────────────────────── */}
          <div>
            {/* Tutor card */}
            {tutor && (
              <div style={{ background:"var(--surface)", border:`1.5px solid ${tutor.tutorColor}44`,
                             borderRadius:16, padding:"16px 18px", marginBottom:16,
                             boxShadow:`0 0 20px ${tutor.tutorColor}11` }}>
                <div style={{ fontSize:12, fontWeight:700, color:"var(--text3)",
                               textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12 }}>
                  Your tutor
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                  <div style={{ fontSize:44 }}>{tutor.tutorEmoji}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:18, fontWeight:800, color:tutor.tutorColor }}>
                      {tutor.tutorName}
                    </div>
                    <div style={{ fontSize:12, color:"var(--text3)", marginTop:2 }}>
                      Your avatar: {tutor.avatar}
                    </div>
                  </div>
                  <button onClick={onChangeTutor}
                    style={{ padding:"6px 12px", background:"var(--bg2)",
                              border:"1px solid var(--border)", borderRadius:8,
                              fontSize:11, color:"var(--text2)",
                              cursor:"pointer", fontFamily:"var(--font)" }}>
                    Change ✎
                  </button>
                </div>
              </div>
            )}

            {/* Streak */}
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)",
                           borderRadius:16, padding:"18px 20px", marginBottom:16 }}>
              <StreakGrid sessions={data.recent_sessions}/>
            </div>

            {/* Badges */}
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)",
                           borderRadius:16, padding:"18px 20px", marginBottom:16 }}>
              <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:"var(--text)" }}>
                Badges ({badgeCount})
              </div>
              <BadgeShelf badges={data.badges||[]}/>
            </div>

            {/* Recent sessions */}
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)",
                           borderRadius:16, padding:"18px 20px" }}>
              <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:"var(--text)" }}>
                Recent sessions
              </div>
              {(data.recent_sessions||[]).length === 0 && (
                <div style={{ fontSize:12, color:"var(--text3)", textAlign:"center", padding:"20px 0" }}>
                  No sessions yet. Take your first quiz!
                </div>
              )}
              {(data.recent_sessions||[]).slice(0,6).map((sess,i) => {
                const topicNm = (sess.topic||"").split("::").pop().replace(/_/g," ")
                const subjKey = (sess.topic||"").split("::")[0]
                const col     = Object.values(data.subjects).find(sub => sub.key===subjKey)?.color || "var(--accent)"
                return (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:10,
                                         padding:"8px 0", borderBottom:"1px solid var(--border)" }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:col, flexShrink:0 }}/>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:12, fontWeight:600, textTransform:"capitalize" }}>{topicNm}</div>
                      <div style={{ fontSize:10, color:"var(--text3)" }}>
                        {Math.round((sess.score_pct||0)*100)}% · {timeAgo(sess.created_at)}
                      </div>
                    </div>
                    <div style={{ fontSize:12, fontWeight:700, color:"var(--green)" }}>
                      {Math.round((sess.mastery_after||0)*100)}%
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
    </div>
  )
}

const s = {
  navBtn:   { padding:"7px 14px", background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:8, color:"var(--text2)", fontSize:13, cursor:"pointer", fontFamily:"var(--font)" },
  iconBtn:  { padding:"7px 12px", background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:8, color:"var(--text)", fontSize:15, cursor:"pointer" },
  ghostBtn: { padding:"7px 14px", background:"transparent", border:"1px solid var(--border)", borderRadius:8, color:"var(--text2)", fontSize:13, cursor:"pointer", fontFamily:"var(--font)" },
}