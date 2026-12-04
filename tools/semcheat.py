"""Semaphores and readers-writers cheat sheet (Weeks 4-5). Run: python -I tools/semcheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def gate(p, x, y, w):
    # 3 permits: 3 threads inside, 2 queued
    p.box((x + w * 0.38, y, x + w, y + 92), GRNS, GRN, 2, 14)
    p.t((x + w * 0.38 + 16, y + 18), "inside (holding a permit)", B(15), GRN, "lm")
    for i in range(3): p.chip(x + w * 0.38 + 70 + i * 120, y + 58, f"T{i + 1}", M(18), GRN, "white", GRN, h=36)
    p.t((x + 6, y + 18), "waiting in acquire()", B(15), ORG, "lm")
    for i in range(2): p.chip(x + 40 + i * 80, y + 58, f"T{i + 4}", M(18), ORG, "white", ORG, h=36)
    p.arrow((x + w * 0.38 - 50, y + 58), (x + w * 0.38 - 8, y + 58), ORG, 3, 11)
    p.t((x + w, y + 112), "Semaphore(3): availablePermits() = 0, getQueueLength() = 2", M(15), MUT, "rm")


S = Sheet("Semaphores cheat sheet", "Weeks 4–5: permits, acquire and release, patterns, producer-consumer, readers-writers")

S.section("What a semaphore is")
S.row([S.card(None, [
          ("p", "A count of **permits**. `acquire()` takes one, and waits (sleeping, not spinning) while there are 0. `release()` gives one back and wakes a waiter. N permits = at most N threads inside."),
          ("draw", 124, gate)], fill=PANELS[0], edge=None)])
S.row([S.card("Dijkstra, 1965", [("kv", [
          ("**P(S)**", "Proberen, \"to test\": wait while S = 0, then S − 1  ≡ `acquire()`, down, wait"),
          ("**V(S)**", "Verhogen, \"to increase\": S + 1 and wake one waiter  ≡ `release()`, up, signal")], 90),
          ("note", "S is a non-negative integer changed only by these two atomic operations.")]),
       S.card("The safe shape", [("code", [
          "sem.acquire();",
          "try {",
          "    useResource();",
          "} finally {",
          "    sem.release();   // permit goes back",
          "}"])])])

S.row([S.card("java.util.concurrent.Semaphore", [("kv", [
          ("`new Semaphore(5)` / `(5, true)`", "5 permits; `true` = fair (FIFO)"),
          ("`acquire()` / `acquire(n)`", "blocks until 1 / n permits are free"),
          ("`tryAcquire()`", "true / false **at once**"),
          ("`tryAcquire(2, TimeUnit.SECONDS)`", "waits up to 2 s"),
          ("`release()` / `release(n)`", "never blocks"),
          ("`availablePermits()`, `getQueueLength()`, `hasQueuedThreads()`", "for monitoring")], 420)])])

S.section("Patterns")
S.row([S.card("Resource pool", [("p", "`new Semaphore(maxConnections, true)`: acquire before using a connection, release after. Never more than max in use (DB pool, car park, lab PCs)."),
                                ("note", "Car park: `Semaphore(5)`; car 6 waits until a car leaves.")]),
       S.card("Signal", [("p", "Start at **0**. The waiter calls `acquire()` and blocks; the signaller calls `release()`. If `release()` comes first, the later `acquire()` passes straight through: **no missed signal**.")]),
       S.card("Lock", [("p", "`new Semaphore(1)` = binary semaphore guarding a critical section. `new Semaphore(3)` lets exactly 3 in.")])])
S.row([S.card("Binary semaphore vs mutex", [("kv", [
          ("owner", "a mutex (`synchronized`, `ReentrantLock`) has one; **any** thread can `release()` a semaphore"),
          ("reentrant", "ReentrantLock yes; a semaphore no (acquiring twice with 1 permit blocks yourself)"),
          ("extras", "semaphores have fairness and `tryAcquire(timeout)` built in")], 130)]),
       S.card("Fair vs unfair", [("kv", [
          ("**fair**", "`new Semaphore(n, true)`: FIFO, nobody starves, ~10–20% slower"),
          ("**unfair**", "default: newcomers can barge ahead; faster, but a slow thread can starve")], 100),
          ("note", "Start unfair; go fair where users expect turn-taking or starvation shows up.")])])

S.section("Producer-consumer with three semaphores")
S.row([S.card(None, [
          ("kv", [("`empty`", "starts at **capacity**: counts empty slots"),
                  ("`full`", "starts at **0**: counts filled slots"),
                  ("`mutex`", "starts at **1**: protects the buffer itself")], 110)], fill=PANELS[2], edge=None),
       S.card(None, [("code", [
          "// producer                 // consumer",
          "empty.acquire();            full.acquire();",
          "mutex.acquire();            mutex.acquire();",
          "add(item);                  item = remove();",
          "mutex.release();            mutex.release();",
          "full.release();             empty.release();"])], fill="white", edge=None)], [0.8, 1.2])

S.section("Readers-writers")
S.row([S.card("The rule", [
          ("p", "**Many readers** at once, **or one writer** alone. Readers and writers exclude each other; writers exclude writers."),
          ("code", [
          "ReadWriteLock rw = new ReentrantReadWriteLock(true);",
          "rw.readLock().lock();",
          "try { return balance; }",
          "finally { rw.readLock().unlock(); }",
          "// writers: the same with writeLock()"]),
          ("note", "Use it when reads dominate (80%+) and take real time; otherwise `synchronized` is simpler.")]),
       S.card("Fair version with semaphores (turnstile)", [
          ("p", "`turnstile` (1, fair), `roomEmpty` (1), `readerMutex` (1), `activeReaders` count."),
          ("kv", [("**Reader**", "pass the turnstile (acquire, release). Under `readerMutex`: `activeReaders++`; the **first** reader takes `roomEmpty`. On exit the **last** reader releases it."),
                  ("**Writer**", "`turnstile.acquire(); roomEmpty.acquire();` write, then release both. New readers queue behind a waiting writer: no writer starvation.")], 90)])])

S.watch(["Producer: take `empty` **before** `mutex`. Mutex first on a full buffer = sleeping with the mutex = deadlock.",
         "Returning before `release()` leaks a permit; eventually everyone waits.",
         "`release()` without `acquire()` pushes permits above N.",
         "`acquire(3)` with `release(1)` leaks 2 permits.",
         "Catching `InterruptedException` and only printing it loses the interrupt.",
         "A read lock can't be upgraded to a write lock: release it first or you wait forever.",
         "Simple readers-writers lets readers keep arriving: **writer starvation**."])
S.footer(["acquire()", " = P = down     ", "release()", " = V = up     ", "empty / full / mutex", " = capacity / 0 / 1"])
S.save(sys.argv[1])
