"""
inference.py
------------
Loads trained weights and returns a recommendation for a given student.
Called by the API. Never runs training — inference only.

State vector construction here MUST match rl/train.py's state_to_tensor()
exactly (same feature order, same normalisation, same TOPICS ordering) —
both files derive TOPICS/TOPIC_INDEX from data.knowledge_graph, so as long
as that module isn't reordered, action indices stay aligned with whatever
dqn_model.pt was trained against.
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import torch
import numpy as np
from data.knowledge_graph import TOPICS, TOPIC_INDEX, SUBJECTS, get_valid_topics_for_subject
from data.db import get_mastery
from rl.dqn_agent import DQNAgent, ACTION_DIM

N_TOPICS  = len(TOPICS)
STATE_DIM = N_TOPICS * 2 + 2

_agent_cache: dict = {}  # model_path -> loaded DQNAgent; only *successful* loads are cached


def load_agent(model_path="rl/dqn_model.pt"):
    """
    Load (and cache, per path) the trained DQN. Returns None — never raises
    — if the weights file doesn't exist yet or fails to load, so callers
    can fall back to a non-DQN recommendation instead of crashing the
    request.
    """
    if model_path in _agent_cache:
        return _agent_cache[model_path]
    if not os.path.exists(model_path):
        return None
    try:
        agent = DQNAgent()
        agent.load(model_path)
        agent.online.eval()
        _agent_cache[model_path] = agent
        print(f"[rl.inference] DQN agent loaded from {model_path}")
        return agent
    except Exception as e:
        print(f"[rl.inference] Failed to load DQN agent from {model_path}: {e}")
        return None


def is_dqn_available(model_path="rl/dqn_model.pt") -> bool:
    """Cheap check for callers (e.g. /health) — does not force a load."""
    return model_path in _agent_cache or os.path.exists(model_path)


def build_state_tensor(mastery_data: dict) -> torch.Tensor:
    """
    mastery_data = output of db.get_mastery(student_id) — ALL topics, not
    just one subject's, because the DQN was trained on the full 51-topic
    state vector (STATE_DIM = N_TOPICS*2 + 2).

    Feature layout (must mirror rl/train.py:state_to_tensor exactly):
      for each topic in TOPICS order:
        - effective_mastery (already decayed, 0..1)
        - days_since / 14, capped at 1.0
      then:
        - mean effective_mastery across all topics
        - total session_count / 50, capped at 1.0
    """
    feats = []
    for t in TOPICS:
        m = mastery_data.get(t, {})
        feats.append(m.get("effective_mastery", 0.0))
        feats.append(min(m.get("days_since", 0.0) / 14.0, 1.0))
    avg = np.mean([mastery_data.get(t, {}).get("effective_mastery", 0.0) for t in TOPICS])
    total_sessions = sum(mastery_data.get(t, {}).get("session_count", 0) for t in TOPICS)
    feats.append(float(avg))
    feats.append(min(total_sessions / 50.0, 1.0))
    return torch.tensor(feats, dtype=torch.float32)


def recommend_topic(mastery_map: dict, valid_topic_ids: list, model_path="rl/dqn_model.pt"):
    """
    Ask the trained DQN to pick the best topic among valid_topic_ids.

    mastery_map:      full dict from data.db.get_mastery(student_id) — all topics.
    valid_topic_ids:  topic ids the caller already restricted to a subject AND
                       prereq/already-started rules (e.g. via
                       get_valid_topics_for_subject). The DQN's action space
                       covers all 51 topics, so this masking is what keeps
                       the recommendation both subject-scoped and
                       prerequisite-valid — it never picks outside this list.

    Returns {"topic": str, "q_value": float} on success, or None if the DQN
    is unavailable / has no valid action to score / fails for any reason —
    callers should treat None as "fall back to the heuristic".
    """
    if not valid_topic_ids:
        return None

    agent = load_agent(model_path)
    if agent is None:
        return None

    valid_idx = [TOPIC_INDEX[t] for t in valid_topic_ids if t in TOPIC_INDEX]
    if not valid_idx:
        return None

    try:
        s_tensor = build_state_tensor(mastery_map)
        with torch.no_grad():
            q_vals = agent.online(s_tensor.unsqueeze(0)).squeeze(0)

        mask = torch.full((ACTION_DIM,), float("-inf"))
        mask[valid_idx] = 0.0
        best_idx = int((q_vals + mask).argmax().item())

        return {"topic": TOPICS[best_idx], "q_value": round(q_vals[best_idx].item(), 4)}
    except Exception as e:
        print(f"[rl.inference] DQN inference failed, falling back to heuristic: {e}")
        return None


def _all_valid_topics(mastery_map: dict) -> list:
    """Union of valid (subject-scoped) topics across every subject."""
    valid = []
    for subj in SUBJECTS:
        valid.extend(get_valid_topics_for_subject(subj, mastery_map))
    return valid


def _build_reason(topic, eff, days, mastery) -> str:
    if eff < 0.4:
        return f"Your mastery of {topic} is low ({round(eff*100)}%). Build this foundation before moving on."
    if days > 6:
        return f"You haven't studied {topic} in {round(days)} days. Revision now will prevent forgetting."
    if eff < 0.65:
        return f"Your {topic} mastery ({round(eff*100)}%) needs to reach 65% to unlock the next topic."
    return f"You're making good progress on {topic}. Consolidate before advancing."


def get_recommendation(student_id: str, model_path="rl/dqn_model.pt"):
    """
    Standalone/debug helper: best topic across ALL subjects for a real
    student (not subject-scoped). Useful for testing the DQN in isolation
    from the API. Returns None if the DQN is unavailable.
    """
    mastery = get_mastery(student_id)
    valid   = _all_valid_topics(mastery)
    pick    = recommend_topic(mastery, valid, model_path)
    if pick is None:
        return None

    topic_m = mastery.get(pick["topic"], {})
    eff     = topic_m.get("effective_mastery", 0.0)
    days    = topic_m.get("days_since", 0.0)

    return {
        "topic":              pick["topic"],
        "q_value":            pick["q_value"],
        "effective_mastery":  round(eff, 2),
        "days_since":         round(days, 1),
        "reason":             _build_reason(pick["topic"], eff, days, mastery),
    }
