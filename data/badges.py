"""
badges.py — Achievement / Badge System
----------------------------------------
Checks conditions after every quiz session and awards badges.
Badges are stored in a DB table and returned with the dashboard.
"""
from data.db import get_conn
from datetime import datetime, timezone


BADGE_DEFINITIONS = {
    "first_blood": {
        "name":        "First Blood",
        "icon":        "⚔️",
        "desc":        "Complete your first quiz",
        "rarity":      "common",
        "color":       "#6b7280",
    },
    "perfectionist": {
        "name":        "Perfectionist",
        "icon":        "💎",
        "desc":        "Score 100% on any quiz",
        "rarity":      "rare",
        "color":       "#06b6d4",
    },
    "speed_demon": {
        "name":        "Speed Demon",
        "icon":        "⚡",
        "desc":        "Average under 8s per question in a quiz",
        "rarity":      "rare",
        "color":       "#f59e0b",
    },
    "streak_3": {
        "name":        "On a Roll",
        "icon":        "🔥",
        "desc":        "3-day learning streak",
        "rarity":      "common",
        "color":       "#f97316",
    },
    "streak_7": {
        "name":        "Streak Master",
        "icon":        "🌟",
        "desc":        "7-day learning streak",
        "rarity":      "epic",
        "color":       "#a855f7",
    },
    "streak_30": {
        "name":        "Unstoppable",
        "icon":        "👑",
        "desc":        "30-day learning streak",
        "rarity":      "legendary",
        "color":       "#f59e0b",
    },
    "comeback_kid": {
        "name":        "Comeback Kid",
        "icon":        "💪",
        "desc":        "Improve mastery after it decayed below 30%",
        "rarity":      "epic",
        "color":       "#22c55e",
    },
    "dsa_certified": {
        "name":        "DSA Wizard",
        "icon":        "🧙",
        "desc":        "Pass the DSA Final Assessment",
        "rarity":      "legendary",
        "color":       "#7c6dfa",
    },
    "oops_certified": {
        "name":        "OOP Master",
        "icon":        "🔷",
        "desc":        "Pass the OOPs Final Assessment",
        "rarity":      "legendary",
        "color":       "#06b6d4",
    },
    "networking_certified": {
        "name":        "Network Ninja",
        "icon":        "🌐",
        "desc":        "Pass the Networking Final Assessment",
        "rarity":      "legendary",
        "color":       "#22c55e",
    },
    "dbms_certified": {
        "name":        "DB Architect",
        "icon":        "🗄️",
        "desc":        "Pass the DBMS Final Assessment",
        "rarity":      "legendary",
        "color":       "#f59e0b",
    },
    "os_certified": {
        "name":        "OS Expert",
        "icon":        "💻",
        "desc":        "Pass the OS Final Assessment",
        "rarity":      "legendary",
        "color":       "#ec4899",
    },
    "all_rounder": {
        "name":        "All-Rounder",
        "icon":        "🏆",
        "desc":        "Reach 50% mastery in all 6 subjects",
        "rarity":      "legendary",
        "color":       "#f59e0b",
    },
    "consistent": {
        "name":        "Consistent",
        "icon":        "📅",
        "desc":        "Complete 10 quiz sessions",
        "rarity":      "uncommon",
        "color":       "#8b5cf6",
    },
    "grinder": {
        "name":        "Grinder",
        "icon":        "⚙️",
        "desc":        "Complete 50 quiz sessions",
        "rarity":      "epic",
        "color":       "#6366f1",
    },
}

RARITY_ORDER = {"common":0, "uncommon":1, "rare":2, "epic":3, "legendary":4}


def _ensure_table():
    conn = get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS badges (
            student_id  TEXT NOT NULL,
            badge_id    TEXT NOT NULL,
            earned_at   TEXT NOT NULL,
            PRIMARY KEY (student_id, badge_id)
        )
    """)
    conn.commit()
    return conn


def award_badge(student_id: str, badge_id: str) -> bool:
    """Award a badge if not already earned. Returns True if newly earned."""
    if badge_id not in BADGE_DEFINITIONS:
        return False
    conn = _ensure_table()
    existing = conn.execute(
        "SELECT 1 FROM badges WHERE student_id=? AND badge_id=?",
        (student_id, badge_id)
    ).fetchone()
    if existing:
        return False
    conn.execute(
        "INSERT INTO badges (student_id, badge_id, earned_at) VALUES (?, ?, ?)",
        (student_id, badge_id, datetime.now(timezone.utc).isoformat())
    )
    conn.commit()
    return True


def get_badges(student_id: str) -> list:
    """Return all earned badges for a student with full metadata."""
    conn = _ensure_table()
    rows = conn.execute(
        "SELECT badge_id, earned_at FROM badges WHERE student_id=? ORDER BY earned_at DESC",
        (student_id,)
    ).fetchall()
    result = []
    for row in rows:
        defn = BADGE_DEFINITIONS.get(row["badge_id"], {})
        result.append({
            "id":        row["badge_id"],
            "earned_at": row["earned_at"],
            **defn,
        })
    return result


def check_and_award(student_id: str, session_results: dict,
                    mastery_before: float, mastery_after: float,
                    all_sessions_count: int, streak: int,
                    subject_avg_mastery: dict) -> list:
    """
    Check all badge conditions after a quiz session.
    Returns list of newly earned badge IDs.
    """
    newly_earned = []

    def try_award(bid):
        if award_badge(student_id, bid):
            newly_earned.append(bid)

    score   = session_results.get("score_pct", 0)
    avg_t   = session_results.get("avg_time_s", 99)
    topic   = session_results.get("topic", "")

    # First quiz
    if all_sessions_count == 1:
        try_award("first_blood")

    # Perfect score
    if score >= 1.0:
        try_award("perfectionist")

    # Speed demon
    if avg_t < 8:
        try_award("speed_demon")

    # Streak badges
    if streak >= 3:  try_award("streak_3")
    if streak >= 7:  try_award("streak_7")
    if streak >= 30: try_award("streak_30")

    # Comeback kid
    if mastery_before < 0.30 and mastery_after > mastery_before + 0.10:
        try_award("comeback_kid")

    # Session count badges
    if all_sessions_count >= 10:  try_award("consistent")
    if all_sessions_count >= 50:  try_award("grinder")

    # Final assessment certification
    final_map = {
        "dsa": "dsa_certified", "oops": "oops_certified",
        "networking": "networking_certified", "dbms": "dbms_certified",
        "os": "os_certified",
    }
    if "_final_assessment" in topic and score >= 0.65:
        subj = topic.split("::")[0]
        if subj in final_map:
            try_award(final_map[subj])

    # All-rounder: all subjects >= 50%
    if subject_avg_mastery and all(v >= 0.5 for v in subject_avg_mastery.values()):
        try_award("all_rounder")

    return newly_earned