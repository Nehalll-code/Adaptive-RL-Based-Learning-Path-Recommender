import { useState, useEffect } from "react"

function RadialProgress({ pct, color, size=80, label }) {
  const r   = (size/2) - 8
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <div style={{textAlign:"center"}}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg3)" strokeWidth={6}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform={`rotate(-90 ${size/2} ${size/2})`}
          style={{transition:"stroke-dasharray 1s ease"}}/>
        <text x={size/2} y={size/2+5} textAnchor="middle" fontSize={14} fontWeight={700}
          fill={color} fontFamily="var(--font)">{pct}%</text>
      </svg>
      {label && <div style={{fontSize:11,color:"var(--text3)",marginTop:2}}>{label}</div>}
    </div>
  )
}

export default function Analytics({ api, studentId, onBack, dark, toggleDark }) {
  const [data, setData]     = useState(null)
  const [loading, setLoad]  = useState(true)
  const [tab, setTab]       = useState("readiness")

  useEffect(() => {
    fetch(`${api}/analytics/${studentId}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoad(false) })
      .catch(() => setLoad(false))
  }, [])

  if (loading) return (
    <div style={s.center}>
      <div style={s.spinner}/>
      <div style={{color:"var(--text2)",fontSize:13,marginTop:12}}>Crunching your data...</div>
    </div>
  )

  if (!data || data.total_sessions === 0) return (
    <div style={s.center}>
      <div style={{fontSize:40,marginBottom:12}}>📊</div>
      <div style={{color:"var(--text2)",fontSize:16,fontWeight:600,marginBottom:6}}>No data yet</div>
      <div style={{color:"var(--text3)",fontSize:13}}>Complete some quizzes to see your analytics.</div>
      <button onClick={onBack} style={{...s.ghostBtn,marginTop:16}}>← Back</button>
    </div>
  )

  const readiness  = Object.values(data.readiness || {})
  const weakTopics = data.weak_subtopics || []
  const bestHour   = data.best_study_hour
  const hourData   = data.hour_scores || {}
  const timeDist   = data.time_distribution || {}
  const totalDist  = Object.values(timeDist).reduce((s,v)=>s+v,0)

  const SUBJ_COLORS = {dsa:"#7c6dfa",oops:"#06b6d4",networking:"#22c55e",dbms:"#f59e0b",os:"#ec4899",storage:"#f97316"}

  return (
    <div style={{minHeight:"100vh",background:"var(--bg)"}}>
      {/* Nav */}
      <nav style={s.nav}>
        <button onClick={onBack} style={s.backBtn}>← Dashboard</button>
        <div style={{fontSize:16,fontWeight:700,color:"var(--text)"}}>📊 Analytics</div>
        <button onClick={toggleDark} style={s.iconBtn}>{dark?"☀":"◑"}</button>
      </nav>

      <div style={{maxWidth:900,margin:"0 auto",padding:"24px 20px"}}>
        {/* Stats row */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14,marginBottom:24}}>
          {[
            {label:"Total sessions",   val:data.total_sessions,          color:"var(--accent)"},
            {label:"Best study hour",  val:bestHour!=null?`${bestHour}:00`:"N/A",  color:"var(--green)"},
            {label:"Subjects tracked", val:Object.keys(timeDist).length,  color:"var(--cyan)"},
          ].map((s2,i)=>(
            <div key={i} style={s.statBox}>
              <div style={{fontSize:26,fontWeight:800,color:s2.color}}>{s2.val}</div>
              <div style={{fontSize:12,color:"var(--text3)",marginTop:3}}>{s2.label}</div>
            </div>
          ))}
        </div>

        {/* Tab bar */}
        <div style={s.tabs}>
          {[["readiness","🎯 Readiness"],["weak","⚠ Weak spots"],["time","⏱ Time"],["velocity","📈 Velocity"]].map(([id,lb])=>(
            <button key={id} onClick={()=>setTab(id)}
              style={{...s.tab,...(tab===id?s.tabOn:{})}}>
              {lb}
            </button>
          ))}
        </div>

        {/* Readiness tab */}
        {tab==="readiness" && (
          <div style={s.card}>
            <div style={s.cardTitle}>Exam readiness per subject</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:20}}>
              {readiness.map((r,i)=>(
                <div key={i} style={{textAlign:"center",background:"var(--bg2)",borderRadius:14,padding:16}}>
                  <RadialProgress pct={Math.round(r.score)} color={r.color} size={88}/>
                  <div style={{fontSize:12,fontWeight:600,color:"var(--text)",marginTop:8}}>{r.label}</div>
                  <div style={{fontSize:11,marginTop:4,padding:"2px 10px",borderRadius:20,display:"inline-block",
                                background: r.status==="exam ready"?"rgba(34,197,94,0.15)":r.status==="almost"?"rgba(245,158,11,0.15)":"rgba(239,68,68,0.1)",
                                color: r.status==="exam ready"?"var(--green)":r.status==="almost"?"var(--amber)":"var(--red)"}}>
                    {r.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weak spots tab */}
        {tab==="weak" && (
          <div style={s.card}>
            <div style={s.cardTitle}>Topics needing attention</div>
            {weakTopics.length===0 ? (
              <div style={{textAlign:"center",padding:"40px 0",color:"var(--text3)"}}>🎉 All studied topics are above 65%!</div>
            ) : weakTopics.map((t,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid var(--border)"}}>
                <div style={{width:34,height:34,borderRadius:8,background:SUBJ_COLORS[t.subject]+"22",
                              display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,
                              fontWeight:700,color:SUBJ_COLORS[t.subject]}}>{t.subject.toUpperCase().slice(0,3)}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600,textTransform:"capitalize",color:"var(--text)"}}>{t.name}</div>
                  <div style={{background:"var(--bg3)",borderRadius:4,height:6,overflow:"hidden",marginTop:4}}>
                    <div style={{width:`${t.mastery}%`,height:6,background:t.mastery>=50?"var(--amber)":"var(--red)",borderRadius:4}}/>
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:14,fontWeight:700,color:t.mastery>=50?"var(--amber)":"var(--red)"}}>{t.mastery}%</div>
                  <div style={{fontSize:10,color:"var(--text3)"}}>{t.sessions} sessions</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Time distribution tab */}
        {tab==="time" && (
          <div>
            <div style={s.card}>
              <div style={s.cardTitle}>Sessions per subject</div>
              {Object.entries(timeDist).map(([subj,count])=>{
                const pct = Math.round(count/totalDist*100)
                const col = SUBJ_COLORS[subj]||"var(--accent)"
                return (
                  <div key={subj} style={{marginBottom:14}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5,fontSize:13}}>
                      <span style={{fontWeight:600,textTransform:"capitalize",color:"var(--text)"}}>{subj}</span>
                      <span style={{color:col,fontWeight:700}}>{count} sessions ({pct}%)</span>
                    </div>
                    <div style={{background:"var(--bg3)",borderRadius:6,height:10,overflow:"hidden"}}>
                      <div style={{width:`${pct}%`,height:10,background:col,borderRadius:6,transition:"width 1s ease"}}/>
                    </div>
                  </div>
                )
              })}
            </div>
            {Object.keys(hourData).length > 0 && (
              <div style={s.card}>
                <div style={s.cardTitle}>
                  Performance by hour
                  {bestHour!=null && <span style={{fontSize:12,color:"var(--green)",marginLeft:8}}>
                    Best: {bestHour}:00 🏆
                  </span>}
                </div>
                <div style={{display:"flex",alignItems:"flex-end",gap:4,height:80}}>
                  {Array.from({length:24},(_,h)=>{
                    const score = hourData[String(h)]
                    const ht    = score ? (score/100)*76 + 4 : 4
                    const isBest= h===bestHour
                    return (
                      <div key={h} title={score?`${h}:00 — ${score}% avg`:`${h}:00 — no data`}
                        style={{flex:1,height:ht,background:isBest?"var(--green)":score?"var(--accent)":"var(--bg3)",
                                 borderRadius:"3px 3px 0 0",opacity:score?1:0.3,transition:"height 0.6s ease",
                                 boxShadow:isBest?"0 0 8px var(--green)":"none"}}/>
                    )
                  })}
                </div>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"var(--text3)",marginTop:4}}>
                  <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Velocity tab */}
        {tab==="velocity" && (
          <div style={s.card}>
            <div style={s.cardTitle}>Learning velocity — mastery over time</div>
            {Object.entries(data.velocity||{}).map(([subj, points])=>{
              if(!points||points.length<2) return null
              const col = SUBJ_COLORS[subj]||"var(--accent)"
              const max = 100
              const w   = 100/points.length
              return (
                <div key={subj} style={{marginBottom:20}}>
                  <div style={{fontSize:13,fontWeight:600,color:col,marginBottom:8,textTransform:"capitalize"}}>{subj}</div>
                  <div style={{position:"relative",height:60,background:"var(--bg2)",borderRadius:8,overflow:"hidden",padding:"8px 0"}}>
                    <svg viewBox={`0 0 ${points.length*w} 60`} style={{width:"100%",height:"100%",overflow:"visible"}}>
                      <polyline
                        points={points.map((p,i)=>`${i*w+w/2},${60-(p.mastery/max)*44}`).join(" ")}
                        fill="none" stroke={col} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
                      {points.map((p,i)=>(
                        <circle key={i} cx={i*w+w/2} cy={60-(p.mastery/max)*44} r={2.5}
                          fill={col} title={`${p.date}: ${p.mastery}%`}/>
                      ))}
                    </svg>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"var(--text3)",marginTop:4}}>
                    <span>{points[0]?.date}</span>
                    <span style={{color:col,fontWeight:700}}>
                      Latest: {points[points.length-1]?.mastery}%
                    </span>
                    <span>{points[points.length-1]?.date}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

const s = {
  center:  {display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",background:"var(--bg)"},
  nav:     {display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 24px",borderBottom:"1px solid var(--border)",background:"var(--surface)",position:"sticky",top:0,zIndex:100},
  card:    {background:"var(--surface)",border:"1px solid var(--border)",borderRadius:16,padding:"18px 20px",marginBottom:16},
  cardTitle:{fontSize:14,fontWeight:700,marginBottom:14,color:"var(--text)"},
  statBox: {background:"var(--surface)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 18px"},
  tabs:    {display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"},
  tab:     {padding:"8px 16px",borderRadius:20,border:"1px solid var(--border)",background:"transparent",color:"var(--text2)",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"var(--font)"},
  tabOn:   {background:"var(--accent)",color:"#fff",border:"1px solid var(--accent)"},
  backBtn: {padding:"7px 14px",background:"transparent",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
  iconBtn: {padding:"7px 12px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text)",fontSize:15,cursor:"pointer"},
  ghostBtn:{padding:"8px 18px",background:"transparent",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font)"},
  spinner: {width:28,height:28,border:"3px solid var(--border)",borderTopColor:"var(--accent)",borderRadius:"50%",animation:"spin 0.7s linear infinite"},
}