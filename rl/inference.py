"""
inference.py
------------
Loads trained weights and returns a recommendation for a given student.
Called by the API. Never runs training — inference only.
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import torch
import math
import numpy as np
from data.knowledge_graph import TOPICS, get_valid_topics
from data.db import get_mastery
from rl.dqn_agent import DQNAgent, ACTION_DIM

N_TOPICS  = len(TOPICS)
STATE_DIM = N_TOPICS * 2 + 2

_agent = None

def load_agent(model_path="rl/dqn_model.pt") -> DQNAgent:
    global _agent
    if _agent is None:
        _agent = DQNAgent()
        _agent.load(model_path)
        _agent.online.eval()
        print(f"Agent loaded from {model_path}")
    return _agent

def build_state_tensor(mastery_data: dict) -> torch.Tensor:
    """mastery_data = output of db.get_mastery(student_id)"""
    feats = []
    for t in TOPICS:
        m = mastery_data.get(t, {})
        feats.append(m.get("effective_mastery", 0.0))
        feats.append(min(m.get("days_since", 0.0) / 14.0, 1.0))
    avg = np.mean([mastery_data.get(t, {}).get("effective_mastery", 0.0) for t in TOPICS])
    total_sessions = sum(mastery_data.get(t, {}).get("session_count", 0) for t in TOPICS)
    feats.append(avg)
    feats.append(min(total_sessions / 50.0, 1.0))
    return torch.tensor(feats, dtype=torch.float32)

def get_recommendation(student_id: str, model_path="rl/dqn_model.pt") -> dict:
    agent       = load_agent(model_path)
    mastery     = get_mastery(student_id)
    s_tensor    = build_state_tensor(mastery)
    eff_mastery = {t: mastery.get(t, {}).get("effective_mastery", 0.0) for t in TOPICS}
    valid_names = get_valid_topics(eff_mastery)
    valid_idx   = [TOPICS.index(t) for t in valid_names]

    with torch.no_grad():
        q_vals = agent.online(s_tensor.unsqueeze(0)).squeeze(0)

    mask = torch.full((ACTION_DIM,), float('-inf'))
    mask[valid_idx] = 0.0
    best_idx   = int((q_vals + mask).argmax().item())
    best_topic = TOPICS[best_idx]
    best_q     = q_vals[best_idx].item()

    topic_m    = mastery.get(best_topic, {})
    eff        = topic_m.get("effective_mastery", 0.0)
    days       = topic_m.get("days_since", 0.0)

    reason = _build_reason(best_topic, eff, days, mastery)

    return {
        "topic":              best_topic,
        "q_value":            round(best_q, 4),
        "effective_mastery":  round(eff, 2),
        "days_since":         round(days, 1),
        "reason":             reason,
    }

def _build_reason(topic, eff, days, mastery) -> str:
    if eff < 0.4:
        return f"Your mastery of {topic} is low ({round(eff*100)}%). Build this foundation before moving on."
    if days > 6:
        return f"You haven't studied {topic} in {round(days)} days. Revision now will prevent forgetting."
    if eff < 0.65:
        return f"Your {topic} mastery ({round(eff*100)}%) needs to reach 65% to unlock the next topic."
    return f"You're making good progress on {topic}. Consolidate before advancing."
