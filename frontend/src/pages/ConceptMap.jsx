import { useEffect, useRef, useState } from "react"

const SUBJECTS = {
  dsa:        {color:"#7c6dfa",icon:"⚡",topics:["arrays","strings","linked_list","searching","sorting","divide_conquer","stack","queue","recursion","tree","graph","greedy","dynamic_programming","backtracking"]},
  oops:       {color:"#06b6d4",icon:"🔷",topics:["abstraction","encapsulation","inheritance","polymorphism","association","composition","aggregation"]},
  networking: {color:"#22c55e",icon:"🌐",topics:["intro_networks","data_comm_terminology","transmission_media","network_devices","network_topologies","communication_protocols","internetworking","network_security"]},
  dbms:       {color:"#f59e0b",icon:"🗄️",topics:["ddl","dml","dcl","tcl","normalization","er_model","joins","indexing","transactions"]},
  os:         {color:"#ec4899",icon:"💻",topics:["process_management","memory_management","file_management","device_management","command_interpreter","network_management_os","security_management","secondary_storage"]},
  storage:    {color:"#f97316",icon:"💾",topics:["disk_partitioning","file_systems","raid","virtual_memory","disk_scheduling"]},
}

function hexPos(cx, cy, r, i, n) {
  const angle = (i / n) * 2 * Math.PI - Math.PI / 2
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
}

