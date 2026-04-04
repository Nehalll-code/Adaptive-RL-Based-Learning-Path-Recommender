"""
srs.py — Spaced Repetition Scheduler
-------------------------------------
Uses SM-2 algorithm (same as Anki) to compute optimal review intervals.

SM-2 formula:
  new_interval = old_interval * ease_factor
  ease_factor  = max(1.3, ease_factor + 0.1 - (5-quality)*(0.08 + (5-quality)*0.02))
  quality      = 0-5 based on performance (we map quiz score to this)

Topics get a next_review_date. If today >= next_review_date, topic is due.
"""
import math
from datetime import datetime, timezone, timedelta
from data.db import get_conn


def score_to_quality(score_pct: float, avg_time_s: float, hard_correct_ratio: float) -> int:
    """
    Convert quiz performance to SM-2 quality score (0-5).
    0-2 = failed (needs immediate review)
    3   = passed but difficult
    4   = passed with some hesitation
    5   = perfect recall
    """
    base = score_pct * 5  # 0-5

    # Penalise slow answers (>30s avg = uncertain)
    if avg_time_s > 45: base -= 1.0
    elif avg_time_s > 30: base -= 0.5

    # Reward hard question performance
    if hard_correct_ratio >= 0.8: base += 0.5

    return max(0, min(5, round(base)))


def compute_next_review(student_id: str, topic: str,
                        score_pct: float, avg_time_s: float,
                        hard_correct_ratio: float) -> dict:
    """
    Compute and store the next review date for a topic using SM-2.
    Returns: {next_review, interval_days, ease_factor, repetitions}
    """
    conn = get_conn()

    # Ensure SRS table exists
    conn.execute("""
        CREATE TABLE IF NOT EXISTS srs_schedule (
            student_id   TEXT NOT NULL,
            topic        TEXT NOT NULL,
            ease_factor  REAL DEFAULT 2.5,
            interval_days INTEGER DEFAULT 1,
            repetitions  INTEGER DEFAULT 0,
            next_review  TEXT,
            last_reviewed TEXT,
            PRIMARY KEY (student_id, topic)
        )
    """)
    conn.commit()

    # Get current SRS data
    row = conn.execute(
        "SELECT * FROM srs_schedule WHERE student_id=? AND topic=?",
        (student_id, topic)
    ).fetchone()

    if row:
        ef      = row["ease_factor"]
        interval= row["interval_days"]
        reps    = row["repetitions"]
    else:
        ef      = 2.5   # default ease factor
        interval= 1
        reps    = 0

    quality = score_to_quality(score_pct, avg_time_s, hard_correct_ratio)

    # SM-2 algorithm
    if quality >= 3:
        # Successful recall
        if reps == 0:
            new_interval = 1
        elif reps == 1:
            new_interval = 6
        else:
            new_interval = round(interval * ef)
        new_ef   = max(1.3, ef + 0.1 - (5-quality) * (0.08 + (5-quality) * 0.02))
        new_reps = reps + 1
    else:
        # Failed — reset
        new_interval = 1
        new_ef       = max(1.3, ef - 0.2)
        new_reps     = 0

    # Cap interval at 180 days
    new_interval = min(new_interval, 180)

    now         = datetime.now(timezone.utc)
    next_review = now + timedelta(days=new_interval)

    conn.execute("""
        INSERT INTO srs_schedule (student_id, topic, ease_factor, interval_days,
                                   repetitions, next_review, last_reviewed)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(student_id, topic) DO UPDATE SET
            ease_factor   = excluded.ease_factor,
            interval_days = excluded.interval_days,
            repetitions   = excluded.repetitions,
            next_review   = excluded.next_review,
            last_reviewed = excluded.last_reviewed
    """, (student_id, topic, new_ef, new_interval, new_reps,
          next_review.isoformat(), now.isoformat()))
    conn.commit()

    return {
        "next_review":    next_review.isoformat(),
        "interval_days":  new_interval,
        "ease_factor":    round(new_ef, 2),
        "repetitions":    new_reps,
        "quality":        quality,
    }


def get_due_topics(student_id: str) -> list:
    """Return all topics due for review today."""
    conn = get_conn()
    try:
        conn.execute("CREATE TABLE IF NOT EXISTS srs_schedule (student_id TEXT, topic TEXT, ease_factor REAL DEFAULT 2.5, interval_days INTEGER DEFAULT 1, repetitions INTEGER DEFAULT 0, next_review TEXT, last_reviewed TEXT, PRIMARY KEY(student_id,topic))")
        rows = conn.execute("""
            SELECT topic, ease_factor, interval_days, repetitions, next_review, last_reviewed
            FROM srs_schedule
            WHERE student_id = ? AND next_review <= ?
            ORDER BY next_review ASC
        """, (student_id, datetime.now(timezone.utc).isoformat())).fetchall()
        return [dict(r) for r in rows]
    except Exception:
        return []


def get_srs_schedule(student_id: str) -> list:
    """Return full SRS schedule for a student."""
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM srs_schedule WHERE student_id=? ORDER BY next_review ASC",
            (student_id,)
        ).fetchall()
        return [dict(r) for r in rows]
    except Exception:
        return []