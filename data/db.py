"""
DATA ACCESS LAYER (DAL)
db.py
-----
SQLite connection and CRUD helpers.
All DB access goes through these functions.
"""
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Optional
from data.mastery import apply_decay

DATABASE = "rl_tutor.db"

def get_conn():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

# ── Students ──────────────────────────────────────────────

def create_student(name: str) -> str:
    student_id = str(uuid.uuid4())[:8]
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO students (id, name) VALUES (?, ?)",
            (student_id, name)
        )
    return student_id

def get_student(student_id: str) -> Optional[dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE id = ?", (student_id,)
        ).fetchone()
    return dict(row) if row else None

# ── Mastery ───────────────────────────────────────────────

def get_mastery(student_id: str) -> dict:
    """Returns {topic: {raw_mastery, effective_mastery, days_since, session_count}}"""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM topic_mastery WHERE student_id = ?",
            (student_id,)
        ).fetchall()

    result = {}
    now = datetime.now(timezone.utc)
    for row in rows:
        row = dict(row)
        last = datetime.fromisoformat(row["last_studied_at"]) if row["last_studied_at"] else now
        days = (now - last).total_seconds() / 86400
        result[row["topic"]] = {
            "raw_mastery":       row["raw_mastery"],
            "effective_mastery": apply_decay(row["raw_mastery"], days),
            "days_since":        round(days, 1),
            "session_count":     row["session_count"],
        }
    return result

def update_mastery(student_id: str, topic: str, new_mastery: float):
    with get_conn() as conn:
        #UPSERT: update if exists, else insert new row. session_count increments by 1 on each update.
        conn.execute("""
            INSERT INTO topic_mastery (student_id, topic, raw_mastery, last_studied_at, session_count)
            VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(student_id, topic) DO UPDATE SET
                raw_mastery     = excluded.raw_mastery,
                last_studied_at = excluded.last_studied_at,
                session_count   = session_count + 1
        """, (student_id, topic, new_mastery, datetime.now(timezone.utc).isoformat()))

# ── Sessions ──────────────────────────────────────────────

def log_session(student_id: str, topic: str, results: dict, mastery_before: float, mastery_after: float):
    session_id = str(uuid.uuid4())[:8]
    with get_conn() as conn:
        conn.execute("""
            INSERT INTO quiz_sessions
            (id, student_id, topic, score_pct, avg_time_s,
             hard_correct, hard_total, mastery_before, mastery_after)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            session_id, student_id, topic,
            results["score_pct"], results["avg_time_s"],
            results["hard_correct"], results["hard_total"],
            mastery_before, mastery_after
        ))
    return session_id

def get_sessions(student_id: str, limit: int = 10) -> list:
    with get_conn() as conn:
        rows = conn.execute("""
            SELECT * FROM quiz_sessions
            WHERE student_id = ?
            ORDER BY created_at DESC LIMIT ?
        """, (student_id, limit)).fetchall()
    return [dict(r) for r in rows]
