"""
quiz_generator.py v3
--------------------
Changes:
- temperature raised to 0.6 for variety
- harder question types: code output, edge cases, compare approaches
- explicit "no repeated question styles" instruction
- Final Assessment mode: 20 questions across all subtopics
- random seed phrase injected per call to force variety
"""
import json
import os
import random
import string
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))
MODEL  = "openai/gpt-oss-120b"  # llama-3.3-70b-versatile was removed from Groq's lineup

SUBJECT_CONTEXT = {
    "dsa":        "Data Structures and Algorithms",
    "oops":       "Object Oriented Programming",
    "networking": "Computer Networking",
    "dbms":       "Database Management Systems",
    "os":         "Operating Systems",
    "storage":    "Storage Systems and Computer Architecture",
}

TOPIC_HINTS = {
    "abstraction":   "hiding implementation details, interfaces, abstract classes",
    "encapsulation": "access modifiers (public/private/protected), getters/setters, data hiding",
    "inheritance":   "single/multiple/multilevel inheritance, super keyword, method overriding, IS-A relationship",
    "polymorphism":  "compile-time (overloading) vs runtime (overriding), virtual functions, dynamic dispatch",
    "association":   "HAS-A relationship, unidirectional/bidirectional, multiplicity",
    "composition":   "strong ownership, child cannot exist without parent, whole-part lifecycle",
    "aggregation":   "weak association, objects have independent lifecycles, HAS-A without ownership",
    "intro_networks":         "OSI model, TCP/IP stack, network types (LAN/WAN/MAN/PAN)",
    "data_comm_terminology":  "bandwidth, latency, throughput, jitter, protocol, PDU",
    "transmission_media":     "twisted pair, coaxial, fiber optic, radio waves, microwave, satellite",
    "network_devices":        "router vs switch vs hub, modem, bridge, repeater, gateway, NIC",
    "network_topologies":     "bus, star, ring, mesh, tree, hybrid — advantages and failures",
    "communication_protocols":"TCP vs UDP, HTTP/HTTPS, FTP, SMTP, DNS, DHCP, ARP",
    "internetworking":        "IP addressing, IPv4 vs IPv6, subnetting, CIDR, NAT, routing protocols (RIP/OSPF/BGP)",
    "network_security":       "firewalls, VPN, SSL/TLS, symmetric vs asymmetric encryption, common attacks (MITM, DDoS)",
    "ddl":            "CREATE TABLE, ALTER (ADD/MODIFY/DROP column), DROP, TRUNCATE vs DELETE, RENAME",
    "dml":            "INSERT INTO, UPDATE SET WHERE, DELETE FROM, MERGE, SELECT with WHERE/GROUP BY/HAVING",
    "dcl":            "GRANT privilege ON object TO user, REVOKE, roles, WITH GRANT OPTION",
    "tcl":            "COMMIT, ROLLBACK to savepoint, SAVEPOINT name, implicit vs explicit transactions",
    "normalization":  "1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive), BCNF, anomalies",
    "er_model":       "entity types, weak entities, attributes (composite/multivalued/derived), participation (total/partial), cardinality",
    "joins":          "INNER/LEFT/RIGHT/FULL OUTER/CROSS/SELF join, NULL handling, performance differences",
    "indexing":       "clustered vs non-clustered, B+ tree structure, composite index, covering index, when NOT to index",
    "transactions":   "ACID (Atomicity/Consistency/Isolation/Durability), dirty read, phantom read, isolation levels",
    "process_management":    "process states (new/ready/running/waiting/terminated), PCB, context switch, scheduling (FCFS/SJF/RR/Priority)",
    "memory_management":     "contiguous allocation, paging, segmentation, page table, TLB, internal vs external fragmentation",
    "file_management":       "FAT, inode, directory structure, contiguous/linked/indexed allocation, access methods",
    "device_management":     "I/O controllers, DMA, interrupts, device drivers, spooling, buffering",
    "command_interpreter":   "shell types (bash/zsh), pipes, redirection, scripting, environment variables",
    "network_management_os": "socket programming, TCP/IP at OS level, port numbers, system calls (socket/bind/listen/accept)",
    "security_management":   "authentication (passwords/biometrics), authorisation (ACL/RBAC), capability lists, buffer overflow",
    "secondary_storage":     "disk structure (platters/tracks/sectors/cylinders), seek/rotational latency, FCFS/SSTF/SCAN/C-SCAN scheduling",
    "disk_partitioning": "MBR vs GPT, primary/extended/logical partitions, partition table, formatting, mount points",
    "file_systems":       "FAT32/NTFS/ext4 differences, journaling, metadata, free space management",
    "raid":               "RAID 0 (striping), RAID 1 (mirroring), RAID 5 (parity), RAID 6, RAID 10 — read/write performance",
    "virtual_memory":     "demand paging, page fault, OPT/LRU/FIFO page replacement, thrashing, working set model",
    "disk_scheduling":    "FCFS/SSTF/SCAN/C-SCAN/LOOK — seek time calculation, starvation, fairness",
    "arrays":             "time complexity (access O(1), search O(n), insert O(n)), 2D arrays, prefix sum, sliding window, two pointer",
    "strings":            "string immutability, KMP/Rabin-Karp pattern matching, anagram detection, palindrome, string hashing",
    "linked_list":        "singly/doubly/circular LL, O(n) access, O(1) insert at head, Floyd's cycle detection, reversing",
    "searching":          "linear O(n), binary O(log n) — must be sorted, ternary search, jump search, interpolation search",
    "sorting":            "stable vs unstable, in-place vs extra space: bubble O(n²)/merge O(n log n)/quick O(n log n) avg/heap O(n log n)",
    "divide_conquer":     "subproblem structure, recurrence relations, master theorem: T(n)=aT(n/b)+f(n)",
    "stack":              "LIFO, monotonic stack, next greater element, balanced parentheses, function call stack, infix-to-postfix",
    "queue":              "FIFO, circular queue, deque (double-ended), priority queue (heap), BFS uses queue",
    "recursion":          "base case mandatory, call stack frame, tail recursion, memoisation, recurrence T(n)=T(n-1)+O(1)",
    "tree":               "BST property (left<root<right), AVL rotations, heap property, DFS traversals (pre/in/post), BFS level order",
    "graph":              "adjacency matrix O(V²) space, adjacency list O(V+E), BFS/DFS, Dijkstra O((V+E)logV), topological sort (DAG only)",
    "greedy":             "greedy choice property + optimal substructure, activity selection, Huffman coding, fractional knapsack",
    "dynamic_programming":"overlapping subproblems + optimal substructure, top-down (memoisation) vs bottom-up (tabulation), 0/1 knapsack O(nW)",
    "backtracking":       "prune and explore, N-queens, Sudoku, subset sum, permutations — exponential but pruned",
}

