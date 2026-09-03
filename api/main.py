"""
main.py v6 — Integrates SRS, badges, analytics endpoints
"""
import sys, os, json
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv
load_dotenv()

from data.knowledge_graph import SUBJECTS, get_valid_topics_for_subject, get_subject_progress
from data.db import get_student, get_mastery, get_sessions, get_conn
from data.srs import get_due_topics, get_srs_schedule
from data.badges import get_badges, BADGE_DEFINITIONS
from quiz.quiz_generator import generate_questions
from quiz.quiz_session import QuizSession
from quiz.mastery_updater import finish_session
from rl.inference import recommend_topic as dqn_recommend_topic, is_dqn_available

app = FastAPI(title="RL Tutor API", version="6.0")
app.add_middleware(CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"])

active_sessions: dict = {}
FINAL_MASTERY_THRESHOLD = 0.65
FINAL_TOPIC_SUFFIX      = "::_final_assessment"

class CreateStudentRequest(BaseModel):
    id:       str
    name:     str
    app_name: Optional[str] = "RL Tutor"

class StartQuizRequest(BaseModel):
    student_id: str
    subject:    str
    topic:      str
    is_final:   Optional[bool] = False

class AnswerRequest(BaseModel):
    session_id: str
    q_index:    int
    chosen:     int
    time_s:     float

# ── Student ───────────────────────────────────────────────────────

@app.post("/student/create")
def create_student(body: CreateStudentRequest):
    try:
        conn = get_conn()
        try:
            conn.execute("ALTER TABLE students ADD COLUMN app_name TEXT DEFAULT 'RL Tutor'")
            conn.commit()
        except Exception:
            pass
        conn.execute("INSERT OR IGNORE INTO students (id, name) VALUES (?, ?)", (body.id, body.name))
        conn.commit()
        row = conn.execute("SELECT * FROM students WHERE id=?", (body.id,)).fetchone()
        if not row:
            raise HTTPException(500, "Failed to create student")
        return {"id": body.id, "name": body.name}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))

@app.get("/student/{student_id}")
def get_student_info(student_id: str):
    student = get_student(student_id)
    if not student:
        raise HTTPException(404, f"Student '{student_id}' not found")
    return {"id": student_id, "name": student["name"]}

# ── Dashboard ─────────────────────────────────────────────────────

@app.get("/dashboard/{student_id}")
def dashboard(student_id: str):
    student = get_student(student_id)
    if not student:
        raise HTTPException(404, f"Student '{student_id}' not found")

    mastery_map  = get_mastery(student_id)
    sessions     = get_sessions(student_id, limit=20)
    due_topics   = get_due_topics(student_id)
    badges       = get_badges(student_id)
    srs_schedule = get_srs_schedule(student_id)

    # Build SRS lookup for quick access
    srs_map = {row["topic"]: row for row in srs_schedule}

    subject_data = {}
    for subj_key, subj in SUBJECTS.items():
        progress   = get_subject_progress(subj_key, mastery_map)
        topics_out = []
        for topic_name, meta in subj["topics"].items():
            node_id = f"{subj_key}::{topic_name}"
            m   = mastery_map.get(node_id, {})
            srs = srs_map.get(node_id, {})
            topics_out.append({
                "id":                node_id,
                "name":              topic_name,
                "subject":           subj_key,
                "difficulty":        meta["difficulty"],
                "prereqs":           meta["prereqs"],
                "raw_mastery":       round(m.get("raw_mastery",       0.0), 4),
                "effective_mastery": round(m.get("effective_mastery", 0.0), 4),
                "days_since":        round(m.get("days_since",        0.0), 1),
                "session_count":     m.get("session_count", 0),
                "next_review":       srs.get("next_review"),
                "interval_days":     srs.get("interval_days", 1),
                "ease_factor":       srs.get("ease_factor", 2.5),
            })

        all_mastered = all(
            mastery_map.get(f"{subj_key}::{t}", {}).get("effective_mastery", 0.0) >= FINAL_MASTERY_THRESHOLD
            for t in subj["topics"]
        )
        final_id = f"{subj_key}{FINAL_TOPIC_SUFFIX}"
        final_m  = mastery_map.get(final_id, {})
        remaining= sum(1 for t in subj["topics"]
                       if mastery_map.get(f"{subj_key}::{t}",{}).get("effective_mastery",0.0) < FINAL_MASTERY_THRESHOLD)

        subject_data[subj_key] = {
            "key": subj_key, "label": subj["label"],
            "color": subj["color"], "icon": subj["icon"],
            "topics": topics_out, "progress": progress,
            "final_assessment": {
                "unlocked":         all_mastered,
                "mastery":          round(final_m.get("effective_mastery", 0.0), 2),
                "completed":        final_m.get("session_count", 0) > 0,
                "topics_remaining": remaining,
            }
        }

    return {
        "student_id":      student_id,
        "name":            student["name"],
        "subjects":        subject_data,
        "recent_sessions": sessions,
        "due_topics":      due_topics,
        "badges":          badges,
        "badge_count":     len(badges),
    }

