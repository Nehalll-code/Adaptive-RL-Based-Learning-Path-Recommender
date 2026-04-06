/**
 * TutorWidget — drop this inside Dashboard.jsx
 * Shows tutor avatar + name in the navbar with a change button
 * Props: tutor {tutorEmoji, tutorName, tutorColor, avatar}, onChangeTutor
 */
export function TutorWidget({ tutor, onChangeTutor }) {
  if (!tutor) return null
  return (
    <div style={{
      display:"flex", alignItems:"center", gap:8,
      background:"var(--bg2)", border:`1px solid ${tutor.tutorColor}44`,
      borderRadius:20, padding:"5px 12px 5px 8px",
      cursor:"pointer", transition:"all 0.2s"
    }} onClick={onChangeTutor} title="Change tutor">
      {/* Student avatar */}
      <span style={{fontSize:18}}>{tutor.avatar}</span>
      {/* Tutor */}
      <span style={{fontSize:14}}>{tutor.tutorEmoji}</span>
      <span style={{
        fontSize:12, fontWeight:700,
        color: tutor.tutorColor
      }}>
        {tutor.tutorName}
      </span>
      <span style={{fontSize:10, color:"var(--text3)"}}>✎</span>
    </div>
  )
}