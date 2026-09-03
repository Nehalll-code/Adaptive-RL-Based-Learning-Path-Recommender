"""
test_rl_integration.py
-----------------------
Focused regression tests for the DQN <-> API integration fixed in this
change. Does not require GROQ_API_KEY to do anything real (quiz generation
is never exercised) and does not require a pre-trained rl/dqn_model.pt —
tests that need a loaded model build a small untrained-but-structurally-
valid one on the fly, so this suite is reproducible on a fresh clone.
"""
import os
import random

import pytest
import torch

os.environ.setdefault("GROQ_API_KEY", "test-dummy-key")  # quiz_generator needs this at import time

from data.knowledge_graph import TOPICS, TOPIC_INDEX, SUBJECTS, get_valid_topics_for_subject
from rl.dqn_agent import DQNAgent, ACTION_DIM, STATE_DIM as AGENT_STATE_DIM
from rl.environment import StudentEnvironment
from rl.train import state_to_tensor
import rl.inference as inf


# ── fixtures ──────────────────────────────────────────────────────────

@pytest.fixture
def dummy_model_path(tmp_path):
    """A randomly-initialised (untrained) but structurally-correct DQN
    checkpoint — enough to exercise load/inference/masking plumbing
    without requiring a real multi-minute training run."""
    path = tmp_path / "dummy_dqn.pt"
    agent = DQNAgent()
    agent.save(str(path))
    return str(path)


def empty_mastery_map():
    return {t: {"raw_mastery": 0.0, "effective_mastery": 0.0,
                "days_since": 0.0, "session_count": 0} for t in TOPICS}


def random_mastery_map(rng):
    return {t: {
        "raw_mastery":       round(rng.uniform(0, 1), 3),
        "effective_mastery": round(rng.uniform(0, 1), 3),
        "days_since":        round(rng.uniform(0, 20), 1),
        "session_count":     rng.randint(0, 10),
    } for t in TOPICS}


# ── dimensionality / ordering parity with training ──────────────────

def test_topic_count_and_action_dim_agree():
    assert len(TOPICS) == ACTION_DIM
    assert len(TOPIC_INDEX) == len(TOPICS)
    assert all(TOPICS[i] == t for t, i in TOPIC_INDEX.items())


def test_state_dim_matches_agent():
    assert inf.STATE_DIM == AGENT_STATE_DIM
    assert inf.STATE_DIM == len(TOPICS) * 2 + 2


def test_inference_state_vector_matches_training_feature_layout():
    """
    Build the *same* underlying student state two ways — once through the
    training environment's state_to_tensor(), once through inference's
    build_state_tensor() fed an equivalent mastery dict — and confirm the
    resulting vectors are feature-for-feature identical.
    """
    env = StudentEnvironment()
    state = env.reset()
    # advance a few random steps so mastery/days_since aren't all zero
    for _ in range(5):
        valid = state.valid_actions()
        state, _, done = env.step(random.choice(valid))
        if done:
            break

    train_vec = state_to_tensor(state)

    mastery_map = {}
    for t in TOPICS:
        mastery_map[t] = {
            "effective_mastery": state.effective_mastery(t),
            "days_since":        state.days_since[t],
            "session_count":     0,  # session_count feature is derived globally below
        }
    # inference sums per-topic session_count for the global "total sessions"
    # feature; training tracks a single scalar. Make them equivalent for
    # this comparison by distributing the scalar onto one topic.
    mastery_map[TOPICS[0]]["session_count"] = state.session_count

    infer_vec = inf.build_state_tensor(mastery_map)

    assert train_vec.shape == infer_vec.shape == (inf.STATE_DIM,)
    assert torch.allclose(train_vec, infer_vec, atol=1e-6)


# ── graceful handling of a missing/unavailable model ─────────────────

def test_missing_model_file_is_handled_gracefully(tmp_path):
    missing_path = str(tmp_path / "does_not_exist.pt")
    assert inf.is_dqn_available(missing_path) is False
    assert inf.load_agent(missing_path) is None
    pick = inf.recommend_topic(empty_mastery_map(), ["dsa::arrays"], model_path=missing_path)
    assert pick is None  # caller must fall back to the heuristic