# ── Analytics ─────────────────────────────────────────────────────

@app.get("/analytics/{student_id}")
def analytics(student_id: str):
    student = get_student(student_id)
    if not student:
        raise HTTPException(404, "Student not found")

    sessions    = get_sessions(student_id, limit=500)
    mastery_map = get_mastery(student_id)

    if not sessions:
        return {"student_id": student_id, "sessions": [], "velocity": {},
                "weak_subtopics": [], "time_distribution": {}, "readiness": {}}

    # Learning velocity per subject (mastery gained per session over time)
    velocity = {}
    for subj_key in SUBJECTS:
        subj_sessions = [s for s in sessions if (s.get("topic","")).startswith(subj_key+"::")]
        if len(subj_sessions) < 2:
            velocity[subj_key] = []
            continue
        points = []
        for s in sorted(subj_sessions, key=lambda x: x.get("created_at","")):
            points.append({
                "date":    s.get("created_at","")[:10],
                "mastery": round(s.get("mastery_after", 0.0) * 100, 1),
                "topic":   (s.get("topic","")).split("::")[-1].replace("_"," "),
            })
        velocity[subj_key] = points

    # Weak subtopics: lowest effective mastery sorted
    all_topics = []
    for subj_key, subj in SUBJECTS.items():
        for t in subj["topics"]:
            nid = f"{subj_key}::{t}"
            m   = mastery_map.get(nid, {})
            eff = m.get("effective_mastery", 0.0)
            sc  = m.get("session_count", 0)
            if sc > 0 and eff < 0.65:
                all_topics.append({
                    "topic":   nid,
                    "name":    t.replace("_"," "),
                    "subject": subj_key,
                    "mastery": round(eff * 100, 1),
                    "sessions":sc,
                })
    weak = sorted(all_topics, key=lambda x: x["mastery"])[:10]

    # Time distribution: sessions per subject
    time_dist = {}
    for subj_key in SUBJECTS:
        count = sum(1 for s in sessions if (s.get("topic","")).startswith(subj_key+"::"))
        if count > 0:
            time_dist[subj_key] = count

    # Best hour to study (session performance by hour)
    hour_scores = {}
    for s in sessions:
        try:
            hour = int(s.get("created_at","00:00:00")[11:13])
            sc   = s.get("score_pct", 0)
            if hour not in hour_scores:
                hour_scores[hour] = []
            hour_scores[hour].append(sc)
        except Exception:
            pass
    best_hour = None
    if hour_scores:
        best_hour = max(hour_scores, key=lambda h: sum(hour_scores[h])/len(hour_scores[h]))

    # Exam readiness per subject (weighted avg of effective mastery)
    readiness = {}
    for subj_key, subj in SUBJECTS.items():
        topics   = list(subj["topics"].keys())
        mastered = [mastery_map.get(f"{subj_key}::{t}", {}).get("effective_mastery", 0.0) for t in topics]
        score    = round(sum(mastered) / max(len(mastered), 1) * 100, 1)
        readiness[subj_key] = {
            "score":  score,
            "label":  subj["label"],
            "color":  subj["color"],
            "status": "exam ready" if score>=75 else "almost" if score>=50 else "needs work" if score>=25 else "just started",
        }

    return {
        "student_id":       student_id,
        "total_sessions":   len(sessions),
        "velocity":         velocity,
        "weak_subtopics":   weak,
        "time_distribution":time_dist,
        "readiness":        readiness,
        "best_study_hour":  best_hour,
        "hour_scores":      {str(h): round(sum(v)/len(v)*100,1) for h,v in hour_scores.items()},
    }

