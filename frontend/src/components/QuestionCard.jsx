/**
 * QuestionCard.jsx — fixed
 * Options now render correctly: label prefix + full option text
 */
export default function QuestionCard({ question, revealed, selected, onAnswer }) {
  return (
    <div>
      {/* Question text */}
      <div style={{
        background:"var(--bg2)", borderRadius:10,
        padding:"14px 16px", marginBottom:14,
        fontSize:15, fontWeight:600, lineHeight:1.6, color:"var(--text)"
      }}>
        {question.text}
      </div>

      {/* Options — single column on small screens, 2 col on wide */}
      <div style={{
        display:"grid",
        gridTemplateColumns:"1fr 1fr",
        gap:10
      }}>
        {question.opts.map((opt, i) => {
          let bg     = "var(--surface)"
          let border = "1px solid var(--border)"
          let color  = "var(--text)"

          if (revealed) {
            if (i === question.ans) {
              bg = "rgba(34,197,94,0.12)"; border = "1.5px solid var(--green)"; color = "var(--green)"
            } else if (i === selected) {
              bg = "rgba(239,68,68,0.12)"; border = "1.5px solid var(--red)"; color = "var(--red)"
            }
          }

          return (
            <button
              key={i}
              disabled={revealed}
              onClick={() => !revealed && onAnswer(i)}
              style={{
                background: bg,
                border,
                color,
                borderRadius: 10,
                padding: "12px 14px",
                fontSize: 13,
                fontWeight: 500,
                textAlign: "left",
                lineHeight: 1.5,
                cursor: revealed ? "default" : "pointer",
                fontFamily: "var(--font)",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                minHeight: 48,
              }}
            >
              {/* Option letter badge */}
              <span style={{
                flexShrink: 0,
                width: 22,
                height: 22,
                borderRadius: 6,
                background: revealed && i === question.ans
                  ? "rgba(34,197,94,0.25)"
                  : revealed && i === selected
                  ? "rgba(239,68,68,0.25)"
                  : "var(--bg3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 700,
                color: "var(--text2)",
                fontFamily: "var(--mono)",
              }}>
                {String.fromCharCode(65 + i)}
              </span>

              {/* The actual option text */}
              <span style={{ flex: 1 }}>{opt}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}