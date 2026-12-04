"""Virtual threads cheat sheet (Weeks 8-9). Run: python -I tools/virtualcheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def mount(p, x, y, w):
    steps = [("VT runs on a carrier", GRN, GRNS), ("hits blocking I/O, sleep, take()", ORG, ORGS),
             ("JVM unmounts it; carrier runs another VT", BLU, BLUS), ("reply arrives → remounts (maybe another carrier)", PUR, PURS)]
    flow(p, x, y, w, steps, h=66, f=B(16))


S = Sheet("Virtual threads cheat sheet", "Weeks 8–9: what they are, mounting, five ways to make them, when they help")

S.section("Platform vs virtual")
S.row([S.card(None, [("table", ["", "Platform thread", "Virtual thread (Java 21)"], [
          ["mapping", "1 : 1 with an OS thread", "many : few, on **carrier** threads"],
          ["size", "big stack, ~1–2 MB", "tiny: hundreds of bytes to start"],
          ["how many", "hundreds to a few thousand", "millions"],
          ["while blocked", "keeps its OS thread", "unmounts, frees the carrier"],
          ["daemon?", "your choice", "**always** daemon"],
          ["name", "Thread-0 …", "empty string by default"]], [0.8, 1.3, 1.5])])])

S.section("Mounting and unmounting")
S.row([S.card(None, [("draw", 78, mount),
                     ("p", "It's still a `java.lang.Thread`. Like virtual memory maps lots of address space onto little RAM, the JVM maps many virtual threads onto a few OS threads. The win is **scale, not speed**.")],
              fill=PANELS[3], edge=None)])

S.section("Five ways to make one")
S.row([S.card(None, [("code", [
          "Thread.startVirtualThread(r);                        // starts now",
          "Thread.ofVirtual().start(r);                         // starts now",
          "Thread.ofVirtual().name(\"VT-1\").start(r);            // named first",
          "Thread t = Thread.ofVirtual().unstarted(r); t.start(); // create, start later",
          "ThreadFactory f = Thread.ofVirtual().factory();       // newThread() only creates",
          "try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {",
          "    ex.submit(task);      // one new virtual thread per submit",
          "}                         // try-with-resources: shuts down and waits"])], fill="white", edge=None)])
S.row([S.card("Handy calls", [("kv", [
          ("`Thread.currentThread().isVirtual()`", "which kind is running"),
          ("`Thread.ofPlatform().name(\"P\").start(r)`", "the platform builder"),
          ("`vt.join()`", "main waits; needed because VTs are daemons"),
          ("`.name(\"worker-\", 0)`", "worker-0, worker-1, …")], 380)])])

S.section("When they help")
S.row([S.card("Use them for waiting", [("b", [
          "HTTP calls, DB queries, files: tasks that mostly **wait**.",
          "Tutorial 9: 24 checks × 250 ms. Pool of 4 platform threads: 6 waves ≈ **1,500 ms**. One VT per task: all wait together ≈ **250 ms**.",
          "Limit a scarce service with a **Semaphore**, not with fewer threads: `Semaphore(3)` → 8 waves ≈ 2,000 ms."], GRN)], fill=PANELS[2], edge=None, tcol=GRN),
       S.card("Not for", [("b", [
          "CPU-heavy work: VTs don't run code faster. Use a fixed pool of platform threads.",
          "Pooling: they're cheap, make **one per task**.",
          "Lots of ThreadLocals."], RED)], fill=PANELS[1], edge=None, tcol=RED)])

S.watch(["**Pinning**: blocked inside `synchronized` (or native code) a VT can't unmount and holds its carrier. Prefer `ReentrantLock` around long blocking work.",
         "Always daemon: without `join()` the JVM can exit before they print.",
         "No name by default: `setName()` after `startVirtualThread` is too late for the first lines.",
         "Futures printed in submit order don't mean they finished in that order."])
S.footer(["platform", " = 1 OS thread each     ", "virtual", " = borrows a carrier only while running"])
S.save(sys.argv[1])