def test_recommend_topic_returns_none_when_no_valid_topics(dummy_model_path):
    pick = inf.recommend_topic(empty_mastery_map(), [], model_path=dummy_model_path)
    assert pick is None


# ── masking correctness (the core integration requirement) ───────────

def test_recommend_topic_never_leaves_the_valid_set(dummy_model_path):
    rng = random.Random(1234)
    for _ in range(40):
        mastery_map = random_mastery_map(rng)
        subject = rng.choice(list(SUBJECTS.keys()))
        valid = get_valid_topics_for_subject(subject, mastery_map)
        if not valid:
            continue
        pick = inf.recommend_topic(mastery_map, valid, model_path=dummy_model_path)
        assert pick is not None
        assert pick["topic"] in valid
        assert pick["topic"].startswith(subject + "::")


def test_recommend_topic_picks_from_a_restricted_two_topic_set(dummy_model_path):
    """Sanity check the argmax+mask logic against a tiny, known valid set."""
    mastery_map = empty_mastery_map()
    valid = ["dsa::arrays", "dsa::strings"]
    pick = inf.recommend_topic(mastery_map, valid, model_path=dummy_model_path)
    assert pick["topic"] in valid


# ── API integration (uses FastAPI TestClient, no network calls) ──────

def test_recommend_endpoint_falls_back_without_model(tmp_path, monkeypatch):
    """With no dqn_model.pt reachable, /recommend must still return 200
    with a valid, subject-scoped topic via the heuristic."""
    import data.db as db
    db_path = str(tmp_path / "test_fallback.db")
    monkeypatch.setattr(db, "DATABASE", db_path)

    conn = db.get_conn()
    with open(os.path.join(os.path.dirname(__file__), "..", "data", "schema.sql")) as f:
        conn.executescript(f.read())
    conn.execute("INSERT INTO students (id, name) VALUES ('t_fallback','T')")
    conn.commit()

    # point inference at a path that can't exist so this test can't
    # accidentally pick up a real dqn_model.pt from the working tree
    monkeypatch.setattr(inf, "_agent_cache", {})

    from fastapi.testclient import TestClient
    import api.main as m
    client = TestClient(m.app)

    monkeypatch.setattr(m, "dqn_recommend_topic",
                         lambda mastery_map, valid, model_path="rl/does_not_exist_for_test.pt": None)

    r = client.get("/recommend/t_fallback/dsa")
    assert r.status_code == 200
    body = r.json()
    assert body["recommendation_source"] == "heuristic"
    assert body["q_value"] is None
    assert body["topic"].startswith("dsa::")


def test_recommend_endpoint_uses_dqn_when_available(tmp_path, monkeypatch, dummy_model_path):
    """With a (dummy but valid) model reachable, /recommend must report
    recommendation_source == 'dqn' and return a topic within the subject."""
    import data.db as db
    db_path = str(tmp_path / "test_dqn.db")
    monkeypatch.setattr(db, "DATABASE", db_path)

    conn = db.get_conn()
    with open(os.path.join(os.path.dirname(__file__), "..", "data", "schema.sql")) as f:
        conn.executescript(f.read())
    conn.execute("INSERT INTO students (id, name) VALUES ('t_dqn','T')")
    conn.commit()

    from fastapi.testclient import TestClient
    import api.main as m

    def fake_dqn_recommend(mastery_map, valid, model_path="rl/dqn_model.pt"):
        return inf.recommend_topic(mastery_map, valid, model_path=dummy_model_path)

    monkeypatch.setattr(m, "dqn_recommend_topic", fake_dqn_recommend)

    client = TestClient(m.app)
    r = client.get("/recommend/t_dqn/oops")
    assert r.status_code == 200
    body = r.json()
    assert body["recommendation_source"] == "dqn"
    assert body["q_value"] is not None
    assert body["topic"].startswith("oops::")
