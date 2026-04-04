-- RL Tutor Database Schema
--permanenet memory of system, stores real student data and quiz sessions. 
--The RL agent queries this to understand the student's current mastery and history, and to learn from past sessions.

CREATE TABLE IF NOT EXISTS students (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

--RL agent reads this , for every (student, topic) pair = primary key here is composite key, 
--it gets a raw_mastery score (0.0 to 1.0) that decays over time, the last time the student studied that topic, and how many quiz sessions they've done on it.
CREATE TABLE IF NOT EXISTS topic_mastery (
    student_id      TEXT NOT NULL,
    topic           TEXT NOT NULL,
    raw_mastery     REAL DEFAULT 0.0,
    last_studied_at DATETIME,
    session_count   INTEGER DEFAULT 0,
    PRIMARY KEY (student_id, topic),
    FOREIGN KEY (student_id) REFERENCES students(id)
);

--raw audit log 
CREATE TABLE IF NOT EXISTS quiz_sessions (
    id              TEXT PRIMARY KEY,
    student_id      TEXT NOT NULL,
    topic           TEXT NOT NULL,
    score_pct       REAL NOT NULL,
    avg_time_s      REAL NOT NULL,
    hard_correct    INTEGER NOT NULL,
    hard_total      INTEGER NOT NULL,
    mastery_before  REAL NOT NULL,
    mastery_after   REAL NOT NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id)
);

CREATE TABLE IF NOT EXISTS questions (
    id          TEXT PRIMARY KEY,
    topic       TEXT NOT NULL,
    difficulty  TEXT NOT NULL,
    text        TEXT NOT NULL,
    opts        TEXT NOT NULL,
    ans         INTEGER NOT NULL,
    subtopic    TEXT,
    hard        BOOLEAN DEFAULT FALSE,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);
