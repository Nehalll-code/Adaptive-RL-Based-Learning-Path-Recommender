import { useState } from "react"

const TUTORS = [
  { id:"nova",   name:"Nova",   emoji:"🤖", desc:"Analytical & precise",  color:"#7c6dfa", personality:"logical" },
  { id:"sage",   name:"Sage",   emoji:"🦉", desc:"Wise & encouraging",     color:"#06b6d4", personality:"warm" },
  { id:"blaze",  name:"Blaze",  emoji:"🔥", desc:"Intense & challenging",  color:"#f97316", personality:"tough" },
  { id:"luna",   name:"Luna",   emoji:"🌙", desc:"Calm & methodical",      color:"#a855f7", personality:"gentle" },
  { id:"spark",  name:"Spark",  emoji:"⚡", desc:"Fast-paced & energetic", color:"#f59e0b", personality:"hype" },
  { id:"zen",    name:"Zen",    emoji:"🧘", desc:"Patient & thorough",     color:"#22c55e", personality:"steady" },
  { id:"rex",    name:"Rex",    emoji:"🦖", desc:"Bold & competitive",     color:"#ec4899", personality:"fierce" },
  { id:"cosmo",  name:"Cosmo",  emoji:"🚀", desc:"Creative & curious",     color:"#06b6d4", personality:"curious" },
]

const AVATARS = ["🧑‍💻","👩‍💻","🧑‍🎓","👩‍🎓","🧑‍🔬","👨‍🔬","🦸","🧙","🥷","👾","🤓","😎","🧠","🦊","🐉","🌟"]

