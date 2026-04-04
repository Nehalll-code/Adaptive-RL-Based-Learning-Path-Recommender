import { useState, useEffect } from "react"

const TAGLINES = ["Study smarter, not harder.","AI knows what you're forgetting.","Beat the forgetting curve.","Your personalised path to mastery."]

export default function Login({ api, onLogin, dark, toggleDark }) {
  const [mode, setMode]       = useState("login")
  const [name, setName]       = useState("")
  const [id, setId]           = useState("")
  const [appName, setAppName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState("")
  const [tagIdx, setTagIdx]   = useState(0)
  const [focused, setFocused] = useState(null)

  useEffect(() => {
    const t = setInterval(() => setTagIdx(p => (p + 1) % TAGLINES.length), 3000)
    return () => clearInterval(t)
  }, [])

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError("")
    const finalApp = appName.trim() || "RL Tutor"

    if (mode === "register") {
      if (name.trim().length < 2) { setError("Name must be at least 2 characters"); setLoading(false); return }
      const sid = name.trim().toLowerCase().replace(/\s+/g,"_") + "_" + Date.now().toString().slice(-4)
      try {
        const r = await fetch(`${api}/student/create`, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ id: sid, name: name.trim(), app_name: finalApp })
        })
        if (!r.ok) { const d = await r.json(); throw new Error(d.detail || "Registration failed") }
        onLogin(sid, name.trim(), finalApp)
      } catch(e) { setError(e.message) }
    } else {
      if (!id.trim()) { setError("Enter your Student ID"); setLoading(false); return }
      try {
        const r = await fetch(`${api}/student/${id.trim()}`)
        if (!r.ok) throw new Error("Student not found. Check your ID or register.")
        const d = await r.json()
        onLogin(id.trim(), d.name, finalApp)
      } catch(e) { setError(e.message) }
    }
    setLoading(false)
  }

  return (
    <div style={s.page}>
      {/* Animated grid */}
      <div style={s.grid} />
      {/* Glow blobs */}
      <div style={{ ...s.blob, background:"rgba(124,109,250,0.15)", top:"10%", left:"5%" }} />
      <div style={{ ...s.blob, background:"rgba(6,182,212,0.12)",   top:"60%", right:"8%", width:350, height:350 }} />
      <div style={{ ...s.blob, background:"rgba(34,197,94,0.08)",   bottom:"5%", left:"20%" }} />

      <button onClick={toggleDark} style={s.themeBtn}>{dark?"☀ Light":"◑ Dark"}</button>

      <div style={s.outer}>
        {/* Left — branding */}
        <div style={s.left}>
          <div style={s.logoRow}>
            <span style={s.hexIcon}>⬡</span>
            <span style={s.logoTxt}>{appName || "RL Tutor"}</span>
          </div>
          <div style={s.hero}>
            Learn.<br/><span style={s.heroAcc}>Adapt.</span><br/>Master.
          </div>
          <div style={s.tagWrap}>
            <p key={tagIdx} style={s.tag}>{TAGLINES[tagIdx]}</p>
          </div>
          <div style={s.pills}>
            {[["⚡","DSA"],["🔷","OOPs"],["🌐","Networking"],["🗄️","DBMS"],["💻","OS"]].map(([ic,lb])=>(
              <span key={lb} style={s.pill}>{ic} {lb}</span>
            ))}
          </div>
          <div style={s.feats}>
            {[["🧠","DQN-powered recommendations"],["🔥","Streak & XP gamification"],["📉","Forgetting curve alerts"],["🎯","10-question adaptive quizzes"]].map(([ic,tx])=>(
              <div key={tx} style={s.feat}><span style={s.featIc}>{ic}</span><span style={s.featTx}>{tx}</span></div>
            ))}
          </div>
        </div>

        {/* Right — form */}
        <div style={s.right}>
          <div style={s.tabs}>
            {[["login","Sign in"],["register","Register"]].map(([m,lb])=>(
              <button key={m} onClick={()=>{setMode(m);setError("")}}
                style={{...s.tab,...(mode===m?s.tabOn:{})}}>
                {lb}
              </button>
            ))}
          </div>

          <p style={s.hint}>
            {mode==="login"?"Welcome back. Enter your Student ID.":"Create your free account to begin."}
          </p>

          <form onSubmit={handleSubmit} style={s.form}>
            {mode==="register" && (
              <>
                <div style={s.field}>
                  <label style={s.lbl}>Your name</label>
                  <div style={{...s.inpWrap, borderColor: focused==="name"?"var(--accent)":"var(--border)"}}>
                    <span style={s.inpIc}>👤</span>
                    <input value={name} onChange={e=>setName(e.target.value)}
                      onFocus={()=>setFocused("name")} onBlur={()=>setFocused(null)}
                      placeholder="e.g. Arjun Sharma" required style={s.inp}/>
                  </div>
                  {name && <div style={s.idPreview}>ID: <code style={{color:"var(--accent)"}}>{name.toLowerCase().replace(/\s+/g,"_")}_xxxx</code> — save this!</div>}
                </div>
                <div style={s.field}>
                  <label style={s.lbl}>Name your app <span style={{color:"var(--text3)",fontWeight:400}}>(optional)</span></label>
                  <div style={{...s.inpWrap, borderColor: focused==="app"?"var(--accent)":"var(--border)"}}>
                    <span style={s.inpIc}>✨</span>
                    <input value={appName} onChange={e=>setAppName(e.target.value)}
                      onFocus={()=>setFocused("app")} onBlur={()=>setFocused(null)}
                      placeholder="e.g. NehAl's Academy, DSA Master..." style={s.inp}/>
                  </div>
                </div>
              </>
            )}

            {mode==="login" && (
              <>
                <div style={s.field}>
                  <label style={s.lbl}>Student ID</label>
                  <div style={{...s.inpWrap, borderColor: focused==="id"?"var(--accent)":"var(--border)"}}>
                    <span style={s.inpIc}>🔑</span>
                    <input value={id} onChange={e=>setId(e.target.value)}
                      onFocus={()=>setFocused("id")} onBlur={()=>setFocused(null)}
                      placeholder="e.g. test01" required style={s.inp}/>
                  </div>
                </div>
                <div style={s.field}>
                  <label style={s.lbl}>App name <span style={{color:"var(--text3)",fontWeight:400}}>(optional)</span></label>
                  <div style={{...s.inpWrap, borderColor: focused==="app2"?"var(--accent)":"var(--border)"}}>
                    <span style={s.inpIc}>✨</span>
                    <input value={appName} onChange={e=>setAppName(e.target.value)}
                      onFocus={()=>setFocused("app2")} onBlur={()=>setFocused(null)}
                      placeholder="Your custom app name..." style={s.inp}/>
                  </div>
                </div>
              </>
            )}

            {error && <div style={s.err}>⚠ {error}</div>}

            <button type="submit" disabled={loading} style={s.submit}>
              {loading ? <span style={s.spin}/> : mode==="register" ? "Create account →" : "Sign in →"}
            </button>
          </form>

          <div style={s.or}><span>or</span></div>
          <button onClick={()=>onLogin("test01","Arjun","RL Tutor")} style={s.devBtn}>
            ⚡ Dev: use test account (test01)
          </button>
          {mode==="login" && (
            <div style={{textAlign:"center",marginTop:14,fontSize:12,color:"var(--text3)"}}>
              No account?{" "}
              <span onClick={()=>setMode("register")} style={{color:"var(--accent)",cursor:"pointer",fontWeight:700}}>Register free</span>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes tagFade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes blobPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.08)} }
      `}</style>
    </div>
  )
}

const s = {
  page: { minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center",
           justifyContent:"center", padding:20, position:"relative", overflow:"hidden" },
  grid: { position:"fixed", inset:0, pointerEvents:"none", zIndex:0,
           backgroundImage:`linear-gradient(rgba(124,109,250,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(124,109,250,0.05) 1px,transparent 1px)`,
           backgroundSize:"50px 50px" },
  blob: { position:"fixed", width:300, height:300, borderRadius:"50%",
           filter:"blur(80px)", pointerEvents:"none", zIndex:0,
           animation:"blobPulse 6s ease-in-out infinite" },
  themeBtn: { position:"fixed", top:16, right:16, zIndex:100, padding:"8px 14px",
               background:"var(--surface)", border:"1px solid var(--border)", borderRadius:20,
               color:"var(--text2)", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"var(--font)" },
  outer: { display:"flex", width:"100%", maxWidth:940,
            background:"var(--surface)", border:"1px solid var(--border)",
            borderRadius:24, overflow:"hidden", position:"relative", zIndex:1,
            boxShadow:"0 0 100px rgba(124,109,250,0.15)" },
  left: { flex:1, padding:"44px 40px",
           background:"linear-gradient(135deg,rgba(124,109,250,0.12) 0%,rgba(6,182,212,0.06) 50%,rgba(34,197,94,0.06) 100%)",
           borderRight:"1px solid var(--border)", display:"flex", flexDirection:"column", gap:0 },
  logoRow: { display:"flex", alignItems:"center", gap:10, marginBottom:36 },
  hexIcon: { fontSize:28, color:"var(--accent)" },
  logoTxt: { fontSize:20, fontWeight:800, color:"var(--text)" },
  hero: { fontSize:46, fontWeight:900, lineHeight:1.08, color:"var(--text)", marginBottom:14 },
  heroAcc: { background:"linear-gradient(90deg,#7c6dfa,#06b6d4)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" },
  tagWrap: { height:26, overflow:"hidden", marginBottom:28 },
  tag: { fontSize:14, color:"var(--text2)", margin:0, animation:"tagFade 0.5s ease both" },
  pills: { display:"flex", flexWrap:"wrap", gap:6, marginBottom:24 },
  pill: { fontSize:11, fontWeight:600, padding:"4px 12px", borderRadius:20,
           background:"var(--bg3)", color:"var(--text2)", border:"1px solid var(--border)" },
  feats: { display:"flex", flexDirection:"column", gap:10 },
  feat: { display:"flex", alignItems:"center", gap:10 },
  featIc: { fontSize:16, width:30, height:30, borderRadius:8, background:"var(--bg3)",
              display:"flex", alignItems:"center", justifyContent:"center" },
  featTx: { fontSize:13, color:"var(--text2)" },
  right: { width:360, padding:"40px 34px", display:"flex", flexDirection:"column", justifyContent:"center" },
  tabs: { display:"flex", background:"var(--bg2)", borderRadius:12, padding:4, marginBottom:18, gap:4 },
  tab: { flex:1, padding:"9px 0", borderRadius:9, fontSize:13, fontWeight:600, background:"transparent",
          color:"var(--text3)", border:"none", cursor:"pointer", fontFamily:"var(--font)", transition:"all 0.2s" },
  tabOn: { background:"var(--accent)", color:"#fff", boxShadow:"0 4px 14px rgba(124,109,250,0.4)" },
  hint: { fontSize:13, color:"var(--text2)", marginBottom:20, lineHeight:1.5 },
  form: { display:"flex", flexDirection:"column", gap:14 },
  field: { display:"flex", flexDirection:"column", gap:6 },
  lbl: { fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:"0.08em" },
  inpWrap: { display:"flex", alignItems:"center", background:"var(--bg2)",
              border:"1.5px solid", borderRadius:12, transition:"border-color 0.2s", overflow:"hidden" },
  inpIc: { padding:"0 12px", fontSize:15 },
  inp: { flex:1, padding:"12px 12px 12px 0", background:"transparent", border:"none",
          color:"var(--text)", fontSize:14, outline:"none", fontFamily:"var(--font)" },
  idPreview: { fontSize:11, color:"var(--text3)", marginTop:4 },
  err: { background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.25)", borderRadius:10,
          padding:"9px 12px", fontSize:13, color:"var(--red)" },
  submit: { padding:14, background:"var(--accent)", color:"#fff", borderRadius:12, fontSize:14,
              fontWeight:800, border:"none", cursor:"pointer", fontFamily:"var(--font)",
              display:"flex", alignItems:"center", justifyContent:"center", gap:8,
              boxShadow:"0 4px 20px rgba(124,109,250,0.4)" },
  or: { textAlign:"center", margin:"16px 0", fontSize:12, color:"var(--text3)" },
  devBtn: { width:"100%", padding:10, background:"transparent",
             border:"1px dashed var(--border2)", borderRadius:10, fontSize:12,
             color:"var(--text3)", cursor:"pointer", fontFamily:"var(--font)" },
  spin: { width:18, height:18, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff",
           borderRadius:"50%", display:"inline-block", animation:"spin 0.7s linear infinite" },
}