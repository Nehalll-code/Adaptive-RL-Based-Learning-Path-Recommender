import { useEffect, useState } from "react"

function TutorStrip({ tutor }) {
  if (!tutor) return null
  return (
    <div style={{display:"flex",alignItems:"center",gap:6,background:"var(--bg2)",
                  border:`1px solid ${tutor.tutorColor}44`,borderRadius:20,
                  padding:"4px 12px 4px 7px"}}>
      <span style={{fontSize:16}}>{tutor.avatar}</span>
      <span style={{fontSize:14}}>{tutor.tutorEmoji}</span>
      <span style={{fontSize:12,fontWeight:700,color:tutor.tutorColor}}>{tutor.tutorName}</span>
    </div>
  )
}

export default function Recommendation({ api, studentId, recommendation, setRecommendation,
                                          onStartQuiz, onBack, dark, toggleDark, tutor }) {
  const [loading,     setLoading]     = useState(!recommendation)
  const [quizLoading, setQuizLoading] = useState(false)
  const [error,       setError]       = useState(null)

  useEffect(() => {
    if (recommendation) return
    setLoading(false)
  }, [])

  function handleStartQuiz() {
    setQuizLoading(true)
    const subject = recommendation.subject || recommendation.topic?.split("::")?.[0] || "dsa"
    const topic   = recommendation.topic
    fetch(`${api}/quiz/start`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ student_id:studentId, subject, topic, is_final: recommendation.is_final||false })
    })
      .then(r=>{ if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(d=>{ setQuizLoading(false); onStartQuiz(d) })
      .catch(e=>{ setQuizLoading(false); setError(e.message) })
  }

  if (loading) return (
    <div style={s.center}>
      <div style={s.spinner}/>
      <div style={{color:"var(--text2)",fontSize:13,marginTop:12}}>Finding your mission...</div>
    </div>
  )

  if (!recommendation) return (
    <div style={s.center}>
      <div style={{color:"var(--text2)"}}>No recommendation available.</div>
      <button onClick={onBack} style={{...s.ghostBtn,marginTop:12}}>← Back</button>
    </div>
  )

  const pct     = Math.round((recommendation.effective_mastery||0)*100)
  const urgency = pct<30?"critical":pct<60?"high":"normal"
  const uc      = {
    critical:{label:"🚨 Critical",  color:"var(--red)",   bg:"rgba(239,68,68,0.08)",  bdr:"rgba(239,68,68,0.3)"},
    high:    {label:"⚠ High",       color:"var(--amber)", bg:"rgba(245,158,11,0.08)", bdr:"rgba(245,158,11,0.3)"},
    normal:  {label:"✓ On track",   color:"var(--green)", bg:"rgba(34,197,94,0.08)",  bdr:"rgba(34,197,94,0.3)"},
  }[urgency]
  const topicLabel   = (recommendation.topic_name||recommendation.topic?.split("::")?.[1]||"").replace(/_/g," ")
  const subjectLabel = recommendation.subject_label || recommendation.subject || ""

  // Tutor motivational message based on urgency
  const tutorMsg = {
    critical: `This needs your attention now. ${topicLabel} is at ${pct}% — let's fix that together.`,
    high:     `${topicLabel} could use some work. A focused session will move the needle significantly.`,
    normal:   `Good progress on ${topicLabel}! Let's solidify this knowledge with a quick session.`,
  }[urgency]

  return (
    <div style={{minHeight:"100vh",background:"var(--bg)"}}>
      <nav style={s.nav}>
        <button onClick={onBack} style={s.backBtn}>← Dashboard</button>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <TutorStrip tutor={tutor}/>
          <button onClick={toggleDark} style={s.iconBtn}>{dark?"☀":"◑"}</button>
        </div>
      </nav>

      <div style={s.content}>
        {/* Mission card */}
        <div style={{...s.card,borderColor:uc.bdr,background:uc.bg}} className="fade-up">
          <div style={{fontSize:11,fontWeight:700,letterSpacing:"0.1em",
                        textTransform:"uppercase",color:uc.color,marginBottom:8}}>
            Today's mission
          </div>
          <h1 style={{fontSize:34,fontWeight:900,color:"var(--text)",
                       textTransform:"capitalize",marginBottom:4,lineHeight:1.1}}>
            {topicLabel}
          </h1>
          {subjectLabel&&<div style={{fontSize:13,color:"var(--text3)",marginBottom:12,
                                       textTransform:"capitalize"}}>{subjectLabel}</div>}
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
            <span style={{fontSize:12,fontWeight:700,padding:"4px 12px",borderRadius:20,
                           background:uc.bg,color:uc.color,border:`1px solid ${uc.bdr}`}}>{uc.label}</span>
            <span style={s.grayBadge}>{pct}% mastery</span>
            {recommendation.days_since>0&&<span style={s.grayBadge}>{recommendation.days_since}d since studied</span>}
          </div>
          <div style={s.reason}>
            <div style={{fontSize:11,color:"var(--text3)",marginBottom:4,
                          textTransform:"uppercase",letterSpacing:"0.06em"}}>Why this topic</div>
            <div style={{fontSize:14,color:"var(--text)",lineHeight:1.6}}>{recommendation.reason}</div>
          </div>

          {/* Forgetting curve */}
          {recommendation.days_since>3&&(
            <div style={{background:"var(--bg2)",borderRadius:10,padding:"12px 14px",
                          marginTop:12,border:"1px solid rgba(245,158,11,0.2)"}}>
              <div style={{fontSize:12,color:"var(--amber)",marginBottom:8,fontWeight:600}}>
                Forgetting curve — day {Math.floor(recommendation.days_since)}
              </div>
              <div style={{display:"flex",alignItems:"flex-end",gap:3,height:36}}>
                {[100,91,82,74,68,62,57,52,48,44,41,38].map((v,i)=>{
                  const active = i===Math.min(Math.floor(recommendation.days_since),11)
                  return <div key={i} style={{flex:1,height:`${v}%`,borderRadius:"3px 3px 0 0",
                    background:active?"var(--amber)":"var(--bg3)",border:active?"1px solid var(--amber)":"none"}}/>
                })}
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:10,
                            color:"var(--text3)",marginTop:4}}>
                <span>Day 0</span>
                <span style={{color:"var(--amber)",fontWeight:600}}>← You are here</span>
                <span>Day 12</span>
              </div>
            </div>
          )}
        </div>

        {/* Tutor message */}
        {tutor && (
          <div style={{background:"var(--surface)",border:`1px solid ${tutor.tutorColor}44`,
                        borderRadius:14,padding:"14px 18px",marginBottom:16,
                        display:"flex",alignItems:"center",gap:14}} className="fade-up-1">
            <div style={{fontSize:38}}>{tutor.tutorEmoji}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:12,fontWeight:700,color:tutor.tutorColor,marginBottom:3}}>
                {tutor.tutorName} says:
              </div>
              <div style={{fontSize:13,color:"var(--text2)",lineHeight:1.5}}>{tutorMsg}</div>
            </div>
            <div style={{fontSize:32}}>{tutor.avatar}</div>
          </div>
        )}

        {/* Info row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:16}} className="fade-up-1">
          {[["📝","10 MCQs"],["⏱","60s per Q"],["🎯","65% to pass"]].map(([ic,val])=>(
            <div key={val} style={{background:"var(--surface)",border:"1px solid var(--border)",
                                    borderRadius:12,padding:14,textAlign:"center"}}>
              <div style={{fontSize:20,marginBottom:4}}>{ic}</div>
              <div style={{fontSize:13,fontWeight:700,color:"var(--text)"}}>{val}</div>
            </div>
          ))}
        </div>

        {error&&<div style={{...s.errBox,marginBottom:12}}>⚠ {error}</div>}

        <button onClick={handleStartQuiz} disabled={quizLoading} style={s.startBtn} className="fade-up-2">
          {quizLoading?<><span style={s.btnSpin}/> Generating questions...</>:"⚡ Start mission →"}
        </button>
        <div style={{textAlign:"center",marginTop:12}}>
          <span onClick={onBack} style={{fontSize:13,color:"var(--text3)",cursor:"pointer"}}>Skip for now</span>
        </div>
      </div>
    </div>
  )
}

const s = {
  page:    {minHeight:"100vh",background:"var(--bg)"},
  center:  {display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",background:"var(--bg)"},
  nav:     {display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 24px",borderBottom:"1px solid var(--border)",background:"var(--surface)",position:"sticky",top:0,zIndex:10},
  content: {maxWidth:600,margin:"0 auto",padding:"28px 20px"},
  card:    {border:"1px solid",borderRadius:18,padding:"24px 26px",marginBottom:16},
  reason:  {background:"var(--bg2)",borderRadius:10,padding:"12px 14px"},
  grayBadge:{fontSize:12,padding:"4px 12px",borderRadius:20,background:"var(--bg3)",color:"var(--text2)",border:"1px solid var(--border)"},
  startBtn:{width:"100%",padding:15,background:"var(--accent)",color:"#fff",borderRadius:12,fontSize:15,fontWeight:800,border:"none",display:"flex",alignItems:"center",justifyContent:"center",gap:8,cursor:"pointer",fontFamily:"var(--font)",boxShadow:"0 4px 20px rgba(124,109,250,0.4)"},
  backBtn: {padding:"7px 14px",background:"transparent",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
  iconBtn: {padding:"7px 12px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:15,cursor:"pointer"},
  ghostBtn:{padding:"8px 18px",background:"transparent",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
  errBox:  {background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:10,padding:"12px 16px",color:"var(--red)",fontSize:13},
  spinner: {width:28,height:28,border:"3px solid var(--border)",borderTopColor:"var(--accent)",borderRadius:"50%",animation:"spin 0.7s linear infinite"},
  btnSpin: {width:16,height:16,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",display:"inline-block",animation:"spin 0.7s linear infinite"},
}