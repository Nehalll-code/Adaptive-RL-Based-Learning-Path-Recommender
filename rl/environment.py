"""
environment.py
--------------
Simulates a student learning session for training the DQN.
No real students needed — the env generates synthetic quiz outcomes.
"""
import random
import numpy as np
from dataclasses import dataclass, field
from typing import Dict, Tuple
import math
import sys
sys.path.append("..")
from data.knowledge_graph import GRAPH, TOPICS

PREREQ_THRESHOLD = 0.60

@dataclass
class StudentState:
    mastery: Dict[str, float] = field(default_factory=dict)
    days_since: Dict[str, float] = field(default_factory=dict)
    session_count: int = 0

    def __post_init__(self):
        for t in TOPICS:
            self.mastery.setdefault(t, 0.0)
            self.days_since.setdefault(t, 0.0)

    def effective_mastery(self, topic: str) -> float:
        return self.mastery[topic] * math.exp(-0.05 * self.days_since[topic])

    def valid_actions(self):
        valid = []
        for i, topic in enumerate(TOPICS):
            prereqs = list(GRAPH.predecessors(topic))
            prereqs_met = all(self.effective_mastery(p) >= PREREQ_THRESHOLD for p in prereqs)
            already_started = self.mastery[topic] > 0.0
            if prereqs_met or already_started:
                valid.append(i)
        return valid if valid else list(range(len(TOPICS)))


class StudentEnvironment:
    def __init__(self):
        self.state = StudentState()
        self.step_count = 0

    def reset(self) -> StudentState:
        self.state = StudentState()
        self.state.mastery["arrays"] = random.uniform(0.3, 0.7)
        self.state.days_since["arrays"] = random.uniform(0, 5)
        self.step_count = 0
        return self.state

    def step(self, action: int) -> Tuple[StudentState, float, bool]:
        topic = TOPICS[action]
        self.step_count += 1

        prereqs = list(GRAPH.predecessors(topic))
        prereq_score = (
            np.mean([self.state.effective_mastery(p) for p in prereqs])
            if prereqs else 1.0
        )
        current = self.state.effective_mastery(topic)
        difficulty = GRAPH.nodes[topic]["difficulty"] / 5.0
        base_gain = prereq_score * (1.0 - current) * (1.0 - difficulty * 0.3)
        actual_gain = max(0.0, min(0.3, base_gain * 0.4 + random.gauss(0, 0.05)))

        self.state.mastery[topic] = min(1.0, self.state.mastery[topic] + actual_gain)
        self.state.days_since[topic] = 0.0
        for t in TOPICS:
            if t != topic:
                self.state.days_since[t] += 1.0
        self.state.session_count += 1

        reward = self._reward(topic, actual_gain, prereq_score)
        done = self.step_count >= 30
        return self.state, reward, done

    def _reward(self, topic, gain, prereq_score) -> float:
        gain_r   = gain * 2.0
        prereq_r = prereq_score * 0.3
        waste_p  = max(0.0, self.state.effective_mastery(topic) - 0.75) * 0.5
        unlock_b = 0.0
        for succ in GRAPH.successors(topic):
            preds = list(GRAPH.predecessors(succ))
            if all(self.state.effective_mastery(p) >= PREREQ_THRESHOLD for p in preds):
                if self.state.mastery[succ] == 0.0:
                    unlock_b += 0.2
        total = 0.50*gain_r + 0.25*prereq_r - 0.15*waste_p + 0.10*unlock_b
        return float(np.clip(total, -1.0, 1.0))
