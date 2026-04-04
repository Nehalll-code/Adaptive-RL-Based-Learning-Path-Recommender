# RL Learning Path Recommender

An AI-powered adaptive learning system that uses Deep Q-Networks to
decide what topic a student should study next, based on their current
mastery, forgetting curve decay, and a prerequisite knowledge graph.

## Architecture

```
data/          -> knowledge graph, DB schema, mastery formula
rl/            -> DQN agent, training loop, inference
quiz/          -> Claude API question generation, session handling
api/           -> FastAPI backend (4 endpoints)
frontend/      -> React UI (3 screens)
```

## Quick start

1. pip install -r api/requirements.txt
2. cp .env.example .env  (fill in ANTHROPIC_API_KEY)
3. sqlite3 rl_tutor.db < data/schema.sql
4. python rl/train.py            -> saves rl/dqn_model.pt
5. uvicorn api.main:app --reload
6. cd frontend && npm install && npm run dev

## Build order
Week 1 -> data/
Week 2 -> rl/
Week 3 -> quiz/
Week 4 -> api/
Week 5 -> frontend/