export default function ConceptMap({ masteryData, onStartQuiz, onClose }) {
  const svgRef      = useRef(null)
  const [selected, setSelected]   = useState(null)
  const [hovNode,  setHovNode]    = useState(null)
  const [transform, setTransform] = useState({ x:0, y:0, scale:1 })
  const dragging  = useRef(false)
  const lastPos   = useRef({x:0,y:0})

  // Build node positions: subjects in a ring, topics around each subject
  const nodes = []
  const edges = []
  const CX = 500, CY = 400
  const SUBJ_R = 250

  Object.entries(SUBJECTS).forEach(([sk, subj], si) => {
    const spos = hexPos(CX, CY, SUBJ_R, si, 6)
    nodes.push({ id: sk, type:"subject", label: sk.toUpperCase(), x: spos.x, y: spos.y,
                  color: subj.color, icon: subj.icon, mastery: 0 })

    subj.topics.forEach((t, ti) => {
      const nid  = `${sk}::${t}`
      const tpos = hexPos(spos.x, spos.y, 95, ti, subj.topics.length)
      const m    = masteryData?.[nid] || {}
      const eff  = m.effective_mastery || 0
      nodes.push({ id: nid, type:"topic", label: t.replace(/_/g," "),
                    x: tpos.x, y: tpos.y, color: subj.color,
                    mastery: eff, sessions: m.session_count || 0, subject: sk })
      edges.push({ from: sk, to: nid, color: subj.color, strength: eff })
    })
  })

  const nodeMap = {}
  nodes.forEach(n => nodeMap[n.id] = n)

  function handleMouseDown(e) {
    dragging.current = true
    lastPos.current  = { x: e.clientX, y: e.clientY }
  }
  function handleMouseMove(e) {
    if (!dragging.current) return
    const dx = e.clientX - lastPos.current.x
    const dy = e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }
    setTransform(t => ({ ...t, x: t.x+dx, y: t.y+dy }))
  }
  function handleMouseUp() { dragging.current = false }
  function handleWheel(e) {
    e.preventDefault()
    const factor = e.deltaY > 0 ? 0.9 : 1.1
    setTransform(t => ({ ...t, scale: Math.max(0.3, Math.min(3, t.scale*factor)) }))
  }

  const sel = selected ? nodeMap[selected] : null

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,
                  display:"flex",flexDirection:"column"}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                    padding:"12px 20px",background:"var(--surface)",borderBottom:"1px solid var(--border)"}}>
        <div style={{fontSize:16,fontWeight:700,color:"var(--text)"}}>🗺 Knowledge concept map</div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <span style={{fontSize:12,color:"var(--text3)"}}>Drag to pan · Scroll to zoom · Click a topic</span>
          <button onClick={()=>setTransform({x:0,y:0,scale:1})} style={s.iconBtn}>Reset</button>
          <button onClick={onClose} style={s.closeBtn}>✕</button>
        </div>
      </div>

      <div style={{flex:1,position:"relative",overflow:"hidden",cursor:"grab"}}
           onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}
           onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
           onWheel={handleWheel} ref={svgRef}>
        <svg width="100%" height="100%" style={{position:"absolute",inset:0}}>
          <g transform={`translate(${transform.x},${transform.y}) scale(${transform.scale})`}>
            {/* Edges */}
            {edges.map((e,i) => {
              const from = nodeMap[e.from], to = nodeMap[e.to]
              if (!from||!to) return null
              return (
                <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                  stroke={e.color} strokeWidth={e.strength>=0.65?1.5:0.5}
                  strokeOpacity={e.strength>=0.65?0.6:0.2}
                  strokeDasharray={e.strength>0?"none":"4 4"}/>
              )
            })}
            {/* Nodes */}
            {nodes.map(n => {
              const isSubj  = n.type==="subject"
              const r       = isSubj ? 28 : 16
              const pct     = Math.round((n.mastery||0)*100)
              const fillOpacity = isSubj ? 0.2 : (n.mastery||0)*0.5 + 0.1
              const isHov   = hovNode===n.id
              const isSel   = selected===n.id
              const glowing = pct>=65
              return (
                <g key={n.id} onClick={()=>!isSubj && setSelected(n.id===selected?null:n.id)}
                   onMouseEnter={()=>setHovNode(n.id)} onMouseLeave={()=>setHovNode(null)}
                   style={{cursor:isSubj?"default":"pointer"}}>
                  {glowing && !isSubj && (
                    <circle cx={n.x} cy={n.y} r={r+6} fill={n.color} opacity={0.15}/>
                  )}
                  <circle cx={n.x} cy={n.y} r={r+(isHov?2:0)+(isSel?3:0)}
                    fill={n.color} fillOpacity={isSubj?0.25:fillOpacity}
                    stroke={n.color} strokeWidth={isSel?2.5:isHov?1.5:1}
                    strokeOpacity={0.9}/>
                  {isSubj ? (
                    <text x={n.x} y={n.y+5} textAnchor="middle" fontSize={11} fontWeight={700}
                      fill={n.color} fontFamily="var(--font)" pointerEvents="none">{n.icon}</text>
                  ) : (
                    <>
                      {pct>0 && <text x={n.x} y={n.y+1} textAnchor="middle" fontSize={7} fontWeight={700}
                        fill="#fff" fontFamily="var(--font)" pointerEvents="none">{pct}%</text>}
                    </>
                  )}
                  <text x={n.x} y={n.y+r+12} textAnchor="middle" fontSize={isSubj?9:8}
                    fill="var(--text2)" fontFamily="var(--font)" pointerEvents="none">
                    {isSubj?n.label:n.label.length>12?n.label.slice(0,11)+"…":n.label}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        {/* Legend */}
        <div style={{position:"absolute",bottom:16,left:16,background:"var(--surface)",
                      border:"1px solid var(--border)",borderRadius:10,padding:"10px 14px"}}>
          <div style={{fontSize:11,color:"var(--text3)",marginBottom:6,fontWeight:600}}>MASTERY LEGEND</div>
          {[["#22c55e","≥65% mastered"],["#f59e0b","40–64%"],["#ef4444","<40% studied"],["#3a3a48","not started"]].map(([c,l])=>(
            <div key={l} style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
              <div style={{width:10,height:10,borderRadius:"50%",background:c}}/>
              <span style={{fontSize:11,color:"var(--text2)"}}>{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Selected topic panel */}
      {sel && sel.type==="topic" && (
        <div style={{position:"absolute",right:16,top:70,width:240,
                      background:"var(--surface)",border:`1px solid ${sel.color}44`,
                      borderRadius:14,padding:"16px 18px",zIndex:10}}>
          <div style={{fontSize:14,fontWeight:700,color:"var(--text)",textTransform:"capitalize",marginBottom:6}}>
            {sel.label}
          </div>
          <div style={{fontSize:11,color:"var(--text3)",textTransform:"uppercase",marginBottom:8}}>{sel.subject}</div>
          <div style={{marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4,fontSize:12}}>
              <span style={{color:"var(--text2)"}}>Mastery</span>
              <span style={{fontWeight:700,color:sel.color}}>{Math.round((sel.mastery||0)*100)}%</span>
            </div>
            <div style={{background:"var(--bg3)",borderRadius:4,height:6,overflow:"hidden"}}>
              <div style={{width:`${Math.round((sel.mastery||0)*100)}%`,height:6,background:sel.color,borderRadius:4}}/>
            </div>
          </div>
          <div style={{fontSize:12,color:"var(--text3)",marginBottom:12}}>
            {sel.sessions} session{sel.sessions!==1?"s":""}
          </div>
          <button onClick={()=>{onStartQuiz(sel.subject,sel.id,false);onClose()}}
            style={{width:"100%",padding:"9px",background:sel.color,color:"#fff",border:"none",
                    borderRadius:8,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"var(--font)"}}>
            Start quiz →
          </button>
          <button onClick={()=>setSelected(null)}
            style={{width:"100%",padding:"7px",background:"transparent",border:"1px solid var(--border)",
                    borderRadius:8,fontSize:12,color:"var(--text3)",cursor:"pointer",fontFamily:"var(--font)",marginTop:6}}>
            Close
          </button>
        </div>
      )}
    </div>
  )
}

const s = {
  iconBtn:  {padding:"6px 12px",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--text2)",fontSize:12,cursor:"pointer",fontFamily:"var(--font)"},
  closeBtn: {padding:"6px 12px",background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,color:"var(--red)",fontSize:14,cursor:"pointer",fontFamily:"var(--font)"},
}