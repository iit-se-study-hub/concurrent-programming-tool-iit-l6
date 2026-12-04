"""Synchronizers cheat sheet (Week 9): latch, barrier, phaser, exchanger. Run: python -I tools/synchronizerscheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def countdown(p, x, y, w):
    flow(p, x, y, w, [("count = 3", INK, GREYS), ("A: countDown() → 2", BLU, BLUS), ("B: countDown() → 1", BLU, BLUS),
                      ("C: countDown() → 0", BLU, BLUS), ("all await() threads released", GRN, GRNS)], h=56, f=B(16))


S = Sheet("Synchronizers cheat sheet", "Week 9: CountDownLatch, CyclicBarrier, Phaser, Exchanger, and how to choose")

S.section("CountDownLatch: wait until N things have happened")
S.row([S.card(None, [
          ("draw", 66, countdown),
          ("kv", [("`new CountDownLatch(3)`", "count fixed at creation; can't go up; negative start throws `IllegalArgumentException`"),
                  ("`await()`", "blocks until 0 (returns at once if already 0)"),
                  ("`await(5, SECONDS)`", "true if it reached 0, false on timeout"),
                  ("`countDown()`", "−1, never blocks; at 0 does nothing"),
                  ("**one-shot**", "no `reset()`: make a new latch for a second batch")], 250),
          ("p", "Uses: main waits for N workers; **starting gun** = latch of 1, runners `await()`, one `countDown()` starts them all."),
          ("note", "vs `join()`: join waits for a thread to end; a latch waits for an event, works with pools, and many threads can wait on it.")], fill=PANELS[0], edge=None)])

S.section("CyclicBarrier: everyone meets, then all move on")
S.row([S.card(None, [
          ("code", ["CyclicBarrier b = new CyclicBarrier(3, () -> System.out.println(\"round done\"));",
                    "int i = b.await();   // first to arrive gets parties-1, last gets 0"]),
          ("kv", [("barrier action", "runs once per trip, by the **last** thread to arrive, before the others go"),
                  ("**cyclic**", "resets itself: one barrier for every round"),
                  ("broken", "interrupt, timeout, `reset()` while waiting, or the action throws → everyone gets `BrokenBarrierException`"),
                  ("also", "`await(5, SECONDS)`, `getParties()`, `getNumberWaiting()`, `isBroken()`, `reset()`")], 170)])])

S.section("Phaser: a barrier whose parties can change")
S.row([S.card(None, [
          ("p", "Phases 0, 1, 2… Each phase starts with unarrived = registered parties; when it reaches 0 the phase advances."),
          ("kv", [("`new Phaser(3)`, `register()`, `bulkRegister(n)`", "join"),
                  ("`arrive()`", "\"I'm here\", **doesn't wait**"),
                  ("`arriveAndAwaitAdvance()`", "like a barrier's `await()`"),
                  ("`arriveAndDeregister()`", "arrive and leave for good"),
                  ("`onAdvance(phase, parties)`", "return true to terminate; default: when parties hit 0"),
                  ("ask", "`getPhase()` (negative once terminated), `getRegisteredParties()`, `isTerminated()`")], 380)])])

S.section("Exchanger: two threads swap")
S.row([S.card(None, [
          ("code", ["Exchanger<List<Item>> ex = new Exchanger<>();",
                    "buffer = ex.exchange(buffer);          // first waits, second triggers the swap",
                    "ex.exchange(mine, 5, TimeUnit.SECONDS); // TimeoutException if nobody comes"]),
          ("b", ["Pairs of two, chosen by **arrival order**. Reusable. Swaps **references**, not copies: stop touching what you handed over.",
                 "Main use: buffer swapping (producer fills one list while the consumer drains the other)."], PUR)])])

S.section("Choosing")
S.row([S.card(None, [("table", ["You're waiting for…", "Use", "Reusable?", "Who signals?"], [
          ["a thread to end", "`join()`", "–", "the thread ending"],
          ["N events", "`CountDownLatch`", "no", "any thread"],
          ["each other, every round", "`CyclicBarrier`", "yes", "the waiters themselves"],
          ["each other, group changes", "`Phaser`", "yes, while active", "the parties"],
          ["one partner to swap with", "`Exchanger`", "yes", "the partner"],
          ["at most k at once", "`Semaphore`", "yes", "any thread"],
          ["items passed along", "`BlockingQueue`", "yes", "producers"]], [1.4, 1.1, 0.8, 1])])])

S.watch(["`countDown()` and `arriveAndDeregister()` belong in `finally`, or one failure means waiting forever.",
         "Counts must match: `CountDownLatch(5)` with 3 workers, or `CyclicBarrier(5)` with 4 threads, never opens.",
         "`await()` on a barrier throws `InterruptedException` **and** `BrokenBarrierException`.",
         "Register with a Phaser **before** using it; starting a thread doesn't register it.",
         "A barrier doesn't make threads run at the same instant, only that nobody passes early."])
S.footer(["latch", " one-shot     ", "barrier", " fixed group, reusable     ", "phaser", " group can change     ", "exchanger", " two swap"])
S.save(sys.argv[1])
