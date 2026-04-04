"""
mastery.py
----------
Two functions:
  compute_mastery() - converts quiz results into a mastery score
  apply_decay()     - applies forgetting curve over time
"""
import math

#takes the raw scores from quiz and produces a single mastery score

def compute_mastery(
    score_pct: float,
    hard_correct: int,
    hard_total: int,
    avg_time_s: float,
    hint_rate: float = 0.0,
    old_mastery: float = 0.0,
) -> float:
    """
    Weighted formula combining 4 signals:
      50% quiz score
      25% hard question accuracy  (depth signal)
      15% no hints needed         (independence signal)
      10% answer speed            (fluency signal)

    Blends with old mastery for stability.
    Returns a value in [0.0, 1.0].
    """
    speed_score = max(0.0, min(1.0, (20.0 - avg_time_s) / 15.0))
    hard_score  = hard_correct / max(hard_total, 1)

    raw_signal = (
        0.50 * score_pct +
        0.25 * hard_score +
        0.15 * (1.0 - hint_rate) +
        0.10 * speed_score
    )
#Quiz score dominates (50%) because it's the most direct measure. 
# Hard questions get 25% because getting hard questions right is a stronger signal than easy ones. hint_rate gets 15% — a student who never needed hints showed independence. Speed gets 10% — fast answers = fluency.
    # Blend: 40% old mastery (stability) + 60% new signal (responsiveness)
    new_mastery = old_mastery * 0.4 + raw_signal * 0.6 #(blends old and new ,one bad session does not destroy all progress  )
    return round(min(1.0, max(0.0, new_mastery)), 4)


#EBBINGHAUS FORGETTING CURVE: M(t) = M₀ × e^(−λt). 
# M₀ is the initial mastery, 
# λ is the decay rate, here taken as 0.05 which means after 2 weeks (14 days) without revision, mastery decays to about 40% of its original value. 
# t is the time since last study. 
# This models how memory fades over time without revision. 
# The apply_decay function implements this formula, allowing us to calculate a student's effective mastery at any point in time, accounting for forgetting.
def apply_decay(mastery: float, days_since: float, decay_rate: float = 0.05) -> float:
    """
    Ebbinghaus forgetting curve: m * e^(-lambda * days)
    decay_rate=0.05 means ~40% loss after 2 weeks with no revision.
    """
    return round(mastery * math.exp(-decay_rate * days_since), 4)


if __name__ == "__main__":
    # Example: Arjun scores 74% on dp_basics
    m = compute_mastery(
        score_pct=0.74,
        hard_correct=3,
        hard_total=5,
        avg_time_s=18,
        old_mastery=0.28
    )
    print(f"New mastery after quiz: {m}")

    decayed = apply_decay(m, days=8)
    print(f"After 8 days without revision: {decayed}")