# ── Recommendation ────────────────────────────────────────────────

@app.get("/recommend/{student_id}/{subject}")
def recommend(student_id: str, subject: str):
    student = get_student(student_id)
    if not student:
        raise HTTPException(404, "Student not found")
    if subject not in SUBJECTS:
        raise HTTPException(400, f"Unknown subject '{subject}'")

    mastery_map = get_mastery(student_id)
    due         = get_due_topics(student_id)
    due_set     = {d["topic"] for d in due}

    all_mastered = all(
        mastery_map.get(f"{subject}::{t}", {}).get("effective_mastery", 0.0) >= FINAL_MASTERY_THRESHOLD
        for t in SUBJECTS[subject]["topics"]
    )
    final_done = mastery_map.get(f"{subject}{FINAL_TOPIC_SUFFIX}", {}).get("session_count", 0) > 0

    if all_mastered and not final_done:
        return {"topic": f"{subject}{FINAL_TOPIC_SUFFIX}", "topic_name": "_final_assessment",
                "subject": subject, "subject_label": SUBJECTS[subject]["label"],
                "reason": f"All topics mastered! Take the Final Assessment to earn your badge.",
                "effective_mastery": 0.0, "days_since": 0.0, "is_final": True, "topics_to_final": 0}

    valid = get_valid_topics_for_subject(subject, mastery_map)
    if not valid:
        valid = [f"{subject}::{list(SUBJECTS[subject]['topics'].keys())[0]}"]

    def urgency(nid):
        m    = mastery_map.get(nid, {})
        eff  = m.get("effective_mastery", 0.0)
        days = m.get("days_since", 0.0)
        raw  = m.get("raw_mastery", 0.0)
        due_bonus = 0.4 if nid in due_set else 0.0
        if raw == 0.0: return 0.5 + due_bonus
        return (1.0 - eff) + (days / 14.0) * 0.3 + due_bonus

    # Prefer the trained DQN, restricted to the same subject-scoped,
    # prerequisite-checked topic list the heuristic uses (`valid`), so it
    # can never recommend something locked or from another subject. If the
    # model file isn't present or inference fails for any reason,
    # dqn_recommend_topic() returns None and we fall back to the heuristic.
    dqn_pick = None
    try:
        dqn_pick = dqn_recommend_topic(mastery_map, valid)
    except Exception as e:
        print(f"[recommend] DQN recommendation errored, using heuristic: {e}")

    if dqn_pick:
        best         = dqn_pick["topic"]
        rec_source   = "dqn"
        q_value      = dqn_pick["q_value"]
    else:
        best         = max(valid, key=urgency)
        rec_source   = "heuristic"
        q_value      = None

    tname     = best.split("::")[-1]
    m         = mastery_map.get(best, {})
    eff       = round(m.get("effective_mastery", 0.0), 2)
    days      = round(m.get("days_since", 0.0), 1)
    is_due    = best in due_set
    remaining = sum(1 for t in SUBJECTS[subject]["topics"]
                    if mastery_map.get(f"{subject}::{t}",{}).get("effective_mastery",0.0) < FINAL_MASTERY_THRESHOLD)

    if is_due:
        reason = f"⏰ SRS: {tname.replace('_',' ')} is due for review today based on your schedule."
    elif eff == 0:
        reason = f"You haven't started {tname.replace('_',' ')} yet."
    elif days > 6:
        reason = f"{tname.replace('_',' ')} hasn't been studied in {int(days)} days."
    elif eff < 0.55:
        reason = f"Mastery on {tname.replace('_',' ')} is {int(eff*100)}% — needs practice."
    else:
        reason = f"Consolidate {tname.replace('_',' ')} before advancing."

    return {"topic": best, "topic_name": tname, "subject": subject,
            "subject_label": SUBJECTS[subject]["label"], "reason": reason,
            "effective_mastery": eff, "days_since": days, "is_final": False,
            "topics_to_final": remaining, "is_srs_due": is_due,
            "recommendation_source": rec_source, "q_value": q_value}

