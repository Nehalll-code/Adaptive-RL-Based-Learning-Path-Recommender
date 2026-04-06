import { useState, useEffect, useRef } from "react"
import QuestionCard from "../components/QuestionCard"

const TIMER = 60

function Confetti() {
  const colors = ["#7c6dfa","#06b6d4","#22c55e","#f59e0b","#ec4899","#f97316"]
  const pieces = Array.from({length:60},(_,i)=>({
    id:i, x:Math.random()*100, delay:Math.random()*1.5,
    color:colors[i%colors.length], size:6+Math.random()*8, dur:2+Math.random()*2
  }))
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:999,overflow:"hidden"}}>
      {pieces.map(p=>(
        <div key={p.id} style={{position:"absolute",left:`${p.x}%`,top:"-20px",
          width:p.size,height:p.size,background:p.color,
          borderRadius:Math.random()>0.5?"50%":"2px",
          animation:`confettiFall ${p.dur}s ${p.delay}s ease-in forwards`}}/>
      ))}
      <style>{`@keyframes confettiFall{to{transform:translateY(110vh) rotate(720deg);opacity:0}}`}</style>
    </div>
  )
}

function BadgePopup({ badges, onClose }) {
  if (!badges || badges.length === 0) return null
  const rc = {common:"#6b7280",uncommon:"#8b5cf6",rare:"#06b6d4",epic:"#a855f7",legendary:"#f59e0b"}
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:1000,
                  display:"flex",alignItems:"center",justifyContent:"center"}} onClick={onClose}>
      <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:20,
                    padding:"32px 36px",textAlign:"center",maxWidth:340}} onClick={e=>e.stopPropagation()}>
        <div style={{fontSize:40,marginBottom:8}}>🎉</div>
        <div style={{fontSize:18,fontWeight:800,color:"var(--text)",marginBottom:4}}>
          Badge{badges.length>1?"s":""} Unlocked!
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:12,margin:"20px 0"}}>
          {badges.map((b,i)=>(
            <div key={i} style={{background:"var(--bg2)",borderRadius:12,padding:"12px 16px",
                                   border:`1px solid ${rc[b.rarity]||"var(--border)"}44`}}>
              <div style={{fontSize:28,marginBottom:4}}>{b.icon}</div>
              <div style={{fontSize:14,fontWeight:700,color:b.color||"var(--text)"}}>{b.name}</div>
              <div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{b.desc}</div>
              <div style={{fontSize:10,fontWeight:700,marginTop:6,textTransform:"uppercase",
                            color:rc[b.rarity]||"var(--text3)"}}>{b.rarity}</div>
            </div>
          ))}
        </div>
        <button onClick={onClose} style={{padding:"10px 28px",background:"var(--accent)",color:"#fff",
                                           border:"none",borderRadius:10,fontWeight:700,
                                           cursor:"pointer",fontFamily:"var(--font)"}}>
          Awesome! 🎉
        </button>
      </div>
    </div>
  )
}

// Small tutor strip for quiz navbar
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

