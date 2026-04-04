<div align="center">

<img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
<img src="https://img.shields.io/badge/PyTorch-DQN-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" />
<img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
<img src="https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
<img src="https://img.shields.io/badge/Groq-Llama%203-F55036?style=for-the-badge&logo=meta&logoColor=white" />
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />

# ⬡ Sequential Learning Path Recommender

**An AI-powered adaptive learning system that uses Deep Q-Networks to decide what you should study next — and Groq/Llama 3 to quiz you on it.**

[Features](#-features) · [Architecture](#-architecture) · [Setup](#-setup) · [How It Works](#-how-it-works) · [Screenshots](#-screenshots) · [Tech Stack](#-tech-stack)

</div>

---

## 🧠 What makes this different

Most learning apps serve a fixed syllabus. This system **learns from you** — it trains a reinforcement learning agent that observes your mastery state (what you know, how fast you're forgetting it, how long since you last studied) and recommends the highest-value next topic.

It's not a recommender that uses collaborative filtering ("other students also studied..."). It's a **DQN agent** making sequential decisions over a directed prerequisite graph, with Ebbinghaus forgetting curve decay baked into the state vector.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🤖 **DQN Recommendation** | Deep Q-Network trained on simulated student environments recommends the optimal next topic |
| 📉 **Forgetting Curve Decay** | Ebbinghaus M₀·e^(−λt) applied at query time — effective mastery degrades with time |
| 🗺 **Knowledge Graph** | Directed prerequisite graph (NetworkX) — topics unlock only when prerequisites are met |
| 🎯 **AI Quiz Generation** | Groq API (Llama 3.3-70b) generates 10 unique MCQs per topic per session |
| 📅 **Spaced Repetition (SRS)** | SM-2 algorithm (same as Anki) schedules next review date after every session |
| 🏆 **Final Assessments** | 20-question cross-topic exams unlock when all topics in a subject reach 65% mastery |
| 🔥 **Streak System** | GitHub-style contribution grid tracking daily study activity |
| 🎖 **Badge System** | 15 badges across 5 rarity tiers (Common → Legendary) |
| 📊 **Analytics Dashboard** | Learning velocity, weak spots heatmap, best study hour, exam readiness |
| 🗺 **Interactive Concept Map** | Full-screen SVG concept map with drag/zoom, mastery-colored nodes, click-to-quiz |
| 🌓 **Dark / Light Mode** | Persisted theme preference |
| 👤 **Custom App Name** | Name your learning platform anything you want |

---

## 🏛 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         React Frontend                          │
│   Login → Dashboard → Recommendation → Quiz → Analytics        │
│          Concept Map (d3-force SVG) · Badge Shelf               │
└──────────────────────┬──────────────────────────────────────────┘
                       │ HTTP (FastAPI REST)
┌──────────────────────▼──────────────────────────────────────────┐
│                      FastAPI Backend                            │
│  /dashboard  /recommend  /quiz/start  /quiz/answer  /analytics  │
└──────┬──────────────────────────────────────┬───────────────────┘
       │                                      │
┌──────▼───────────┐                 ┌────────▼──────────────────┐
│   RL Core        │                 │   Quiz Engine             │
│  ┌────────────┐  │                 │  ┌──────────────────────┐  │
│  │  DQN Agent │  │                 │  │ Groq API (Llama 3)   │  │
│  │  (PyTorch) │  │                 │  │ 10 MCQs per session  │  │
│  └────────────┘  │                 │  └──────────────────────┘  │
│  ┌────────────┐  │                 │  ┌──────────────────────┐  │
│  │  NetworkX  │  │                 │  │   QuizSession        │  │
│  │  Prereq    │  │                 │  │   (in-memory)        │  │
│  │  Graph     │  │                 │  └──────────────────────┘  │
│  └────────────┘  │                 │  ┌──────────────────────┐  │
└──────┬───────────┘                 │  │   SRS Scheduler      │  │
       │                             │  │   (SM-2 algorithm)   │  │
┌──────▼───────────────────────────────▼──────────────────────────┐
│                        Data Layer                               │
│   SQLite DB  ·  Mastery Formula  ·  Ebbinghaus Decay           │
│   Badges  ·  SRS Schedule  ·  Session History                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📚 Subjects & Topics

The curriculum covers 6 CS subjects with 51 topics total:

| Subject | Topics | Color |
|---------|--------|-------|
| ⚡ **DSA** | Arrays, Strings, Linked List, Searching, Sorting, Divide & Conquer, Stack, Queue, Recursion, Tree, Graph, Greedy, Dynamic Programming, Backtracking | Purple |
| 🔷 **OOPs** | Abstraction, Encapsulation, Inheritance, Polymorphism, Association, Composition, Aggregation | Cyan |
| 🌐 **Networking** | Intro to Networks, Data Comm Terminology, Transmission Media, Network Devices, Topologies, Protocols, Internetworking, Security | Green |
| 🗄️ **DBMS** | DDL, DML, DCL, TCL, Normalization, ER Model, Joins, Indexing, Transactions | Amber |
| 💻 **OS** | Process Management, Memory Management, File Management, Device Management, Command Interpreter, Network Management, Security, Secondary Storage | Pink |
| 💾 **Storage** | Disk Partitioning, File Systems, RAID, Virtual Memory, Disk Scheduling | Orange |

---

## ⚙️ How It Works

### 1. The RL Agent

The DQN observes a **20-dimensional state vector** per student:
- 2 features per topic: `effective_mastery` + `days_since_studied` (normalised to 0–1)
- 1 feature: overall average mastery
- 1 feature: normalised total session count

It outputs a Q-value for each valid action (topic). The action with the highest Q-value (that doesn't violate prereqs) gets recommended.

### 2. The Forgetting Curve

Mastery isn't static. Stored as `raw_mastery` + `last_studied_at` timestamp. At query time:

```
effective_mastery = raw_mastery × e^(−λ × days_since)
```

where λ = 0.1. After 7 days without revision, a 0.60 raw mastery becomes ~0.30 effective. The agent sees this decayed value and learns to recommend revision before it drops too low.

### 3. The Mastery Formula

After each quiz, mastery updates via weighted formula:

```
signal      = 0.50×score + 0.25×hard_accuracy + 0.15×independence + 0.10×speed
new_mastery = old_mastery × 0.4 + signal × 0.6
```

### 4. SRS Scheduling (SM-2)

Post-quiz, SM-2 computes the next review date:

```
new_interval = old_interval × ease_factor
ease_factor  = max(1.3, ef + 0.1 − (5−quality) × (0.08 + (5−quality) × 0.02))
```

Quality (0–5) is mapped from quiz score + time. Good performance → longer intervals. Failure → reset to 1 day.

---

## 🚀 Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- [Groq API key](https://console.groq.com) (free, no card required)

### 1. Clone and set up Python environment

```bash
git clone https://github.com/yourusername/sequential-learning-path-recommender.git
cd sequential-learning-path-recommender

python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure environment

```bash
# Create .env file in project root
echo "GROQ_API_KEY=gsk_your_key_here" > .env
```

### 3. Set up database and train the DQN

```bash
# Create database tables
sqlite3 rl_tutor.db < data/schema.sql

# Create a test student
python -c "
from data.db import get_conn
conn = get_conn()
conn.execute(\"INSERT OR IGNORE INTO students (id, name) VALUES ('test01', 'Arjun')\")
conn.commit()
print('Student created: test01')
"

# Train the DQN agent (~30 seconds)
python rl/train.py
# Expected output: avg reward rising from ~3 to ~7 over 500 episodes, epsilon → 0.05
```

### 4. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 5. Run the project

Open **two terminals**:

```bash
# Terminal 1 — Python API
uvicorn api.main:app --reload --port 8000

# Terminal 2 — React frontend  
cd frontend && npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 📁 Project Structure

```
SequentialLearningPathRecommneder/
├── data/
│   ├── knowledge_graph.py   # 6 subjects, 51 topics, prereq edges
│   ├── schema.sql           # 4 DB tables
│   ├── mastery.py           # weighted mastery formula + Ebbinghaus decay
│   ├── db.py                # all SQLite CRUD operations
│   ├── srs.py               # SM-2 spaced repetition scheduler
│   └── badges.py            # 15 badges across 5 rarity tiers
├── rl/
│   ├── environment.py       # simulated student environment
│   ├── dqn_agent.py         # DQN + ReplayBuffer + DQNAgent
│   ├── train.py             # offline training loop (500 episodes)
│   ├── inference.py         # live recommendation (loads dqn_model.pt)
│   └── dqn_model.pt         # trained weights (generated by train.py)
├── quiz/
│   ├── quiz_generator.py    # Groq API → structured MCQ JSON
│   ├── quiz_session.py      # in-memory session state tracking
│   └── mastery_updater.py   # closes the loop: quiz → mastery → SRS → badges
├── api/
│   ├── main.py              # FastAPI — 6 endpoints
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── theme.css        # CSS variables, dark + colorful light mode
│       └── pages/
│           ├── Login.jsx        # split layout with animated particles
│           ├── Dashboard.jsx    # full-width, subject sections, streak grid
│           ├── Recommendation.jsx # mission card + forgetting curve viz
│           ├── Quiz.jsx         # 60s timer, XP, streak, confetti, badges
│           ├── Analytics.jsx    # 4-tab analytics dashboard
│           └── ConceptMap.jsx   # full-screen interactive SVG knowledge map
├── .env                     # GROQ_API_KEY (never committed)
├── .gitignore
└── README.md
```

---

## 🖼 Screenshots to include in README

> Take these screenshots and add them here as `docs/screenshots/` images:

1. **Login page** — split layout, gradient hero text, animated particles
2. **Dashboard — dark mode** — subject cards with circular progress rings, streak grid
3. **Dashboard — light mode** — lavender theme showing color contrast
4. **Dashboard — streak grid close-up** — GitHub-style contribution graph
5. **Subject card expanded** — topic grid with mastery bars and locked indicators
6. **Forgetting curve warning** — red banner with decay arrows
7. **Recommendation page** — mission card with urgency badge + forgetting curve bar chart
8. **Quiz active** — question card with 60s timer, XP counter, streak badge
9. **Quiz results** — confetti, mastery before→after, question breakdown, SRS schedule
10. **Badge unlock popup** — modal with earned badge details
11. **Analytics — Readiness tab** — circular progress rings per subject
12. **Analytics — Velocity tab** — line chart of mastery over time
13. **Concept Map** — full-screen dark SVG with colored nodes

---

## 🔬 Technical Highlights

### Why RL over a simple recommendation algorithm?

| Approach | Problem |
|----------|---------|
| Rule-based (always study weakest topic) | Ignores prerequisite dependencies, doesn't learn from outcomes |
| Collaborative filtering | Requires many users, no temporal decay, cold start problem |
| **Deep Q-Network** | Learns optimal sequential policy, handles prerequisites via Q-masking, adapts to forgetting curve signals in state |

### What the DQN actually learns

The reward function penalises:
- Recommending a topic the student already mastered (wasted session)
- Recommending a topic whose prerequisites aren't met
- Letting effective mastery decay without scheduling revision

It learns to balance exploration (trying new topics) vs exploitation (revising decaying ones).

---

## 🏅 Badge System

| Badge | Condition | Rarity |
|-------|-----------|--------|
| ⚔️ First Blood | Complete first quiz | Common |
| 🔥 On a Roll | 3-day streak | Common |
| 📅 Consistent | 10 total sessions | Uncommon |
| 💎 Perfectionist | 100% on any quiz | Rare |
| ⚡ Speed Demon | <8s avg per question | Rare |
| 🌟 Streak Master | 7-day streak | Epic |
| 💪 Comeback Kid | Improve after decaying below 30% | Epic |
| ⚙️ Grinder | 50 total sessions | Epic |
| 👑 Unstoppable | 30-day streak | Legendary |
| 🧙 DSA Wizard | Pass DSA final assessment | Legendary |
| 🔷 OOP Master | Pass OOPs final assessment | Legendary |
| 🌐 Network Ninja | Pass Networking final assessment | Legendary |
| 🗄️ DB Architect | Pass DBMS final assessment | Legendary |
| 💻 OS Expert | Pass OS final assessment | Legendary |
| 🏆 All-Rounder | 50% mastery in all 6 subjects | Legendary |

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

<div align="center">

Built with PyTorch · FastAPI · React · Groq · NetworkX · SQLite

**If this helped you, consider giving it a ⭐**

</div>