# ── Quiz ──────────────────────────────────────────────────────────

@app.post("/quiz/start")
def start_quiz(body: StartQuizRequest):
    student = get_student(body.student_id)
    if not student:
        raise HTTPException(404, "Student not found")

    is_final    = body.is_final or FINAL_TOPIC_SUFFIX in body.topic
    subject_key = body.subject
    mastery_map = get_mastery(body.student_id)

    if subject_key not in SUBJECTS:
        raise HTTPException(400, f"Unknown subject '{subject_key}'")

    if is_final:
        all_topics  = list(SUBJECTS[subject_key]["topics"].keys())
        avg_mastery = sum(mastery_map.get(f"{subject_key}::{t}",{}).get("effective_mastery",0.0) for t in all_topics) / max(len(all_topics),1)
        topic_id    = f"{subject_key}{FINAL_TOPIC_SUFFIX}"
        n_q         = 20
    else:
        if "::" not in body.topic:
            raise HTTPException(400, f"Topic must be 'subject::topic_name'")
        topic_id    = body.topic
        avg_mastery = mastery_map.get(topic_id, {}).get("effective_mastery", 0.3)
        n_q         = 10
        sk, tn = body.topic.split("::", 1)
        if tn not in SUBJECTS.get(sk, {}).get("topics", {}):
            raise HTTPException(400, f"Topic '{tn}' not in '{sk}'")

    try:
        questions = generate_questions(
            topic_str = body.topic if not is_final else f"{subject_key}::all",
            mastery   = avg_mastery,
            n         = n_q,
            is_final  = is_final,
        )
    except Exception as e:
        raise HTTPException(500, f"Generation failed: {str(e)}")

    session = QuizSession(body.student_id, topic_id, questions)
    active_sessions[session.id] = session

    return {
        "session_id": session.id, "topic": topic_id,
        "subject": subject_key, "is_final": is_final,
        "questions": [
            {"index":i,"text":q["text"],"opts":q["opts"],
             "hard":q.get("hard",False),"subtopic":q.get("subtopic",""),"ans":q["ans"]}
            for i,q in enumerate(questions)
        ]
    }

@app.post("/quiz/answer")
def submit_answer(body: AnswerRequest):
    session = active_sessions.get(body.session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    try:
        session.submit_answer(body.chosen, body.time_s)
    except ValueError as e:
        raise HTTPException(400, str(e))
    q          = session.questions[body.q_index]
    is_correct = (body.chosen == q["ans"])
    if session.is_complete:
        try:
            results = finish_session(session)
        except Exception as e:
            raise HTTPException(500, str(e))
        del active_sessions[body.session_id]
        return {"correct":is_correct,"correct_answer":q["opts"][q["ans"]],"done":True,"results":results}
    return {"correct":is_correct,"correct_answer":q["opts"][q["ans"]],"done":False}

@app.get("/health")
def health():
    return {"status":"ok","subjects":list(SUBJECTS.keys()),"active_sessions":len(active_sessions),
            "dqn_available": is_dqn_available()}