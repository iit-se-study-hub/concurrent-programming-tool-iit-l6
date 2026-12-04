"""Thread states and monitors cheat sheet (Week 3). Run: python -I tools/statescheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def states(p, x, y, w):
    cx = x + w / 2
    nodes = {"NEW": (x + 110, y + 90), "RUNNABLE": (cx, y + 90), "TERMINATED": (x + w - 120, y + 90),
             "BLOCKED": (cx - 360, y + 290), "WAITING": (cx, y + 290), "TIMED_WAITING": (cx + 360, y + 290)}
    cols = {"NEW": (INK, GREYS), "RUNNABLE": (GRN, GRNS), "TERMINATED": (MUT, GREYS),
            "BLOCKED": (RED, REDS), "WAITING": (ORG, ORGS), "TIMED_WAITING": (BLU, BLUS)}
    bw, bh = 200, 54

    def edge(a, b, label, side=0, lab_dx=0):
        (x1, y1), (x2, y2) = nodes[a], nodes[b]
        if y1 == y2:
            p.arrow((x1 + bw / 2 + 4, y1), (x2 - bw / 2 - 4, y2), INK, 3, 12)
            p.t(((x1 + x2) / 2, y1 - 20), label, M(15), INK)
        else:
            dx = side * 40
            p.arrow((x1 + dx, y1 + (bh / 2 + 4) * (1 if y2 > y1 else -1)), (x2 + dx, y2 - (bh / 2 + 4) * (1 if y2 > y1 else -1)), INK, 3, 12)

    for k, (nx, ny) in nodes.items():
        fg, bg = cols[k]
        p.box((nx - bw / 2, ny - bh / 2, nx + bw / 2, ny + bh / 2), bg, fg, 3, 14)
        p.t((nx, ny), k, M(19), fg)
    edge("NEW", "RUNNABLE", "start()")
    edge("RUNNABLE", "TERMINATED", "run() ends")
    # RUNNABLE <-> lower states: two arrows each
    import math
    R_ = nodes["RUNNABLE"]
    for k, down, up in [("BLOCKED", "lock is held", "gets the lock"), ("WAITING", "wait() / join()", "notify() / target ends"),
                        ("TIMED_WAITING", "sleep(t) / wait(t) / join(t)", "time up / notified")]:
        nx, ny = nodes[k]
        s0 = (R_[0] + (nx - R_[0]) * 0.25, R_[1] + bh / 2 + 4); s1 = (nx, ny - bh / 2 - 4)
        L = math.hypot(s1[0] - s0[0], s1[1] - s0[1]); px, py = -(s1[1] - s0[1]) / L * 9, (s1[0] - s0[0]) / L * 9
        p.arrow((s0[0] + px, s0[1] + py), (s1[0] + px, s1[1] + py), INK, 3, 12)
        p.arrow((s1[0] - px, s1[1] - py), (s0[0] - px, s0[1] - py), GRN, 3, 12)
        p.mixed(nx, ny + bh / 2 + 24, [("in: ", R(15), MUT), (down, M(15), INK)], center=True)
        p.mixed(nx, ny + bh / 2 + 48, [("out: ", R(15), MUT), (up, M(15), GRN)], center=True)
    p.mixed(x + 10, y + 18, [("black arrow", B(15), INK), (": into the state     ", R(15), MUT), ("green arrow", B(15), GRN), (": back to RUNNABLE", R(15), MUT)])


S = Sheet("Thread states & monitors cheat sheet", "Week 3: the six states, wait() and notify(), the single-slot mailbox")

S.section("The six thread states   (t.getState())")
S.row([S.card(None, [("draw", 375, states)], fill="#FAFAFD")])
S.row([S.card(None, [("kv", [
          ("`NEW`", "made with `new Thread(…)`, `start()` not called yet"),
          ("`RUNNABLE`", "after `start()`: ready **or** actually running (Java doesn't separate them)"),
          ("`BLOCKED`", "waiting to get a **lock** another thread holds (entering `synchronized`)"),
          ("`WAITING`", "waiting for **another thread**, no time limit: `wait()`, `join()`"),
          ("`TIMED_WAITING`", "the same with a time limit: `sleep(ms)`, `wait(ms)`, `join(ms)`"),
          ("`TERMINATED`", "`run()` returned or threw. Can never be restarted.")], 200)])])

S.section("Monitors: wait() and notify()")
S.row([S.card("What wait() does", [("b", [
          "1. releases the lock", "2. goes to WAITING", "3. waits for `notify()` / `notifyAll()`",
          "4. wakes and must **win the lock back** before it carries on (BLOCKED until then)"], PUR),
          ("note", "A monitor = lock + wait set. Threads trying to enter sit in the entry set (BLOCKED); threads that called `wait()` sit in the wait set (WAITING).")]),
       S.card("notify() vs notifyAll()", [("kv", [
          ("`notify()`", "wakes **one** waiter; you can't choose which"),
          ("`notifyAll()`", "wakes **all**; they compete, one wins the lock, the rest go BLOCKED")], 130),
          ("p", "Prefer `notifyAll()` unless every waiter is interchangeable."),
          ("kv", [("`sleep()`", "**keeps** any lock it holds"), ("`wait()`", "**releases** the lock")], 130)])])
S.row([S.card("The single-slot mailbox", [("code", [
          "public synchronized void put(int value) throws InterruptedException {",
          "    while (available) wait();      // full: producer waits",
          "    slot = value; available = true;",
          "    notifyAll();",
          "}",
          "public synchronized int get() throws InterruptedException {",
          "    while (!available) wait();     // empty: consumer waits",
          "    available = false;",
          "    notifyAll();",
          "    return slot;",
          "}"])])])

S.watch(["Always `while (!condition) wait();`, never `if`: spurious wakeups, and another thread may take the item first.",
         "`wait()` / `notify()` outside the object's lock throw `IllegalMonitorStateException`.",
         "Sleeping inside `synchronized` keeps everyone else BLOCKED for the whole sleep.",
         "After `notify()` the woken thread shows BLOCKED until the notifier leaves the block.",
         "synchronized + wait/notify has no `tryLock`, no timeout, no fairness, and one wait set."])
S.footer(["BLOCKED", " = wants a lock     ", "WAITING", " = waits for a thread     ", "TIMED_WAITING", " = same, with a timer"])
S.save(sys.argv[1])
