"""
knowledge_graph.py v2
---------------------
Expanded to cover 6 CS subjects with full subtopic trees.
Each subject is a module. Topics within each module have prerequisites.
"""
import networkx as nx
import json

SUBJECTS = {
    "dsa": {
        "label": "Data Structures & Algorithms",
        "color": "#7c6dfa",
        "icon":  "⚡",
        "topics": {
            "arrays":             {"difficulty": 1, "prereqs": []},
            "strings":            {"difficulty": 1, "prereqs": []},
            "linked_list":        {"difficulty": 2, "prereqs": ["arrays"]},
            "searching":          {"difficulty": 2, "prereqs": ["arrays"]},
            "sorting":            {"difficulty": 2, "prereqs": ["arrays"]},
            "divide_conquer":     {"difficulty": 3, "prereqs": ["sorting", "recursion"]},
            "stack":              {"difficulty": 2, "prereqs": ["arrays"]},
            "queue":              {"difficulty": 2, "prereqs": ["arrays"]},
            "recursion":          {"difficulty": 2, "prereqs": ["arrays"]},
            "tree":               {"difficulty": 3, "prereqs": ["linked_list", "recursion"]},
            "graph":              {"difficulty": 3, "prereqs": ["tree"]},
            "greedy":             {"difficulty": 3, "prereqs": ["sorting"]},
            "dynamic_programming":{"difficulty": 4, "prereqs": ["recursion", "divide_conquer"]},
            "backtracking":       {"difficulty": 4, "prereqs": ["recursion", "tree"]},
        }
    },
    "oops": {
        "label": "Object Oriented Programming",
        "color": "#06b6d4",
        "icon":  "🔷",
        "topics": {
            "abstraction":    {"difficulty": 1, "prereqs": []},
            "encapsulation":  {"difficulty": 1, "prereqs": []},
            "inheritance":    {"difficulty": 2, "prereqs": ["abstraction", "encapsulation"]},
            "polymorphism":   {"difficulty": 2, "prereqs": ["inheritance"]},
            "association":    {"difficulty": 2, "prereqs": ["abstraction"]},
            "composition":    {"difficulty": 3, "prereqs": ["association", "inheritance"]},
            "aggregation":    {"difficulty": 3, "prereqs": ["association"]},
        }
    },
    "networking": {
        "label": "Computer Networking",
        "color": "#22c55e",
        "icon":  "🌐",
        "topics": {
            "intro_networks":          {"difficulty": 1, "prereqs": []},
            "data_comm_terminology":   {"difficulty": 1, "prereqs": ["intro_networks"]},
            "transmission_media":      {"difficulty": 2, "prereqs": ["intro_networks"]},
            "network_devices":         {"difficulty": 2, "prereqs": ["intro_networks"]},
            "network_topologies":      {"difficulty": 2, "prereqs": ["network_devices"]},
            "communication_protocols": {"difficulty": 3, "prereqs": ["network_topologies"]},
            "internetworking":         {"difficulty": 3, "prereqs": ["communication_protocols"]},
            "network_security":        {"difficulty": 4, "prereqs": ["internetworking"]},
        }
    },
    "dbms": {
        "label": "Database Management",
        "color": "#f59e0b",
        "icon":  "🗄️",
        "topics": {
            "ddl":         {"difficulty": 1, "prereqs": []},
            "dml":         {"difficulty": 1, "prereqs": ["ddl"]},
            "dcl":         {"difficulty": 2, "prereqs": ["dml"]},
            "tcl":         {"difficulty": 2, "prereqs": ["dml"]},
            "normalization":{"difficulty": 3, "prereqs": ["ddl", "dml"]},
            "er_model":    {"difficulty": 2, "prereqs": ["ddl"]},
            "joins":       {"difficulty": 3, "prereqs": ["dml"]},
            "indexing":    {"difficulty": 4, "prereqs": ["normalization"]},
            "transactions": {"difficulty": 3, "prereqs": ["tcl"]},
        }
    },
    "os": {
        "label": "Operating Systems",
        "color": "#ec4899",
        "icon":  "💻",
        "topics": {
            "process_management":    {"difficulty": 2, "prereqs": []},
            "memory_management":     {"difficulty": 3, "prereqs": ["process_management"]},
            "file_management":       {"difficulty": 2, "prereqs": ["process_management"]},
            "device_management":     {"difficulty": 2, "prereqs": ["process_management"]},
            "command_interpreter":   {"difficulty": 1, "prereqs": []},
            "network_management_os": {"difficulty": 3, "prereqs": ["process_management"]},
            "security_management":   {"difficulty": 3, "prereqs": ["memory_management", "file_management"]},
            "secondary_storage":     {"difficulty": 2, "prereqs": ["device_management"]},
        }
    },
    "storage": {
        "label": "Storage & Systems",
        "color": "#f97316",
        "icon":  "💾",
        "topics": {
            "disk_partitioning":  {"difficulty": 1, "prereqs": []},
            "file_systems":       {"difficulty": 2, "prereqs": ["disk_partitioning"]},
            "raid":               {"difficulty": 3, "prereqs": ["disk_partitioning"]},
            "virtual_memory":     {"difficulty": 3, "prereqs": ["file_systems"]},
            "disk_scheduling":    {"difficulty": 3, "prereqs": ["disk_partitioning"]},
        }
    }
}

