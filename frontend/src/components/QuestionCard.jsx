/**
 * QuestionCard.jsx
 * ----------------
 * Renders a single quiz question with 4 answer options.
 * Highlights correct/wrong after the student answers.
 *
 * Props:
 *   question  (object) - {text, opts, ans, hard, subtopic}
 *   revealed  (bool)   - whether to show correct/wrong colours
 *   selected  (int)    - index the student chose (-1 = timeout)
 *   onAnswer  (fn)     - called with chosen index when student clicks
 */
export default function QuestionCard({ question, revealed, selected, onAnswer }) {
  return (
    <div>
      {/* Meta */}
      <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>
        {question.hard ? "Hard" : "Easy"} · {question.subtopic}
      </div>

      {/* Question text */}
      <div style={{
        background: "#f8f8f5", borderRadius: 10,
        padding: "14px 16px", marginBottom: 14,
        fontSize: 14, fontWeight: 600, lineHeight: 1.55, color: "#1a1a18"
      }}>
        {question.text}
      </div>

      {/* Options grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {question.opts.map((opt, i) => {
          let bg     = "#fff"
          let border = "1px solid #d3d1c7"
          let color  = "#1a1a18"
          let cursor = revealed ? "default" : "pointer"

          if (revealed) {
            if (i === question.ans) {
              bg = "#eaf3de"; border = "1.5px solid #1D9E75"; color = "#27500a"
            } else if (i === selected) {
              bg = "#fcebeb"; border = "1.5px solid #E24B4A"; color = "#791f1f"
            }
          }

          return (
            <button
              key={i}
              disabled={revealed}
              onClick={() => !revealed && onAnswer(i)}
              style={{
                background: bg, border, color, cursor,
                borderRadius: 8, padding: "10px 12px",
                fontSize: 13, textAlign: "left", lineHeight: 1.4,
                transition: "all 0.15s", fontFamily: "inherit"
              }}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}