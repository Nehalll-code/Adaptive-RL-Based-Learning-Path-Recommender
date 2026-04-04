"""
quiz_session.py
---------------
Manages one active quiz session in memory.
Tracks answers, times, and computes final results.
"""
import uuid
from datetime import datetime, timezone
from typing import List, Optional

class QuizSession:
    def __init__(self, student_id: str, topic: str, questions: list):
        self.id         = str(uuid.uuid4())[:8]
        self.student_id = student_id
        self.topic      = topic
        self.questions  = questions
        self.answers    = []          # list of (chosen_idx, time_s)
        self.started_at = datetime.now(timezone.utc)

    @property
    def current_q_index(self) -> int:
        return len(self.answers)

    @property
    def is_complete(self) -> bool:
        return len(self.answers) >= len(self.questions)

    def submit_answer(self, chosen: int, time_s: float):
        if self.is_complete:
            raise ValueError("Session already complete")
        self.answers.append((chosen, time_s))

    def get_results(self) -> dict:
        if not self.is_complete:
            raise ValueError("Session not yet complete")

        correct = sum(
            1 for i, (chosen, _) in enumerate(self.answers)
            if chosen == self.questions[i]["ans"]
        )
        hard_qs = [q for q in self.questions if q.get("hard", False)]
        hard_correct = sum(
            1 for i, q in enumerate(self.questions)
            if q.get("hard", False) and self.answers[i][0] == q["ans"]
        )
        avg_time = sum(t for _, t in self.answers) / max(len(self.answers), 1)

        return {
            "score_pct":    round(correct / len(self.questions), 4),
            "avg_time_s":   round(avg_time, 2),
            "hard_correct": hard_correct,
            "hard_total":   len(hard_qs),
            "correct":      correct,
            "total":        len(self.questions),
        }

    def get_breakdown(self) -> list:
        """Per-question result for the results screen."""
        result = []
        for i, q in enumerate(self.questions):
            chosen, time_s = self.answers[i]
            result.append({
                "question":  q["text"],
                "subtopic":  q.get("subtopic", ""),
                "hard":      q.get("hard", False),
                "correct":   chosen == q["ans"],
                "chosen":    q["opts"][chosen] if chosen >= 0 else "timeout",
                "answer":    q["opts"][q["ans"]],
                "time_s":    round(time_s, 1),
            })
        return result