# Flat list of all topics across all subjects (for backward compatibility)
TOPICS = []
for subj, data in SUBJECTS.items():
    for topic in data["topics"]:
        TOPICS.append(f"{subj}::{topic}")

TOPIC_INDEX = {t: i for i, t in enumerate(TOPICS)}

def build_graph() -> nx.DiGraph:
    G = nx.DiGraph()
    for subj, data in SUBJECTS.items():
        for topic, meta in data["topics"].items():
            node_id = f"{subj}::{topic}"
            G.add_node(node_id, subject=subj, difficulty=meta["difficulty"])
            for prereq in meta["prereqs"]:
                prereq_id = f"{subj}::{prereq}"
                if G.has_node(prereq_id) or any(prereq in d["topics"] for d in SUBJECTS.values()):
                    G.add_edge(prereq_id, node_id)
    return G

GRAPH = build_graph()

def get_valid_topics_for_subject(subject: str, mastery: dict, threshold: float = 0.55) -> list:
    """Return unlocked topic names within a subject."""
    valid = []
    subj_data = SUBJECTS.get(subject, {})
    for topic, meta in subj_data.get("topics", {}).items():
        node_id = f"{subject}::{topic}"
        prereqs_met = all(
            mastery.get(f"{subject}::{p}", {}).get("effective_mastery", 0.0) >= threshold
            for p in meta["prereqs"]
        )
        already_started = mastery.get(node_id, {}).get("raw_mastery", 0.0) > 0.0
        if prereqs_met or already_started or not meta["prereqs"]:
            valid.append(node_id)
    return valid

def get_subject_progress(subject: str, mastery: dict) -> dict:
    """Return progress stats for a subject."""
    topics   = SUBJECTS[subject]["topics"]
    total    = len(topics)
    started  = sum(1 for t in topics if mastery.get(f"{subject}::{t}", {}).get("raw_mastery", 0.0) > 0)
    mastered = sum(1 for t in topics if mastery.get(f"{subject}::{t}", {}).get("effective_mastery", 0.0) >= 0.65)
    avg_eff  = sum(mastery.get(f"{subject}::{t}", {}).get("effective_mastery", 0.0) for t in topics) / total
    return {"total": total, "started": started, "mastered": mastered, "avg_mastery": round(avg_eff, 3)}

def to_json():
    return json.dumps({s: {
        "label": d["label"], "color": d["color"], "icon": d["icon"],
        "topics": list(d["topics"].keys())
    } for s, d in SUBJECTS.items()}, indent=2)

if __name__ == "__main__":
    print(to_json())
    print(f"\nTotal topics: {len(TOPICS)}")