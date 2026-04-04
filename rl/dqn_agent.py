"""
dqn_agent.py
------------
Deep Q-Network, Replay Buffer, and DQNAgent.
See the full annotated version in the project root dqn_agent.py.
"""
import torch
import torch.nn as nn
import torch.optim as optim
import random
import numpy as np
from collections import deque, namedtuple
from typing import Optional, List
import sys
sys.path.append("..")
from data.knowledge_graph import TOPICS

N_TOPICS   = len(TOPICS)
STATE_DIM  = N_TOPICS * 2 + 2
ACTION_DIM = N_TOPICS

Experience = namedtuple("Experience", ["state","action","reward","next_state","done","valid_actions"])
#memory box of past experiences
#❌ Without ReplayBuffer (wrong way)
#Agent does:
#Step 1 → learn from it
#Step 2 → learn from it
#eg: DP basics → DP basics → DP basics therefore overfits to a particular topic like DP basics, and doesn't learn general patterns across topics.
#with replaybuffer, it stores past experiences almost 1000s and then randomly takes a sample of 64 
#therefore the model learns the balanced understanding of all the topics
#One Experience = one (state, action, reward, next_state) tuple, the fundamental unit of RL 
class ReplayBuffer:
    def __init__(self, capacity=10_000):
        self.buffer = deque(maxlen=capacity)
    def push(self, *args):
        self.buffer.append(Experience(*args))
    def sample(self, n):
        return random.sample(self.buffer, n)
    def __len__(self):
        return len(self.buffer)

class DQN(nn.Module):
    def __init__(self, state_dim, action_dim, hidden=128):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(state_dim, hidden), nn.ReLU(),
            nn.Linear(hidden, hidden),    nn.ReLU(),
            nn.Linear(hidden, action_dim)
        )
    def forward(self, x):
        return self.net(x)

class DQNAgent:
    def __init__(self, lr=1e-3, gamma=0.85, eps_start=1.0,
                 eps_end=0.05, eps_decay=0.995, batch=64, target_update=50):
        self.gamma       = gamma
        self.epsilon     = eps_start
        self.eps_end     = eps_end
        self.eps_decay   = eps_decay
        self.batch       = batch
        self.target_upd  = target_update
        self.steps       = 0
        self.online      = DQN(STATE_DIM, ACTION_DIM)
        self.target      = DQN(STATE_DIM, ACTION_DIM)
        self.target.load_state_dict(self.online.state_dict())
        self.target.eval()
        self.opt         = optim.Adam(self.online.parameters(), lr=lr)
        self.loss_fn     = nn.MSELoss()
        self.buffer      = ReplayBuffer()

    def select_action(self, state_tensor, valid_actions):
        if random.random() < self.epsilon:
            return random.choice(valid_actions)
        self.online.eval()
        with torch.no_grad():
            q = self.online(state_tensor.unsqueeze(0)).squeeze(0)
        mask = torch.full((ACTION_DIM,), float('-inf'))
        mask[valid_actions] = 0.0
        return int((q + mask).argmax().item())

    def train_step(self) -> Optional[float]:
        if len(self.buffer) < self.batch:
            return None
        self.online.train()
        batch = self.buffer.sample(self.batch)
        states   = torch.stack([e.state for e in batch])
        actions  = torch.tensor([e.action for e in batch])
        rewards  = torch.tensor([e.reward for e in batch], dtype=torch.float32)
        nexts    = torch.stack([e.next_state for e in batch])
        dones    = torch.tensor([e.done for e in batch], dtype=torch.float32)
        cur_q    = self.online(states).gather(1, actions.unsqueeze(1)).squeeze(1)
        with torch.no_grad():
            nq = self.target(nexts)
            for i, e in enumerate(batch):
                inv = [a for a in range(ACTION_DIM) if a not in e.valid_actions]
                if inv: nq[i, inv] = float('-inf')
            tgt_q = rewards + self.gamma * nq.max(1).values * (1 - dones)
        loss = self.loss_fn(cur_q, tgt_q)
        self.opt.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(self.online.parameters(), 1.0)
        self.opt.step()
        self.epsilon = max(self.eps_end, self.epsilon * self.eps_decay)
        self.steps  += 1
        if self.steps % self.target_upd == 0:
            self.target.load_state_dict(self.online.state_dict())
        return loss.item()

    def save(self, path):
        torch.save({"online": self.online.state_dict(),
                    "target": self.target.state_dict(),
                    "opt": self.opt.state_dict(),
                    "epsilon": self.epsilon, "steps": self.steps}, path)

    def load(self, path):
        ck = torch.load(path)
        self.online.load_state_dict(ck["online"])
        self.target.load_state_dict(ck["target"])
        self.opt.load_state_dict(ck["opt"])
        self.epsilon = ck["epsilon"]
        self.steps   = ck["steps"]
