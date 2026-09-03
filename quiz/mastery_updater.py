"""
mastery_updater.py v3
---------------------
Now integrates SRS scheduling and badge checking after every session.
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from data.mastery import compute_mastery
from data.db import get_mastery, update_mastery, log_session, get_sessions, get_conn
from quiz.quiz_session import QuizSession
from data.srs import compute_next_review, get_due_topics
from data.badges import check_and_award, get_badges, BADGE_DEFINITIONS
from data.knowledge_graph import SUBJECTS
from datetime import datetime, timezone


def _compute_streak(student_id: str) -> int:
    """Count consecutive days with at least one session."""
    sessions = get_sessions(student_id, limit=100)
    if not sessions:
        return 0
    dates  = sorted(set(s["created_at"][:10] for s in sessions), reverse=True)
    today  = datetime.now(timezone.utc).date().isoformat()
    streak = 0
    for i, d in enumerate(dates):
        expected = (datetime.now(timezone.utc).date()
                    .__class__.fromisoformat(today) -
                    __import__("datetime").timedelta(days=i)).isoformat()
        if d == expected:
            streak += 1
        else:
            break
    return streak


def _get_subject_avg_mastery(student_id: str) -> dict:
    mastery_map = get_mastery(student_id)
    result = {}
    for subj_key, subj in SUBJECTS.items():
        topics = list(subj["topics"].keys())
        avg = sum(mastery_map.get(f"{subj_key}::{t}", {}).get("effective_mastery", 0.0)
                  for t in topics) / max(len(topics), 1)
        result[subj_key] = round(avg, 3)
    return result


def finish_session(session: QuizSession) -> dict:
    if not session.is_complete:
        raise ValueError(f"Session {session.id} is not complete yet")

    results     = session.get_results()
    mastery_map = get_mastery(session.student_id)
    topic_data  = mastery_map.get(session.topic, {})
    old_mastery = topic_data.get("raw_mastery", 0.0)

    new_mastery = compute_mastery(
        score_pct    = results["score_pct"],
        hard_correct = results["hard_correct"],
        hard_total   = results["hard_total"],
        avg_time_s   = results["avg_time_s"],
        hint_rate    = 0.0,
        old_mastery  = old_mastery,
    )

    update_mastery(session.student_id, session.topic, new_mastery)
    log_session(
        student_id     = session.student_id,
        topic          = session.topic,
        results        = results,
        mastery_before = old_mastery,
        mastery_after  = new_mastery,
    )

    # ── SRS scheduling ───────────────────────────────────────────
    hard_ratio = results["hard_correct"] / max(results["hard_total"], 1)
    srs_data = compute_next_review(
        student_id          = session.student_id,
        topic               = session.topic,
        score_pct           = results["score_pct"],
        avg_time_s          = results["avg_time_s"],
        hard_correct_ratio  = hard_ratio,
    )

    # ── Badge checking ───────────────────────────────────────────
    # log_session() above already wrote this session to quiz_sessions, so
    # it's already included in get_sessions() — don't add 1 again, or every
    # session-count badge (first_blood, consistent, grinder) fires one
    # session late (first_blood, at exactly count==1, never fires at all).
    all_sessions   = get_sessions(session.student_id, limit=200)
    session_count  = len(all_sessions)
    streak         = _compute_streak(session.student_id)
    subj_mastery   = _get_subject_avg_mastery(session.student_id)

    results["topic"]  = session.topic
    newly_earned = check_and_award(
        student_id          = session.student_id,
        session_results     = results,
        mastery_before      = old_mastery,
        mastery_after       = new_mastery,
        all_sessions_count  = session_count,
        streak              = streak,
        subject_avg_mastery = subj_mastery,
    )

    # Enrich newly earned badges with metadata
    new_badge_details = [
        {"id": bid, **BADGE_DEFINITIONS.get(bid, {})}
        for bid in newly_earned
    ]

    return {
        "topic":          session.topic,
        "topic_label":    session.topic.split("::")[-1].replace("_", " "),
        "score_pct":      results["score_pct"],
        "correct":        results["correct"],
        "total":          results["total"],
        "mastery_before": round(old_mastery, 2),
        "mastery_after":  round(new_mastery, 2),
        "delta":          round(new_mastery - old_mastery, 2),
        "breakdown":      session.get_breakdown(),
        "srs":            srs_data,
        "new_badges":     new_badge_details,
    }