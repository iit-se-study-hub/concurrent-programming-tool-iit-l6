"""Threads cheat sheet (Week 1). Run: python -I tools/threadscheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *

S = Sheet("Threads cheat sheet", "Week 1: what a thread is, making one, waiting for it, stopping it, priority")

S.section("Concurrency vs parallelism")
S.row([S.card("Concurrency", [
          ("p", "Many tasks **in progress** at once. On one core the scheduler gives each thread a tiny time slice and switches fast, so they take turns (interleaving)."),
          ("note", "Doesn't need several processors.")], fill=PANELS[0], edge=None),
       S.card("Parallelism", [
          ("p", "Many tasks running at the **same instant**. Needs two or more cores. It's one way concurrency can run when the hardware allows."),
          ("note", "The slides call it \"true concurrency\".")], fill=PANELS[3], edge=None, tcol=BLU),
       S.card("Process vs thread", [
          ("p", "A **process** has its own memory. Threads inside it share the heap, code and open files; each thread has only its own **stack** and **program counter**."),
          ("note", "So threads are \"lightweight\": cheap to make and switch.")], fill=PANELS[2], edge=None, tcol=GRN)])

S.section("Four ways to make a thread")
S.row([S.card(None, [("code", [
          "// 1. extend Thread",
          "class MyThread extends Thread {",
          "    public void run() { /* work */ }",
          "}",
          "new MyThread().start();",
          "",
          "// 2. implement Runnable (preferred)",
          "new Thread(new MyRunnable(), \"Thread-02\").start();"])], edge=None, fill="white"),
       S.card(None, [("code", [
          "// 3. lambda (Java 8+)",
          "Thread t = new Thread(() -> {",
          "    System.out.println(\"hi\");",
          "}, \"Thread-03\");",
          "t.start();",
          "",
          "// 4. anonymous class",
          "new Thread(new Runnable() { ... }).start();"])], edge=None, fill="white")])
S.row([S.card("Why Runnable is preferred", [("b", [
          "Java has single inheritance: extending `Thread` uses up your one `extends`.",
          "It separates the **task** from the **thread** that runs it.",
          "The same `Runnable` can be handed to an ExecutorService later."], PUR)]),
       S.card("start() vs run()", [("kv", [
          ("`t.start()`", "asks the JVM for a **new thread**, which then calls `run()` for you"),
          ("`t.run()`", "an ordinary method call on the **current** thread: no concurrency"),
          ("2nd `start()`", "throws `IllegalThreadStateException`, even after it finished")], 140)])])

S.section("Managing threads")
S.row([S.card("Names and waiting", [("kv", [
          ("`new Thread(r, \"Worker\")`", "name it (or `setName`); read with `getName()`"),
          ("`Thread.currentThread()`", "which thread is running this code"),
          ("`Thread.sleep(3000)`", "pause 3 s; throws checked `InterruptedException`"),
          ("`t.join()`", "caller waits until `t` finishes"),
          ("`t.join(2000)`", "waits at most 2 s")], 250)]),
       S.card("Stopping and daemons", [("kv", [
          ("`t.interrupt()`", "**asks** a thread to stop or wakes it from sleep"),
          ("`volatile boolean running`", "cooperative stop flag: `while (running) {…}`"),
          ("`Thread.stop()`", "never: kills it mid-work, data left half-updated"),
          ("`t.setDaemon(true)`", "background helper; call **before** `start()`"),
          ("JVM exit", "waits for user threads, **not** daemon threads")], 250)])])

S.section("Priority and scheduling")
S.row([S.card(None, [
          ("draw", 70, lambda p, x, y, w: [
              p.chip(x + 90, y + 30, "MIN_PRIORITY = 1", M(17), INK, GREYS, LINE, h=40),
              p.chip(x + w / 2, y + 30, "NORM_PRIORITY = 5  (default)", M(17), PUR, PURS, PUR, h=40),
              p.chip(x + w - 95, y + 30, "MAX_PRIORITY = 10", M(17), INK, GREYS, LINE, h=40)]),
          ("p", "`t.setPriority(n)` with n from 1 to 10. A new thread copies its creator's priority. A higher priority **may** get more CPU time; it never guarantees who runs or finishes first. Never use priority to make a program correct."),
          ("kv", [("**Preemptive**", "the scheduler can take the CPU away from a running thread, e.g. for a higher-priority one"),
                  ("**Round robin**", "runnable threads take turns, each for a fixed time slice")], 170)])])

S.watch(["Thread order is **nondeterministic**: two runs can print differently.",
         "`main` doesn't wait for other threads unless you `join()` them.",
         "Don't swallow an interrupt: stop, or call `Thread.currentThread().interrupt()` in the catch.",
         "`setDaemon(true)` after `start()` throws `IllegalThreadStateException`.",
         "Never use a daemon for work that must finish (saving data, payments).",
         "A finished thread can't be restarted: make a new `Thread`."])

S.footer(["start()", " new thread   ", "run()", " just a call   ", "join()", " wait for it   ", "sleep()", " pause   ", "interrupt()", " ask to stop"])
S.save(sys.argv[1])
