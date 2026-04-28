import { useState, useCallback, useEffect } from "react"

const RARITY_COLORS = {common:"#6b7280",uncommon:"#8b5cf6",rare:"#06b6d4",epic:"#a855f7",legendary:"#f59e0b"}
const RARITY_BG     = {common:"rgba(107,114,128,0.1)",uncommon:"rgba(139,92,246,0.1)",rare:"rgba(6,182,212,0.1)",epic:"rgba(168,85,247,0.1)",legendary:"rgba(245,158,11,0.12)"}

function timeAgo(iso) {
  if (!iso) return ""
  const d = (Date.now() - new Date(iso)) / 1000
  if (d < 60)    return "just now"
  if (d < 3600)  return `${Math.floor(d/60)}m ago`
  if (d < 86400) return `${Math.floor(d/3600)}h ago`
  return `${Math.floor(d/86400)}d ago`
}

function mc(pct) {
  if (pct >= 70) return "#22c55e"
  if (pct >= 40) return "#f59e0b"
  return pct > 0 ? "#ef4444" : "#3a3a48"
}

function AnimBar({ pct, color }) {
  const [w, setW] = useState(0)
  useEffect(() => { const t = setTimeout(() => setW(pct), 120); return () => clearTimeout(t) }, [pct])
  return (
    <div style={{background:"var(--bg3)",borderRadius:6,height:9,overflow:"hidden"}}>
      <div style={{width:`${w}%`,height:9,background:color,borderRadius:6,
                    transition:"width 1.2s cubic-bezier(0.4,0,0.2,1)",
                    boxShadow:pct>=70?`0 0 8px ${color}66`:""}}/>
    </div>
  )
}

function Ring({ pct, color, size=60 }) {
  const r = (size/2)-5, circ = 2*Math.PI*r
  const [dash, setDash] = useState(0)
  useEffect(() => { const t = setTimeout(() => setDash((pct/100)*circ), 160); return () => clearTimeout(t) }, [pct])
  return (
    <svg width={size} height={size} style={{transform:"rotate(-90deg)",flexShrink:0}}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg3)" strokeWidth={5}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={5}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{transition:"stroke-dasharray 1.2s cubic-bezier(0.4,0,0.2,1)"}}/>
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={11} fontWeight={700} fontFamily="var(--font)"
        style={{transform:"rotate(90deg)",transformOrigin:`${size/2}px ${size/2}px`}}>
        {pct}%
      </text>
    </svg>
  )
}