QUESTION_ANGLES = [
    "What is the time/space complexity of",
    "What happens when",
    "Which of the following correctly describes",
    "Given this scenario, which approach is most appropriate",
    "What is the output/result when",
    "Which statement is INCORRECT about",
    "What is the key difference between",
    "In which situation would you prefer",
    "What is the main disadvantage of",
    "Which property guarantees",
]


def difficulty_label(mastery: float) -> str:
    if mastery < 0.35:
        return "medium — avoid trivial definitions, ask about behaviour and trade-offs"
    if mastery < 0.65:
        return "hard — focus on edge cases, comparisons, complexity analysis, and tricky scenarios"
    return "expert — scenario-based, code output questions, subtle bugs, and architectural decisions"


def parse_topic(topic_str: str) -> tuple:
    if "::" in topic_str:
        parts = topic_str.split("::", 1)
        return parts[0], parts[1]
    return "dsa", topic_str


def _make_seed() -> str:
    """Generate a random phrase to inject variety across calls."""
    words = ["alpha","beta","gamma","delta","epsilon","zeta","sigma","theta",
             "lambda","omega","phi","psi","kappa","tau","rho","chi"]
    return " ".join(random.sample(words, 3))


def generate_questions(topic_str: str, mastery: float = 0.3, n: int = 10,
                       is_final: bool = False) -> list:
    """
    Generate n MCQ questions.
    topic_str: "subject::topic" format
    is_final: if True, generates a mixed assessment across all subtopics
    """
    subject_key, topic_name = parse_topic(topic_str)
    subject_label = SUBJECT_CONTEXT.get(subject_key, subject_key.upper())
    topic_label   = topic_name.replace("_", " ").title()
    topic_hint    = TOPIC_HINTS.get(topic_name, topic_label)
    diff          = difficulty_label(mastery)
    seed          = _make_seed()

    angles_sample = random.sample(QUESTION_ANGLES, min(5, len(QUESTION_ANGLES)))

    if is_final:
        # Get all subtopic hints for this subject
        from data.knowledge_graph import SUBJECTS
        all_topics = list(SUBJECTS.get(subject_key, {}).get("topics", {}).keys())
        all_hints  = [TOPIC_HINTS.get(t, t.replace("_"," ")) for t in all_topics]
        topic_coverage = "\n".join(f"- {t.replace('_',' ')}: {h}" for t, h in zip(all_topics, all_hints))

        user_prompt = f"""Generate exactly {n} multiple choice questions for a FINAL ASSESSMENT of {subject_label}.

This assessment tests mastery across ALL subtopics:
{topic_coverage}

Difficulty: HARD to EXPERT — these should separate truly prepared students from those who just memorised basics.
Seed for variety: {seed}

Requirements:
- Spread questions evenly across ALL subtopics listed above
- Mix question types: comparisons, edge cases, complexity analysis, scenario-based
- Include at least 3 questions that require synthesising knowledge from multiple subtopics
- NO trivial definition questions like "what does X stand for"
- Each question should require genuine understanding

Question angles to use: {', '.join(angles_sample)}

Return ONLY a raw JSON array:
[
  {{
    "text": "question?",
    "opts": ["A", "B", "C", "D"],
    "ans": 0,
    "hard": true,
    "subtopic": "topic name"
  }}
]"""

    else:
        user_prompt = f"""Generate exactly {n} multiple choice questions about:

Topic: {topic_label}
Subject: {subject_label}
Key concepts: {topic_hint}
Difficulty: {diff}
Variety seed: {seed}

Requirements:
- NO trivial "what does X stand for" questions
- NO repeated question styles — vary the angles
- Question angles to use: {', '.join(angles_sample)}
- At least 3 questions should test application, not just recall
- Plausible wrong answers that test for common misconceptions
- Factually accurate and unambiguous

Return ONLY a raw JSON array:
[
  {{
    "text": "question?",
    "opts": ["A", "B", "C", "D"],
    "ans": 0,
    "hard": false,
    "subtopic": "specific aspect"
  }}
]"""

    system_prompt = """You are an expert CS professor generating exam questions.
Output ONLY a valid raw JSON array. No markdown. No explanation. Start with [ end with ]."""

    # gpt-oss-120b occasionally emits a malformed/unterminated JSON string
    # (an unescaped quote or stray control character inside an option),
    # unlike the retired llama-3.3-70b-versatile model this was built
    # against. A short retry absorbs that flakiness instead of failing
    # the whole quiz on one bad generation.
    last_error = None
    for attempt in range(3):
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user",   "content": user_prompt},
            ],
            temperature=0.7,
            max_tokens=3000,
        )

        raw = response.choices[0].message.content.strip()

        if "```" in raw:
            raw = raw.replace("```json","").replace("```","").strip()

        start = raw.find("[")
        end   = raw.rfind("]") + 1
        if start != -1 and end > start:
            raw = raw[start:end]

        try:
            questions = json.loads(raw)
        except json.JSONDecodeError as e:
            last_error = f"Malformed JSON on attempt {attempt+1}: {e}. Raw (truncated): {raw[:200]}"
            continue

        validated = []
        for q in questions:
            if "text" in q and "opts" in q and "ans" in q and len(q.get("opts",[])) == 4:
                validated.append({
                    "text":     str(q["text"]),
                    "opts":     [str(o) for o in q["opts"]],
                    "ans":      int(q["ans"]) % 4,
                    "hard":     bool(q.get("hard", False)),
                    "subtopic": str(q.get("subtopic", topic_label[:20])),
                })

        if validated:
            return validated
        last_error = f"No valid questions returned on attempt {attempt+1}. Raw (truncated): {raw[:200]}"

    raise ValueError(last_error or "Question generation failed after 3 attempts")


if __name__ == "__main__":
    print("Testing quiz_generator v3...\n")
    tests = [
        ("oops::abstraction",           0.1,  False),
        ("networking::network_devices",  0.5,  False),
        ("dbms::normalization",          0.7,  False),
        ("os::process_management",       0.4,  False),
        ("dsa::dynamic_programming",     0.8,  False),
        ("dsa::dsa",                     0.8,  True),   # final assessment test
    ]
    for topic, mastery, is_final in tests:
        label = "FINAL" if is_final else "quiz"
        print(f"{label} — {topic}  mastery={mastery}")
        try:
            qs = generate_questions(topic, mastery=mastery, n=3, is_final=is_final)
            for q in qs:
                diff = "🔴" if q["hard"] else "🟢"
                print(f"  {diff} [{q['subtopic']}] {q['text'][:65]}...")
            print(f"  ✓ {len(qs)} questions\n")
        except Exception as e:
            print(f"  ✗ {e}\n")