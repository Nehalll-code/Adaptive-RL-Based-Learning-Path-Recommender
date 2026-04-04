/**
 * TopicBadge.jsx
 * --------------
 * Small coloured pill showing a topic name + mastery percentage.
 * Used on the Recommendation screen and results screen.
 *
 * Props:
 *   topic   (string) - topic name
 *   mastery (float)  - 0.0 to 1.0
 */
export default function TopicBadge({ topic, mastery }) {
  const pct     = Math.round(mastery * 100)
  const color   = pct >= 65 ? "#27500a" : pct >= 40 ? "#633806" : "#791f1f"
  const bg      = pct >= 65 ? "#eaf3de" : pct >= 40 ? "#faeeda" : "#fcebeb"

  return (
    <span style={{
      display: "inline-block",
      background: bg, color, fontSize: 11, fontWeight: 600,
      padding: "3px 10px", borderRadius: 20
    }}>
      {topic.replace(/_/g, " ")} {pct}%
    </span>
  )
}