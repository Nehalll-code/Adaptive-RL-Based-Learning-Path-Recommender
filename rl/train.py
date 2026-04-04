"""
train.py
--------
Run once to train the DQN. Saves weights to dqn_model.pt.
Usage: python rl/train.py
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import numpy as np
import torch
import math
from data.knowledge_graph import TOPICS
from rl.environment import StudentEnvironment
from rl.dqn_agent import DQNAgent

N_TOPICS   = len(TOPICS)
STATE_DIM  = N_TOPICS * 2 + 2

def state_to_tensor(state) -> torch.Tensor:
    feats = []
    for t in TOPICS:
        feats.append(state.effective_mastery(t))
        feats.append(min(state.days_since[t] / 14.0, 1.0))
    feats.append(np.mean([state.effective_mastery(t) for t in TOPICS]))
    feats.append(min(state.session_count / 50.0, 1.0))
    return torch.tensor(feats, dtype=torch.float32)

def train(n_episodes=500, log_every=50, save_path="rl/dqn_model.pt"):
    env   = StudentEnvironment()
    agent = DQNAgent()
    ep_rewards = []

    print(f"Training DQN — {n_episodes} episodes")
    for ep in range(1, n_episodes + 1):
        state = env.reset()
        total_r = 0.0

        for _ in range(30):
            s_tensor = state_to_tensor(state)
            valid    = state.valid_actions()
            action   = agent.select_action(s_tensor, valid)
            next_s, reward, done = env.step(action)

            ns_tensor  = state_to_tensor(next_s)
            nv         = next_s.valid_actions()
            agent.buffer.push(s_tensor, action, reward, ns_tensor, done, nv)
            agent.train_step()

            total_r += reward
            state    = next_s
            if done: break

        ep_rewards.append(total_r)
        if ep % log_every == 0:
            avg = np.mean(ep_rewards[-log_every:])
            print(f"  Ep {ep:4d}/{n_episodes} | avg reward {avg:+.3f} | eps {agent.epsilon:.3f}")

    agent.save(save_path)
    print(f"\nSaved to {save_path}")

if __name__ == "__main__":
    train()
