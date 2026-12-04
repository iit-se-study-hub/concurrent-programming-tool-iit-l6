"""Locks and bounded buffers cheat sheet (Week 3). Run: python -I tools/lockscheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def ring(p, x, y, w):
    states = [("[1][2][ ]", "producer adds", GRN, GRNS), ("[1][2][3]", "full: producer waits", RED, REDS),
              ("[ ][ ][ ]", "empty: consumer waits", ORG, ORGS)]
    cw = (w - 40) / 3
    for i, (cells, lab, fg, bg) in enumerate(states):
        cx = x + i * (cw + 20)
        p.box((cx, y, cx + cw, y + 74), bg, fg, 2, 12)
        p.t((cx + cw / 2, y + 25), cells, M(22), INK); p.t((cx + cw / 2, y + 55), lab, B(16), fg)


S = Sheet("Locks & bounded buffers cheat sheet", "Week 3: ReentrantLock, Conditions, BlockingQueue, many producers and consumers")

S.section("ReentrantLock: the safe shape")
S.row([S.card(None, [("code", [
          "Lock lock = new ReentrantLock();      // new ReentrantLock(true) = fair",
          "lock.lock();",
          "try {",
          "    work();",
          "} finally {",
          "    lock.unlock();                    // ALWAYS in finally",
          "}"])], fill="white", edge=None),
       S.card("What it adds over synchronized", [("b", [
          "several **Condition** objects (separate wait queues)",
          "optional **fairness** (FIFO)",
          "`tryLock()`, or `tryLock(5, TimeUnit.SECONDS)`",
          "interruptible waiting"], PUR),
          ("note", "It's not released for you: an exception without `finally` leaves it locked forever.")])], [1.25, 1])

S.section("Conditions: await and signal")
S.row([S.card(None, [
          ("kv", [("`Condition notFull = lock.newCondition();`", "one wait queue per reason to wait"),
                  ("`notFull.await()`", "like `wait()`: releases the lock and waits"),
                  ("`notEmpty.signalAll()`", "like `notifyAll()`, but wakes only threads waiting on **that** condition")], 420),
          ("code", [
          "public void put(int v) throws InterruptedException {",
          "    lock.lock();",
          "    try {",
          "        while (full) notFull.await();     // still a while loop",
          "        slot = v; full = true;",
          "        notEmpty.signalAll();             // wake consumers only",
          "    } finally { lock.unlock(); }",
          "}",
          "// get(): waits on notEmpty, then notFull.signalAll()"])])])

S.row([S.card("synchronized vs ReentrantLock", [("kv", [
          ("syntax", "simpler  vs  more verbose"),
          ("unlock", "automatic  vs  manual, in `finally`"),
          ("fairness", "none  vs  optional"),
          ("waiting", "one wait set  vs  many Conditions"),
          ("give up", "no  vs  `tryLock(timeout)`")], 130)]),
       S.card("BlockingQueue does it all", [("kv", [
          ("`ArrayBlockingQueue`", "fixed size"),
          ("`LinkedBlockingQueue`", "optionally bounded"),
          ("`PriorityBlockingQueue`", "unbounded, ordered"),
          ("`SynchronousQueue`", "zero capacity, direct hand-off")], 250)])])

S.row([S.card("BlockingQueue methods", [("kv", [
          ("`put(x)` / `take()`", "**block** when full / empty"),
          ("`offer(x)` / `poll()`", "return `false` / `null` at once"),
          ("`offer(x, 5, SECONDS)` / `poll(5, SECONDS)`", "wait up to a time limit")], 430)])])

S.section("Bounded buffers: many producers, many consumers")
S.row([S.card(None, [
          ("p", "A shared buffer of N slots. Producers wait while `count == N`; consumers wait while `count == 0`. Capacity 3:"),
          ("draw", 84, ring),
          ("code", [
          "buffer[putIndex] = v;",
          "putIndex = (putIndex + 1) % buffer.length;   // % wraps back to 0",
          "count++;"]),
          ("kv", [("**Stop cleanly**", "a poison pill, or an `activeProducers` count: each producer calls `producerDone()` (decrement + `signalAll()`); `take()` returns `null` when it's 0 and the buffer is empty"),
                  ("**Backpressure**", "a bounded buffer makes a fast producer wait, so it can't bury a slow consumer"),
                  ("**Size**", "1 with 5 producers is a bottleneck; 10,000 wastes memory and hides problems; about the number of threads is sensible")], 180)])])

S.watch(["`lock()` outside `try`, `unlock()` in `finally`. Every time.",
         "`await()` still needs `while (!condition)`, just like `wait()`.",
         "One Condition for both sides works but wakes the wrong side too; use `notFull` and `notEmpty`.",
         "`take()` waits forever on an empty queue if no producer is left: plan how consumers stop."])
S.footer(["lock()", " / ", "unlock()", " in finally     ", "await()", " ≈ wait()     ", "signalAll()", " ≈ notifyAll()     ", "put/take", " block"])
S.save(sys.argv[1])