export default function Onboarding({ studentName, onComplete }) {
  const [step, setStep]           = useState(0)   // 0=tutor 1=avatar 2=confirm
  const [tutorId, setTutorId]     = useState(null)
  const [avatar, setAvatar]       = useState(null)
  const [customName, setCustomName] = useState("")

  const tutor    = TUTORS.find(t => t.id === tutorId)
  const firstName = studentName?.split(" ")[0] || "there"

  function handleDone() {
    const selected = tutor || TUTORS[0]
    onComplete({
      tutorId:   selected.id,
      tutorName: customName.trim() || selected.name,
      tutorEmoji:selected.emoji,
      tutorColor:selected.color,
      avatar:    avatar || "🧑‍💻",
    })
  }

  return (
    <div style={s.page}>
      {/* Background blobs */}
      <div style={{...s.blob, background:"rgba(124,109,250,0.12)", top:"5%",  left:"3%"}} />
      <div style={{...s.blob, background:"rgba(6,182,212,0.09)",   bottom:"8%", right:"5%", width:350, height:350}} />

      <div style={s.card} className="fade-up">
        {/* Progress bar */}
        <div style={s.progressBar}>
          {[0,1,2].map(i=>(
            <div key={i} style={{...s.progressDot,
              background: i<=step ? "var(--accent)" : "var(--bg3)",
              transform: i===step ? "scale(1.3)" : "scale(1)"}}/>
          ))}
        </div>

        {/* ── Step 0: Choose tutor ─────────────────────────────── */}
        {step===0 && (
          <div>
            <div style={s.stepLabel}>Step 1 of 3</div>
            <h2 style={s.heading}>Hey {firstName}! 👋</h2>
            <p style={s.subtext}>Pick your AI tutor. Each one has a different teaching style.</p>

            <div style={s.tutorGrid}>
              {TUTORS.map(t=>(
                <div key={t.id} onClick={()=>setTutorId(t.id)}
                  style={{...s.tutorCard,
                    borderColor: tutorId===t.id ? t.color : "var(--border)",
                    background:  tutorId===t.id ? `${t.color}18` : "var(--bg2)",
                    boxShadow:   tutorId===t.id ? `0 0 18px ${t.color}33` : "none",
                    transform:   tutorId===t.id ? "scale(1.03)" : "scale(1)"}}>
                  <div style={{fontSize:32, marginBottom:6}}>{t.emoji}</div>
                  <div style={{fontSize:13, fontWeight:700, color: tutorId===t.id ? t.color : "var(--text)"}}>
                    {t.name}
                  </div>
                  <div style={{fontSize:11, color:"var(--text3)", marginTop:2, textAlign:"center", lineHeight:1.4}}>
                    {t.desc}
                  </div>
                  {tutorId===t.id && (
                    <div style={{position:"absolute",top:8,right:8,fontSize:12,color:t.color}}>✓</div>
                  )}
                </div>
              ))}
            </div>

            <button onClick={()=>setStep(1)} disabled={!tutorId} style={{...s.nextBtn,
              opacity: tutorId ? 1 : 0.4}}>
              Continue →
            </button>
          </div>
        )}

        {/* ── Step 1: Choose avatar ─────────────────────────────── */}
        {step===1 && (
          <div>
            <div style={s.stepLabel}>Step 2 of 3</div>
            <h2 style={s.heading}>Pick your avatar</h2>
            <p style={s.subtext}>This is how you'll appear on your learning journey.</p>

            <div style={s.avatarGrid}>
              {AVATARS.map((av,i)=>(
                <div key={i} onClick={()=>setAvatar(av)}
                  style={{...s.avatarItem,
                    background:  avatar===av ? "var(--accent)" : "var(--bg2)",
                    borderColor: avatar===av ? "var(--accent)" : "var(--border)",
                    transform:   avatar===av ? "scale(1.2)" : "scale(1)",
                    boxShadow:   avatar===av ? "0 0 14px rgba(124,109,250,0.4)" : "none"}}>
                  {av}
                </div>
              ))}
            </div>

            <div style={{display:"flex",gap:10,marginTop:20}}>
              <button onClick={()=>setStep(0)} style={s.backBtn}>← Back</button>
              <button onClick={()=>setStep(2)} disabled={!avatar}
                style={{...s.nextBtn, flex:1, opacity: avatar ? 1 : 0.4}}>
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Name tutor + confirm ─────────────────────── */}
        {step===2 && tutor && (
          <div>
            <div style={s.stepLabel}>Step 3 of 3</div>
            <h2 style={s.heading}>Name your tutor</h2>
            <p style={s.subtext}>Give {tutor.name} a custom name, or keep the default.</p>

            {/* Preview */}
            <div style={{...s.preview, borderColor: tutor.color+"55", background: `${tutor.color}12`}}>
              <div style={{fontSize:52}}>{tutor.emoji}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:18, fontWeight:800, color:tutor.color}}>
                  {customName.trim() || tutor.name}
                </div>
                <div style={{fontSize:12, color:"var(--text3)", marginTop:3}}>{tutor.desc}</div>
                <div style={{display:"flex", gap:6, marginTop:8}}>
                  <span style={{fontSize:10, padding:"2px 8px", borderRadius:20,
                                 background:`${tutor.color}22`, color:tutor.color, fontWeight:600}}>
                    {tutor.personality}
                  </span>
                </div>
              </div>
              <div style={{fontSize:42}}>{avatar}</div>
            </div>

            <div style={{marginBottom:16}}>
              <label style={s.lbl}>Custom name (optional)</label>
              <div style={s.inputWrap}>
                <span style={{padding:"0 12px",fontSize:16}}>{tutor.emoji}</span>
                <input
                  value={customName}
                  onChange={e=>setCustomName(e.target.value)}
                  placeholder={`e.g. Prof. ${tutor.name}, Coach ${tutor.name}...`}
                  maxLength={20}
                  style={s.input}
                />
              </div>
            </div>

            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setStep(1)} style={s.backBtn}>← Back</button>
              <button onClick={handleDone} style={{...s.nextBtn, flex:1,
                background: tutor.color,
                boxShadow: `0 4px 18px ${tutor.color}44`}}>
                Let's go! 🚀
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes blobPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
      `}</style>
    </div>
  )
}

const s = {
  page: {
    minHeight:"100vh", background:"var(--bg)",
    display:"flex", alignItems:"center", justifyContent:"center",
    padding:20, position:"relative", overflow:"hidden"
  },
  blob: {
    position:"fixed", borderRadius:"50%", filter:"blur(80px)",
    pointerEvents:"none", zIndex:0,
    width:300, height:300,
    animation:"blobPulse 6s ease-in-out infinite"
  },
  card: {
    width:"100%", maxWidth:560,
    background:"var(--surface)", border:"1px solid var(--border)",
    borderRadius:24, padding:"36px 38px",
    position:"relative", zIndex:1,
    boxShadow:"0 0 80px rgba(124,109,250,0.12)"
  },
  progressBar: {
    display:"flex", gap:8, justifyContent:"center",
    marginBottom:28
  },
  progressDot: {
    width:8, height:8, borderRadius:"50%",
    transition:"all 0.3s ease"
  },
  stepLabel: {
    fontSize:11, fontWeight:700, color:"var(--text3)",
    textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6
  },
  heading: {
    fontSize:26, fontWeight:800, color:"var(--text)", marginBottom:6
  },
  subtext: {
    fontSize:14, color:"var(--text2)", marginBottom:22, lineHeight:1.6
  },
  tutorGrid: {
    display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:22
  },
  tutorCard: {
    borderRadius:14, border:"1.5px solid", padding:"14px 10px",
    textAlign:"center", cursor:"pointer", position:"relative",
    transition:"all 0.2s ease"
  },
  avatarGrid: {
    display:"grid", gridTemplateColumns:"repeat(8,1fr)", gap:10, marginBottom:8
  },
  avatarItem: {
    aspectRatio:"1", borderRadius:12, border:"1.5px solid",
    display:"flex", alignItems:"center", justifyContent:"center",
    fontSize:22, cursor:"pointer", transition:"all 0.2s ease"
  },
  preview: {
    display:"flex", alignItems:"center", gap:16,
    border:"1.5px solid", borderRadius:16, padding:"18px 20px",
    marginBottom:20, transition:"all 0.3s"
  },
  lbl: {
    fontSize:11, fontWeight:700, color:"var(--text3)",
    textTransform:"uppercase", letterSpacing:"0.08em",
    display:"block", marginBottom:7
  },
  inputWrap: {
    display:"flex", alignItems:"center", background:"var(--bg2)",
    border:"1.5px solid var(--border)", borderRadius:12, overflow:"hidden"
  },
  input: {
    flex:1, padding:"12px 12px 12px 0", background:"transparent",
    border:"none", color:"var(--text)", fontSize:14,
    outline:"none", fontFamily:"var(--font)"
  },
  nextBtn: {
    width:"100%", padding:13, background:"var(--accent)", color:"#fff",
    borderRadius:12, fontSize:14, fontWeight:800, border:"none",
    cursor:"pointer", fontFamily:"var(--font)",
    boxShadow:"0 4px 18px rgba(124,109,250,0.35)",
    transition:"all 0.2s"
  },
  backBtn: {
    padding:"13px 18px", background:"var(--bg2)",
    border:"1px solid var(--border)", borderRadius:12,
    fontSize:14, color:"var(--text2)", cursor:"pointer",
    fontFamily:"var(--font)"
  },
}