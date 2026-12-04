"""Executors and thread pools cheat sheet (Weeks 6-7). Run: python -I tools/execcheat.py <out.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheatlib import *


def tpe_flow(p, x, y, w):
    steps = [("new task", INK, GREYS), ("fewer than core threads?  → new thread", GRN, GRNS),
             ("else → put in the queue", BLU, BLUS), ("queue full?  → extra thread up to max", ORG, ORGS),
             ("max busy too → rejection policy", RED, REDS)]
    flow(p, x, y, w, steps, h=66, f=B(16))


S = Sheet("Executors & thread pools cheat sheet", "Weeks 6–7: why pools, Executors, ThreadPoolExecutor, Callable and Future")

S.section("Why a pool")
S.row([S.card(None, [
          ("p", "Each new thread costs about **1 MB of stack**, a system call, scheduler set-up and clean-up. A thread per request on 10,000 requests ≈ 12 GB of stacks → `OutOfMemoryError`. A pool of 20 threads **reuses** them: you submit tasks, the pool runs them."),
          ("kv", [("`Executor`", "one method: `execute(Runnable)`"),
                  ("`ExecutorService`", "adds `submit`, `shutdown`, `shutdownNow`, `awaitTermination`, `invokeAll`, `invokeAny`"),
                  ("`ThreadPoolExecutor`", "the real implementation"),
                  ("`Executors`", "factory class of ready-made pools")], 230)], fill=PANELS[0], edge=None)])

S.section("Ready-made pools from Executors")
S.row([S.card(None, [("table", ["Factory", "Threads and queue", "Good for", "Risk"], [
          ["`newFixedThreadPool(n)`", "n threads, unbounded `LinkedBlockingQueue`", "steady load", "queue grows until memory runs out"],
          ["`newCachedThreadPool()`", "0 core, unlimited max, idle die after 60 s, `SynchronousQueue`", "short bursty tasks", "thousands of threads"],
          ["`newSingleThreadExecutor()`", "1 thread, FIFO", "order matters (bank, logs)", "one slow task holds up all"],
          ["`newScheduledThreadPool(n)`", "`schedule(task, delay, unit)`", "delayed / repeating work", "see the rates below"]], [1.35, 1.6, 1, 1.15]),
          ("kv", [("`scheduleAtFixedRate`", "period measured **start to start**"),
                  ("`scheduleWithFixedDelay`", "delay measured **end to start**")], 250)])])

S.row([S.card("Shutting down", [("kv", [
          ("`shutdown()`", "no new tasks; queued ones still finish"),
          ("`shutdownNow()`", "interrupts running tasks, returns the unstarted ones"),
          ("`awaitTermination(30, SECONDS)`", "wait for it all to end")], 300),
          ("note", "Forget `shutdown()` and the JVM stays alive.")])])

S.section("ThreadPoolExecutor")
S.row([S.card(None, [
          ("code", ["new ThreadPoolExecutor(core, max, keepAlive, unit, workQueue,",
                    "                       threadFactory, rejectedExecutionHandler);"]),
          ("draw", 78, tpe_flow),
          ("p", "Core threads first, **then the queue**, and only when the queue is full are extra threads made. With an unbounded queue the pool never grows past core. `keepAlive` = how long an idle extra thread lives."),
          ("note", "Example: core = max = 3, `ArrayBlockingQueue(100)`, 200 tasks → 1–3 run, 4–103 queue, 104–200 rejected.")])])
S.row([S.card("Work queues", [("kv", [
          ("`LinkedBlockingQueue()`", "unbounded: risk is memory"),
          ("`ArrayBlockingQueue(100)`", "bounded: backpressure"),
          ("`SynchronousQueue`", "zero capacity, direct hand-off")], 240),
          ("note", "A custom `ThreadFactory` sets name, priority, daemon flag. `prestartAllCoreThreads()` makes core threads at once.")]),
       S.card("Rejection policies", [("kv", [
          ("`AbortPolicy`", "default: throws `RejectedExecutionException`"),
          ("`CallerRunsPolicy`", "the submitting thread runs it: slows submission"),
          ("`DiscardPolicy`", "silently drops it"),
          ("`DiscardOldestPolicy`", "drops the oldest queued task, retries")], 210)])])

S.section("Callable and Future")
S.row([S.card("Runnable vs Callable", [("kv", [
          ("`void run()`", "no result, can't throw checked exceptions"),
          ("`V call() throws Exception`", "returns a value, can throw")], 250),
          ("code", ["Future<Integer> f = pool.submit(() -> sum());",
                    "doOtherWork();",
                    "int total = f.get();   // waits if not done"])]),
       S.card("Future", [("kv", [
          ("`get()`", "blocks until done"),
          ("`get(5, SECONDS)`", "then `TimeoutException`"),
          ("`isDone()` / `isCancelled()`", "check without waiting"),
          ("`cancel(true)`", "interrupts it if running"),
          ("task threw", "`get()` throws `ExecutionException`; real error = `getCause()`"),
          ("cancelled", "`get()` throws `CancellationException`")], 200)])])
S.row([S.card(None, [("kv", [
          ("`invokeAll(tasks)`", "runs the whole list, blocks until **every** task is done, returns `List<Future<V>>` in task order"),
          ("`invokeAny(tasks)`", "returns the **first successful** result and cancels the rest (\"ask three mirrors\")")], 220)])])

S.watch(["`get()` straight after `submit()` throws away the benefit: submit all, then collect.",
         "Unbounded queue → max threads is never used.",
         "Cached pool + long tasks → thousands of threads.",
         "Pool threads are reused: names like `pool-1-thread-1` come back."])
S.footer(["core", " → ", "queue", " → ", "max", " → ", "reject", "          ", "submit()", " → Future → ", "get()"])
S.save(sys.argv[1])
