"""
models.py
---------
Pydantic request and response schemas for the FastAPI backend.
FastAPI uses these to:
  1. Validate incoming request data automatically
  2. Serialise outgoing response data to JSON
  3. Auto-generate the /docs interactive API page
"""

from pydantic import BaseModel
from typing import Optional, List


# ── Requests (shapes of data the frontend sends) ──────────────────

class StartQuizRequest(BaseModel):
    student_id: str    # e.g. "test01"
    topic:      str    # e.g. "dp_basics"


class AnswerRequest(BaseModel):
    session_id: str    # from StartQuizResponse.session_id
    q_index:    int    # which question index (0-9)
    chosen:     int    # option the student picked (0-3), -1 = timeout
    time_s:     float  # seconds taken to answer (measured by frontend)


# ── Responses (shapes of data the API sends back) ─────────────────

class RecommendResponse(BaseModel):
    topic:             str    # recommended topic name
    reason:            str    # plain English explanation
    effective_mastery: float  # current decayed mastery (0.0-1.0)
    days_since:        float  # days since last studied


class QuestionOut(BaseModel):
    index:    int        # question number (0-indexed)
    text:     str        # question text
    opts:     List[str]  # 4 answer options
    hard:     bool       # True = application level, False = conceptual
    subtopic: str        # 1-2 word sub-topic tag


class StartQuizResponse(BaseModel):
    session_id: str                # used in every subsequent /quiz/answer call
    topic:      str                # topic being quizzed
    questions:  List[QuestionOut]  # all 10 questions sent at once


class AnswerResponse(BaseModel):
    correct:        bool           # was the answer correct?
    correct_answer: str            # text of the correct option (always shown)
    done:           bool           # True when all questions answered
    results:        Optional[dict] = None  # only present when done=True


class TopicMastery(BaseModel):
    topic:             str
    raw_mastery:       float   # base mastery score (without decay)
    effective_mastery: float   # mastery after forgetting curve applied
    days_since:        float   # days since last studied
    session_count:     int     # total quiz sessions for this topic


class DashboardResponse(BaseModel):
    student_id:      str
    name:            str
    topics:          List[TopicMastery]  # one entry per curriculum topic
    recent_sessions: List[dict]          # last 10 quiz sessions