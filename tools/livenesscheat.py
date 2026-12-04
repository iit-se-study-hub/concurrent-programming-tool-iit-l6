"""Deadlock, livelock and starvation cheat sheet (Week 4). Run: python -I tools/livenesscheat.py <out.png>"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def cycle(p, x, y, w):
    ax, bx, cy_ = x + 120, x + w - 120, y + 120
    for cx, name in ((ax, "Thread A"), (bx, "Thread B")):
        p.box((cx - 85, cy_ - 30, cx + 85, cy_ + 30), BLUS, BLU, 3, 14); p.t((cx, cy_), name, B(19), BLU)
    for cx, name in ((x + w / 2, "Lock 1"), (x + w / 2, "Lock 2")):
        pass
    l1, l2 = (x + w / 2, y + 30), (x + w / 2, y + 210)
    for (cx, cy), name in ((l1, "Lock 1"), (l2, "Lock 2")):
        p.box((cx - 70, cy - 24, cx + 70, cy + 24), ORGS, ORG, 3, 12); p.t((cx, cy), name, M(18), ORG)
    p.arrow((l1[0] - 72, l1[1] + 10), (ax + 30, cy_ - 32), GRN, 3, 12); p.t((x + w / 2 - 190, y + 60), "held by", R(15), GRN, "rm")
    p.arrow((bx - 30, cy_ - 32), (l1[0] + 72, l1[1] + 10), RED, 3, 12, dash=True); p.t((x + w / 2 + 190, y + 60), "wants", R(15), RED, "lm")
    p.arrow((l2[0] + 72, l2[1] - 10), (bx - 30, cy_ + 32), GRN, 3, 12); p.t((x + w / 2 + 190, y + 182), "held by", R(15), GRN, "lm")
    p.arrow((ax + 30, cy_ + 32), (l2[0] - 72, l2[1] - 10), RED, 3, 12, dash=True); p.t((x + w / 2 - 190, y + 182), "wants", R(15), RED, "rm")
    p.t((x + w / 2, cy_ - 10), "a cycle:", B(15), RED); p.t((x + w / 2, cy_ + 10), "nobody moves", B(15), RED)


S = Sheet("Deadlock, livelock & starvation cheat sheet", "Week 4: liveness problems, the four conditions, and how to prevent them")

S.section("Deadlock")
S.row([S.card(None, [("draw", 245, cycle)], fill="#FAFAFD"),
       S.card(None, [
          ("p", "Two or more threads **blocked forever**, each waiting for something another holds."),
          ("p", "**Dining philosophers** (Dijkstra, 1965): five philosophers, five forks, each needs both neighbouring forks. If all pick up the left fork together, each waits forever for the right one."),
          ("note", "Bank transfers acc1→acc2, acc2→acc3, acc3→acc1 at once, each locking \"this\" then \"other\", is the same circle.")], fill=PANELS[0], edge=None)], [1.1, 1])

S.section("All four conditions are needed")
S.row([S.card(None, [("kv", [
          ("**1. Mutual exclusion**", "a resource is held by one thread at a time"),
          ("**2. Hold and wait**", "holding one resource while waiting for another"),
          ("**3. No preemption**", "you can't take a resource away from its holder"),
          ("**4. Circular wait**", "T1 waits for T2 … waits for T1")], 260),
          ("p", "Break **any one** and deadlock can't happen. Usually you break circular wait.")])])

S.section("Prevention")
S.row([S.card("Lock ordering", [
          ("p", "Everyone takes locks in **one global order**, e.g. by account number."),
          ("code", ["Account first  = a.id < b.id ? a : b;",
                    "Account second = a.id < b.id ? b : a;",
                    "synchronized (first) {",
                    "    synchronized (second) { transfer(); }",
                    "}"]),
          ("note", "Philosophers: take fork `min(left, right)` first, `max` second. Philosopher 4 reaches for fork 0 before fork 4, which breaks the circle.")]),
       S.card("Other fixes", [("kv", [
          ("`tryLock(timeout)`", "give up, release what you hold, retry later"),
          ("one coarse lock", "a single lock for the whole operation"),
          ("lock-free", "atomics such as `AtomicInteger`")], 190),
          ("h", "Detecting it"),
          ("p", "A thread dump shows threads BLOCKED on each other in a cycle (a wait-for graph with a loop). Recovery means interrupting or killing one thread: a last resort.")])])

S.section("Livelock and starvation")
S.row([S.card("Livelock", [
          ("p", "Threads are **not blocked**: they keep reacting to each other and get nowhere. Two people stepping aside in a corridor, forever."),
          ("p", "**Fix:** random back-off before retrying, or a priority rule.")], fill=PANELS[3], edge=None, tcol=BLU),
       S.card("Starvation", [
          ("p", "A thread **could** run but rarely or never gets the resource: unfair locks, constant readers starving a writer, low priority."),
          ("p", "**Fix:** fair locks / semaphores (FIFO) or ageing.")], fill=PANELS[1], edge=None, tcol=ORG)])
S.row([S.card(None, [("table", ["", "Threads blocked?", "Any progress?", "Typical fix"], [
          ["**Deadlock**", "yes, forever", "none", "lock ordering, `tryLock(timeout)`"],
          ["**Livelock**", "no, busy reacting", "none", "random back-off"],
          ["**Starvation**", "the victim waits", "others yes, the victim no", "fair locks, ageing"]], [1, 1.2, 1.4, 1.8])])])

S.watch(["Each `transfer` locking \"this\" then \"other\" can deadlock: order the two locks.",
         "Semaphore producer: `mutex` before `empty` on a full buffer deadlocks.",
         "Deadlock needs **all four** conditions; naming them is a common exam mark.",
         "Unfair locks are faster but can starve a slow thread."])
S.footer(["deadlock", " = blocked in a cycle     ", "livelock", " = busy, no progress     ", "starvation", " = never gets a turn"])
S.save(sys.argv[1])
