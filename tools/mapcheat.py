"""The big picture: one sheet showing how every CP topic (Weeks 1-10) connects. Run: python -I tools/mapcheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *

NW, NH = 300, 66


def topic_map(p, x, y, w):
    c1, c2, c3 = x + 175, x + w / 2, x + w - 175
    L = [y + 70, y + 215, y + 375, y + 535, y + 695]
    # key: (centre, title, sub, fg, bg)
    N = {
        "T":    ((c2, L[0]), "Threads", "W1 · start · join · sleep · interrupt", INK, GREYS),
        "RC":   ((c1, L[1]), "Race conditions & visibility", "W2 · the problem", RED, REDS),
        "SY":   ((c2, L[1]), "synchronized · volatile", "W2 · one thread at a time", PUR, PURS),
        "TS":   ((c3, L[1]), "Six thread states", "W3 · NEW … TERMINATED", BLU, BLUS),
        "MO":   ((c1, L[2]), "Monitors: wait / notify", "W3 · single-slot mailbox", PUR, PURS),
        "RL":   ((c2, L[2]), "ReentrantLock + Conditions", "W3 · tryLock · fair · notFull", PUR, PURS),
        "BQ":   ((c3, L[2]), "BlockingQueue", "W3 · put / take block for you", GRN, GRNS),
        "SEM":  ((c1, L[3]), "Semaphores", "W4–5 · N permits", ORG, ORGS),
        "LIV":  ((c2, L[3]), "Deadlock · livelock · starvation", "W4 · the risk of every lock", RED, REDS),
        "EX":   ((c3, L[3]), "Executors & thread pools", "W6–7 · Callable · Future", GRN, GRNS),
        "SYN":  ((c1, L[4]), "Synchronizers", "W9 · latch · barrier · phaser", ORG, ORGS),
        "COLL": ((c2, L[4]), "Concurrent collections", "W10 · CHM · COW · queues", GRN, GRNS),
        "VT":   ((c3, L[4]), "Virtual threads", "W8–9 · millions of cheap threads", BLU, BLUS),
    }

    def edge_pt(a, b):
        """Point where the line from a's centre towards b leaves a's box."""
        (ax, ay), (bx, by) = a, b
        dx, dy = bx - ax, by - ay
        t = min((NW / 2 + 6) / abs(dx) if dx else 1e9, (NH / 2 + 6) / abs(dy) if dy else 1e9)
        return ax + dx * t, ay + dy * t

    def lab(cx, cy, s, col=INK):
        tw = p.w(s, R(15))
        p.box((cx - tw / 2 - 8, cy - 13, cx + tw / 2 + 8, cy + 13), "white", col, 1, 9)
        p.t((cx, cy), s, R(15), col)

    def link(a, b, s, col=INK, dash=False, at=0.5, off=(0, 0)):
        A, B_ = N[a][0], N[b][0]
        p0, p1 = edge_pt(A, B_), edge_pt(B_, A)
        p.arrow(p0, p1, col, 3, 13, dash)
        if s: lab(p0[0] + (p1[0] - p0[0]) * at + off[0], p0[1] + (p1[1] - p0[1]) * at + off[1], s, col)

    # arrows first, so the boxes sit on top
    link("T", "RC", "threads share memory", at=0.45)
    link("T", "TS", "every call moves a state", BLU, at=0.45)
    link("RC", "SY", "fix", PUR)
    link("SY", "MO", "add waiting", PUR, at=0.5)
    link("MO", "RL", "upgrade", PUR, off=(0, -24))
    link("RL", "BQ", "packaged", GRN, off=(0, -24))
    link("TS", "BQ", "put / take → WAITING", BLU, dash=True)
    link("MO", "SEM", "1 lock → N permits", ORG)
    link("RL", "LIV", "2+ locks → deadlock", RED)
    link("SEM", "LIV", "", RED, dash=True)
    link("BQ", "EX", "the pool's work queue", GRN)
    link("SEM", "SYN", "more counters", ORG)
    # BlockingQueue → collections: an elbow down the gap between the deadlock and executor boxes
    (bx, by), (cx_, cy_) = N["BQ"][0], N["COLL"][0]
    gx = (c2 + NW / 2 + c3 - NW / 2) / 2
    p.d.line((bx - NW / 2 - 4, by + 18, gx, by + 18), fill=GRN, width=3)
    p.d.line((gx, by + 18, gx, cy_), fill=GRN, width=3)
    p.arrow((gx, cy_), (cx_ + NW / 2 + 6, cy_), GRN, 3, 13)
    lab(gx, (L[3] + L[4]) / 2, "thread-safe collections", GRN)
    link("EX", "VT", "1 virtual thread per task", BLU)

    for (cx, cy), title, sub, fg, bg in N.values():
        p.box((cx - NW / 2, cy - NH / 2, cx + NW / 2, cy + NH / 2), bg, fg, 3, 14)
        p.t((cx, cy - 12), title, B(18), fg)
        p.t((cx, cy + 15), sub, R(14), MUT)
    p.mixed(x + 4, y + 10, [("solid", B(15), INK), (": builds on / leads to     ", R(15), MUT),
                            ("dashed", B(15), INK), (": related", R(15), MUT)])


S = Sheet("Concurrent Programming: the big picture", "How every topic from Weeks 1–10 connects, on one sheet")

S.section("The map")
S.row([S.card(None, [("draw", 740, topic_map)])])
S.row([S.card(None, [("p", "**Read it top to bottom.** Threads share memory, which causes races (W2). A lock fixes races; adding **waiting** to a lock gives a monitor (W3). "
                           "Better locks give Conditions, and wrapping all of that up gives `BlockingQueue`. Counting permits instead of one lock gives semaphores (W4–5), "
                           "and more kinds of counter give the synchronizers (W9). Every lock can deadlock (W4). Executors run tasks on reused threads, with a "
                           "`BlockingQueue` inside (W6–7); virtual threads make threads cheap (W8–9); concurrent collections do the locking for you (W10).")],
              fill=PANELS[0], edge=None)])

S.section("One pattern, five ways: producer–consumer")
S.row([S.card(None, [("table", ["Tool (week)", "Producer waits", "Consumer waits", "Who wakes them"], [
    ["`synchronized` + `wait` (W3)", "`while (full) wait();`", "`while (empty) wait();`", "`notifyAll()` wakes both sides"],
    ["`ReentrantLock` + 2 Conditions (W3)", "`notFull.await()`", "`notEmpty.await()`", "`signal()` only the other side"],
    ["`BlockingQueue` (W3, W10)", "`put()` blocks", "`take()` blocks", "the queue does it"],
    ["3 semaphores (W4–5)", "`empty.acquire()`", "`full.acquire()`", "`release()` the other one, + `mutex`"],
    ["`ThreadPoolExecutor` (W6–7)", "`submit()` queues a task", "workers `take()` tasks", "queue full → rejection policy"]],
    [1.35, 1, 1, 1.25])])])

S.section("The thread states show up everywhere")
S.row([S.card("TIMED_WAITING", [("b", ["`Thread.sleep(ms)`", "`wait(ms)` · `join(ms)` · `await(t, unit)`", "`poll(t, unit)` · `offer(x, t, unit)`", "`tryLock(t, unit)` · `tryAcquire(t, unit)`", "`future.get(t, unit)`"], BLU)], tcol=BLU),
       S.card("WAITING", [("b", ["`wait()` · `join()` (W3, W1)", "`condition.await()` · `lock.lock()` when held", "`put()` on full · `take()` on empty", "`semaphore.acquire()` with 0 permits", "`latch.await()` · `barrier.await()` · `future.get()`"], ORG)], tcol=ORG),
       S.card("BLOCKED", [("b", ["**only** waiting to enter a `synchronized` block or method someone else holds", "or winning the lock back after `notify()`"], RED),
                          ("note", "A thread stuck on `ReentrantLock.lock()` shows **WAITING**, not BLOCKED.")], tcol=RED)])

S.section("Which tool for which job")
S.row([S.card(None, [("table", ["You need…", "Use", "Week"], [
    ["one thread at a time in a block", "`synchronized` or `ReentrantLock`", "W2–3"],
    ["a flag every thread sees at once", "`volatile`", "W2"],
    ["to wait until something changes", "`wait/notifyAll` or a `Condition`", "W3"],
    ["to hand items between threads", "`BlockingQueue`", "W3, W10"],
    ["at most N threads at once", "`Semaphore(N)`", "W4–5"],
    ["many readers or one writer", "readers–writers (semaphores)", "W5"],
    ["to wait for N things to finish", "`CountDownLatch` (or `join()`)", "W9"],
    ["all threads to meet, then go on (again)", "`CyclicBarrier` / `Phaser`", "W9"],
    ["two threads to swap data", "`Exchanger`", "W9"],
    ["to run many tasks on reused threads", "`ExecutorService` · `Callable` · `Future`", "W6–7"],
    ["thousands of tasks that mostly block", "virtual threads", "W8–9"],
    ["a shared map/list without one big lock", "`ConcurrentHashMap` · `CopyOnWriteArrayList`", "W10"]],
    [1.25, 1.25, 0.35])])])

S.watch(["**Every** lock can deadlock: take locks in one fixed order, or use `tryLock(timeout)` (W4).",
         "`wait()`, `await()` and `acquire()` go in a `while` loop that re-checks the condition (W3–5).",
         "`unlock()` and `release()` go in `finally` (W3–5).",
         "`sleep()` keeps the lock; `wait()` / `await()` release it (W3).",
         "Unfair locks and semaphores can starve a thread: `new ReentrantLock(true)` (W4).",
         "Virtual threads blocking inside `synchronized` can pin the carrier: prefer `ReentrantLock` (W8–9)."],
        title="Watch out, in every week")
S.footer(["threads", " share memory → ", "lock", " it → ", "wait", " on it → ", "queue", " it → ", "pool", " it"])
S.save(sys.argv[1])
