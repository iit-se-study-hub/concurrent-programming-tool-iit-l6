"""Synchronization cheat sheet (Week 2). Run: python -I tools/synccheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def lost_update(p, x, y, w):
    steps = [("A reads 0", BLU, BLUS), ("B reads 0", ORG, ORGS), ("A writes 1", BLU, BLUS), ("B writes 1", ORG, ORGS)]
    flow(p, x, y, w - 210, steps)
    p.box((x + w - 190, y, x + w, y + 46), REDS, RED, 2, 12)
    p.t((x + w - 95, y + 23), "count = 1  ✗", B(18), RED)


S = Sheet("Synchronization cheat sheet", "Week 2: race conditions, synchronized, visibility, volatile, choosing a lock")

S.section("Race conditions")
S.row([S.card(None, [
    ("p", "A **race condition**: threads share data, at least one writes, and the result depends on timing. `count++` is three steps: **read, add, write back**. Two threads can interleave them and lose an update:"),
    ("gap", 6), ("draw", 58, lost_update),
    ("p", "Two threads each do 10,000 increments: without `synchronized` the total is usually **less than 20,000**; with it, always exactly 20,000."),
], fill=PANELS[0], edge=None)])

S.section("The four forms of synchronized")
S.row([S.card(None, [("code", [
          "public synchronized void add(int v) {   // locks this",
          "    count += v;",
          "}",
          "public static synchronized void inc() { // locks Counter.class",
          "    total++;",
          "}"])], fill="white", edge=None),
       S.card(None, [("code", [
          "synchronized (lock) {        // locks the object you pick",
          "    count += v;",
          "}",
          "synchronized (Counter.class) { // locks the class",
          "    total++;",
          "}"])], fill="white", edge=None)])
S.row([S.card("The lock belongs to the object", [("b", [
          "Thread A inside `add()` stops Thread B entering `subtract()` or `getCount()` on the **same** object.",
          "Three Counter objects = three separate locks: they don't block each other.",
          "Static synchronized methods share **one** lock, the `Class` object, however many instances exist.",
          "A synchronized **block** can lock just the shared part: smaller critical section, less waiting."], PUR)])])

S.section("Reentrancy and visibility")
S.row([S.card("Reentrant", [
          ("p", "A thread holding a lock can enter another block guarded by the **same** lock. Java counts: +1 on each entry, −1 on each exit, released at 0."),
          ("note", "So a synchronized method can call another synchronized method, or itself, without deadlocking.")]),
       S.card("Visibility", [
          ("p", "Each core may cache values, so B can keep reading an old `0` after A wrote `1`."),
          ("p", "Leaving a synchronized block **flushes** to main memory; entering one **refreshes**. A's unlock happens-before B's later lock of the same object.")]),
       S.card("volatile", [
          ("p", "Every read and write goes to main memory: visible at once. It **doesn't lock**."),
          ("kv", [("✓", "`volatile boolean running` stop flag"), ("✗", "`volatile int count; count++` still a race")], 34)])])
S.row([S.card("Which tool?", [("kv", [
          ("simple flag / status", "`volatile`"),
          ("counter", "`synchronized`, or `AtomicInteger` with `count.incrementAndGet()` (lock-free)"),
          ("several fields changing together", "`synchronized`"),
          ("read-heavy data", "`ReentrantReadWriteLock`"),
          ("double-checked Singleton", "`private static volatile Singleton instance;` (else another thread can see a half-built object)")], 330)])])

S.section("Choosing locks well")
S.row([S.card("Lock on", [("kv", [
          ("✓ best", "`private final Object lock = new Object();`"),
          ("✓", "`this` for classes you control; `ClassName.class` for static data"),
          ("✗", "String literals: interned, so unrelated code can share the lock"),
          ("✗", "boxed numbers: `Integer` −128…127 are cached and shared"),
          ("✗", "a public object: outside code can grab it and freeze your class")], 90)]),
       S.card("Limits of synchronized → the fix", [("kv", [
          ("readers block readers", "`ReentrantReadWriteLock`"),
          ("no fairness", "`new ReentrantLock(true)`"),
          ("no timeout", "`lock.tryLock(5, TimeUnit.SECONDS)`"),
          ("only 1 or unlimited", "`new Semaphore(3)`")], 210),
          ("note", "Fine-grained locking: give independent data its own lock (`balanceLock`, `nameLock`).")])])

S.watch(["Synchronize **every** access, reads too: an unsynchronized getter can see stale data.",
         "Keep critical sections short: never hold a lock during I/O or a slow e-mail.",
         "Don't lock inside a loop 1,000 times; don't synchronize what isn't shared.",
         "`volatile` gives visibility only, not atomicity."])
S.footer(["synchronized", " = mutual exclusion + visibility     ", "volatile", " = visibility only"])
S.save(sys.argv[1])
