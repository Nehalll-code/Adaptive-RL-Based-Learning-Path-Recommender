import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from data.db import get_conn

conn = get_conn()

# Create tables if they don't exist (runs schema again safely)
conn.executescript("""
CREATE TABLE IF NOT EXISTS students (
    id   TEXT PRIMARY KEY,
    name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS topic_mastery (
    student_id    TEXT NOT NULL,
    topic         TEXT NOT NULL,
    raw_mastery   REAL DEFAULT 0.0,
    last_studied  TEXT,
    session_count INTEGER DEFAULT 0,
    PRIMARY KEY (student_id, topic)
);
CREATE TABLE IF NOT EXISTS quiz_sessions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     TEXT NOT NULL,
    topic          TEXT NOT NULL,
    score_pct      REAL,
    mastery_before REAL,
    mastery_after  REAL,
    avg_time_s     REAL,
    created_at     TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS questions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER,
    text       TEXT,
    correct    INTEGER
);
""")

conn.commit()
print("Tables created.")

# Insert your student
student_id = "nehal_verma_0844"
name       = "Nehal"

conn.execute(
    "INSERT OR IGNORE INTO students (id, name) VALUES (?, ?)",
    (student_id, name)
)
conn.commit()

# Verify
row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
if row:
    print(f"Student ready: id={row['id']}  name={row['name']}")
else:
    print("ERROR: student not found after insert")