function StreakGrid({ sessions }) {
  const today = new Date(), days = 84
  const done  = new Set(sessions.map(s => new Date(s.created_at).toDateString()))
  const cells = Array.from({length:days},(_,i) => {
    const d = new Date(today); d.setDate(d.getDate()-(days-1-i)); return {d, on:done.has(d.toDateString())}
  })
  let streak = 0
  for (let i=cells.length-1;i>=0;i--) { if(cells[i].on) streak++; else if(i<cells.length-1) break }
  const cols = Array.from({length:12},(_,c) => cells.slice(c*7,(c+1)*7))
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <span style={{fontSize:14,fontWeight:700}}>
          {streak>0?`🔥 ${streak}-day streak`:"🔥 Start your streak today"}
        </span>
        <span style={{fontSize:11,fontWeight:600,padding:"2px 10px",borderRadius:20,
          background:streak>=7?"rgba(34,197,94,0.12)":streak>=3?"rgba(245,158,11,0.12)":"var(--bg3)",
          color:streak>=7?"var(--green)":streak>=3?"var(--amber)":"var(--text3)"}}>
          {streak>=7?"Legend 🏆":streak>=3?"On fire!":streak>0?"Keep going!":"Day 0"}
        </span>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(12,1fr)",gap:3}}>
        {cols.map((col,ci) => (
          <div key={ci} style={{display:"flex",flexDirection:"column",gap:3}}>
            {col.map((c,di) => (
              <div key={di} title={c.d.toDateString()} style={{
                width:"100%",aspectRatio:"1",borderRadius:3,
                background:c.on?"var(--green)":"var(--bg3)",
                opacity:c.on?1:0.35,transition:"all 0.2s"}}/>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function BadgeShelf({ badges }) {
  if (!badges || badges.length===0) return (
    <div style={{textAlign:"center",padding:"18px 0",color:"var(--text3)",fontSize:13}}>
      No badges yet. Complete your first quiz!
    </div>
  )
  return (
    <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
      {badges.map((b,i) => (
        <div key={i} title={b.desc}
          style={{background:RARITY_BG[b.rarity]||"var(--bg2)",
            border:`1px solid ${RARITY_COLORS[b.rarity]||"var(--border)"}55`,
            borderRadius:12,padding:"10px 12px",textAlign:"center",minWidth:76,
            boxShadow:`0 0 12px ${RARITY_COLORS[b.rarity]||"transparent"}22`}}>
          <div style={{fontSize:22}}>{b.icon}</div>
          <div style={{fontSize:10,fontWeight:700,color:RARITY_COLORS[b.rarity]||"var(--text2)",marginTop:4}}>{b.name}</div>
          <div style={{fontSize:9,color:"var(--text3)",textTransform:"capitalize"}}>{b.rarity}</div>
        </div>
      ))}
    </div>
  )
}

function SubjectCard({ subject, onStartQuiz, onMission }) {
  const [open, setOpen] = useState(false)
  const prog = subject.progress
  const pct  = Math.round(prog.avg_mastery*100)
  const col  = subject.color
  const fin  = subject.final_assessment

  return (
    <div style={{background:"var(--surface)",borderRadius:16,padding:"18px 20px",marginBottom:14,
      border:`1px solid ${open?col+"55":"var(--border)"}`,
      transition:"border-color 0.2s,box-shadow 0.2s",
      boxShadow:open?`0 0 20px ${col}11`:"none"}}>

      {/* Header row */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}}
           onClick={()=>setOpen(o=>!o)}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:42,height:42,borderRadius:12,background:`${col}22`,
            border:`1px solid ${col}44`,display:"flex",alignItems:"center",
            justifyContent:"center",fontSize:20}}>{subject.icon}</div>
          <div>
            <div style={{fontSize:14,fontWeight:700,color:"var(--text)"}}>{subject.label}</div>
            <div style={{fontSize:11,color:"var(--text3)"}}>
              {prog.mastered}/{prog.total} mastered
              {fin?.completed&&` · 🏆 ${Math.round((fin.mastery||0)*100)}% certified`}
            </div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <Ring pct={pct} color={col} size={56}/>
          <span style={{fontSize:10,color:"var(--text3)"}}>{open?"▲":"▼"}</span>
        </div>
      </div>

      {/* Final assessment banner */}
      {fin?.unlocked&&!fin?.completed&&(
        <div style={{background:`${col}15`,border:`1px solid ${col}44`,borderRadius:10,
          padding:"10px 14px",marginTop:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:col}}>🏆 Final Assessment Unlocked!</div>
            <div style={{fontSize:11,color:"var(--text3)"}}>20 questions · Earn your badge</div>
          </div>
          <button onClick={()=>onStartQuiz(subject.key,`${subject.key}::_final_assessment`,true)}
            style={{padding:"6px 14px",background:col,color:"#fff",border:"none",
              borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"var(--font)"}}>
            Take it →
          </button>
        </div>
      )}
      {fin?.completed&&(
        <div style={{background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.25)",
          borderRadius:10,padding:"8px 14px",marginTop:10,fontSize:12,
          color:"var(--green)",fontWeight:600}}>
          🏆 Certified · {Math.round((fin.mastery||0)*100)}%
        </div>
      )}
      {!fin?.unlocked&&(fin?.topics_remaining||0)>0&&(
        <div style={{fontSize:11,color:"var(--text3)",marginTop:8}}>
          🔒 {fin.topics_remaining} more topic{fin.topics_remaining>1?"s":""} to unlock Final Assessment
        </div>
      )}

      {/* Buttons */}
      <div style={{display:"flex",gap:8,marginTop:12}}>
        <button onClick={()=>onMission(subject.key)}
          style={{padding:"6px 14px",background:"transparent",border:`1px solid ${col}`,
            borderRadius:8,fontSize:12,fontWeight:600,color:col,cursor:"pointer",fontFamily:"var(--font)"}}>
          ⚡ Mission
        </button>
        <button onClick={()=>setOpen(o=>!o)}
          style={{padding:"6px 14px",background:"var(--bg2)",border:"1px solid var(--border)",
            borderRadius:8,fontSize:12,color:"var(--text2)",cursor:"pointer",fontFamily:"var(--font)"}}>
          {open?"Hide topics":"View topics"}
        </button>
      </div>

      {/* Topics grid */}
      {open&&(
        <div style={{marginTop:14,borderTop:"1px solid var(--border)",paddingTop:14}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))",gap:8}}>
            {subject.topics.map(t => {
              const tp = Math.round(t.effective_mastery*100)
              const tc = mc(tp)
              const lk = t.prereqs.length>0&&t.raw_mastery===0&&t.session_count===0
              const due= t.next_review&&new Date(t.next_review)<=new Date()
              return (
                <div key={t.id} onClick={()=>!lk&&onStartQuiz(subject.key,t.id,false)}
                  style={{background:"var(--bg2)",
                    border:`1px solid ${lk?"var(--border)":due?"var(--amber)":tc+"55"}`,
                    borderRadius:10,padding:"10px 12px",opacity:lk?0.4:1,
                    cursor:lk?"not-allowed":"pointer",transition:"all 0.15s",
                    boxShadow:due?"0 0 8px rgba(245,158,11,0.2)":""}}>
                  <div style={{fontSize:11,fontWeight:600,textTransform:"capitalize",
                    color:"var(--text)",marginBottom:3}}>
                    {t.name.replace(/_/g," ")}
                    {due&&<span style={{marginLeft:4,fontSize:9,color:"var(--amber)"}}>📅</span>}
                  </div>
                  <div style={{fontSize:9,color:"var(--text3)",marginBottom:5}}>
                    {"●".repeat(t.difficulty)}{"○".repeat(5-t.difficulty)}
                  </div>
                  <AnimBar pct={tp} color={tc}/>
                  <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                    <span style={{fontSize:10,color:tc,fontWeight:700}}>{tp}%</span>
                    <span style={{fontSize:9,color:"var(--text3)"}}>
                      {lk?"🔒":tp>=65?"✓":tp>0?"→":"Start"}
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

function TutorBubble({ tutor, onClick }) {
  if (!tutor) return null
  return (
    <div onClick={onClick} title="Change tutor"
      style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",
        background:"var(--bg2)",border:`1.5px solid ${tutor.tutorColor}55`,
        borderRadius:24,padding:"5px 14px 5px 8px",
        boxShadow:`0 0 14px ${tutor.tutorColor}22`}}>
      <span style={{fontSize:20}}>{tutor.avatar}</span>
      <span style={{fontSize:16}}>×</span>
      <span style={{fontSize:20}}>{tutor.tutorEmoji}</span>
      <div>
        <div style={{fontSize:12,fontWeight:700,color:tutor.tutorColor,lineHeight:1}}>
          {tutor.tutorName}
        </div>
        <div style={{fontSize:10,color:"var(--text3)",lineHeight:1.4}}>your tutor ✎</div>
      </div>
    </div>
  )
}

export default function Dashboard({
  api, studentId, studentName, appName, tutor,
  onRecommend, onLogout, dark, toggleDark,
  onAnalytics, onChangeTutor
}) {
  const [data,       setData]       = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)
  const [recLoading, setRecLoading] = useState(null)
  const [toast,      setToast]      = useState(null)
  const [showMap,    setShowMap]    = useState(false)

  const toast_ = (msg,type="info") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000) }

  const load = useCallback(() => {
    setLoading(true)
    fetch(`${api}/dashboard/${studentId}`)
      .then(r => { if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [api, studentId])

  useEffect(() => { load() }, [load])

  function doMission(subjKey) {
    setRecLoading(subjKey)
    fetch(`${api}/recommend/${studentId}/${subjKey}`)
      .then(r=>r.json())
      .then(rec=>{ setRecLoading(null); onRecommend(rec) })
      .catch(e=>{ setRecLoading(null); toast_(e.message,"error") })
  }

  function doQuiz(subjKey, topicId, isFinal=false) {
    onRecommend({
      topic:topicId, topic_name:topicId.split("::").pop(),
      subject:subjKey,
      reason:isFinal?"Final Assessment — 20 questions!":"Direct topic quiz",
      effective_mastery:0.3, days_since:0, is_final:isFinal
    })
  }

  // Lazy-load ConceptMap only when needed
  const [ConceptMap, setConceptMap] = useState(null)
  useEffect(()=>{
    if (showMap && !ConceptMap) {
      import("./ConceptMap").then(m => setConceptMap(()=>m.default)).catch(()=>setShowMap(false))
    }
  },[showMap])

  // ── Loading skeleton ───────────────────────────────────────────
  if (loading) return (
    <div style={{minHeight:"100vh",background:"var(--bg)"}}>
      <div style={{padding:"12px 28px",borderBottom:"1px solid var(--border)",background:"var(--surface)",display:"flex",justifyContent:"space-between"}}>
        <div style={{height:20,width:120,background:"var(--bg3)",borderRadius:6,animation:"pulse 1.5s infinite"}}/>
        <div style={{height:32,width:80,background:"var(--bg3)",borderRadius:8,animation:"pulse 1.5s infinite"}}/>
      </div>
      <div style={{padding:"24px 28px"}}>
        {[1,2,3,4].map(i=>(
          <div key={i} style={{height:80,background:"var(--surface)",borderRadius:14,marginBottom:14,
            animation:"pulse 1.5s infinite",border:"1px solid var(--border)"}}/>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
    </div>
  )

  if (error) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",minHeight:"100vh",background:"var(--bg)"}}>
      <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",
        borderRadius:12,padding:"16px 20px",color:"var(--red)",maxWidth:400,textAlign:"center"}}>
        <div style={{fontWeight:700,marginBottom:4}}>Cannot reach API</div>
        <div style={{fontSize:12}}>{error}</div>
        <div style={{fontSize:11,marginTop:8,color:"var(--text3)"}}>
          Make sure uvicorn is running: <code>uvicorn api.main:app --reload --port 8000</code>
        </div>
        <button onClick={onLogout} style={{marginTop: 16, padding: "6px 12px", background: "var(--red)", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600}}>
          Sign out & go back
        </button>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
    </div>
  )

  const subjects   = Object.values(data.subjects)
  const overall    = Math.round(subjects.reduce((s,sub)=>s+sub.progress.avg_mastery,0)/subjects.length*100)
  const mastered   = subjects.reduce((s,sub)=>s+sub.progress.mastered,0)
  const total      = subjects.reduce((s,sub)=>s+sub.progress.total,0)
  const badges     = data.badge_count || 0
  const due        = (data.due_topics||[]).length
  const firstName  = (studentName||"").split(" ")[0] || studentName
  const hour       = new Date().getHours()
  const greeting   = hour<12?"Good morning":hour<17?"Good afternoon":"Good evening"

  const warnings = []
  subjects.forEach(sub => sub.topics.forEach(t => {
    const raw=Math.round(t.raw_mastery*100), eff=Math.round(t.effective_mastery*100)
    if (t.days_since>5&&raw>20&&raw-eff>8) warnings.push({...t,subjColor:sub.color,col:sub.color,raw,eff})
  }))

  const masteryMap = {}
  subjects.forEach(sub => sub.topics.forEach(t => { masteryMap[t.id]=t }))

  return (
    <div style={{minHeight:"100vh",background:"var(--bg)"}}>
      {/* Concept map overlay */}
      {showMap && ConceptMap && (
        <ConceptMap masteryData={masteryMap} onStartQuiz={doQuiz} onClose={()=>setShowMap(false)}/>
      )}

      {/* Toast */}
      {toast&&(
        <div style={{position:"fixed",top:20,right:20,zIndex:999,padding:"10px 18px",
          background:toast.type==="error"?"var(--red)":"var(--accent)",
          color:"#fff",borderRadius:10,fontWeight:600,fontSize:13,
          animation:"slideIn 0.3s ease"}}>
          {toast.msg}
        </div>
      )}

      {/* ── Navbar ───────────────────────────────────────────── */}
      <nav style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        padding:"10px 24px",borderBottom:"1px solid var(--border)",
        background:"var(--surface)",position:"sticky",top:0,zIndex:100}}>
        {/* Logo — shows app name */}
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:20,color:"var(--accent)"}}>⬡</span>
          <span style={{fontSize:16,fontWeight:800,color:"var(--text)"}}>{appName}</span>
        </div>

        {/* Tutor bubble — centre */}
        <TutorBubble tutor={tutor} onClick={onChangeTutor}/>

        {/* Actions */}
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <button onClick={()=>setShowMap(true)} style={S.nb}>🗺 Map</button>
          <button onClick={onAnalytics} style={S.nb}>📊 Analytics</button>
          <button onClick={toggleDark} style={S.ib}>{dark?"☀":"◑"}</button>
          <button onClick={onLogout} style={S.gb}>Sign out</button>
        </div>
      </nav>

      <div style={{padding:"0 28px 40px"}}>
        {/* ── Hero ─────────────────────────────────────────── */}
        <div style={{borderRadius:18,padding:"22px 26px",marginBottom:22,marginTop:22,
          display:"flex",justifyContent:"space-between",alignItems:"center",
          flexWrap:"wrap",gap:14,border:"1px solid var(--border)",
          background:"linear-gradient(135deg,rgba(124,109,250,0.1) 0%,rgba(6,182,212,0.06) 100%)"}}>
          <div style={{display:"flex",alignItems:"center",gap:16}}>
            {tutor&&(
              <div style={{width:58,height:58,borderRadius:18,
                background:`${tutor.tutorColor}22`,border:`2px solid ${tutor.tutorColor}44`,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,flexShrink:0}}>
                {tutor.avatar}
              </div>
            )}
            <div>
              <h1 style={{fontSize:24,fontWeight:800,color:"var(--text)",marginBottom:4}}>
                {greeting}, {firstName}! 👋
              </h1>
              <p style={{fontSize:13,color:"var(--text2)"}}>
                {mastered}/{total} topics mastered · {badges} badge{badges!==1?"s":""}
                {due>0&&<span style={{color:"var(--amber)",marginLeft:8}}>📅 {due} due today</span>}
              </p>
              {tutor&&(
                <div style={{fontSize:12,color:"var(--text3)",marginTop:5,
                  display:"flex",alignItems:"center",gap:5}}>
                  <span>{tutor.tutorEmoji}</span>
                  <span>Guided by <strong style={{color:tutor.tutorColor}}>{tutor.tutorName}</strong></span>
                </div>
              )}
            </div>
          </div>
          <button onClick={()=>doMission(subjects[0]?.key||"dsa")} disabled={!!recLoading}
            style={{padding:"10px 20px",background:"var(--accent)",color:"#fff",
              borderRadius:10,fontSize:13,fontWeight:700,border:"none",
              display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontFamily:"var(--font)"}}>
            ⚡ Get today's mission
          </button>
        </div>

        {/* ── Stats row ────────────────────────────────────── */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22}}>
          {[
            {label:"Overall mastery",  val:`${overall}%`,       col:"var(--accent)"},
            {label:"Topics mastered",  val:`${mastered}/${total}`,col:"var(--green)"},
            {label:"Badges earned",    val:badges,              col:"var(--amber)"},
            {label:"Due for review",   val:due,                 col:due>0?"var(--amber)":"var(--text3)"},
          ].map((s2,i)=>(
            <div key={i} style={{background:"var(--surface)",border:"1px solid var(--border)",
              borderRadius:14,padding:"16px 18px"}}>
              <div style={{fontSize:24,fontWeight:800,color:s2.col}}>{s2.val}</div>
              <div style={{fontSize:11,color:"var(--text3)",marginTop:3}}>{s2.label}</div>
            </div>
          ))}
        </div>

        {/* ── Two column layout ─────────────────────────── */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:20,alignItems:"start"}}>

          {/* LEFT */}
          <div>
            {/* Decay warnings */}
            {warnings.length>0&&(
              <div style={{background:"rgba(239,68,68,0.05)",border:"1px solid rgba(239,68,68,0.2)",
                borderRadius:14,padding:"14px 18px",marginBottom:18}}>
                <div style={{fontSize:13,fontWeight:700,color:"var(--red)",marginBottom:10}}>
                  ⚠ Forgetting curve — {warnings.length} topic{warnings.length>1?"s":""} at risk
                </div>
                {warnings.slice(0,4).map((w,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",
                    alignItems:"center",padding:"7px 0",
                    borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
                    <div>
                      <span style={{fontWeight:600,fontSize:13,textTransform:"capitalize"}}>
                        {w.name.replace(/_/g," ")}
                      </span>
                      <span style={{fontSize:11,color:"var(--red)",marginLeft:8}}>
                        {w.raw}%→{w.eff}% · {w.days_since}d ago
                      </span>
                    </div>
                    <button onClick={()=>doMission(w.subject)}
                      style={{padding:"3px 10px",background:"transparent",
                        border:"1px solid var(--red)",borderRadius:6,
                        fontSize:11,color:"var(--red)",cursor:"pointer",fontFamily:"var(--font)"}}>
                      Revise
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* SRS due */}
            {due>0&&(
              <div style={{background:"rgba(245,158,11,0.06)",border:"1px solid rgba(245,158,11,0.25)",
                borderRadius:14,padding:"14px 18px",marginBottom:18}}>
                <div style={{fontSize:13,fontWeight:700,color:"var(--amber)",marginBottom:10}}>
                  📅 SRS review queue — {due} topic{due!==1?"s":""} due today
                </div>
                {(data.due_topics||[]).slice(0,4).map((d2,i)=>{
                  const sk=d2.topic?.split("::")?.[0]
                  const tn=d2.topic?.split("::")?.[1]?.replace(/_/g," ")
                  return (
                    <div key={i} style={{display:"flex",justifyContent:"space-between",
                      alignItems:"center",padding:"6px 0",
                      borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
                      <span style={{fontSize:13,fontWeight:500,textTransform:"capitalize"}}>{tn}</span>
                      <button onClick={()=>doQuiz(sk,d2.topic,false)}
                        style={{padding:"3px 10px",background:"transparent",
                          border:"1px solid var(--amber)",borderRadius:6,
                          fontSize:11,color:"var(--amber)",cursor:"pointer",fontFamily:"var(--font)"}}>
                        Review
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            <div style={{fontSize:14,fontWeight:700,color:"var(--text)",marginBottom:14}}>Your subjects</div>
            {subjects.map(sub=>(
              <SubjectCard key={sub.key} subject={sub}
                onStartQuiz={doQuiz} onMission={doMission}/>
            ))}
          </div>

          {/* RIGHT sidebar */}
          <div>
            {/* Tutor card */}
            {tutor&&(
              <div style={{background:"var(--surface)",border:`1.5px solid ${tutor.tutorColor}44`,
                borderRadius:16,padding:"16px 18px",marginBottom:16,
                boxShadow:`0 0 20px ${tutor.tutorColor}11`}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text3)",
                  textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:12}}>
                  Your tutor
                </div>
                <div style={{display:"flex",alignItems:"center",gap:14}}>
                  <div style={{fontSize:42}}>{tutor.tutorEmoji}</div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:17,fontWeight:800,color:tutor.tutorColor}}>{tutor.tutorName}</div>
                    <div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>
                      Your avatar: {tutor.avatar}
                    </div>
                  </div>
                  <button onClick={onChangeTutor}
                    style={{padding:"6px 12px",background:"var(--bg2)",
                      border:"1px solid var(--border)",borderRadius:8,
                      fontSize:11,color:"var(--text2)",cursor:"pointer",fontFamily:"var(--font)"}}>
                    Change ✎
                  </button>
                </div>
              </div>
            )}

            {/* Streak */}
            <div style={{background:"var(--surface)",border:"1px solid var(--border)",
              borderRadius:16,padding:"18px 20px",marginBottom:16}}>
              <StreakGrid sessions={data.recent_sessions||[]}/>
            </div>

            {/* Badges */}
            <div style={{background:"var(--surface)",border:"1px solid var(--border)",
              borderRadius:16,padding:"18px 20px",marginBottom:16}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:12,color:"var(--text)"}}>
                Badges ({badges})
              </div>
              <BadgeShelf badges={data.badges||[]}/>
            </div>

            {/* Recent sessions */}
            <div style={{background:"var(--surface)",border:"1px solid var(--border)",
              borderRadius:16,padding:"18px 20px"}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:12,color:"var(--text)"}}>
                Recent sessions
              </div>
              {(data.recent_sessions||[]).length===0&&(
                <div style={{fontSize:12,color:"var(--text3)",textAlign:"center",padding:"20px 0"}}>
                  No sessions yet. Take your first quiz!
                </div>
              )}
              {(data.recent_sessions||[]).slice(0,6).map((sess,i)=>{
                const tn=(sess.topic||"").split("::").pop().replace(/_/g," ")
                const sk=(sess.topic||"").split("::")[0]
                const co=subjects.find(s=>s.key===sk)?.color||"var(--accent)"
                return (
                  <div key={i} style={{display:"flex",alignItems:"center",gap:10,
                    padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:co,flexShrink:0}}/>
                    <div style={{flex:1}}>
                      <div style={{fontSize:12,fontWeight:600,textTransform:"capitalize"}}>{tn}</div>
                      <div style={{fontSize:10,color:"var(--text3)"}}>
                        {Math.round((sess.score_pct||0)*100)}% · {timeAgo(sess.created_at)}
                      </div>
                    </div>
                    <div style={{fontSize:12,fontWeight:700,color:"var(--green)"}}>
                      {Math.round((sess.mastery_after||0)*100)}%
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        @keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}
      `}</style>
    </div>
  )
}

const S = {
  nb: {padding:"7px 14px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
  ib: {padding:"7px 12px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:15,cursor:"pointer"},
  gb: {padding:"7px 14px",background:"transparent",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
}