export default function Quiz({ api, quizData, onDone, dark, toggleDark, tutor }) {
  const [qIndex,   setQIndex]   = useState(0)
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [timeLeft, setTimeLeft] = useState(TIMER)
  const [results,  setResults]  = useState(null)
  const [streak,   setStreak]   = useState(0)
  const [xp,       setXp]       = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [error,    setError]    = useState(null)
  const [shake,    setShake]    = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [newBadges, setNewBadges]       = useState([])
  const startRef = useRef(Date.now())
  const timerRef = useRef(null)

  useEffect(() => {
    startRef.current = Date.now()
    setTimeLeft(TIMER); setSelected(null); setRevealed(false)
    timerRef.current = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 0.1) { clearInterval(timerRef.current); handleAnswer(-1); return 0 }
        return Math.round((p-0.1)*10)/10
      })
    }, 100)
    return () => clearInterval(timerRef.current)
  }, [qIndex])

  function handleAnswer(chosen) {
    if (revealed) return
    clearInterval(timerRef.current)
    const elapsed = Math.round(((Date.now()-startRef.current)/1000)*10)/10
    const q = quizData.questions[qIndex]
    const correct = chosen >= 0 && chosen === q.ans
    setSelected(chosen); setRevealed(true)
    if (correct) {
      const earned = q.hard ? 25 : 10
      setXp(p=>p+earned); setStreak(p=>p+1)
      setFeedback(`+${earned} XP${streak>=2?" 🔥 ×"+streak:""}`)
      setTimeout(()=>setFeedback(null),1200)
    } else {
      setStreak(0); setShake(true); setTimeout(()=>setShake(false),500)
    }
    fetch(`${api}/quiz/answer`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({session_id:quizData.session_id,q_index:qIndex,chosen,time_s:elapsed})
    })
      .then(r=>r.json())
      .then(data=>{
        if (data.done) {
          const isFinal = quizData.is_final
          const earned  = data.results?.new_badges || []
          setTimeout(()=>{
            setResults(data.results)
            if (isFinal) setShowConfetti(true)
            if (earned.length>0) setTimeout(()=>setNewBadges(earned), isFinal?1500:300)
          }, 800)
        } else {
          setTimeout(()=>setQIndex(i=>i+1), 900)
        }
      })
      .catch(e=>setError(e.message))
  }

  // ── Results ────────────────────────────────────────────────
  if (results) {
    const score  = Math.round(results.score_pct*100)
    const before = Math.round(results.mastery_before*100)
    const after  = Math.round(results.mastery_after*100)
    const delta  = results.delta>=0?`+${Math.round(results.delta*100)}%`:`${Math.round(results.delta*100)}%`
    const passed = score>=65
    const isFinal= quizData.is_final
    const srs    = results.srs || {}
    const badge  = score>=95?"🏆 Perfect!":score>=80?"⭐ Excellent":score>=65?"✅ Passed":score>=50?"📚 Keep going":"💪 Try again"

    return (
      <div style={{minHeight:"100vh",background:"var(--bg)"}}>
        {showConfetti && <Confetti/>}
        {newBadges.length>0 && <BadgePopup badges={newBadges} onClose={()=>setNewBadges([])}/>}
        <nav style={s.nav}>
          <div style={{fontSize:14,fontWeight:700,color:"var(--text)"}}>
            {isFinal?"🏆 Final Assessment Results":"Quiz Results"}
          </div>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <TutorStrip tutor={tutor}/>
            <button onClick={toggleDark} style={s.iconBtn}>{dark?"☀":"◑"}</button>
          </div>
        </nav>
        <div style={{maxWidth:600,margin:"0 auto",padding:"24px 20px"}}>
          <div style={{...s.card,textAlign:"center",
                        borderColor:passed?"rgba(34,197,94,0.3)":"rgba(239,68,68,0.3)",
                        background:passed?"rgba(34,197,94,0.05)":"rgba(239,68,68,0.05)"}} className="fade-up">
            <div style={{fontSize:60,fontWeight:900,color:passed?"var(--green)":"var(--red)",lineHeight:1}}>
              {score}%
            </div>
            <div style={{fontSize:20,fontWeight:700,color:"var(--text)",marginTop:6}}>{badge}</div>
            <div style={{fontSize:13,color:"var(--text2)",marginTop:4}}>
              {results.correct}/{results.total} correct · {xp} XP earned
              {isFinal && " · Final Assessment"}
            </div>
          </div>

          {/* Tutor reaction */}
          {tutor && (
            <div style={{background:"var(--surface)",border:`1px solid ${tutor.tutorColor}44`,
                          borderRadius:14,padding:"14px 18px",marginBottom:14,
                          display:"flex",alignItems:"center",gap:14}} className="fade-up-1">
              <div style={{fontSize:40}}>{tutor.tutorEmoji}</div>
              <div>
                <div style={{fontSize:13,fontWeight:700,color:tutor.tutorColor,marginBottom:3}}>
                  {tutor.tutorName} says:
                </div>
                <div style={{fontSize:13,color:"var(--text2)",lineHeight:1.5}}>
                  {score>=80
                    ? `Outstanding work! You scored ${score}% — keep this momentum going! 🔥`
                    : score>=65
                    ? `Good job passing with ${score}%! Review the ones you missed and come back stronger.`
                    : score>=50
                    ? `${score}% — you're getting there. Don't give up, every session builds mastery.`
                    : `${score}% this time — that's okay. Let's review and try again. I believe in you!`}
                </div>
              </div>
              <div style={{fontSize:36}}>{tutor.avatar}</div>
            </div>
          )}

          <div style={s.masteryRow} className="fade-up-1">
            {[
              {label:"before", val:before, col:"var(--text2)"},
              {label:"→",      val:null,   col:"var(--border2)"},
              {label:"after",  val:after,  col:"var(--green)"},
              {label:"change", val:delta,  col:results.delta>=0?"var(--green)":"var(--red)",
               bg:results.delta>=0?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.1)"}
            ].map((item,i) => item.val===null ? (
              <div key={i} style={{fontSize:22,color:item.col}}>→</div>
            ) : (
              <div key={i} style={{flex:1,textAlign:"center",background:item.bg||"var(--bg2)",
                                    borderRadius:10,padding:"12px 8px"}}>
                <div style={{fontSize:22,fontWeight:800,color:item.col}}>
                  {item.val}{typeof item.val==="number"?"%":""}
                </div>
                <div style={{fontSize:11,color:"var(--text3)",marginTop:2}}>{item.label}</div>
              </div>
            ))}
          </div>

          {srs.next_review && (
            <div style={{background:"rgba(124,109,250,0.08)",border:"1px solid rgba(124,109,250,0.2)",
                          borderRadius:12,padding:"12px 16px",marginBottom:14}} className="fade-up-2">
              <div style={{fontSize:12,fontWeight:700,color:"var(--accent)",marginBottom:2}}>
                📅 Next review scheduled
              </div>
              <div style={{fontSize:13,color:"var(--text2)"}}>
                Review in <strong style={{color:"var(--accent)"}}>{srs.interval_days} day{srs.interval_days!==1?"s":""}</strong>
                {" "} · Ease factor: {srs.ease_factor} · Reps: {srs.repetitions}
              </div>
            </div>
          )}

          <div style={s.card} className="fade-up-3">
            <div style={s.cardTitle}>Question breakdown</div>
            {results.breakdown?.map((b,i)=>(
              <div key={i} style={{display:"flex",alignItems:"flex-start",gap:10,
                                    padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
                <div style={{width:22,height:22,borderRadius:6,flexShrink:0,
                              background:b.correct?"rgba(34,197,94,0.2)":"rgba(239,68,68,0.15)",
                              display:"flex",alignItems:"center",justifyContent:"center",fontSize:12}}>
                  {b.correct?"✓":"✗"}
                </div>
                <div style={{flex:1}}>
                  <div style={{fontSize:12,color:"var(--text)",lineHeight:1.4}}>
                    {b.question.length>70?b.question.slice(0,70)+"…":b.question}
                  </div>
                  {!b.correct&&<div style={{fontSize:11,color:"var(--text3)",marginTop:2}}>✓ {b.answer}</div>}
                </div>
                <div style={{fontSize:10,color:"var(--text3)",flexShrink:0,textAlign:"right"}}>
                  <div style={{color:"var(--accent)",marginBottom:2}}>{b.subtopic}</div>
                  <div>{b.time_s}s</div>
                </div>
              </div>
            ))}
          </div>
          <button onClick={onDone} style={s.doneBtn} className="fade-up-4">Back to dashboard →</button>
        </div>
      </div>
    )
  }

  if (error) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",
                  justifyContent:"center",minHeight:"100vh",background:"var(--bg)"}}>
      <div style={s.errBox}>{error}</div>
      <button onClick={onDone} style={{...s.doneBtn,marginTop:12,width:"auto",padding:"10px 24px"}}>Back</button>
    </div>
  )

  // ── Active quiz ─────────────────────────────────────────
  const q        = quizData.questions[qIndex]
  const total    = quizData.questions.length
  const progress = (qIndex/total)*100
  const timerPct = (timeLeft/TIMER)*100
  const timerCol = timerPct>50?"var(--cyan)":timerPct>25?"var(--amber)":"var(--red)"
  const urgent   = timerPct < 20

  return (
    <div style={{minHeight:"100vh",background:"var(--bg)"}}>
      {feedback&&<div style={s.xpPop}>{feedback}</div>}
      <div style={s.topBar}>
        <div style={{flex:1}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"var(--text3)",marginBottom:5}}>
            <span>Q{qIndex+1}/{total} · {quizData.topic?.split("::")?.pop()?.replace(/_/g," ")}</span>
            <span style={{color:"var(--accent)",fontWeight:700}}>{xp} XP</span>
          </div>
          <div style={{background:"var(--bg3)",borderRadius:4,height:4,overflow:"hidden"}}>
            <div style={{width:`${progress}%`,height:4,background:"var(--accent)",
                          borderRadius:4,transition:"width 0.4s ease"}}/>
          </div>
        </div>
        {streak>=2&&<div style={s.streakBadge}>🔥 {streak}</div>}
        <TutorStrip tutor={tutor}/>
        <button onClick={toggleDark} style={s.iconBtn}>{dark?"☀":"◑"}</button>
      </div>

      <div style={{maxWidth:600,margin:"0 auto",padding:"20px 20px 40px"}}>
        <div style={{marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6,fontSize:12}}>
            <span style={{color:"var(--text3)"}}>Time remaining</span>
            <span style={{color:timerCol,fontWeight:700,fontFamily:"var(--mono)",
                           animation:urgent?"pulse 0.5s infinite":"none"}}>
              {Math.ceil(timeLeft)}s
            </span>
          </div>
          <div style={{background:"var(--bg3)",borderRadius:6,height:6,overflow:"hidden"}}>
            <div style={{width:`${timerPct}%`,height:6,background:timerCol,borderRadius:6,
                          transition:"width 0.1s linear,background 0.3s",
                          boxShadow:urgent?`0 0 10px ${timerCol}`:""}}/>
          </div>
        </div>

        <div style={{...s.card,animation:shake?"shake 0.4s ease":"none"}}>
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",
                        letterSpacing:"0.08em",color:"var(--accent)",marginBottom:8}}>
            {q.hard?"🔴 Hard":"🟢 Easy"} · {q.subtopic}
            {quizData.is_final&&" · Final Assessment"}
          </div>
          <QuestionCard question={q} revealed={revealed} selected={selected} onAnswer={handleAnswer}/>
        </div>

        <div style={{display:"flex",gap:4,justifyContent:"center",marginTop:20,flexWrap:"wrap"}}>
          {quizData.questions.map((_,i)=>(
            <div key={i} style={{width:8,height:8,borderRadius:"50%",
                                   background:i<qIndex?"var(--green)":i===qIndex?"var(--accent)":"var(--bg3)",
                                   boxShadow:i===qIndex?"0 0 6px var(--accent)":""}}/>
          ))}
        </div>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`}</style>
    </div>
  )
}

const s = {
  nav:        {display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 24px",borderBottom:"1px solid var(--border)",background:"var(--surface)",position:"sticky",top:0,zIndex:10},
  topBar:     {display:"flex",alignItems:"center",gap:10,padding:"10px 20px",borderBottom:"1px solid var(--border)",background:"var(--surface)",position:"sticky",top:0,zIndex:10,flexWrap:"wrap"},
  card:       {background:"var(--surface)",border:"1px solid var(--border)",borderRadius:14,padding:"18px 20px",marginBottom:14},
  cardTitle:  {fontSize:13,fontWeight:700,marginBottom:12,color:"var(--text)"},
  masteryRow: {display:"flex",gap:10,alignItems:"center",justifyContent:"center",marginBottom:14,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:14,padding:16},
  doneBtn:    {width:"100%",padding:13,background:"var(--accent)",color:"#fff",borderRadius:12,fontSize:14,fontWeight:700,border:"none",cursor:"pointer",fontFamily:"var(--font)"},
  errBox:     {background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:10,padding:"14px 18px",color:"var(--red)",fontSize:13,maxWidth:400},
  streakBadge:{background:"rgba(245,158,11,0.15)",border:"1px solid rgba(245,158,11,0.3)",borderRadius:20,padding:"4px 10px",fontSize:12,fontWeight:700,color:"var(--amber)"},
  iconBtn:    {padding:"7px 12px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:15,cursor:"pointer"},
  xpPop:      {position:"fixed",top:80,left:"50%",transform:"translateX(-50%)",background:"var(--accent)",color:"#fff",padding:"8px 20px",borderRadius:20,fontWeight:700,fontSize:14,zIndex:999,animation:"fadeUp 0.3s ease"},
}